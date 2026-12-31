import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { app, screen, type BrowserWindow } from 'electron';
import {
  DEFAULT_WINDOW_STATE,
  parseWindowState,
  shouldCaptureWindowState,
  type DisplayWorkArea,
  type WindowState,
} from './window-state';

const SAVE_DEBOUNCE_MS = 400;

export interface WindowStateServiceOptions {
  readonly filePath?: string;
  readonly debounceMs?: number;
  readonly getWorkAreas?: () => readonly DisplayWorkArea[];
}

/**
 * Persists the main window's normal bounds and maximized flag to a dedicated
 * JSON file in userData (`linnmusic-window-state.json`) — separate from the
 * app settings schema. Saves are debounced, and minimized/hidden windows never
 * overwrite the last known normal bounds.
 */
export class WindowStateService {
  private state: WindowState = { ...DEFAULT_WINDOW_STATE };
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private dirty = false;
  private readonly filePathOverride: string | undefined;
  private readonly debounceMs: number;
  private readonly getWorkAreas: () => readonly DisplayWorkArea[];

  constructor(options: WindowStateServiceOptions = {}) {
    this.filePathOverride = options.filePath;
    this.debounceMs = options.debounceMs ?? SAVE_DEBOUNCE_MS;
    this.getWorkAreas =
      options.getWorkAreas ?? (() => screen.getAllDisplays().map((display) => display.workArea));
  }

  private getFilePath(): string {
    return this.filePathOverride ?? join(app.getPath('userData'), 'linnmusic-window-state.json');
  }

  /** Reads + validates the persisted state (called after app.whenReady). */
  load(): WindowState {
    try {
      const raw = readFileSync(this.getFilePath(), 'utf8');
      this.state = parseWindowState(raw, this.getWorkAreas());
    } catch {
      this.state = { ...DEFAULT_WINDOW_STATE };
    }
    return this.state;
  }

  getState(): WindowState {
    return this.state;
  }

  /** Starts tracking a window: debounced saves on move/resize/maximize changes. */
  track(window: BrowserWindow): void {
    const capture = (): void => {
      if (
        !shouldCaptureWindowState({
          isDestroyed: window.isDestroyed(),
          isMinimized: window.isMinimized(),
          isVisible: window.isVisible(),
        })
      ) {
        return;
      }
      // getNormalBounds() keeps the restore bounds while maximized/minimized.
      const bounds = window.getNormalBounds();
      const next: WindowState = {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        isMaximized: window.isMaximized(),
      };
      if (
        next.x === this.state.x &&
        next.y === this.state.y &&
        next.width === this.state.width &&
        next.height === this.state.height &&
        next.isMaximized === this.state.isMaximized
      ) {
        return;
      }
      this.state = next;
      this.dirty = true;
      this.scheduleSave();
    };

    window.on('resize', capture);
    window.on('move', capture);
    window.on('maximize', capture);
    window.on('unmaximize', capture);
    window.on('close', () => {
      capture();
      this.flush();
    });
  }

  private scheduleSave(): void {
    if (this.saveTimer !== undefined) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = undefined;
      this.writeNow();
    }, this.debounceMs);
  }

  private writeNow(): void {
    if (!this.dirty) return;
    try {
      const targetPath = this.getFilePath();
      mkdirSync(dirname(targetPath), { recursive: true });
      writeFileSync(targetPath, JSON.stringify(this.state, null, 2), 'utf8');
      this.dirty = false;
    } catch {
      // Window state is a convenience; persistence failures must never crash the app.
    }
  }

  /** Writes any pending debounced state immediately (e.g. before app quit). */
  flush(): void {
    if (this.saveTimer !== undefined) {
      clearTimeout(this.saveTimer);
      this.saveTimer = undefined;
    }
    this.writeNow();
  }
}

export const windowStateService = new WindowStateService();
