import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';

const FPS = 30;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
await page.goto('file://' + path.resolve('index.html'));
await page.waitForFunction(() => window.renderAt);
const total = await page.evaluate(() => window.TOT_);
const frames = Math.ceil(total * FPS);
console.log(`Durasi ${total}s, ${frames} frame`);

const ff = spawn('ffmpeg', [
  '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', 'out.mp4',
], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((res) => ff.on('close', res));

for (let i = 0; i <= frames; i++) {
  const data = await page.evaluate((s) => {
    window.renderAt(s);
    return document.getElementById('c').toDataURL('image/jpeg', 0.95);
  }, i / FPS);
  const buf = Buffer.from(data.split(',')[1], 'base64');
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if (i % 300 === 0) console.log(`frame ${i}/${frames}`);
}
ff.stdin.end();
await done;
await browser.close();
console.log('Selesai: out.mp4');
