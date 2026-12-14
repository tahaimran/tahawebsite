// FROZEN (link format v1). See the note at the top of generator.ts.

/** Latin letters that Unicode does not split into a base letter and an accent. */
const SPECIAL: Record<string, string> = {
  Æ: 'AE', Œ: 'OE', Ø: 'O', Đ: 'D', Ð: 'D', Ɖ: 'D', Þ: 'TH', Ł: 'L', ẞ: 'SS', ß: 'SS', Ħ: 'H', Ŋ: 'NG', Ŧ: 'T',
  ĸ: 'K', Ə: 'E', Ɛ: 'E', Ɔ: 'O', Ɓ: 'B', Ɗ: 'D', Ƙ: 'K', Ƴ: 'Y', Ɩ: 'I', Ʋ: 'V', Ɲ: 'N',
};

/** Letter-like marks that names use as an apostrophe (Hawaiian okina and friends). */
const APOSTROPHES = /[ʹ-ʿˈ]/gu;

export interface Letters {
  /** What goes in the grid: A to Z only. */
  letters: string;
  /** Letters that have no A to Z form (other scripts). Empty for a word that works. */
  other: string;
}

/** "José" becomes JOSE, "Müller" MULLER, "O’Brien-Smith" OBRIENSMITH. */
export function toLetters(word: string): Letters {
  const flat = word.normalize('NFKD').replace(/\p{M}/gu, '').replace(APOSTROPHES, '').toUpperCase();
  let letters = '';
  let other = '';
  for (const ch of flat) {
    if (ch >= 'A' && ch <= 'Z') letters += ch;
    else if (SPECIAL[ch]) letters += SPECIAL[ch];
    else if (/\p{L}/u.test(ch)) other += ch;
  }
  return { letters, other };
}
