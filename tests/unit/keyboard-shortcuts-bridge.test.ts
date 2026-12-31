// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import KeyboardShortcutBridge from '@/components/KeyboardShortcutBridge.vue';
import { usePlayerStore } from '@/stores/player.store';

function keydown(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  return new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
}

describe('KeyboardShortcutBridge', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('maps Space/ArrowLeft/ArrowRight to player actions and prevents default', () => {
    const store = usePlayerStore();
    const toggle = vi.spyOn(store, 'togglePlay').mockImplementation(() => {});
    const previous = vi.spyOn(store, 'previous').mockImplementation(() => {});
    const next = vi.spyOn(store, 'next').mockImplementation(() => {});
    const wrapper = mount(KeyboardShortcutBridge);

    const space = keydown(' ');
    window.dispatchEvent(space);
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(space.defaultPrevented).toBe(true);

    const left = keydown('ArrowLeft');
    window.dispatchEvent(left);
    expect(previous).toHaveBeenCalledTimes(1);
    expect(left.defaultPrevented).toBe(true);

    const right = keydown('ArrowRight');
    window.dispatchEvent(right);
    expect(next).toHaveBeenCalledTimes(1);
    expect(right.defaultPrevented).toBe(true);

    const enter = keydown('Enter');
    window.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
    expect(toggle).toHaveBeenCalledTimes(1);

    wrapper.unmount();
  });

  it('does not trigger or prevent default for modifiers and editable targets', () => {
    const store = usePlayerStore();
    const toggle = vi.spyOn(store, 'togglePlay').mockImplementation(() => {});
    const previous = vi.spyOn(store, 'previous').mockImplementation(() => {});
    const next = vi.spyOn(store, 'next').mockImplementation(() => {});
    const wrapper = mount(KeyboardShortcutBridge);

    for (const init of [
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { shiftKey: true },
    ]) {
      const modified = keydown(' ', init);
      window.dispatchEvent(modified);
      expect(modified.defaultPrevented).toBe(false);
    }
    expect(toggle).not.toHaveBeenCalled();

    const input = document.createElement('input');
    document.body.appendChild(input);
    const inputEvent = keydown(' ');
    input.dispatchEvent(inputEvent);
    expect(inputEvent.defaultPrevented).toBe(false);

    const textarea = document.createElement('textarea');
    document.body.appendChild(textarea);
    const textareaEvent = keydown('ArrowLeft');
    textarea.dispatchEvent(textareaEvent);
    expect(textareaEvent.defaultPrevented).toBe(false);

    const select = document.createElement('select');
    document.body.appendChild(select);
    const selectEvent = keydown('ArrowRight');
    select.dispatchEvent(selectEvent);
    expect(selectEvent.defaultPrevented).toBe(false);

    const editable = document.createElement('div');
    Object.defineProperty(editable, 'isContentEditable', { value: true });
    document.body.appendChild(editable);
    const editableEvent = keydown(' ');
    editable.dispatchEvent(editableEvent);
    expect(editableEvent.defaultPrevented).toBe(false);

    expect(toggle).not.toHaveBeenCalled();
    expect(previous).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('removes the window keydown listener on unmount', () => {
    const store = usePlayerStore();
    const toggle = vi.spyOn(store, 'togglePlay').mockImplementation(() => {});
    const wrapper = mount(KeyboardShortcutBridge);
    wrapper.unmount();

    const event = keydown(' ');
    window.dispatchEvent(event);
    expect(toggle).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });
});
