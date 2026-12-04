// The rules of Wandering Word, with no DOM in sight, so the logic can be tested
// in plain Node: guess a five-letter word, get Wordle-style colours, and after
// every wrong guess the hidden word wanders one letter to a neighbouring word.
// Two FREEZE tokens per game stop the next wander. Eight guesses. Chase it down.
import { WORDS } from './words.js';
import { NEIGHBOURS, START_WORDS, WORD_SET } from './neighbours.js';
import { createRandom } from './random.js';

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 8;
export const START_FREEZES = 2;

/**
 * Start a game. `seed` fixes the starting word and every wander after it;
 * `mode` is 'daily' or 'random' and is only a label the screens show.
 */
export function createGame({ seed, mode }) {
  const rng = createRandom(seed);
  const startWord = START_WORDS[Math.floor(rng() * START_WORDS.length)];
  return {
    mode,
    seed,
    rng,
    target: startWord,
    startWord,
    previousTarget: null,
    guesses: [], // each { word, colours, shift } where shift is the wander note
    freezes: START_FREEZES,
    freezeArmed: false,
    status: 'playing', // 'playing' | 'won' | 'lost'
    message: '',
    lastShift: null, // the wander note of the most recent guess
  };
}

/** How many guesses the player still has. */
export function guessesLeft(game) {
  return MAX_GUESSES - game.guesses.length;
}

/**
 * Wordle-style colours for a guess against the current target, with the
 * standard two-pass duplicate handling: greens first, then ambers only while
 * the target still has an unmatched copy of that letter.
 */
export function scoreGuess(guess, target) {
  const colours = Array(WORD_LENGTH).fill('grey');
  const remaining = {};
  for (let index = 0; index < WORD_LENGTH; index += 1) {
    if (guess[index] !== target[index]) {
      remaining[target[index]] = (remaining[target[index]] || 0) + 1;
    }
  }
  for (let index = 0; index < WORD_LENGTH; index += 1) {
    if (guess[index] === target[index]) colours[index] = 'green';
  }
  for (let index = 0; index < WORD_LENGTH; index += 1) {
    if (colours[index] !== 'green' && remaining[guess[index]] > 0) {
      colours[index] = 'amber';
      remaining[guess[index]] -= 1;
    }
  }
  return colours;
}

/**
 * Send a guess. Returns { ok: true } on a played guess, or { ok: false, error }
 * when the guess cannot be played (too short, not a word, game already over).
 * A right guess wins at once; a wrong guess is coloured, then the word wanders
 * (unless a freeze is armed or the game just ran out of guesses).
 */
export function submitGuess(game, rawWord) {
  const word = String(rawWord || '').toLowerCase();
  if (game.status !== 'playing') return { ok: false, error: 'The game is over.' };
  if (word.length !== WORD_LENGTH) return { ok: false, error: 'Type all five letters first.' };
  if (!WORD_SET.has(word)) return { ok: false, error: `"${word.toUpperCase()}" is not in the word list.` };
  const colours = scoreGuess(word, game.target);
  const won = word === game.target;
  const guess = { word, colours, shift: null };
  game.guesses.push(guess);
  game.message = '';
  if (won) {
    game.status = 'won';
    game.lastShift = null;
    return { ok: true, won: true };
  }
  if (game.guesses.length >= MAX_GUESSES) {
    game.status = 'lost';
    game.lastShift = null;
    return { ok: true, won: false };
  }
  game.lastShift = wander(game);
  guess.shift = game.lastShift;
  return { ok: true, won: false };
}

/**
 * Move the hidden word one letter to a neighbouring word and say which
 * position moved. A freeze stops the wander; a word with no neighbour holds
 * still. Returns the wander note: { type: 'shifted', position } or
 * { type: 'frozen' } or { type: 'held' }.
 */
export function wander(game) {
  if (game.freezeArmed) {
    game.freezes -= 1;
    game.freezeArmed = false;
    return { type: 'frozen' };
  }
  const neighbours = NEIGHBOURS.get(game.target);
  const away = neighbours.filter((word) => word !== game.previousTarget);
  const candidates = away.length > 0 ? away : neighbours;
  if (candidates.length === 0) return { type: 'held' };
  // Prefer a landing spot that can wander again, so the chase keeps moving.
  const onward = candidates.filter((word) => NEIGHBOURS.get(word).length > 0);
  const pool = onward.length > 0 ? onward : candidates;
  const next = pool[Math.floor(game.rng() * pool.length)];
  let position = -1;
  for (let index = 0; index < WORD_LENGTH; index += 1) {
    if (next[index] !== game.target[index]) {
      position = index;
      break;
    }
  }
  game.previousTarget = game.target;
  game.target = next;
  return { type: 'shifted', position: position + 1 };
}

/**
 * Arm (or disarm) a freeze: the next wander is stopped and one token is spent
 * when it would have happened. Returns false when there is nothing to arm.
 */
export function toggleFreeze(game) {
  if (game.status !== 'playing') return false;
  if (!game.freezeArmed && game.freezes <= 0) return false;
  game.freezeArmed = !game.freezeArmed;
  return true;
}

/** The end-of-game score: 100, plus 10 per guess left, plus 20 per freeze left. */
export function finalScore(game) {
  if (game.status !== 'won') {
    let greens = 0;
    for (const guess of game.guesses) {
      for (const colour of guess.colours) if (colour === 'green') greens += 1;
    }
    return greens;
  }
  return 100 + 10 * guessesLeft(game) + 20 * game.freezes;
}

/** One line the screens show for a wander note. */
export function shiftLine(shift) {
  if (!shift) return '';
  if (shift.type === 'shifted') return `The word shifted! Position ${shift.position} changed.`;
  if (shift.type === 'frozen') return 'Frozen! The word held still this round.';
  return 'No neighbour to wander to. The word held still.';
}

/** The keyboard's best-known colour per letter, green beating amber beating grey. */
export function keyboardColours(game) {
  const rank = { grey: 0, amber: 1, green: 2 };
  const colours = {};
  for (const guess of game.guesses) {
    for (let index = 0; index < WORD_LENGTH; index += 1) {
      const letter = guess.word[index];
      const colour = guess.colours[index];
      if (!colours[letter] || rank[colour] > rank[colours[letter]]) colours[letter] = colour;
    }
  }
  return colours;
}
