import { describe, expect, it } from 'vitest';
import { CloseToTrayController } from '../../apps/desktop/src/main/close-to-tray';

describe('close-to-tray decision logic', () => {
  it('hides to the tray when the preference is enabled and a tray is available', () => {
    const controller = new CloseToTrayController();
    expect(controller.decide({ minimizeToTray: true, trayAvailable: true })).toBe('hide-to-tray');
  });

  it('closes normally when the preference is disabled', () => {
    const controller = new CloseToTrayController();
    expect(controller.decide({ minimizeToTray: false, trayAvailable: true })).toBe('close');
  });

  it('closes normally when the tray is unavailable even if the preference is enabled', () => {
    const controller = new CloseToTrayController();
    expect(controller.decide({ minimizeToTray: true, trayAvailable: false })).toBe('close');
  });

  it('closes normally when force-quit has been requested, skipping tray hiding', () => {
    const controller = new CloseToTrayController();
    controller.requestForceQuit();
    expect(controller.isForceQuitRequested()).toBe(true);
    expect(controller.decide({ minimizeToTray: true, trayAvailable: true })).toBe('close');
  });

  it('starts without force-quit and keeps the flag once requested', () => {
    const controller = new CloseToTrayController();
    expect(controller.isForceQuitRequested()).toBe(false);
    expect(controller.decide({ minimizeToTray: true, trayAvailable: true })).toBe('hide-to-tray');
    controller.requestForceQuit();
    expect(controller.decide({ minimizeToTray: true, trayAvailable: true })).toBe('close');
    expect(controller.decide({ minimizeToTray: true, trayAvailable: true })).toBe('close');
  });
});
