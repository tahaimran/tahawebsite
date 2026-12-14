/**
 * FROZEN: the puzzle generator of link format v1.
 *
 * A link holds the words, the level and a seed, not the grid. The grid is built again on the other person's
 * phone, so any change in this folder (random.ts, letters.ts, unwanted.ts, generator.ts, link.ts) would change
 * puzzles that people have already sent. Do not edit, tidy or "improve" it. To change how puzzles are made, copy
 * the folder to v2, give it the prefix "v2." and keep this one for the old links. v1.test.ts holds fixed grids
 * that fail if anything here moves.
 *
 * It started as a copy of the Word Search app's generator (apps/word-search/src/domain). Differences: the board may
 * be taller than it is wide (phones and paper are), it grows until every word fits, no word is ever dropped, and
 * words may contain each other (Ann and Anna).
 */
import { mulberry32, pick, shuffled, type Rng } from './random.ts';
import { UNWANTED } from './unwanted.ts';

export type Level = 'easy' | 'medium' | 'hard';
export type Direction = 'E' | 'S' | 'SE' | 'NE' | 'W' | 'N' | 'NW' | 'SW';

/** Row and column step of each direction (rows grow downward). */
export const STEP: Record<Direction, { dr: number; dc: number }> = {
  E: { dr: 0, dc: 1 },
  S: { dr: 1, dc: 0 },
  SE: { dr: 1, dc: 1 },
  NE: { dr: -1, dc: 1 },
  W: { dr: 0, dc: -1 },
  N: { dr: -1, dc: 0 },
  NW: { dr: -1, dc: -1 },
  SW: { dr: 1, dc: -1 },
};

export const DIRECTIONS: Record<Level, readonly Direction[]> = {
  easy: ['E', 'S'],
  medium: ['E', 'S', 'SE', 'NE'],
  hard: ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW'],
};

/** Smallest board, the width it stops at unless it gets very tall, and how full of words it may be. */
const SHAPE: Record<Level, { base: number; wide: number; full: number }> = {
  easy: { base: 7, wide: 10, full: 0.5 },
  medium: { base: 8, wide: 11, full: 0.52 },
  hard: { base: 9, wide: 12, full: 0.55 },
};

const TRIES_PER_SHAPE = 12;
const MAX_GROWTH = 80;

export interface Placed {
  word: string;
  row: number;
  col: number;
  dir: Direction;
}

export interface Puzzle {
  cols: number;
  rows: number;
  /** All letters, row after row. */
  cells: string;
  /** Where each word is, in the order the words were given. */
  placed: Placed[];
}

/** English letter frequencies (per mille), so the filler looks like real text. */
const WEIGHTS: readonly (readonly [string, number])[] = [
  ['A', 82], ['B', 15], ['C', 28], ['D', 43], ['E', 127], ['F', 22], ['G', 20], ['H', 61], ['I', 70], ['J', 2],
  ['K', 8], ['L', 40], ['M', 24], ['N', 67], ['O', 75], ['P', 19], ['Q', 1], ['R', 60], ['S', 63], ['T', 91],
  ['U', 28], ['V', 10], ['W', 24], ['X', 2], ['Y', 20], ['Z', 1],
];
const TOTAL = 1003;

function randomLetter(rng: Rng): string {
  let x = rng() * TOTAL;
  for (const [letter, weight] of WEIGHTS) {
    x -= weight;
    if (x < 0) return letter;
  }
  return 'E';
}

const backwards = (word: string) => [...word].reverse().join('');

/** The cell indexes a placed word covers, first letter first. */
export function cellsOf(p: Placed, cols: number): number[] {
  const { dr, dc } = STEP[p.dir];
  return Array.from({ length: p.word.length }, (_, i) => (p.row + dr * i) * cols + p.col + dc * i);
}

/** Every row, column and diagonal as a list of cell indexes. */
function linesOf(cols: number, rows: number): number[][] {
  const lines: number[][] = [];
  for (let r = 0; r < rows; r++) lines.push(Array.from({ length: cols }, (_, c) => r * cols + c));
  for (let c = 0; c < cols; c++) lines.push(Array.from({ length: rows }, (_, r) => r * cols + c));
  for (let start = -(rows - 1); start < cols; start++) {
    const line: number[] = [];
    for (let r = 0; r < rows; r++) if (r + start >= 0 && r + start < cols) line.push(r * cols + r + start);
    if (line.length > 1) lines.push(line);
  }
  for (let sum = 0; sum <= rows + cols - 2; sum++) {
    const line: number[] = [];
    for (let r = rows - 1; r >= 0; r--) if (sum - r >= 0 && sum - r < cols) line.push(r * cols + sum - r);
    if (line.length > 1) lines.push(line);
  }
  return lines;
}

