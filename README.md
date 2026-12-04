# word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/TonyWanders/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/TonyWanders/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Wandering Word — the word that won't sit still.** A Wordle-style guessing
game with one fresh twist: after every wrong guess, the hidden five-letter
word wanders one letter to a neighbouring word (a word-ladder neighbour
differing in exactly one position), and the game tells you exactly which
position moved. You get 8 guesses and 2 FREEZE tokens (press F) to stop the
next wander. Daily word plus a random mode, both deterministic from their
seed. No network at play time: static files only, system fonts, synthesised
WebAudio bleeps.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Type letters, Enter to
guess, Backspace to delete, F to freeze. Mouse and touch work too, through
the on-screen keyboard.

---

<sub>Entered on [make.fun](https://make.fun/?ref=anthony-orji&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
