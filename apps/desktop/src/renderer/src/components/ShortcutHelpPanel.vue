<template>
  <div
    v-if="appStore.shortcutHelpOpen"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
    data-testid="shortcut-help-backdrop"
    @click.self="appStore.closeShortcutHelp()"
  >
    <section
      data-testid="shortcut-help-panel"
      role="dialog"
      aria-modal="true"
      :aria-label="isZh ? '键盘快捷键帮助' : 'Keyboard shortcut help'"
      class="max-h-[80vh] w-full max-w-xl overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-elevated)]"
    >
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="text-lg font-semibold text-[var(--text-primary)]">
            {{ isZh ? '键盘快捷键' : 'Keyboard Shortcuts' }}
          </h2>
          <p class="mt-1 text-xs text-[var(--text-muted)]">
            {{
              isZh
                ? '以下均为当前版本已实现的快捷键。'
                : 'Only shortcuts implemented in this build are listed.'
            }}
          </p>
        </div>
        <button
          type="button"
          data-testid="shortcut-help-close"
          class="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-2 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          :aria-label="isZh ? '关闭快捷键帮助' : 'Close keyboard shortcut help'"
          @click="appStore.closeShortcutHelp()"
        >
          {{ isZh ? '关闭' : 'Close' }}
        </button>
      </div>

      <div class="mt-5 space-y-5">
        <section
          v-for="section in sections"
          :key="section.id"
          :data-testid="`shortcut-help-section-${section.id}`"
        >
          <h3 class="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            {{ section.title }}
          </h3>
          <p class="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {{ section.note }}
          </p>
          <ul class="mt-2 space-y-2">
            <li
              v-for="item in section.items"
              :key="item.id"
              class="flex items-center justify-between gap-4 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2"
            >
              <span class="text-xs text-[var(--text-secondary)]">{{ item.description }}</span>
              <kbd
                class="shrink-0 rounded border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-xs text-[var(--text-primary)]"
              >
                {{ item.keys }}
              </kbd>
            </li>
          </ul>
        </section>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { buildShortcutHelpSections, resolveShortcutHelpKey } from '../services/shortcut-help';
import { useAppStore } from '../stores/app.store';

const appStore = useAppStore();
const sections = computed(() => buildShortcutHelpSections(appStore.settings.locale));
const isZh = computed(() => appStore.isZh);

function handleKeyDown(event: KeyboardEvent): void {
  const action = resolveShortcutHelpKey(
    {
      key: event.key,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
      repeat: event.repeat,
      isComposing: event.isComposing,
      target: event.target,
    },
    appStore.shortcutHelpOpen,
  );
  if (!action) return;
  event.preventDefault();
  if (action === 'open') {
    appStore.openShortcutHelp();
  } else {
    appStore.closeShortcutHelp();
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown);
});
</script>
