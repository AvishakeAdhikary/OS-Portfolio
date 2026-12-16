<template>
  <!-- The drawn UI icon set (src/assets/icons/ui, our own files), inlined so it takes
       currentColor and --icon-accent. Decorative: the control around it carries the label. -->
  <span class="ui-icon" :style="size ? { fontSize: `${size}px` } : undefined" aria-hidden="true" v-html="svg"></span>
</template>

<script setup>
import { computed } from 'vue';

const files = import.meta.glob('/src/assets/icons/ui/*.svg', { eager: true, query: '?raw', import: 'default' });
const ICONS = Object.fromEntries(Object.entries(files).map(([p, svg]) => [p.slice(p.lastIndexOf('/') + 1, -4), svg]));

const props = defineProps({
  name: { type: String, required: true },
  size: { type: Number, default: 0 },
});

const svg = computed(() => {
  const s = ICONS[props.name];
  if (!s) throw new Error(`UiIcon: no icon named "${props.name}"`);
  return s;
});
</script>

<style scoped>
.ui-icon {
  display: inline-grid;
  place-items: center;
  width: 1em;
  height: 1em;
  font-size: 18px;
  flex-shrink: 0;
  line-height: 0;
}
.ui-icon :deep(svg) {
  width: 100%;
  height: 100%;
}
</style>
