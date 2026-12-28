import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE_MIGRATIONS, LinnmusicDatabase } from '@linnmusic/database';
import type { LocalTrackMeta, UnifiedTrack } from '@linnmusic/shared';

function localTrack(id: string, filePath: string, title = id): LocalTrackMeta {
  return {
    id,
    filePath,
    title,
    artists: ['Artist'],
    album: 'Album',
    durationMs: 180000,
    format: 'mp3',
    fileMissing: false,
    addedAt: '2026-12-28T00:00:00.000Z',
  };
}

function unified(id: string, title = id): UnifiedTrack {
  return {
    id,
    title,
    artists: ['Artist'],
    platform: 'local',
    platformTrackId: `/music/${id}.mp3`,
    availability: 'playable',
  };
}

describe('LinnmusicDatabase (embedded SQLite)', () => {
  let dir: string;
  let dbPath: string;
  let tick = 0;
  const now = () => new Date(Date.UTC(2026, 11, 28, 0, 0, tick++));

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'linnmusic-db-'));
    dbPath = join(dir, 'nested', 'linnmusic.db');
    tick = 0;
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('creates the file, applies migrations once, and reopens idempotently', () => {
    const db = new LinnmusicDatabase({ filePath: dbPath, now });
    expect(db.schemaVersion()).toBe(DATABASE_MIGRATIONS.at(-1)?.version);
    expect(db.migrate()).toBe(db.schemaVersion());
    db.upsertLocalTracks([localTrack('local:1', '/music/a.mp3')]);
    db.close();

    const reopened = new LinnmusicDatabase({ filePath: dbPath, now });
    expect(reopened.listLocalTracks()).toHaveLength(1);
    expect(reopened.getOverview()).toMatchObject({ localTracksCount: 1, databaseReady: true });
    reopened.close();
  });

  it('upserts local tracks, preserves addedAt, and marks missing files per scanned folder', () => {
    const db = new LinnmusicDatabase({ filePath: dbPath, now });
    const a = localTrack('local:a', '/music/rock/a.mp3');
    const b = localTrack('local:b', '/music/rock/b.mp3');
    const c = localTrack('local:c', '/other/c.mp3');
    db.upsertLocalTracks([a, b, c], ['/music/rock', '/other']);

    // Rescan /music/rock: a renamed title, b gone. c is outside the folder.
    db.upsertLocalTracks([{ ...a, title: 'A (Remaster)' }], ['/music/rock']);
    const tracks = db.listLocalTracks();
    const byId = new Map(tracks.map((t) => [t.id, t]));
    expect(byId.get('local:a')?.title).toBe('A (Remaster)');
    expect(byId.get('local:a')?.addedAt).toBe(a.addedAt);
    expect(byId.get('local:b')?.fileMissing).toBe(true);
    expect(byId.get('local:c')?.fileMissing).toBe(false);
    expect(db.listScanFolders()).toContain(resolve('/music/rock'));

    // b reappears -> missing flag cleared.
    db.upsertLocalTracks([a, b], ['/music/rock']);
    expect(db.getLocalTrack('local:b')?.fileMissing).toBe(false);
    db.close();
  });

  it('toggles favorites and lists newest first', () => {
    const db = new LinnmusicDatabase({ filePath: dbPath, now });
    expect(db.toggleFavorite(unified('local:1'))).toBe(true);
    expect(db.toggleFavorite(unified('local:2'))).toBe(true);
    expect(db.listFavorites().map((f) => f.track.id)).toEqual(['local:2', 'local:1']);
    expect(db.toggleFavorite(unified('local:1'))).toBe(false);
    expect(db.listFavorites().map((f) => f.track.id)).toEqual(['local:2']);
    db.close();
  });

  it('supports playlist CRUD, ordering, and cascade delete', () => {
    const db = new LinnmusicDatabase({ filePath: dbPath, now });
    const playlist = db.createPlaylist('  Favorites Mix  ');
    expect(playlist.name).toBe('Favorites Mix');
    expect(db.addToPlaylist(playlist.id, unified('local:1'))).toBe(true);
    expect(db.addToPlaylist(playlist.id, unified('local:2'))).toBe(true);
    expect(db.addToPlaylist(playlist.id, unified('local:3'))).toBe(true);
    // Duplicate add refreshes metadata without duplicating.
    expect(db.addToPlaylist(playlist.id, unified('local:2', 'Two v2'))).toBe(true);
    expect(db.listPlaylistTracks(playlist.id).map((t) => t.id)).toEqual([
      'local:1',
      'local:2',
      'local:3',
    ]);

    expect(db.reorderPlaylist(playlist.id, ['local:3', 'local:1', 'local:2'])).toBe(true);
    expect(db.listPlaylistTracks(playlist.id).map((t) => t.id)).toEqual([
      'local:3',
      'local:1',
      'local:2',
    ]);

    expect(db.removeFromPlaylist(playlist.id, 'local:1')).toBe(true);
    expect(db.getPlaylist(playlist.id)?.trackCount).toBe(2);

    const renamed = db.renamePlaylist(playlist.id, 'Renamed');
    expect(renamed?.name).toBe('Renamed');
    expect(db.renamePlaylist('playlist:missing', 'X')).toBeNull();
    expect(db.addToPlaylist('playlist:missing', unified('local:9'))).toBe(false);

    expect(db.deletePlaylist(playlist.id)).toBe(true);
    expect(db.listPlaylists()).toHaveLength(0);
    expect(db.listPlaylistTracks(playlist.id)).toHaveLength(0);
    db.close();
  });

  it('records play history and deduplicated search history', () => {
    const db = new LinnmusicDatabase({ filePath: dbPath, now });
    db.recordPlay(unified('local:1'));
    db.recordPlay(unified('local:2'));
    db.recordPlay(unified('local:1'));
    expect(db.listHistory(2).map((h) => h.track.id)).toEqual(['local:1', 'local:2']);
    expect(db.getOverview().historyCount).toBe(3);

    db.recordSearch('周杰伦');
    db.recordSearch('林俊杰');
    db.recordSearch('周杰伦');
    expect(db.listSearchHistory().map((s) => s.keyword)).toEqual(['周杰伦', '林俊杰']);
    db.clearSearchHistory();
    expect(db.listSearchHistory()).toHaveLength(0);
    db.close();
  });

  it('persists favorites, playlists, and history across reopen', () => {
    const db = new LinnmusicDatabase({ filePath: dbPath, now });
    db.toggleFavorite(unified('local:1'));
    const playlist = db.createPlaylist('Keep');
    db.addToPlaylist(playlist.id, unified('local:1'));
    db.recordPlay(unified('local:1'));
    db.recordSearch('keyword');
    db.close();

    const reopened = new LinnmusicDatabase({ filePath: dbPath, now });
    expect(reopened.listFavorites()).toHaveLength(1);
    expect(reopened.listPlaylists()[0]?.trackCount).toBe(1);
    expect(reopened.listHistory()).toHaveLength(1);
    expect(reopened.listSearchHistory()).toHaveLength(1);
    reopened.close();
  });
});
