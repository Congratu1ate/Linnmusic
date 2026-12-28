<template>
  <button
    type="button"
    :disabled="disabled"
    :title="label"
    :aria-label="label"
    class="app-no-drag inline-flex items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-[var(--text-secondary)] transition-colors duration-[var(--duration-fast)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-40"
    :class="size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'"
    @click="$emit('click', $event)"
  >
    <slot />
  </button>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string;
    disabled?: boolean;
    size?: 'sm' | 'md';
  }>(),
  {
    disabled: false,
    size: 'md',
  },
);

defineEmits<{
  click: [event: MouseEvent];
}>();
</script>
