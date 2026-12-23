import { Injectable, signal } from '@angular/core';

type Tone = { f: number; at: number; len: number; type?: OscillatorType; vol?: number };
export type SoundName = 'tap' | 'correct' | 'wrong' | 'complete' | 'fail' | 'coin' | 'combo' | 'chest';

// Notes of each effect: frequency (Hz), start and length (seconds)
const SOUNDS: Record<SoundName, Tone[]> = {
  tap:      [{ f: 520, at: 0, len: 0.06, vol: 0.5 }],
  correct:  [{ f: 659, at: 0, len: 0.12 }, { f: 988, at: 0.1, len: 0.22 }],
  wrong:    [{ f: 220, at: 0, len: 0.16, type: 'triangle' }, { f: 165, at: 0.14, len: 0.26, type: 'triangle' }],
  complete: [{ f: 523, at: 0, len: 0.14 }, { f: 659, at: 0.13, len: 0.14 }, { f: 784, at: 0.26, len: 0.14 }, { f: 1047, at: 0.39, len: 0.45 }],
  fail:     [{ f: 392, at: 0, len: 0.2, type: 'triangle' }, { f: 330, at: 0.19, len: 0.2, type: 'triangle' }, { f: 262, at: 0.38, len: 0.4, type: 'triangle' }],
  coin:     [{ f: 988, at: 0, len: 0.09 }, { f: 1319, at: 0.08, len: 0.3 }],
  combo:    [{ f: 784, at: 0, len: 0.09 }, { f: 988, at: 0.08, len: 0.09 }, { f: 1319, at: 0.16, len: 0.24 }],
  chest:    [{ f: 392, at: 0, len: 0.1 }, { f: 523, at: 0.1, len: 0.1 }, { f: 659, at: 0.2, len: 0.1 }, { f: 1047, at: 0.32, len: 0.14 }, { f: 1568, at: 0.44, len: 0.45 }]
};

/**
 * Sound Service
 * Plays short effects made with the Web Audio API, so there are no audio files to load.
 * The choice to mute is remembered in localStorage.
 */
@Injectable({ providedIn: 'root' })
export class Sound {
  private readonly KEY = 'codehub_sound';
  private ctx?: AudioContext;
  readonly on = signal(localStorage.getItem(this.KEY) !== 'off');

  toggle(): void {
    this.on.set(!this.on());
    localStorage.setItem(this.KEY, this.on() ? 'on' : 'off');
    this.play('tap');
  }

  play(name: SoundName): void {
    if (!this.on() || typeof AudioContext === 'undefined') return;
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      for (const t of SOUNDS[name]) this.tone(this.ctx, t);
    } catch { /* a missing audio device must never break a lesson */ }
  }

  private tone(ctx: AudioContext, t: Tone): void {
    const start = ctx.currentTime + t.at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = t.type ?? 'sine';
    osc.frequency.value = t.f;
    // Fade in and out, otherwise each note clicks
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.16 * (t.vol ?? 1), start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + t.len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + t.len + 0.02);
  }
}
