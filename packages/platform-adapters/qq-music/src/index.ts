import { BasePlatformAdapter } from '@linnmusic/adapter-contract';

export class QQMusicAdapter extends BasePlatformAdapter {
  readonly id = 'qq-music' as const;
  readonly name = 'QQ 音乐';
}
