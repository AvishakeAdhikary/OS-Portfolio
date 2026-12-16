<template>
  <div class="settings">
    <nav class="side" aria-label="Settings sections">
      <button
        v-for="t in tabs"
        :key="t.id"
        type="button"
        class="tab"
        :class="{ on: active === t.id }"
        :aria-current="active === t.id ? 'page' : undefined"
        @click="active = t.id"
      >
        <UiIcon :name="t.icon" :size="18" />
        <span class="tab-label">{{ t.label }}</span>
      </button>
    </nav>

    <div class="content">
      <section v-if="active === 'system'">
        <p class="hud kicker">// system</p>
        <h2>System</h2>
        <div class="card-row">
          <div class="stat panel">
            <div class="hud">Device</div>
            <div class="stat-value">Avishake-PC</div>
          </div>
          <div class="stat panel">
            <div class="hud">Edition</div>
            <div class="stat-value">Portfolio OS · v1.0</div>
          </div>
          <div class="stat panel">
            <div class="hud">Uptime</div>
            <div class="stat-value">{{ uptime }}</div>
          </div>
        </div>
        <div class="row">
          <span class="label" id="motion-label">Motion</span>
          <div class="seg" role="radiogroup" aria-labelledby="motion-label">
            <button
              v-for="m in motions"
              :key="m.id"
              type="button"
              role="radio"
              :aria-checked="osStore.motion === m.id"
              :class="{ on: osStore.motion === m.id }"
              @click="osStore.setMotion(m.id)"
            >
{{ m.label }}
</button>
          </div>
        </div>
        <p class="hint">Full plays every animation. System follows your device's reduced-motion setting. Reduced turns animation off.</p>
        <div class="row">
          <label class="label" for="crt-toggle">Scanlines &amp; vignette</label>
          <input id="crt-toggle" type="checkbox" class="toggle" :checked="osStore.crt" @change="(e) => osStore.setCrt(e.target.checked)" />
        </div>
        <div class="row">
          <label class="label" for="brightness">Brightness</label>
          <input id="brightness" type="range" min="0.3" max="1" step="0.01" :value="osStore.brightness" @input="(e) => osStore.setBrightness(+e.target.value)" />
          <span class="val hud">{{ Math.round(osStore.brightness * 100) }}%</span>
        </div>
      </section>

      <section v-else-if="active === 'personalization'">
        <p class="hud kicker">// personalization</p>
        <h2>Personalization</h2>
        <div class="row">
          <span class="label" id="theme-label">Theme</span>
          <div class="seg" role="radiogroup" aria-labelledby="theme-label">
            <button type="button" role="radio" :aria-checked="osStore.theme === 'dark'" :class="{ on: osStore.theme === 'dark' }" @click="osStore.setTheme('dark')">Dark</button>
            <button type="button" role="radio" :aria-checked="osStore.theme === 'light'" :class="{ on: osStore.theme === 'light' }" @click="osStore.setTheme('light')">Light</button>
          </div>
        </div>

        <div class="row">
          <span class="label">Accent</span>
          <div class="accent-row">
            <button
              v-for="color in accentColors"
              :key="color"
              type="button"
              class="swatch"
              :style="{ background: color }"
              :class="{ on: osStore.accent === color }"
              :aria-label="`Accent ${color}${color === DEFAULT_ACCENT ? ' (signal)' : ''}`"
              :aria-pressed="osStore.accent === color"
              @click="osStore.setAccent(color)"
            ></button>
          </div>
        </div>

        <div class="row column">
          <span class="label">Wallpaper</span>
          <div class="wp-grid">
            <button
              v-for="(wp, i) in wallpapers"
              :key="i"
              type="button"
              class="wp"
              :class="{ on: osStore.wallpaperIndex === i }"
              :aria-pressed="osStore.wallpaperIndex === i"
              @click="osStore.setWallpaper(i)"
            >
              <div class="wp-preview" :style="previewStyle(wp)"></div>
              <span class="hud">{{ wp.label }}</span>
            </button>
          </div>
        </div>
      </section>

      <section v-else-if="active === 'sound'">
        <p class="hud kicker">// sound</p>
        <h2>Sound</h2>
        <div class="row">
          <label class="label" for="volume">Master volume</label>
          <input id="volume" type="range" min="0" max="1" step="0.01" :value="osStore.volume" @input="(e) => osStore.setVolume(+e.target.value)" />
          <span class="val hud">{{ Math.round(osStore.volume * 100) }}%</span>
        </div>
        <div class="row">
          <label class="label" for="mute">Mute</label>
          <input id="mute" type="checkbox" class="toggle" :checked="osStore.muted" @change="(e) => osStore.setMuted(e.target.checked)" />
        </div>
      </section>

      <section v-else-if="active === 'about'">
        <p class="hud kicker">// about</p>
        <h2>About</h2>
        <div class="about panel">
          <img :src="avatar" class="avatar" alt="" />
          <h3>{{ name }}</h3>
          <p class="headline">{{ headline }}</p>
          <p class="about-handles">
            <a v-for="l in links" :key="l.url" class="hud" :href="l.url" target="_blank" rel="noopener">{{ l.label }}</a>
            <a class="hud" :href="`mailto:${email}`">Email</a>
          </p>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { DEFAULT_ACCENT, useOsStore } from '@/stores/os';
import { wallpapers } from '@/components/os/wallpapers';
import { name, headline, links, email } from '@/knowledge';
import UiIcon from '@/components/os/UiIcon.vue';
import avatar from '@/assets/AvishakeAdhikaryDP.webp';

const props = defineProps({
  initialTab: { type: String, default: 'system' },
});

