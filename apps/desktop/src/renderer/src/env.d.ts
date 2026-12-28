/// <reference types="vite/client" />

import type { LinnmusicBridgeApi } from '@linnmusic/shared';

declare global {
  interface Window {
    linnmusic?: LinnmusicBridgeApi;
  }
}

export {};
