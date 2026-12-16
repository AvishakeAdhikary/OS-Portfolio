// motion.js: the runtime half of motion.css. Port of the portfolio's <Effects> island
// (src/components/runtime/effects.tsx) and its stream, draw and route-transition helpers.
// Dependency-free; copy into a site next to settings.js (don't import across repos).
//
//   import { effects, prepareStream, prepareDraw, routeTransition } from "./motion.js";
//   const stop = effects();            // once per page or view; returns a cleanup
//
// Fail-safe by design: markup is fully visible as rendered. Only elements that start below the
// fold are armed ([data-pending] for reveals, [data-armed] for the rest) and played when they
// scroll in. With no JavaScript, an error, or reduced motion, nothing is ever hidden.
import { motionReduced } from "./settings.js";

export const ANIMATED = "[data-reveal],[data-stream],[data-diffuse],[data-drawable]";

/**
 * Arm and play every motion primitive under `root`.
 * @param {ParentNode} [root]
 * @returns {() => void} cleanup
 */
export function effects(root = document) {
  const els = /** @type {HTMLElement[]} */ ([...root.querySelectorAll(ANIMATED)]);
  const start = (/** @type {HTMLElement} */ el) => {
    el.removeAttribute("data-pending");
    el.removeAttribute("data-armed");
    if (!el.hasAttribute("data-reveal")) el.setAttribute("data-play", "");
  };
  // Reduced motion, or an engine without IntersectionObserver: show the final state now.
  if (motionReduced() || typeof IntersectionObserver === "undefined") {
    for (const el of els) start(el);
    return () => {};
  }

  /** @type {Set<HTMLElement>} */
  const waiting = new Set();
  /** @type {Set<ReturnType<typeof setTimeout>>} */
  const timers = new Set();
  const play = (/** @type {HTMLElement} */ el) => {
    waiting.delete(el);
    // A diffusion image denoises its pixels, not an empty box: wait for the image, capped so a
    // slow network never leaves it hidden.
    const img = el.hasAttribute("data-diffuse") ? el.querySelector("img") : null;
    if (img && !img.complete) {
      let done = false;
      const go = () => {
        if (done) return;
        done = true;
        clearTimeout(cap);
        timers.delete(cap);
        start(el);
      };
      const cap = setTimeout(go, 1200);
      timers.add(cap);
      img.addEventListener("load", go, { once: true });
      img.addEventListener("error", go, { once: true });
      return;
    }
    start(el);
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        play(/** @type {HTMLElement} */ (e.target));
        io.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0 },
  );

  // Two frames, so restored scroll positions settle; only elements below the real viewport arm.
  const arm = () => {
    const fold = innerHeight * 0.94;
    for (const el of els) {
      if (el.hasAttribute("data-play")) continue;
      if (el.getBoundingClientRect().top < fold) {
        if (!el.hasAttribute("data-reveal")) play(el);
        continue;
      }
      el.setAttribute(el.hasAttribute("data-reveal") ? "data-pending" : "data-armed", "");
      waiting.add(el);
      io.observe(el);
    }
  };
  // Visibility never waits on frame rate: a slow-painting engine gets the timer instead.
  let armed = false;
  const armOnce = () => {
    if (armed) return;
    armed = true;
    arm();
  };
  let raf = requestAnimationFrame(() => (raf = requestAnimationFrame(armOnce)));
  const armTimer = setTimeout(armOnce, 150);

  // Backstop for IntersectionObserver skipping elements on fast flings (notably WebKit).
  const sweep = () => {
    for (const el of waiting) if (el.getBoundingClientRect().top < innerHeight) play(el);
  };
  addEventListener("scroll", sweep, { passive: true, capture: true });

  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(armTimer);
    for (const t of timers) clearTimeout(t);
    io.disconnect();
    removeEventListener("scroll", sweep, { capture: true });
  };
}

/**
 * Turn an element's text into streamed tokens. Screen readers get the whole sentence once; the
 * animated tokens are aria-hidden.
 * @param {HTMLElement} el
 * @param {{ unit?: "word" | "char", speed?: number, offset?: number }} [opts] speed: ms per token
 */
export function prepareStream(el, { unit = "word", speed = 38, offset = 0 } = {}) {
  const text = el.textContent ?? "";
  const tokens = unit === "char" ? [...text] : (text.match(/\S+\s*/g) ?? [text]);
  el.setAttribute("data-stream", "");
  el.style.setProperty("--tok-speed", `${speed}ms`);
  el.style.setProperty("--tok-offset", `${offset}ms`);
  const sr = document.createElement("span");
  sr.setAttribute("data-sr", "");
  sr.textContent = text;
  const shown = document.createElement("span");
  shown.setAttribute("aria-hidden", "true");
  tokens.forEach((t, i) => {
    const s = document.createElement("span");
    s.className = "tok";
    s.style.setProperty("--t", String(i));
    s.textContent = t;
    shown.append(s);
  });
  el.replaceChildren(sr, shown);
}

/**
 * Make SVG shapes draw themselves: each gets a normalized length (pathLength 1000) so the CSS
 * needs no measurement.
 * @param {ParentNode} root
 * @param {string} [selector]
 * @param {number} [stagger] seconds between shapes
 */
export function prepareDraw(root, selector = "path, line, polyline, circle, rect", stagger = 0.12) {
  root.querySelectorAll(selector).forEach((shape, i) => {
    const s = /** @type {SVGGeometryElement} */ (shape);
    s.setAttribute("pathLength", "1000");
    s.setAttribute("data-drawable", "");
    s.classList.add("draw");
    s.style.setProperty("--len", "1000");
    s.style.setProperty("--draw-delay", `${(i * stagger).toFixed(2)}s`);
  });
}

/**
 * Swap a view with the "denoise" transition (elements opt in with class .vt-route and a
 * view-transition-name). Falls back to a plain update without the API or under reduced motion.
 * @param {() => void | Promise<void>} update
 */
export async function routeTransition(update) {
  const doc = /** @type {Document & { startViewTransition?: (cb: () => void | Promise<void>) => { finished: Promise<void> } }} */ (document);
  if (!doc.startViewTransition || motionReduced()) return void (await update());
  const t = doc.startViewTransition(update);
  // A busy device can make the browser skip the animation; the update itself already ran.
  await t.finished.catch(() => undefined);
}

/**
 * Pause infinite animations under `root` while it is offscreen (.pause-offscreen children).
 * @param {Element} root
 */
export function pauseOffscreen(root) {
  if (typeof IntersectionObserver === "undefined") return () => {};
  const io = new IntersectionObserver(([e]) => {
    if (e?.isIntersecting) root.removeAttribute("data-offscreen");
    else root.setAttribute("data-offscreen", "");
  });
  io.observe(root);
  return () => io.disconnect();
}
