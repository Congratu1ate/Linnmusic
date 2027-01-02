<template>
  <footer
    data-testid="global-player-bar"
    class="flex h-[var(--playerbar-height)] shrink-0 items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur-md"
  >
    <div class="flex min-w-0 flex-1 items-center gap-3">
      <div
        class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]"
      >
        <svg
          class="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
        >
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      </div>
      <div class="min-w-0">
        <p class="truncate text-sm font-medium text-[var(--text-primary)]">
          {{ currentTitle }}
        </p>
        <p class="truncate text-xs text-[var(--text-muted)]">
          {{ currentSubtitle }}
        </p>
      </div>
    </div>

    <div class="flex flex-1 flex-col items-center gap-1.5">
      <div class="flex items-center gap-3">
        <IconButton
          data-testid="player-shuffle"
          :label="appStore.isZh ? '随机播放' : 'Shuffle'"
          :data-active="playerStore.player.shuffle ? 'true' : 'false'"
          size="sm"
          :disabled="!hasQueue"
          @click="onToggleShuffle"
        >
          <span :class="playerStore.player.shuffle ? 'text-[var(--accent-primary)]' : ''">⇄</span>
        </IconButton>
        <IconButton
          :label="appStore.isZh ? '上一首' : 'Previous'"
          size="sm"
          :disabled="!hasQueue"
          @click="playerStore.previous()"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
          </svg>
        </IconButton>

        <button
          type="button"
          :disabled="!hasQueue"
          :aria-label="appStore.isZh ? '播放 / 暂停' : 'Play / Pause'"
          class="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white disabled:cursor-not-allowed disabled:opacity-40"
          @click="playerStore.togglePlay()"
        >
          <svg
            v-if="playerStore.player.status === 'playing'"
            class="h-4 w-4"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
          </svg>
          <svg v-else class="h-4 w-4 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>

        <IconButton
          :label="appStore.isZh ? '下一首' : 'Next'"
          size="sm"
          :disabled="!hasQueue"
          @click="playerStore.next()"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
          </svg>
        </IconButton>
        <IconButton
          data-testid="player-repeat"
          :label="repeatLabel"
          :data-repeat-mode="playerStore.player.repeatMode"
          size="sm"
          :disabled="!hasQueue"
          @click="onCycleRepeatMode"
        >
          <span
            :class="playerStore.player.repeatMode !== 'off' ? 'text-[var(--accent-primary)]' : ''"
          >
            {{ playerStore.player.repeatMode === 'one' ? '↻1' : '↻' }}
          </span>
        </IconButton>
      </div>

      <div class="flex w-full max-w-md items-center gap-2 text-[11px] text-[var(--text-muted)]">
        <span class="tabular-nums">{{ formatTime(playerStore.player.positionMs) }}</span>
        <input
          type="range"
          data-testid="player-seek"
          min="0"
          :max="Math.max(playerStore.player.durationMs, 1)"
          :value="playerStore.player.positionMs"
          :disabled="!hasQueue || playerStore.player.durationMs === 0"
          class="h-1 flex-1 accent-[var(--accent-primary)]"
          :aria-label="appStore.isZh ? '播放进度' : 'Seek'"
          @change="onSeek"
        />
        <span class="tabular-nums">{{ formatTime(playerStore.player.durationMs) }}</span>
      </div>
    </div>

    <div class="flex flex-1 items-center justify-end gap-3">
      <button
        type="button"
        data-testid="player-sleep-timer"
        :data-sleep-minutes="sleepTimerState.minutes"
        :data-sleep-remaining-ms="sleepTimerState.remainingMs"
        class="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        :aria-label="sleepTimerLabel"
        @click="onCycleSleepTimer"
      >
        {{ sleepTimerText }}
      </button>
      <button
        type="button"
        data-testid="player-rate"
        :data-rate="playerStore.player.playbackRate"
        class="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        :aria-label="
          appStore.isZh
            ? `播放速度 ${playerStore.player.playbackRate}×`
            : `Playback speed ${playerStore.player.playbackRate}×`
        "
        @click="onCyclePlaybackRate"
      >
        {{ playerStore.player.playbackRate }}×
      </button>
      <button
        type="button"
        data-testid="player-mute"
        class="text-xs text-[var(--text-muted)]"
        :aria-label="appStore.isZh ? '静音切换' : 'Toggle mute'"
        :aria-pressed="playerStore.player.muted"
        @click="onToggleMute"
      >
        {{ playerStore.player.muted ? '🔇' : '🔊' }}
      </button>
      <input
        type="range"
        data-testid="player-volume"
        min="0"
        max="100"
        :value="Math.round(playerStore.player.volume * 100)"
        class="hidden w-24 accent-[var(--accent-primary)] sm:block"
        :aria-label="appStore.isZh ? '音量' : 'Volume'"
        @input="onVolume"
      />
      <IconButton
        :label="appStore.isZh ? '打开沉浸播放页' : 'Open Immersive Player'"
        size="sm"
        @click="router.push('/player')"
      >
        <svg
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
        >
          <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
        </svg>
      </IconButton>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useRouter } from 'vue-router';
