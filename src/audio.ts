/** All sound is synthesised with WebAudio, so there are no audio files to license. */
import { save } from './data/save.js';

let ctx: AudioContext | null = null;
let musicGain: GainNode;
let timer = 0;
let step = 0;
let nextAt = 0;
let muted = false;

function ac(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.5;
    musicGain.connect(ctx.destination);
  }
  return ctx;
}

function tone(freq: number, at: number, dur: number, type: OscillatorType, vol: number, out: AudioNode, slideTo?: number): void {
  const a = ac(), o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.02);
}

export type Sfx = 'tap' | 'pick' | 'tick' | 'exit' | 'coin' | 'win' | 'lose' | 'boost';

export function sfx(name: Sfx, level = 0): void {
  if (!save.settings.sfx || muted) return;
  const a = ac(), t = a.currentTime, out = a.destination;
  const play = (f: number, d = 0, len = 0.1, type: OscillatorType = 'sine', v = 0.18, to?: number) => tone(f, t + d, len, type, v, out, to);
  if (name === 'tap') play(520, 0, 0.07, 'triangle', 0.15);
  else if (name === 'pick') play(300, 0, 0.08, 'triangle', 0.16, 440);
  else if (name === 'tick') play(190, 0, 0.04, 'square', 0.035);
  else if (name === 'exit') [0, 4, 7, 12].forEach((s, i) => play(392 * 2 ** ((s + Math.min(level, 8) * 2) / 12), i * 0.05, 0.22, 'triangle', 0.17));
  else if (name === 'coin') { play(988, 0, 0.08, 'square', 0.08); play(1319, 0.07, 0.2, 'square', 0.08); }
  else if (name === 'win') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => play(f, i * 0.11, 0.3, 'triangle', 0.18));
  else if (name === 'lose') [392, 330, 262].forEach((f, i) => play(f, i * 0.18, 0.3, 'sawtooth', 0.07));
  else play(200, 0, 0.35, 'sawtooth', 0.09, 900);
}

const BASS = [131, 110, 87, 98];
const LEAD = [0, 7, 4, 9, 7, 12, 9, 7];

function schedule(): void {
  const a = ac();
  if (nextAt < a.currentTime) nextAt = a.currentTime + 0.05;
  while (nextAt < a.currentTime + 0.4) {
    const root = BASS[Math.floor(step / 8) % 4]!;
    if (step % 4 === 0) tone(root, nextAt, 0.55, 'sine', 0.11, musicGain);
    if (step % 2 === 0 || step % 7 === 0) tone(root * 4 * 2 ** (LEAD[(step * 3) % 8]! / 12), nextAt, 0.24, 'triangle', 0.032, musicGain);
    nextAt += 0.26;
    step++;
  }
}

export function syncMusic(): void {
  const want = save.settings.music && !muted && !!ctx;
  if (want && !timer) timer = window.setInterval(schedule, 120);
  if (!want && timer) { clearInterval(timer); timer = 0; }
}

/** Browsers only allow audio after a gesture. */
export function unlockAudio(): void {
  void ac().resume();
  syncMusic();
}

export function setMuted(m: boolean): void {
  muted = m;
  if (ctx) void (m ? ctx.suspend() : ctx.resume());
  syncMusic();
}

export function buzz(ms: number | number[] = 12): void {
  if (save.settings.haptic) navigator.vibrate?.(ms);
}
