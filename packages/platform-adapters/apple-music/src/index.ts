import { BasePlatformAdapter } from '@linnmusic/adapter-contract';

export class AppleMusicAdapter extends BasePlatformAdapter {
  readonly id = 'apple-music' as const;
  readonly name = 'Apple Music';
}
