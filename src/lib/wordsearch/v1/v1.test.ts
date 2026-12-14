// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIRECTIONS, cellsOf, makePuzzle, type Level } from './generator.ts';
import { toLetters } from './letters.ts';
import { decodeLink, encodeLink, type LinkData } from './link.ts';
import { UNWANTED } from './unwanted.ts';

/**
 * Fixed links and the exact grids they must give, forever. If one of these fails, the code changed, not the test:
 * puzzles people already sent would look different. Put the code back (see the note in generator.ts).
 */
const FIXED: { data: LinkData; hash: string; grid: string[] }[] = [
  {
    data: { title: 'From Grandma', words: ['Rose', 'Jack', 'Christmas'], level: 'easy', seed: 1 },
    hash: 'v1.AAABe0xGcm9tIEdyYW5kbWEKUm9zZQpKYWNrCkNocmlzdG1hcw',
    grid: [
      'CORIYIL',
      'HDIDLAH',
      'RJACKSE',
      'IEAINFE',
      'SONRERI',
      'TSYERDG',
      'MIEDRND',
      'AEAOTEY',
      'SRIROSE',
    ],
  },
  {
    data: { title: '', words: ['Ann', 'Anna', 'Leon', 'Noel'], level: 'medium', seed: 4242 },
    hash: 'v1.ARCSv50KQW5uCkFubmEKTGVvbgpOb2Vs',
    grid: [
      'DTNAOPFT',
      'AYCOLNSK',
      'ROVAEAEU',
      'YBHNNLSE',
      'UPONESTR',
      'RCASTIYE',
      'SVPLEONR',
      'NISAGORE',
    ],
  },
  {
    data: { title: 'Für José', words: ['José', 'Müller', 'Mary Ann', 'O’Brien-Smith', 'Søren', 'Jo'], level: 'hard', seed: 65535 },
    hash: 'v1.Av__3-1Gw7xyIEpvc8OpCkpvc8OpCk3DvGxsZXIKTWFyeSBBbm4KT-KAmUJyaWVuLVNtaXRoClPDuHJlbgpKbw',
    grid: [
      'ONNEHMASO',
      'DSIFUOEPB',
      'POTLYMDAR',
      'SRLRJJAAI',
      'RESETORNE',
      'RNSDASRNN',
      'ADLSTESAS',
      'SRWOUSUYM',
      'VOCBUDNRI',
      'THPYGARAT',
      'KUEOAUTMH',
    ],
  },
  {
    data: { title: 'Long ones', words: ['Granddaughters', 'Christopher', 'Happy birthday'], level: 'easy', seed: 777 },
    hash: 'v1.AAMJCBlMb25nIG9uZXMKR3JhbmRkYXVnaHRlcnMKQ2hyaXN0b3BoZXIKSGFwcHkgYmlydGhkYXk',
    grid: [
      'GERHOSRTDP',
      'RNUAMBCURY',
      'ACHPASHNOR',
      'NANPAEROIB',
      'DAOYHOIIIU',
      'DODBSWSTWD',
      'AYOIETTFPT',
      'UEEROLOTEL',
      'GECTENPPHO',
      'HRSHWSHNPS',
      'TSNDCEERLD',
      'EFSARARRIR',
      'RITYNBISNF',
      'SERSLICTTS',
    ],
  },
];

const build = (data: LinkData) => makePuzzle(data.words.map((w) => toLetters(w).letters), data.level, data.seed);

for (const { data, hash, grid } of FIXED) {
  test(`v1 is frozen: ${data.words.join(', ')} (${data.level})`, () => {
    assert.equal(encodeLink(data), hash);
    assert.deepEqual(decodeLink(hash), data);
    const puzzle = build(decodeLink(`#${hash}`)!);
    assert.equal(puzzle.cols, grid[0].length);
    assert.equal(puzzle.rows, grid.length);
    assert.equal(puzzle.cells, grid.join(''));
  });
}

