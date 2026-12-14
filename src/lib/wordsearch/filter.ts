/**
 * Words people may not put in a puzzle or its title. This list is checked when a puzzle is made and when a link is
 * opened, and may change at any time (unlike the frozen list in v1/unwanted.ts).
 * Real names stay allowed: Dick, Fanny, Randy, Gay, Cassandra.
 */
import { toLetters } from './v1/letters.ts';

/** Blocked when they are the whole word. */
const WHOLE = new Set(
  `ANAL ANUS ARSE ARSES ASS ASSES BASTARD BASTARDS BITCH BITCHES BITCHY BLOWJOB BOLLOCKS BONER BOOB BOOBS BUGGER
   BULLSHIT BUTTHOLE CHINK CLIT COCK COCKS COCKSUCKER COON COONS CRACKWHORE CRAP CUM CUMSHOT DILDO DIPSHIT DYKE FAG
   FAGS GANGBANG GOOK HANDJOB HITLER HOE HOES HORNY HORSESHIT JACKASS JERKOFF JIZZ KIKE KIKES KKK MOLEST NAZI NAZIS
   ORGY PAEDO PAKI PAKIS PEDO PENIS PISS PISSED PORN PORNO PRICK PUSSY RAPE RAPED RAPIST RAPISTS RETARD RETARDED SEX
   SEXY SHAG SHIT SHITHEAD SHITS SHITTY SLUT SLUTS SLUTTY SPAZ SPIC SPICS TIT TITS TITTIES TOSSER TRANNY TURD TURDS
   TWAT TWATS VAGINA WANK WANKER WANKERS WETBACK WHORE WHORES
   KILLYOURSELF KYS
   ARSCHLOCH CABRON CAZZO CONNARD FICK FICKEN FOTZE HURE HURENSOHN JODER KURWA MERDA MERDE MIERDA PENDEJO PUTA PUTAIN
   PUTE PUTO SALOPE SCHEISSE SCHLAMPE STRONZO`.split(/\s+/),
);

/** Blocked wherever they appear inside a word. */
const INSIDE = ['FUCK', 'FUKC', 'CUNT', 'NIGGER', 'NIGGA', 'FAGGOT', 'ASSHOLE', 'ARSEHOLE', 'MOTHERFUK'];
/** A town in England that the line above would catch. */
const FINE = new Set(['SCUNTHORPE']);

const LOOKALIKES: Record<string, string> = { '0': 'O', '1': 'I', '3': 'E', '4': 'A', '5': 'S', '7': 'T', '@': 'A', $: 'S', '!': 'I' };

const bad = (letters: string) => !FINE.has(letters) && (WHOLE.has(letters) || INSIDE.some((w) => letters.includes(w)));

/** True when a word or title should not be used. */
export function isUnwelcome(text: string): boolean {
  const plain = text.replace(/[013457@$!]/g, (ch) => LOOKALIKES[ch]);
  for (const version of [text, plain]) {
    const parts = version
      .split(/[^\p{L}\p{M}'’*]+/u)
      .map((part) => toLetters(part).letters)
      .filter(Boolean);
    if (parts.some(bad)) return true;
    // Spelled with gaps: "f u c k".
    if (parts.length > 2 && parts.every((part) => part.length === 1) && bad(parts.join(''))) return true;
  }
  return false;
}
