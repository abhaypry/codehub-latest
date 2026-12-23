import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../../services/auth';
import { Api } from '../../services/api';
import { Sound } from '../../services/sound';
import { Confetti } from '../../shared/confetti/confetti';
import { SoundToggle } from '../../shared/sound-toggle/sound-toggle';
import { NoHearts } from '../../shared/no-hearts/no-hearts';
import { ResultStats } from '../../shared/result-stats/result-stats';
import { buildLine } from '../../utils/build-line';
import { shuffle } from '../../utils/shuffle';
import { CHAPTERS_BY_COURSE } from './lesson-content';

export type StepType = 'show' | 'explain' | 'tap' | 'mcq' | 'fill' | 'rule' | 'error_fix' | 'build' | 'final';

export interface Opt  { text: string; correct: boolean; }
export interface Step {
  type: StepType;
  title?:     string;
  code?:      string;
  label?:     string;
  points?:    string[];
  question?:  string;
  options?:   Opt[];
  blank?:     string;
  answer?:    string;
  accept?:    string[]; // Other correct answers
  rule?:      string;
  tiles?:     string[]; // Pieces of the answer, for 'build'
  brokenCode?: string;
  task?:      string;
}
export interface Chapter {
  chapterNum: number;
  title: string;
  goal:  string;
  icon:  string;
  color: string;
  steps: Step[];
}


/**
 * Lesson Learn / Interactive Lesson Component
 * Protected page (login required)
 * Shows lesson content with interactive steps:
 * - Learn: show code/theory
 * - Understand: read explanation
 * - Tap: click correct answer
 * - MCQ: multiple choice question
 * - Fill: fill-in-the-blank code
 * - Rule: learn coding rule
 * - Error Fix: fix broken code
 * - Build: put the pieces of a line in order
 * - Final: challenge question
 * Steps answered wrong come back at the end
 *
 * Hearts deducted for wrong answers
 * XP awarded on completion
 */
@Component({
  selector: 'app-lesson-learn',
  imports: [CommonModule, FormsModule, RouterLink, Confetti, SoundToggle, NoHearts, ResultStats],
  templateUrl: './lesson-learn.html',
  styleUrl:    './lesson-learn.css'
})
export class LessonLearn implements OnInit, OnDestroy {
  // Lesson data
  lessonId = 0; // Which lesson user is in
  courseId = 0; // Which course this lesson belongs to
  chapter: Chapter | null = null; // Current chapter/lesson content

  // Step navigation
  stepIndex = 0; // Currently displayed step in chapter
  answered = false; // User answered current step (can't change)
  selectedIdx: number | null = null; // Which option user selected
  isCorrect = false; // Is selected answer correct?

  // Fill-in-blank answer
  fillInput = ''; // User's text input
  fillChecked = false; // User clicked "Check"
  fillCorrect = false; // Is user's answer correct?

  // Build the line: positions of the used tiles, in order
  built: number[] = [];

  // Game score of this lesson
  combo = 0; // Right answers in a row
  rightCount = 0;
  wrongCount = 0;
  gemsEarned = 0;
  totalXp = 0;
  seconds = 0;
  private startedAt = Date.now();

  // Quiz completion
  noHearts = false; // User has 0 hearts → lesson blocked
  finished = false; // Lesson completed → show results
  xpEarned = 0; // XP awarded for completing lesson
  saving = false; // Saving the finished lesson
  saveFailed = false; // Lesson could not be saved → offer a retry

  // UI effects
  shakingIdx: number | null = null; // Shake animation for wrong answer
  showGuidebook = false; // Show lesson guide/hints

  constructor(public auth: Auth, private api: Api,
              private route: ActivatedRoute, private router: Router,
              private cdr: ChangeDetectorRef, private sound: Sound) {}

  private destroyed = false;
  ngOnDestroy() { this.destroyed = true; }

  ngOnInit() {
    if (this.auth.getHearts() === 0) { this.tryRefill(); return; }
    this.loadChapter();
  }

  // Out of hearts: the server refills them once per day
  private tryRefill() {
    this.noHearts = true;
    this.api.updateHearts(this.auth.getUser()?.id || 0, 'refill').subscribe({
      next: (res: any) => {
        if (res.success && res.hearts > 0) {
          this.auth.setHearts(res.hearts);
          this.noHearts = false;
          this.loadChapter();
          this.cdr.detectChanges();
        }
      },
      error: () => {}
    });
  }