test('accents and special letters become plain letters', () => {
  const expected: Record<string, string> = {
    José: 'JOSE', Müller: 'MULLER', Zoë: 'ZOE', Søren: 'SOREN', Łukasz: 'LUKASZ', Weiß: 'WEISS', Æsa: 'AESA',
    'Nguyễn': 'NGUYEN', Þóra: 'THORA', Đorđe: 'DORDE', Işık: 'ISIK', "O'Brien": 'OBRIEN', 'Mary-Jane': 'MARYJANE',
    'St. John': 'STJOHN', Leilaʻa: 'LEILAA',
  };
  for (const [word, letters] of Object.entries(expected)) {
    assert.deepEqual(toLetters(word), { letters, other: '' }, word);
    assert.equal(toLetters(word.normalize('NFD')).letters, letters, `${word} in decomposed form`);
  }
  assert.notEqual(toLetters('Роза').other, '');
});

test('broken, cut-off and foreign hashes are refused', () => {
  const good = FIXED[0].hash;
  for (const bad of ['', '#', 'v1.', 'v2.AAAA', 'hello', good.slice(0, -1), good.slice(0, -6), `${good.slice(0, 12)}x${good.slice(13)}`, `v1.${'A'.repeat(9000)}`]) {
    assert.equal(decodeLink(bad), null, bad.slice(0, 40));
  }
  assert.deepEqual(decodeLink(`${good}&fbclid=abc`), FIXED[0].data, 'extra text after the code is ignored');
  assert.deepEqual(decodeLink(`${good}.`), FIXED[0].data);
});

test('a link never ends in a character that chat apps cut off', () => {
  for (const last of ['Aÿ', 'Aþ', 'Anna', 'José', 'Zoë']) {
    for (let seed = 0; seed < 300; seed++) {
      const data: LinkData = { title: 'x'.repeat(seed % 4), words: ['Rose', last], level: 'easy', seed };
      const hash = encodeLink(data);
      assert.match(hash, /^v1\.[A-Za-z0-9_-]*[A-Za-z0-9]$/);
      assert.deepEqual(decodeLink(hash), data);
    }
  }
});

test('every word is on the board, in an allowed direction, and filler spells nothing unwanted', () => {
  const lists = [
    'ANN ANNA',
    'LEON NOEL AIDAN NADIA EVE AVA BOB HANNAH',
    'JO AL ED TY BO DI CY LU VI AN EM IS IT AD UR',
    'CASSANDRA ESSEX DICKSON GRAPE COCKATOO TITUS',
    'GRANDDAUGHTERS HAPPYBIRTHDAY CHRISTOPHER BARTHOLOMEW ALEXANDER GRANDPARENTS CONGRATULATIONS',
    'AB',
  ].map((l) => l.split(' '));
  for (const words of lists) {
    for (const level of ['easy', 'medium', 'hard'] as Level[]) {
      for (let seed = 0; seed < 25; seed++) {
        const p = makePuzzle(words, level, seed);
        assert.match(p.cells, /^[A-Z]+$/);
        assert.equal(p.cells.length, p.cols * p.rows);
        const own = p.placed.map((at) => cellsOf(at, p.cols));
        p.placed.forEach((at, i) => {
          assert.equal(own[i].map((c) => p.cells[c]).join(''), words[i]);
          assert.ok(DIRECTIONS[level].includes(at.dir));
        });
        // A separate, simple scan: start at every cell and read in all 8 directions.
        for (const bad of UNWANTED) {
          for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) for (const dr of [-1, 0, 1]) for (const dc of [-1, 0, 1]) {
            if (!dr && !dc) continue;
            const cells: number[] = [];
            for (let k = 0; k < bad.length; k++) {
              const [y, x] = [r + dr * k, c + dc * k];
              if (y < 0 || x < 0 || y >= p.rows || x >= p.cols || p.cells[y * p.cols + x] !== bad[k]) break;
              cells.push(y * p.cols + x);
            }
            if (cells.length < bad.length) continue;
            assert.ok(own.some((o) => cells.every((x) => o.includes(x))), `${bad} in ${words} ${level} ${seed}`);
          }
        }
      }
    }
  }
});
