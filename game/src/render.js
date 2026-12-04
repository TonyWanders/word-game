// The screens, drawn as plain DOM so the letters stay big, crisp and readable
// at a glance: a title screen with the rules, the play screen with the grid,
// the shift banner and the keyboard, and the end screen with the score.
import {
  MAX_GUESSES,
  WORD_LENGTH,
  finalScore,
  guessesLeft,
  keyboardColours,
  shiftLine,
} from './game.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** Build every screen once inside `root`; the game repaints them from state. */
export function createRenderer(root) {
  root.innerHTML = `
  <div class="wrap">
    <section id="screen-title" class="screen">
      <h1 class="title">WANDERING<br>WORD</h1>
      <p class="tagline">The word that won't sit still.</p>
      <div class="twist">
        <h2>The twist</h2>
        <p>After every wrong guess, the hidden word <strong>wanders</strong>: it
        changes one letter to a neighbouring word, and the game tells you
        <strong>exactly which position moved</strong>. Chase a moving target.</p>
      </div>
      <div class="rules">
        <h2>How to play</h2>
        <ul>
          <li><span class="dot green"></span> Green: right letter, right place.</li>
          <li><span class="dot amber"></span> Amber: letter is in the word, wrong place.</li>
          <li><span class="dot grey"></span> Grey: letter is not in the word.</li>
          <li>You get <strong>8 guesses</strong> and <strong>2 FREEZE tokens</strong>.
              Press <strong>F</strong> or tap FREEZE to stop the next wander.</li>
          <li>If the word has no neighbour to wander to, it holds still.</li>
          <li>Win: 100 points, +10 per guess left, +20 per freeze left.</li>
        </ul>
      </div>
      <div class="controls">
        <h2>Controls</h2>
        <p>Type letters, <strong>Enter</strong> to guess, <strong>Backspace</strong> to
        delete, <strong>F</strong> to freeze. Mouse or touch works too: tap the
        on-screen keys.</p>
      </div>
      <div class="modes">
        <button id="mode-daily" class="mode active" type="button">Daily word</button>
        <button id="mode-random" class="mode" type="button">Random word</button>
      </div>
      <button id="start-button" class="big" type="button">Start playing</button>
      <p class="foot">One word, eight guesses, and it keeps moving.</p>
    </section>
    <section id="screen-play" class="screen hidden">
      <header class="playhead">
        <span class="brand">WANDERING WORD</span>
        <span id="mode-label" class="mode-label"></span>
      </header>
      <div class="statusbar">
        <span id="guesses-label"></span>
        <span id="freezes-label"></span>
      </div>
      <div id="shift-banner" class="banner" aria-live="polite"></div>
      <div id="grid" class="grid" aria-label="Guess grid"></div>
      <p id="message-line" class="message" aria-live="polite"></p>
      <div class="actions">
        <button id="freeze-button" class="freeze" type="button">FREEZE (F)</button>
        <button id="new-button" class="new" type="button">New word</button>
      </div>
      <div id="keyboard" class="keyboard"></div>
    </section>
    <section id="screen-end" class="screen hidden">
      <h1 id="end-heading" class="end-heading"></h1>
      <p id="end-word" class="end-word"></p>
      <div class="scorebox">
        <div class="score-row"><span>Base</span><strong>100</strong></div>
        <div class="score-row"><span id="score-guesses-label">Guesses left</span><strong id="score-guesses"></strong></div>
        <div class="score-row"><span id="score-freezes-label">Freezes left</span><strong id="score-freezes"></strong></div>
        <div class="score-row total"><span>Total score</span><strong id="score-total"></strong></div>
      </div>
      <p id="end-note" class="end-note"></p>
      <button id="again-button" class="big" type="button">Play again</button>
      <button id="end-mode-button" class="ghost" type="button">Switch to a random word</button>
    </section>
  </div>`;

  const grid = root.querySelector('#grid');
  for (let row = 0; row < MAX_GUESSES; row += 1) {
    const rowEl = document.createElement('div');
    rowEl.className = 'row';
    for (let col = 0; col < WORD_LENGTH; col += 1) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      rowEl.appendChild(tile);
    }
    grid.appendChild(rowEl);
  }

  const keyboard = root.querySelector('#keyboard');
  for (const row of KEYBOARD_ROWS) {
    const rowEl = document.createElement('div');
    rowEl.className = 'keyrow';
    for (const letter of row) {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'key';
      key.dataset.letter = letter;
      key.textContent = letter.toUpperCase();
      rowEl.appendChild(key);
    }
    if (row === 'zxcvbnm') {
      const enter = document.createElement('button');
      enter.type = 'button';
      enter.className = 'key wide';
      enter.dataset.action = 'enter';
      enter.textContent = 'ENTER';
      rowEl.insertBefore(enter, rowEl.firstChild);
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'key wide';
      back.dataset.action = 'back';
      back.textContent = 'DEL';
      rowEl.appendChild(back);
    }
    keyboard.appendChild(rowEl);
  }

  const title = root.querySelector('#screen-title');
  const play = root.querySelector('#screen-play');
  const end = root.querySelector('#screen-end');
  const banner = root.querySelector('#shift-banner');
  const message = root.querySelector('#message-line');
  const freezeButton = root.querySelector('#freeze-button');

  /** Show one screen and hide the others. */
  function show(screen) {
    title.classList.toggle('hidden', screen !== SCREEN_TITLE);
    play.classList.toggle('hidden', screen !== SCREEN_PLAY);
    end.classList.toggle('hidden', screen !== SCREEN_END);
  }

  /** Paint the play screen from the game state and the current typed letters. */
  function drawPlay(game, current) {
    root.querySelector('#mode-label').textContent =
      game.mode === 'daily' ? `Daily · ${game.seedLabel}` : 'Random word';
    root.querySelector('#guesses-label').textContent = `Guesses left: ${guessesLeft(game)}`;
    root.querySelector('#freezes-label').textContent =
      `Freezes: ${game.freezes}${game.freezeArmed ? ' (armed!)' : ''}`;
    const line = shiftLine(game.lastShift);
    banner.textContent = line;
    banner.className = 'banner' + (line ? ' show' : '');
    banner.classList.toggle('frozen', game.lastShift?.type === 'frozen');
    banner.classList.toggle('held', game.lastShift?.type === 'held');
    message.textContent = game.message || '';
    freezeButton.disabled = game.freezes <= 0 && !game.freezeArmed;
    freezeButton.classList.toggle('armed', game.freezeArmed);
    freezeButton.textContent = game.freezeArmed
      ? `FREEZE ARMED (${game.freezes} left)`
      : `FREEZE (F) · ${game.freezes} left`;

    const rows = grid.children;
    for (let row = 0; row < MAX_GUESSES; row += 1) {
      const guess = game.guesses[row];
      const tiles = rows[row].children;
      for (let col = 0; col < WORD_LENGTH; col += 1) {
        const tile = tiles[col];
        tile.className = 'tile';
        if (guess) {
          tile.textContent = guess.word[col].toUpperCase();
          tile.classList.add(guess.colours[col]);
          if (guess.shift?.type === 'shifted' && guess.shift.position === col + 1) {
            tile.classList.add('shifted');
          }
        } else if (row === game.guesses.length) {
          tile.textContent = (current[col] || '').toUpperCase();
          if (current[col]) tile.classList.add('typed');
        } else {
          tile.textContent = '';
        }
      }
      rows[row].classList.toggle('current', row === game.guesses.length && game.status === 'playing');
    }

    const colours = keyboardColours(game);
    for (const key of keyboard.querySelectorAll('.key[data-letter]')) {
      const colour = colours[key.dataset.letter];
      key.classList.toggle('green', colour === 'green');
      key.classList.toggle('amber', colour === 'amber');
      key.classList.toggle('grey', colour === 'grey');
    }
  }

  /** Paint the end screen from the finished game. */
  function drawEnd(game) {
    const won = game.status === 'won';
    root.querySelector('#end-heading').textContent = won ? 'You caught it!' : 'It got away.';
    root.querySelector('#end-word').textContent =
      `The word ended as ${game.target.toUpperCase()}${won ? '' : ` (it started as ${game.startWord.toUpperCase()})`}.`;
    if (won) {
      root.querySelector('#score-guesses').textContent = `+${10 * guessesLeft(game)}`;
      root.querySelector('#score-freezes').textContent = `+${20 * game.freezes}`;
      root.querySelector('#score-total').textContent = String(finalScore(game));
      root.querySelector('#end-note').textContent =
        `Solved in ${game.guesses.length} ${game.guesses.length === 1 ? 'guess' : 'guesses'} — the word wandered ${game.guesses.length - 1} ${game.guesses.length - 1 === 1 ? 'time' : 'times'} and you still caught it.`;
    } else {
      root.querySelector('#score-guesses').textContent = '+0';
      root.querySelector('#score-freezes').textContent = '+0';
      root.querySelector('#score-total').textContent = String(finalScore(game));
      root.querySelector('#end-note').textContent =
        'Eight guesses, and the word kept slipping one letter away. Try again — the next word wanders differently.';
    }
    root.querySelector('#end-mode-button').textContent =
      game.mode === 'daily' ? 'Switch to a random word' : 'Switch to the daily word';
  }

  return { show, drawPlay, drawEnd, root };
}
