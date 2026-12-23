import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Api } from '../../services/api';
import { Quiz } from './quiz';

describe('Quiz', () => {
  const api = { getQuiz: vi.fn(), validateQuiz: vi.fn(), updateHearts: vi.fn(), checkAnswer: vi.fn() };

  beforeEach(() => {
    localStorage.clear();
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Api, useValue: api },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } } }
      ]
    });
  });

  // Regression: the page used to stay on "Loading quiz..." after the API replied
  it('shows the question once it arrives', async () => {
    const reply = new Subject<any>();
    api.getQuiz.mockReturnValue(reply);
    const fixture = TestBed.createComponent(Quiz);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Loading quiz');

    reply.next({ success: true, questions: [{ id: 1, question: 'What is a loop?', option_a: 'A' }] });
    await fixture.whenStable();
    expect(api.getQuiz).toHaveBeenCalledWith(7);
    expect(fixture.nativeElement.textContent).toContain('What is a loop?');
  });

  it('can retry after a server error', async () => {
    api.getQuiz.mockReturnValueOnce(throwError(() => new Error('down')));
    const fixture = TestBed.createComponent(Quiz);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Cannot reach the server');

    api.getQuiz.mockReturnValue(of({ success: true, questions: [{ id: 1, question: 'Back again?' }] }));
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Back again?');
  });

  it('starts the quiz after a daily refill', async () => {
    localStorage.setItem('codehub_user', JSON.stringify({ id: 1, hearts: 0 }));
    api.updateHearts.mockReturnValue(of({ success: true, hearts: 5 }));
    api.getQuiz.mockReturnValue(of({ success: true, questions: [{ id: 1, question: 'Refilled?' }] }));
    const fixture = TestBed.createComponent(Quiz);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Refilled?');
  });

  it('shows which answers were right and lets the user try again', async () => {
    const questions = [1, 2].map(id => ({ id, question: `Q${id}`, option_a: 'A', option_b: 'B' }));
    api.getQuiz.mockReturnValue(of({ success: true, questions }));
    api.checkAnswer.mockImplementation((id: number) => of({ success: true, right: id === 1, correct_option: id === 1 ? 'b' : 'a' }));
    api.validateQuiz.mockReturnValue(of({ success: true, passed: false, score: 50, correct: 1, total: 2, xp_earned: 0, results: { 1: true, 2: false } }));
    const fixture = TestBed.createComponent(Quiz);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    page.select('b');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.opt-correct').textContent).toContain('B');
    page.next();
    page.select('b');
    expect(page.verdict()?.right).toBe(false);
    page.next();
    await fixture.whenStable();
    expect(page.review().map(r => r.right)).toEqual([true, false]);

    [...fixture.nativeElement.querySelectorAll('button')].find((b: any) => b.textContent.includes('Try again')).click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Question 1 of 2');
  });

  it('blocks the quiz at zero hearts', async () => {
    api.updateHearts.mockReturnValue(of({ success: true, hearts: 0 }));
    localStorage.setItem('codehub_user', JSON.stringify({ id: 1, hearts: 0 }));
    const fixture = TestBed.createComponent(Quiz);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('out of hearts');
    expect(api.getQuiz).not.toHaveBeenCalled();
  });
});
