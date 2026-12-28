<template>
  <div class="mx-auto max-w-5xl space-y-6" data-testid="page-library">
    <GlassPanel glass class="space-y-2">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-semibold text-[var(--text-primary)]">
          {{ appStore.isZh ? '我的音乐库' : 'My Library' }}
        </h1>
        <StatusBadge label="M1 / M4 Planned" tone="neutral" />
      </div>
      <p class="text-sm text-[var(--text-secondary)]">
        {{
          appStore.isZh
            ? '个人收藏、最近播放与跨平台曲目索引将在 M1/M4 接入 MySQL 后启用。当前收藏数：0。'
            : 'Favorites, recent history, and cross-platform indexes will activate in M1/M4 with MySQL.'
        }}
      </p>
    </GlassPanel>
  </div>
</template>

<script setup lang="ts">
import GlassPanel from '../components/ui/GlassPanel.vue';
import StatusBadge from '../components/ui/StatusBadge.vue';
import { useAppStore } from '../stores/app.store';

const appStore = useAppStore();
</script>
