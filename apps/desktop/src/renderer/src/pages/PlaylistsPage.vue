<template>
  <div class="mx-auto max-w-5xl space-y-6" data-testid="page-playlists">
    <GlassPanel glass class="space-y-2">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-semibold text-[var(--text-primary)]">
          {{ appStore.isZh ? '个人歌单' : 'Playlists' }}
        </h1>
        <StatusBadge label="M1 / M4 Planned" tone="neutral" />
      </div>
      <p class="text-sm text-[var(--text-secondary)]">
        {{
          appStore.isZh
            ? '自建歌单编辑、排序与跨平台来源记录将在 M1/M4 阶段实现。'
            : 'Custom playlists, sorting, and cross-platform source tracking arrive in M1/M4.'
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
