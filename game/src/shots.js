// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh game with a fixed seed, so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { createGame, submitGuess } from './game.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Wrong guesses the autopilot tries, in order, skipping the target itself. */
const PILOT_GUESSES = ['crane', 'slate', 'plant', 'brick', 'hound', 'flame', 'stone'];

/** Play wrong guesses until `count` rows are filled, never guessing the target. */
function playWrongGuesses(game, count) {
  let used = 0;
  for (const word of PILOT_GUESSES) {
    if (used >= count || game.status !== 'playing') break;
    if (word === game.target || game.guesses.some((guess) => guess.word === word)) continue;
    const result = submitGuess(game, word);
    if (result.ok) used += 1;
  }
  return used;
}

/**
 * Set the game to the named scene (start, play or end; any other name is
 * start) and return the screen to draw and the letters already typed in the
 * current row.
 */
export function stageShot(name, seed) {
  const game = createGame({ seed, mode: 'random' });
  game.seedLabel = `seed ${seed}`;
  if (name !== 'play' && name !== 'end') {
    return { game, screen: SCREEN_TITLE, current: [] };
  }
  if (name === 'play') {
    playWrongGuesses(game, 3);
    // Half a guess typed, so the frame shows a round mid-thought.
    const current = ['s', 't', 'o', '', ''];
    return { game, screen: SCREEN_PLAY, current };
  }
  // End: chase the word until it is caught on the fourth guess.
  playWrongGuesses(game, 3);
  if (game.status === 'playing') submitGuess(game, game.target);
  return { game, screen: SCREEN_END, current: [] };
}
