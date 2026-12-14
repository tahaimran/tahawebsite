// FROZEN (link format v1). See the note at the top of generator.ts.
import type { Level } from './generator.ts';
import { toLetters } from './letters.ts';
import { fnv1a } from './random.ts';

/**
 * The part of a link after "#":  v1.<base64url of these bytes>
 *
 *   byte 0      level (0 easy, 1 medium, 2 hard)
 *   bytes 1-2   seed, big endian
 *   bytes 3-4   checksum: low 16 bits of FNV-1a over bytes 0-2 and the text, so a cut-off link is noticed
 *   the rest    UTF-8 text: the title, then each word as it was typed, with a line break between them
 */
export const PREFIX = 'v1.';
export const MAX_TITLE = 40;
export const MAX_WORDS = 15;
export const MIN_LETTERS = 2;
export const MAX_LETTERS = 15;
export const MAX_SEED = 0xffff;

const LEVELS: readonly Level[] = ['easy', 'medium', 'hard'];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** Far above what 15 words need; stops a giant hash from being worked on at all. */
const MAX_HASH = 4000;

export interface LinkData {
  title: string;
  /** Words as typed, accents and spaces included. */
  words: string[];
  level: Level;
  seed: number;
}

function toBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const left = bytes.length - i;
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += ALPHABET[n >> 18] + ALPHABET[(n >> 12) & 63];
    if (left > 1) out += ALPHABET[(n >> 6) & 63];
    if (left > 2) out += ALPHABET[n & 63];
  }
  return out;
}

function fromBase64Url(text: string): Uint8Array | null {
  if (text.length % 4 === 1) return null;
  const bytes: number[] = [];
  let bits = 0;
  let held = 0;
  for (const ch of text) {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) return null;
    bits = ((bits << 6) | v) & 0xffffff;
    held += 6;
    if (held >= 8) {
      held -= 8;
      bytes.push((bits >> held) & 255);
    }
  }
  return Uint8Array.from(bytes);
}

const checksum = (head: Uint8Array, text: Uint8Array): number => fnv1a([...head.subarray(0, 3), ...text]) & 0xffff;

/** The link's hash, without "#". */
export function encodeLink(data: LinkData): string {
  const pack = (text: Uint8Array): string => {
    const bytes = new Uint8Array(5 + text.length);
    bytes[0] = LEVELS.indexOf(data.level);
    bytes[1] = data.seed >> 8;
    bytes[2] = data.seed & 255;
    const sum = checksum(bytes, text);
    bytes[3] = sum >> 8;
    bytes[4] = sum & 255;
    bytes.set(text, 5);
    return PREFIX + toBase64Url(bytes);
  };
  const text = [data.title, ...data.words].join('\n');
  const hash = pack(new TextEncoder().encode(text));
  // Chat apps may leave a final "-" or "_" out of the link. A line break at the end gives another last letter.
  return /[-_]$/.test(hash) ? pack(new TextEncoder().encode(`${text}\n`)) : hash;
}

/** Reads a hash (with or without "#"). Null when it is not a whole, valid v1 puzzle. */
export function decodeLink(hash: string): LinkData | null {
  const code = /^#?v1\.([A-Za-z0-9_-]+)/.exec(hash)?.[1];
  if (!code || code.length > MAX_HASH) return null;
  const bytes = fromBase64Url(code);
  if (!bytes || bytes.length < 7) return null;
  const body = bytes.subarray(5);
  if (checksum(bytes, body) !== ((bytes[3] << 8) | bytes[4])) return null;
  const level = LEVELS[bytes[0]];
  if (!level) return null;
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(body);
  } catch {
    return null;
  }
  const [title, ...words] = text.replace(/\n$/, '').split('\n');
  if ([...title].length > MAX_TITLE || words.length < 1 || words.length > MAX_WORDS) return null;
  const seen = new Set<string>();
  for (const word of words) {
    const { letters, other } = toLetters(word);
    if (other || letters.length < MIN_LETTERS || letters.length > MAX_LETTERS || word.length > 60 || seen.has(letters)) return null;
    seen.add(letters);
  }
  return { title, words, level, seed: (bytes[1] << 8) | bytes[2] };
}
