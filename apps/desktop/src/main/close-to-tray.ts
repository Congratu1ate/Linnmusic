export interface CloseDecisionInputs {
  /** Current persisted "minimize to tray" preference. */
  readonly minimizeToTray: boolean;
  /** Whether a working tray icon currently exists. */
  readonly trayAvailable: boolean;
}

export type CloseAction = 'hide-to-tray' | 'close';

/**
 * Pure, synchronous decision logic for the main window's close button:
 * - force-quit requested (tray menu "Quit", app.quit, before-quit): close
 * - minimizeToTray enabled and tray available: hide to tray instead of closing
 * - otherwise: close normally
 */
export class CloseToTrayController {
  private forceQuit = false;

  /** Marks that the next window close must really close the app (bypasses tray hiding). */
  requestForceQuit(): void {
    this.forceQuit = true;
  }

  isForceQuitRequested(): boolean {
    return this.forceQuit;
  }

  decide(inputs: CloseDecisionInputs): CloseAction {
    if (this.forceQuit) return 'close';
    if (inputs.minimizeToTray && inputs.trayAvailable) return 'hide-to-tray';
    return 'close';
  }
}

/** Shared instance used by the main process window and tray wiring. */
export const closeToTrayController = new CloseToTrayController();
