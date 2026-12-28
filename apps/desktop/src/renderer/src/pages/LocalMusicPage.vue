<template>
  <div class="mx-auto max-w-5xl space-y-6" data-testid="page-local">
    <GlassPanel glass class="space-y-2">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-semibold text-[var(--text-primary)]">
          {{ appStore.isZh ? '本地音乐管理' : 'Local Music' }}
        </h1>
        <StatusBadge label="M1 Planned" tone="neutral" />
      </div>
      <p class="text-sm text-[var(--text-secondary)]">
        {{
          appStore.isZh
            ? '本地音频目录扫描、标签读取（MP3/FLAC/WAV/AAC/M4A/OGG）及文件缺失检测由 DeepSeek Harness 在 M1 阶段负责实现。'
            : 'Folder scanning, metadata parsing (MP3/FLAC/WAV/AAC/M4A/OGG), and missing-file detection arrive in M1.'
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
