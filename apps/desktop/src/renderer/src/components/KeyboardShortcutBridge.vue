<template>
  <span v-if="false" hidden />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import {
  SEEK_STEP_MS,
  clampSeekPosition,
  resolveKeyboardShortcut,
} from '../services/keyboard-shortcuts';
import { usePlayerStore } from '../stores/player.store';

const playerStore = usePlayerStore();

function handleKeyDown(event: KeyboardEvent): void {
  const action = resolveKeyboardShortcut(
    {
      key: event.key,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
      repeat: event.repeat,
      isComposing: event.isComposing,
      target: event.target,
    },
    {
      hasTrack: playerStore.player.currentTrack !== null,
      durationMs: playerStore.player.durationMs,
    },
  );
  if (!action) return;
  event.preventDefault();
  if (action === 'toggle-play') {
    playerStore.togglePlay();
  } else if (action === 'previous') {
    playerStore.previous();
  } else if (action === 'next') {
    playerStore.next();
  } else {
    const state = playerStore.player;
    const delta = action === 'seek-backward' ? -SEEK_STEP_MS : SEEK_STEP_MS;
    playerStore.seek(clampSeekPosition(state.positionMs, delta, state.durationMs));
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown);
});
</script>
