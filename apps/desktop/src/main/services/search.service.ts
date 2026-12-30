import { SpotifyAdapter, type SpotifyAccessToken } from '@linnmusic/adapter-spotify';
import { createSearchEngine, type SearchEngine } from '@linnmusic/search-engine';
import { createLocalLibraryAdapter } from '../search/local-library-adapter';
import { getDatabase } from './database.service';

let searchEngine: SearchEngine | null = null;

/**
 * Main-process-only Spotify token source. The PKCE authorization/token
 * exchange flow is not wired yet, so there is currently no valid token and
 * the adapter reports Spotify as unavailable (without any network call).
 * Tokens must never be exposed to the renderer.
 */
async function getSpotifyAccessToken(): Promise<SpotifyAccessToken | null> {
  return null;
}

/** Read the public PKCE client id from the main-process environment. */
function readSpotifyClientId(): string | undefined {
  const raw = process.env.LINNMUSIC_SPOTIFY_CLIENT_ID;
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function buildSearchEngine(): SearchEngine {
  const engine = createSearchEngine();
  engine.registerAdapter(
    createLocalLibraryAdapter({ listLocalTracks: () => getDatabase().listLocalTracks() }),
  );
  // Register Spotify only when the main process has a client id configured.
  const spotifyClientId = readSpotifyClientId();
  if (spotifyClientId) {
    engine.registerAdapter(
      new SpotifyAdapter({ clientId: spotifyClientId, getAccessToken: getSpotifyAccessToken }),
    );
  }
  return engine;
}

/**
 * Main-process search engine singleton. Only the local library adapter and
 * the configured Spotify Web API search adapter (when
 * LINNMUSIC_SPOTIFY_CLIENT_ID is set) are registered; every other platform
 * stays unconnected and never returns simulated results.
 */
export function getSearchEngine(): SearchEngine {
  if (!searchEngine) {
    searchEngine = buildSearchEngine();
  }
  return searchEngine;
}