import { nextPlaybackRatePreset } from '@linnmusic/shared';
import { createDebouncedMutedSaver } from '../../services/mute-persistence';
import { createDebouncedPlaybackModeSaver } from '../../services/playback-mode-persistence';
import { createDebouncedPlaybackRateSaver } from '../../services/playback-rate-persistence';
import {
  createSleepTimer,
  formatSleepTimerRemaining,
  type SleepTimerState,
} from '../../services/sleep-timer';
import { createDebouncedVolumeSaver } from '../../services/volume-persistence';
import { useAppStore } from '../../stores/app.store';
import { usePlayerStore } from '../../stores/player.store';
import IconButton from '../ui/IconButton.vue';

const router = useRouter();
const appStore = useAppStore();
const playerStore = usePlayerStore();
const volumeSaver = createDebouncedVolumeSaver((defaultVolume) => {
  void appStore.updateSettings({ defaultVolume });
});
const muteSaver = createDebouncedMutedSaver((muted) => {
  void appStore.updateSettings({ muted });
});
const playbackModeSaver = createDebouncedPlaybackModeSaver((patch) => {
  void appStore.updateSettings(patch);
});
const playbackRateSaver = createDebouncedPlaybackRateSaver((playbackRate) => {
  void appStore.updateSettings({ playbackRate });
});
const sleepTimerState = ref<SleepTimerState>({ minutes: 0, remainingMs: 0 });
const sleepTimer = createSleepTimer({
  onChange: (state) => {
    sleepTimerState.value = state;
  },
  onExpire: () => {
    playerStore.pause();
  },
});
const sleepTimerLabel = computed(() => {
  const { minutes, remainingMs } = sleepTimerState.value;
  if (minutes === 0) {
    return appStore.isZh ? '睡眠定时器：关闭' : 'Sleep timer: off';
  }
  const remaining = formatSleepTimerRemaining(remainingMs);
  return appStore.isZh
    ? `睡眠定时器：${minutes} 分钟，剩余 ${remaining}`
    : `Sleep timer: ${minutes} minutes, ${remaining} remaining`;
});
const sleepTimerText = computed(() =>
  sleepTimerState.value.minutes === 0 ? '⏱' : `${sleepTimerState.value.minutes}m`,
);

const hasQueue = computed(() => playerStore.player.queueLength > 0);
const currentTitle = computed(
  () =>
    playerStore.player.currentTrack?.title ??
    (appStore.isZh ? 'Linnmusic 播放控制栏' : 'Linnmusic Player Bar'),
);
const currentSubtitle = computed(() => {
  const track = playerStore.player.currentTrack;
  if (track) {
    return `${track.artists.join(', ')}${track.album ? ` · ${track.album}` : ''}`;
  }
  return (
    playerStore.lastNotice ??
    (appStore.isZh
      ? '到本地音乐页扫描文件夹即可播放'
      : 'Scan a folder on the Local Music page to play')
  );
});
const repeatLabel = computed(() => {
  const mode = playerStore.player.repeatMode;
  if (!appStore.isZh) return `Repeat: ${mode}`;
  return mode === 'one' ? '单曲循环' : mode === 'all' ? '列表循环' : '不循环';
});

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function onSeek(event: Event): void {
  playerStore.seek(Number((event.target as HTMLInputElement).value));
}

function onVolume(event: Event): void {
  const volume = Number((event.target as HTMLInputElement).value) / 100;
  playerStore.setVolume(volume);
  volumeSaver.queue(volume);
}

function onToggleMute(): void {
  const muted = !playerStore.player.muted;
  playerStore.setMuted(muted);
  muteSaver.queue(muted);
}

function onCycleRepeatMode(): void {
  playerStore.cycleRepeatMode();
  playbackModeSaver.queue({ repeatMode: playerStore.player.repeatMode });
}

function onToggleShuffle(): void {
  playerStore.toggleShuffle();
  playbackModeSaver.queue({ shuffle: playerStore.player.shuffle });
}

function onCyclePlaybackRate(): void {
  const playbackRate = nextPlaybackRatePreset(playerStore.player.playbackRate);
  playerStore.setPlaybackRate(playbackRate);
  playbackRateSaver.queue(playbackRate);
}

function onCycleSleepTimer(): void {
  sleepTimer.cycle();
}

onBeforeUnmount(() => {
  volumeSaver.flush();
  muteSaver.flush();
  playbackModeSaver.flush();
  playbackRateSaver.flush();
  sleepTimer.dispose();
});
</script>
