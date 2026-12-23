import { Component, inject } from '@angular/core';
import { Sound } from '../../services/sound';

/** Button that turns the sound effects on or off. */
@Component({
  selector: 'app-sound-toggle',
  template: `
    <button type="button" class="snd" (click)="sound.toggle()" [attr.aria-pressed]="sound.on()"
            aria-label="Sound effects" [title]="sound.on() ? 'Sound on' : 'Sound off'">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>
        @if (sound.on()) { <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/> }
        @else { <path d="M16 9.5l5 5M21 9.5l-5 5"/> }
      </svg>
    </button>`,
  styles: `
    .snd { width: 40px; height: 40px; border-radius: 12px; background: var(--bg2); color: var(--text-muted);
           border: 2px solid var(--border); border-bottom-width: 4px; display: grid; place-items: center; flex-shrink: 0; }
    .snd:hover, .snd[aria-pressed=true] { color: var(--primary-text); }
    .snd:focus-visible { outline: 3px solid var(--primary); outline-offset: 2px; }
    svg { width: 20px; height: 20px; }`
})
export class SoundToggle { readonly sound = inject(Sound); }
