<template>
  <section
    :data-testid="testId"
    class="rounded-[var(--radius-md)] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
  >
    <h3 class="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
      {{ view.title }}
    </h3>
    <p class="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{{ view.message }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { resolveLyricsPlaceholder } from '../services/lyrics-placeholder';
import { useAppStore } from '../stores/app.store';
import { usePlayerStore } from '../stores/player.store';

withDefaults(defineProps<{ testId?: string }>(), { testId: 'lyrics-section' });

const appStore = useAppStore();
const playerStore = usePlayerStore();
const view = computed(() =>
  resolveLyricsPlaceholder(playerStore.player.currentTrack, appStore.settings.locale),
);
</script>
