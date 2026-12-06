/**
 * Media pipeline — converts the raw academy assets into web-ready files.
 *
 *   node scripts/optimize-media.mjs            (images + videos)
 *   node scripts/optimize-media.mjs --images   (images only)
 *   node scripts/optimize-media.mjs --videos   (videos only)
 *
 * Images  → AVIF + WebP at several widths + a tiny blur placeholder,
 *           described in src/data/media-manifest.json
 * Videos  → H.264 MP4 (+ VP9 WebM for the intro), muted hover previews,
 *           poster frames, and the seamless intro → hero loop.
 *
 * In production these outputs are uploaded to R2 / served from the Worker's
 * static assets; the manifest shape stays the same.
 */
import sharp from "sharp";
import ffmpegPath from "ffmpeg-static";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.resolve(ROOT, "../New folder");
const OUT_IMG = path.join(ROOT, "public/media/img");
const OUT_VID = path.join(ROOT, "public/media/video");
const MANIFEST = path.join(ROOT, "src/data/media-manifest.json");

const args = new Set(process.argv.slice(2));
const doImages = !args.has("--videos");
const doVideos = !args.has("--images");

/**
 * slug → [source (relative to SRC), alt text, frame options].
 * Every image is the club's own material: the squad photo, or a still taken
 * from the club's videos (`at` seconds; `crop` trims the slideshow's side bars).
 */
const SLIDE_CROP = "iw*0.76:ih:iw*0.12:0";
const IMAGES = {
  "squad-photo": ["Videos/team .png", "The full Marine Mada squad gathered on the pitch on tournament day"],
  "coach-watching": ["Videos/WhatsApp Video 2026-09-29 at 1.16.12 AM (1).webm", "The Marine Mada coaching staff on the pitch", { at: 22, crop: SLIDE_CROP }],
  "senior-match": ["Videos/WhatsApp Video 2026-09-29 at 1.16.12 AM (1).webm", "The whole Marine Mada squad lined up on tournament day", { at: 33, crop: SLIDE_CROP }],
  "goalkeeper": ["Videos/WhatsApp Video 2026-09-29 at 1.16.12 AM (1).webm", "Players present the new Marine Mada kit", { at: 18, crop: SLIDE_CROP }],
  "drill-green": ["Videos/WhatsApp Video 2026-09-29 at 1.16.12 AM (1).webm", "Young players gather before a match", { at: 28, crop: SLIDE_CROP }],
  "team-talk": ["Videos/8.mp4", "Players listen to a talk in the club's lecture room", { at: 45 }],
  "stand": ["Videos/8.mp4", "A full lecture room of Marine Mada players", { at: 15 }],
  "mannequins": ["Videos/6.webm", "Players in club kit at an educational session", { at: 6 }],
  "duel": ["Videos/12.mp4", "Players run through a speed and agility drill", { at: 15 }],
  "cone-dribble": ["Videos/12.mp4", "Cones laid out for a dribbling drill on the club pitch", { at: 30 }],
  "equipment": ["Videos/12.mp4", "Training rings and cones on the club pitch", { at: 8 }],
  "sprint": ["Videos/13.mp4", "A coach leads players through a training circuit", { at: 38 }],
  "hurdles": ["Videos/13.mp4", "Players clear mini hurdles in a footwork drill", { at: 22 }],
  "discs": ["Videos/13.mp4", "Players working through a footwork drill", { at: 8 }],
  "indoor-drill": ["Videos/7.webm", "Players do push-ups during a strength session in the gym", { at: 40 }],
  "agility-ladder": ["Videos/14.mp4", "The fitness coach explains an exercise in the gym", { at: 10 }],
  "locker-room": ["Videos/4.webm", "A strength-and-conditioning session in the gym", { at: 12 }],
  "dugout": ["Videos/5.webm", "Players rest together on a team trip", { at: 10 }],
  "match-balls": ["Videos/10.mp4", "Drums and music by the pitch on matchday", { at: 1 }],
  "bench-kids": ["Videos/WhatsApp Video 2026-09-29 at 1.16.13 AM (2).webm", "Young players sit along the pitch on a selection day", { at: 21 }],
};

const WIDTHS = [480, 960, 1600, 2400];
const ff = (...a) => execFileSync(ffmpegPath, ["-nostdin", "-hide_banner", "-loglevel", "error", "-y", ...a], { stdio: "inherit" });

