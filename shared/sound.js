// Sound effects made in the browser with the Web Audio API: no audio files.
// Browsers only allow sound after a touch or key press, so call play() from
// (or after) a user action. Without Web Audio the game is simply silent.

import { load, save } from "./storage.js";

const KEY = "sound-muted";
let muted = load(KEY, false);
let ctx = null;

// Each sound is a list of notes: f = pitch in Hz, to = pitch to slide to,
// t = start offset in seconds, d = length in seconds, v = volume (0 to 1).
export const SOUNDS = {
  tap: [{ f: 520, d: 0.04, v: 0.06, type: "triangle" }],
  super: [
    { f: 784, d: 0.09, v: 0.16, type: "square" },
    { f: 1175, t: 0.07, d: 0.16, v: 0.16, type: "square" },
  ],
  hit: [{ f: 494, d: 0.12, v: 0.13, type: "triangle" }],
  miss: [{ f: 196, to: 131, d: 0.28, v: 0.18, type: "sine" }],
  ok: [{ f: 659, d: 0.1, v: 0.12, type: "sine" }],
  win: [
    { f: 523, d: 0.1, v: 0.15, type: "triangle" },
    { f: 660, t: 0.09, d: 0.1, v: 0.15, type: "triangle" },
    { f: 785, t: 0.18, d: 0.1, v: 0.15, type: "triangle" },
    { f: 1047, t: 0.27, d: 0.22, v: 0.15, type: "triangle" },
  ],
  fanfare: [
    { f: 587, d: 0.12, v: 0.16, type: "square" },
    { f: 588, t: 0.14, d: 0.12, v: 0.16, type: "square" },
    { f: 740, t: 0.28, d: 0.12, v: 0.16, type: "square" },
    { f: 880, t: 0.42, d: 0.16, v: 0.16, type: "square" },
    { f: 1109, t: 0.6, d: 0.4, v: 0.16, type: "square" },
  ],
  nearly: [
    { f: 440, d: 0.18, v: 0.14, type: "sine" },
    { f: 554, t: 0.18, d: 0.3, v: 0.14, type: "sine" },
  ],
};

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  save(KEY, muted);
  return muted;
}

export function play(name) {
  if (muted) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    ctx = ctx || new AudioCtx();
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;
    for (const note of SOUNDS[name]) {
      const start = now + (note.t || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.f, start);
      if (note.to) osc.frequency.exponentialRampToValueAtTime(note.to, start + note.d);
      gain.gain.setValueAtTime(note.v, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + note.d + 0.02);
    }
  } catch {
    // Audio is a nicety: never let it break the game.
  }
}
