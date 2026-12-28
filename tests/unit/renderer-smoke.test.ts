// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { mount } from '@vue/test-utils';
import StatusBadge from '@/components/ui/StatusBadge.vue';
import GlassPanel from '@/components/ui/GlassPanel.vue';
import { useAppStore } from '@/stores/app.store';

describe('Renderer design system & stores', () => {
  it('renders StatusBadge and GlassPanel primitives', () => {
    const badge = mount(StatusBadge, {
      props: { tone: 'accent', label: 'M0 Ready' },
    });
    expect(badge.text()).toContain('M0 Ready');

    const panel = mount(GlassPanel, {
      props: { glass: true },
      slots: { default: '<p>Linnmusic Space</p>' },
    });
    expect(panel.text()).toContain('Linnmusic Space');
  });

  it('applies theme and reduced-motion attributes via app store', async () => {
    setActivePinia(createPinia());
    const store = useAppStore();
    await store.initialize();

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    await store.setTheme('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    await store.setReducedMotion(true);
    expect(document.documentElement.getAttribute('data-reduced-motion')).toBe('true');
  });
});
