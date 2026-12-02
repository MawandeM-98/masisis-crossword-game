// Implemented in a later phase.
/**
 * gameConfig.js
 * Round configurations, grid sizes, word counts, difficulty tuning,
 * placement directions and theme colours. Edit values here to rebalance the game.
 */

/** The eight placement directions. dr = row step, dc = column step. */
export const DIRECTIONS = Object.freeze({
  E: { key: 'E', name: 'Horizontal forward', dr: 0, dc: 1 },
  W: { key: 'W', name: 'Horizontal backward', dr: 0, dc: -1 },
  S: { key: 'S', name: 'Vertical downward', dr: 1, dc: 0 },
  N: { key: 'N', name: 'Vertical upward', dr: -1, dc: 0 },
  SE: { key: 'SE', name: 'Diagonal downward-right', dr: 1, dc: 1 },
  SW: { key: 'SW', name: 'Diagonal downward-left', dr: 1, dc: -1 },
  NE: { key: 'NE', name: 'Diagonal upward-right', dr: -1, dc: 1 },
  NW: { key: 'NW', name: 'Diagonal upward-left', dr: -1, dc: -1 },
});

/** Theme colours (the same values live as CSS variables in style.css). */
export const THEMES = Object.freeze({
  pink: { background: '#FCE4EF', primary: '#EC4899', dark: '#BE185D', accent: '#F9A8D4', surface: '#FFF5FA' },
  purple: { background: '#EEE7FF', primary: '#9B7EDE', dark: '#6741A5', accent: '#C4B5FD', surface: '#F8F5FF' },
  blue: { background: '#DCEEFF', primary: '#69A9DC', dark: '#28649B', accent: '#A5D5F5', surface: '#F2F9FF' },
});

/** Settings shared by every round's puzzle generation. */
export const GENERATOR_SETTINGS = Object.freeze({
  maxAttemptsPerWord: 400, // random start/direction attempts before the systematic fallback
  candidatesPerWord: 14, // valid spots collected before choosing one
  maxRegenerations: 80, // full rebuilds allowed before giving up
});

/**
 * Difficulty levers per round:
 *  - directionWeights: how often each direction is tried (higher = more common)
 *  - overlapBias:      0–1 chance of choosing the spot that shares the most letters
 *  - decoyLetterRatio: 0–1 share of filler letters taken from the round's own words
 *  - decoyFragments:   number of partial "false start" words hidden in the filler
 */
export const ROUNDS = Object.freeze([
  {
    round: 1,
    title: 'MATRIC LEVEL',
    difficulty: 'Matric level',
    wordCount: 20,
    gridSize: 13,
    theme: 'pink',
    directionWeights: { E: 6, S: 6, W: 1.2, N: 1.2, SE: 1.5, NE: 1, SW: 0.6, NW: 0.4 },
    overlapBias: 0.1,
    decoyLetterRatio: 0,
    decoyFragments: 0,
  },
  {
    round: 2,
    title: 'UNIVERSITY LEVEL',
    difficulty: 'University level',
    wordCount: 25,
    gridSize: 15,
    theme: 'pink',
    directionWeights: { E: 4, S: 4, W: 2, N: 2, SE: 2, NE: 1.5, SW: 1.2, NW: 1 },
    overlapBias: 0.25,
    decoyLetterRatio: 0.25,
    decoyFragments: 0,
  },
  {
    round: 3,
    title: 'HONOURS LEVEL',
    difficulty: 'Honours level',
    wordCount: 30,
    gridSize: 17,
    theme: 'pink',
    directionWeights: { E: 3, S: 3, W: 2.5, N: 2.5, SE: 2.5, NE: 2, SW: 2, NW: 1.5 },
    overlapBias: 0.4,
    decoyLetterRatio: 0.45,
    decoyFragments: 2,
  },
  {
    round: 4,
    title: "MASTER'S LEVEL",
    difficulty: "Master's level",
    wordCount: 35,
    gridSize: 19,
    theme: 'purple',
    directionWeights: { E: 2, S: 2, W: 2.5, N: 2.5, SE: 2.5, NE: 2.5, SW: 2.5, NW: 2.5 },
    overlapBias: 0.6,
    decoyLetterRatio: 0.6,
    decoyFragments: 4,
  },
  {
    round: 5,
    title: 'PHD LEVEL',
    difficulty: 'PhD level',
    wordCount: 40,
    gridSize: 20,
    theme: 'purple',
    directionWeights: { E: 1.5, S: 1.5, W: 2.5, N: 2.5, SE: 3, NE: 3, SW: 3, NW: 3 },
    overlapBias: 0.65,
    decoyLetterRatio: 0.75,
    decoyFragments: 6,
  },
  {
    round: 6,
    title: 'EXTREMELY DIFFICULT',
    difficulty: 'Extremely difficult',
    wordCount: 45,
    gridSize: 23,
    theme: 'blue',
    directionWeights: { E: 1.2, S: 1.2, W: 2.5, N: 2.5, SE: 3, NE: 3, SW: 3.2, NW: 3.2 },
    overlapBias: 0.75,
    decoyLetterRatio: 0.85,
    decoyFragments: 9,
  },
  {
    round: 7,
    title: 'ALMOST IMPOSSIBLE',
    difficulty: 'Almost impossible',
    wordCount: 50,
    gridSize: 25,
    theme: 'blue',
    directionWeights: { E: 1, S: 1, W: 2.5, N: 2.5, SE: 3, NE: 3, SW: 3.5, NW: 3.5 },
    overlapBias: 0.85,
    decoyLetterRatio: 0.9,
    decoyFragments: 12,
  },
]);

export const TOTAL_ROUNDS = ROUNDS.length;

/** Returns the configuration for a round (1–7) or throws if it doesn't exist. */
export function getRoundConfig(roundNumber) {
  const config = ROUNDS.find((round) => round.round === roundNumber);
  if (!config) {
    throw new RangeError(`Round ${roundNumber} does not exist. Valid rounds are 1–${TOTAL_ROUNDS}.`);
  }
  return config;
}