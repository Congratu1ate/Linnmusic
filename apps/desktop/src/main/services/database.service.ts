import { join } from 'node:path';
import { app } from 'electron';
import { LinnmusicDatabase } from '@linnmusic/database';

/**
 * Owns the embedded SQLite database (userData/linnmusic.db).
 * Main-process only: the renderer reaches data through whitelisted IPC.
 */
let database: LinnmusicDatabase | null = null;

export function getDatabase(): LinnmusicDatabase {
  if (!database) {
    database = new LinnmusicDatabase({
      filePath: join(app.getPath('userData'), 'linnmusic.db'),
    });
  }
  return database;
}

export function closeDatabase(): void {
  database?.close();
  database = null;
}
