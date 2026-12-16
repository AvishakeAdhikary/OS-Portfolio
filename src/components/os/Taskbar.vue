<template>
  <div
    class="taskbar"
    role="toolbar"
    aria-label="Taskbar"
    @click.stop
    @mousedown.stop
    @contextmenu.self.stop.prevent="onBgContext"
  >
    <div class="left">
      <button
        type="button"
        class="tb-btn start"
        :class="{ active: osStore.startMenuOpen }"
        :aria-expanded="osStore.startMenuOpen"
        @click="onStartClick"
        aria-label="Start"
      >
        <span class="logo" aria-hidden="true"><span class="sig">~/</span><span class="who">{{ handle }}</span><span class="caret">_</span></span>
      </button>
      <button type="button" class="tb-btn search" @click="onSearchClick" aria-label="Search (Ctrl+K)">
        <UiIcon name="search" :size="16" />
        <span class="search-text">Search</span>
        <kbd class="hud">Ctrl K</kbd>
      </button>
    </div>

    <div class="center">
      <button
        v-for="item in taskbarItems"
        :key="item.appId + (item.windowId || '')"
        type="button"
        class="tb-app"
        :class="{
          active: item.windowId === windowsStore.focusedId,
          running: !!item.windowId,
        }"
        :aria-label="item.name"
        @click="onTaskbarClick(item)"
        @contextmenu.stop.prevent="onAppContext($event, item)"
      >
        <img :src="item.icon" alt="" />
        <span class="tip hud" aria-hidden="true">{{ item.name }}</span>
        <span class="indicator" v-if="item.windowId"></span>
      </button>
    </div>

    <div class="right">
      <button
        type="button"
        class="tray"
        aria-label="Quick settings"
        @click="osStore.toggleQuickPanel()"
        @contextmenu.stop.prevent="onTrayContext"
        :aria-pressed="osStore.quickPanelOpen"
      >
        <UiIcon name="wifi" :size="16" />
        <UiIcon :name="volumeIcon" :size="16" />
        <UiIcon :name="osStore.notifications.length ? 'bell-dot' : 'bell'" :size="16" />
      </button>
      <button
        type="button"
        class="clock"
        :aria-label="`${time}, ${longDate}`"
        @click="onClockClick"
        @contextmenu.stop.prevent="onClockContext"
      >
        <span class="time">{{ time }}</span>
        <span class="date hud">{{ date }}</span>
      </button>
      <button type="button" class="show-desktop" aria-label="Show desktop" title="Show desktop" @click="minimizeAll"></button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useOsStore } from '@/stores/os';
import { useWindowsStore } from '@/stores/windows';
import { taskbarPinned, appRegistry } from '@/apps/registry';
import { name } from '@/knowledge';
import UiIcon from './UiIcon.vue';

const osStore = useOsStore();
const windowsStore = useWindowsStore();

// The design language's caret logo, "~/" + the owner's first name (from the knowledge base).
const handle = name.split(/\s+/)[0].toLowerCase();

const taskbarItems = computed(() => {
  const pinnedMap = new Map(
    taskbarPinned.map((a) => [a.id, { appId: a.id, name: a.name, icon: a.icon, windowId: null }]),
  );
  for (const w of windowsStore.openWindows) {
    const app = appRegistry[w.appId];
    pinnedMap.set(w.appId, {
      appId: w.appId,
      name: app?.name ?? w.title,
      icon: app?.icon ?? w.icon,
      windowId: w.id,
    });
  }
  return Array.from(pinnedMap.values());
});

function onStartClick() {
  osStore.toggleStartMenu();
}

function onSearchClick() {
  osStore.toggleSpotlight(true);
}

function onTaskbarClick(item) {
  if (item.windowId) {
    windowsStore.toggleMinimize(item.windowId);
  } else {
    windowsStore.open(item.appId);
  }
}

