import { IPC_CHANNELS, IPC_REQUEST_SCHEMAS } from '@linnmusic/shared';
import { registerValidatedIpcHandler, wrapSuccess } from '../security/ipc-guard';
import { getSearchEngine } from '../services/search.service';

export function registerSearchIpcHandlers(): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.SEARCH_QUERY,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.SEARCH_QUERY],
    async (input) => wrapSuccess(await getSearchEngine().search(input.keyword, input.options)),
  );
}
