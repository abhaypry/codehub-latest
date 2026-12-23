import { expect, it } from 'vitest';
import { CHAPTERS_BY_COURSE } from '../pages/lesson-learn/lesson-content';
import { buildLine, tokens } from './build-line';

it('blanks out one line and gives its pieces', () => {
  const step = buildLine(['int a = 5;\nprintf("Hi there");'])!;
  expect(step.answer).toBe('printf("Hi there");');
  expect(step.code).toBe('int a = 5;\n_____');
  expect([...step.tiles].sort()).toEqual(['"Hi there"', '(', ')', ';', 'printf']);
});

it('leaves out lines that are right in more than one order', () => {
  expect(buildLine(['x = a + b;', '// a comment;', 'return'])).toBeNull();
});

it('gives pieces that rebuild the answer in every lesson that has the exercise', () => {
  let count = 0;
  for (const chapter of Object.values(CHAPTERS_BY_COURSE).flat()) {
    const step = buildLine(chapter.steps.filter(s => s.type === 'show' || s.type === 'explain').map(s => s.code ?? ''));
    if (!step) continue;
    count++;
    expect(tokens(step.answer).join('')).toBe(step.answer.replace(/ (?=(?:[^"']|"[^"]*"|'[^']*')*$)/g, ''));
    expect([...step.tiles].sort()).toEqual(tokens(step.answer).sort());
    expect(step.code).toContain('_____');
  }
  expect(count).toBeGreaterThan(30);
});