  private loadChapter() {
    this.lessonId = +this.route.snapshot.paramMap.get('id')! || 1;
    this.courseId = +this.route.snapshot.queryParamMap.get('course_id')! || Math.ceil(this.lessonId / 10); // 10 lessons per course
    const courseId = this.courseId;
    const orderNum = +this.route.snapshot.queryParamMap.get('order')! || 0;
    const chapters = CHAPTERS_BY_COURSE[courseId] ?? CHAPTERS_BY_COURSE[1];
    // Use order_num from DB (1-based) if available; fall back to lessonId-based index
    const idx = orderNum > 0
      ? Math.max(0, Math.min(orderNum - 1, chapters.length - 1))
      : Math.max(0, (this.lessonId - 1) % 10);
    // Mix the options, so the position never gives the answer away
    const steps = chapters[idx].steps.map(s => s.options ? { ...s, options: shuffle(s.options) } : s);
    // Add a "build the line" step with code this chapter has shown, before the final challenge
    const line = buildLine(steps.filter(s => s.type === 'show' || s.type === 'explain').map(s => s.code || ''));
    if (line) this.insertBeforeFinal(steps, { type: 'build', title: 'Build the missing line', ...line });
    this.chapter = { ...chapters[idx], steps };
    this.startedAt = Date.now();
  }

  private insertBeforeFinal(steps: Step[], step: Step) {
    const last = steps.length - 1;
    steps.splice(steps[last]?.type === 'final' && last > this.stepIndex ? last : steps.length, 0, step);
  }

  // After a refill: go on where the lesson stopped, or start it
  resume() {
    this.noHearts = false;
    if (this.chapter) this.next();
    else this.loadChapter();
  }

  // ── Getters ────────────────────────────────────────────────────────
  get step(): Step        { return this.chapter!.steps[this.stepIndex]; }
  get isLast(): boolean   { return this.stepIndex === this.chapter!.steps.length - 1; }
  get progress(): number  {
    return ((this.stepIndex + 1) / this.chapter!.steps.length) * 100;
  }
  get heartsArr(): boolean[] {
    return Array(5).fill(0).map((_, i) => i < this.auth.getHearts());
  }
  get stepLabel(): string {
    const map: Record<StepType, string> = {
      show: 'LEARN', explain: 'UNDERSTAND', tap: 'TAP THE ANSWER',
      mcq: 'CHOOSE ONE', fill: 'FILL IN THE BLANK', rule: 'RULE',
      error_fix: 'FIX THE ERROR', build: 'BUILD THE CODE', final: 'CHALLENGE'
    };
    return map[this.step.type] || '';
  }
  get isPassive(): boolean {
    return ['show', 'explain', 'rule', 'final'].includes(this.step.type);
  }
  get praise(): string { return ['Correct!', 'Nicely done!', 'Great job!', 'Awesome!'][this.rightCount % 4]; }
  get accuracy(): number | null {
    const total = this.rightCount + this.wrongCount;
    return total ? Math.round((this.rightCount / total) * 100) : null;
  }
  get canContinue(): boolean {
    const t = this.step.type;
    if (this.isPassive) return true;
    if (['tap', 'mcq', 'error_fix', 'build'].includes(t)) return this.answered;
    if (t === 'fill') return this.fillChecked;
    return false;
  }

  // ── Option select (tap / mcq / error_fix) ─────────────────────────
  select(i: number) {
    if (this.answered) return;
    this.selectedIdx = i;
    this.answered    = true;
    this.isCorrect   = !!this.step.options?.[i]?.correct;

    this.scoreAnswer(this.isCorrect);
    if (!this.isCorrect) {
      this.shakingIdx = i;
      setTimeout(() => { this.shakingIdx = null; this.refresh(); }, 500);
      this.repeatLater();
    }
  }

  // Sound, combo and hearts for one answer
  private scoreAnswer(right: boolean) {
    if (right) {
      this.rightCount++;
      this.combo++;
      this.sound.play(this.combo % 3 === 0 ? 'combo' : 'correct');
    } else {
      this.wrongCount++;
      this.combo = 0;
      this.sound.play('wrong');
      this.loseHeart();
    }
  }

  // A question answered wrong comes back once the others are done
  private repeatLater() {
    const s = this.step;
    this.insertBeforeFinal(this.chapter!.steps, {
      ...s, ...(s.options && { options: shuffle(s.options) }), ...(s.tiles && { tiles: shuffle(s.tiles) })
    });
  }

