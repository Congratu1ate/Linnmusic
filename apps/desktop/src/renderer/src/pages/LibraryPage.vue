<template>
  <div class="mx-auto max-w-5xl space-y-6" data-testid="page-library">
    <GlassPanel glass class="space-y-2">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-semibold text-[var(--text-primary)]">
            {{ appStore.isZh ? '我的音乐库' : 'My Library' }}
          </h1>
          <p class="mt-1 text-xs text-[var(--text-muted)]">
            {{
              appStore.isZh
                ? '曲库总览来自本机 SQLite 真实数据，重启后自动恢复。'
                : 'Overview from the local SQLite database; restored after restart.'
            }}
          </p>
        </div>
        <StatusBadge
          :label="
            overviewView.ready
              ? appStore.isZh
                ? 'SQLite · 已就绪'
                : 'SQLite · Ready'
              : appStore.isZh
                ? 'SQLite · 未就绪'
                : 'SQLite · Not ready'
          "
          :tone="overviewView.ready ? 'success' : 'warning'"
        />
      </div>
      <p v-if="libraryStore.lastNotice" class="text-xs text-[var(--text-muted)]">
        {{ libraryStore.lastNotice }}
      </p>
    </GlassPanel>

    <div class="space-y-3">
      <h2 class="text-base font-semibold text-[var(--text-primary)]">
        {{ appStore.isZh ? '曲库总览' : 'Library overview' }}
      </h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="library-overview-stats">
        <GlassPanel
          v-for="stat in statCards"
          :key="stat.key"
          :data-testid="`library-stat-${stat.key}`"
        >
          <p class="text-xs text-[var(--text-muted)]">{{ stat.label }}</p>
          <p class="mt-2 text-2xl font-semibold tabular-nums">
            {{ stat.value === null ? '—' : stat.value }}
          </p>
          <p class="mt-1 text-xs text-[var(--text-muted)]">{{ stat.hint }}</p>
        </GlassPanel>
      </div>
    </div>

    <GlassPanel class="space-y-2">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold text-[var(--text-primary)]">
          {{ appStore.isZh ? '我的收藏' : 'Favorites' }}
        </h2>
        <StatusBadge
          :label="overviewView.ready ? String(overviewView.favoritesCount) : '—'"
          tone="neutral"
        />
      </div>
      <p
        v-if="!overviewView.ready"
        class="text-sm text-[var(--text-muted)]"
        data-testid="library-favorites-not-ready"
      >
        {{ appStore.isZh ? '数据库尚未就绪，暂时无法读取收藏。' : 'Database not ready yet.' }}
      </p>
      <p
        v-else-if="libraryStore.favorites.length === 0"
        class="text-sm text-[var(--text-muted)]"
        data-testid="library-favorites-empty"
      >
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

    <GlassPanel class="space-y-2" data-testid="library-recent-history">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold text-[var(--text-primary)]">
          {{ appStore.isZh ? '最近播放' : 'Recently Played' }}
        </h2>
        <StatusBadge
          :label="overviewView.ready ? String(overviewView.historyCount) : '—'"
          tone="neutral"
        />
      </div>
      <p v-if="!overviewView.ready" class="text-sm text-[var(--text-muted)]">
        {{ appStore.isZh ? '数据库尚未就绪，暂时无法读取播放历史。' : 'Database not ready yet.' }}
      </p>
      <p
        v-else-if="overviewView.recentHistory.length === 0"
        class="text-sm text-[var(--text-muted)]"
        data-testid="library-history-empty"
      >
        {{
          appStore.isZh
            ? '还没有播放记录，播放过的歌曲会出现在这里。'
            : 'No play history yet. Played tracks will appear here.'
        }}
      </p>
      <button
        v-for="(entry, index) in overviewView.recentHistory"
        :key="entry.id"
        type="button"
        class="flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2 text-left hover:bg-[var(--bg-hover)]"
        @click="playerStore.playStoredTracks(overviewView.recentHistory, index)"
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
import { computed, onMounted } from 'vue';
import GlassPanel from '../components/ui/GlassPanel.vue';
import StatusBadge from '../components/ui/StatusBadge.vue';
import { useAppStore } from '../stores/app.store';
import { useLibraryStore } from '../stores/library.store';
import { usePlayerStore } from '../stores/player.store';
import { buildLibraryOverviewView, type LibraryOverviewStat } from '../services/library-overview';

interface StatCard {
  key: LibraryOverviewStat['key'];
  label: string;
  hint: string;
  value: number | null;
}

const STAT_CONTENT: Record<
  LibraryOverviewStat['key'],
  { zh: string; en: string; hintZh: string; hintEn: string }
> = {
  localTracks: {
    zh: '本地曲目',
    en: 'Local tracks',
    hintZh: '已索引的本机音频文件',
    hintEn: 'Indexed local audio files',
  },
  favorites: {
    zh: '收藏',
    en: 'Favorites',
    hintZh: '在本地音乐页点 ♡ 收藏',
    hintEn: 'Marked with ♡ in Local Music',
  },
  playlists: {
    zh: '歌单',
    en: 'Playlists',
    hintZh: '个人歌单数量',
    hintEn: 'Personal playlists',
  },
};

const appStore = useAppStore();
const libraryStore = useLibraryStore();
const playerStore = usePlayerStore();

onMounted(() => {
  void libraryStore.refreshAll();
});

const overviewView = computed(() =>
  buildLibraryOverviewView(libraryStore.overview, libraryStore.history),
);

const statCards = computed<StatCard[]>(() =>
  overviewView.value.stats.map((stat) => {
    const content = STAT_CONTENT[stat.key];
    return {
      key: stat.key,
      value: stat.value,
      label: appStore.isZh ? content.zh : content.en,
      hint: appStore.isZh ? content.hintZh : content.hintEn,
    };
  }),
);
</script>
