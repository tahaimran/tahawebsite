/** Straight lines on the board: which cells a tap, a drag or a keyboard selection covers. */
import { STEP, type Direction, type Level } from './v1/generator.ts';

export interface Board {
  cols: number;
  rows: number;
}

/** Cell indexes from `a` to `b` when they share a row, a column or a diagonal, else null. */
export function lineBetween(a: number, b: number, { cols }: Board): number[] | null {
  const down = Math.floor(b / cols) - Math.floor(a / cols);
  const across = (b % cols) - (a % cols);
  if (down !== 0 && across !== 0 && Math.abs(down) !== Math.abs(across)) return null;
  const steps = Math.max(Math.abs(down), Math.abs(across));
  const step = Math.sign(down) * cols + Math.sign(across);
  return Array.from({ length: steps + 1 }, (_, i) => a + step * i);
}

/** Where a finger may go. Both ways along every line the level uses, so starting at the last letter works too. */
const WAYS: Record<Level, readonly Direction[]> = {
  easy: ['E', 'S', 'W', 'N'],
  medium: ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW'],
  hard: ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW'],
};

/**
 * The cell a drag has reached. The finger does not have to stay exactly on the line: it is pulled to the nearest
 * allowed direction. `x` and `y` are in cells from the board's top left corner.
 */
export function dragEnd(start: number, x: number, y: number, level: Level, { cols, rows }: Board): number {
  const row = Math.floor(start / cols);
  const col = start % cols;
  const dx = x - (col + 0.5);
  const dy = y - (row + 0.5);
  if (Math.hypot(dx, dy) < 0.4) return start;
  let best: Direction = 'E';
  let bestFit = -Infinity;
  for (const way of WAYS[level]) {
    const { dr, dc } = STEP[way];
    const fit = (dx * dc + dy * dr) / Math.hypot(dr, dc);
    if (fit > bestFit) {
      bestFit = fit;
      best = way;
    }
  }
  const { dr, dc } = STEP[best];
  let n = Math.max(0, Math.round(bestFit / Math.hypot(dr, dc)));
  while (n > 0 && (row + dr * n < 0 || row + dr * n >= rows || col + dc * n < 0 || col + dc * n >= cols)) n--;
  return (row + dr * n) * cols + col + dc * n;
}