async function processImages() {
  fs.mkdirSync(OUT_IMG, { recursive: true });
  const manifest = {};
  const TMP = path.join(ROOT, ".media-frames");
  fs.mkdirSync(TMP, { recursive: true });
  for (const [slug, [file, alt, frame]] of Object.entries(IMAGES)) {
    let input = path.join(SRC, file);
    if (frame) {
      // full-resolution still from the video
      const still = path.join(TMP, `${slug}.png`);
      ff("-ss", String(frame.at), "-i", input, "-frames:v", "1", ...(frame.crop ? ["-vf", `crop=${frame.crop}`] : []), still);
      input = still;
    }
    const img = sharp(input).rotate();
    const meta = await img.metadata();
    const widths = WIDTHS.filter((w) => w < meta.width);
    widths.push(Math.min(meta.width, 2400));
    const unique = [...new Set(widths)];
    for (const w of unique) {
      const base = path.join(OUT_IMG, `${slug}-${w}`);
      await sharp(input).rotate().resize({ width: w }).avif({ quality: 52, effort: 5 }).toFile(`${base}.avif`);
      await sharp(input).rotate().resize({ width: w }).webp({ quality: 74 }).toFile(`${base}.webp`);
    }
    const blur = await sharp(input).rotate().resize(16).webp({ quality: 40 }).toBuffer();
    const { dominant } = await sharp(input).stats();
    manifest[slug] = {
      alt,
      width: meta.width,
      height: meta.height,
      widths: unique,
      blur: `data:image/webp;base64,${blur.toString("base64")}`,
      color: `rgb(${dominant.r},${dominant.g},${dominant.b})`,
    };
    console.log(`img  ${slug.padEnd(16)} ${meta.width}x${meta.height} → ${unique.join(",")}`);
  }
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
}


/** gallery / program clips: slug → [source, start, previewSeconds] */
const CLIPS = {
  "drills": ["Videos/12.mp4", 4, 8],
  "drills-2": ["Videos/13.mp4", 14, 8],
  "strength": ["Videos/7.webm", 6, 8],
  "fitness": ["Videos/14.mp4", 2, 8],
  "tactics-class": ["Videos/8.mp4", 10, 8],
  "matchday-drums": ["Videos/10.mp4", 0, 8],
  "tournament-lineup": ["Videos/WhatsApp Video 2026-09-29 at 1.16.13 AM (2).webm", 6, 8],
  "team-trip": ["Videos/5.webm", 2, 8],
  "recovery-pool": ["Videos/11.mp4", 4, 8],
};

function processVideos() {
  fs.mkdirSync(OUT_VID, { recursive: true });
  const intro = path.join(SRC, "Videos/intro and hero video.webm");
  const o = (n) => path.join(OUT_VID, n);

  // Intro — 720p for desktop, 540p for phones. Audio kept (ambience + whistle).
  ff("-i", intro, "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "2", "-c:a", "libopus", "-b:a", "96k", o("intro-720.webm"));
  ff("-i", intro, "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "128k", o("intro-720.mp4"));
  ff("-i", intro, "-vf", "scale=960:-2", "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "96k", o("intro-540.mp4"));
  ff("-i", intro, "-frames:v", "1", "-q:v", "3", o("intro-poster.jpg"));

  // Hero loop — the final 3.5s played backwards then forwards. It starts on
  // the intro's final frame and loops seamlessly, so the intro never "ends".
  ff("-sseof", "-3.5", "-i", intro, "-filter_complex", "[0:v]split[a][b];[a]reverse[r];[r][b]concat=n=2:v=1[v]", "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", o("hero-loop.mp4"));
  ff("-sseof", "-3.5", "-i", intro, "-filter_complex", "[0:v]split[a][b];[a]reverse[r];[r][b]concat=n=2:v=1[v]", "-map", "[v]", "-an", "-c:v", "libvpx-vp9", "-crf", "36", "-b:v", "0", "-row-mt", "1", "-cpu-used", "3", o("hero-loop.webm"));
  ff("-sseof", "-0.1", "-i", intro, "-frames:v", "1", "-q:v", "3", o("hero-poster.jpg"));
  for (const n of ["intro-poster", "hero-poster"]) {
    execFileSync(process.execPath, ["-e", `require("sharp")(${JSON.stringify(o(n + ".jpg"))}).webp({quality:72}).toFile(${JSON.stringify(o(n + ".webp"))})`], { cwd: ROOT });
  }

  for (const [slug, [file, start, len]] of Object.entries(CLIPS)) {
    const src = path.join(SRC, file);
    // muted hover preview
    ff("-ss", String(start), "-t", String(len), "-i", src, "-an", "-vf", "scale='if(gt(iw,ih),640,-2)':'if(gt(iw,ih),-2,640)',fps=30", "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-pix_fmt", "yuv420p", "-movflags", "+faststart", o(`${slug}-preview.mp4`));
    // full clip for the lightbox (max 30s)
    ff("-ss", "0", "-t", "30", "-i", src, "-vf", "scale='if(gt(iw,ih),960,-2)':'if(gt(iw,ih),-2,960)',fps=30", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "96k", o(`${slug}.mp4`));
    ff("-ss", String(start + 1), "-i", src, "-frames:v", "1", "-vf", "scale='if(gt(iw,ih),1280,-2)':'if(gt(iw,ih),-2,1280)'", "-q:v", "4", o(`${slug}-poster.jpg`));
    execFileSync(process.execPath, ["-e", `require("sharp")(${JSON.stringify(o(slug + "-poster.jpg"))}).webp({quality:72}).toFile(${JSON.stringify(o(slug + "-poster.webp"))}).then(()=>require("fs").unlinkSync(${JSON.stringify(o(slug + "-poster.jpg"))}))`], { cwd: ROOT });
    console.log(`vid  ${slug}`);
  }
}

if (doImages) await processImages();
if (doVideos) processVideos();
console.log("done");
