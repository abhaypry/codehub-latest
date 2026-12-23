import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Api } from '../../services/api';
import { CHAPTERS_BY_COURSE } from './lesson-content';
import { LessonLearn } from './lesson-learn';

describe('LessonLearn', () => {
  const api = { saveProgress: vi.fn(), deductHearts: vi.fn(), updateHearts: vi.fn() };

  beforeEach(() => {
    localStorage.clear();
    vi.resetAllMocks();
    const params = { paramMap: convertToParamMap({ id: '7' }), queryParamMap: convertToParamMap({ course_id: '1', order: '1' }) };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: Api, useValue: api }, { provide: ActivatedRoute, useValue: { snapshot: params } }]
    });
  });

  const login = (extra = {}) => localStorage.setItem('codehub_user', JSON.stringify({ id: 1, hearts: 1, xp: 0, ...extra }));

  // Opens the lesson at its first question and picks a wrong answer
  const answerWrong = () => {
    const page = TestBed.createComponent(LessonLearn).componentInstance;
    page.ngOnInit();
    page.stepIndex = page.chapter!.steps.findIndex(s => s.options);
    page.select(page.step.options!.findIndex(o => !o.correct));
    return page;
  };

  it('stops the lesson when the last heart is lost', () => {
    login();
    api.deductHearts.mockReturnValue(of({ success: true, hearts: 0 }));
    const page = answerWrong();
    page.next();
    expect(page.noHearts).toBe(true);
  });

  it('never takes hearts from Pro users', () => {
    login({ pro_until: new Date(Date.now() + 60_000).toISOString() });
    const page = answerWrong();
    page.next();
    expect(api.deductHearts).not.toHaveBeenCalled();
    expect(page.noHearts).toBe(false);
  });

  it('offers a retry when progress is not saved, then links to the quiz', async () => {
    login();
    api.saveProgress.mockReturnValueOnce(throwError(() => new Error('down')));
    const fixture = TestBed.createComponent(LessonLearn);
    await fixture.whenStable();
    fixture.componentInstance.completeLesson();
    expect(fixture.nativeElement.textContent).toContain('Could not save');

    api.saveProgress.mockReturnValue(of({ success: true, xp_earned: 15, total_xp: 15 }));
    fixture.componentInstance.completeLesson();
    expect(fixture.nativeElement.textContent).toContain('+15 XP');
    expect(fixture.nativeElement.querySelector('a[href="/lessons/7/quiz"]')).toBeTruthy();
  });

  it('accepts other correct answers but stays case-sensitive', () => {
    api.deductHearts.mockReturnValue(of({ success: true, hearts: 1 }));
    login();
    const page = TestBed.createComponent(LessonLearn).componentInstance;
    page.ngOnInit();
    page.chapter = { ...page.chapter!, steps: [{ type: 'fill', blank: '___ b = 3.14;', answer: 'float', accept: ['double'] }] };
    page.stepIndex = 0;
    const check = (text: string) => { page.fillInput = text; page.fillChecked = false; page.checkFill(); return page.fillCorrect; };
    expect([' float ', 'double', 'Float', 'int'].map(check)).toEqual([true, true, false, false]);
  });

  it('brings a wrong answer back before the end', () => {
    login({ hearts: 5 });
    api.deductHearts.mockReturnValue(of({ success: true, hearts: 4 }));
    const page = TestBed.createComponent(LessonLearn).componentInstance;
    page.ngOnInit();
    const before = page.chapter!.steps.length;
    page.stepIndex = page.chapter!.steps.findIndex(s => s.options);
    const question = page.step.question;
    page.select(page.step.options!.findIndex(o => !o.correct));
    const steps = page.chapter!.steps;
    expect(steps.length).toBe(before + 1);
    expect(steps.at(-1)!.type).toBe('final');
    expect(steps.at(-2)!.question).toBe(question);
  });

  it('checks the order of the pieces in a build step', () => {
    login({ hearts: 5 });
    const page = TestBed.createComponent(LessonLearn).componentInstance;
    page.ngOnInit();
    page.chapter = { ...page.chapter!, steps: [{ type: 'build', answer: 'int x = 5;', tiles: ['5', 'int', ';', '=', 'x'] }, { type: 'final' }] };
    page.stepIndex = 0;
    page.checkBuild(); // not all pieces used yet
    expect(page.answered).toBe(false);
    [1, 4, 3, 0, 2].forEach(i => page.addTile(i));
    page.checkBuild();
    expect(page.isCorrect).toBe(true);
    expect(page.combo).toBe(1);
  });

  // Regression: the quizzes follow the database titles, the chapters did not
  it('teaches the topic of the lesson in every course', () => {
    const topics = [/output/i, /structure/i, /variable/i, /type/i, /input|scanner/i, /operator/i, /if/i, /loop/i, /array/i, /function|method/i];
    for (const course of [2, 3, 4]) {
      topics.forEach((topic, i) => expect(CHAPTERS_BY_COURSE[course][i].title).toMatch(topic));
    }
  });
});
