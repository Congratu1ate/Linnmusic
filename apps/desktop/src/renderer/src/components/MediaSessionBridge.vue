<template>
  <span v-if="false" hidden />
</template>

<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';
import {
  MEDIA_SESSION_ACTION_NAMES,
  normalizeMediaMetadata,
  normalizePlaybackState,
  type MediaSessionActionName,
} from '../services/media-session';
import { usePlayerStore } from '../stores/player.store';

const playerStore = usePlayerStore();

/** Feature detection: Media Session is optional and must be a safe no-op if unavailable. */
function getMediaSession(): MediaSession | null {
  if (typeof navigator === 'undefined') return null;
  const candidate = (navigator as Navigator & { mediaSession?: MediaSession }).mediaSession;
  if (!candidate || typeof candidate.setActionHandler !== 'function') return null;
  if (typeof MediaMetadata !== 'function') return null;
  return candidate;
}

const mediaSession = getMediaSession();

type MediaSessionHandler = () => void;

const actionHandlers: Record<MediaSessionActionName, MediaSessionHandler> = {
  play: () => playerStore.play(),
  pause: () => playerStore.pause(),
  previoustrack: () => playerStore.previous(),
  nexttrack: () => playerStore.next(),
};

function clearHandlers(): void {
  if (!mediaSession) return;
  for (const action of MEDIA_SESSION_ACTION_NAMES) {
    try {
      mediaSession.setActionHandler(action, null);
    } catch {
      // Unsupported actions are ignored; clearing stays best-effort.
    }
  }
}

function clearMediaSession(): void {
  if (!mediaSession) return;
  try {
    mediaSession.metadata = null;
  } catch {
    // Media Session failures must never affect playback.
  }
  clearHandlers();
  try {
    mediaSession.playbackState = 'none';
  } catch {
    // Best-effort only.
  }
}

function registerHandlers(): void {
  if (!mediaSession) return;
  for (const action of MEDIA_SESSION_ACTION_NAMES) {
    try {
      mediaSession.setActionHandler(action, actionHandlers[action]);
    } catch {
      // Ignore unsupported actions; the remaining handlers still register.
    }
  }
}

function syncMetadata(): void {
  if (!mediaSession) return;
  const track = playerStore.player.currentTrack;
  if (!track) {
    clearMediaSession();
    return;
  }
  const metadata = normalizeMediaMetadata(track);
  try {
    mediaSession.metadata = new MediaMetadata({
      title: metadata.title,
      artist: metadata.artist,
      album: metadata.album,
    });
  } catch {
    // Metadata is best-effort; playback continues without it.
  }
  registerHandlers();
}

function syncPlaybackState(): void {
  if (!mediaSession) return;
  if (!playerStore.player.currentTrack) return;
  try {
    mediaSession.playbackState = normalizePlaybackState(playerStore.player.status);
  } catch {
    // Best-effort only.
  }
}

watch(
  () => playerStore.player.currentTrack,
  () => {
    syncMetadata();
    syncPlaybackState();
  },
  { immediate: true },
);

watch(
  () => playerStore.player.status,
  () => {
    syncPlaybackState();
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  clearMediaSession();
});
</script>
