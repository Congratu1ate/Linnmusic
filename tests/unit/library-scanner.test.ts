import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  InMemoryLocalLibrary,
  isSupportedAudioFile,
  localTrackId,
  localTrackToUnified,
  scanLocalFolders,
} from '@linnmusic/library';

/** Minimal valid 1-second 8kHz mono 16-bit WAV. */
function wavBytes(seconds = 1, sampleRate = 8000): Buffer {
  const samples = seconds * sampleRate;
  const dataSize = samples * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  return buffer;
}

describe('library scanner', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'linnmusic-scan-'));
    await mkdir(join(root, 'album'), { recursive: true });
    await mkdir(join(root, '.hidden'), { recursive: true });
    await writeFile(join(root, 'album', 'Song One.wav'), wavBytes(1));
    await writeFile(join(root, 'album', 'notes.txt'), 'not audio');
    await writeFile(join(root, 'broken.mp3'), Buffer.from('not really an mp3'));
    await writeFile(join(root, '.hidden', 'secret.wav'), wavBytes(1));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('recognizes supported extensions case-insensitively', () => {
    expect(isSupportedAudioFile('a.MP3')).toBe(true);
    expect(isSupportedAudioFile('a.flac')).toBe(true);
    expect(isSupportedAudioFile('a.m4a')).toBe(true);
    expect(isSupportedAudioFile('a.txt')).toBe(false);
  });

  it('scans recursively, skips hidden dirs and non-audio, reads wav duration', async () => {
    const result = await scanLocalFolders([root], { now: () => new Date('2026-12-28T00:00:00Z') });
    const titles = result.tracks.map((t) => t.title).sort();
    expect(titles).toEqual(['Song One', 'broken']);
    const wav = result.tracks.find((t) => t.title === 'Song One');
    expect(wav?.durationMs).toBe(1000);
    expect(wav?.id).toBe(localTrackId(join(root, 'album', 'Song One.wav')));
    expect(wav?.addedAt).toBe('2026-12-28T00:00:00.000Z');
    // Corrupt mp3 still indexed from filename instead of being dropped.
    expect(result.tracks.find((t) => t.title === 'broken')?.format).toBe('mp3');
  });

  it('reports unreadable folders as errors instead of throwing', async () => {
    const result = await scanLocalFolders([join(root, 'does-not-exist')]);
    expect(result.tracks).toEqual([]);
    expect(result.errors).toHaveLength(1);
  });

  it('in-memory index dedupes by id and reports overview', async () => {
    const library = new InMemoryLocalLibrary();
    await library.scanFolders([root]);
    await library.scanFolders([root]);
    const overview = await library.getOverview();
    expect(overview.localTracksCount).toBe(2);
    expect(overview.databaseReady).toBe(false);
    const unified = localTrackToUnified(library.listTracks()[0]!);
    expect(unified.platform).toBe('local');
    expect(unified.availability).toBe('playable');
    expect(unified.artists.length).toBeGreaterThan(0);
  });
});
