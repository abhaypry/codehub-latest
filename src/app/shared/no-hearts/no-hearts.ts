import { Component, inject, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../../services/api';
import { Auth } from '../../services/auth';
import { Sound } from '../../services/sound';

/** Shown when a lesson or quiz is blocked: earn a heart, buy a refill, or come back tomorrow. */
@Component({
  selector: 'app-no-hearts',
  imports: [RouterLink],
  template: `
    <div class="nh-icon">💔</div>
    <h2>You're out of hearts!</h2>
    <p>Practice to win a heart back, or wait until tomorrow, when they all refill.</p>
    <a routerLink="/practice" class="btn-duo btn-duo-primary">Practice for a heart</a>
    <button class="btn-duo btn-duo-outline" [disabled]="busy()" (click)="refill()">
      Refill with <img src="assets/icons/diamond icon.svg" alt="gems"> 50
    </button>
    @if (message()) { <p class="msg" role="alert">{{ message() }}</p> }
    <a routerLink="/learn" class="leave">Back to the path</a>`,
  styles: `
    :host { flex: 1; min-height: 80vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 16px; padding: 32px 24px; }
    .nh-icon { font-size: 72px; animation: bob 1.8s ease-in-out infinite; }
    h2 { font-size: 26px; font-weight: 900; }
    p { color: var(--text-muted); font-size: 15px; font-weight: 600; max-width: 340px; line-height: 1.5; }
    .btn-duo { width: 100%; max-width: 320px; }
    img { width: 20px; height: 20px; object-fit: contain; }
    .msg { color: var(--danger-text); font-weight: 800; }
    .leave { color: var(--text-muted); font-size: 14px; font-weight: 800; text-transform: uppercase; padding: 8px; }`
})
export class NoHearts {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly sound = inject(Sound);
  readonly refilled = output<void>();
  readonly busy = signal(false);
  readonly message = signal('');

  refill() {
    this.busy.set(true);
    this.message.set('');
    this.api.buy('hearts').subscribe({
      next: (res: any) => {
        this.busy.set(false);
        if (res.wallet) this.auth.patchUser(res.wallet);
        if (res.success) { this.sound.play('coin'); this.refilled.emit(); }
        else this.message.set(res.message || 'Could not refill your hearts.');
      },
      error: () => { this.busy.set(false); this.message.set('Cannot reach the server. Please try again.'); }
    });
  }
}
