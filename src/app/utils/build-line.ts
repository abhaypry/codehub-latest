import { shuffle } from './shuffle';

const TOKEN = /"[^"]*"|'[^']*'|\d+(?:\.\d+)?f?|[A-Za-z_#][\w.]*|<<|>>|\+\+|--|[-+*/%=!<>]=|&&|\|\||\S/g;

export interface BuildLine { code: string; answer: string; tiles: string[]; }

/** Splits a line of code into the pieces the player puts in order. */
export const tokens = (line: string): string[] => line.match(TOKEN) ?? [];

/**
 * Makes a "build the line" exercise from code the lesson has shown: one line is blanked out and its pieces are mixed.
 * Lines whose pieces could also be right in another order (a + b) are left out. Returns null when no line fits.
 */
export function buildLine(codes: string[]): BuildLine | null {
  let best: BuildLine | null = null;
  for (const code of codes) {
    for (const raw of code.split('\n')) {
      const line = raw.trim().replace(/ {2,}/g, ' ');
      const parts = tokens(line);
      if (!line.endsWith(';') || line.includes('//') || line.length > 46) continue;
      if (parts.length < 4 || parts.length > 10 || / [+*&|]{1,2} |==/.test(line)) continue;
      if (best && parts.length < best.tiles.length) continue;
      best = { code: code.replace(raw.trim(), '_____'), answer: line, tiles: parts };
    }
  }
  return best && { ...best, tiles: shuffle(best.tiles) };
}