/** Puts one word on the board, on at least one free cell, or returns null if there is no room for it. */
function place(
  cells: string[], cols: number, rows: number, word: string, dirs: readonly Direction[], rng: Rng, crossing: boolean,
): Placed | null {
  for (const dir of shuffled(rng, dirs)) {
    const { dr, dc } = STEP[dir];
    const spots: { row: number; col: number; shared: number }[] = [];
    for (let row = 0; row < rows; row++) {
      const endRow = row + dr * (word.length - 1);
      if (endRow < 0 || endRow >= rows) continue;
      for (let col = 0; col < cols; col++) {
        const endCol = col + dc * (word.length - 1);
        if (endCol < 0 || endCol >= cols) continue;
        let shared = 0;
        let fits = true;
        for (let i = 0; i < word.length; i++) {
          const there = cells[(row + dr * i) * cols + col + dc * i];
          if (there === '') continue;
          if (there !== word[i]) {
            fits = false;
            break;
          }
          shared++;
        }
        if (fits && shared < word.length) spots.push({ row, col, shared });
      }
    }
    if (spots.length === 0) continue;
    let best = pick(rng, spots);
    // Medium and Hard like words that cross: look at a few spots and keep the one that shares most letters.
    if (crossing) {
      for (let i = 0; i < 4; i++) {
        const other = pick(rng, spots);
        if (other.shared > best.shared) best = other;
      }
    }
    for (let i = 0; i < word.length; i++) cells[(best.row + dr * i) * cols + best.col + dc * i] = word[i];
    return { word, row: best.row, col: best.col, dir };
  }
  return null;
}

function attempt(words: readonly string[], level: Level, cols: number, rows: number, rng: Rng): Puzzle | null {
  const cells: string[] = Array(cols * rows).fill('');
  const placed: (Placed | null)[] = words.map(() => null);
  const longestFirst = words.map((_, i) => i).sort((a, b) => words[b].length - words[a].length || a - b);
  for (const i of longestFirst) {
    placed[i] = place(cells, cols, rows, words[i], DIRECTIONS[level], rng, level !== 'easy');
    if (!placed[i]) return null;
  }
  const done = placed as Placed[];

  const lines = linesOf(cols, rows);
  const watched = [...new Set([...words, ...UNWANTED])].map((word) => ({ word, back: backwards(word) }));

  // Words that cross may spell a listed or unwanted word by accident. Inside one word is fine (ANN in ANNA).
  const spans = done.map((p) => new Set(cellsOf(p, cols)));
  for (const line of lines) {
    const text = line.map((i) => cells[i] || '.').join('');
    for (const { word, back } of watched) {
      for (const probe of word === back ? [word] : [word, back]) {
        for (let at = text.indexOf(probe); at >= 0; at = text.indexOf(probe, at + 1)) {
          const span = line.slice(at, at + probe.length);
          if (!spans.some((s) => span.every((i) => s.has(i)))) return null;
        }
      }
    }
  }

  // Fill the free cells one by one, never finishing a listed or unwanted word.
  const linesAt: { line: number[]; at: number }[][] = cells.map(() => []);
  for (const line of lines) line.forEach((cell, at) => linesAt[cell].push({ line, at }));
  const spells = (cell: number): boolean =>
    linesAt[cell].some(({ line, at }) => {
      const text = line.map((i) => cells[i] || '.').join('');
      return watched.some(({ word, back }) => {
        const near = text.slice(Math.max(0, at - word.length + 1), at + word.length);
        return near.includes(word) || near.includes(back);
      });
    });
  for (let cell = 0; cell < cells.length; cell++) {
    if (cells[cell] !== '') continue;
    let ok = false;
    for (let t = 0; t < 40 && !ok; t++) {
      cells[cell] = randomLetter(rng);
      ok = !spells(cell);
    }
    if (!ok) return null;
  }
  return { cols, rows, cells: cells.join(''), placed: done };
}

/**
 * Builds the puzzle for a list of words (A to Z, 2 to 15 letters, no repeats). The same words in the same order with
 * the same level and seed always give the same puzzle. The board grows until every word is on it.
 */
export function makePuzzle(words: readonly string[], level: Level, seed: number): Puzzle {
  const { base, wide, full } = SHAPE[level];
  const longest = words.reduce((n, w) => Math.max(n, w.length), 0);
  const letters = words.reduce((n, w) => n + w.length, 0);
  const rng = mulberry32(seed);
  let rows = Math.max(base, longest);
  let cols = Math.max(base, Math.min(wide, Math.ceil(rows / 1.5)));
  const grow = () => {
    const tall = rows >= Math.ceil(cols * 1.3);
    if ((tall && cols < wide) || rows >= cols * 2) cols++;
    else rows++;
  };
  while (letters > cols * rows * full) grow();
  for (let n = 0; n < MAX_GROWTH; n++) {
    for (let t = 0; t < TRIES_PER_SHAPE; t++) {
      const puzzle = attempt(words, level, cols, rows, rng);
      if (puzzle) return puzzle;
    }
    grow();
  }
  throw new Error('No room for these words');
}
