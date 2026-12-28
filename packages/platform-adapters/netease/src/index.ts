import { BasePlatformAdapter } from '@linnmusic/adapter-contract';

export class NetEaseAdapter extends BasePlatformAdapter {
  readonly id = 'netease' as const;
  readonly name = '网易云音乐';
}
