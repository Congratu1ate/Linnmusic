import {
  createInitialPlayerState,
  errResult,
  IPC_CHANNELS,
  IPC_REQUEST_SCHEMAS,
} from '@linnmusic/shared';
import { registerValidatedIpcHandler, wrapSuccess } from '../security/ipc-guard';

export function registerPlayerIpcHandlers(): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.PLAYER_GET_STATE,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.PLAYER_GET_STATE],
    async () => {
      return wrapSuccess(createInitialPlayerState());
    },
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.PLAYER_PLAY_TRACK,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.PLAYER_PLAY_TRACK],
    async () => {
      return errResult(
        'NOT_IMPLEMENTED',
        '本地与混合播放核心将在 M1/M3 阶段实现，M0 阶段不模拟播放状态。',
      );
    },
  );
}
