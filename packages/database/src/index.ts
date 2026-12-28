import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  FavoriteEntry,
  HistoryEntry,
  LibraryOverview,
  LocalTrackMeta,
  Playlist,
  SearchHistoryEntry,
  UnifiedTrack,
} from '@linnmusic/shared';

/**
 * Embedded SQLite persistence (decision 2026-12-28, replacing MySQL for
 * local data; a future cloud-sync server may still use MySQL).
 *
 * Engine: Node's built-in `node:sqlite` (DatabaseSync). Electron 45 ships
 * Node 24, where the module is available without native addons, so there
 * is no electron-rebuild / allowBuilds burden and packaging stays asar-safe.
 * The API is still marked experimental upstream; this package is the only
 * place that touches it, behind the repository surface below, so swapping
 * to better-sqlite3 later would be a one-package change.
 *
 * The database file lives in Electron's userData directory and is only
 * opened by the main process; the renderer never sees the path or SQL.
 */

export interface DatabaseMigration {
  readonly version: number;
  readonly name: string;
  readonly upSql: string;
}

export const DATABASE_MIGRATIONS: readonly DatabaseMigration[] = [
  {
    version: 1,
    name: 'initial-local-library',
    upSql: `
      CREATE TABLE IF NOT EXISTS local_tracks (
        id TEXT PRIMARY KEY,
        file_path TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        artists_json TEXT NOT NULL DEFAULT '[]',
        album TEXT,
        album_artist TEXT,
        genre TEXT,
        year INTEGER,
        track_no INTEGER,
        disc_no INTEGER,
        duration_ms INTEGER,
        format TEXT NOT NULL,
        file_size_bytes INTEGER,
        modified_at TEXT,
        file_missing INTEGER NOT NULL DEFAULT 0,
        added_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_local_tracks_title ON local_tracks(title);
      CREATE TABLE IF NOT EXISTS scan_folders (
        path TEXT PRIMARY KEY,
        last_scanned_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS favorites (
        track_id TEXT PRIMARY KEY,
        track_json TEXT NOT NULL,
        favorited_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS playlists (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS playlist_tracks (
        playlist_id TEXT NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
        track_id TEXT NOT NULL,
        track_json TEXT NOT NULL,
        position INTEGER NOT NULL,
        added_at TEXT NOT NULL,
        PRIMARY KEY (playlist_id, track_id)
      );
      CREATE TABLE IF NOT EXISTS play_history (
        id TEXT PRIMARY KEY,
        track_id TEXT NOT NULL,
        track_json TEXT NOT NULL,
        played_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_play_history_played_at ON play_history(played_at DESC);
      CREATE TABLE IF NOT EXISTS search_history (
        id TEXT PRIMARY KEY,
        keyword TEXT NOT NULL UNIQUE,
        searched_at TEXT NOT NULL
      );
    `,
  },
];

export const DATABASE_MODULE_INFO = {
  packageName: '@linnmusic/database',
  engine: 'SQLite (node:sqlite)',
  owner: 'Linnmusic core team',
  targetMilestone: 'M1',
  securityNote:
    'Embedded single-file database in Electron userData, opened only by the main process. Never store plaintext OAuth tokens or platform secrets in it.',
} as const;

type Row = Record<string, unknown>;

function asString(value: unknown): string {
  return typeof value === 'string' ? value : String(value ?? '');
}
function asOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}
function asOptionalNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function rowToLocalTrack(row: Row): LocalTrackMeta {
  let artists: string[] = [];
  try {
    const parsed: unknown = JSON.parse(asString(row.artists_json) || '[]');
    if (Array.isArray(parsed)) {
      artists = parsed.filter((a): a is string => typeof a === 'string');
    }
  } catch {
    artists = [];
  }
  const album = asOptionalString(row.album);
  const albumArtist = asOptionalString(row.album_artist);
  const genre = asOptionalString(row.genre);
  const year = asOptionalNumber(row.year);
  const trackNo = asOptionalNumber(row.track_no);
  const discNo = asOptionalNumber(row.disc_no);
  const durationMs = asOptionalNumber(row.duration_ms);
  const fileSizeBytes = asOptionalNumber(row.file_size_bytes);
  const modifiedAt = asOptionalString(row.modified_at);
  return {
    id: asString(row.id),
    filePath: asString(row.file_path),
    title: asString(row.title),
    artists,
    ...(album ? { album } : {}),
    ...(albumArtist ? { albumArtist } : {}),
    ...(genre ? { genre } : {}),
    ...(year ? { year } : {}),
    ...(trackNo ? { trackNo } : {}),
    ...(discNo ? { discNo } : {}),
    ...(durationMs !== undefined ? { durationMs } : {}),
    format: asString(row.format),
    ...(fileSizeBytes !== undefined ? { fileSizeBytes } : {}),
    ...(modifiedAt ? { modifiedAt } : {}),
    fileMissing: row.file_missing === 1,
    addedAt: asString(row.added_at),
  };
}

