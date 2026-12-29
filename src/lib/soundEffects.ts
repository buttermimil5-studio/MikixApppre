'use client';

// Web Audio API Bubble Pop Synthesizer
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

const STORAGE_KEY = 'miki_sound_enabled';

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const val = localStorage.getItem(STORAGE_KEY);
  return val === null ? true : val === 'true';
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
}

export function toggleSound(): boolean {
  const current = isSoundEnabled();
  const next = !current;
  setSoundEnabled(next);
  if (next) {
    playBubblePop(700);
  }
  return next;
}

/**
 * Synthesizes a warm, cheerful bubble pop sound ("ปุ๋ม!")
 * Uses frequency modulation sweep + exponential volume envelope
 */
export function playBubblePop(freq: number = 520): void {
  if (typeof window === 'undefined' || !isSoundEnabled()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';

    const now = ctx.currentTime;
    // Rapid upward bubble sweep
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 2.2, now + 0.07);

    // Smooth envelope attack and instant bubble decay
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.095);
  } catch (err) {
    // Ignore audio autoplay restrictions before first user interaction
    console.debug('Audio playback error', err);
  }
}

/**
 * Plays a gentle 2-note music-box chime when continuing from a greeting card.
 */
export function playGreetingChime(): void {
  if (typeof window === 'undefined' || !isSoundEnabled()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [659.25, 987.77]; // E5 -> B5
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
  } catch (err) {
    console.debug('Audio playback error', err);
  }
}

/**
 * Plays a warm cozy Japanese music-box arpeggio when opening a gift box.
 * Respects the Navbar sound toggle automatically.
 */
export function playGiftOpenSound(): void {
  if (typeof window === 'undefined' || !isSoundEnabled()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Soft C major music-box sparkle: C5 -> E5 -> G5 -> C6 -> E6
    const notes = [
      { freq: 523.25, offset: 0.0, vol: 0.14, dur: 0.45 },
      { freq: 659.25, offset: 0.075, vol: 0.15, dur: 0.45 },
      { freq: 783.99, offset: 0.15, vol: 0.16, dur: 0.55 },
      { freq: 1046.5, offset: 0.23, vol: 0.18, dur: 0.85 },
      { freq: 1318.51, offset: 0.31, vol: 0.12, dur: 0.9 },
    ];

    notes.forEach(({ freq, offset, vol, dur }) => {
      const start = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    });
  } catch (err) {
    console.debug('Audio playback error', err);
  }
}