  // ── Build the line ────────────────────────────────────────────────
  addTile(i: number) {
    if (this.answered || this.built.includes(i)) return;
    this.built = [...this.built, i];
    this.sound.play('tap');
  }

  removeTile(i: number) {
    if (this.answered) return;
    this.built = this.built.filter(b => b !== i);
    this.sound.play('tap');
  }

  checkBuild() {
    if (this.answered || this.built.length !== this.step.tiles!.length) return;
    this.answered = true;
    const clean = (s: string) => s.replace(/\s+/g, '');
    this.isCorrect = clean(this.built.map(i => this.step.tiles![i]).join('')) === clean(this.step.answer!);
    this.scoreAnswer(this.isCorrect);
    if (!this.isCorrect) this.repeatLater();
  }

  optClass(i: number): string {
    if (!this.answered) return '';
    const opt = this.step.options?.[i];
    if (opt?.correct) return 'opt-correct';
    if (i === this.selectedIdx && !opt?.correct) return 'opt-wrong';
    return '';
  }

  tapClass(i: number): string {
    if (!this.answered) return '';
    const opt = this.step.options?.[i];
    if (opt?.correct) return 'tap-correct';
    if (i === this.selectedIdx && !opt?.correct) return 'tap-wrong';
    return '';
  }

  // ── Fill ──────────────────────────────────────────────────────────
  checkFill() {
    if (this.fillChecked) return;
    this.fillChecked = true;
    // Code is case-sensitive; spaces and the kind of quotes do not matter
    const clean = (s: string) => s.replace(/\s+/g, '').replace(/['‘’“”]/g, '"');
    this.fillCorrect = [this.step.answer || '', ...(this.step.accept || [])].some(a => clean(a) === clean(this.fillInput));
    this.scoreAnswer(this.fillCorrect);
  }

  retryFill() {
    this.fillChecked = false;
    this.fillInput   = '';
  }

  // ── Navigation ────────────────────────────────────────────────────
  next() {
    if (!this.canContinue) return;
    // The last heart is gone: this step may be finished, but not the next one
    if (!this.isLast && this.auth.getHearts() === 0) { this.noHearts = true; return; }
    if (this.isLast) {
      this.completeLesson();
    } else {
      this.stepIndex++;
      this.answered    = false;
      this.built       = [];
      this.selectedIdx = null;
      this.isCorrect   = false;
      this.fillInput   = '';
      this.fillChecked = false;
      this.fillCorrect = false;
    }
  }

  completeLesson() {
    const userId = this.auth.getUser()?.id;
    if (!userId || this.saving) return;
    if (!this.finished) this.seconds = Math.round((Date.now() - this.startedAt) / 1000);
    this.finished   = true;
    this.saving     = true;
    this.saveFailed = false;

    this.api.saveProgress(userId, this.lessonId).subscribe({
      next: (res: any) => {
        this.saving = false;
        if (res.success) {
          this.xpEarned = res.xp_earned;
          this.gemsEarned = res.gems_earned || 0;
          this.totalXp = res.total_xp;
          this.auth.patchUser({ ...res.wallet, xp: res.total_xp });
          this.markLessonDone(userId);
          this.sound.play('complete');
        } else {
          this.saveFailed = true;
        }
        this.refresh();
      },
      error: () => { this.saving = false; this.saveFailed = true; this.refresh(); }
    });
  }

  // Update this course's cached lessons so the dashboard shows the new state at once
  private markLessonDone(userId: number) {
    const cacheKey = 'lessons_' + this.courseId + '_' + userId;
    const cached = this.auth.getCache(cacheKey);
    if (!cached?.length) return;
    let activeFound = false;
    this.auth.setCache(cacheKey, cached.map((l: any) => {
      if (Number(l.id) === this.lessonId || Number(l.completed) === 1) return { ...l, completed: 1, state: 'done' };
      if (activeFound) return { ...l, state: 'locked' };
      activeFound = true;
      return { ...l, state: 'active' };
    }));
  }

  // Update the view, unless the user already left the page
  private refresh() {
    if (!this.destroyed) this.cdr.detectChanges();
  }

  private loseHeart() {
    const userId = this.auth.getUser()?.id;
    if (!userId || this.auth.isPro()) return;
    this.auth.decrementHearts();
    this.api.deductHearts(userId).subscribe({
      next: (res: any) => { if (res.success) { this.auth.setHearts(res.hearts); this.refresh(); } },
      error: () => {}
    });
  }
}