function rowToPlaylist(row: Row): Playlist {
  const description = asOptionalString(row.description);
  return {
    id: asString(row.id),
    name: asString(row.name),
    ...(description ? { description } : {}),
    trackCount: Number(row.track_count ?? 0),
    createdAt: asString(row.created_at),
    updatedAt: asString(row.updated_at),
  };
}

function parseTrackJson(json: unknown): UnifiedTrack {
  return JSON.parse(asString(json)) as UnifiedTrack;
}

/** True when filePath sits inside folder (separator-aware; win32 paths case-insensitive). */
function isUnderFolder(filePath: string, folder: string): boolean {
  const normalize = (p: string): string => {
    const resolved = resolve(p);
    return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  };
  const file = normalize(filePath);
  const root = normalize(folder);
  return file === root || file.startsWith(root.endsWith(sep) ? root : root + sep);
}

export interface LinnmusicDatabaseOptions {
  /** Absolute path of the .db file, or ':memory:' for tests. */
  readonly filePath: string;
  readonly now?: () => Date;
}

export class LinnmusicDatabase {
  private readonly db: DatabaseSync;
  private readonly now: () => Date;
  private closed = false;

  constructor(options: LinnmusicDatabaseOptions) {
    this.now = options.now ?? (() => new Date());
    if (options.filePath !== ':memory:') {
      mkdirSync(dirname(resolve(options.filePath)), { recursive: true });
    }
    this.db = new DatabaseSync(options.filePath);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    this.migrate();
  }

