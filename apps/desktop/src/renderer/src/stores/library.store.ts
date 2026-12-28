import { defineStore } from 'pinia';
import type {
  FavoriteWithPlayback,
  HistoryWithPlayback,
  LibraryOverview,
  Playlist,
  SearchHistoryEntry,
  TrackWithPlayback,
  UnifiedTrack,
} from '@linnmusic/shared';
import { desktopBridge } from '../services/bridge';

/**
 * Renderer view of the persisted library (SQLite in main process).
 * All reads/writes go through whitelisted IPC; nothing is cached to disk here.
 */
interface LibraryStoreState {
  overview: LibraryOverview | null;
  favorites: FavoriteWithPlayback[];
  playlists: Playlist[];
  history: HistoryWithPlayback[];
  searchHistory: SearchHistoryEntry[];
  playlistTracks: Record<string, TrackWithPlayback[]>;
  lastNotice: string | null;
}

export const useLibraryStore = defineStore('library', {
  state: (): LibraryStoreState => ({
    overview: null,
    favorites: [],
    playlists: [],
    history: [],
    searchHistory: [],
    playlistTracks: {},
    lastNotice: null,
  }),
  getters: {
    favoriteIds(state): Set<string> {
      return new Set(state.favorites.map((f) => f.track.id));
    },
    isFavorite(): (trackId: string) => boolean {
      return (trackId: string) => this.favoriteIds.has(trackId);
    },
  },
  actions: {
    async refreshAll(): Promise<void> {
      if (!desktopBridge.isAvailable()) {
        return;
      }
      const [overview, favorites, playlists, history, searchHistory] = await Promise.all([
        desktopBridge.getLibraryOverview(),
        desktopBridge.listFavorites(),
        desktopBridge.listPlaylists(),
        desktopBridge.listHistory(100),
        desktopBridge.listSearchHistory(),
      ]);
      if (overview.ok) this.overview = overview.data;
      if (favorites.ok) this.favorites = favorites.data;
      if (playlists.ok) this.playlists = playlists.data;
      if (history.ok) this.history = history.data;
      if (searchHistory.ok) this.searchHistory = searchHistory.data;
    },

    async toggleFavorite(track: UnifiedTrack): Promise<void> {
      const res = await desktopBridge.toggleFavorite(track);
      if (!res.ok) {
        this.lastNotice = res.error.message;
        return;
      }
      this.lastNotice = res.data.favorited ? '已加入收藏。' : '已取消收藏。';
      await this.refreshAll();
    },

    async createPlaylist(name: string): Promise<Playlist | null> {
      const res = await desktopBridge.createPlaylist(name);
      if (!res.ok) {
        this.lastNotice = res.error.message;
        return null;
      }
      await this.refreshAll();
      return res.data;
    },

    async renamePlaylist(playlistId: string, name: string): Promise<void> {
      const res = await desktopBridge.renamePlaylist(playlistId, name);
      if (!res.ok) {
        this.lastNotice = res.error.message;
        return;
      }
      await this.refreshAll();
    },

    async deletePlaylist(playlistId: string): Promise<void> {
      const res = await desktopBridge.deletePlaylist(playlistId);
      if (!res.ok) {
        this.lastNotice = res.error.message;
        return;
      }
      delete this.playlistTracks[playlistId];
      await this.refreshAll();
    },

    async loadPlaylistTracks(playlistId: string): Promise<TrackWithPlayback[]> {
      const res = await desktopBridge.listPlaylistTracks(playlistId);
      if (!res.ok) {
        this.lastNotice = res.error.message;
        return [];
      }
      this.playlistTracks[playlistId] = res.data;
      return res.data;
    },

    async addToPlaylist(playlistId: string, track: UnifiedTrack): Promise<void> {
      const res = await desktopBridge.addToPlaylist(playlistId, track);
      if (!res.ok) {
        this.lastNotice = res.error.message;
        return;
      }
      this.lastNotice = '已加入歌单。';
      await this.loadPlaylistTracks(playlistId);
      await this.refreshAll();
    },

    async removeFromPlaylist(playlistId: string, trackId: string): Promise<void> {
      const res = await desktopBridge.removeFromPlaylist(playlistId, trackId);
      if (!res.ok) {
        this.lastNotice = res.error.message;
        return;
      }
      await this.loadPlaylistTracks(playlistId);
      await this.refreshAll();
    },

    async movePlaylistTrack(playlistId: string, trackId: string, direction: -1 | 1): Promise<void> {
      const tracks = this.playlistTracks[playlistId] ?? (await this.loadPlaylistTracks(playlistId));
      const ids = tracks.map((t) => t.track.id);
      const index = ids.indexOf(trackId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= ids.length) {
        return;
      }
      const [moved] = ids.splice(index, 1);
      if (moved) ids.splice(target, 0, moved);
      const res = await desktopBridge.reorderPlaylist(playlistId, ids);
      if (!res.ok) {
        this.lastNotice = res.error.message;
        return;
      }
      await this.loadPlaylistTracks(playlistId);
    },

    async recordSearch(keyword: string): Promise<void> {
      const res = await desktopBridge.recordSearch(keyword);
      if (res.ok) {
        const list = await desktopBridge.listSearchHistory();
        if (list.ok) this.searchHistory = list.data;
      }
    },

    async clearSearchHistory(): Promise<void> {
      const res = await desktopBridge.clearSearchHistory();
      if (res.ok) {
        this.searchHistory = [];
      }
    },
  },
});
