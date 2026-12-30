<template>
  <div class="mx-auto max-w-5xl space-y-6" data-testid="page-playlists">
    <GlassPanel glass class="space-y-3">
      <div class="flex items-center justify-between gap-3">
        <h1 class="text-xl font-semibold text-[var(--text-primary)]">
          {{ appStore.isZh ? '个人歌单' : 'Playlists' }}
        </h1>
        <div class="flex items-center gap-2">
          <select
            v-model="playlistSort"
            data-testid="playlist-sort"
            :aria-label="appStore.isZh ? '歌单排序' : 'Sort playlists'"
            class="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)]"
          >
            <option value="recent">{{ appStore.isZh ? '最近更新' : 'Recently updated' }}</option>
            <option value="name">{{ appStore.isZh ? '按名称' : 'Name' }}</option>
            <option value="tracks">{{ appStore.isZh ? '按曲目数' : 'Track count' }}</option>
          </select>
          <StatusBadge :label="String(playlistCount)" tone="neutral" />
        </div>
      </div>
      <form class="flex gap-2" @submit.prevent="create">
        <input
          v-model="newName"
          type="text"
          maxlength="100"
          :placeholder="appStore.isZh ? '新歌单名称' : 'New playlist name'"
          class="flex-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
        <button
          type="submit"
          :disabled="!newName.trim()"
          class="rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-45"
        >
          {{ appStore.isZh ? '创建歌单' : 'Create' }}
        </button>
      </form>
      <p v-if="libraryStore.lastNotice" class="text-xs text-[var(--text-muted)]">
        {{ libraryStore.lastNotice }}
      </p>
    </GlassPanel>

    <GlassPanel v-if="libraryStore.playlists.length === 0">
      <p class="text-sm text-[var(--text-muted)]">
        {{ appStore.isZh ? '还没有歌单，先创建一个吧。' : 'No playlists yet.' }}
      </p>
    </GlassPanel>

    <GlassPanel v-for="playlist in sortedPlaylists" :key="playlist.id" class="space-y-2">
      <div class="flex flex-wrap items-center gap-2">
        <template v-if="editingId === playlist.id">
          <input
            v-model="editingName"
            type="text"
            maxlength="100"
            class="flex-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          <button
            type="button"
            class="text-sm text-[var(--accent-primary)]"
            @click="saveRename(playlist.id)"
          >
            {{ appStore.isZh ? '保存' : 'Save' }}
          </button>
          <button type="button" class="text-sm text-[var(--text-muted)]" @click="editingId = null">
            {{ appStore.isZh ? '取消' : 'Cancel' }}
          </button>
        </template>
        <template v-else>
          <button
            type="button"
            class="min-w-0 flex-1 text-left"
            @click="toggleExpanded(playlist.id)"
          >
            <span class="block truncate text-base font-semibold text-[var(--text-primary)]">
              {{ playlist.name }}
            </span>
            <span class="block text-xs text-[var(--text-muted)]">
              {{ playlist.trackCount }} {{ appStore.isZh ? '首' : 'tracks' }}
            </span>
          </button>
          <button
            type="button"
            class="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            @click="playAll(playlist.id)"
          >
            {{ appStore.isZh ? '播放全部' : 'Play all' }}
          </button>
          <button
            type="button"
            class="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            @click="startRename(playlist.id, playlist.name)"
          >
            {{ appStore.isZh ? '改名' : 'Rename' }}
          </button>
          <button
            type="button"
            class="text-sm text-[var(--status-error,#e5484d)]"
            @click="libraryStore.deletePlaylist(playlist.id)"
          >
            {{ appStore.isZh ? '删除' : 'Delete' }}
          </button>
        </template>
      </div>

      <div v-if="expandedId === playlist.id" class="space-y-1">
        <p
          v-if="(libraryStore.playlistTracks[playlist.id]?.length ?? 0) === 0"
          class="text-sm text-[var(--text-muted)]"
        >
          {{
            appStore.isZh
              ? '歌单是空的，去本地音乐页把歌曲加进来。'
              : 'Empty. Add tracks from Local Music.'
          }}
        </p>
        <div
          v-for="(item, index) in libraryStore.playlistTracks[playlist.id] ?? []"
          :key="item.track.id"
          class="flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2 hover:bg-[var(--bg-hover)]"
        >
          <button
            type="button"
            class="min-w-0 flex-1 text-left disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="!hasPlaybackUrl(item)"
            :data-testid="`playlist-track-play-${item.track.id}`"
            @click="
              playerStore.playStoredTracks(libraryStore.playlistTracks[playlist.id] ?? [], index)
            "
          >
            <span class="block truncate text-sm text-[var(--text-primary)]">
              {{ item.track.title }}
            </span>
            <span class="block truncate text-xs text-[var(--text-muted)]">
              {{ item.track.artists.join(', ') }}
              <template v-if="!item.playbackUrl">
                · {{ appStore.isZh ? '文件缺失' : 'missing' }}
              </template>
            </span>
          </button>
          <span class="flex shrink-0 items-center gap-2 text-sm text-[var(--text-muted)]">
            <button
              type="button"
              :disabled="index === 0"
              :aria-label="appStore.isZh ? '上移' : 'Move up'"
              @click="libraryStore.movePlaylistTrack(playlist.id, item.track.id, -1)"
            >
              ↑
            </button>
            <button
              type="button"
              :disabled="index === (libraryStore.playlistTracks[playlist.id]?.length ?? 1) - 1"
              :aria-label="appStore.isZh ? '下移' : 'Move down'"
              @click="libraryStore.movePlaylistTrack(playlist.id, item.track.id, 1)"
            >
              ↓
            </button>
            <button
              type="button"
              :aria-label="appStore.isZh ? '移出歌单' : 'Remove'"
              @click="libraryStore.removeFromPlaylist(playlist.id, item.track.id)"
            >
              ✕
            </button>
          </span>
        </div>
      </div>
    </GlassPanel>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import GlassPanel from '../components/ui/GlassPanel.vue';