function onAppContext(e, item) {
  const app = appRegistry[item.appId];
  const items = [
    { label: item.windowId ? 'Bring to front' : 'Open', icon: app?.icon, onClick: () => onTaskbarClick(item) },
    item.windowId && {
      label: 'Minimize',
      onClick: () => windowsStore.minimize(item.windowId),
    },
    item.windowId && {
      label: 'Maximize / Restore',
      onClick: () => windowsStore.maximize(item.windowId),
    },
    { divider: true },
    item.windowId && {
      label: 'Close window',
      icon: appRegistry.fileExplorer.icon,
      onClick: () => windowsStore.close(item.windowId),
    },
    !item.windowId && {
      label: 'Open new window',
      onClick: () => windowsStore.open(item.appId),
    },
  ].filter(Boolean);
  osStore.showContextMenu({ x: e.clientX, y: e.clientY - 8, items });
}

function onBgContext(e) {
  osStore.showContextMenu({
    x: e.clientX,
    y: e.clientY - 8,
    items: [
      {
        label: 'Search…',
        shortcut: 'Ctrl+K',
        icon: appRegistry.browser.icon,
        onClick: () => osStore.toggleSpotlight(true),
      },
      {
        label: 'Show desktop',
        onClick: minimizeAll,
      },
      { divider: true },
      {
        label: 'Task Manager',
        onClick: () => {
          const list = windowsStore.openWindows
            .map((w) => `${appRegistry[w.appId]?.name ?? w.title} · z=${w.z}`)
            .join('\n');
          osStore.notify({
            title: `Open windows · ${windowsStore.openWindows.length}`,
            message: list || 'No windows open.',
            timeout: 5000,
          });
        },
      },
      {
        label: 'Taskbar settings',
        icon: appRegistry.settings.icon,
        onClick: () => windowsStore.open('settings', { props: { initialTab: 'personalization' } }),
      },
    ],
  });
}

function onClockClick() {
  osStore.toggleQuickPanel();
}

function onClockContext(e) {
  osStore.showContextMenu({
    x: e.clientX,
    y: e.clientY - 8,
    items: [
      {
        label: 'Show calendar',
        onClick: () =>
          osStore.notify({
            title: osStore.now.toLocaleDateString([], {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            }),
            message: osStore.now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          }),
      },
      {
        label: 'Adjust date & time',
        icon: appRegistry.settings.icon,
        onClick: () => windowsStore.open('settings', { props: { initialTab: 'system' } }),
      },
      { divider: true },
      {
        label: 'Notifications',
        onClick: () => osStore.toggleQuickPanel(true),
      },
    ],
  });
}

function onTrayContext(e) {
  osStore.showContextMenu({
    x: e.clientX,
    y: e.clientY - 8,
    items: [
      {
        label: osStore.muted ? 'Unmute' : 'Mute',
        onClick: () => osStore.setMuted(!osStore.muted),
      },
      {
        label: 'Sound settings',
        icon: appRegistry.settings.icon,
        onClick: () => windowsStore.open('settings', { props: { initialTab: 'sound' } }),
      },
      { divider: true },
      {
        label: 'Open quick panel',
        onClick: () => osStore.toggleQuickPanel(true),
      },
    ],
  });
}

function minimizeAll() {
  windowsStore.openWindows.forEach((w) => windowsStore.minimize(w.id));
}

const time = computed(() => osStore.now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
const date = computed(() => osStore.now.toLocaleDateString([], { month: 'short', day: 'numeric' }));
const longDate = computed(() => osStore.now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }));

const volumeIcon = computed(() => {
  if (osStore.muted || osStore.volume === 0) return 'volume-mute';
  return osStore.volume < 0.5 ? 'volume-low' : 'volume-high';
});
</script>

