// Boot and the one loop: the game moves between three screens (title, play,
// end), input is read as it arrives, and the renderer repaints from state.
//
// ?seed=N fixes the word and every wander. ?mode=daily|random picks the mode.
// ?shot=start|play|end (with &seed=N) stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.
import { createGame, submitGuess, toggleFreeze, WORD_LENGTH } from './game.js';
import { createRenderer, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createInput, emptyBuffer } from './input.js';
import { stageShot } from './shots.js';
import { playSound } from './sound.js';
import { hashSeed, todayString } from './random.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const modeParam = params.get('mode') === 'random' ? 'random' : 'daily';

const renderer = createRenderer(document.getElementById('app'));
const status = document.getElementById('status');

/** Announce screen changes and results for screen readers. */
function announce(message) {
  status.textContent = message;
}

/** Build a game for `mode`: the daily word from today's date, else the seed. */
function newGame(mode) {
  if (mode === 'daily') {
    const date = todayString();
    const game = createGame({ seed: hashSeed(date), mode: 'daily' });
    game.seedLabel = date;
    return game;
  }
  const game = createGame({ seed, mode: 'random' });
  game.seedLabel = `seed ${seed}`;
  return game;
}

function runShot(name) {
  const scene = stageShot(name, seed);
  renderer.show(scene.screen);
  if (scene.screen === SCREEN_PLAY) renderer.drawPlay(scene.game, scene.current);
  else if (scene.screen === SCREEN_END) renderer.drawEnd(scene.game);
  let painted = 0;
  function paint() {
    if (scene.screen === SCREEN_PLAY) renderer.drawPlay(scene.game, scene.current);
    else if (scene.screen === SCREEN_END) renderer.drawEnd(scene.game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let mode = modeParam;
  let game = newGame(mode);
  let screen = SCREEN_TITLE;
  let current = emptyBuffer();

  function showTitle() {
    screen = SCREEN_TITLE;
    renderer.show(SCREEN_TITLE);
    announce('Wandering Word. The hidden word moves after every wrong guess. Press Enter to start.');
  }

  function startGame(nextMode) {
    if (nextMode) mode = nextMode;
    game = newGame(mode);
    current = emptyBuffer();
    screen = SCREEN_PLAY;
    renderer.show(SCREEN_PLAY);
    renderer.drawPlay(game, current);
    announce(`Playing the ${mode} word. Eight guesses, two freezes.`);
  }

  function endGame() {
    screen = SCREEN_END;
    renderer.drawEnd(game);
    renderer.show(SCREEN_END);
    playSound(game.status === 'won' ? 'win' : 'lose');
    announce(
      game.status === 'won'
        ? `You caught it! The word was ${game.target.toUpperCase()}.`
        : `It got away. The word ended as ${game.target.toUpperCase()}.`,
    );
  }

  function typeLetter(letter) {
    if (screen !== SCREEN_PLAY || game.status !== 'playing') return;
    const slot = current.findIndex((cell) => cell === '');
    if (slot === -1) return;
    current[slot] = letter;
    playSound('key');
    renderer.drawPlay(game, current);
  }

  function deleteLetter() {
    if (screen !== SCREEN_PLAY || game.status !== 'playing') return;
    let slot = -1;
    for (let index = WORD_LENGTH - 1; index >= 0; index -= 1) {
      if (current[index] !== '') {
        slot = index;
        break;
      }
    }
    if (slot === -1) return;
    current[slot] = '';
    renderer.drawPlay(game, current);
  }

  function submitCurrent() {
    if (screen !== SCREEN_PLAY || game.status !== 'playing') return;
    const word = current.join('');
    const result = submitGuess(game, word);
    if (!result.ok) {
      game.message = result.error;
      playSound('error');
      renderer.drawPlay(game, current);
      announce(result.error);
      return;
    }
    current = emptyBuffer();
    playSound('guess');
    if (result.won) {
      renderer.drawPlay(game, current);
      endGame();
      return;
    }
    if (game.status === 'lost') {
      renderer.drawPlay(game, current);
      endGame();
      return;
    }
    if (game.lastShift?.type === 'shifted') playSound('shift');
    else if (game.lastShift?.type === 'frozen') playSound('freeze');
    renderer.drawPlay(game, current);
    announce(
      game.lastShift?.type === 'shifted'
        ? `The word shifted. Position ${game.lastShift.position} changed.`
        : 'The word held still.',
    );
  }

  function freeze() {
    if (screen !== SCREEN_PLAY || game.status !== 'playing') return;
    if (!toggleFreeze(game)) {
      game.message = 'No freezes left.';
      playSound('error');
    } else {
      game.message = game.freezeArmed
        ? 'Freeze armed: the next wander is stopped.'
        : 'Freeze disarmed.';
      playSound('freeze');
    }
    renderer.drawPlay(game, current);
  }

  const input = createInput(document.getElementById('app'), {
    onLetter: typeLetter,
    onBack: deleteLetter,
    onEnter: () => {
      if (screen === SCREEN_TITLE || screen === SCREEN_END) startGame();
      else submitCurrent();
    },
    onFreeze: freeze,
    onConfirm: () => {},
    onNew: (switchMode) => startGame(switchMode ? (mode === 'daily' ? 'random' : 'daily') : mode),
    onMode: (nextMode) => {
      mode = nextMode;
    },
  });

  // The main loop only polls for confirm presses; everything else is event-driven.
  function frame() {
    requestAnimationFrame(frame);
    if (input.takeConfirm() && (screen === SCREEN_TITLE || screen === SCREEN_END)) {
      startGame();
    }
  }

  showTitle();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
