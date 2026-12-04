// Keyboard and mouse input: physical keys plus the on-screen keyboard, both
// funnelled into the same three callbacks the main loop owns: type a letter,
// delete one, submit the guess, or toggle a freeze.
import { WORD_LENGTH } from './game.js';
import { playSound } from './sound.js';

export const ACTION_CONFIRM = 1;

/**
 * Wire the page's keys to `handlers` ({ onLetter, onBack, onEnter, onFreeze,
 * onConfirm, onNew }) and return a tiny controller the main loop polls for
 * confirm presses (Enter/Space/click on a start or play-again button).
 */
export function createInput(root, handlers) {
  let confirmPressed = false;
  const keys = new Set();

  function pressConfirm() {
    confirmPressed = true;
  }

  function handleKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      pressConfirm();
      handlers.onEnter();
      return;
    }
    if (key === 'Backspace' || key === 'Delete') {
      event.preventDefault();
      handlers.onBack();
      return;
    }
    if (key === 'f' || key === 'F') {
      handlers.onFreeze();
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) {
      handlers.onLetter(key.toLowerCase());
    }
  }

  document.addEventListener('keydown', handleKey);

  root.addEventListener('click', (event) => {
    const key = event.target.closest('.key');
    if (key) {
      playSound('key');
      if (key.dataset.letter) handlers.onLetter(key.dataset.letter);
      else if (key.dataset.action === 'enter') handlers.onEnter();
      else if (key.dataset.action === 'back') handlers.onBack();
      return;
    }
    const id = event.target.id;
    if (id === 'start-button' || id === 'again-button') pressConfirm();
    else if (id === 'freeze-button') handlers.onFreeze();
    else if (id === 'new-button') handlers.onNew();
    else if (id === 'end-mode-button') handlers.onNew(true);
    else if (id === 'mode-daily' || id === 'mode-random') {
      root.querySelectorAll('.mode').forEach((button) => button.classList.remove('active'));
      event.target.classList.add('active');
      handlers.onMode(id === 'mode-daily' ? 'daily' : 'random');
    }
  });

  return {
    /** Take and clear any confirm press since the last poll. */
    takeConfirm() {
      const pressed = confirmPressed;
      confirmPressed = false;
      return pressed;
    },
    /** The letters currently held down, for the main loop's held-key checks. */
    keys,
  };
}

/** A fresh empty guess buffer for the current row. */
export function emptyBuffer() {
  return Array(WORD_LENGTH).fill('');
}
