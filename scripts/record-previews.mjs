import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';
import { chromium } from 'playwright';

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'videos');
const PROJECTS_TS_PATH = path.join(ROOT, 'src', 'data', 'projects.ts');

function resolveFfmpegBin() {
  return ffmpegPath || 'ffmpeg';
}

async function parseProjectsFromDataFile() {
  const raw = await fs.readFile(PROJECTS_TS_PATH, 'utf8');
  const items = [];
  const blockRe =
    /slug:\s*['"]([^'"]+)['"][\s\S]*?name:\s*['"]([^'"]+)['"][\s\S]*?url:\s*['"]([^'"]+)['"]/g;
  let match;
  while ((match = blockRe.exec(raw)) !== null) {
    items.push({
      slug: match[1],
      name: match[2],
      url: match[3],
    });
  }
  return items;
}

async function smoothScrollCapture(page) {
  await page.waitForTimeout(1000); // 1s pause at top
  await page.evaluate(async () => {
    const maxY = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );

    const animateScroll = (from, to, durationMs) =>
      new Promise((resolve) => {
        const start = performance.now();
        const easeInOut = (t) =>
          t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        function frame(now) {
          const p = Math.min(1, (now - start) / durationMs);
          window.scrollTo(0, from + (to - from) * easeInOut(p));
          if (p < 1) {
            requestAnimationFrame(frame);
          } else {
            resolve();
          }
        }
        requestAnimationFrame(frame);
      });

    if (maxY > 0) {
      await animateScroll(0, maxY, 8500);
      await new Promise((r) => setTimeout(r, 800));
      await animateScroll(maxY, 0, 3000);
      await new Promise((r) => setTimeout(r, 400));
    } else {
      await new Promise((r) => setTimeout(r, 11000));
    }
  });
}

async function transcodeToFormats(rawVideoPath, slug, trimStartSeconds = 0) {
  const ffmpeg = resolveFfmpegBin();
  const mp4Out = path.join(OUT_DIR, `${slug}.mp4`);
  const webmOut = path.join(OUT_DIR, `${slug}.webm`);
  const seekArgs = trimStartSeconds > 0 ? ['-ss', String(trimStartSeconds)] : [];

  console.log(`  Transcoding ${slug}.mp4...`);
  // H.264 MP4 (1280x800, silent, faststart, tuned under 3 MB)
  await execFileAsync(ffmpeg, [
    '-y',
    ...seekArgs,
    '-i',
    rawVideoPath,
    '-an',
    '-vf',
    'scale=1280:800:force_original_aspect_ratio=decrease,pad=1280:800:(ow-iw)/2:(oh-ih)/2,fps=30',
    '-c:v',
    'libx264',
    '-preset',
    'faster',
    '-crf',
    '27',
    '-maxrate',
    '1150k',
    '-bufsize',
    '2300k',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    mp4Out,
  ]);

  console.log(`  Transcoding ${slug}.webm...`);
  // VP9 WebM (1280x800, silent, fast multi-threaded encode under 3 MB)
  await execFileAsync(ffmpeg, [
    '-y',
    ...seekArgs,
    '-i',
    rawVideoPath,
    '-an',
    '-vf',
    'scale=1280:800:force_original_aspect_ratio=decrease,pad=1280:800:(ow-iw)/2:(oh-ih)/2,fps=30',
    '-c:v',
    'libvpx-vp9',
    '-b:v',
    '750k',
    '-maxrate',
    '1100k',
    '-bufsize',
    '2200k',
    '-crf',
    '33',
    '-deadline',
    'realtime',
    '-cpu-used',
    '6',
    '-row-mt',
    '1',
    webmOut,
  ]);

  const [mp4Stat, webmStat] = await Promise.all([
    fs.stat(mp4Out),
    fs.stat(webmOut),
  ]);
  return {
    mp4MB: (mp4Stat.size / (1024 * 1024)).toFixed(2),
    webmMB: (webmStat.size / (1024 * 1024)).toFixed(2),
  };
}

async function launchBrowser() {
  const chromePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const exe of chromePaths) {
    try {
      await fs.access(exe);
      return await chromium.launch({
        executablePath: exe,
        headless: true,
      });
    } catch {
      // try next path
    }
  }
  return await chromium.launch({ headless: true });
}

async function recordProject(browser, project) {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `sutravia-${project.slug}-`));
  const posterOut = path.join(OUT_DIR, `${project.slug}.jpg`);

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: {
      dir: tmpDir,
      size: { width: 1280, height: 800 },
    },
  });

  const page = await context.newPage();
  const videoHandle = page.video();

  let trimSeconds = 0;
  try {
    console.log(`\nRecording "${project.name}" (${project.url})...`);
    const navStart = Date.now();
    await page.goto(project.url, { waitUntil: 'networkidle', timeout: 45000 }).catch(async () => {
      await page.goto(project.url, { waitUntil: 'load', timeout: 45000 });
    });
    // Allow preloaders & hero animations to finish before capturing poster and starting scroll
    await page.waitForTimeout(3500);
    trimSeconds = Math.max(0, (Date.now() - navStart - 800) / 1000);

    // Top-of-page poster screenshot
    await page.screenshot({
      path: posterOut,
      type: 'jpeg',
      quality: 88,
    });

    await smoothScrollCapture(page);
  } finally {
    await context.close();
  }

  const rawVideoPath = await videoHandle?.path();
  if (!rawVideoPath) {
    throw new Error(`No recorded video created for ${project.slug}`);
  }

  const sizes = await transcodeToFormats(rawVideoPath, project.slug, trimSeconds);
  await fs.rm(tmpDir, { recursive: true, force: true });
  console.log(
    `Saved ${project.slug}: poster=.jpg, mp4=${sizes.mp4MB} MB, webm=${sizes.webmMB} MB`
  );
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  let projects = await parseProjectsFromDataFile();
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  if (onlyArg) {
    const allowed = new Set(onlyArg.slice('--only='.length).split(',').map((s) => s.trim()));
    projects = projects.filter((p) => allowed.has(p.slug));
  }
  if (!projects.length) {
    throw new Error('No matching projects found in src/data/projects.ts');
  }

  const browser = await launchBrowser();
  try {
    for (const project of projects) {
      try {
        await recordProject(browser, project);
      } catch (err) {
        console.error(`Failed recording ${project.slug}:`, err);
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
