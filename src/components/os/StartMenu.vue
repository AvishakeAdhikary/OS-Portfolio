<template>
  <div
    class="start-menu glass"
    @click.stop
    @mousedown.stop
    @contextmenu.stop.prevent="onBgContext"
  >
    <div class="search-box" @contextmenu.stop>
      <span class="prompt" aria-hidden="true"><span class="sig">~/</span>search</span>
      <input
        ref="searchEl"
        v-model="q"
        type="text"
        placeholder="apps and shortcuts…"
        aria-label="Search apps and shortcuts"
        @keydown.enter="openTop"
      />
    </div>

    <div class="section-label hud"><span class="sig">//</span> pinned</div>
    <div class="grid">
      <button
        v-for="app in filteredApps"
        :key="app.id"
        type="button"
        class="tile"
        @click="open(app.id)"
        @contextmenu.stop.prevent="onTileContext($event, app)"
      >
        <img :src="app.icon" alt="" />
        <span>{{ app.name }}</span>
      </button>
    </div>

    <div class="section-label hud"><span class="sig">//</span> recommended</div>
    <div class="list">
      <button
        v-for="item in recommended"
        :key="item.title"
        type="button"
        class="list-item"
        @click="item.onClick"
      >
        <img :src="item.icon" alt="" />
        <div class="info">
          <div class="t">{{ item.title }}</div>
          <div class="d">{{ item.detail }}</div>
        </div>
      </button>
    </div>

    <div class="user-row">
      <button class="user" type="button" @click="openAbout" :title="osStore.isGuest ? 'Signed in as Guest' : 'Account'">
        <img :src="avatar" alt="" />
        <span>{{ osStore.username }}<small v-if="osStore.isGuest"> · Guest</small></span>
      </button>
      <div class="user-actions">
        <button class="action" type="button" @click="signOut" title="Sign out (lock)" aria-label="Sign out">
          <UiIcon name="lock" :size="17" />
        </button>
        <button v-if="powerUrl" class="action danger" type="button" @click="powerOff" title="Shut down (opens LinkedIn)" aria-label="Shut down and open LinkedIn">
          <UiIcon name="power" :size="17" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import { useOsStore } from '@/stores/os';
import { useWindowsStore } from '@/stores/windows';
import { appRegistry } from '@/apps/registry';
import { links } from '@/knowledge';
import avatar from '@/assets/AvishakeAdhikaryDP.webp';
import UiIcon from './UiIcon.vue';

// Shutting down ends the session and opens the owner's LinkedIn (from the knowledge base).
const powerUrl = links.find((l) => l.label === 'LinkedIn')?.url;

const osStore = useOsStore();
const windowsStore = useWindowsStore();
const q = ref('');
const searchEl = ref(null);

const apps = computed(() => Object.values(appRegistry));
const filteredApps = computed(() => {
  const needle = q.value.trim().toLowerCase();
  if (!needle) return apps.value.filter((a) => a.pinToDesktop || a.pinToTaskbar);
  return apps.value.filter((a) => a.name.toLowerCase().includes(needle));
});

const recommended = computed(() => [
  {
    title: 'Resume.pdf',
    detail: 'View my resume',
    icon: appRegistry.resume.icon,
    onClick: () => open('resume'),
  },
  {
    title: 'Terminal',
    detail: 'Try “help” or “neofetch”',
    icon: appRegistry.terminal.icon,
    onClick: () => open('terminal'),
  },
  {
    title: 'Timeline',
    detail: 'Browse my journey',
    icon: appRegistry.timeline.icon,
    onClick: () => open('timeline'),
  },
  {
    title: 'Settings — Personalization',
    detail: 'Theme, accent, wallpaper',
    icon: appRegistry.settings.icon,
    onClick: () => {
      windowsStore.open('settings', { props: { initialTab: 'personalization' } });
      osStore.toggleStartMenu(false);
    },
  },
]);

function open(appId) {
  windowsStore.open(appId);
  osStore.toggleStartMenu(false);
}

function openTop() {
  const top = filteredApps.value[0];
  if (top) open(top.id);
}

function openAbout() {
  windowsStore.open('about');
  osStore.toggleStartMenu(false);
}

function signOut() {
  osStore.signOut();
}

function powerOff() {
  osStore.toggleStartMenu(false);
  osStore.shutdown(powerUrl);
}

