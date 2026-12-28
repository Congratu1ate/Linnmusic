import {
  createUnverifiedCapabilities,
  IPC_CHANNELS,
  IPC_REQUEST_SCHEMAS,
  PLATFORM_DESCRIPTORS,
  type PlatformStatusSummary,
} from '@linnmusic/shared';
import { registerValidatedIpcHandler, wrapSuccess } from '../security/ipc-guard';

export function registerPlatformIpcHandlers(): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.PLATFORM_LIST_CAPABILITIES,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.PLATFORM_LIST_CAPABILITIES],
    async () => {
      const summaries: PlatformStatusSummary[] = PLATFORM_DESCRIPTORS.map((descriptor) => ({
        id: descriptor.id,
        name: descriptor.displayName,
        regionScope: descriptor.regionScope,
        priority: descriptor.priority,
        verificationStatus: 'unverified',
        capabilities: createUnverifiedCapabilities(),
        notes: `${descriptor.officialDocsHint} — 待 DeepSeek Harness 核验官方接口权限后启用`,
      }));
      return wrapSuccess(summaries);
    },
  );
}
