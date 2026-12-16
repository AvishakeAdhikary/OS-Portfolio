// loader.js: loading screens that measure real work. Every percent is something that happened:
// bytes received (streamed), a font loaded, an image decoded, a code chunk evaluated.
// No timers, no scripted stages, no "fake 90 %". Dependency-free; copy into a site.
//
//   const { failures } = await runTasks(
//     [
//       font("JetBrains Mono Variable", { weight: "400 800" }),
//       ...urls.map((u) => image(u)),
//       ...chunks.map((load, i) => module(load, { label: `app ${i}` })),
//     ],
//     { onProgress: ({ ratio, label }) => paint(ratio, label), signal },
//   );
//
// - Progress is the weighted mean of each task's own fraction; fractions only ever grow, so
//   the bar is monotonic. Paint it through the shared ticker if you want easing.
// - Bytes: the expected size comes from `size` (a build manifest, exact) or Content-Length.
//   A compressed response's Content-Length is the wire size, smaller than what the stream
//   yields, so without `size` an encoded response stops at 99 % until it really ends.
// - A failed optional task is reported in `failures` and the screen moves on honestly (the
//   asset loads again when used); a failed `required` task rejects with an AggregateError so
//   the screen can show the error and a retry. Network tasks retry with backoff first.
// - Pass an AbortSignal (e.g. from scope.js) and everything in flight stops.

/** @typedef {{ ratio: number, done: number, total: number, label: string }} Progress */
/**
 * @typedef {object} Task
 * @property {string} label
 * @property {number} weight
 * @property {boolean} required
 * @property {(report: (fraction: number) => void, signal: AbortSignal) => Promise<unknown>} run
 */

const clamp01 = (n) => (n > 1 ? 1 : n > 0 ? n : 0);
const abortError = (signal) => signal.reason ?? new DOMException("Aborted", "AbortError");

/** Sleep that an abort cuts short (used only between retries of real requests). */
function backoff(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(abortError(signal));
    const id = setTimeout(done, ms);
    function done() {
      signal.removeEventListener("abort", stop);
      resolve(undefined);
    }
    function stop() {
      clearTimeout(id);
      reject(abortError(signal));
    }
    signal.addEventListener("abort", stop, { once: true });
  });
}

/**
 * Run tasks with a concurrency limit and report real progress.
 * @param {Task[]} tasks
 * @param {{ onProgress?: (p: Progress) => void, signal?: AbortSignal, concurrency?: number }} [opts]
 * @returns {Promise<{ results: unknown[], failures: { label: string, error: unknown }[] }>}
 */
export async function runTasks(tasks, { onProgress, signal, concurrency = 6 } = {}) {
  const ctl = new AbortController();
  const onAbort = () => ctl.abort(abortError(/** @type {AbortSignal} */ (signal)));
  if (signal?.aborted) throw abortError(signal);
  signal?.addEventListener("abort", onAbort, { once: true });

  const weights = tasks.map((t) => (t.weight > 0 ? t.weight : 0));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const frac = tasks.map(() => 0);
  /** @type {unknown[]} */
  const results = tasks.map(() => undefined);
  /** @type {{ label: string, error: unknown }[]} */
  const failures = [];
  /** @type {unknown[]} */
  const fatal = [];
  let done = 0;
  let label = tasks[0]?.label ?? "";

  const emit = () => {
    let r = 0;
    for (let i = 0; i < tasks.length; i++) r += weights[i] * frac[i];
    onProgress?.({ ratio: tasks.length ? clamp01(r / sum) : 1, done, total: tasks.length, label });
  };
  emit();

  let next = 0;
  async function worker() {
    while (next < tasks.length && !ctl.signal.aborted && !fatal.length) {
      const i = next++;
      const t = tasks[i];
      label = t.label;
      try {
        results[i] = await t.run((f) => {
          const v = clamp01(f);
          if (v > frac[i]) {
            frac[i] = v;
            emit();
          }
        }, ctl.signal);
      } catch (error) {
        if (ctl.signal.aborted) break;
        if (t.required) {
          fatal.push(error);
          ctl.abort(error);
        } else failures.push({ label: t.label, error });
      }
      frac[i] = 1; // finished (or honestly given up on): this slice of the work is over
      done++;
      emit();
    }
  }

  try {
    await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, tasks.length)) }, worker));
  } finally {
    signal?.removeEventListener("abort", onAbort);
  }
  if (signal?.aborted) throw abortError(signal);
  if (fatal.length) throw new AggregateError(fatal, `Loading failed: ${fatal.length} required task(s)`);
  return { results, failures };
}

