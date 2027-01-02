import {
  createInitialPlayerState,
  DEFAULT_PLAYBACK_RATE,
  normalizePlaybackRate,
  type PlayerState,
  type RepeatMode,
  type UnifiedTrack,
} from '@linnmusic/shared';

export type PlayerEngineEvent =
  | { type: 'state-changed'; state: PlayerState }
  | { type: 'track-changed'; track: UnifiedTrack | null; index: number }
  | { type: 'queue-changed'; queue: readonly UnifiedTrack[]; currentIndex: number };

export type PlayerEngineListener = (event: PlayerEngineEvent) => void;

export interface PlayerEngineOptions {
  /** Injectable RNG in [0, 1) for deterministic shuffle in tests. */
  random?: () => number;
  initialVolume?: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/**
 * Pure playback queue + state machine (M1).
 *
 * Owns queue order, repeat/shuffle policy and transport state. It does not
 * touch any audio device: the renderer binds an HTMLAudioElement to the
 * state it publishes, and platform adapters (M3) bind through the same
 * surface. That keeps the policy unit-testable without Electron or a DOM.
 */
export class PlayerEngine {
  private queue: UnifiedTrack[] = [];
  private currentIndex = -1;
  private status: PlayerState['status'] = 'idle';
  private positionMs = 0;
  private durationMs = 0;
  private volume: number;
  private muted = false;
  private playbackRate: number = DEFAULT_PLAYBACK_RATE;
  private repeatMode: RepeatMode = 'off';
  private shuffle = false;
  private shuffleHistory: number[] = [];
  private readonly random: () => number;
  private readonly listeners = new Set<PlayerEngineListener>();

  constructor(options: PlayerEngineOptions = {}) {
    this.random = options.random ?? Math.random;
    this.volume = clamp(options.initialVolume ?? createInitialPlayerState().volume, 0, 1);
  }

