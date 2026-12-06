// Rendering and controls: draws the run state from game.js into the page and
// turns typing and button presses back into bends. No rules live here.
import { LEVELS } from './levels.js';
import {
  createRun, currentLevel, currentWord, giveUp, guess, hint, isRunOver,
  movesMade, nextRound, ratingFor, undo,
} from './game.js';
import { BEND_CHANGE, BEND_FLIP, BEND_SHUFFLE } from './rules.js';

const BEND_ICON = { [BEND_CHANGE]: '✎', [BEND_SHUFFLE]: '⇄', [BEND_FLIP]: '↩' };
const BEST_KEY = 'shapeshift-best-score';

const el = (id) => document.getElementById(id);

function tiles(word, extraClass = '') {
  return [...word].map((letter) => `<div class="tile ${extraClass}">${letter}</div>`).join('');
}

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}

function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private window */ }
}

export function createUi() {
  let run = createRun();

  function show(screenId) {
    for (const id of ['screen-title', 'screen-play', 'screen-end']) {
      el(id).classList.toggle('hidden', id !== screenId);
    }
  }

  function renderTitle() {
    const best = readBest();
    el('best-line').textContent = best > 0 ? `Your best run so far: ${best} points.` : '';
    show('screen-title');
  }

  function renderPlay() {
    const level = currentLevel(run);
    el('hud-round').textContent = `Round ${run.roundIndex + 1} of ${LEVELS.length} · ${level.name}`;
    el('hud-dots').textContent = LEVELS.map((_, i) =>
      i < run.results.length ? '●' : i === run.roundIndex ? '◆' : '○').join('');
    el('hud-score').textContent = `Score ${run.score}`;
    el('goal-line').innerHTML =
      `Bend <span class="from">${level.start.toUpperCase()}</span> into ` +
      `<span class="to">${level.target.toUpperCase()}</span> · par ${level.par} · ` +
      `${movesMade(run)} bend${movesMade(run) === 1 ? '' : 's'} so far`;
    el('tiles-current').innerHTML = tiles(currentWord(run));
    el('tiles-target').innerHTML = tiles(level.target, 'target');
    el('trail').innerHTML = run.trail.map((word, i) => {
      const step = `<span class="step${i === run.trail.length - 1 ? ' now' : ''}">${word.toUpperCase()}</span>`;
      return i === 0 ? step : `<span class="how">${BEND_ICON[run.bends[i - 1]]}</span>${step}`;
    }).join('');
    const feedback = el('feedback');
    feedback.textContent = run.feedback || level.note;
    feedback.className = `feedback ${run.feedback ? run.feedbackKind : 'info'}`;
    el('status').textContent = feedback.textContent;
    const done = run.roundDone;
    el('guess').disabled = done;
    el('btn-bend').disabled = done;
    el('btn-flip').disabled = done;
    el('btn-hint').disabled = done;
    el('btn-undo').disabled = done || run.trail.length <= 1;
    el('btn-giveup').disabled = done;
    const next = el('btn-next');
    next.classList.toggle('hidden', !done);
    next.textContent = isRunOver(run) ? 'See results →' : 'Next round →';
    show('screen-play');
    if (!done) el('guess').focus();
  }

  function renderEnd() {
    const totalStars = run.results.reduce((sum, r) => sum + r.stars, 0);
    el('end-rating').textContent = ratingFor(run.score, totalStars);
    el('end-stars').textContent = '★'.repeat(totalStars) + '☆'.repeat(LEVELS.length * 3 - totalStars);
    el('end-stars').style.fontSize = totalStars > 9 ? '30px' : '46px';
    el('end-score').textContent = `${run.score} points · ${totalStars} of ${LEVELS.length * 3} stars`;
    el('end-summary').innerHTML =
      '<tr><th>Round</th><th>Bends</th><th>Stars</th><th class="num">Points</th></tr>' +
      run.results.map((r) =>
        `<tr><td>${r.start.toUpperCase()} → ${r.target.toUpperCase()}${r.gaveUp ? ' (gave up)' : ''}</td>` +
        `<td>${r.gaveUp ? '—' : `${r.moves} / par ${r.par}`}</td>` +
        `<td>${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</td>` +
        `<td class="num">${r.points}</td></tr>`).join('');
    if (run.score > readBest()) saveBest(run.score);
    show('screen-end');
  }

  function afterMove() {
    el('guess').value = '';
    if (run.roundDone) {
      const result = run.results[run.results.length - 1];
      if (!result.gaveUp) {
        run.feedback = `${result.target.toUpperCase()} reached in ${result.moves} bends ` +
          `(par ${result.par}) — ${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)} · +${result.points} points`;
        run.feedbackKind = 'good';
      }
    }
    renderPlay();
  }

  el('btn-start').addEventListener('click', () => { run = createRun(); renderPlay(); });
  el('btn-again').addEventListener('click', () => { run = createRun(); renderPlay(); });
  el('entry-form').addEventListener('submit', (event) => {
    event.preventDefault();
    guess(run, el('guess').value);
    afterMove();
  });
  el('btn-flip').addEventListener('click', () => {
    guess(run, [...currentWord(run)].reverse().join(''));
    afterMove();
  });
  el('btn-hint').addEventListener('click', () => { hint(run); renderPlay(); });
  el('btn-undo').addEventListener('click', () => { undo(run); renderPlay(); });
  el('btn-giveup').addEventListener('click', () => { giveUp(run); afterMove(); });
  el('btn-next').addEventListener('click', () => {
    if (isRunOver(run)) renderEnd();
    else { nextRound(run); renderPlay(); }
  });

  return {
    renderTitle,
    renderPlay,
    renderEnd,
    /** Replace the run wholesale (screenshot staging) and draw it. */
    stage(stagedRun, screen) {
      run = stagedRun;
      if (screen === 'end') renderEnd();
      else if (screen === 'play') renderPlay();
      else renderTitle();
    },
  };
}
