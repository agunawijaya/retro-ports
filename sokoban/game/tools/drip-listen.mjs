/**
 * @file The basin drop, before and after (prompt 05d §5). Renders both voices
 * offline in the game's own `dripVoice` (the old one is copied below, as it
 * was until 05d) to a WAV the owner can play, and measures the new one: each
 * bubble's pitch at its start and near its end (by zero crossings), how long
 * it rings, and the file's peak.
 *
 * Usage:
 *   node tools/drip-listen.mjs [--out <wav>]   default: review/prompts/05d-owner-fixes/tetesan-sebelum-sesudah.wav
 *
 * The file: six old drops, 1.8 s apart as the game had them, two seconds of
 * quiet, then twelve new drops, closer together than in play (1.2–3 s, so
 * the variety can be heard in a short file; the game waits 4–12 s). The game
 * plays quietly (a night game, for headphones), so the whole file is raised
 * by one gain to a peak of 0.6; old and new keep their level to each other.
 */

import fs from 'node:fs';
import path from 'node:path';
import { resolveTarget, launchBrowser, waitForHening, withParams, parseFlags, GAME_DIR } from './lib/harness.mjs';

const flags = parseFlags(process.argv.slice(2));
const out = path.resolve(GAME_DIR, flags.out ?? '../review/prompts/05d-owner-fixes/tetesan-sebelum-sesudah.wav');

const target = await resolveTarget(flags.url);
const browser = await launchBrowser();
const page = await browser.newPage();
await page.goto(withParams(target.url, { qa: 1 }), { waitUntil: 'load', timeout: 30000 });
await waitForHening(page);

const result = await page.evaluate(async () => {
  const { dripVoice } = await import('/src/audio/sound.js');
  const rate = 44100;
  // A seeded stream, so the file and the numbers are the same on every run.
  let seed = 1984;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  /** The game's hall: the same generated impulse as `Sound.impulse(3.4, 2.6)`. */
  function hall(ctx) {
    const len = rate * 3.4;
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (rand() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    const c = ctx.createConvolver();
    c.buffer = buf;
    return c;
  }

  /** The voice the game had until 05d: a sine falling 1300 → 620 Hz, always the same, into the hall. */
  function oldDrip(ctx, outNode, t) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(1300, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.06);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.035, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(outNode);
    o.start(t);
    o.stop(t + 0.14);
  }

  const seconds = 6 * 1.8 + 2 + 12 * 2.1 + 3;
  const ctx = new OfflineAudioContext(1, Math.ceil(rate * seconds), rate);
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  const reverb = hall(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.34;
  reverb.connect(wet).connect(master);
  // Old routing: `dry` (0.8) into the master and the hall.
  const dry = ctx.createGain();
  dry.gain.value = 0.8;
  dry.connect(master);
  dry.connect(reverb);
  // New routing: `waterBus` into the master, a 0.15 send to the hall.
  const water = ctx.createGain();
  water.connect(master);
  const send = ctx.createGain();
  send.gain.value = 0.15;
  water.connect(send).connect(reverb);

  let t = 0.3;
  for (let i = 0; i < 6; i++, t += 1.8) oldDrip(ctx, dry, t);
  t += 2;
  for (let i = 0; i < 12; i++) {
    dripVoice(ctx, water, t, rand);
    t += 1.2 + rand() * 1.8;
  }
  const audio = (await ctx.startRendering()).getChannelData(0);

  // Measure lone bubbles: a fresh context per bubble, no hall, no tick.
  const bubbles = [];
  for (let k = 0; k < 40; k++) {
    const c = new OfflineAudioContext(1, rate / 4, rate);
    // Render a whole drop, then find the bubble in it by its ring.
    dripVoice(c, c.destination, 0, rand);
    const x = (await c.startRendering()).getChannelData(0);
    // Zero-crossing pitch over a window, from a sample index.
    const pitch = (from, len) => {
      let z = 0;
      for (let i = from + 1; i < from + len && i < x.length; i++) if ((x[i - 1] < 0) !== (x[i] < 0)) z++;
      return (z / 2) * (rate / len);
    };
    let peak = 0;
    for (const v of x) peak = Math.max(peak, Math.abs(v));
    let last = 0;
    for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > peak * 0.01) last = i;
    const start = Math.round(0.008 * rate); // past the tick
    const early = pitch(start, Math.round(0.008 * rate));
    const late = pitch(Math.max(start, last - Math.round(0.012 * rate)), Math.round(0.008 * rate));
    bubbles.push({ early, late, ringMs: (last / rate) * 1000, peak });
  }

  // Each half's loudness, before the file is raised as a whole.
  const split = Math.round((0.3 + 6 * 1.8 + 1) * rate);
  const measure = (from, to) => {
    let p = 0;
    let sq = 0;
    for (let i = from; i < to; i++) {
      p = Math.max(p, Math.abs(audio[i]));
      sq += audio[i] * audio[i];
    }
    return { peak: p, rms: Math.sqrt(sq / (to - from)) };
  };
  const before = measure(0, split);
  const after = measure(split, audio.length);
  const peak = Math.max(before.peak, after.peak);
  const lift = 0.6 / peak;
  // 16-bit PCM, little-endian, as base64 for the trip back to node.
  const pcm = new Int16Array(audio.length);
  for (let i = 0; i < audio.length; i++) pcm[i] = Math.max(-1, Math.min(1, audio[i] * lift)) * 32767;
  const bytes = new Uint8Array(pcm.buffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { rate, b64: btoa(bin), peak, lift, before, after, seconds, bubbles };
});

await browser.close();
await target.close();

const pcm = Buffer.from(result.b64, 'base64');
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(1, 22); // mono
header.writeUInt32LE(result.rate, 24);
header.writeUInt32LE(result.rate * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(pcm.length, 40);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([header, pcm]));

// Only drops that rang (a tick alone has no pitch worth reading).
const rang = result.bubbles.filter((b) => b.ringMs > 25 && b.early > 300);
const rise = rang.map((b) => b.late / b.early);
const fmt = (a) => `${Math.min(...a).toFixed(0)}–${Math.max(...a).toFixed(0)}`;
console.log(`wrote ${path.relative(process.cwd(), out)} (${result.seconds.toFixed(1)} s, raised ×${result.lift.toFixed(1)} to peak 0.6)`);
console.log(`in the game's own level — before: peak ${result.before.peak.toFixed(3)}, rms ${result.before.rms.toFixed(4)}; after: peak ${result.after.peak.toFixed(3)}, rms ${result.after.rms.toFixed(4)}`);
console.log(`${rang.length} of ${result.bubbles.length} sampled drops rang a bubble`);
if (rang.length) {
  console.log(`pitch at the start: ${fmt(rang.map((b) => b.early))} Hz; near the end: ${fmt(rang.map((b) => b.late))} Hz`);
  console.log(`end ÷ start: ${Math.min(...rise).toFixed(2)}–${Math.max(...rise).toFixed(2)} (every bubble rises: ${rise.every((r) => r > 1.05)})`);
  console.log(`ring length: ${fmt(rang.map((b) => b.ringMs))} ms`);
}