<style scoped>
/* A floating HUD dock (design language): panel surface, signal hairline, mono type. */
.taskbar {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 8px;
  height: calc(var(--taskbar-height) - 12px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px;
  background: var(--surface);
  backdrop-filter: blur(28px) saturate(160%);
  -webkit-backdrop-filter: blur(28px) saturate(160%);
  border: 1px solid var(--glass-border);
  border-radius: 14px;
  box-shadow: 0 14px 40px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.04);
  z-index: 20000;
}
.taskbar::before {
  content: '';
  position: absolute;
  top: -1px;
  left: 18%;
  right: 18%;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--accent-glow), var(--accent), var(--accent-glow), transparent);
  opacity: 0.7;
  pointer-events: none;
}
.left, .center, .right {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 100%;
}
.center {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
}
.tb-btn {
  height: 36px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border-radius: var(--radius-control);
  color: var(--text);
  transition: background var(--dur-fast) ease, color var(--dur-fast) ease, box-shadow var(--dur-fast) ease;
}
.tb-btn:hover { background: var(--accent-faint); }
.tb-btn.active { background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent-glow); }
.logo {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 14px;
  letter-spacing: -0.02em;
}
.logo .sig, .logo .caret { color: var(--accent); }
.logo .caret { margin-left: 1px; animation: dl-caret 1.06s steps(1) infinite; }
.search {
  min-width: 190px;
  border: 1px solid var(--glass-border);
  background: rgba(255, 255, 255, 0.03);
  color: var(--text-dim);
}
.search:hover { color: var(--text); border-color: var(--glass-border-strong); }
.search-text { flex: 1; text-align: left; font-size: 13px; }
.search kbd {
  font-size: 0.6rem;
  padding: 2px 5px;
  border: 1px solid var(--glass-border-strong);
  border-radius: 4px;
}

.tb-app {
  position: relative;
  width: 44px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-control);
  transition: background var(--dur-fast) ease;
}
.tb-app img {
  width: 26px;
  height: 26px;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.35));
  transition: transform var(--dur-base) var(--ease-signal);
  pointer-events: none;
}
.tb-app:hover img, .tb-app:focus-visible img { transform: translateY(-3px) scale(1.08); }
.tb-app:hover { background: var(--accent-faint); }
.tb-app.active { background: var(--accent-soft); }
.tb-app .indicator {
  position: absolute;
  bottom: 2px;
  left: 50%;
  width: 18px;
  height: 2px;
  margin-left: -9px;
  border-radius: 2px;
  background: var(--text-faint);
  transform: scaleX(0.34);
  transition: transform var(--dur-base) var(--ease-signal), background var(--dur-fast), box-shadow var(--dur-fast);
}
.tb-app.active .indicator {
  transform: none;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent-glow);
}
.tip {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  translate: -50% 4px;
  padding: 4px 8px;
  white-space: nowrap;
  color: var(--text);
  background: var(--surface-strong);
  border: 1px solid var(--glass-border-strong);
  border-radius: 6px;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--dur-fast) ease, translate var(--dur-fast) var(--ease-signal);
}
.tb-app:hover .tip, .tb-app:focus-visible .tip { opacity: 1; translate: -50% 0; }

.tray {
  display: flex;
  gap: 8px;
  align-items: center;
  height: 36px;
  padding: 0 10px;
  border-radius: var(--radius-control);
  color: var(--text-dim);
  --icon-accent: var(--accent);
  transition: background var(--dur-fast) ease, color var(--dur-fast) ease;
}
.tray:hover, .tray[aria-pressed='true'] { background: var(--accent-faint); color: var(--text); }

.clock {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  height: 36px;
  padding: 0 10px;
  border-radius: var(--radius-control);
  font-variant-numeric: tabular-nums;
  color: var(--text);
  transition: background var(--dur-fast) ease;
}
.clock:hover { background: var(--accent-faint); }
.clock .time { font-family: var(--font-display); font-size: 13px; font-weight: 600; line-height: 1.2; }
.clock .date { font-size: 0.58rem; line-height: 1.2; }
.show-desktop {
  width: 8px;
  height: 28px;
  margin-left: 2px;
  border-left: 1px solid var(--glass-border-strong);
  border-radius: 0;
  transition: border-color var(--dur-fast);
}
.show-desktop:hover { border-left-color: var(--accent); }

@media (max-width: 900px) {
  .search { min-width: 0; }
  .search-text, .search kbd, .logo .who { display: none; }
}
@media (max-width: 720px) {
  .center {
    position: static;
    transform: none;
    overflow-x: auto;
    max-width: 48vw;
  }
  .clock .date, .show-desktop { display: none; }
}
</style>
