<template>
  <section
    class="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors duration-[var(--duration-normal)]"
    :class="[
      glass ? 'glass-surface' : '',
      elevated ? 'shadow-[var(--shadow-elevated)]' : '',
      padded ? 'p-5' : '',
    ]"
  >
    <slot />
  </section>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    glass?: boolean;
    elevated?: boolean;
    padded?: boolean;
  }>(),
  {
    glass: false,
    elevated: false,
    padded: true,
  },
);
</script>
