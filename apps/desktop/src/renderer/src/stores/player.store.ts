import { defineStore } from 'pinia';
import { createInitialPlayerState, type PlayerState } from '@linnmusic/shared';
import { desktopBridge } from '../services/bridge';

interface PlayerStoreState {
  player: PlayerState;
  lastNotice: string | null;
}

export const usePlayerStore = defineStore('player', {
  state: (): PlayerStoreState => ({
    player: createInitialPlayerState(),
    lastNotice: null,
  }),
  actions: {
    async syncFromMain(): Promise<void> {
      if (!desktopBridge.isAvailable()) {
        return;
      }
      const res = await desktopBridge.getPlayerState();
      if (res.ok) {
        this.player = res.data;
      }
    },
  },
});
