import { createHash } from 'node:crypto';
import { readdir, stat } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import type { LibraryOverview, LocalTrackMeta, UnifiedTrack } from '@linnmusic/shared';
import { parseFile } from 'music-metadata';

export const SUPPORTED_AUDIO_EXTENSIONS = [
  '.mp3',
  '.flac',
  '.wav',
  '.aac',
  '.m4a',
  '.ogg',
] as const;

export type SupportedAudioExtension = (typeof SUPPORTED_AUDIO_EXTENSIONS)[number];

const SUPPORTED = new Set<string>(SUPPORTED_AUDIO_EXTENSIONS);

export function isSupportedAudioFile(filePath: string): boolean {
  return SUPPORTED.has(extname(filePath).toLowerCase());
}

/** Stable id for a local file, independent of scan order. */
export function localTrackId(filePath: string): string {
  const digest = createHash('sha256').update(resolve(filePath)).digest('hex').slice(0, 24);
  return `local:${digest}`;
}

export interface ScanError {
  filePath: string;
  message: string;
}

export interface ScanResult {
  tracks: LocalTrackMeta[];
  errors: ScanError[];
  scannedFolders: string[];
}

export interface ScanOptions {
  /** Follow symlinked directories. Default false to avoid cycles. */
  followSymlinks?: boolean;
  /** Hard cap so a huge tree cannot hang the main process. Default 20000. */
  maxFiles?: number;
  /** Injectable clock for tests. */
  now?: () => Date;
}

async function collectAudioFiles(
  root: string,
  followSymlinks: boolean,
  maxFiles: number,
  out: string[],
  errors: ScanError[],
): Promise<void> {
  if (out.length >= maxFiles) {
    return;
  }
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch (error) {
    errors.push({
      filePath: root,
      message: error instanceof Error ? error.message : 'Cannot read folder.',
    });
    return;
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (out.length >= maxFiles) {
      return;
    }
    const full = join(root, entry.name);
    if (entry.isDirectory() || (followSymlinks && entry.isSymbolicLink())) {
      // Skip hidden/system folders such as .git or $RECYCLE.BIN style dirs.
      if (entry.name.startsWith('.')) {
        continue;
      }
      await collectAudioFiles(full, followSymlinks, maxFiles, out, errors);
    } else if (entry.isFile() && isSupportedAudioFile(entry.name)) {
      out.push(full);
    }
  }
}

function titleFromFilename(filePath: string): string {
  return basename(filePath, extname(filePath)).trim() || basename(filePath);
}

export async function readLocalTrackMeta(
  filePath: string,
  now: () => Date = () => new Date(),
): Promise<LocalTrackMeta> {
  const absolute = resolve(filePath);
  const info = await stat(absolute);
  const format = extname(absolute).slice(1).toLowerCase();
  const base: LocalTrackMeta = {
    id: localTrackId(absolute),
    filePath: absolute,
    title: titleFromFilename(absolute),
    artists: [],
    format,
    fileMissing: false,
    addedAt: now().toISOString(),
    fileSizeBytes: info.size,
    modifiedAt: info.mtime.toISOString(),
  };
  try {
    const metadata = await parseFile(absolute, { duration: true, skipCovers: true });
    const common = metadata.common;
    const artists = (common.artists ?? (common.artist ? [common.artist] : []))
      .map((a) => a.trim())
      .filter(Boolean);
    return {
      ...base,
      title: common.title?.trim() || base.title,
      artists,
      ...(common.album?.trim() ? { album: common.album.trim() } : {}),
      ...(common.albumArtist?.trim() ? { albumArtist: common.albumArtist.trim() } : {}),
      ...(common.genres?.[0]?.trim() ? { genre: common.genres[0].trim() } : {}),
      ...(common.year ? { year: common.year } : {}),
      ...(common.trackNumber ? { trackNo: common.trackNumber } : {}),
      ...(common.discNumber ? { discNo: common.discNumber } : {}),
      ...(metadata.format.duration
        ? { durationMs: Math.round(metadata.format.duration * 1000) }
        : {}),
      format: metadata.format.container?.toLowerCase() || format,
    };
  } catch {
    // A corrupt tag block must not lose the file: fall back to filename meta.
    return base;
  }
}

/**
 * Recursively scan folders for supported audio files and index metadata.
 * Pure Node (no Electron), so the main process and tests share it.
 * Persistence lives in @linnmusic/database (embedded SQLite); this
 * module only scans and reads metadata.
 */
export async function scanLocalFolders(
  folderPaths: readonly string[],
  options: ScanOptions = {},
): Promise<ScanResult> {
  const maxFiles = options.maxFiles ?? 20_000;
  const errors: ScanError[] = [];
  const files: string[] = [];
  const scannedFolders: string[] = [];
  for (const folder of folderPaths) {
    const absolute = resolve(folder);
    scannedFolders.push(absolute);
    await collectAudioFiles(absolute, options.followSymlinks ?? false, maxFiles, files, errors);
  }
  const tracks: LocalTrackMeta[] = [];
  for (const file of files) {
    try {
      tracks.push(await readLocalTrackMeta(file, options.now));
    } catch (error) {
      errors.push({
        filePath: file,
        message: error instanceof Error ? error.message : 'Cannot read file.',
      });
    }
  }
  tracks.sort(
    (a, b) =>
      (a.artists[0] ?? '').localeCompare(b.artists[0] ?? '') ||
      (a.album ?? '').localeCompare(b.album ?? '') ||
      (a.discNo ?? 0) - (b.discNo ?? 0) ||
      (a.trackNo ?? 0) - (b.trackNo ?? 0) ||
      a.title.localeCompare(b.title),
  );
  return { tracks, errors, scannedFolders };
}

export function localTrackToUnified(track: LocalTrackMeta): UnifiedTrack {
  return {
    id: track.id,
    title: track.title,
    artists: track.artists.length > 0 ? track.artists : ['Unknown Artist'],
    ...(track.album ? { album: track.album } : {}),
    ...(track.durationMs !== undefined ? { durationMs: track.durationMs } : {}),
    platform: 'local',
    platformTrackId: track.filePath,
    availability: track.fileMissing ? 'unavailable' : 'playable',
  };
}

export interface LocalLibraryScanner {
  scanFolders(folderPaths: readonly string[]): Promise<LocalTrackMeta[]>;
  getOverview(): Promise<LibraryOverview>;
}

/** In-memory scanner/index used until the database decision lands. */
export class InMemoryLocalLibrary implements LocalLibraryScanner {
  private tracks = new Map<string, LocalTrackMeta>();

  async scanFolders(folderPaths: readonly string[]): Promise<LocalTrackMeta[]> {
    const result = await scanLocalFolders(folderPaths);
    for (const track of result.tracks) {
      this.tracks.set(track.id, track);
    }
    return result.tracks;
  }

  ingest(tracks: readonly LocalTrackMeta[]): void {
    for (const track of tracks) {
      this.tracks.set(track.id, track);
    }
  }

  listTracks(): LocalTrackMeta[] {
    return [...this.tracks.values()];
  }

  async getOverview(): Promise<LibraryOverview> {
    return {
      favoritesCount: 0,
      playlistsCount: 0,
      localTracksCount: this.tracks.size,
      historyCount: 0,
      databaseReady: false,
    };
  }
}
