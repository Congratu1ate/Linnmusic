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
          {{ appStore.isZh ? 'Linnmusic 播放控制栏' : 'Linnmusic Player Bar' }}
        </p>
        <p class="truncate text-xs text-[var(--text-muted)]">
          {{
            appStore.isZh
              ? 'One Search, All Music. · 音频引擎将在 M1/M3 接入'
              : 'One Search, All Music. · Audio engine arrives in M1/M3'
          }}
        </p>
      </div>
    </div>

    <div class="flex flex-1 flex-col items-center gap-1.5">
      <div class="flex items-center gap-3">
        <IconButton :label="appStore.isZh ? '上一首 (M1)' : 'Previous (M1)'" size="sm" disabled>
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
          </svg>
        </IconButton>

        <button
          type="button"
          disabled
          :aria-label="appStore.isZh ? '播放 / 暂停 (M1)' : 'Play / Pause (M1)'"
          class="flex h-9 w-9 cursor-not-allowed items-center justify-center rounded-full bg-[var(--accent-primary)]/40 text-white/70"
        >
          <svg class="h-4 w-4 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>

        <IconButton :label="appStore.isZh ? '下一首 (M1)' : 'Next (M1)'" size="sm" disabled>
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
          </svg>
        </IconButton>
      </div>

      <div class="flex w-full max-w-md items-center gap-2 text-[11px] text-[var(--text-muted)]">
        <span class="tabular-nums">00:00</span>
        <div class="h-1 flex-1 overflow-hidden rounded-full bg-[var(--bg-surface-elevated)]">
          <div class="h-full w-0 bg-[var(--accent-primary)]" />
        </div>
        <span class="tabular-nums">00:00</span>
      </div>
    </div>

    <div class="flex flex-1 items-center justify-end gap-3">
      <div class="hidden items-center gap-2 text-xs text-[var(--text-muted)] sm:flex">
        <span>Vol {{ Math.round(playerStore.player.volume * 100) }}%</span>
      </div>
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
import { useRouter } from 'vue-router';
import { useAppStore } from '../../stores/app.store';
import { usePlayerStore } from '../../stores/player.store';
import IconButton from '../ui/IconButton.vue';

const router = useRouter();
const appStore = useAppStore();
const playerStore = usePlayerStore();
</script>
