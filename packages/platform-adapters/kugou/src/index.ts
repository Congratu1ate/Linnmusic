import { BasePlatformAdapter } from '@linnmusic/adapter-contract';

export class KugouAdapter extends BasePlatformAdapter {
  readonly id = 'kugou' as const;
  readonly name = '酷狗音乐';
}
