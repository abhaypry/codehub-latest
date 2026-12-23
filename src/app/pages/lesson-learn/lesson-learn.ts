import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../../services/auth';
import { Api } from '../../services/api';
import { Sound } from '../../services/sound';
import { Confetti } from '../../shared/confetti/confetti';
import { SoundToggle } from '../../shared/sound-toggle/sound-toggle';
import { shuffle } from '../../utils/shuffle';
import { CHAPTERS_BY_COURSE } from './lesson-content';

export type StepType = 'show' | 'explain' | 'tap' | 'mcq' | 'fill' | 'rule' | 'error_fix' | 'final';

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
 * - Final: challenge question
 *
 * Hearts deducted for wrong answers
 * XP awarded on completion
 */
@Component({
  selector: 'app-lesson-learn',
  imports: [CommonModule, FormsModule, RouterLink, Confetti, SoundToggle],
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
    this.chapter = { ...chapters[idx], steps };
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
      error_fix: 'FIX THE ERROR', final: 'CHALLENGE'
    };
    return map[this.step.type] || '';
  }
  get isPassive(): boolean {
    return ['show', 'explain', 'rule', 'final'].includes(this.step.type);
  }
  get canContinue(): boolean {
    const t = this.step.type;
    if (this.isPassive) return true;
    if (['tap', 'mcq', 'error_fix'].includes(t)) return this.answered;
    if (t === 'fill') return this.fillChecked;
    return false;
  }

  // ── Option select (tap / mcq / error_fix) ─────────────────────────
  select(i: number) {
    if (this.answered) return;
    this.selectedIdx = i;
    this.answered    = true;
    this.isCorrect   = !!this.step.options?.[i]?.correct;

    this.sound.play(this.isCorrect ? 'correct' : 'wrong');
    if (!this.isCorrect) {
      this.shakingIdx = i;
      setTimeout(() => { this.shakingIdx = null; this.refresh(); }, 500);
      this.loseHeart();
    }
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
    this.sound.play(this.fillCorrect ? 'correct' : 'wrong');
    if (!this.fillCorrect) this.loseHeart();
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
    this.finished   = true;
    this.saving     = true;
    this.saveFailed = false;

    this.api.saveProgress(userId, this.lessonId).subscribe({
      next: (res: any) => {
        this.saving = false;
        if (res.success) {
          this.xpEarned = res.xp_earned;
          this.auth.updateXP(res.total_xp);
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
