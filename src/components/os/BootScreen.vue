<template>
  <div class="boot">
    <div class="boot-stage">
      <p class="hud kicker"><span class="sig">//</span> portfolio edition</p>
      <div class="brand"><span class="sig">~/</span>{{ handle }}<span class="os">&nbsp;os</span><span class="caret" aria-hidden="true">_</span></div>

      <ol class="boot-log" aria-live="polite">
        <li v-for="(line, i) in log" :key="i + line" :class="{ current: i === log.length - 1 }">
          <span class="mark" aria-hidden="true">{{ line.startsWith('! ') ? '!' : i === log.length - 1 && osStore.bootProgress < 1 ? '›' : '✓' }}</span>{{ line.replace(/^! /, '') }}
        </li>
      </ol>

      <div class="progress-wrap" :aria-valuenow="Math.round(osStore.bootProgress * 100)" aria-valuemin="0" aria-valuemax="100" aria-label="Starting" role="progressbar">
        <div class="progress-track">
          <div class="progress-fill" :style="{ width: progressPct }"></div>
        </div>
        <div class="progress-meta hud">
          <span class="msg">{{ osStore.bootMessage }}</span>
          <span class="pct">{{ Math.round(osStore.bootProgress * 100) }}%</span>
        </div>
      </div>
    </div>

    <div class="boot-footer hud">{{ detail }}</div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { font, image, module, runTasks } from '@/lib/loader.js';
import { loadApp, taskbarPinned } from '@/apps/registry.js';
import { useOsStore } from '@/stores/os';
import { name } from '@/knowledge';

const osStore = useOsStore();
// The "~/name" signature of the design language, from the knowledge base.
const handle = name.split(/\s+/)[0].toLowerCase();

// Boot log: every stage message stays on screen, newest last (the last few lines only).
const log = ref([]);
watch(
  () => osStore.bootMessage,
  (msg) => {
    if (!msg || /^Loading assets \(/.test(msg)) return;
    log.value = [...log.value.slice(-5), msg];
  },
  { immediate: true },
);

const progressPct = computed(() => `${Math.round(osStore.bootProgress * 100)}%`);
// Real counts of what has loaded, per stage.
const counts = ref({ fonts: [0, 0], assets: [0, 0], apps: [0, 0] });
const detail = computed(() => Object.entries(counts.value).filter(([, [, n]]) => n).map(([k, [d, n]]) => `${k} ${d}/${n}`).join(' · '));

// Boot is real work, nothing scripted: every percent is a font that loaded, image bytes that
// arrived and decoded, or an app chunk that was fetched and evaluated (lib/loader.js, the
// design language's loader). Stage slices: fonts 0-15 %, system assets 15-80 %, apps 80-100 %.
const ctl = new AbortController();

const FONTS = [
  ['JetBrains Mono Variable', '700'],
  ['JetBrains Mono Variable', '400'],
  ['Inter Variable', '400'],
  ['Geist Mono Variable', '400'],
];

// Only what the lock screen, login and desktop show first (about 0.6 MB). Photos,
// certificates, timeline images, music and the video wallpaper load when an app or
// setting needs them, so a slow connection or low-end device reaches the desktop fast.
function gatherAssets() {
  const modules = import.meta.glob([
    '/src/assets/icons/*.svg',
    '/src/assets/AvishakeAdhikaryDP.webp',
    '/src/assets/lockscreen.webp',
  ], { eager: true, query: '?url', import: 'default' });
  return Object.values(modules);
}

/** Run one stage inside [from, to] of the bar; returns how many tasks failed. */
async function stage(key, message, tasks, from, to) {
  osStore.setBoot(from, message);
  counts.value[key] = [0, tasks.length];
  const { failures } = await runTasks(tasks, {
    signal: ctl.signal,
    onProgress: ({ ratio, done }) => {
      counts.value[key] = [done, tasks.length];
      osStore.setBoot(from + (to - from) * ratio);
    },
  });
  return failures.length;
}

async function boot() {
  const failed = [];
  const fonts = await stage('fonts', 'Loading fonts…', FONTS.map(([family, weight]) => font(family, { weight, label: family })), 0, 0.15);
  if (fonts) failed.push(`${fonts} font(s) fall back to system fonts`);

  const assets = await stage('assets', 'Loading system assets…', gatherAssets().map((url) => image(url)), 0.15, 0.8);
  if (assets) failed.push(`${assets} asset(s) will load when shown`);

  const apps = await stage('apps', 'Loading apps…', taskbarPinned.map((app) => module(() => loadApp(app), { label: app.name })), 0.8, 1);
  if (apps) failed.push(`${apps} app(s) will load when opened`);

  for (const line of failed) log.value = [...log.value.slice(-5), `! ${line}`];
  osStore.setBoot(1, 'Ready');
  osStore.setPhase('lock');
}

onBeforeUnmount(() => ctl.abort());
onMounted(boot);
</script>

<style scoped>
.boot {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  /* Signal glow over the design language's 48px line grid. */
  background:
    radial-gradient(ellipse 70% 55% at 50% 38%, var(--accent-faint), transparent 70%),
    linear-gradient(var(--glass-border) 1px, transparent 1px) -1px -1px / 48px 48px,
    linear-gradient(90deg, var(--glass-border) 1px, transparent 1px) -1px -1px / 48px 48px,
    var(--bg-0);
  color: var(--text);
  overflow: hidden;
  animation: os-fade-in 500ms ease;
}

.boot-stage {
  position: relative;
  width: min(420px, 84vw);
  z-index: 1;
}
.kicker { margin: 0 0 10px; }
.brand {
  font-family: var(--font-display);
  font-size: clamp(30px, 6vw, 44px);
  font-weight: 700;
  letter-spacing: -0.045em;
  line-height: 1;
  text-shadow: 0 0 28px var(--accent-glow);
}
.brand .os { color: var(--text-dim); font-weight: 500; }
.brand .caret { color: var(--accent); animation: dl-caret 1.06s steps(1) infinite; }

.boot-log {
  list-style: none;
  margin: 26px 0 0;
  padding: 0;
  min-height: 9.6em;
  font-family: var(--font-display);
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-faint);
}
.boot-log li { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; animation: dl-tok-in 260ms var(--ease-signal) both; }
.boot-log li.current { color: var(--text); }
.boot-log .mark { display: inline-block; width: 1.4em; color: var(--accent); }

.progress-wrap { margin: 18px 0 0; }
.progress-track {
  width: 100%;
  height: 2px;
  background: var(--glass-border);
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  background: var(--accent);
  transition: width 200ms var(--ease-signal);
  box-shadow: 0 0 12px var(--accent-glow);
}
.progress-meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
}
.progress-meta .msg { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pct {
  font-variant-numeric: tabular-nums;
  color: var(--accent);
}

.boot-footer {
  position: absolute;
  bottom: 28px;
  color: var(--text-faint);
}
</style>
