import pcIcon from '@/assets/icons/pc.svg';
import musicIcon from '@/assets/icons/music.svg';
import picturesIcon from '@/assets/icons/pictures 2.svg';
import internetIcon from '@/assets/icons/internet.svg';
import githubIcon from '@/assets/icons/github.svg';
import emailIcon from '@/assets/icons/email.svg';
import controlPanelIcon from '@/assets/icons/control panel.svg';
import userIcon from '@/assets/icons/account.svg';
import favouriteIcon from '@/assets/icons/favorites.svg';
import timelineIcon from '@/assets/icons/archive 2.svg';
import notesIcon from '@/assets/icons/notes.svg';
import scriptIcon from '@/assets/icons/script.svg';

export const appRegistry = {
  fileExplorer: {
    id: 'fileExplorer',
    name: 'File Explorer',
    icon: pcIcon,
    component: () => import('@/components/apps/FileExplorer.vue'),
    defaultSize: { w: 980, h: 620 },
    pinToDesktop: true,
    pinToTaskbar: true,
    bootMessage: 'Mounting drives…',
  },
  musicPlayer: {
    id: 'musicPlayer',
    name: 'Music Player',
    icon: musicIcon,
    component: () => import('@/components/apps/MusicPlayer.vue'),
    defaultSize: { w: 900, h: 620 },
    pinToDesktop: true,
    pinToTaskbar: true,
    bootMessage: 'Loading audio engine…',
  },
  photos: {
    id: 'photos',
    name: 'Photos',
    icon: picturesIcon,
    component: () => import('@/components/apps/Photos.vue'),
    defaultSize: { w: 1000, h: 680 },
    pinToDesktop: true,
    bootMessage: 'Indexing photo library…',
  },
  browser: {
    id: 'browser',
    name: 'Browser',
    icon: internetIcon,
    component: () => import('@/components/apps/Browser.vue'),
    defaultSize: { w: 1080, h: 720 },
    pinToDesktop: true,
    pinToTaskbar: true,
    bootMessage: 'Initializing renderer…',
  },
  resume: {
    id: 'resume',
    name: 'Resume',
    icon: userIcon,
    component: () => import('@/components/apps/ResumeViewer.vue'),
    defaultSize: { w: 900, h: 720 },
    pinToDesktop: true,
    bootMessage: 'Loading document…',
  },
  github: {
    id: 'github',
    name: 'Github Profile',
    icon: githubIcon,
    component: () => import('@/components/apps/Github.vue'),
    defaultSize: { w: 920, h: 680 },
    pinToDesktop: true,
    bootMessage: 'Connecting to github.com…',
  },
  certificates: {
    id: 'certificates',
    name: 'Certificates',
    icon: favouriteIcon,
    component: () => import('@/components/apps/Certificates.vue'),
    defaultSize: { w: 980, h: 660 },
    pinToDesktop: true,
    bootMessage: 'Reading credentials…',
  },
  timeline: {
    id: 'timeline',
    name: 'Timeline',
    icon: timelineIcon,
    component: () => import('@/components/apps/Timeline.vue'),
    defaultSize: { w: 1000, h: 660 },
    pinToDesktop: true,
    bootMessage: 'Loading history…',
  },
  email: {
    id: 'email',
    name: 'Email',
    icon: emailIcon,
    component: () => import('@/components/apps/Email.vue'),
    defaultSize: { w: 800, h: 600 },
    pinToDesktop: true,
    bootMessage: 'Loading composer…',
  },
  settings: {
    id: 'settings',
    name: 'Settings',
    icon: controlPanelIcon,
    component: () => import('@/components/apps/Settings.vue'),
    defaultSize: { w: 980, h: 640 },
    pinToDesktop: true,
    bootMessage: 'Loading preferences…',
  },
  terminal: {
    id: 'terminal',
    name: 'Terminal',
    icon: scriptIcon,
    component: () => import('@/components/apps/Terminal.vue'),
    defaultSize: { w: 760, h: 480 },
    pinToTaskbar: true,
    bootMessage: 'Initializing shell…',
  },
  about: {
    id: 'about',
    name: 'About this PC',
    icon: notesIcon,
    component: () => import('@/components/apps/About.vue'),
    defaultSize: { w: 720, h: 520 },
    bootMessage: 'Reading system info…',
  },
};

export const desktopApps = Object.values(appRegistry).filter((a) => a.pinToDesktop);
// Apps whose code chunk has been fetched and evaluated (boot preloads the pinned ones).
export const loadedApps = new Set();

/** Fetch and evaluate an app's code once; later opens skip the window's loading screen. */
export async function loadApp(app) {
  const mod = await app.component();
  loadedApps.add(app.id);
  return mod;
}

export const taskbarPinned = Object.values(appRegistry).filter((a) => a.pinToTaskbar);
