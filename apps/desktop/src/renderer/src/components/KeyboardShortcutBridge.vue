<template>
  <span v-if="false" hidden />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { resolveKeyboardShortcut } from '../services/keyboard-shortcuts';
import { usePlayerStore } from '../stores/player.store';

const playerStore = usePlayerStore();

function handleKeyDown(event: KeyboardEvent): void {
  const action = resolveKeyboardShortcut({
    key: event.key,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
    shiftKey: event.shiftKey,
    repeat: event.repeat,
    isComposing: event.isComposing,
    target: event.target,
  });
  if (!action) return;
  event.preventDefault();
  if (action === 'toggle-play') {
    playerStore.togglePlay();
  } else if (action === 'previous') {
    playerStore.previous();
  } else {
    playerStore.next();
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown);
});
</script>
