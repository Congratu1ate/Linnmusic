export {
  InMemoryLocalLibrary,
  SUPPORTED_AUDIO_EXTENSIONS,
  isSupportedAudioFile,
  localTrackId,
  localTrackToUnified,
  readLocalTrackMeta,
  scanLocalFolders,
  type LocalLibraryScanner,
  type ScanError,
  type ScanOptions,
  type ScanResult,
  type SupportedAudioExtension,
} from './scanner';

export const LIBRARY_MODULE_INFO = {
  packageName: '@linnmusic/library',
  owner: 'Linnmusic core team',
  targetMilestone: 'M1 / M4',
} as const;
