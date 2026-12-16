<template>
  <div ref="rootEl" class="timeline">
    <div class="toolbar">
      <h2 class="title hud"><span class="sig">//</span> journey <span class="count">{{ items.length }}</span></h2>
      <div class="kinds" role="group" aria-label="Show entries of kind">
        <button
          v-for="k in kinds"
          :key="k.id"
          type="button"
          class="chip"
          :class="{ on: shown.has(k.id) }"
          :aria-pressed="shown.has(k.id)"
          @click="toggleKind(k.id)"
        >
{{ k.label }} <span class="n">{{ k.count }}</span>
</button>
      </div>
      <div class="modes" role="radiogroup" aria-label="Layout">
        <button type="button" role="radio" :aria-checked="mode === 'vertical'" :class="{ on: mode === 'vertical' }" @click="mode = 'vertical'">Vertical</button>
        <button type="button" role="radio" :aria-checked="mode === 'horizontal'" :class="{ on: mode === 'horizontal' }" @click="mode = 'horizontal'">Horizontal</button>
      </div>
    </div>

    <p v-if="!items.length" class="empty hud">No entries of the selected kinds.</p>

    <!-- ── VERTICAL ─────────────────────────────────────────── -->
    <div v-else-if="mode === 'vertical'" class="v-track">
      <div class="v-rail"></div>
      <div
        v-for="(item, i) in items"
        :key="'v' + item.id"
        class="v-entry"
        :class="i % 2 === 0 ? 'v-right' : 'v-left'"
      >
        <div class="v-card-wrap" data-reveal>
          <TimelineCard :item="item" />
        </div>
        <div class="v-spine">
          <div class="dot" :class="{ live: item.current }"></div>
        </div>
        <div class="v-spacer"></div>
      </div>
    </div>

    <!-- ── HORIZONTAL ───────────────────────────────────────── -->
    <div v-else class="h-track">
      <div class="h-scroll">
        <!-- The rail spans the full scroll width, pinned to the connector row -->
        <div class="h-rail"></div>
        <div
          v-for="(item, i) in items"
          :key="'h' + item.id"
          class="h-entry"
          :class="i % 2 === 0 ? 'h-top' : 'h-bottom'"
        >
          <div class="h-half top">
            <TimelineCard v-if="i % 2 === 0" class="h-card" :item="item" />
          </div>
          <div class="h-connector">
            <div class="h-stem" :class="i % 2 === 0 ? 'stem-down' : 'stem-up'"></div>
            <div class="dot" :class="{ live: item.current }"></div>
          </div>
          <div class="h-half bottom">
            <TimelineCard v-if="i % 2 !== 0" class="h-card" :item="item" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { journey, journeyKinds } from '@/knowledge';
import { effects } from '@/lib/motion';
import TimelineCard from './TimelineCard.vue';
import photo1 from '@/assets/timelinephotos/KV-Kolkata.webp';
import photo2 from '@/assets/timelinephotos/KV2.webp';
import photo3 from '@/assets/timelinephotos/KV1.webp';
import photo4 from '@/assets/timelinephotos/KV1Grad.webp';
import photo5 from '@/assets/timelinephotos/Amity_University,_Kolkata.webp';
import photo6 from '@/assets/timelinephotos/Amity.webp';
import photo7 from '@/assets/timelinephotos/Amiphoria.webp';
import photo13 from '@/assets/photos/photo13.webp';
import photo17 from '@/assets/photos/photo17.webp';

const mode = ref('vertical');

// This site's photos and videos for each knowledge-base journey entry (facts come from the KB).
const MEDIA = {
  'education:kv-2-salt-lake#start': { type: 'image', src: photo1 },
  'education:kv-2-salt-lake#end': { type: 'image', src: photo2 },
  'education:kv-1-salt-lake#start': { type: 'image', src: photo3 },
  'education:kv-1-salt-lake#end': { type: 'image', src: photo4 },
  'education:amity-bca#start': { type: 'image', src: photo5 },
  'event:freshers-party-2018': { type: 'video', src: 'https://www.youtube.com/embed/OaCQOybf6DM' },
  'event:amiphoria-2020-performance': { type: 'video', src: 'https://www.youtube.com/embed/3EmTaiHGMqk' },
  'education:amity-bca#end': { type: 'image', src: photo13 },
  'education:amity-mca#start': { type: 'image', src: photo6 },
  'event:amiphoria-2022-volunteer': { type: 'image', src: photo7 },
  'education:amity-mca#end': { type: 'image', src: photo17 },
};

const all = journey.map((j) => ({ ...j, media: MEDIA[j.id] }));

// Kind filter: every kind the knowledge base has entries for, all shown at first.
const kinds = journeyKinds
  .map((k) => ({ ...k, count: all.filter((j) => j.kind === k.id).length }))
  .filter((k) => k.count);
const shown = ref(new Set(kinds.map((k) => k.id)));
function toggleKind(id) {
  const next = new Set(shown.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  shown.value = next;
}
const items = computed(() => all.filter((j) => shown.value.has(j.kind)));

// Reveal motion (design language): cards below the fold rise in as they scroll into view.
const rootEl = ref(null);
let stopEffects = () => {};
async function play() {
  await nextTick();
  stopEffects();
  stopEffects = rootEl.value ? effects(rootEl.value) : () => {};
}
onMounted(play);
watch([mode, items], play);
onBeforeUnmount(() => stopEffects());
</script>

<style scoped>
/* ── shell ──────────────────────────────────────── */
.timeline {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-1);
  color: var(--text);
}

.toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 16px;
  padding: 12px 20px;
  border-bottom: 1px solid var(--glass-border);
  flex-shrink: 0;
}
.title { margin: 0; font-weight: 400; }
.title .count { color: var(--text-dim); margin-left: 4px; }
.kinds { display: flex; flex-wrap: wrap; gap: 6px; flex: 1; }
.chip {
  padding: 4px 10px;
  font-size: 11px;
  border-radius: 999px;
  border: 1px solid var(--glass-border);
  color: var(--text-dim);
  transition: background var(--dur-fast) ease, color var(--dur-fast) ease, border-color var(--dur-fast) ease;
}
.chip .n { font-family: var(--font-hud); font-size: 10px; color: var(--text-faint); margin-left: 2px; }
.chip:hover { color: var(--text); border-color: var(--glass-border-strong); }
.chip.on { background: var(--accent-soft); border-color: var(--accent); color: var(--text); }
.chip.on .n { color: var(--accent); }
.modes {
  display: flex;
  border: 1px solid var(--glass-border);
  border-radius: 999px;
  padding: 2px;
  gap: 2px;
}
.modes button {
  padding: 5px 14px;
  font-size: 11px;
  border-radius: 999px;
  color: var(--text-dim);
  transition: background var(--dur-fast), color var(--dur-fast);
}
.modes button.on { background: var(--accent); color: var(--on-signal, #fff); box-shadow: 0 0 12px var(--accent-glow); }
.empty { padding: 40px 20px; text-align: center; }

.dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--accent);
  border: 3px solid var(--bg-1);
  box-shadow: 0 0 0 2px var(--accent), 0 0 10px var(--accent-glow);
  flex-shrink: 0;
  position: relative;
}
/* The current role pulses (design language pulse ring). */
.dot.live::after {
  content: '';
  position: absolute;
  inset: -3px;
  border-radius: 50%;
  border: 2px solid var(--accent);
  animation: dl-pulse-ring 1.8s var(--ease-pulse) infinite;
}

/* ── VERTICAL layout ────────────────────────────── */
.v-track {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
  padding: 28px 24px;
}

/* The actual centre rail */
.v-rail {
  position: absolute;
  top: 28px;
  bottom: 28px;
  left: calc(50% - 1px);
  width: 2px;
  background: linear-gradient(180deg, transparent 0%, var(--accent) 8%, var(--accent) 92%, transparent 100%);
  pointer-events: none;
}

.v-entry {
  display: grid;
  /* left card | spine | right card — spine column is 40px wide */
  grid-template-columns: 1fr 40px 1fr;
  align-items: start;
  margin-bottom: 32px;
  gap: 0;
}

/* spine column: dot centred */
.v-spine {
  grid-column: 2;
  display: flex;
  justify-content: center;
  padding-top: 18px;
  position: relative;
  z-index: 1;
}

/* right-side entry: card goes into column 3, spacer into column 1 */
.v-right .v-card-wrap { grid-column: 3; grid-row: 1; padding-left: 16px; }
.v-right .v-spacer    { grid-column: 1; grid-row: 1; }
.v-right .v-spine     { grid-column: 2; grid-row: 1; }

/* left-side entry: card goes into column 1, spacer into column 3 */
.v-left .v-card-wrap  { grid-column: 1; grid-row: 1; padding-right: 16px; }
.v-left .v-spacer     { grid-column: 3; grid-row: 1; }
.v-left .v-spine      { grid-column: 2; grid-row: 1; }

/* ── HORIZONTAL layout ──────────────────────────── */
.h-track {
  flex: 1;
  overflow: hidden;
  position: relative;
}
.h-scroll {
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  display: flex;
  align-items: stretch;
  padding: 0 32px;
  position: relative;
}

/* The horizontal rail — absolutely positioned, spans full scroll width */
.h-rail {
  position: absolute;
  /* sits in the connector row, which is 28px tall and placed at top 50% */
  top: calc(50% - 1px);
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent 0%, var(--accent) 4%, var(--accent) 96%, transparent 100%);
  pointer-events: none;
  z-index: 0;
}

.h-entry {
  flex: 0 0 260px;
  display: grid;
  grid-template-rows: 1fr 28px 1fr;  /* top half | connector row | bottom half */
  margin-right: 8px;
}

/* Top half: even entries get card on top */
.h-half.top {
  grid-row: 1;
  display: flex;
  align-items: flex-end;
  padding-bottom: 8px;
}
/* Bottom half: odd entries get card on bottom */
.h-half.bottom {
  grid-row: 3;
  display: flex;
  align-items: flex-start;
  padding-top: 8px;
}
.h-card { width: 100%; }

/* Connector row: the dot + stem */
.h-connector {
  grid-row: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  z-index: 1;
}
.h-stem {
  position: absolute;
  width: 2px;
  background: var(--accent);
}
.h-stem.stem-down  { top: 50%; bottom: 0; }
.h-stem.stem-up    { top: 0;   bottom: 50%; }

@media (max-width: 720px) {
  .v-entry { grid-template-columns: 28px 1fr; }
  .v-rail  { left: 14px; }
  .v-right .v-card-wrap, .v-left .v-card-wrap {
    grid-column: 2; grid-row: 1; padding: 0 0 0 12px;
  }
  .v-right .v-spacer, .v-left .v-spacer { display: none; }
  .v-right .v-spine, .v-left .v-spine   { grid-column: 1; }
}
</style>
