import { Component } from '@angular/core';

/** A short burst of falling confetti. Hidden for people who prefer less motion. */
@Component({
  selector: 'app-confetti',
  template: `@for (p of pieces; track $index) {
    <i [style.left.%]="p.x" [style.background]="p.color" [style.animation-delay.s]="p.delay" [style.animation-duration.s]="p.time"></i>
  }`,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 200; }
    i { position: absolute; top: -20px; width: 10px; height: 16px; border-radius: 3px; animation: fall linear forwards; }
    @keyframes fall { to { transform: translateY(110vh) rotate(760deg); opacity: 0.2; } }
    @media (prefers-reduced-motion: reduce) { :host { display: none; } }`
})
export class Confetti {
  private readonly colors = ['#04e88d', '#ffc800', '#ff4b4b', '#61dafb', '#ffffff'];
  readonly pieces = Array.from({ length: 60 }, (_, i) => ({
    x: Math.random() * 100, color: this.colors[i % this.colors.length], delay: Math.random() * 0.7, time: 2 + Math.random() * 1.6
  }));
}