/**
 * Stream a URL and report bytes as they arrive.
 * @param {string} url
 * @param {{ label?: string, weight?: number, required?: boolean, size?: number,
 *   as?: "arrayBuffer" | "blob" | "text" | "json" | "none", retries?: number,
 *   fetchImpl?: typeof fetch, init?: RequestInit }} [o]
 * @returns {Task}
 */
export function bytes(url, o = {}) {
  const { as = "arrayBuffer", retries = 2, fetchImpl = globalThis.fetch?.bind(globalThis) } = o;
  return {
    label: o.label ?? url.split("/").pop() ?? url,
    weight: o.weight ?? (o.size && o.size > 0 ? o.size : 1),
    required: o.required ?? false,
    async run(report, signal) {
      for (let attempt = 0; ; attempt++) {
        try {
          return await fetchOnce(url, o, as, fetchImpl, report, signal);
        } catch (e) {
          if (signal.aborted || attempt >= retries || (e instanceof HttpError && e.status < 500 && e.status !== 408 && e.status !== 429)) throw e;
          await backoff(300 * 2 ** attempt, signal);
        }
      }
    },
  };
}

export class HttpError extends Error {
  /** @param {string} url @param {number} status */
  constructor(url, status) {
    super(`HTTP ${status} for ${url}`);
    this.status = status;
  }
}

/** @param {(f: number) => void} report @param {AbortSignal} signal */
async function fetchOnce(url, o, as, fetchImpl, report, signal) {
  const res = await fetchImpl(url, { ...o.init, signal });
  if (!res.ok) throw new HttpError(url, res.status);
  const header = Number(res.headers.get("content-length"));
  const encoded = !!res.headers.get("content-encoding");
  const expected = o.size && o.size > 0 ? o.size : header > 0 ? header : 0;
  // Without a manifest size, a compressed body outgrows its Content-Length: hold at 99 %.
  const cap = (o.size && o.size > 0) || !encoded ? 1 : 0.99;
  /** @type {Uint8Array[]} */
  const chunks = [];
  let received = 0;
  if (res.body) {
    const reader = res.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (as !== "none") chunks.push(value);
        if (expected) report(Math.min(received / expected, cap));
      }
    } finally {
      reader.releaseLock();
    }
  }
  report(1);
  if (as === "none") return received;
  const buf = new Uint8Array(received);
  let at = 0;
  for (const c of chunks) {
    buf.set(c, at);
    at += c.byteLength;
  }
  if (as === "arrayBuffer") return buf.buffer;
  if (as === "blob") return new Blob([buf], { type: res.headers.get("content-type") ?? "" });
  const text = new TextDecoder().decode(buf);
  return as === "json" ? JSON.parse(text) : text;
}

/**
 * Download an image with byte progress, then decode it so the first paint that uses it does
 * not stall. The browser's HTTP cache serves the later <img>. 90 % bytes, 10 % decode.
 * @param {string} url
 * @param {{ label?: string, weight?: number, required?: boolean, size?: number, retries?: number,
 *   fetchImpl?: typeof fetch, makeImage?: () => { src: string, decode(): Promise<void> } }} [o]
 * @returns {Task}
 */
export function image(url, o = {}) {
  const get = bytes(url, { ...o, as: "none" });
  const makeImage = o.makeImage ?? (() => new Image());
  return {
    ...get,
    async run(report, signal) {
      await get.run((f) => report(f * 0.9), signal);
      if (signal.aborted) throw abortError(signal);
      const img = makeImage();
      img.src = url;
      await img.decode();
      report(1);
      return img;
    },
  };
}

/**
 * Load a font face that the page's CSS declares (@font-face / fontsource). Fails when no face
 * matches, instead of pretending: FontFaceSet.load resolves [] for an unknown family.
 * @param {string} family
 * @param {{ weight?: string, style?: string, label?: string, weightOf?: number, required?: boolean,
 *   fonts?: { load(font: string): Promise<unknown[]> } }} [o]
 * @returns {Task}
 */
export function font(family, o = {}) {
  return {
    label: o.label ?? family,
    weight: o.weightOf ?? 1,
    required: o.required ?? false,
    async run(report) {
      const set = o.fonts ?? document.fonts;
      const faces = await set.load(`${o.style ?? "normal"} ${o.weight ?? "400"} 1em "${family}"`);
      if (!faces.length) throw new Error(`No @font-face matches "${family}"`);
      report(1);
      return faces;
    },
  };
}

/**
 * Fetch and evaluate a code chunk (a dynamic import), e.g. an app the desktop opens next.
 * @param {() => Promise<unknown>} load
 * @param {{ label?: string, weight?: number, required?: boolean }} [o]
 * @returns {Task}
 */
export function module(load, o = {}) {
  return {
    label: o.label ?? "module",
    weight: o.weight ?? 1,
    required: o.required ?? false,
    async run(report) {
      const m = await load();
      report(1);
      return m;
    },
  };
}
