import { IPC_CHANNELS, IPC_REQUEST_SCHEMAS, type LibraryOverview } from '@linnmusic/shared';
import { registerValidatedIpcHandler, wrapSuccess } from '../security/ipc-guard';

export function registerLibraryIpcHandlers(): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.LIBRARY_GET_OVERVIEW,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.LIBRARY_GET_OVERVIEW],
    async () => {
      const overview: LibraryOverview = {
        favoritesCount: 0,
        playlistsCount: 0,
        localTracksCount: 0,
        historyCount: 0,
        databaseReady: false,
      };
      return wrapSuccess(overview);
    },
  );
}
