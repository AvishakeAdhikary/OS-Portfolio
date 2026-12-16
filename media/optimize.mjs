#!/usr/bin/env node
// Builds the deployed media in src/assets/ from the originals in media/originals/.
//
//   npm --prefix media ci && npm --prefix media run optimize
//
// Originals are never deployed. Icons are not media: the desktop icons (src/assets/icons/*.svg,
// drawn on a 48 grid) and the UI icons (src/assets/icons/ui/*.svg) ship as SVG source.
// Each output keeps its original's folder and name:
//   images (jpg, jpeg, png)  -> .webp, resized to the folder's display width
//   video  (mp4)             -> H.264 mp4, at most 1280x720, no audio track, fast start
//   audio  (mp3)             -> 128 kb/s stereo mp3
// Every image carries IPTC PLUS "DataMining: prohibited" metadata (an advisory: the owner
// does not permit AI/ML training or generation from these images). No copyright is claimed.
// manifest.json records each original's sha256 so reruns only touch what changed; outputs
// whose original was removed are deleted.
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ffmpeg from "ffmpeg-static";
import sharp from "sharp";

const HERE = import.meta.dirname;
const ORIGINALS = path.join(HERE, "originals");
const OUT = path.join(HERE, "..", "src", "assets");
const MANIFEST = path.join(HERE, "manifest.json");
const VERSION = 2; // bump to force a full rebuild when the settings below change

// Longest edge in CSS pixels x2 for sharp displays, per folder (first match wins).
const IMAGE_RULES = [
  { match: /^photos\//, width: 1920, quality: 78 },
  { match: /^timelinephotos\//, width: 1600, quality: 78 },
  { match: /^cetificates\//, width: 1600, quality: 82 },
  { match: /^lockscreen\./, width: 2560, quality: 80 },
  { match: /^AvishakeAdhikaryDP\./, width: 512, quality: 85 },
  { match: /./, width: 1600, quality: 80 },
];

const XMP = `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:plus="http://ns.useplus.org/ldf/xmp/1.0/">
   <plus:DataMining>http://ns.useplus.org/ldf/vocab/DMI-PROHIBITED</plus:DataMining>
   <plus:OtherConstraints>
    <rdf:Alt><rdf:li xml:lang="x-default">Not for AI or machine-learning training, and not for AI image generation.</rdf:li></rdf:Alt>
   </plus:OtherConstraints>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const rel = (p, base) => path.relative(base, p).split(path.sep).join("/");

function outputName(relPath) {
  const ext = path.extname(relPath).toLowerCase();
  if ([".jpg", ".jpeg", ".png"].includes(ext)) return relPath.slice(0, -ext.length) + ".webp";
  if ([".mp4", ".mp3"].includes(ext)) return relPath;
  throw new Error(`no rule for ${relPath}`);
}

async function image(src, dst, relPath) {
  const rule = IMAGE_RULES.find((r) => r.match.test(relPath));
  await sharp(src)
    .rotate() // honour EXIF orientation before metadata is replaced
    .resize({ width: rule.width, height: rule.width, fit: "inside", withoutEnlargement: true })
    .webp({ quality: rule.quality, effort: 6 })
    .withXmp(XMP)
    .toFile(dst);
}

function run(args) {
  const r = spawnSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
}

function video(src, dst) {
  run(["-i", src, "-vf", "scale='min(1280,iw)':'min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
    "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart",
    "-map_metadata", "-1", dst]);
}

function audio(src, dst) {
  run(["-i", src, "-vn", "-c:a", "libmp3lame", "-b:a", "128k", "-ac", "2", "-map_metadata", "0", "-id3v2_version", "3", dst]);
}

const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : { version: VERSION, files: {} };
if (manifest.version !== VERSION) manifest.files = {};
const next = { version: VERSION, files: {} };
let built = 0;
let before = 0;
let after = 0;

for (const src of walk(ORIGINALS).sort()) {
  const relPath = rel(src, ORIGINALS);
  const out = outputName(relPath);
  const dst = path.join(OUT, out);
  const hash = sha256(src);
  const prev = manifest.files[relPath];
  if (!(prev && prev.sha256 === hash && prev.output === out && fs.existsSync(dst))) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    const tmp = `${dst}.tmp${path.extname(dst)}`;
    const ext = path.extname(relPath).toLowerCase();
    if (ext === ".mp4") video(src, tmp);
    else if (ext === ".mp3") audio(src, tmp);
    else await image(src, tmp, relPath);
    fs.renameSync(tmp, dst);
    built++;
  }
  const size = fs.statSync(dst).size;
  next.files[relPath] = { sha256: hash, output: out, bytes: size };
  before += fs.statSync(src).size;
  after += size;
}

// Outputs whose original is gone.
for (const [relPath, entry] of Object.entries(manifest.files)) {
  if (!next.files[relPath]) fs.rmSync(path.join(OUT, entry.output), { force: true });
}

fs.writeFileSync(MANIFEST, `${JSON.stringify(next, null, 2)}\n`);
const mb = (n) => (n / 1048576).toFixed(1);
console.log(`media: ${built} built, ${Object.keys(next.files).length} total; ${mb(before)} MB originals -> ${mb(after)} MB deployed`);