  subscribe(listener: PlayerEngineListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(event: PlayerEngineEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  private emitState(): void {
    this.emit({ type: 'state-changed', state: this.getState() });
  }

  private emitQueue(): void {
    this.emit({ type: 'queue-changed', queue: this.getQueue(), currentIndex: this.currentIndex });
  }

  getQueue(): readonly UnifiedTrack[] {
    return [...this.queue];
  }

  getCurrentIndex(): number {
    return this.currentIndex;
  }

  getCurrentTrack(): UnifiedTrack | null {
    return this.currentIndex >= 0 ? (this.queue[this.currentIndex] ?? null) : null;
  }

  getState(): PlayerState {
    return {
      status: this.status,
      currentTrack: this.getCurrentTrack(),
      positionMs: Math.round(this.positionMs),
      durationMs: Math.round(this.durationMs),
      volume: this.volume,
      muted: this.muted,
      playbackRate: this.playbackRate,
      repeatMode: this.repeatMode,
      shuffle: this.shuffle,
      queueLength: this.queue.length,
    };
  }

  setQueue(tracks: readonly UnifiedTrack[], startIndex = -1, autoplay = false): void {
    this.queue = [...tracks];
    this.shuffleHistory = [];
    this.positionMs = 0;
    if (startIndex >= 0 && startIndex < this.queue.length) {
      this.currentIndex = startIndex;
      this.durationMs = this.getCurrentTrack()?.durationMs ?? 0;
      this.status = autoplay ? 'playing' : 'paused';
    } else {
      this.currentIndex = -1;
      this.durationMs = 0;
      this.status = 'idle';
    }
    this.emitQueue();
    this.emit({ type: 'track-changed', track: this.getCurrentTrack(), index: this.currentIndex });
    this.emitState();
  }

  enqueue(track: UnifiedTrack): number {
    this.queue.push(track);
    this.emitQueue();
    this.emitState();
    return this.queue.length - 1;
  }

  insertNext(track: UnifiedTrack): number {
    const at = this.currentIndex >= 0 ? this.currentIndex + 1 : 0;
    this.queue.splice(at, 0, track);
    this.shuffleHistory = this.shuffleHistory.map((i) => (i >= at ? i + 1 : i));
    this.emitQueue();
    this.emitState();
    return at;
  }

  removeAt(index: number): UnifiedTrack | null {
    if (index < 0 || index >= this.queue.length) {
      return null;
    }
    const [removed] = this.queue.splice(index, 1);
    this.shuffleHistory = this.shuffleHistory
      .filter((i) => i !== index)
      .map((i) => (i > index ? i - 1 : i));
    if (index < this.currentIndex) {
      this.currentIndex -= 1;
    } else if (index === this.currentIndex) {
      if (this.currentIndex >= this.queue.length) {
        this.currentIndex = this.queue.length - 1;
      }
      this.positionMs = 0;
      this.durationMs = this.getCurrentTrack()?.durationMs ?? 0;
      if (this.currentIndex < 0) {
        this.status = 'idle';
      } else if (this.status === 'playing') {
        this.status = 'paused';
      }
      this.emit({ type: 'track-changed', track: this.getCurrentTrack(), index: this.currentIndex });
    }
    this.emitQueue();
    this.emitState();
    return removed ?? null;
  }

  move(fromIndex: number, toIndex: number): boolean {
    if (
      fromIndex < 0 ||
      fromIndex >= this.queue.length ||
      toIndex < 0 ||
      toIndex >= this.queue.length ||
      fromIndex === toIndex
    ) {
      return false;
    }
    const [track] = this.queue.splice(fromIndex, 1);
    if (!track) {
      return false;
    }
    this.queue.splice(toIndex, 0, track);
    const remap = (i: number): number => {
      if (i === fromIndex) return toIndex;
      if (fromIndex < toIndex && i > fromIndex && i <= toIndex) return i - 1;
      if (toIndex < fromIndex && i >= toIndex && i < fromIndex) return i + 1;
      return i;
    };
    if (this.currentIndex >= 0) {
      this.currentIndex = remap(this.currentIndex);
    }
    this.shuffleHistory = this.shuffleHistory.map(remap);
    this.emitQueue();
    this.emitState();
    return true;
  }

  clearQueue(keepCurrent = false): void {
    const current = keepCurrent ? this.getCurrentTrack() : null;
    this.queue = current ? [current] : [];
    this.currentIndex = current ? 0 : -1;
    this.shuffleHistory = [];
    if (!current) {
      this.status = 'idle';
      this.positionMs = 0;
      this.durationMs = 0;
      this.emit({ type: 'track-changed', track: null, index: -1 });
    }
    this.emitQueue();
    this.emitState();
  }

  private startAt(index: number): boolean {
    if (index < 0 || index >= this.queue.length) {
      return false;
    }
    this.currentIndex = index;
    this.positionMs = 0;
    this.durationMs = this.getCurrentTrack()?.durationMs ?? 0;
    this.status = 'playing';
    this.emit({ type: 'track-changed', track: this.getCurrentTrack(), index });
    this.emitState();
    return true;
  }

  play(target?: number | UnifiedTrack): boolean {
    if (typeof target === 'number') {
      return this.startAt(target);
    }
    if (target) {
      const existing = this.queue.findIndex((t) => t.id === target.id);
      return this.startAt(existing >= 0 ? existing : this.enqueue(target));
    }
    if (this.currentIndex >= 0) {
      this.status = 'playing';
      this.emitState();
      return true;
    }
    return this.queue.length > 0 ? this.startAt(0) : false;
  }

  pause(): void {
    if (this.status === 'playing' || this.status === 'loading') {
      this.status = 'paused';
      this.emitState();
    }
  }

  resume(): boolean {
    return this.play();
  }

  stop(): void {
    this.status = 'idle';
    this.positionMs = 0;
    this.emitState();
  }

  private pickShuffleIndex(): number {
    const candidates = this.queue
      .map((_, i) => i)
      .filter((i) => i !== this.currentIndex && !this.shuffleHistory.includes(i));
    if (candidates.length === 0) {
      return -1;
    }
    return candidates[Math.floor(this.random() * candidates.length)] ?? -1;
  }

  /**
   * Advance to the next track. `auto` = current track ended naturally:
   * repeat-one restarts it, repeat-off stops at the queue end.
   * Manual next ignores repeat-one and wraps only under repeat-all.
   */
  next(auto = false): boolean {
    if (this.queue.length === 0) {
      return false;
    }
    if (auto && this.repeatMode === 'one' && this.currentIndex >= 0) {
      return this.startAt(this.currentIndex);
    }
    if (this.shuffle && this.queue.length > 1) {
      if (this.currentIndex >= 0) {
        this.shuffleHistory.push(this.currentIndex);
      }
      let pick = this.pickShuffleIndex();
      if (pick < 0) {
        if (auto && this.repeatMode === 'off') {
          this.shuffleHistory = [];
          this.status = 'idle';
          this.positionMs = 0;
          this.emitState();
          return false;
        }
        this.shuffleHistory = [];
        pick = this.pickShuffleIndex();
      }
      return pick >= 0 ? this.startAt(pick) : false;
    }
    const nextIndex = this.currentIndex + 1;
    if (nextIndex < this.queue.length) {
      return this.startAt(nextIndex);
    }
    if (this.repeatMode === 'all' || (!auto && this.repeatMode === 'one')) {
      return this.startAt(0);
    }
    if (auto) {
      this.status = 'idle';
      this.positionMs = 0;
      this.emitState();
    }
    return false;
  }

  previous(): boolean {
    if (this.queue.length === 0) {
      return false;
    }
    if (this.positionMs > 3000 && this.currentIndex >= 0) {
      this.positionMs = 0;
      this.status = 'playing';
      this.emitState();
      return true;
    }
    if (this.shuffle && this.shuffleHistory.length > 0) {
      const prev = this.shuffleHistory.pop();
      return prev !== undefined ? this.startAt(prev) : false;
    }
    const prevIndex = this.currentIndex - 1;
    if (prevIndex >= 0) {
      return this.startAt(prevIndex);
    }
    if (this.repeatMode === 'all') {
      return this.startAt(this.queue.length - 1);
    }
    if (this.currentIndex >= 0) {
      this.positionMs = 0;
      this.emitState();
      return true;
    }
    return false;
  }

  handleEnded(): boolean {
    return this.next(true);
  }

  seek(positionMs: number): number {
    const upper = this.durationMs > 0 ? this.durationMs : Number.MAX_SAFE_INTEGER;
    this.positionMs = clamp(Math.round(positionMs), 0, upper);
    this.emitState();
    return this.positionMs;
  }

  updateProgress(positionMs: number, durationMs?: number): void {
    this.positionMs = Math.max(0, positionMs);
    if (durationMs !== undefined && durationMs > 0) {
      this.durationMs = durationMs;
    }
  }

  setStatus(status: PlayerState['status']): void {
    this.status = status;
    this.emitState();
  }

  setVolume(volume: number): number {
    this.volume = clamp(volume, 0, 1);
    if (this.volume > 0) {
      this.muted = false;
    }
    this.emitState();
    return this.volume;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.emitState();
  }

  setPlaybackRate(playbackRate: number): number {
    this.playbackRate = normalizePlaybackRate(playbackRate);
    this.emitState();
    return this.playbackRate;
  }

  toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setRepeatMode(mode: RepeatMode): void {
    this.repeatMode = mode;
    this.emitState();
  }

  cycleRepeatMode(): RepeatMode {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    const nextMode = order[(order.indexOf(this.repeatMode) + 1) % order.length] ?? 'off';
    this.setRepeatMode(nextMode);
    return nextMode;
  }

  setShuffle(shuffle: boolean): void {
    this.shuffle = shuffle;
    this.shuffleHistory = [];
    this.emitState();
  }
}
