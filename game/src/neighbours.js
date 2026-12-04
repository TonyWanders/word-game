// The word-ladder map: two words are neighbours when they differ in exactly one
// letter. Built once at load by grouping words under their five one-letter-masked
// patterns, so a lookup is a set union instead of a scan of the whole list.
import { WORDS } from './words.js';

/** A Map from each word to the sorted list of its one-letter neighbours. */
export function buildNeighbours(words) {
  const buckets = new Map();
  for (const word of words) {
    for (let index = 0; index < word.length; index += 1) {
      const key = word.slice(0, index) + '*' + word.slice(index + 1);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(word);
    }
  }
  const neighbours = new Map();
  for (const word of words) {
    const found = new Set();
    for (let index = 0; index < word.length; index += 1) {
      const key = word.slice(0, index) + '*' + word.slice(index + 1);
      for (const other of buckets.get(key)) {
        if (other !== word) found.add(other);
      }
    }
    neighbours.set(word, [...found].sort());
  }
  return neighbours;
}

/** The neighbour map for this game's own word list. */
export const NEIGHBOURS = buildNeighbours(WORDS);

/** The words a game may start on: only words with somewhere to wander to. */
export const START_WORDS = WORDS.filter((word) => NEIGHBOURS.get(word).length >= 2);

/** Every word the game accepts as a guess, for fast membership checks. */
export const WORD_SET = new Set(WORDS);
