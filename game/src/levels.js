// Six rounds, shortest first. Every par below is the true shortest bend-path
// in the game's word list (checked by breadth-first search in rules.js), so a
// three-star round is always possible and a hint always exists.
export const LEVELS = [
  { start: 'cat', target: 'dog', par: 3, name: 'Warm-up', note: 'Change one letter at a time.' },
  { start: 'cold', target: 'warm', par: 4, name: 'Thaw', note: 'Four bends from frost to toast.' },
  { start: 'least', target: 'plate', par: 2, name: 'Shuffle supper', note: 'A shuffle does the heavy lifting here.' },
  { start: 'head', target: 'tail', par: 5, name: 'Heads or tails', note: 'Flip it, shuffle it, or change it.' },
  { start: 'fish', target: 'bird', par: 6, name: 'Out of water', note: 'Grow wings one bend at a time.' },
  { start: 'stone', target: 'heart', par: 7, name: 'Heart of stone', note: 'The finale. Seven bends, no shortcuts.' },
];

export const TOTAL_PAR = LEVELS.reduce((sum, level) => sum + level.par, 0);
