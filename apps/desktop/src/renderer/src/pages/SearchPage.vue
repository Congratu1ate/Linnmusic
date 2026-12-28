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
              ? '当前已接通本地曲库（主进程 SQLite 索引）聚合检索；外部平台尚未接通，不会返回模拟结果。'
              : 'Currently connected: local library (main-process SQLite index). External platforms are not connected and never return mock results.'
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
              ? '输入歌曲、歌手、专辑关键词...'
              : 'Enter track, artist, or album keyword...'
          "
          class="flex-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
        <button
          type="submit"
          data-testid="search-submit"
          class="rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-45"
          :disabled="!keyword.trim() || loading"
        >
          {{
            loading ? (appStore.isZh ? '搜索中…' : 'Searching…') : appStore.isZh ? '搜索' : 'Search'
          }}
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

      <div class="space-y-2" data-testid="search-platform-status">
        <p class="text-xs text-[var(--text-muted)]">
          {{ appStore.isZh ? '平台状态' : 'Platform status' }}
        </p>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="status in platformStatusView"
            :key="status.id"
            class="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1 text-xs"
          >
            <span
              class="h-1.5 w-1.5 rounded-full"
              :class="
                status.available ? 'bg-[var(--status-success)]' : 'bg-[var(--status-warning)]'
              "
            />
            <span class="text-[var(--text-secondary)]">{{ status.label }}</span>
            <span class="text-[var(--text-muted)]">· {{ status.detail }}</span>
          </span>
        </div>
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

    <GlassPanel v-if="searched" data-testid="search-results" class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold text-[var(--text-primary)]">
          {{ appStore.isZh ? '搜索结果' : 'Results' }}
        </h2>
        <StatusBadge :label="String(resultItems.length)" tone="neutral" />
      </div>
      <p v-if="lastNotice" class="text-xs text-[var(--status-warning)]">{{ lastNotice }}</p>
      <p v-if="resultItems.length === 0" class="text-sm text-[var(--text-muted)]">
        {{
          appStore.isZh
            ? '没有找到匹配的本地曲目。外部平台尚未接通，未显示任何模拟结果。'
            : 'No matching local tracks. External platforms are not connected, so no mock results are shown.'
        }}
      </p>
      <div
        v-for="track in resultItems"
        :key="track.id"
        data-testid="search-result-item"
        class="flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2 hover:bg-[var(--bg-hover)]"
      >
        <button
          type="button"
          class="min-w-0 flex-1 text-left disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="!canPlayLocally(track)"
          @click="playResult(track)"
        >
          <span class="block truncate text-sm text-[var(--text-primary)]">{{ track.title }}</span>
          <span class="block truncate text-xs text-[var(--text-muted)]">
            {{ track.artists.join(', ') }}
            <template v-if="track.album"> · {{ track.album }}</template>
          </span>
        </button>
        <span
          class="shrink-0 rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-xs text-[var(--text-secondary)]"
        >
          {{ platformLabel(track.platform) }}
        </span>
        <span class="shrink-0 text-xs text-[var(--text-muted)]">
          {{ availabilityLabel(track) }}
        </span>
      </div>

      <div
        v-if="externalSearchLinks.length > 0"
        data-testid="search-external-links"
        class="space-y-2 border-t border-[var(--border-subtle)] pt-3"
      >
        <p class="text-xs text-[var(--text-muted)]">
          {{
            appStore.isZh
              ? '外部平台搜索入口（仅深链，external_only）'
              : 'External platform search (deep link only, external_only)'
          }}
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="link in externalSearchLinks"
            :key="link.platformId"
            type="button"
            :data-testid="`search-external-link-${link.platformId}`"
            class="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            @click="openExternalLink(link)"
          >
            {{ platformLabel(link.platformId) }} ·
            {{ appStore.isZh ? '外部打开' : 'Open externally' }}
          </button>
        </div>
      </div>
    </GlassPanel>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type {
  AggregatedSearchResponse,
  PlatformStatusSummary,
  TrackWithPlayback,
  UnifiedTrack,
} from '@linnmusic/shared';
import { desktopBridge } from '../services/bridge';
import {
  buildOfficialSearchLinks,
  type OfficialSearchLink,
} from '../services/official-search-links';
import { useAppStore } from '../stores/app.store';
import { useLibraryStore } from '../stores/library.store';
import { usePlayerStore } from '../stores/player.store';
import GlassPanel from '../components/ui/GlassPanel.vue';
import StatusBadge from '../components/ui/StatusBadge.vue';

interface PlatformStatusView {
  id: string;
  label: string;
  detail: string;
  available: boolean;
}

type PlatformStatusEntry = AggregatedSearchResponse['platformStatuses'][number];

const appStore = useAppStore();
const libraryStore = useLibraryStore();
const playerStore = usePlayerStore();

onMounted(() => {
  void libraryStore.refreshAll();
});

const keyword = ref('');
const loading = ref(false);
const ipcNotice = ref<{ code: string; message: string } | null>(null);
const searched = ref(false);
const resultItems = ref<UnifiedTrack[]>([]);
const response = ref<AggregatedSearchResponse | null>(null);
const lastNotice = ref<string | null>(null);
const searchedKeyword = ref('');

const externalSearchLinks = computed<OfficialSearchLink[]>(() =>
  searched.value ? buildOfficialSearchLinks(searchedKeyword.value) : [],
);

