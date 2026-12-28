<template>
  <div class="mx-auto max-w-5xl space-y-6" data-testid="page-local">
    <GlassPanel glass class="space-y-3">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-semibold text-[var(--text-primary)]">
          {{ appStore.isZh ? '本地音乐' : 'Local Music' }}
        </h1>
        <StatusBadge :label="String(playerStore.localTracks.length)" tone="neutral" />
      </div>
      <p class="text-sm text-[var(--text-secondary)]">
        {{
          appStore.isZh
            ? '选择文件夹后递归扫描 MP3 / FLAC / WAV / AAC / M4A / OGG 并读取标签。索引保存在本机 SQLite 数据库中，重启后自动恢复；文件被移动后会标记缺失。'
            : 'Pick folders to recursively scan MP3 / FLAC / WAV / AAC / M4A / OGG with tags. The index persists in the local SQLite database and restores on restart.'
        }}
      </p>
      <div class="flex items-center gap-3">
        <button
          type="button"
          :disabled="playerStore.scanning"
          class="rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-2 text-sm text-white disabled:opacity-50"
          @click="playerStore.scanLocalFolders()"
        >
          {{
            playerStore.scanning
              ? appStore.isZh
                ? '扫描中…'
                : 'Scanning…'
              : appStore.isZh
                ? '选择文件夹并扫描'
                : 'Pick folders & scan'
          }}
        </button>
        <p v-if="playerStore.lastNotice" class="text-xs text-[var(--text-muted)]">
          {{ playerStore.lastNotice }}
        </p>
      </div>
    </GlassPanel>

    <GlassPanel v-if="playerStore.localTracks.length > 0" class="space-y-1">
      <div
        v-for="(track, index) in playerStore.localTracks"
        :key="track.id"
        class="flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2 hover:bg-[var(--bg-hover)]"
        :class="
          playerStore.player.currentTrack?.id === track.id ? 'bg-[var(--bg-surface-elevated)]' : ''
        "
      >
        <button
          type="button"
          class="min-w-0 flex-1 text-left"
          @click="playerStore.playLocalTracks(playerStore.localTracks, index)"
        >
          <span class="block truncate text-sm text-[var(--text-primary)]">{{ track.title }}</span>
          <span class="block truncate text-xs text-[var(--text-muted)]">
            {{ track.artists.join(', ') || (appStore.isZh ? '未知艺人' : 'Unknown Artist') }}
            <template v-if="track.album"> · {{ track.album }}</template>
            <template v-if="track.fileMissing">
              · {{ appStore.isZh ? '文件缺失' : 'missing' }}
            </template>
          </span>
        </button>
        <span class="shrink-0 text-xs text-[var(--text-muted)] tabular-nums">
          {{ track.format.toUpperCase() }} · {{ formatTime(track.durationMs ?? 0) }}
        </span>
        <button
          type="button"
          class="shrink-0 text-sm"
          :class="
            libraryStore.isFavorite(track.id)
              ? 'text-[var(--accent-primary)]'
              : 'text-[var(--text-muted)]'
          "
          :aria-label="appStore.isZh ? '收藏切换' : 'Toggle favorite'"
          @click="libraryStore.toggleFavorite(toUnified(track))"
        >
          {{ libraryStore.isFavorite(track.id) ? '♥' : '♡' }}
        </button>
        <select
          v-if="libraryStore.playlists.length > 0"
          class="shrink-0 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)]"
          :aria-label="appStore.isZh ? '加入歌单' : 'Add to playlist'"
          @change="addToPlaylist($event, track)"
        >
          <option value="">{{ appStore.isZh ? '加入歌单…' : 'Add to…' }}</option>
          <option
            v-for="playlist in libraryStore.playlists"
            :key="playlist.id"
            :value="playlist.id"
          >
            {{ playlist.name }}
          </option>
        </select>
      </div>
    </GlassPanel>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import type { ScannedLocalTrack, UnifiedTrack } from '@linnmusic/shared';
import GlassPanel from '../components/ui/GlassPanel.vue';
import StatusBadge from '../components/ui/StatusBadge.vue';
import { useAppStore } from '../stores/app.store';
import { useLibraryStore } from '../stores/library.store';
import { usePlayerStore } from '../stores/player.store';

const appStore = useAppStore();
const libraryStore = useLibraryStore();
const playerStore = usePlayerStore();

onMounted(() => {
  void playerStore.loadPersistedLocalTracks();
  void libraryStore.refreshAll();
});

function toUnified(track: ScannedLocalTrack): UnifiedTrack {
  return {
    id: track.id,
    title: track.title,
    artists: track.artists.length > 0 ? track.artists : ['Unknown Artist'],
    ...(track.album ? { album: track.album } : {}),
    ...(track.durationMs !== undefined ? { durationMs: track.durationMs } : {}),
    platform: 'local',
    platformTrackId: track.filePath,
    availability: track.fileMissing ? 'unavailable' : 'playable',
  };
}

function addToPlaylist(event: Event, track: ScannedLocalTrack): void {
  const select = event.target as HTMLSelectElement;
  if (select.value) {
    void libraryStore.addToPlaylist(select.value, toUnified(track));
    select.value = '';
  }
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
</script>
