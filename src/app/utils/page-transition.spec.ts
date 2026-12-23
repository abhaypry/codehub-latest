import { expect, it } from 'vitest';
import { pageMove } from './page-transition';

it('picks the animation that fits the page change', () => {
  expect(pageMove('learn', 'lessons/:id/learn')).toBe('enter');
  expect(pageMove('lessons/:id/learn', 'lessons/:id/quiz')).toBe('fade');
  expect(pageMove('lessons/:id/quiz', 'learn')).toBe('leave');
  expect(pageMove('learn', 'shop')).toBe('next');
  expect(pageMove('shop', 'practice')).toBe('back');
  expect(pageMove('', 'login')).toBe('fade');
});
