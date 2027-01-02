import { defineStore } from 'pinia';
import {
  createInitialPlayerState,
  type PlayerState,
  type RepeatMode,
  type ScannedLocalTrack,
  type TrackWithPlayback,
  type UnifiedTrack,
} from '@linnmusic/shared';
import { PlayerEngine } from '@linnmusic/player-core';
import { desktopBridge } from '../services/bridge';

/**
 * Renderer playback wiring (M1): PlayerEngine owns queue/policy,
 * an HTMLAudioElement owns actual local-file audio output.
 * Platform (online) playback arrives in M3 through the same engine.
 */
const engine = new PlayerEngine();
const playbackUrls = new Map<string, string>();
let audio: HTMLAudioElement | null = null;
let engineBound = false;

function localToUnified(track: ScannedLocalTrack): UnifiedTrack {
  return {
    id: track.id,
    title: track.title,
    artists: track.artists.length > 0 ? track.artists : ['Unknown Artist'],
    ...(track.album ? { album: track.album } : {}),
    ...(track.durationMs !== undefined ? { durationMs: track.durationMs } : {}),
    platform: 'local',
    platformTrackId: track.filePath,
    availability: track.fileMissing ? 'unavailable' : 'playable',
  };
}

function isPlaybackAbort(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

interface PlayerStoreState {
  player: PlayerState;
  queue: UnifiedTrack[];
  currentIndex: number;
  localTracks: ScannedLocalTrack[];
  scanning: boolean;
  lastNotice: string | null;
}

export const usePlayerStore = defineStore('player', {
  state: (): PlayerStoreState => ({
    player: createInitialPlayerState(),
    queue: [],
    currentIndex: -1,
    localTracks: [],
    scanning: false,
    lastNotice: null,
  }),
  actions: {
    ensureAudio(): HTMLAudioElement {
      if (!audio) {
        audio = new Audio();
        audio.preload = 'metadata';
        audio.playbackRate = engine.getState().playbackRate;
        audio.addEventListener('timeupdate', () => {
          if (!audio) return;
          engine.updateProgress(audio.currentTime * 1000, audio.duration * 1000 || undefined);
          const next = engine.getState();
          if (next.positionMs !== this.player.positionMs) {
            this.player = next;
          }
        });
        audio.addEventListener('loadedmetadata', () => {
          if (!audio) return;
          engine.updateProgress(audio.currentTime * 1000, audio.duration * 1000 || undefined);
          this.player = engine.getState();
        });
        audio.addEventListener('ended', () => {
          engine.handleEnded();
        });
        audio.addEventListener('error', () => {
          if (engine.getCurrentTrack()) {
            engine.setStatus('error');
            this.lastNotice = '本地文件播放失败，文件可能已移动或格式不受支持。';
          }
        });
      }
      if (!engineBound) {
        engineBound = true;
        engine.subscribe((event) => {
          if (event.type === 'queue-changed') {
            this.queue = [...event.queue];
            this.currentIndex = event.currentIndex;
          } else if (event.type === 'track-changed') {
            this.currentIndex = event.index;
            this.loadCurrentTrack();
            const track = engine.getCurrentTrack();
            if (track && engine.getState().status === 'playing') {
              void desktopBridge.recordPlay(track);
            }
          } else {
            this.player = event.state;
            this.syncAudioTransport();
          }
        });
      }
      return audio;
    },

    loadCurrentTrack(): void {
      const el = this.ensureAudio();
      const track = engine.getCurrentTrack();
      const url = track ? playbackUrls.get(track.id) : undefined;
      if (!track || !url) {
        el.pause();
        el.removeAttribute('src');
        return;
      }
      if (el.src !== url) {
        el.src = url;
        el.load();
      }
      el.volume = engine.getState().volume;
      el.muted = engine.getState().muted;
      el.playbackRate = engine.getState().playbackRate;
      if (engine.getState().status === 'playing') {
        const trackId = track.id;
        void el.play().catch((error: unknown) => {
          // Loading another source aborts the previous play() promise; that
          // AbortError must not pause the newly selected track.
          if (isPlaybackAbort(error)) return;
          if (engine.getCurrentTrack()?.id !== trackId) return;
          engine.setStatus('paused');
          this.lastNotice = '浏览器阻止了自动播放，请再点一次播放。';
        });
      }
    },

    syncAudioTransport(): void {
      if (!audio) return;
      const state = engine.getState();
      audio.volume = state.volume;
      audio.muted = state.muted;
      audio.playbackRate = state.playbackRate;
      if (state.status === 'playing' && audio.paused && audio.src) {
        void audio.play().catch((error: unknown) => {
          if (isPlaybackAbort(error)) return;
          if (engine.getState().status === 'playing') engine.setStatus('paused');
        });
      } else if (state.status !== 'playing' && !audio.paused) {
        audio.pause();
      }
    },

    async syncFromMain(): Promise<void> {
      this.ensureAudio();
      if (!desktopBridge.isAvailable()) {
        return;
      }
      const res = await desktopBridge.getPlayerState();
      if (res.ok && engine.getQueue().length === 0) {
        this.player = res.data;
      }
    },

    async scanLocalFolders(): Promise<void> {
      this.ensureAudio();
      this.scanning = true;
      this.lastNotice = null;
      try {
        const res = await desktopBridge.pickAndScanLocalFolders();
        if (!res.ok) {
          this.lastNotice = res.error.message;
          return;
        }
        if (res.data.canceled) {
          return;
        }
        const known = new Map(this.localTracks.map((t) => [t.id, t]));
        for (const track of res.data.tracks) {
          known.set(track.id, track);
          playbackUrls.set(track.id, track.playbackUrl);
        }
        this.localTracks = [...known.values()];
        this.lastNotice =
          res.data.errorCount > 0
            ? `已扫描 ${res.data.tracks.length} 首，${res.data.errorCount} 个文件/文件夹读取失败。`
            : `已扫描 ${res.data.tracks.length} 首本地音乐。`;
      } finally {
        this.scanning = false;
      }
    },

    /** Restore the persisted local index after restart. */
    async loadPersistedLocalTracks(): Promise<void> {
      this.ensureAudio();
      if (!desktopBridge.isAvailable()) {
        return;
      }
      const res = await desktopBridge.listLocalTracks();
      if (!res.ok) {
        return;
      }
      const known = new Map(this.localTracks.map((t) => [t.id, t]));
      for (const track of res.data) {
        known.set(track.id, track);
        playbackUrls.set(track.id, track.playbackUrl);
      }
      this.localTracks = [...known.values()];
    },

    /** Play stored tracks (favorites / playlist / history). */
    playStoredTracks(items: readonly TrackWithPlayback[], startIndex: number): void {
      this.ensureAudio();
      const playable = items.filter((item) => item.playbackUrl);
      if (playable.length === 0) {
        this.lastNotice = '这些歌曲暂时无法播放（文件可能已移动）。';
        return;
      }
      for (const item of playable) {
        if (item.playbackUrl) playbackUrls.set(item.track.id, item.playbackUrl);
      }
      const startId = items[startIndex]?.track.id;
      const start = Math.max(
        0,
        playable.findIndex((item) => item.track.id === startId),
      );
      engine.setQueue(
        playable.map((item) => item.track),
        start,
        true,
      );
      this.loadCurrentTrack();
    },

    playLocalTracks(tracks: readonly ScannedLocalTrack[], startIndex: number): void {
      this.ensureAudio();
      for (const track of tracks) {
        playbackUrls.set(track.id, track.playbackUrl);
      }
      engine.setQueue(tracks.map(localToUnified), startIndex, true);
      this.loadCurrentTrack();
    },

    /** Starts or resumes playback without pausing an already-playing track. */
    play(): void {
      this.ensureAudio();
      if (!engine.play()) {
        this.lastNotice = '队列为空，先到本地音乐页扫描并选择歌曲。';
      }
    },

    /** Pauses current playback without starting a paused track. */
    pause(): void {
      this.ensureAudio();
      engine.pause();
    },

    togglePlay(): void {
      if (engine.getState().status === 'playing') {
        this.pause();
      } else {
        this.play();
      }
    },

    next(): void {
      this.ensureAudio();
      engine.next(false);
    },

    previous(): void {
      this.ensureAudio();
      const before = engine.getCurrentIndex();
      engine.previous();
      if (engine.getCurrentIndex() === before && audio) {
        audio.currentTime = engine.getState().positionMs / 1000;
      }
    },

    seek(positionMs: number): void {
      this.ensureAudio();
      const clamped = engine.seek(positionMs);
      if (audio && audio.src) {
        audio.currentTime = clamped / 1000;
      }
    },

    setVolume(volume: number): void {
      this.ensureAudio();
      engine.setVolume(volume);
    },

    setMuted(muted: boolean): void {
      this.ensureAudio();
      engine.setMuted(muted);
    },

    setPlaybackRate(playbackRate: number): void {
      this.ensureAudio();
      engine.setPlaybackRate(playbackRate);
    },

    setRepeatMode(mode: RepeatMode): void {
      this.ensureAudio();
      engine.setRepeatMode(mode);
    },

    setShuffle(shuffle: boolean): void {
      this.ensureAudio();
      engine.setShuffle(shuffle);
    },

    toggleMuted(): void {
      this.ensureAudio();
      engine.toggleMuted();
    },

    cycleRepeatMode(): void {
      this.ensureAudio();
      engine.cycleRepeatMode();
    },

    toggleShuffle(): void {
      this.ensureAudio();
      engine.setShuffle(!engine.getState().shuffle);
    },
  },
});
