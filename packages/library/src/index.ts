import type { LibraryOverview, LocalTrackMeta } from '@linnmusic/shared';

export interface LocalLibraryScanner {
  scanFolders(folderPaths: readonly string[]): Promise<LocalTrackMeta[]>;
  getOverview(): Promise<LibraryOverview>;
}

export const LIBRARY_MODULE_INFO = {
  packageName: '@linnmusic/library',
  owner: 'DeepSeek Harness',
  targetMilestone: 'M1 / M4',
} as const;
