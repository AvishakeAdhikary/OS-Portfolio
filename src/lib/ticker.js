// ticker.js: one shared requestAnimationFrame loop for every animated thing on a page.
// Port of the portfolio's src/lib/ticker.ts. Dependency-free; copy into a site (don't import
// across repos).
//
// - Runs at the display's native refresh (60 Hz laptop, 200 Hz desktop): never capped.
//   Callbacks get delta time in seconds, so motion speed is identical at any frame rate.
// - Sleeps when nothing is subscribed or the tab is hidden.
// - Keeps a smoothed frame time for quality tiers and HUDs.

/** @typedef {(dt: number, now: number) => void} Tick */

/** @type {Set<Tick>} */
const subs = new Set();
let raf = 0;
let last = 0;
let avgMs = 16.7;

/** @param {number} now */
function frame(now) {
  const dtMs = last ? Math.min(now - last, 100) : 16.7; // clamp: a tab switch is not a 5 s step
  last = now;
  avgMs += (dtMs - avgMs) * 0.05;
  const dt = dtMs / 1000;
  subs.forEach((fn) => fn(dt, now));
  raf = subs.size && !document.hidden ? requestAnimationFrame(frame) : 0;
  if (!raf) last = 0;
}

function wake() {
  if (!raf && subs.size && typeof document !== "undefined" && !document.hidden) raf = requestAnimationFrame(frame);
}

if (typeof document !== "undefined") document.addEventListener("visibilitychange", wake);

/** Subscribe to every frame; returns the unsubscribe function. @param {Tick} fn */
export function subscribe(fn) {
  subs.add(fn);
  wake();
  return () => {
    subs.delete(fn);
  };
}

/** Smoothed frames per second over roughly the last 20 frames. */
export const fps = () => Math.round(1000 / avgMs);
/** Smoothed frame time in milliseconds. */
export const frameMs = () => avgMs;
