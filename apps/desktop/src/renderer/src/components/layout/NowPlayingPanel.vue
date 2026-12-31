<template>
  <aside
    v-if="appStore.rightPanelOpen"
    data-testid="now-playing-panel"
    class="hidden w-[var(--panel-right-width)] shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4 lg:flex"
  >
    <div class="mb-4 flex items-center justify-between">
      <h2 class="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
        {{ appStore.isZh ? '当前播放与队列' : 'Current & Queue' }}
      </h2>
      <StatusBadge label="Idle" tone="neutral" />
    </div>

    <div
      class="flex aspect-square w-full flex-col items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-gradient-to-br from-[var(--bg-surface-elevated)] to-[var(--bg-canvas)] p-6 text-center"
    >
      <div
        class="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
      >
        <svg
          class="h-6 w-6"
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
      <p class="text-sm font-medium text-[var(--text-primary)]">
        {{ appStore.isZh ? '暂无正在播放的曲目' : 'Nothing Playing' }}
      </p>
      <p class="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
        {{
          appStore.isZh
            ? '播放器核心状态机将在 M1 阶段接入真实本地音频与队列。'
            : 'Player core and queue state machine will connect in M1.'
        }}
      </p>
    </div>

    <LyricsPanel class="mt-4 shrink-0" test-id="lyrics-now-playing" />

    <div class="mt-5 flex-1 space-y-3 border-t border-[var(--border-subtle)] pt-4">
      <div class="flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <span>{{ appStore.isZh ? '播放队列' : 'Queue' }}</span>
        <span>{{ playerStore.player.queueLength }}</span>
      </div>
      <div
        class="rounded-[var(--radius-md)] border border-dashed border-[var(--border-subtle)] p-3 text-xs text-[var(--text-muted)]"
      >
        {{
          appStore.isZh
            ? 'M0 架构占位：未加载任何模拟歌曲或虚假队列条目。'
            : 'M0 scaffold: zero mock tracks or fabricated queue items.'
        }}
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useAppStore } from '../../stores/app.store';
import { usePlayerStore } from '../../stores/player.store';
import LyricsPanel from '../LyricsPanel.vue';
import StatusBadge from '../ui/StatusBadge.vue';

const appStore = useAppStore();
const playerStore = usePlayerStore();
</script>
