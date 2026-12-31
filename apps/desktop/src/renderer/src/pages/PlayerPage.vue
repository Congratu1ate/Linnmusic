<template>
  <div class="mx-auto max-w-5xl space-y-6" data-testid="page-player">
    <GlassPanel
      glass
      elevated
      class="flex min-h-[380px] flex-col items-center justify-center p-10 text-center"
    >
      <div
        class="mb-6 flex h-44 w-44 items-center justify-center rounded-[var(--radius-xl)] border border-[var(--border-strong)] bg-gradient-to-br from-[var(--accent-primary)]/25 via-[var(--bg-surface-elevated)] to-[var(--accent-secondary)]/20 shadow-[var(--shadow-elevated)]"
      >
        <svg
          class="h-16 w-16 text-[var(--accent-primary)]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        >
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      </div>
      <StatusBadge tone="accent" label="Immersive Player Canvas · M0" />
      <h1 class="mt-4 text-xl font-semibold text-[var(--text-primary)]">
        {{ appStore.isZh ? '沉浸式播放空间' : 'Immersive Playback Space' }}
      </h1>
      <p class="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
        {{
          appStore.isZh
            ? '这里将在 M1/M4 呈现大尺寸专辑封面、动态氛围背景、歌词联动与混合播放控制。'
            : 'Large album artwork, ambient backdrop, synced lyrics, and hybrid playback controls will appear here in M1/M4.'
        }}
      </p>
    </GlassPanel>

    <LyricsPanel test-id="lyrics-player" />
  </div>
</template>

<script setup lang="ts">
import LyricsPanel from '../components/LyricsPanel.vue';
import GlassPanel from '../components/ui/GlassPanel.vue';
import StatusBadge from '../components/ui/StatusBadge.vue';
import { useAppStore } from '../stores/app.store';

const appStore = useAppStore();
</script>
