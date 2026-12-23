import { Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../../services/api';
import { Auth } from '../../services/auth';
import { Sound } from '../../services/sound';
import { Confetti } from '../../shared/confetti/confetti';
import { NexaRive } from '../../shared/nexa-rive/nexa-rive';
import { ResultStats } from '../../shared/result-stats/result-stats';
import { Sidebar } from '../../shared/sidebar/sidebar';
import { SoundToggle } from '../../shared/sound-toggle/sound-toggle';
import { shuffle } from '../../utils/shuffle';

type Mode = 'practice' | 'lightning' | 'match';
interface Tile { id: string; text: string; }

const LIGHTNING_MS = 60_000;

/**
 * Practice Page Component
 * Protected page (login required)
 * Three games made from finished lessons. They never cost hearts:
 * - Practice: 8 questions, a passed round gives a heart back
 * - Lightning: as many right answers as possible in 60 seconds
 * - Code Match: pair code with its meaning
 */
@Component({
  selector: 'app-practice',
  imports: [RouterLink, Sidebar, SoundToggle, Confetti, NexaRive, ResultStats],
  templateUrl: './practice.html',
  styleUrl: './practice.css'
})
export class Practice implements OnInit, OnDestroy {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly sound = inject(Sound);

  readonly games: { mode: Mode; title: string; desc: string; icon: string; tag: string }[] = [
    { mode: 'practice', title: 'Heart practice', desc: '8 questions from your lessons. Pass to win a heart back.', icon: 'assets/icons/heart icon.svg', tag: '+1 heart' },
    { mode: 'lightning', title: 'Lightning round', desc: '60 seconds. Every right answer is 1 XP. Beat your best!', icon: 'assets/icons/energy icon.svg', tag: 'Up to 20 XP' },
    { mode: 'match', title: 'Code match', desc: 'Pair each piece of code with what it does.', icon: 'assets/icons/match.svg', tag: '+10 XP' }
  ];

  readonly phase = signal<'hub' | 'loading' | 'playing' | 'saving' | 'done' | 'error'>('hub');
  readonly mode = signal<Mode>('practice');
  readonly info = signal<{ rounds_left: number; best: number } | null>(null);
  readonly result = signal<any>(null);
  readonly startXp = signal(0);

  // Questions
  readonly questions = signal<any[]>([]);
  readonly current = signal(0);
  readonly picked = signal('');
  readonly verdict = signal<{ right: boolean; correct_option: string } | null>(null);
  readonly score = signal(0);
  readonly combo = signal(0);
  readonly question = computed(() => this.questions()[this.current()]);

  // Lightning clock
  readonly msLeft = signal(LIGHTNING_MS);
  readonly secondsLeft = computed(() => Math.ceil(this.msLeft() / 1000));
  private clock?: ReturnType<typeof setInterval>;
  private nextTimer?: ReturnType<typeof setTimeout>;

  // Code match
  readonly codes = signal<Tile[]>([]);
  readonly meanings = signal<Tile[]>([]);
  readonly chosenCode = signal('');
  readonly chosenMeaning = signal('');
  readonly matched = signal<string[]>([]);
  readonly miss = signal(false); // The chosen pair is wrong
  readonly misses = signal(0);

  readonly progress = computed(() => this.mode() === 'match' ? (this.matched().length / 6) * 100
    : this.mode() === 'lightning' ? (this.msLeft() / LIGHTNING_MS) * 100
    : ((this.current() + (this.verdict() ? 1 : 0)) / (this.questions().length || 1)) * 100);
  readonly accuracy = computed(() => {
    const r = this.result();
    if (this.mode() === 'match') return Math.round((6 / (6 + this.misses())) * 100);
    return r?.total ? Math.round((r.correct / r.total) * 100) : 0;
  });

  private answers: Record<string, string> = {};
  private startedAt = 0;
  readonly seconds = signal(0);
  private round = 0; // Replies for an older round are ignored

  ngOnInit() { this.loadInfo(); }
  ngOnDestroy() { this.stop(); }

  private loadInfo() {
    this.api.getPractice().subscribe({ next: (res: any) => { if (res.success) this.info.set(res); }, error: () => {} });
  }

  private stop() {
    this.round++;
    clearInterval(this.clock);
    clearTimeout(this.nextTimer);
  }

  leave() {
    this.stop();
    this.phase.set('hub');
    this.loadInfo();
  }

  start(mode: Mode) {
    this.stop();
    const round = this.round;
    this.sound.play('tap');
    this.mode.set(mode);
    this.phase.set('loading');
    this.answers = {};
    this.seconds.set(0);
    this.result.set(null);
    this.current.set(0); this.picked.set(''); this.verdict.set(null); this.score.set(0); this.combo.set(0);
    this.matched.set([]); this.chosenCode.set(''); this.chosenMeaning.set(''); this.miss.set(false); this.misses.set(0);
    this.startXp.set(this.auth.getUser()?.xp || 0);

    this.api.getPractice(mode).subscribe({
      next: (res: any) => {
        if (round !== this.round) return;
        if (mode === 'match') {
          this.codes.set(shuffle(res.pairs.map((p: any) => ({ id: p.id, text: p.code }))));
          this.meanings.set(shuffle(res.pairs.map((p: any) => ({ id: p.id, text: p.meaning }))));
        } else {
          // Mix the options, so the position never gives the answer away
          this.questions.set((res.questions || []).map((q: any) => ({ ...q, options: shuffle(['a', 'b', 'c', 'd'].filter(o => q['option_' + o])) })));
        }
        this.startedAt = Date.now();
        this.phase.set('playing');
        if (mode === 'lightning') this.startClock();
      },
      error: () => { if (round === this.round) this.phase.set('error'); }
    });
  }

  private startClock() {
    this.msLeft.set(LIGHTNING_MS);
    let last = Date.now();
    this.clock = setInterval(() => {
      const now = Date.now();
      // Waiting for the server does not use up time
      if (!this.picked() || this.verdict()) this.msLeft.update(ms => Math.max(0, ms - (now - last)));
      last = now;
      if (this.msLeft() === 0) this.finish();
    }, 100);
  }

  // ====== QUESTIONS ======
  pick(option: string) {
    const q = this.question();
    if (this.picked() || !q || this.phase() !== 'playing') return;
    const round = this.round;
    this.picked.set(option);
    this.api.checkAnswer(q.id, option).subscribe({
      next: (res: any) => {
        if (round !== this.round || this.phase() !== 'playing') return;
        this.answers[q.id] = option;
        this.verdict.set(res);
        if (res.right) {
          this.score.update(n => n + 1);
          this.combo.update(n => n + 1);
          this.sound.play(this.combo() % 5 === 0 ? 'combo' : 'correct');
        } else {
          this.combo.set(0);
          this.sound.play('wrong');
        }
        if (this.mode() === 'lightning') this.nextTimer = setTimeout(() => this.next(), res.right ? 450 : 1200);
      },
      error: () => { if (round === this.round) { this.stop(); this.phase.set('error'); } }
    });
  }

  next() {
    if (!this.verdict()) return;
    if (this.current() === this.questions().length - 1) { this.finish(); return; }
    this.current.update(n => n + 1);
    this.picked.set('');
    this.verdict.set(null);
  }

  // 1 to 4 pick an answer, Enter goes on
  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (this.phase() !== 'playing' || this.mode() === 'match' || e.ctrlKey || e.metaKey || e.altKey) return;
    const option = this.question()?.options[Number(e.key) - 1];
    if (option) this.pick(option);
    else if (e.key === 'Enter' && this.mode() === 'practice' && this.verdict()) { e.preventDefault(); this.next(); }
  }

  // ====== CODE MATCH ======
  choose(side: 'code' | 'meaning', id: string) {
    if (this.miss() || this.matched().includes(id) || this.phase() !== 'playing') return;
    const chosen = side === 'code' ? this.chosenCode : this.chosenMeaning;
    chosen.set(chosen() === id ? '' : id);
    const code = this.chosenCode(), meaning = this.chosenMeaning();
    if (!code || !meaning) { this.sound.play('tap'); return; }

    if (code === meaning) {
      this.answers[code] = this.meanings().find(m => m.id === code)!.text;
      this.matched.update(list => [...list, code]);
      this.combo.update(n => n + 1);
      this.sound.play('correct');
      this.chosenCode.set(''); this.chosenMeaning.set('');
      if (this.matched().length === this.codes().length) this.nextTimer = setTimeout(() => this.finish(), 600);
    } else {
      this.miss.set(true);
      this.misses.update(n => n + 1);
      this.combo.set(0);
      this.sound.play('wrong');
      this.nextTimer = setTimeout(() => { this.miss.set(false); this.chosenCode.set(''); this.chosenMeaning.set(''); }, 500);
    }
  }

  // ====== RESULT ======
  private finish() {
    this.stop();
    this.seconds.set(Math.round((Date.now() - this.startedAt) / 1000));
    this.save();
  }

  save() {
    const round = this.round;
    this.phase.set('saving');
    this.api.finishPractice(this.mode(), this.answers).subscribe({
      next: (res: any) => {
        if (round !== this.round) return;
        if (!res.success) { this.phase.set('error'); return; }
        this.auth.patchUser(res.wallet);
        this.info.set({ rounds_left: res.rounds_left, best: res.best });
        this.result.set(res);
        this.phase.set('done');
        this.sound.play(res.passed ? 'complete' : 'fail');
      },
      error: () => { if (round === this.round) this.phase.set('error'); }
    });
  }

  /** After an error: send a finished round again, or start a new one */
  retry() {
    if (this.seconds() && Object.keys(this.answers).length) this.save();
    else this.start(this.mode());
  }
}
