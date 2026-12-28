<template>
  <div
    class="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]"
  >
    <TopBar />

    <div class="relative flex min-h-0 flex-1 overflow-hidden">
      <SidebarNav />

      <main
        class="relative min-w-0 flex-1 overflow-y-auto px-6 py-6"
        style="background-image: var(--glow-ambient)"
      >
        <RouterView v-slot="{ Component }">
          <Transition name="page-fade" mode="out-in">
            <component :is="Component" />
          </Transition>
        </RouterView>
      </main>

      <NowPlayingPanel />
    </div>

    <PlayerBar />
  </div>
</template>

<script setup lang="ts">
import NowPlayingPanel from './NowPlayingPanel.vue';
import PlayerBar from './PlayerBar.vue';
import SidebarNav from './SidebarNav.vue';
import TopBar from './TopBar.vue';
</script>
