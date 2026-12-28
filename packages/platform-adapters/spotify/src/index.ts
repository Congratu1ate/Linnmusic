import { BasePlatformAdapter } from '@linnmusic/adapter-contract';

export class SpotifyAdapter extends BasePlatformAdapter {
  readonly id = 'spotify' as const;
  readonly name = 'Spotify';
}
