import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

// Order of the pages in the menu, then the ones that open from the profile: going down slides one way, going up the other
const MENU = ['learn', 'leaderboard', 'quests', 'courses', 'profile', 'practice', 'shop'];

export type PageMove = 'enter' | 'leave' | 'next' | 'back' | 'fade';

/** Which animation fits a page change: lessons and quizzes rise up like a game, menu pages slide. */
export function pageMove(from: string, to: string): PageMove {
  const game = (path: string) => path.startsWith('lessons/');
  if (game(from) !== game(to)) return game(to) ? 'enter' : 'leave';
  const a = MENU.indexOf(from), b = MENU.indexOf(to);
  return a < 0 || b < 0 || a === b ? 'fade' : a < b ? 'next' : 'back';
}

const path = (route: ActivatedRouteSnapshot) => route.firstChild?.routeConfig?.path ?? '';

/** Marks the page with the kind of move; the animations are in styles.css. */
export function pageTransition({ transition, from, to }: ViewTransitionInfo): void {
  const root = document.documentElement, move = pageMove(path(from), path(to));
  root.dataset['move'] = move;
  // A second click skips the running animation, which is fine
  transition.ready.catch(() => {});
  transition.finished.catch(() => {}).then(() => { if (root.dataset['move'] === move) delete root.dataset['move']; });
}
