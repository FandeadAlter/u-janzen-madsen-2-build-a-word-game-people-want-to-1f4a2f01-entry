// Boot: draw the title screen, or stage a screenshot scene when the page is
// opened with ?shot=start|play|end (then set window.__shotReady once painted).
import { createUi } from './ui.js';
import { stageShot } from './shots.js';

const ui = createUi();
const shot = new URLSearchParams(window.location.search).get('shot');

if (shot) {
  const scene = stageShot(shot);
  ui.stage(scene.run, scene.screen);
  let painted = 0;
  const paint = () => {
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  ui.renderTitle();
}
