import { Component, computed, input } from '@angular/core';

/** The reward cards at the end of a lesson, quiz or practice round. Cards without a value are left out. */
@Component({
  selector: 'app-result-stats',
  template: `
    @if (level()) { <div class="level pop-in">⭐ Level {{ level() }} reached!</div> }
    <div class="cards">
      @for (c of cards(); track c.label) {
        <div class="card pop-in" [style.--i]="$index * 3 + 2" [style.--c]="c.color">
          <div class="label">{{ c.label }}</div>
          <div class="value">@if (c.icon) { <img [src]="c.icon" alt=""> } {{ c.value }}</div>
        </div>
      }
    </div>`,
  styles: `
    :host { display: grid; gap: 16px; justify-items: center; }
    .level { background: var(--warning); color: #1a1200; font-weight: 900; padding: 10px 22px; border-radius: 14px; border-bottom: 4px solid var(--warning-dark); text-transform: uppercase; }
    .cards { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
    .card { min-width: 112px; padding: 3px; border-radius: 16px; background: var(--c); }
    .label { color: #1a1200; font-size: 11px; font-weight: 900; letter-spacing: 0.5px; text-transform: uppercase; padding: 5px 8px; text-align: center; }
    .value { background: var(--bg); color: var(--text); border-radius: 13px; padding: 14px 12px; font-size: 19px; font-weight: 900; display: flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; }
    img { width: 22px; height: 22px; object-fit: contain; }`
})
export class ResultStats {
  readonly xp = input(0);
  readonly gems = input(0);
  readonly heart = input(false);
  readonly accuracy = input<number | null>(null);
  readonly seconds = input<number | null>(null);
  readonly totalXp = input(0); // XP after the reward, to notice a new level (100 XP each)

  readonly level = computed(() => {
    const now = Math.floor(this.totalXp() / 100), before = Math.floor((this.totalXp() - this.xp()) / 100);
    return this.xp() > 0 && now > before ? now + 1 : 0;
  });

  readonly cards = computed(() => {
    const s = this.seconds(), a = this.accuracy();
    return [
      this.xp() > 0 && { label: 'XP earned', value: `+${this.xp()} XP`, icon: 'assets/icons/energy icon.svg', color: 'var(--warning)' },
      this.gems() > 0 && { label: 'Gems', value: `+${this.gems()}`, icon: 'assets/icons/diamond icon.svg', color: 'var(--gem)' },
      this.heart() && { label: 'Heart', value: '+1', icon: 'assets/icons/heart icon.svg', color: 'var(--hearts)' },
      a !== null && { label: a === 100 ? 'Perfect!' : 'Accuracy', value: `${a}%`, icon: '', color: 'var(--primary)' },
      s !== null && { label: 'Time', value: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, icon: '', color: 'var(--primary)' }
    ].filter(c => !!c);
  });
}
