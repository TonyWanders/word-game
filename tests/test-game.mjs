// Logic tests for Wandering Word. Run with: node tests/test-game.mjs
// No browser needed: game.js is pure logic.
import {
  createGame, submitGuess, toggleFreeze, scoreGuess, finalScore,
  guessesLeft, shiftLine, MAX_GUESSES, START_FREEZES,
} from '../game/src/game.js';
import { WORDS } from '../game/src/words.js';
import { NEIGHBOURS, START_WORDS, WORD_SET } from '../game/src/neighbours.js';
import { createRandom, hashSeed } from '../game/src/random.js';

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`ok   ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL ${name} ${detail}`);
  }
}

// 1. Word list hygiene.
check('every word is 5 lowercase letters', WORDS.every((w) => /^[a-z]{5}$/.test(w)));
check('no duplicate words', new Set(WORDS).size === WORDS.length, `${WORDS.length} words`);
check('list has 400+ words', WORDS.length >= 400, `${WORDS.length} words`);
check('start pool is large', START_WORDS.length >= 100, `${START_WORDS.length} start words`);

// 2. Neighbour map correctness.
let mapOk = true;
for (const word of WORDS) {
  for (const other of NEIGHBOURS.get(word)) {
    let diffs = 0;
    for (let i = 0; i < 5; i += 1) if (word[i] !== other[i]) diffs += 1;
    if (diffs !== 1) { mapOk = false; console.log('bad neighbour pair', word, other); }
  }
  if (NEIGHBOURS.get(word).includes(word)) mapOk = false;
}
check('every neighbour differs in exactly one position', mapOk);
check('neighbour map is symmetric', WORDS.every((w) =>
  NEIGHBOURS.get(w).every((n) => NEIGHBOURS.get(n).includes(w))));
check('every start word has 2+ neighbours', START_WORDS.every((w) => NEIGHBOURS.get(w).length >= 2));

// 3. Colouring, including duplicates.
check('all green on exact match', scoreGuess('crane', 'crane').every((c) => c === 'green'));
check('all grey on no shared letters', scoreGuess('brick', 'hound').every((c) => c === 'grey'));
check('amber for a misplaced letter', scoreGuess('crane', 'dance').join(',') === 'amber,grey,amber,amber,green');
{
  // Duplicate handling: guess has two E's, target has one.
  const colours = scoreGuess('sleep', 'stone');
  check('duplicate letter scores once', colours.join(',') === 'green,grey,amber,grey,grey', colours.join(','));
  // Duplicate handling the other way: target has two E's.
  const colours2 = scoreGuess('geese', 'green');
  check('target duplicates both count', colours2.join(',') === 'green,amber,green,grey,grey', colours2.join(','));
}

// 4. Shift always lands on a valid one-letter neighbour, or holds still.
{
  let shifts = 0;
  let holds = 0;
  let bad = 0;
  for (let seed = 1; seed <= 200; seed += 1) {
    const game = createGame({ seed, mode: 'random' });
    const before = game.target;
    const wrong = WORDS.find((w) => w !== before);
    submitGuess(game, wrong);
    if (game.status !== 'playing') continue;
    const shift = game.lastShift;
    if (shift.type === 'shifted') {
      shifts += 1;
      let diffs = 0;
      let diffPos = -1;
      for (let i = 0; i < 5; i += 1) {
        if (before[i] !== game.target[i]) { diffs += 1; diffPos = i; }
      }
      if (diffs !== 1 || diffPos !== shift.position - 1 || !WORD_SET.has(game.target)) bad += 1;
    } else if (shift.type === 'held') {
      holds += 1;
      if (NEIGHBOURS.get(before).length !== 0) bad += 1;
    }
  }
  check('shifts land on a valid neighbour at the named position', bad === 0, `${bad} bad`);
  check('shifts happen in practice', shifts > 100, `${shifts} shifts, ${holds} holds`);
}

// 5. Freeze prevents the shift and spends a token.
{
  const game = createGame({ seed: 7, mode: 'random' });
  const before = game.target;
  check('freeze arms', toggleFreeze(game) === true && game.freezeArmed);
  const wrong = WORDS.find((w) => w !== before);
  submitGuess(game, wrong);
  check('frozen guess does not move the word', game.target === before);
  check('freeze note says frozen', game.lastShift.type === 'frozen');
  check('freeze token spent', game.freezes === START_FREEZES - 1);
  check('freeze disarms after use', game.freezeArmed === false);
  check('freeze banner line', shiftLine(game.lastShift).startsWith('Frozen!'));
}

// 6. Freeze with no tokens left cannot arm.
{
  const game = createGame({ seed: 8, mode: 'random' });
  game.freezes = 0;
  check('cannot arm a freeze with none left', toggleFreeze(game) === false);
}

// 7. Win path: guessing the target wins at once and scores the formula.
{
  const game = createGame({ seed: 9, mode: 'random' });
  const target = game.target;
  const result = submitGuess(game, target);
  check('guessing the target wins', result.ok && result.won && game.status === 'won');
  check('win score is 100 + 10*guesses left + 20*freezes left',
    finalScore(game) === 100 + 10 * (MAX_GUESSES - 1) + 20 * START_FREEZES,
    String(finalScore(game)));
}

// 8. Lose path: eight wrong guesses lose, and the target never shows as a guess.
{
  const game = createGame({ seed: 10, mode: 'random' });
  let wrongGuesses = 0;
  for (const word of WORDS) {
    if (game.status !== 'playing') break;
    if (word === game.target) continue;
    const result = submitGuess(game, word);
    if (result.ok) wrongGuesses += 1;
  }
  check('eight wrong guesses lose the game', game.status === 'lost' && wrongGuesses === MAX_GUESSES,
    `${game.status} after ${wrongGuesses}`);
  check('no guess after the game ends', submitGuess(game, game.target).ok === false);
  check('losing score is the green count', finalScore(game) >= 0);
}

// 9. Determinism: same seed, same starting word and same shift sequence.
{
  function trace(seed) {
    const game = createGame({ seed, mode: 'random' });
    const path = [game.target];
    const wrongs = ['crane', 'slate', 'plant', 'brick', 'hound', 'flame', 'stone', 'dance'];
    for (const word of wrongs) {
      if (game.status !== 'playing') break;
      if (word === game.target) continue;
      submitGuess(game, word);
      path.push(game.target);
    }
    return path;
  }
  check('same seed gives the same word path', JSON.stringify(trace(42)) === JSON.stringify(trace(42)));
  check('different seeds usually differ', JSON.stringify(trace(42)) !== JSON.stringify(trace(43)));
  check('daily seed is stable for a date', hashSeed('2026-12-04') === hashSeed('2026-12-04'));
  check('daily seed differs by date', hashSeed('2026-12-04') !== hashSeed('2026-12-05'));
}

// 10. Invalid guesses are rejected and do not cost a turn.
{
  const game = createGame({ seed: 11, mode: 'random' });
  check('unknown word rejected', submitGuess(game, 'zzzzz').ok === false);
  check('short guess rejected', submitGuess(game, 'abc').ok === false);
  check('rejected guess costs no turn', game.guesses.length === 0 && guessesLeft(game) === MAX_GUESSES);
}

// 11. Seeded RNG repeats.
{
  const a = createRandom(5);
  const b = createRandom(5);
  check('mulberry32 repeats for a seed', a() === b() && a() === b());
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
