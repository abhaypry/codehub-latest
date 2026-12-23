import { Component, HostListener, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../../services/auth';
import { Api } from '../../services/api';
import { Sound } from '../../services/sound';
import { Confetti } from '../../shared/confetti/confetti';
import { SoundToggle } from '../../shared/sound-toggle/sound-toggle';
import { NoHearts } from '../../shared/no-hearts/no-hearts';
import { ResultStats } from '../../shared/result-stats/result-stats';
import { shuffle } from '../../utils/shuffle';

/**
 * Quiz Page Component
 * Protected page (login required)
 * Shows multiple-choice quiz questions one at a time
 * - Deducts a heart if the quiz is failed (below 70%)
 * - Blocks quiz if 0 hearts
 * - Awards XP if quiz passed
 */
@Component({
  selector: 'app-quiz',
  imports: [CommonModule, RouterLink, Confetti, SoundToggle, NoHearts, ResultStats],
  templateUrl: './quiz.html',
  styleUrl: './quiz.css'
})
export class Quiz implements OnInit {
  // State (signals: Angular 21 is zoneless, so async state must notify the view itself)
  loading    = signal(false); // Loading quiz questions
  submitting = signal(false); // Submitting quiz (checking answers)
  noHearts   = signal(false); // User has 0 hearts → quiz blocked
  finished   = signal(false); // Quiz submitted, show results screen
  error      = signal(''); // Error message

  // Quiz data
  lessonId  = 0; // Which lesson this quiz is for
  current   = 0; // Currently displayed question index
  selected: string | null = null; // User's selected option for current question
  answered  = false; // User has selected an answer (move to next)

  questions = signal<any[]>([]); // All quiz questions
  verdict = signal<{ right: boolean; correct_option: string } | null>(null); // Feedback for the current answer
  checking = signal(false); // Waiting for that feedback
  combo = signal(0); // Right answers in a row
  seconds = 0;
  private startedAt = 0;
  answers: Record<number, string> = {}; // User's answers (question ID → selected option)

  review = signal<{ question: string; answer: string; right: boolean }[]>([]); // Shown with the results

  quizResult = signal({ passed: false, score: 0, correct: 0, total: 0, xpEarned: 0, gems: 0, totalXp: 0 }); // Results after submission

  constructor(public auth: Auth, private api: Api, private route: ActivatedRoute, private router: Router, private sound: Sound) {}

  /**
   * Initialize quiz
   * 1. Check if user has hearts (0 hearts = blocked)
   * 2. Get lesson ID from URL (/quiz/123)
   * 3. Load quiz questions from backend
   */
  ngOnInit() {
    this.lessonId = +this.route.snapshot.paramMap.get('id')! || 1;
    if (this.auth.getHearts() === 0) { this.tryRefill(); return; }
    this.loadQuestions();
  }

  // Out of hearts: the server refills them once per day
  private tryRefill() {
    this.loading.set(true);
    this.api.updateHearts(this.auth.getUser()?.id || 0, 'refill').subscribe({
      next: (res: any) => {
        this.loading.set(false);
        if (res.success && res.hearts > 0) {
          this.auth.setHearts(res.hearts);
          this.loadQuestions();
        } else {
          this.noHearts.set(true);
        }
      },
      error: () => { this.loading.set(false); this.noHearts.set(true); }
    });
  }

  // Fetch quiz questions for this lesson from backend
  private loadQuestions() {
    this.error.set('');
    this.loading.set(true);
    this.api.getQuiz(this.lessonId).subscribe({
      next: (res: any) => {
        this.loading.set(false);
        this.startedAt = Date.now();
        if (res.success) {
          // Mix the options, so the position never gives the answer away
          this.questions.set((res.questions || []).map((q: any) => ({
            ...q, options: shuffle(['a', 'b', 'c', 'd'].filter(o => q['option_' + o]))
          })));
        } else {
          this.error.set('Failed to load quiz');
        }
      },
      error: () => { this.loading.set(false); this.error.set('Cannot reach the server. Please try again.'); }
    });
  }

  // Current question being displayed
  get question()    { return this.questions()[this.current]; }
  // Quiz progress percentage (how many questions done)
  get progress()    { return this.questions().length ? ((this.current + 1) / this.questions().length) * 100 : 0; }
  // Array for hearts display: [true, true, false, false, false] for 2 hearts
  get heartsArray() { return Array(5).fill(0).map((_, i) => i < this.auth.getHearts()); }
  // Check if on last question
  get isLast()      { return this.current === this.questions().length - 1; }

  /**
   * User selected an answer option
   * 1. Save selection
   * 2. Mark as answered (can't change)
   * 3. Can now move to next question
   */
  select(opt: string) {
    if (this.answered) return;
    this.selected = opt;
    this.answers[this.question.id] = opt;
    this.answered = true;
    this.checkAnswer(this.question.id, opt);
  }

  // Right or wrong at once, like a game. Without a reply the quiz goes on; the server grades it at the end anyway
  private checkAnswer(questionId: number, opt: string) {
    this.checking.set(true);
    this.api.checkAnswer(questionId, opt).subscribe({
      next: (res: any) => {
        this.checking.set(false);
        if (!res.success) return;
        this.verdict.set(res);
        this.combo.update(n => res.right ? n + 1 : 0);
        this.sound.play(!res.right ? 'wrong' : this.combo() % 3 === 0 ? 'combo' : 'correct');
      },
      error: () => this.checking.set(false)
    });
  }

  // 1 to 4 pick an answer, Enter goes on
  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (!this.questions().length || this.finished() || this.submitting() || this.noHearts() || this.error() || e.ctrlKey || e.metaKey || e.altKey) return;
    const opt = this.question?.options?.[Number(e.key) - 1];
    if (opt) this.select(opt);
    else if (e.key === 'Enter' && this.answered && !this.checking()) { e.preventDefault(); this.next(); }
  }

  /**
   * Move to next question or submit quiz
   * - If not last: show next question
   * - If last: submit all answers and show results
   */
  next() {
    if (!this.isLast) {
      this.verdict.set(null);
      this.current++;
      this.selected = this.answers[this.question.id] || null;
      this.answered = !!this.selected;
    } else {
      this.submitQuiz();
    }
  }

  // Retry after an error: resubmit if the quiz was already answered, else reload it
  retry() {
    if (this.questions().length) this.submitQuiz();
    else this.loadQuestions();
  }

  // Take the quiz again from the first question
  restart() {
    this.current = 0;
    this.selected = null;
    this.answered = false;
    this.answers = {};
    this.verdict.set(null);
    this.combo.set(0);
    this.questions.set([]);
    this.finished.set(false);
    if (this.auth.getHearts() === 0) this.tryRefill();
    else this.loadQuestions();
  }

  resume() {
    this.noHearts.set(false);
    this.restart();
  }

  private submitQuiz() {
    this.seconds = Math.round((Date.now() - this.startedAt) / 1000);
    this.error.set('');
    this.submitting.set(true);
    const userId = this.auth.getUser()?.id || 0;
    this.api.validateQuiz(userId, this.lessonId, this.answers).subscribe({
      next: (res: any) => {
        this.submitting.set(false);
        if (res.success) {
          this.quizResult.set({
            passed:   res.passed,
            score:    res.score,
            correct:  res.correct,
            total:    res.total,
            xpEarned: res.xp_earned,
            gems:     res.gems_earned || 0,
            totalXp:  Number(res.user?.xp) || 0
          });
          this.review.set(!res.results ? [] : this.questions().map(q => ({
            question: q.question, answer: q['option_' + this.answers[q.id]], right: !!res.results[q.id]
          })));
          this.finished.set(true);
          this.sound.play(res.passed ? 'complete' : 'fail');
          if (res.user) {
            const stored = this.auth.getUser();
            if (stored) this.auth.updateUserCache({ ...stored, ...res.user });
          }
        } else {
          this.error.set(res.message || 'Quiz submission failed');
        }
      },
      error: () => { this.submitting.set(false); this.error.set('Could not submit your quiz. Please try again.'); }
    });
  }
}
