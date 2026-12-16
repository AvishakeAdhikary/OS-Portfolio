<template>
  <article class="card" :class="['k-' + item.kind, { current: item.current }]">
    <header class="card-head">
      <span class="kind hud">{{ kindLabel }}</span>
      <time class="when hud" :datetime="item.date">{{ item.when }}</time>
    </header>
    <h3 class="card-title">{{ item.title }}</h3>
    <div v-if="item.subtitle" class="card-sub">{{ item.subtitle }}</div>
    <p v-if="item.detail" class="card-text">{{ item.detail }}</p>
    <a v-if="item.link" class="card-link hud" :href="item.link" target="_blank" rel="noopener">
      {{ linkLabel }} <UiIcon name="external-link" :size="12" />
    </a>
    <div v-if="item.media" class="media">
      <img v-if="item.media.type === 'image'" :src="item.media.src" :alt="item.title" loading="lazy" />
      <iframe
        v-else-if="item.media.type === 'video'"
        :src="item.media.src"
        :title="item.title"
        loading="lazy"
        allowfullscreen
      ></iframe>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue';
import { journeyKinds } from '@/knowledge';
import UiIcon from '@/components/os/UiIcon.vue';

const props = defineProps({
  item: { type: Object, required: true },
});

const kindLabel = computed(() => {
  const k = journeyKinds.find((j) => j.id === props.item.kind);
  return props.item.current ? `${k?.label ?? props.item.kind} · now` : (k?.label ?? props.item.kind);
});

const linkLabel = computed(() => {
  try {
    const host = new URL(props.item.link).hostname.replace(/^www\./, '');
    return host === 'doi.org' ? 'Read (DOI)' : host;
  } catch {
    return 'Open';
  }
});
</script>

<style scoped>
.card {
  position: relative;
  background: var(--surface-strong);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-window);
  padding: 14px 16px;
  transition: border-color var(--dur-fast) ease, box-shadow var(--dur-fast) ease;
}
.card:hover {
  border-color: color-mix(in oklab, var(--accent) 55%, var(--glass-border));
  box-shadow: 0 0 22px -8px var(--accent-glow);
}
.card.current { border-color: color-mix(in oklab, var(--accent) 45%, var(--glass-border)); }
.card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
}
.kind { color: var(--accent); }
.when { font-variant-numeric: tabular-nums; white-space: nowrap; }
.card-title {
  margin: 0 0 2px;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 14px;
  letter-spacing: -0.02em;
  line-height: 1.35;
}
.card-sub { font-size: 12px; color: var(--text-dim); margin-bottom: 8px; }
.card-text { font-size: 12px; color: var(--text); margin: 0 0 8px; line-height: 1.6; }
.card-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--accent);
  text-decoration: none;
  margin-bottom: 8px;
}
.card-link:hover { text-decoration: underline; text-underline-offset: 3px; }

.media img,
.media iframe {
  width: 100%;
  max-height: 160px;
  border-radius: 8px;
  display: block;
  background: var(--bg-0);
  border: 1px solid var(--glass-border);
  object-fit: cover;
}
.media iframe { aspect-ratio: 16/9; height: auto; max-height: none; }
</style>
