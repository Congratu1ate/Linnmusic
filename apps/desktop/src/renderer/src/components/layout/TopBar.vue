<template>
  <header
    class="app-drag-region flex h-[var(--topbar-height)] shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-4 backdrop-blur-md"
    :style="titleBarPaddingStyle"
  >
    <div class="flex items-center gap-3">
      <div
        class="flex h-6 w-6 items-center justify-center rounded-[var(--radius-xs)] bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] text-xs font-bold text-white shadow-sm"
      >
        L
      </div>
      <span class="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
        Linnmusic
      </span>
      <StatusBadge tone="accent" label="M0 Skeleton" />
    </div>

    <div class="app-no-drag flex items-center gap-2">
      <button
        type="button"
        data-testid="topbar-search-trigger"
        class="flex items-center gap-2 rounded-[var(--radius-full)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        @click="router.push('/search')"
      >
        <svg
          class="h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <span>{{ appStore.isZh ? '聚合搜索入口 (M2)' : 'Unified Search (M2)' }}</span>
      </button>

      <IconButton
        data-testid="topbar-theme-toggle"
        :label="appStore.isZh ? '切换深色/浅色主题' : 'Toggle Dark / Light Theme'"
        size="sm"
        @click="toggleTheme"
      >
        <svg
          v-if="appStore.settings.theme === 'dark'"
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
        >
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"
          />
        </svg>
        <svg
          v-else
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      </IconButton>

      <IconButton
        data-testid="topbar-right-panel-toggle"
        :label="appStore.isZh ? '折叠/展开右侧面板' : 'Toggle Now Playing Panel'"
        size="sm"
        @click="appStore.toggleRightPanel()"
      >
        <svg
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
        >
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M15 3v18" />
        </svg>
      </IconButton>

      <IconButton
        data-testid="topbar-settings-btn"
        :label="appStore.isZh ? '设置' : 'Settings'"
        size="sm"
        @click="router.push('/settings')"
      >
        <svg
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
        >
          <circle cx="12" cy="12" r="3" />
          <path
            d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
          />
        </svg>
      </IconButton>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAppStore } from '../../stores/app.store';
import IconButton from '../ui/IconButton.vue';
import StatusBadge from '../ui/StatusBadge.vue';

const router = useRouter();
const appStore = useAppStore();

const titleBarPaddingStyle = computed(() => {
  if (appStore.platformOs === 'win32') {
    return { paddingRight: '148px' };
  }
  if (appStore.platformOs === 'darwin') {
    return { paddingLeft: '82px' };
  }
  return {};
});

async function toggleTheme(): Promise<void> {
  const next = appStore.settings.theme === 'dark' ? 'light' : 'dark';
  await appStore.setTheme(next);
}
</script>
