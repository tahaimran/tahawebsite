/** Builds the board in the page. Everything people typed goes in as text, never as HTML. */
import type { Board } from './lines.ts';
import type { Puzzle } from './v1/generator.ts';

const SVG = 'http://www.w3.org/2000/svg';
/** Ring colours in styles/wordsearch.css. */
export const TONES = 6;

export function setShape(board: HTMLElement, { cols, rows }: Board, words: readonly string[]): void {
  board.style.setProperty('--cols', String(cols));
  board.style.setProperty('--rows', String(rows));
  // For the printed page: the word list is in 3 columns, or 2 when there are long words. The board gets the rest.
  const columns = words.some((w) => w.length > 12) ? 2 : 3;
  document.documentElement.style.setProperty('--list-cols', String(columns));
  document.documentElement.style.setProperty('--list-rows', String(Math.ceil(words.length / columns)));
  board.querySelector('.ws-rings')!.setAttribute('viewBox', `0 0 ${cols} ${rows}`);
}

/** A ring from one cell to another, drawn as two thick round lines: the edge and the lighter inside. */
export function ring(from: number, to: number, cols: number, tone: number | 'live'): SVGGElement {
  const g = document.createElementNS(SVG, 'g');
  g.setAttribute('class', 'ws-ring');
  g.dataset.tone = String(tone);
  for (const part of ['edge', 'fill']) {
    const line = document.createElementNS(SVG, 'line');
    line.setAttribute('class', part);
    line.setAttribute('x1', String((from % cols) + 0.5));
    line.setAttribute('y1', String(Math.floor(from / cols) + 0.5));
    line.setAttribute('x2', String((to % cols) + 0.5));
    line.setAttribute('y2', String(Math.floor(to / cols) + 0.5));
    g.append(line);
  }
  return g;
}

/** Plain letters for the preview and the print-out. */
export function drawLetters(cells: HTMLElement, puzzle: Puzzle): void {
  cells.replaceChildren(
    ...[...puzzle.cells].map((letter) => {
      const el = document.createElement('span');
      el.className = 'ws-cell';
      el.textContent = letter;
      return el;
    }),
  );
}

export const cellLabel = (puzzle: Puzzle, i: number): string =>
  `${puzzle.cells[i]}, row ${Math.floor(i / puzzle.cols) + 1}, column ${(i % puzzle.cols) + 1}`;

/** A button for each letter, in rows, for playing. Returns them in reading order. */
export function drawButtons(cells: HTMLElement, puzzle: Puzzle): HTMLButtonElement[] {
  const buttons: HTMLButtonElement[] = [];
  const rows = Array.from({ length: puzzle.rows }, (_, r) => {
    const row = document.createElement('div');
    row.className = 'ws-row';
    row.setAttribute('role', 'row');
    for (let c = 0; c < puzzle.cols; c++) {
      const i = r * puzzle.cols + c;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'ws-cell';
      el.setAttribute('role', 'gridcell');
      el.tabIndex = i === 0 ? 0 : -1;
      el.textContent = puzzle.cells[i];
      el.setAttribute('aria-label', cellLabel(puzzle, i));
      row.append(el);
      buttons.push(el);
    }
    return row;
  });
  cells.replaceChildren(...rows);
  return buttons;
}

/** The word list. `sub` is hidden text for screen readers ("found"), filled in later by the player. */
export function drawWords(list: HTMLElement, words: readonly string[]): HTMLLIElement[] {
  const items = words.map((word) => {
    const li = document.createElement('li');
    const text = document.createElement('span');
    text.className = 'ws-word';
    text.dir = 'auto';
    text.textContent = word;
    li.append(text);
    return li;
  });
  list.replaceChildren(...items);
  return items;
}

/** True when a listed word looks different in the grid (spaces, hyphens or accents). */
export const looksDifferent = (show: string, letters: string): boolean => show.toUpperCase() !== letters;
