import { readStorage, writeStorage } from './storage';

const KEY = 'turing-machine:muted';

let context: AudioContext | undefined;
let muted = readStorage(KEY) === true;

export const isMuted = () => muted;

export function setMuted(value: boolean): void {
  muted = value;
  writeStorage(KEY, value);
}

/** The sounds are synthesized, so there is no file to download or cache. */
function playTone(type: OscillatorType, from: number, to: number, duration: number, delay = 0): void {
  if (muted || typeof AudioContext === 'undefined') return;
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => {});
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  } catch {
    // No audio device: play on without sound
  }
}

export const playClick = () => playTone('square', 220, 70, 0.05);
export const playPunch = () => playTone('triangle', 110, 40, 0.2);
export const playSuccess = () => playTone('sine', 1320, 1250, 0.5);
export const playFailure = () => playTone('sawtooth', 130, 90, 0.35);
export const playVictory = () => [523, 659, 784, 1047].forEach((note, i) => playTone('sine', note, note, 0.35, i * 0.12));
