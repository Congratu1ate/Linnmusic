<template>
  <AppShell />
  <MediaSessionBridge />
  <KeyboardShortcutBridge />
  <ShortcutHelpPanel />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import AppShell from './components/layout/AppShell.vue';
import KeyboardShortcutBridge from './components/KeyboardShortcutBridge.vue';
import MediaSessionBridge from './components/MediaSessionBridge.vue';
import ShortcutHelpPanel from './components/ShortcutHelpPanel.vue';
import { useAppStore } from './stores/app.store';
import { usePlayerStore } from './stores/player.store';
import { desktopBridge } from './services/bridge';
import { restorePlayerMuted } from './services/mute-persistence';
import { restorePlaybackMode } from './services/playback-mode-persistence';
import { restorePlaybackRate } from './services/playback-rate-persistence';
import { restorePlayerVolume } from './services/volume-persistence';

const appStore = useAppStore();
const playerStore = usePlayerStore();
let unsubscribeGlobalShortcuts: (() => void) | null = null;

onMounted(async () => {
  unsubscribeGlobalShortcuts = desktopBridge.onGlobalShortcut((action) => {
    if (action === 'play-pause') {
      playerStore.togglePlay();
    } else if (action === 'previous') {
      playerStore.previous();
    } else {
      playerStore.next();
    }
  });
  await Promise.all([appStore.initialize(), playerStore.syncFromMain()]);
  restorePlayerVolume(appStore.settings, playerStore);
  restorePlayerMuted(appStore.settings, playerStore);
  restorePlaybackMode(appStore.settings, playerStore);
  restorePlaybackRate(appStore.settings, playerStore);
});

onBeforeUnmount(() => {
  unsubscribeGlobalShortcuts?.();
  unsubscribeGlobalShortcuts = null;
});
</script>
