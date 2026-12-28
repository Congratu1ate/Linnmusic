<template>
  <aside
    class="flex w-[var(--sidebar-width)] shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-3"
  >
    <nav class="space-y-1" aria-label="Main Navigation">
      <p
        class="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase"
      >
        {{ appStore.isZh ? '探索与检索' : 'Explore' }}
      </p>
      <RouterLink
        v-for="item in primaryNav"
        :key="item.to"
        :to="item.to"
        :data-testid="`nav-${item.name}`"
        class="flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors duration-[var(--duration-fast)]"
        :class="
          route.path === item.to
            ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
        "
      >
        <span>{{ appStore.isZh ? item.zh : item.en }}</span>
        <span
          v-if="item.stage"
          class="rounded bg-[var(--bg-surface-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
        >
          {{ item.stage }}
        </span>
      </RouterLink>

      <p
        class="px-3 pt-4 pb-1.5 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase"
      >
        {{ appStore.isZh ? '个人空间' : 'Library' }}
      </p>
      <RouterLink
        v-for="item in libraryNav"
        :key="item.to"
        :to="item.to"
        :data-testid="`nav-${item.name}`"
        class="flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors duration-[var(--duration-fast)]"
        :class="
          route.path === item.to
            ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
        "
      >
        <span>{{ appStore.isZh ? item.zh : item.en }}</span>
        <span
          v-if="item.stage"
          class="rounded bg-[var(--bg-surface-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
        >
          {{ item.stage }}
        </span>
      </RouterLink>
    </nav>

    <div class="space-y-2 border-t border-[var(--border-subtle)] pt-3">
      <RouterLink
        to="/player"
        data-testid="nav-player"
        class="flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors"
        :class="
          route.path === '/player'
            ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
        "
      >
        <span>{{ appStore.isZh ? '沉浸播放页' : 'Now Playing' }}</span>
        <span
          class="rounded bg-[var(--bg-surface-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
        >
          UI
        </span>
      </RouterLink>

      <RouterLink
        to="/settings"
        data-testid="nav-settings"
        class="flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors"
        :class="
          route.path === '/settings'
            ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
        "
      >
        <span>{{ appStore.isZh ? '系统设置与诊断' : 'Settings' }}</span>
        <span class="h-2 w-2 rounded-full bg-[var(--status-success)]" />
      </RouterLink>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useAppStore } from '../../stores/app.store';

const route = useRoute();
const appStore = useAppStore();

const primaryNav = [
  { name: 'discover', to: '/', zh: '首页概览', en: 'Discover', stage: 'M0' },
  { name: 'search', to: '/search', zh: '聚合搜索', en: 'Search', stage: 'M2' },
];

const libraryNav = [
  { name: 'library', to: '/library', zh: '我的音乐库', en: 'My Library', stage: 'M1' },
  { name: 'playlists', to: '/playlists', zh: '个人歌单', en: 'Playlists', stage: 'M1' },
  { name: 'local', to: '/local', zh: '本地音乐', en: 'Local Music', stage: 'M1' },
];
</script>
