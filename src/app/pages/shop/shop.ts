import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../../services/api';
import { Auth } from '../../services/auth';
import { Sound } from '../../services/sound';
import { Confetti } from '../../shared/confetti/confetti';
import { Sidebar } from '../../shared/sidebar/sidebar';

interface Item { id: string; title: string; desc: string; price: number; }
interface Wallet { gems: number; hearts: number; streak_freezes: number; xp_boost_until: string | null; }

/**
 * Shop Page Component
 * Protected page (login required)
 * Spend gems on hearts, streak freezes and double XP. Prices and limits come from the server.
 */
@Component({
  selector: 'app-shop',
  imports: [RouterLink, Sidebar, Confetti],
  templateUrl: './shop.html',
  styleUrl: './shop.css'
})
export class Shop implements OnInit, OnDestroy {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly sound = inject(Sound);

  readonly icons: Record<string, string> = {
    hearts: 'assets/icons/heart icon.svg', freeze: 'assets/icons/freeze.svg', boost: 'assets/icons/energy icon.svg'
  };
  readonly items = signal<Item[]>([]);
  readonly wallet = signal<Wallet | null>(null);
  readonly error = signal(false); // The shop could not be loaded
  readonly buying = signal(''); // Item being bought
  readonly bought = signal(''); // Item just bought
  readonly message = signal('');
  readonly now = signal(Date.now());
  private readonly timer = setInterval(() => this.now.set(Date.now()), 1000);

  ngOnInit() { this.load(); }
  ngOnDestroy() { clearInterval(this.timer); }

  load() {
    this.error.set(false);
    this.api.getShop().subscribe({
      next: (res: any) => { this.items.set(res.items || []); this.setWallet(res.wallet); },
      error: () => this.error.set(true)
    });
  }

  buy(item: Item) {
    if (this.buying()) return;
    this.buying.set(item.id);
    this.bought.set('');
    this.message.set('');
    this.api.buy(item.id).subscribe({
      next: (res: any) => {
        this.buying.set('');
        this.message.set(res.message || '');
        if (res.wallet) this.setWallet(res.wallet);
        if (res.success) this.bought.set(item.id);
        this.sound.play(res.success ? 'coin' : 'wrong');
      },
      error: () => { this.buying.set(''); this.message.set('Cannot reach the server. Please try again.'); }
    });
  }

  /** Why the item cannot be bought now, or '' when it can */
  blocked(item: Item): string {
    const w = this.wallet();
    if (!w) return '';
    if (item.id === 'hearts' && (w.hearts >= 5 || this.auth.isPro())) return this.auth.isPro() ? 'Unlimited' : 'Full';
    if (item.id === 'freeze' && w.streak_freezes >= 2) return '2 / 2 ready';
    if (item.id === 'boost' && this.boostLeft()) return this.boostLeft();
    return '';
  }

  /** Time left on double XP as m:ss, or '' */
  boostLeft(): string {
    const until = this.wallet()?.xp_boost_until;
    const s = until ? Math.ceil((new Date(until).getTime() - this.now()) / 1000) : 0;
    return s > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left` : '';
  }

  private setWallet(wallet: Wallet) {
    this.wallet.set(wallet);
    this.auth.patchUser({ ...wallet });
  }
}
