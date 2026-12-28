import { dialog, type BrowserWindow } from 'electron';
import { pathToFileURL } from 'node:url';
import {
  AppError,
  IPC_CHANNELS,
  IPC_REQUEST_SCHEMAS,
  type LocalScanResult,
  type LocalTrackMeta,
  type ScannedLocalTrack,
  type TrackWithPlayback,
  type UnifiedTrack,
} from '@linnmusic/shared';
import { scanLocalFolders } from '@linnmusic/library';
import { registerValidatedIpcHandler, wrapSuccess } from '../security/ipc-guard';
import { getDatabase } from '../services/database.service';

function withPlaybackUrl(track: LocalTrackMeta): ScannedLocalTrack {
  return { ...track, playbackUrl: pathToFileURL(track.filePath).href };
}

/**
 * Mint a playback URL only for local tracks present in our own index.
 * The renderer supplies track metadata, never a path to mint from.
 */
function enrichPlayback(track: UnifiedTrack): TrackWithPlayback {
  if (track.platform !== 'local') {
    return { track };
  }
  const local = getDatabase().getLocalTrack(track.id);
  if (!local || local.fileMissing) {
    return { track: { ...track, availability: 'unavailable' } };
  }
  return { track, playbackUrl: pathToFileURL(local.filePath).href };
}

export function registerLibraryIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_GET_OVERVIEW,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_GET_OVERVIEW],
    async () => wrapSuccess(getDatabase().getOverview()),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_PICK_AND_SCAN_FOLDERS,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_PICK_AND_SCAN_FOLDERS],
    async () => {
      const window = getMainWindow();
      const options: Electron.OpenDialogOptions = {
        title: '选择本地音乐文件夹',
        properties: ['openDirectory', 'multiSelections'],
      };
      const picked = window
        ? await dialog.showOpenDialog(window, options)
        : await dialog.showOpenDialog(options);
      if (picked.canceled || picked.filePaths.length === 0) {
        const result: LocalScanResult = { canceled: true, tracks: [], errorCount: 0 };
        return wrapSuccess(result);
      }
      // Only folders the user just picked are scanned; the renderer cannot
      // supply arbitrary filesystem paths through this channel.
      const scan = await scanLocalFolders(picked.filePaths);
      getDatabase().upsertLocalTracks(scan.tracks, scan.scannedFolders);
      const result: LocalScanResult = {
        canceled: false,
        tracks: scan.tracks.map(withPlaybackUrl),
        errorCount: scan.errors.length,
      };
      return wrapSuccess(result);
    },
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_LIST_LOCAL_TRACKS,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_LIST_LOCAL_TRACKS],
    async () => wrapSuccess(getDatabase().listLocalTracks().map(withPlaybackUrl)),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_LIST_FAVORITES,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_LIST_FAVORITES],
    async () =>
      wrapSuccess(
        getDatabase()
          .listFavorites()
          .map((entry) => ({ ...entry, ...enrichPlayback(entry.track) })),
      ),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_TOGGLE_FAVORITE,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_TOGGLE_FAVORITE],
    async (input) => wrapSuccess({ favorited: getDatabase().toggleFavorite(input.track) }),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_LIST_PLAYLISTS,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_LIST_PLAYLISTS],
    async () => wrapSuccess(getDatabase().listPlaylists()),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_CREATE_PLAYLIST,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_CREATE_PLAYLIST],
    async (input) => wrapSuccess(getDatabase().createPlaylist(input.name, input.description)),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_RENAME_PLAYLIST,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_RENAME_PLAYLIST],
    async (input) => {
      const playlist = getDatabase().renamePlaylist(
        input.playlistId,
        input.name,
        input.description,
      );
      if (!playlist) {
        throw new AppError('NOT_FOUND', 'Playlist not found.');
      }
      return wrapSuccess(playlist);
    },
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_DELETE_PLAYLIST,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_DELETE_PLAYLIST],
    async (input) => wrapSuccess({ deleted: getDatabase().deletePlaylist(input.playlistId) }),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_LIST_PLAYLIST_TRACKS,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_LIST_PLAYLIST_TRACKS],
    async (input) =>
      wrapSuccess(getDatabase().listPlaylistTracks(input.playlistId).map(enrichPlayback)),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_ADD_TO_PLAYLIST,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_ADD_TO_PLAYLIST],
    async (input) => {
      const added = getDatabase().addToPlaylist(input.playlistId, input.track);
      if (!added) {
        throw new AppError('NOT_FOUND', 'Playlist not found.');
      }
      return wrapSuccess({ added });
    },
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_REMOVE_FROM_PLAYLIST,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_REMOVE_FROM_PLAYLIST],
    async (input) =>
      wrapSuccess({
        removed: getDatabase().removeFromPlaylist(input.playlistId, input.trackId),
      }),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_REORDER_PLAYLIST,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_REORDER_PLAYLIST],
    async (input) =>
      wrapSuccess({
        reordered: getDatabase().reorderPlaylist(input.playlistId, input.trackIds),
      }),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_LIST_HISTORY,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_LIST_HISTORY],
    async (input) =>
      wrapSuccess(
        getDatabase()
          .listHistory(input?.limit)
          .map((entry) => ({ ...entry, ...enrichPlayback(entry.track) })),
      ),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_RECORD_PLAY,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_RECORD_PLAY],
    async (input) => {
      getDatabase().recordPlay(input.track);
      return wrapSuccess({ recorded: true });
    },
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_LIST_SEARCH_HISTORY,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_LIST_SEARCH_HISTORY],
    async () => wrapSuccess(getDatabase().listSearchHistory()),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_RECORD_SEARCH,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_RECORD_SEARCH],
    async (input) => wrapSuccess(getDatabase().recordSearch(input.keyword)),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_CLEAR_SEARCH_HISTORY,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_CLEAR_SEARCH_HISTORY],
    async () => {
      getDatabase().clearSearchHistory();
      return wrapSuccess({ cleared: true });
    },
  );
}
