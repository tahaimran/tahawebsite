// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isUnwelcome } from './filter.ts';
import { starts } from './starts.ts';
import { cleanTitle, readWords, splitWords } from './words.ts';

const letters = (text: string) => readWords(text).words.map((w) => w.letters);

test('commas, line breaks or spaces separate words', () => {
  assert.deepEqual(splitWords('ROSE, JACK,CHRISTMAS'), ['ROSE', 'JACK', 'CHRISTMAS']);
  assert.deepEqual(splitWords('rose jack  christmas '), ['rose', 'jack', 'christmas']);
  assert.deepEqual(splitWords('rose jack christmas\n'), ['rose', 'jack', 'christmas']);
  assert.deepEqual(splitWords('Rose\r\nJack\n\nMary Ann'), ['Rose', 'Jack', 'Mary Ann']);
  assert.deepEqual(splitWords('Mary Ann, Jo'), ['Mary Ann', 'Jo']);
  assert.deepEqual(splitWords(' ,, \n'), []);
});

test('names keep their look in the list and lose it in the grid', () => {
  assert.deepEqual(readWords('José, Müller, O’Brien-Smith, Mary Ann, Rose ❤️.').words, [
    { show: 'José', letters: 'JOSE' },
    { show: 'Müller', letters: 'MULLER' },
    { show: 'O’Brien-Smith', letters: 'OBRIENSMITH' },
    { show: 'Mary Ann', letters: 'MARYANN' },
    { show: 'Rose', letters: 'ROSE' },
  ]);
});

test('each word that cannot be used gets one clear reason', () => {
  const reason = (text: string) => readWords(text).problems.join(' | ');
  assert.match(reason('J'), /too short/);
  assert.match(reason('Christopher Robinson, Jo'), /19 letters.*longest that fits is 15.*comma/);
  assert.match(reason('Роза, 王, محمد'), /only Latin letters.*only Latin letters.*only Latin letters/);
  assert.match(reason('Room5'), /number/);
  assert.match(reason('Rose, ROSE'), /there twice/);
  assert.match(reason('José, Jose'), /same letters/);
  assert.match(reason('❤️, Rose'), /Only letters/);
  assert.match(reason('shit, Rose'), /different word/);
  assert.equal(reason('Ann, Anna, Leon, Noel'), '');
  const many = readWords(Array.from({ length: 18 }, (_, i) => `Word${String.fromCharCode(65 + i)}`).join(','));
  assert.equal(many.words.length, 15);
  assert.match(many.problems[0], /holds 15 words.*WordP.*WordQ.*WordR/);
});

test('a half-typed last word is left alone', () => {
  assert.deepEqual(readWords('Rose, J', true).problems, []);
  assert.deepEqual(readWords('Rose, Ass', true).problems, []);
  assert.equal(readWords('Rose, J, ', true).problems.length, 1);
});

test('the filter stops rude words and lets real names through', () => {
  for (const bad of ['shit', 'SHIT', 'f u c k', 'f-u-c-k', 'sh1t', 'what the fuck', 'motherfucker', 'Fück', 'you bitch']) {
    assert.ok(isUnwelcome(bad), bad);
  }
  for (const fine of ['Dick', 'Cassandra', 'Essex', 'Scunthorpe', 'Titus', 'Grape', 'Yoshitaka', 'Class of 1975', 'Randy', 'Gay', 'Assam', 'Love from all 5 of us!', 'Hancock']) {
    assert.ok(!isUnwelcome(fine), fine);
  }
});

test('titles are short, on one line and free of hidden characters', () => {
  assert.equal(cleanTitle('  From\n Grandma\u202e  '), 'From Grandma');
  assert.equal([...cleanTitle('😀'.repeat(60))].length, 40);
});

test('the ready starts are all usable', () => {
  for (const start of starts) {
    const { words, problems } = readWords(start.words);
    assert.deepEqual(problems, [], start.name);
    assert.equal(words.length, 8, start.name);
  }
  assert.deepEqual(letters(starts[5].words)[0], 'THANKYOU');
});
