import { createSearchEngine, type SearchEngine } from '@linnmusic/search-engine';
import { createLocalLibraryAdapter } from '../search/local-library-adapter';
import { getDatabase } from './database.service';

let searchEngine: SearchEngine | null = null;

/**
 * Main-process search engine singleton. Only the local library adapter is
 * registered today; external platforms are not connected and never return
 * simulated results, so the engine reports only the `local` platform status.
 */
export function getSearchEngine(): SearchEngine {
  if (!searchEngine) {
    const engine = createSearchEngine();
    engine.registerAdapter(
      createLocalLibraryAdapter({ listLocalTracks: () => getDatabase().listLocalTracks() }),
    );
    searchEngine = engine;
  }
  return searchEngine;
}
