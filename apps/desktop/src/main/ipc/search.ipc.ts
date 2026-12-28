import { errResult, IPC_CHANNELS, IPC_REQUEST_SCHEMAS } from '@linnmusic/shared';
import { registerValidatedIpcHandler } from '../security/ipc-guard';

export function registerSearchIpcHandlers(): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.SEARCH_QUERY,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.SEARCH_QUERY],
    async () => {
      return errResult(
        'NOT_IMPLEMENTED',
        '聚合搜索引擎将在 M2 阶段由 DeepSeek Harness 实现，M0 阶段不返回模拟搜索结果。',
      );
    },
  );
}
