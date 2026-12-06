// Round state and scoring for Shapeshift. Pure logic, no DOM: the page in
// ui.js renders whatever this returns, and shots.js stages it for pictures.
import { LEVELS } from './levels.js';
import { BEND_CHANGE, hintStep, judgeGuess, shortestPath } from './rules.js';

export const STYLE_BONUS = 15;
export const HINT_COST = 15;
export const OVER_PAR_COST = 12;

export function createRun() {
  return {
    roundIndex: 0,
    score: 0,
    results: [], // one entry per finished round
    trail: [LEVELS[0].start], // words visited this round, start first
    bends: [], // bend used for each step after the start
    hintsUsed: 0,
    feedback: '',
    feedbackKind: 'info',
    roundDone: false,
    gaveUp: false,
  };
}

export function currentLevel(run) {
  return LEVELS[run.roundIndex];
}

export function currentWord(run) {
  return run.trail[run.trail.length - 1];
}

export function movesMade(run) {
  return run.trail.length - 1;
}

export function styleBends(run) {
  return run.bends.filter((bend) => bend !== BEND_CHANGE).length;
}

/** Points for the round as it stands (or as it finished). */
export function roundScore(run) {
  if (run.gaveUp) return 0;
  const level = currentLevel(run);
  const overPar = Math.max(0, movesMade(run) - level.par);
  const style = Math.min(styleBends(run), 2) * STYLE_BONUS;
  return Math.max(20, 100 - overPar * OVER_PAR_COST + style - run.hintsUsed * HINT_COST);
}

export function roundStars(run) {
  if (run.gaveUp) return 0;
  const level = currentLevel(run);
  const moves = movesMade(run);
  if (moves <= level.par) return 3;
  if (moves <= level.par + 2) return 2;
  return 1;
}

export function ratingFor(totalScore, totalStars) {
  if (totalStars >= 17) return 'Grand Shapeshifter';
  if (totalScore >= 560) return 'Word Bender';
  if (totalScore >= 440) return 'Letter Acrobat';
  if (totalScore >= 300) return 'Casual Twister';
  return 'Apprentice Bender';
}

/** Try a guessed next word. Mutates the run; returns the verdict. */
export function guess(run, rawGuess) {
  const level = currentLevel(run);
  const verdict = judgeGuess(currentWord(run), rawGuess, level.target);
  run.feedback = verdict.message;
  run.feedbackKind = verdict.ok ? 'good' : 'bad';
  if (!verdict.ok) return verdict;
  run.trail.push(verdict.word);
  run.bends.push(verdict.bend);
  if (verdict.word === level.target) finishRound(run, false);
  return verdict;
}

/** Take back the last bend. Free, because experimenting is the game. */
export function undo(run) {
  if (run.roundDone || run.trail.length <= 1) return false;
  run.trail.pop();
  run.bends.pop();
  run.feedback = `Back to ${currentWord(run).toUpperCase()}. Bend it another way.`;
  run.feedbackKind = 'info';
  return true;
}

/** Reveal the next word on a shortest path, at a small score cost. */
export function hint(run) {
  const level = currentLevel(run);
  const step = hintStep(currentWord(run), level.target);
  if (!step) {
    run.feedback = 'No path from here — undo a bend and try another way.';
    run.feedbackKind = 'bad';
    return null;
  }
  run.hintsUsed += 1;
  run.feedback = `Hint: try ${step.toUpperCase()} next. (-${HINT_COST} points)`;
  run.feedbackKind = 'info';
  return step;
}

/** Give up the round: no points, but the shortest path is revealed. */
export function giveUp(run) {
  const level = currentLevel(run);
  const path = shortestPath(level.start, level.target) ?? [level.start, level.target];
  run.feedback = `One shortest way: ${path.map((w) => w.toUpperCase()).join(' → ')}`;
  run.feedbackKind = 'info';
  finishRound(run, true);
  return path;
}

function finishRound(run, gaveUp) {
  run.gaveUp = gaveUp;
  run.roundDone = true;
  const level = currentLevel(run);
  const result = {
    name: level.name,
    start: level.start,
    target: level.target,
    par: level.par,
    moves: movesMade(run),
    stars: roundStars(run),
    points: roundScore(run),
    gaveUp,
    trail: [...run.trail],
    bends: [...run.bends],
  };
  run.results.push(result);
  run.score += result.points;
  return result;
}

/** Advance to the next round; returns false when the run is over. */
export function nextRound(run) {
  if (run.roundIndex >= LEVELS.length - 1) return false;
  run.roundIndex += 1;
  run.trail = [LEVELS[run.roundIndex].start];
  run.bends = [];
  run.hintsUsed = 0;
  run.feedback = '';
  run.feedbackKind = 'info';
  run.roundDone = false;
  run.gaveUp = false;
  return true;
}

export function isRunOver(run) {
  return run.roundDone && run.roundIndex >= LEVELS.length - 1;
}
