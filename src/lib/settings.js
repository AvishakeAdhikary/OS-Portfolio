// settings.js: visitor preferences that change how a page looks or moves, applied before the
// first paint. Port of the portfolio's settings + settings-script.
//
// Motion is FULL by default (owner decision): pages animate even when the OS asks for reduced
// motion. "system" follows prefers-reduced-motion; "reduced" turns motion off. Every motion gate
// reads motionReduced() in JS and html[data-motion="reduced"] in CSS; never query
// prefers-reduced-motion directly.
//
//   <script>${settingsScript("my-site-settings")}</script>   inline in <head>, before CSS paints
//   import { readSettings, writeSettings, motionReduced } from "./settings.js";

export const DEFAULTS = Object.freeze({
  /** @type {"full" | "system" | "reduced"} */ motion: "full",
  /** @type {"auto" | "low" | "mid" | "high"} */ quality: "auto",
  /** @type {"signal" | "phosphor"} */ theme: "signal",
  crt: true,
  cursor: true,
});

/** @typedef {typeof DEFAULTS} Settings */

let KEY = "site-settings";
/** Name the localStorage key once per site (the inline script must use the same). @param {string} key */
export function useKey(key) {
  KEY = key;
}

/** @returns {Settings} */
export function readSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { ...DEFAULTS, ...(raw && typeof raw === "object" ? raw : {}) };
  } catch {
    return { ...DEFAULTS };
  }
}

/** @param {Partial<Settings>} patch */
export function writeSettings(patch) {
  const next = { ...readSettings(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: the change still applies to this page */
  }
  applyToDocument(next);
  return next;
}

/** @param {Settings} s @param {(q: string) => boolean} [matches] */
export function isReduced(s, matches = (q) => typeof matchMedia === "function" && matchMedia(q).matches) {
  return s.motion === "reduced" || (s.motion === "system" && matches("(prefers-reduced-motion: reduce)"));
}

export const motionReduced = () => isReduced(readSettings());

/** Mirror settings onto <html> data attributes (the CSS reads only these). @param {Settings} s */
export function applyToDocument(s) {
  if (typeof document === "undefined") return;
  const d = document.documentElement;
  d.dataset.motion = isReduced(s) ? "reduced" : "full";
  d.dataset.crt = s.crt ? "on" : "off";
  d.dataset.cursor = s.cursor ? "on" : "off";
  if (s.theme === "phosphor") d.dataset.theme = "phosphor";
  else delete d.dataset.theme;
}

/**
 * The inline <head> script (a string): same logic as applyToDocument, plus html.js when motion
 * is allowed, so "before" animation states apply only when JS will play them.
 * @param {string} key
 */
export function settingsScript(key) {
  return `try{var d=document.documentElement,s={};try{s=JSON.parse(localStorage.getItem(${JSON.stringify(key)})||"{}")}catch(e){}var rm=s.motion==="reduced"||(s.motion==="system"&&matchMedia("(prefers-reduced-motion: reduce)").matches);d.dataset.crt=s.crt===false?"off":"on";d.dataset.cursor=s.cursor===false?"off":"on";d.dataset.motion=rm?"reduced":"full";if(s.theme==="phosphor")d.dataset.theme="phosphor";if(!rm)d.classList.add("js")}catch(e){}`;
}
