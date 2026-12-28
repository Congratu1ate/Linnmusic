<template>
  <div class="mx-auto max-w-5xl space-y-6" data-testid="page-search">
    <GlassPanel glass class="space-y-4">
      <div>
        <h1 class="text-xl font-semibold text-[var(--text-primary)]">
          {{ appStore.isZh ? '跨平台聚合搜索' : 'Cross-Platform Unified Search' }}
        </h1>
        <p class="mt-1 text-xs text-[var(--text-secondary)]">
          {{
            appStore.isZh
              ? 'M0 搜索界面壳层与 IPC 契约已建立；搜索引擎与平台适配器将在 M2/M3 阶段由 DeepSeek Harness 交付。'
              : 'M0 search shell & IPC contract are active; search engine and platform adapters arrive in M2/M3.'
          }}
        </p>
      </div>

      <form class="flex gap-2" @submit.prevent="submitSearch">
        <input
          v-model="keyword"
          type="search"
          data-testid="search-input"
          :placeholder="
            appStore.isZh
              ? '输入歌曲、歌手、专辑关键词测试 IPC 契约...'
              : 'Enter track, artist, or album to test IPC contract...'
          "
          class="flex-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
        <button
          type="submit"
          data-testid="search-submit"
          class="rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-45"
          :disabled="!keyword.trim() || loading"
        >
          {{ appStore.isZh ? '测试检索 IPC' : 'Test Search IPC' }}
        </button>
      </form>

      <div v-if="libraryStore.searchHistory.length > 0" class="flex flex-wrap items-center gap-2">
        <span class="text-xs text-[var(--text-muted)]">
          {{ appStore.isZh ? '搜索历史' : 'Recent searches' }}
        </span>
        <button
          v-for="entry in libraryStore.searchHistory"
          :key="entry.id"
          type="button"
          class="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          @click="keyword = entry.keyword"
        >
          {{ entry.keyword }}
        </button>
        <button
          type="button"
          class="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          @click="libraryStore.clearSearchHistory()"
        >
          {{ appStore.isZh ? '清空' : 'Clear' }}
        </button>
      </div>

      <div class="flex flex-wrap gap-2">
        <span
          v-for="platform in appStore.platforms"
          :key="platform.id"
          class="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1 text-xs text-[var(--text-muted)]"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-[var(--status-warning)]" />
          {{ platform.name }}
        </span>
      </div>
    </GlassPanel>

    <GlassPanel v-if="ipcNotice" data-testid="search-ipc-notice">
      <div class="flex items-start gap-3">
        <StatusBadge tone="warning" :label="ipcNotice.code" />
        <div class="space-y-1">
          <p class="text-sm font-medium text-[var(--text-primary)]">
            {{
              appStore.isZh
                ? '主进程 IPC 真实响应（无模拟数据）'
                : 'Main-Process IPC Response (No Mock Data)'
            }}
          </p>
          <p class="text-xs leading-relaxed text-[var(--text-secondary)]">
            {{ ipcNotice.message }}
          </p>
        </div>
      </div>
    </GlassPanel>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { desktopBridge } from '../services/bridge';
import { useAppStore } from '../stores/app.store';
import { useLibraryStore } from '../stores/library.store';
import GlassPanel from '../components/ui/GlassPanel.vue';
import StatusBadge from '../components/ui/StatusBadge.vue';

const appStore = useAppStore();
const libraryStore = useLibraryStore();

onMounted(() => {
  void libraryStore.refreshAll();
});
const keyword = ref('');
const loading = ref(false);
const ipcNotice = ref<{ code: string; message: string } | null>(null);

async function submitSearch(): Promise<void> {
  const trimmed = keyword.value.trim();
  if (!trimmed) {
    return;
  }
  loading.value = true;
  void libraryStore.recordSearch(trimmed);
  try {
    const res = await desktopBridge.querySearch(trimmed);
    if (!res.ok) {
      ipcNotice.value = { code: res.error.code, message: res.error.message };
    } else {
      ipcNotice.value = {
        code: 'OK',
        message: `Returned ${res.data.items.length} results.`,
      };
    }
  } finally {
    loading.value = false;
  }
}
</script>