const platformStatusView = computed<PlatformStatusView[]>(() => {
  const statuses = new Map<string, PlatformStatusEntry>(
    (response.value?.platformStatuses ?? []).map((status) => [status.platform, status]),
  );
  const localStatus = statuses.get('local');
  const view: PlatformStatusView[] = [
    {
      id: 'local',
      label: platformLabel('local'),
      detail: localStatus ? searchStatusDetail(localStatus) : appStore.isZh ? '已启用' : 'Enabled',
      available: localStatus ? localStatus.status === 'ok' : true,
    },
  ];
  for (const platform of appStore.platforms) {
    const status = statuses.get(platform.id);
    view.push({
      id: platform.id,
      label: platform.name,
      detail: platformStatusDetail(platform.id, status, platform.verificationStatus),
      available: status ? status.status === 'ok' : false,
    });
  }
  return view;
});

function platformLabel(platform: string): string {
  if (platform === 'local') {
    return appStore.isZh ? '本地音乐' : 'Local';
  }
  const matched = appStore.platforms.find((entry) => entry.id === platform);
  return matched?.name ?? platform;
}

function searchStatusDetail(status: PlatformStatusEntry): string {
  switch (status.status) {
    case 'ok':
      return appStore.isZh ? `已接通 · ${status.count} 条` : `Connected · ${status.count}`;
    case 'unsupported':
      return appStore.isZh ? '未接通' : 'Not connected';
    case 'timeout':
      return appStore.isZh ? '超时' : 'Timed out';
    case 'unauthorized':
      return appStore.isZh ? '未授权' : 'Unauthorized';
    case 'error':
      return appStore.isZh ? '检索失败' : 'Search failed';
    default:
      return status.status;
  }
}

function platformStatusDetail(
  platformId: string,
  status: PlatformStatusEntry | undefined,
  verificationStatus: PlatformStatusSummary['verificationStatus'],
): string {
  if (platformId === 'netease' || platformId === 'kugou') {
    if (status?.status === 'ok') {
      return searchStatusDetail(status);
    }
    return appStore.isZh ? '仅深链（外部打开）' : 'Deep link only (external)';
  }
  if (platformId === 'spotify') {
    if (status?.status === 'ok') {
      return searchStatusDetail(status);
    }
    if (status?.status === 'unsupported' || status?.status === 'unauthorized') {
      return appStore.isZh
        ? '未接通（待配置/授权）'
        : 'Not connected (configuration/authorization required)';
    }
    if (!status) {
      return appStore.isZh ? '未接通（待配置）' : 'Not connected (configuration required)';
    }
  }
  if (status) {
    return searchStatusDetail(status);
  }
  if (verificationStatus === 'unverified') {
    return appStore.isZh ? '未接通（未核验）' : 'Not connected (unverified)';
  }
  return appStore.isZh ? '未接通' : 'Not connected';
}

function canPlayLocally(track: UnifiedTrack): boolean {
  return track.platform === 'local' && track.availability === 'playable';
}

function availabilityLabel(track: UnifiedTrack): string {
  if (track.platform === 'local') {
    return track.availability === 'playable'
      ? appStore.isZh
        ? '点击播放'
        : 'Play'
      : appStore.isZh
        ? '文件缺失/不可用'
        : 'Missing/unavailable';
  }
  if (track.availability === 'external_only') {
    return appStore.isZh ? '外部打开' : 'Open externally';
  }
  return appStore.isZh ? '未接通' : 'Not connected';
}

async function openExternalLink(link: OfficialSearchLink): Promise<void> {
  ipcNotice.value = null;
  const res = await desktopBridge.openExternal(link.url);
  if (!res.ok) {
    ipcNotice.value = { code: res.error.code, message: res.error.message };
  }
}

async function submitSearch(): Promise<void> {
  const trimmed = keyword.value.trim();
  if (!trimmed) {
    return;
  }
  loading.value = true;
  ipcNotice.value = null;
  lastNotice.value = null;
  void libraryStore.recordSearch(trimmed);
  try {
    const res = await desktopBridge.querySearch(trimmed);
    if (!res.ok) {
      ipcNotice.value = { code: res.error.code, message: res.error.message };
      searched.value = false;
      searchedKeyword.value = '';
      resultItems.value = [];
      response.value = null;
      return;
    }
    response.value = res.data;
    resultItems.value = res.data.items;
    searchedKeyword.value = trimmed;
    searched.value = true;
  } finally {
    loading.value = false;
  }
}

async function playResult(track: UnifiedTrack): Promise<void> {
  if (!canPlayLocally(track)) {
    return;
  }
  const localRes = await desktopBridge.listLocalTracks();
  if (!localRes.ok) {
    ipcNotice.value = { code: localRes.error.code, message: localRes.error.message };
    return;
  }
  const localById = new Map(localRes.data.map((item) => [item.id, item]));
  const queue: TrackWithPlayback[] = [];
  for (const item of resultItems.value) {
    if (item.platform !== 'local') continue;
    const local = localById.get(item.id);
    if (!local || local.fileMissing || !local.playbackUrl) continue;
    queue.push({
      track: { ...item, availability: 'playable' },
      playbackUrl: local.playbackUrl,
    });
  }
  const startIndex = queue.findIndex((entry) => entry.track.id === track.id);
  if (startIndex < 0) {
    lastNotice.value = appStore.isZh
      ? '该本地文件缺失或未索引，无法播放。'
      : 'This local file is missing or not indexed.';
    return;
  }
  lastNotice.value = null;
  playerStore.playStoredTracks(queue, startIndex);
}
</script>
