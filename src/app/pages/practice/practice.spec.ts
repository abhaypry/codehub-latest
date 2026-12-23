import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Api } from '../../services/api';
import { Practice } from './practice';

describe('Practice', () => {
  const done = { success: true, correct: 1, total: 1, passed: true, xp_earned: 10, gems_earned: 5, heart_earned: true, best: 0, new_best: false, rounds_left: 4, wallet: { xp: 105, gems: 120, hearts: 1 } };
  const api = { getPractice: vi.fn(), checkAnswer: vi.fn(), finishPractice: vi.fn() };
  let page: Practice;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('codehub_user', JSON.stringify({ id: 1, xp: 95, gems: 115, hearts: 0 }));
    vi.resetAllMocks();
    vi.useFakeTimers();
    api.getPractice.mockImplementation((mode?: string) => of(
      !mode ? { success: true, rounds_left: 5, best: 0 }
      : mode === 'match' ? { success: true, pairs: [{ id: 'C|0', code: 'int', meaning: 'Whole number' }, { id: 'C|1', code: 'char', meaning: 'One character' }] }
      : { success: true, questions: [{ id: 3, question: 'Q', option_a: 'A', option_b: 'B' }] }));
    api.finishPractice.mockReturnValue(of(done));
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: Api, useValue: api }] });
    page = TestBed.runInInjectionContext(() => new Practice());
  });
  afterEach(() => { page.ngOnDestroy(); vi.useRealTimers(); });

  it('grades a round on the server and saves the reward', () => {
    api.checkAnswer.mockReturnValue(of({ success: true, right: true, correct_option: 'b' }));
    page.start('practice');
    page.pick('b');
    page.pick('a'); // a second pick is ignored
    page.next();
    expect(api.finishPractice).toHaveBeenCalledWith('practice', { 3: 'b' });
    expect(page.phase()).toBe('done');
    expect(JSON.parse(localStorage.getItem('codehub_user')!)).toMatchObject({ hearts: 1, gems: 120, xp: 105 });
  });

  it('ends the lightning round after 60 seconds', () => {
    page.start('lightning');
    vi.advanceTimersByTime(59_000);
    expect(page.phase()).toBe('playing');
    vi.advanceTimersByTime(1_200);
    expect(page.phase()).toBe('done');
  });

  it('matches pairs and counts mistakes', () => {
    page.start('match');
    page.choose('code', 'C|0'); page.choose('meaning', 'C|1');
    vi.advanceTimersByTime(600);
    for (const id of ['C|0', 'C|1']) { page.choose('code', id); page.choose('meaning', id); }
    vi.advanceTimersByTime(700);
    expect(page.misses()).toBe(1);
    expect(api.finishPractice).toHaveBeenCalledWith('match', { 'C|0': 'Whole number', 'C|1': 'One character' });
  });

  it('can send a finished round again after an error', () => {
    api.checkAnswer.mockReturnValue(of({ success: true, right: true, correct_option: 'b' }));
    api.finishPractice.mockReturnValueOnce(throwError(() => new Error('down')));
    page.start('practice');
    vi.advanceTimersByTime(2000);
    page.pick('b'); page.next();
    expect(page.phase()).toBe('error');
    page.retry();
    expect(page.phase()).toBe('done');
    expect(api.finishPractice).toHaveBeenCalledTimes(2);
  });
});
