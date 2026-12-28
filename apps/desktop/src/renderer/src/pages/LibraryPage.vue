<template>
  <div class="mx-auto max-w-5xl space-y-6" data-testid="page-library">
    <GlassPanel glass class="space-y-2">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-semibold text-[var(--text-primary)]">
          {{ appStore.isZh ? '我的音乐库' : 'My Library' }}
        </h1>
        <StatusBadge label="SQLite" tone="success" />
      </div>
      <p class="text-sm text-[var(--text-secondary)]">
        {{
          appStore.isZh
            ? `收藏 ${libraryStore.favorites.length} 首 · 本地曲目 ${libraryStore.overview?.localTracksCount ?? 0} 首 · 播放历史 ${libraryStore.overview?.historyCount ?? 0} 条，保存在本机数据库中，重启后自动恢复。`
            : `${libraryStore.favorites.length} favorites · ${libraryStore.overview?.localTracksCount ?? 0} local tracks · ${libraryStore.overview?.historyCount ?? 0} history entries, persisted locally.`
        }}
      </p>
      <p v-if="libraryStore.lastNotice" class="text-xs text-[var(--text-muted)]">
        {{ libraryStore.lastNotice }}
      </p>
    </GlassPanel>

    <GlassPanel class="space-y-2">
      <h2 class="text-base font-semibold text-[var(--text-primary)]">
        {{ appStore.isZh ? '我的收藏' : 'Favorites' }}
      </h2>
      <p v-if="libraryStore.favorites.length === 0" class="text-sm text-[var(--text-muted)]">
        {{ appStore.isZh ? '还没有收藏，去本地音乐页点 ♡ 添加。' : 'No favorites yet.' }}
      </p>
      <div
        v-for="(entry, index) in libraryStore.favorites"
        :key="entry.track.id"
        class="flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2 hover:bg-[var(--bg-hover)]"
      >
        <button
          type="button"
          class="min-w-0 flex-1 text-left"
          @click="playerStore.playStoredTracks(libraryStore.favorites, index)"
        >
          <span class="block truncate text-sm text-[var(--text-primary)]">
            {{ entry.track.title }}
          </span>
          <span class="block truncate text-xs text-[var(--text-muted)]">
            {{ entry.track.artists.join(', ') }}
            <template v-if="!entry.playbackUrl">
              · {{ appStore.isZh ? '文件缺失' : 'missing' }}
            </template>
          </span>
        </button>
        <button
          type="button"
          class="shrink-0 text-sm text-[var(--accent-primary)]"
          :aria-label="appStore.isZh ? '取消收藏' : 'Unfavorite'"
          @click="libraryStore.toggleFavorite(entry.track)"
        >
          ♥
        </button>
      </div>
    </GlassPanel>

    <GlassPanel class="space-y-2">
      <h2 class="text-base font-semibold text-[var(--text-primary)]">
        {{ appStore.isZh ? '最近播放' : 'Recently Played' }}
      </h2>
      <p v-if="libraryStore.history.length === 0" class="text-sm text-[var(--text-muted)]">
        {{ appStore.isZh ? '播放过的歌曲会出现在这里。' : 'Played tracks will appear here.' }}
      </p>
      <button
        v-for="(entry, index) in libraryStore.history"
        :key="entry.id"
        type="button"
        class="flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2 text-left hover:bg-[var(--bg-hover)]"
        @click="playerStore.playStoredTracks(libraryStore.history, index)"
      >
        <span class="min-w-0">
          <span class="block truncate text-sm text-[var(--text-primary)]">
            {{ entry.track.title }}
          </span>
          <span class="block truncate text-xs text-[var(--text-muted)]">
            {{ entry.track.artists.join(', ') }}
          </span>
        </span>
        <span class="shrink-0 text-xs text-[var(--text-muted)] tabular-nums">
          {{ new Date(entry.playedAt).toLocaleString() }}
        </span>
      </button>
    </GlassPanel>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import GlassPanel from '../components/ui/GlassPanel.vue';
import StatusBadge from '../components/ui/StatusBadge.vue';
import { useAppStore } from '../stores/app.store';
import { useLibraryStore } from '../stores/library.store';
import { usePlayerStore } from '../stores/player.store';

const appStore = useAppStore();
const libraryStore = useLibraryStore();
const playerStore = usePlayerStore();

onMounted(() => {
  void libraryStore.refreshAll();
});
</script>
