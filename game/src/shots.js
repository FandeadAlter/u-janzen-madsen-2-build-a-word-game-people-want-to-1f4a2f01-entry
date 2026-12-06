// Screenshot scenes behind ?shot=start|play|end. Each scene is a real run
// played through the game's own rules: the title screen, a shuffle mid-round
// in round 3, and a finished run with its stars and summary.
import { createRun, guess, nextRound } from './game.js';

function playMoves(run, moves) {
  for (const move of moves) guess(run, move);
}

/** A run staged for the named scene, plus which screen to draw. */
export function stageShot(name) {
  const run = createRun();
  if (name === 'play') {
    // Finish rounds 1-2 at par, then shuffle LEAST into SLATE in round 3.
    playMoves(run, ['cot', 'dot', 'dog']);
    nextRound(run);
    playMoves(run, ['cord', 'word', 'ward', 'warm']);
    nextRound(run);
    playMoves(run, ['slate']);
    return { run, screen: 'play' };
  }
  if (name === 'end') {
    const solutions = [
      ['cot', 'dot', 'dog'],
      ['cord', 'word', 'ward', 'warm'],
      ['slate', 'plate'],
      ['lead', 'dale', 'tale', 'tall', 'tail'],
      ['dish', 'disk', 'dink', 'kind', 'bind', 'bird'],
      ['store', 'stare', 'taser', 'laser', 'later', 'hater', 'heart'],
    ];
    solutions.forEach((moves, index) => {
      playMoves(run, moves);
      if (index < solutions.length - 1) nextRound(run);
    });
    return { run, screen: 'end' };
  }
  return { run, screen: 'title' };
}
