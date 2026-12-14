/** Turns what someone typed in the words box into puzzle words, and says plainly what could not be used. */
import { isUnwelcome } from './filter.ts';
import { toLetters } from './v1/letters.ts';
import { MAX_LETTERS, MAX_TITLE, MAX_WORDS, MIN_LETTERS } from './v1/link.ts';

export interface Word {
  /** As typed, tidied: "Mary Ann". Shown in the list. */
  show: string;
  /** As it goes in the grid: "MARYANN". */
  letters: string;
}

export interface WordsResult {
  words: Word[];
  /** One plain sentence for each thing that could not be used. */
  problems: string[];
  /** Entries with a space inside that were kept as one word. */
  joined: string[];
}

const INVISIBLE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;

/** No hidden or direction-changing characters, no towers of accents, single spaces. */
const tidy = (text: string) =>
  text.normalize('NFC').replace(INVISIBLE, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim();

/** Keeps letters, accents and the marks names use; drops emoji and other symbols. */
const tidyWord = (text: string) =>
  tidy(text.replace(/[^\p{L}\p{M}\p{N}\s.'’&-]\p{M}*/gu, ''))
    .replace(/([.'’&-])\1+/g, '$1')
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/[^\p{L}\p{M}\p{N}]+$/u, '');

export function cleanTitle(text: string): string {
  return [...tidy(text)].slice(0, MAX_TITLE).join('').trim();
}

/**
 * With a comma or a line break in the text, only those separate words, so "Mary Ann, Jo" keeps Mary Ann together.
 * Without any, every space does.
 */
export function splitWords(text: string): string[] {
  const body = text.replace(/^[\s,;]+|[\s,;]+$/g, '');
  const parts = /[,;\n\u060c\u3001]/.test(body) ? body.split(/[,;\r\n\u060c\u3001]+/) : body.split(/\s+/);
  return parts.map((p) => p.trim()).filter(Boolean);
}

const quote = (text: string) => `“${[...text].length > 24 ? `${[...text].slice(0, 23).join('')}…` : text}”`;

/**
 * `typing`: the person is still in the box, so the last word may be half finished. Nothing is said about it yet
 * when it is too short or looks like a word that is not allowed.
 */
export function readWords(text: string, typing = false): WordsResult {
  const words: Word[] = [];
  const problems: string[] = [];
  const extra: string[] = [];
  const parts = splitWords(text);
  const unfinished = typing && !/[\s,;]$/.test(text) ? parts.length - 1 : -1;

  parts.forEach((part, i) => {
    const show = tidyWord(part);
    if (!show) {
      if (/[^\p{P}\s]/u.test(part)) problems.push(`Only letters can go in the grid, so ${part.slice(0, 12)} was left out.`);
      return;
    }
    const { letters, other } = toLetters(show);
    if (other) {
      problems.push(`${quote(show)} can’t go in yet. For now only Latin letters work (A to Z, with or without accents).`);
    } else if (/\p{N}/u.test(show)) {
      problems.push(`${quote(show)} has a number in it. Only letters can go in the grid, so write the number as a word.`);
    } else if (isUnwelcome(show)) {
      if (i !== unfinished) problems.push(`${quote(show)} can’t be used here. Please pick a different word.`);
    } else if (letters.length < MIN_LETTERS) {
      if (i !== unfinished) problems.push(`${quote(show)} is too short. A word needs at least ${MIN_LETTERS} letters.`);
    } else if (letters.length > MAX_LETTERS) {
      const tip = show.includes(' ') ? ' Put a comma between the words to split it up.' : '';
      problems.push(`${quote(show)} has ${letters.length} letters. The longest that fits is ${MAX_LETTERS}.${tip}`);
    } else if (words.some((w) => w.letters === letters)) {
      const first = words.find((w) => w.letters === letters)!;
      problems.push(
        first.show.toUpperCase() === show.toUpperCase()
          ? `${quote(show)} is there twice, so it goes in once.`
          : `${quote(first.show)} and ${quote(show)} have the same letters, so only ${quote(first.show)} goes in.`,
      );
    } else if (words.length >= MAX_WORDS) {
      extra.push(show);
    } else {
      words.push({ show, letters });
    }
  });
  if (extra.length > 0) {
    const named = extra.slice(0, 3).map(quote).join(', ');
    const more = extra.length > 3 ? ` and ${extra.length - 3} more` : '';
    problems.push(`A puzzle holds ${MAX_WORDS} words, so ${named}${more} did not fit.`);
  }
  return { words, problems, joined: words.filter((w) => w.show.includes(' ')).map((w) => w.show) };
}