function onTileContext(e, app) {
  osStore.showContextMenu({
    x: e.clientX,
    y: e.clientY,
    items: [
      { label: 'Open', icon: app.icon, onClick: () => open(app.id) },
      { label: 'Open file location', icon: appRegistry.fileExplorer.icon, onClick: () => {
          windowsStore.open('fileExplorer', { props: { initialPath: ['Local Disk (C:)', 'Program Files'] } });
          osStore.toggleStartMenu(false);
        } },
      { divider: true },
      { label: 'Properties', icon: app.icon, onClick: () => {
          osStore.notify({ title: app.name, message: `App ID: ${app.id}`, icon: app.icon });
        } },
    ],
  });
}

function onBgContext(e) {
  osStore.showContextMenu({
    x: e.clientX,
    y: e.clientY,
    items: [
      { label: 'Refresh start menu', icon: appRegistry.settings.icon, onClick: () => {
          q.value = '';
          nextTick(() => searchEl.value?.focus());
        } },
      { label: 'Customize…', icon: appRegistry.settings.icon, onClick: () => {
          windowsStore.open('settings');
          osStore.toggleStartMenu(false);
        } },
    ],
  });
}

onMounted(() => {
  nextTick(() => searchEl.value?.focus());
});
</script>

<style scoped>
.start-menu {
  position: absolute;
  bottom: calc(var(--taskbar-height) + 8px);
  left: 50%;
  transform: translateX(-50%);
  width: min(640px, 92vw);
  max-height: calc(100vh - var(--taskbar-height) - 24px);
  border-radius: 14px;
  border-color: var(--glass-border-strong);
  padding: 20px 20px 0;
  display: flex;
  flex-direction: column;
  z-index: 30000;
  animation: os-scale-in 200ms var(--ease-signal);
  transform-origin: bottom center;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), 0 0 0 1px var(--accent-faint);
}
.start-menu::before {
  content: '';
  position: absolute;
  top: -1px;
  left: 14%;
  right: 14%;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--accent), transparent);
  opacity: 0.7;
  pointer-events: none;
}
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: var(--radius-control);
  padding: 9px 14px;
  color: var(--text-dim);
  border: 1px solid var(--glass-border);
  transition: border-color var(--dur-fast) ease, box-shadow var(--dur-fast) ease;
}
.search-box:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-faint); }
.prompt { font-family: var(--font-display); font-size: 13px; color: var(--text-faint); white-space: nowrap; }
.prompt .sig { font-weight: 600; }
.search-box input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: var(--text);
  font-family: var(--font-display);
  font-size: 13px;
}

.section-label { margin: 18px 4px 8px; }

.grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;
}
.tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 6px;
  border-radius: 10px;
  transition: background 0.15s ease, transform 0.1s ease;
  color: var(--text);
  cursor: pointer;
  position: relative;
  z-index: 1;
}
.tile img {
  width: 34px;
  height: 34px;
  pointer-events: none;
}
.tile span {
  font-size: 11px;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100%;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  pointer-events: none;
}
.tile:hover, .tile:focus-visible { background: var(--accent-faint); box-shadow: inset 0 0 0 1px var(--accent-glow); }
.tile:active { transform: scale(0.96); }

.list {
  display: flex;
  flex-direction: column;
  margin: 4px 0;
  max-height: 200px;
  overflow: auto;
}
.list-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  transition: background 0.15s ease;
  text-align: left;
  color: var(--text);
  cursor: pointer;
}
.list-item img { width: 28px; height: 28px; pointer-events: none; }
.list-item .info { flex: 1; pointer-events: none; }
.list-item .t { font-size: 13px; }
.list-item .d { font-size: 11px; color: var(--text-dim); }
.list-item:hover, .list-item:focus-visible { background: var(--accent-faint); }

.user-row {
  margin-top: 14px;
  border-top: 1px solid var(--glass-border);
  padding: 12px 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.user {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  padding: 6px 8px;
  border-radius: 6px;
  color: var(--text);
}
.user:hover { background: var(--accent-faint); }
.user img {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: 0 0 0 2px var(--accent-faint);
}
.user small {
  color: var(--text-dim);
  margin-left: 4px;
}
.user-actions { display: flex; gap: 6px; }
.action {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-control);
  transition: background var(--dur-fast) ease, color var(--dur-fast) ease;
  color: var(--text-dim);
}
.action:hover { background: var(--accent-faint); color: var(--text); }
.action.danger:hover { background: var(--accent-soft); color: var(--accent); box-shadow: 0 0 12px var(--accent-glow); }

@media (max-width: 720px) {
  .grid { grid-template-columns: repeat(4, 1fr); }
}
</style>