const osStore = useOsStore();
const active = ref(props.initialTab);

const tabs = [
  { id: 'system', label: 'System', icon: 'cpu' },
  { id: 'personalization', label: 'Personalization', icon: 'palette' },
  { id: 'sound', label: 'Sound', icon: 'volume-high' },
  { id: 'about', label: 'About', icon: 'info' },
];

const motions = [
  { id: 'full', label: 'Full' },
  { id: 'system', label: 'System' },
  { id: 'reduced', label: 'Reduced' },
];

const accentColors = [
  DEFAULT_ACCENT,
  '#6c8cff',
  '#9d5dff',
  '#ff6b9d',
  '#3ad29f',
  '#f6c453',
  '#37c8e2',
];

const startTime = Date.now();
const uptime = computed(() => {
  const ms = osStore.now - startTime;
  const m = Math.max(0, Math.floor(ms / 60000));
  const s = Math.max(0, Math.floor((ms % 60000) / 1000));
  return `${m}m ${s}s`;
});

function previewStyle(wp) {
  if (wp.kind === 'animated') return wp.style;
  if (wp.kind === 'image') return { backgroundImage: `url(${wp.src})`, backgroundSize: 'cover', backgroundPosition: 'center' };
  return { background: 'linear-gradient(135deg, #112, #225)' };
}
</script>

<style scoped>
.settings {
  display: flex;
  height: 100%;
  background: var(--bg-2);
  color: var(--text);
}
.side {
  width: 220px;
  border-right: 1px solid var(--glass-border);
  padding: 16px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tab {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: var(--radius-control);
  color: var(--text-dim);
  text-align: left;
  font-size: 13px;
  transition: background var(--dur-fast) ease, color var(--dur-fast) ease;
}
.tab:hover { background: var(--accent-faint); color: var(--text); }
.tab.on { background: var(--accent-soft); color: var(--text); --icon-accent: var(--accent); }
.tab.on::before {
  content: '';
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 2px;
  border-radius: 2px;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent-glow);
}

.content {
  flex: 1;
  padding: 22px 30px;
  overflow: auto;
}
.kicker { color: var(--accent); margin: 0 0 4px; }
section h2 {
  margin: 0 0 18px;
  font-weight: 600;
  font-size: 22px;
  letter-spacing: -0.035em;
}
section h3 { margin: 4px 0; font-family: var(--font-display); letter-spacing: -0.03em; }

.row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid var(--glass-border);
}
.row.column { flex-direction: column; align-items: stretch; }
.label {
  width: 170px;
  flex-shrink: 0;
  font-size: 13px;
  color: var(--text-dim);
}
.hint { margin: 6px 0 0; font-size: 12px; color: var(--text-faint); }
.val { min-width: 3.5em; text-align: right; font-variant-numeric: tabular-nums; }
.seg {
  display: flex;
  border: 1px solid var(--glass-border);
  border-radius: 999px;
  padding: 2px;
}
.seg button {
  padding: 5px 14px;
  font-size: 12px;
  border-radius: 999px;
  color: var(--text-dim);
  transition: background var(--dur-fast) ease, color var(--dur-fast) ease;
}
.seg button:hover { color: var(--text); }
.seg button.on { background: var(--accent); color: var(--on-signal, #fff); box-shadow: 0 0 12px var(--accent-glow); }

.toggle {
  appearance: none;
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid var(--glass-border-strong);
  background: rgba(255, 255, 255, 0.04);
  transition: background var(--dur-fast) ease, border-color var(--dur-fast) ease;
}
.toggle::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--text-dim);
  transition: transform var(--dur-base) var(--ease-signal), background var(--dur-fast) ease;
}
.toggle:checked { background: var(--accent-soft); border-color: var(--accent); }
.toggle:checked::after { transform: translateX(16px); background: var(--accent); box-shadow: 0 0 8px var(--accent-glow); }

.accent-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.swatch {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.1);
  transition: transform var(--dur-fast) ease;
}
.swatch.on {
  border-color: var(--text);
  transform: scale(1.1);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.wp-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 10px;
}
.wp {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px;
  border-radius: var(--radius-control);
  border: 1px solid var(--glass-border);
  background: rgba(255, 255, 255, 0.02);
  color: var(--text-dim);
  text-align: center;
  transition: border-color var(--dur-fast) ease;
}
.wp:hover { border-color: var(--glass-border-strong); }
.wp.on { border-color: var(--accent); color: var(--text); box-shadow: 0 0 0 1px var(--accent-glow); }
.wp-preview {
  width: 100%;
  height: 70px;
  border-radius: 6px;
  overflow: hidden;
}

.card-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 10px;
}
.stat { padding: 14px; }
.stat .hud { margin-bottom: 6px; }
.stat-value { font-family: var(--font-display); font-weight: 600; letter-spacing: -0.02em; }

.about {
  text-align: center;
  padding: 24px;
}
.avatar {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--glass-border-strong);
  box-shadow: 0 0 0 4px var(--accent-faint), 0 6px 22px rgba(0, 0, 0, 0.4);
  margin-bottom: 10px;
}
.headline { color: var(--text-dim); margin: 4px 0 14px; }
.about-handles { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; margin: 0; }
.about-handles a { color: var(--accent); text-decoration: none; }
.about-handles a:hover { text-decoration: underline; text-underline-offset: 3px; }

input[type='range'] {
  flex: 1;
  accent-color: var(--accent);
}

@media (max-width: 720px) {
  .side { width: 56px; padding: 8px 4px; }
  .tab { justify-content: center; padding: 10px 0; }
  .tab-label { display: none; }
  .label { width: 100px; }
  .content { padding: 18px; }
}
</style>