import StatusBadge from '../components/ui/StatusBadge.vue';
import { useAppStore } from '../stores/app.store';
import { useLibraryStore } from '../stores/library.store';
import { usePlayerStore } from '../stores/player.store';
import { hasPlaybackUrl, sortPlaylists, type PlaylistSortMode } from '../services/library-lists';

const appStore = useAppStore();
const libraryStore = useLibraryStore();
const playerStore = usePlayerStore();

const newName = ref('');
const editingId = ref<string | null>(null);
const editingName = ref('');
const expandedId = ref<string | null>(null);
const playlistSort = ref<PlaylistSortMode>('recent');

const sortedPlaylists = computed(() => sortPlaylists(libraryStore.playlists, playlistSort.value));

const playlistCount = computed(() =>
  libraryStore.overview?.databaseReady
    ? libraryStore.overview.playlistsCount
    : libraryStore.playlists.length,
);

onMounted(() => {
  void libraryStore.refreshAll();
});

async function create(): Promise<void> {
  const playlist = await libraryStore.createPlaylist(newName.value);
  if (playlist) {
    newName.value = '';
    expandedId.value = playlist.id;
  }
}

function startRename(id: string, name: string): void {
  editingId.value = id;
  editingName.value = name;
}

async function saveRename(id: string): Promise<void> {
  if (!editingName.value.trim()) return;
  await libraryStore.renamePlaylist(id, editingName.value);
  editingId.value = null;
}

async function toggleExpanded(id: string): Promise<void> {
  if (expandedId.value === id) {
    expandedId.value = null;
    return;
  }
  expandedId.value = id;
  await libraryStore.loadPlaylistTracks(id);
}

async function playAll(id: string): Promise<void> {
  const tracks = await libraryStore.loadPlaylistTracks(id);
  playerStore.playStoredTracks(tracks, 0);
}
</script>
