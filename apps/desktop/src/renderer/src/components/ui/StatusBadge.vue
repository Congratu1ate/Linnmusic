<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] border px-2.5 py-0.5 text-xs font-medium tracking-wide"
    :class="toneClasses"
  >
    <span class="h-1.5 w-1.5 rounded-full" :class="dotClasses" />
    <slot>{{ label }}</slot>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
    label?: string;
  }>(),
  {
    tone: 'neutral',
    label: '',
  },
);

const toneClasses = computed(() => {
  switch (props.tone) {
    case 'accent':
      return 'border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] text-[var(--accent-primary)]';
    case 'success':
      return 'border-emerald-500/30 bg-emerald-500/10 text-[var(--status-success)]';
    case 'warning':
      return 'border-amber-500/30 bg-amber-500/10 text-[var(--status-warning)]';
    case 'danger':
      return 'border-rose-500/30 bg-rose-500/10 text-[var(--status-danger)]';
    default:
      return 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]';
  }
});

const dotClasses = computed(() => {
  switch (props.tone) {
    case 'accent':
      return 'bg-[var(--accent-primary)]';
    case 'success':
      return 'bg-[var(--status-success)]';
    case 'warning':
      return 'bg-[var(--status-warning)]';
    case 'danger':
      return 'bg-[var(--status-danger)]';
    default:
      return 'bg-[var(--status-neutral)]';
  }
});
</script>