  /** Apply pending migrations in order; safe to run on every open. */
  migrate(): number {
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         version INTEGER PRIMARY KEY,
         name TEXT NOT NULL,
         applied_at TEXT NOT NULL
       );`,
    );
    const applied = new Set(
      (this.db.prepare('SELECT version FROM schema_migrations').all() as Row[]).map((r) =>
        Number(r.version),
      ),
    );
    let current = 0;
    for (const migration of DATABASE_MIGRATIONS) {
      current = Math.max(current, migration.version);
      if (applied.has(migration.version)) {
        continue;
      }
      this.db.exec('BEGIN');
      try {
        this.db.exec(migration.upSql);
        this.db
          .prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)')
          .run(migration.version, migration.name, this.now().toISOString());
        this.db.exec('COMMIT');
      } catch (error) {
        this.db.exec('ROLLBACK');
        throw error;
      }
    }
    this.db.exec(`PRAGMA user_version = ${current};`);
    return current;
  }

  schemaVersion(): number {
    const row = this.db.prepare('PRAGMA user_version').get() as Row | undefined;
    return Number(row?.user_version ?? 0);
  }

  close(): void {
    if (!this.closed) {
      this.closed = true;
      this.db.close();
    }
  }

  // ---- Local track index -------------------------------------------------

  /**
   * Upsert scanned tracks. When scannedFolders is given, previously indexed
   * tracks under those folders that no longer appear are marked missing
   * (kept, so favorites/playlists referencing them survive), and tracks
   * that reappear are un-marked. addedAt of known tracks is preserved.
   */
  upsertLocalTracks(
    tracks: readonly LocalTrackMeta[],
    scannedFolders: readonly string[] = [],
  ): void {
    const nowIso = this.now().toISOString();
    const upsert = this.db.prepare(
      `INSERT INTO local_tracks (
         id, file_path, title, artists_json, album, album_artist, genre, year,
         track_no, disc_no, duration_ms, format, file_size_bytes, modified_at,
         file_missing, added_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         file_path = excluded.file_path,
         title = excluded.title,
         artists_json = excluded.artists_json,
         album = excluded.album,
         album_artist = excluded.album_artist,
         genre = excluded.genre,
         year = excluded.year,
         track_no = excluded.track_no,
         disc_no = excluded.disc_no,
         duration_ms = excluded.duration_ms,
         format = excluded.format,
         file_size_bytes = excluded.file_size_bytes,
         modified_at = excluded.modified_at,
         file_missing = 0,
         updated_at = excluded.updated_at`,
    );
    this.db.exec('BEGIN');
    try {
      for (const track of tracks) {
        upsert.run(
          track.id,
          track.filePath,
          track.title,
          JSON.stringify(track.artists),
          track.album ?? null,
          track.albumArtist ?? null,
          track.genre ?? null,
          track.year ?? null,
          track.trackNo ?? null,
          track.discNo ?? null,
          track.durationMs ?? null,
          track.format,
          track.fileSizeBytes ?? null,
          track.modifiedAt ?? null,
          track.addedAt,
          nowIso,
        );
      }
      if (scannedFolders.length > 0) {
        const seenIds = new Set(tracks.map((t) => t.id));
        const existing = this.db
          .prepare('SELECT id, file_path FROM local_tracks WHERE file_missing = 0')
          .all() as Row[];
        const markMissing = this.db.prepare(
          'UPDATE local_tracks SET file_missing = 1, updated_at = ? WHERE id = ?',
        );
        for (const row of existing) {
          const id = asString(row.id);
          if (
            !seenIds.has(id) &&
            scannedFolders.some((folder) => isUnderFolder(asString(row.file_path), folder))
          ) {
            markMissing.run(nowIso, id);
          }
        }
        const recordFolder = this.db.prepare(
          `INSERT INTO scan_folders (path, last_scanned_at) VALUES (?, ?)
           ON CONFLICT(path) DO UPDATE SET last_scanned_at = excluded.last_scanned_at`,
        );
        for (const folder of scannedFolders) {
          recordFolder.run(resolve(folder), nowIso);
        }
      }
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  listLocalTracks(): LocalTrackMeta[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM local_tracks
         ORDER BY file_missing ASC, artists_json ASC, album ASC, disc_no ASC, track_no ASC, title ASC`,
      )
      .all() as Row[];
    return rows.map(rowToLocalTrack);
  }

  getLocalTrack(id: string): LocalTrackMeta | null {
    const row = this.db.prepare('SELECT * FROM local_tracks WHERE id = ?').get(id) as
      Row | undefined;
    return row ? rowToLocalTrack(row) : null;
  }

  listScanFolders(): string[] {
    const rows = this.db
      .prepare('SELECT path FROM scan_folders ORDER BY last_scanned_at DESC')
      .all() as Row[];
    return rows.map((r) => asString(r.path));
  }

  // ---- Favorites -----------------------------------------------------------

  /** Toggle favorite; returns true when the track is now favorited. */
  toggleFavorite(track: UnifiedTrack): boolean {
    const existing = this.db
      .prepare('SELECT track_id FROM favorites WHERE track_id = ?')
      .get(track.id);
    if (existing) {
      this.db.prepare('DELETE FROM favorites WHERE track_id = ?').run(track.id);
      return false;
    }
    this.db
      .prepare('INSERT INTO favorites (track_id, track_json, favorited_at) VALUES (?, ?, ?)')
      .run(track.id, JSON.stringify(track), this.now().toISOString());
    return true;
  }

  listFavorites(): FavoriteEntry[] {
    const rows = this.db
      .prepare('SELECT track_json, favorited_at FROM favorites ORDER BY favorited_at DESC')
      .all() as Row[];
    return rows.map((row) => ({
      track: parseTrackJson(row.track_json),
      favoritedAt: asString(row.favorited_at),
    }));
  }

  // ---- Playlists -----------------------------------------------------------

  createPlaylist(name: string, description?: string): Playlist {
    const nowIso = this.now().toISOString();
    const trimmedDescription = description?.trim();
    const playlist: Playlist = {
      id: `playlist:${randomUUID()}`,
      name: name.trim(),
      ...(trimmedDescription ? { description: trimmedDescription } : {}),
      trackCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    this.db
      .prepare(
        'INSERT INTO playlists (id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run(
        playlist.id,
        playlist.name,
        playlist.description ?? null,
        playlist.createdAt,
        playlist.updatedAt,
      );
    return playlist;
  }

  renamePlaylist(playlistId: string, name: string, description?: string): Playlist | null {
    const result = this.db
      .prepare('UPDATE playlists SET name = ?, description = ?, updated_at = ? WHERE id = ?')
      .run(name.trim(), description?.trim() || null, this.now().toISOString(), playlistId);
    if (Number(result.changes) === 0) {
      return null;
    }
    return this.getPlaylist(playlistId);
  }

  deletePlaylist(playlistId: string): boolean {
    const result = this.db.prepare('DELETE FROM playlists WHERE id = ?').run(playlistId);
    return Number(result.changes) > 0;
  }

  getPlaylist(playlistId: string): Playlist | null {
    const row = this.db
      .prepare(
        `SELECT p.*, (SELECT COUNT(*) FROM playlist_tracks pt WHERE pt.playlist_id = p.id)
           AS track_count
         FROM playlists p WHERE p.id = ?`,
      )
      .get(playlistId) as Row | undefined;
    return row ? rowToPlaylist(row) : null;
  }

  listPlaylists(): Playlist[] {
    const rows = this.db
      .prepare(
        `SELECT p.*, (SELECT COUNT(*) FROM playlist_tracks pt WHERE pt.playlist_id = p.id)
           AS track_count
         FROM playlists p ORDER BY p.updated_at DESC`,
      )
      .all() as Row[];
    return rows.map(rowToPlaylist);
  }

  /** Append a track (refreshing metadata if present). False if playlist unknown. */
  addToPlaylist(playlistId: string, track: UnifiedTrack): boolean {
    if (!this.getPlaylist(playlistId)) {
      return false;
    }
    const row = this.db
      .prepare(
        'SELECT COALESCE(MAX(position), -1) AS max_pos FROM playlist_tracks WHERE playlist_id = ?',
      )
      .get(playlistId) as Row;
    this.db
      .prepare(
        `INSERT INTO playlist_tracks (playlist_id, track_id, track_json, position, added_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(playlist_id, track_id) DO UPDATE SET track_json = excluded.track_json`,
      )
      .run(
        playlistId,
        track.id,
        JSON.stringify(track),
        Number(row.max_pos) + 1,
        this.now().toISOString(),
      );
    this.touchPlaylist(playlistId);
    return true;
  }

  removeFromPlaylist(playlistId: string, trackId: string): boolean {
    const result = this.db
      .prepare('DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?')
      .run(playlistId, trackId);
    if (Number(result.changes) === 0) {
      return false;
    }
    this.touchPlaylist(playlistId);
    return true;
  }

  /** Rewrite positions to match orderedTrackIds (unknown ids are ignored). */
  reorderPlaylist(playlistId: string, orderedTrackIds: readonly string[]): boolean {
    if (!this.getPlaylist(playlistId)) {
      return false;
    }
    const update = this.db.prepare(
      'UPDATE playlist_tracks SET position = ? WHERE playlist_id = ? AND track_id = ?',
    );
    this.db.exec('BEGIN');
    try {
      orderedTrackIds.forEach((trackId, index) => {
        update.run(index, playlistId, trackId);
      });
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    this.touchPlaylist(playlistId);
    return true;
  }

  listPlaylistTracks(playlistId: string): UnifiedTrack[] {
    const rows = this.db
      .prepare(
        'SELECT track_json FROM playlist_tracks WHERE playlist_id = ? ORDER BY position ASC, added_at ASC',
      )
      .all(playlistId) as Row[];
    return rows.map((row) => parseTrackJson(row.track_json));
  }

  private touchPlaylist(playlistId: string): void {
    this.db
      .prepare('UPDATE playlists SET updated_at = ? WHERE id = ?')
      .run(this.now().toISOString(), playlistId);
  }

  // ---- History ---------------------------------------------------------------

  recordPlay(track: UnifiedTrack): HistoryEntry {
    const entry: HistoryEntry = {
      id: `history:${randomUUID()}`,
      track,
      playedAt: this.now().toISOString(),
    };
    this.db
      .prepare('INSERT INTO play_history (id, track_id, track_json, played_at) VALUES (?, ?, ?, ?)')
      .run(entry.id, track.id, JSON.stringify(track), entry.playedAt);
    return entry;
  }

  listHistory(limit = 100): HistoryEntry[] {
    const rows = this.db
      .prepare(
        'SELECT id, track_json, played_at FROM play_history ORDER BY played_at DESC, rowid DESC LIMIT ?',
      )
      .all(Math.max(1, Math.min(limit, 1000))) as Row[];
    return rows.map((row) => ({
      id: asString(row.id),
      track: parseTrackJson(row.track_json),
      playedAt: asString(row.played_at),
    }));
  }

  recordSearch(keyword: string): SearchHistoryEntry {
    const trimmed = keyword.trim();
    this.db
      .prepare(
        `INSERT INTO search_history (id, keyword, searched_at) VALUES (?, ?, ?)
         ON CONFLICT(keyword) DO UPDATE SET searched_at = excluded.searched_at`,
      )
      .run(`search:${randomUUID()}`, trimmed, this.now().toISOString());
    const row = this.db
      .prepare('SELECT id, keyword, searched_at FROM search_history WHERE keyword = ?')
      .get(trimmed) as Row;
    return {
      id: asString(row.id),
      keyword: asString(row.keyword),
      searchedAt: asString(row.searched_at),
    };
  }

  listSearchHistory(limit = 20): SearchHistoryEntry[] {
    const rows = this.db
      .prepare(
        'SELECT id, keyword, searched_at FROM search_history ORDER BY searched_at DESC LIMIT ?',
      )
      .all(Math.max(1, Math.min(limit, 200))) as Row[];
    return rows.map((row) => ({
      id: asString(row.id),
      keyword: asString(row.keyword),
      searchedAt: asString(row.searched_at),
    }));
  }

  clearSearchHistory(): void {
    this.db.exec('DELETE FROM search_history');
  }

  // ---- Overview ----------------------------------------------------------------

  getOverview(): LibraryOverview {
    const count = (table: string): number => {
      const row = this.db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as Row;
      return Number(row.c);
    };
    return {
      favoritesCount: count('favorites'),
      playlistsCount: count('playlists'),
      localTracksCount: count('local_tracks'),
      historyCount: count('play_history'),
      databaseReady: true,
    };
  }
}
