<template>
  <AppShell />
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import AppShell from './components/layout/AppShell.vue';
import { useAppStore } from './stores/app.store';
import { usePlayerStore } from './stores/player.store';

const appStore = useAppStore();
const playerStore = usePlayerStore();

onMounted(async () => {
  await Promise.all([appStore.initialize(), playerStore.syncFromMain()]);
});
</script>
