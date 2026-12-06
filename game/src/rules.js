// The three bends: how one word may become the next.
// A move is legal when the new word is in the word list AND it is reached by
// exactly one bend: change one letter, shuffle all the letters (an anagram),
// or flip the whole word backwards. Staying put is never a move.
import { WORDS, isWord } from './words.js';

export const BEND_CHANGE = 'change';
export const BEND_SHUFFLE = 'shuffle';
export const BEND_FLIP = 'flip';

export const BEND_LABEL = {
  [BEND_CHANGE]: 'changed one letter',
  [BEND_SHUFFLE]: 'shuffled every letter',
  [BEND_FLIP]: 'flipped it backwards',
};

function sortedLetters(word) {
  return [...word].sort().join('');
}

function differingPositions(a, b) {
  let count = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) count += 1;
  return count;
}

/**
 * Which bend takes `from` to `to`, or null when no single bend does.
 * A flip is reported before a shuffle (a reversed word is also an anagram),
 * because flipping is the showier move and earns the style bonus.
 */
export function bendBetween(from, to) {
  const a = from.toLowerCase();
  const b = to.toLowerCase();
  if (a === b || a.length !== b.length) return null;
  if ([...a].reverse().join('') === b) return BEND_FLIP;
  if (sortedLetters(a) === sortedLetters(b)) return BEND_SHUFFLE;
  if (differingPositions(a, b) === 1) return BEND_CHANGE;
  return null;
}

/** Plain-language verdict on a guessed next word, for the feedback line. */
export function judgeGuess(current, guess, target) {
  const word = guess.trim().toLowerCase();
  if (!/^[a-z]+$/.test(word)) return { ok: false, message: 'Letters only — type a word.' };
  if (word.length !== current.length) {
    return { ok: false, message: `Keep it ${current.length} letters long, like ${current.toUpperCase()}.` };
  }
  if (word === current) return { ok: false, message: 'That is the word you already have. Bend it!' };
  if (!isWord(word)) {
    return { ok: false, message: `${word.toUpperCase()} is not in this game's word list. Try another.` };
  }
  const bend = bendBetween(current, word);
  if (!bend) {
    return {
      ok: false,
      message: `No single bend gets ${current.toUpperCase()} to ${word.toUpperCase()}. Change one letter, shuffle, or flip.`,
    };
  }
  return {
    ok: true,
    word,
    bend,
    message: word === target
      ? `${word.toUpperCase()} — target reached!`
      : `${word.toUpperCase()} — you ${BEND_LABEL[bend]}. Keep going.`,
  };
}

// Neighbour index, built once: words grouped by their sorted letters (for
// shuffles) and by each one-letter-blanked pattern (for single changes), so
// hints stay instant even though the word list holds a few thousand words.
const byAnagram = new Map();
const byPattern = new Map();
for (const word of WORDS) {
  const key = sortedLetters(word);
  if (!byAnagram.has(key)) byAnagram.set(key, []);
  byAnagram.get(key).push(word);
  for (let i = 0; i < word.length; i += 1) {
    const pattern = `${word.slice(0, i)}_${word.slice(i + 1)}`;
    if (!byPattern.has(pattern)) byPattern.set(pattern, []);
    byPattern.get(pattern).push(word);
  }
}

/** Every word one bend away from `word` (same length, in the list). */
export function neighbours(word) {
  const found = new Map();
  const flipped = [...word].reverse().join('');
  if (flipped !== word && isWord(flipped)) found.set(flipped, BEND_FLIP);
  for (const candidate of byAnagram.get(sortedLetters(word)) ?? []) {
    if (candidate !== word && !found.has(candidate)) found.set(candidate, BEND_SHUFFLE);
  }
  for (let i = 0; i < word.length; i += 1) {
    const pattern = `${word.slice(0, i)}_${word.slice(i + 1)}`;
    for (const candidate of byPattern.get(pattern) ?? []) {
      if (candidate !== word && !found.has(candidate)) found.set(candidate, BEND_CHANGE);
    }
  }
  return [...found].map(([candidate, bend]) => ({ word: candidate, bend }));
}

/**
 * Shortest bend-path from `from` to `to` by breadth-first search, as a list
 * of words including both ends, or null when the target cannot be reached.
 * Powers the hint button and proves every level is solvable at its par.
 */
export function shortestPath(from, to) {
  if (from === to) return [from];
  const cameFrom = new Map([[from, null]]);
  let frontier = [from];
  while (frontier.length > 0) {
    const next = [];
    for (const word of frontier) {
      for (const { word: neighbour } of neighbours(word)) {
        if (cameFrom.has(neighbour)) continue;
        cameFrom.set(neighbour, word);
        if (neighbour === to) {
          const path = [to];
          let cursor = word;
          while (cursor !== null) {
            path.unshift(cursor);
            cursor = cameFrom.get(cursor);
          }
          return path;
        }
        next.push(neighbour);
      }
    }
    frontier = next;
  }
  return null;
}

/** The next word on a shortest path, for hints; null when already there or stuck. */
export function hintStep(from, to) {
  const path = shortestPath(from, to);
  return path && path.length > 1 ? path[1] : null;
}
