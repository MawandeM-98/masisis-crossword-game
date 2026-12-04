/**
 * gameState.js
 * The single, central game state object and the functions allowed to change it.
 * Other modules read gameState but update it only through these functions.
 */

function createInitialState() {
  return {
    currentRound: 1,
    currentConfig: null,
    currentGrid: [],
    currentWords: [],
    placements: [], // hidden answer key (word coordinates); never rendered for players
    foundWords: [], // [{ word, cells, colourIndex }]
    timerStart: null,
    elapsedTime: 0,
    isTimerRunning: false,
    isPaused: false,
    isRoundCompleted: false,
    selectedCells: [],
    roundResults: [], // [{ round, title, wordCount, gridSize, elapsedTime }]
  };
}

export const gameState = createInitialState();

/** Resets everything, including results from earlier rounds (used by Play Again). */
export function resetGameState() {
  Object.assign(gameState, createInitialState());
}

/** Prepares the state for a freshly generated round. */
export function startRoundState(roundNumber, config, puzzle) {
  Object.assign(gameState, {
    currentRound: roundNumber,
    currentConfig: config,
    currentGrid: puzzle.grid,
    currentWords: [...puzzle.words],
    placements: puzzle.placements,
    foundWords: [],
    timerStart: null,
    elapsedTime: 0,
    isTimerRunning: false,
    isPaused: false,
    isRoundCompleted: false,
    selectedCells: [],
  });
}

export function isWordFound(word) {
  return gameState.foundWords.some((entry) => entry.word === word);
}

/**
 * Records a discovered word exactly once.
 * Returns the new entry, or null if the word is not in this round or was already found.
 */
export function addFoundWord(word, cells) {
  if (!gameState.currentWords.includes(word) || isWordFound(word)) return null;

  const entry = {
    word,
    cells: cells.map(({ row, col }) => ({ row, col })),
    colourIndex: gameState.foundWords.length % 8,
  };
  gameState.foundWords.push(entry);
  return entry;
}

export function getRemainingWords() {
  return gameState.currentWords.filter((word) => !isWordFound(word));
}

export function getProgress() {
  const total = gameState.currentWords.length;
  const found = gameState.foundWords.length;
  return {
    found,
    total,
    remaining: total - found,
    percent: total ? Math.round((found / total) * 100) : 0,
  };
}

/** Saves (or replaces) the result of a completed round. */
export function recordRoundResult(result) {
  gameState.roundResults = gameState.roundResults
    .filter((entry) => entry.round !== result.round)
    .concat(result)
    .sort((a, b) => a.round - b.round);
}

export function getCompletedRoundCount() {
  return gameState.roundResults.length;
}

/** Totals for the final victory screen. */
export function getGameTotals() {
  const results = gameState.roundResults;
  const totalTime = results.reduce((sum, result) => sum + result.elapsedTime, 0);
  const totalWords = results.reduce((sum, result) => sum + result.wordCount, 0);
  const fastest = results.reduce(
    (best, result) => (!best || result.elapsedTime < best.elapsedTime ? result : best),
    null,
  );
  return { roundsCompleted: results.length, totalWords, totalTime, fastest };
}