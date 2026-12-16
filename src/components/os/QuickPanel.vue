<template>
  <div class="qp glass" role="dialog" aria-label="Quick settings" @click.stop>
    <p class="hud head"><span class="sig">//</span> quick settings</p>
    <div class="row tiles">
      <button type="button" class="tile" :class="{ on: osStore.theme === 'dark' }" :aria-pressed="osStore.theme === 'dark'" @click="toggleTheme">
        <UiIcon :name="osStore.theme === 'dark' ? 'moon' : 'brightness'" :size="20" />
        <span>{{ osStore.theme === 'dark' ? 'Dark' : 'Light' }}</span>
      </button>
      <button type="button" class="tile" :class="{ on: !osStore.muted }" :aria-pressed="!osStore.muted" @click="osStore.setMuted(!osStore.muted)">
        <UiIcon :name="osStore.muted ? 'volume-mute' : 'volume-high'" :size="20" />
        <span>{{ osStore.muted ? 'Muted' : 'Sound' }}</span>
      </button>
      <button type="button" class="tile" :class="{ on: motionOn }" :aria-pressed="motionOn" @click="toggleMotion">
        <UiIcon name="play" :size="20" />
        <span>Motion {{ motionOn ? 'full' : 'reduced' }}</span>
      </button>
      <button type="button" class="tile" :class="{ on: osStore.crt }" :aria-pressed="osStore.crt" @click="osStore.setCrt(!osStore.crt)">
        <UiIcon name="sliders" :size="20" />
        <span>Scanlines</span>
      </button>
    </div>

    <div class="row sliders">
      <label class="slider">
        <span class="hud">Volume</span>
        <input type="range" min="0" max="1" step="0.01" :value="osStore.volume" @input="(e) => osStore.setVolume(+e.target.value)" />
        <span class="val hud">{{ Math.round(osStore.volume * 100) }}</span>
      </label>
      <label class="slider">
        <span class="hud">Brightness</span>
        <input type="range" min="0.3" max="1" step="0.01" :value="osStore.brightness" @input="(e) => osStore.setBrightness(+e.target.value)" />
        <span class="val hud">{{ Math.round(osStore.brightness * 100) }}</span>
      </label>
    </div>

    <div class="row footer">
      <span class="hud">{{ date }}</span>
      <button type="button" class="settings-btn" aria-label="All settings" title="All settings" @click="openSettings">
        <UiIcon name="settings" :size="16" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useOsStore } from '@/stores/os';
import { useWindowsStore } from '@/stores/windows';
import UiIcon from './UiIcon.vue';

const osStore = useOsStore();
const windowsStore = useWindowsStore();

// The tile is a quick on/off: Full ↔ Reduced. "System" (follow the device) is in Settings.
const motionOn = computed(() => osStore.motion !== 'reduced');

function toggleTheme() {
  osStore.setTheme(osStore.theme === 'dark' ? 'light' : 'dark');
}
function toggleMotion() {
  osStore.setMotion(motionOn.value ? 'reduced' : 'full');
}
function openSettings() {
  windowsStore.open('settings');
  osStore.toggleQuickPanel(false);
}

const date = computed(() =>
  osStore.now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
);
</script>

<style scoped>
.qp {
  position: absolute;
  right: 8px;
  bottom: calc(var(--taskbar-height) + 4px);
  width: 320px;
  max-width: calc(100vw - 16px);
  border-radius: 14px;
  border-color: var(--glass-border-strong);
  padding: 14px 16px 12px;
  z-index: 30000;
  display: flex;
  flex-direction: column;
  gap: 14px;
  animation: os-scale-in 180ms var(--ease-signal);
  transform-origin: bottom right;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), 0 0 0 1px var(--accent-faint);
}
.head { margin: 0; }
.row {
  display: flex;
}
.tiles {
  flex-wrap: wrap;
  gap: 8px;
}
.tile {
  flex: 1 1 calc(50% - 4px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--radius-control);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--glass-border);
  color: var(--text-dim);
  transition: background var(--dur-fast) ease, border-color var(--dur-fast) ease, color var(--dur-fast) ease, box-shadow var(--dur-fast) ease;
}
.tile:hover {
  border-color: var(--glass-border-strong);
  color: var(--text);
}
.tile.on {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--text);
  box-shadow: 0 0 14px -4px var(--accent-glow);
  --icon-accent: var(--accent);
}
.tile.on .ui-icon { color: var(--accent); }
.tile span {
  font-size: 12px;
}

.sliders {
  flex-direction: column;
  gap: 12px;
}
.slider {
  display: grid;
  grid-template-columns: 84px 1fr 30px;
  align-items: center;
  gap: 8px;
}
.slider input[type='range'] {
  width: 100%;
  accent-color: var(--accent);
}
.val {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.footer {
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid var(--glass-border);
  padding-top: 10px;
}
.settings-btn {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-control);
  color: var(--text-dim);
  transition: background var(--dur-fast) ease, color var(--dur-fast) ease;
}
.settings-btn:hover { background: var(--accent-faint); color: var(--text); }
</style>
