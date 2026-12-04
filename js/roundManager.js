/**
 * roundManager.js
 * Round loading, found-word handling, round completion, progression through all
 * seven rounds, and pause / save / resume.
 */
import { getRoundConfig, TOTAL_ROUNDS } from './gameConfig.js';
import { getWordsForRound } from './wordBank.js';
import { generateWordSearch, validateGeneratedPuzzle } from './wordGenerator.js';
import { detectSelectedWord, readLetters } from './wordSelection.js';
import { startTimer, stopTimer, resetTimer, getElapsedTime, formatElapsedTime } from './timer.js';
import { saveProgress, loadProgress, clearProgress } from './saveManager.js';
import {
  gameState,
  startRoundState,
  resetGameState,
  getCompletedRoundCount,
  addFoundWord,
  getRemainingWords,
  getProgress,
  recordRoundResult,
  getGameTotals,
} from './gameState.js';
import {
  setTheme,
  showScreen,
  renderRound,
  renderRoundDots,
  renderGenerationError,
  markWordFound,
  updateProgress,
  updateTimerDisplay,
  setSelectionPreview,
  flashInvalidSelection,
  showRoundComplete,
  renderVictory,
  hideAllOverlays,
  launchConfetti,
} from './ui.js';

const CELEBRATION_DELAY_MS = 650; // lets the last word's animation play first

/* --------------------------------------------------------------------------
   Building and loading rounds
   -------------------------------------------------------------------------- */

/** Generates a fresh, validated puzzle for a round. Throws if that is impossible. */
export function buildRoundPuzzle(roundNumber) {
  const config = getRoundConfig(roundNumber);
  const words = getWordsForRound(roundNumber);

  if (words.length !== config.wordCount) {
    throw new Error(
      `Round ${roundNumber} needs exactly ${config.wordCount} words but wordBank.js has ${words.length}.`,
    );
  }

  return generateWordSearch(words, config.gridSize, {
    directionWeights: config.directionWeights,
    overlapBias: config.overlapBias,
    decoyLetterRatio: config.decoyLetterRatio,
    decoyFragments: config.decoyFragments,
  });
}

/**
 * Loads a round: applies its theme, builds a brand-new puzzle, renders it,
 * starts the stopwatch and saves. The round is only shown if every word was placed.
 * Returns true on success.
 */
export function loadRound(roundNumber) {
  const config = getRoundConfig(roundNumber);
  hideAllOverlays();
  resetTimer();
  setTheme(config.theme);
  showScreen('game');

  let puzzle;
  try {
    puzzle = buildRoundPuzzle(roundNumber);
  } catch (error) {
    console.error(error);
    gameState.currentRound = roundNumber;
    renderGenerationError(config, error.message);
    return false;
  }

  startRoundState(roundNumber, config, puzzle);
  renderRound(config, puzzle, getCompletedRoundCount());
  startTimer(updateTimerDisplay);
  saveGame();
  return true;
}

/** Starts a brand-new game from Round 1 (or a debug round), erasing any saved progress. */
export function startNewGame(roundNumber = 1) {
  clearProgress();
  resetGameState();
  return loadRound(roundNumber);
}

/* --------------------------------------------------------------------------
   Round status
   -------------------------------------------------------------------------- */

/** True while a round is on screen and not yet finished (playing or paused). */
export function isRoundActive() {
  return gameState.currentWords.length > 0 && !gameState.isRoundCompleted;
}

/** True while the player is allowed to select letters. */
export function isRoundPlayable() {
  return isRoundActive() && !gameState.isPaused;
}

/* --------------------------------------------------------------------------
   Finding words
   -------------------------------------------------------------------------- */

/**
 * Records a found word once, updates the grid, word list and progress, and saves.
 * Returns false if the word was already found (so it can never be counted twice).
 */
export function markWordFoundInRound(word, cells) {
  if (gameState.isRoundCompleted) return false;
  const entry = addFoundWord(word, cells);
  if (!entry) return false;

  markWordFound(entry);
  updateProgress(getProgress());

  if (getRemainingWords().length === 0) completeRound();
  else saveGame();
  return true;
}

/** Called when the player releases a drag. */
export function submitSelection(cells, letters) {
  if (!isRoundPlayable() || cells.length < 2) {
    setSelectionPreview('');
    return;
  }

  const word = detectSelectedWord(gameState.currentGrid, cells, getRemainingWords());
  if (word) {
    markWordFoundInRound(word, cells);
    setSelectionPreview(gameState.isRoundCompleted ? '🎉 All words found!' : `✓ ${word}`);
    return;
  }

  const alreadyFound = detectSelectedWord(
    gameState.currentGrid,
    cells,
    gameState.foundWords.map((entry) => entry.word),
  );
  setSelectionPreview(alreadyFound ? `${alreadyFound} is already found` : `✗ ${letters}`);
  if (!alreadyFound) flashInvalidSelection(cells);
}

/* --------------------------------------------------------------------------
   Completion and progression
   -------------------------------------------------------------------------- */

/** Runs once, the moment the last word is found. */
export function completeRound() {
  if (gameState.isRoundCompleted) return;

  const elapsed = stopTimer(); // stops immediately, before any animation
  gameState.isRoundCompleted = true;

  const config = gameState.currentConfig;
  recordRoundResult({
    round: config.round,
    name: config.name,
    wordCount: config.wordCount,
    gridSize: config.gridSize,
    elapsedTime: elapsed,
  });
  renderRoundDots(config.round, getCompletedRoundCount());

  // Save "next round ready". After Round 7 the game is over, so the save is removed.
  if (config.round === TOTAL_ROUNDS) clearProgress();
  else saveGame();

  window.setTimeout(() => {
    showRoundComplete({
      round: config.round,
      wordCount: config.wordCount,
      time: formatElapsedTime(elapsed),
      isFinalRound: config.round === TOTAL_ROUNDS,
    });
    launchConfetti();
  }, CELEBRATION_DELAY_MS);
}

/** PLAY NEXT ROUND: loads the next round, or the victory screen after Round 7. */
export function loadNextRound() {
  if (!gameState.isRoundCompleted) return;
  if (gameState.currentRound >= TOTAL_ROUNDS) {
    showFinalResults();
    return;
  }
  loadRound(gameState.currentRound + 1);
}

/** The final victory screen with every round's time. */
export function showFinalResults() {
  hideAllOverlays();
  clearProgress();
  const totals = getGameTotals();
  renderVictory({
    roundsCompleted: totals.roundsCompleted,
    totalRounds: TOTAL_ROUNDS,
    totalWords: totals.totalWords,
    totalTime: formatElapsedTime(totals.totalTime),
    fastest: totals.fastest
      ? `R${totals.fastest.round} · ${formatElapsedTime(totals.fastest.elapsedTime)}`
      : '—',
    rows: gameState.roundResults.map((result) => ({
      round: result.round,
      name: result.name,
      words: result.wordCount,
      grid: `${result.gridSize} × ${result.gridSize}`,
      time: formatElapsedTime(result.elapsedTime),
    })),
  });
  showScreen('victory');
  launchConfetti(220);
}

/* --------------------------------------------------------------------------
   Pause
   -------------------------------------------------------------------------- */

/** Freezes the stopwatch and saves. Returns true if the round was paused. */
export function pauseRound() {
  if (!isRoundActive() || gameState.isPaused) return false;
  stopTimer();
  gameState.isPaused = true;
  saveGame();
  return true;
}

/** Restarts the stopwatch from exactly where it was paused. */
export function resumeRound() {
  if (!isRoundActive() || !gameState.isPaused) return false;
  gameState.isPaused = false;
  startTimer(updateTimerDisplay, gameState.elapsedTime);
  return true;
}

/** Leaves the game screen: pauses and saves (nothing is lost), then clears the board state. */
export function saveAndLeaveRound() {
  if (isRoundActive()) {
    pauseRound();
    saveGame();
  }
  resetTimer();
  gameState.currentWords = [];
  gameState.isPaused = false;
}

/** Numbers shown on the pause screen. */
export function getPauseSummary() {
  const config = gameState.currentConfig;
  const progress = getProgress();
  return {
    round: config.round,
    title: config.title,
    found: progress.found,
    total: progress.total,
    time: formatElapsedTime(getElapsedTime()),
  };
}

/* --------------------------------------------------------------------------
   Save and resume
   -------------------------------------------------------------------------- */

/** Builds the data written to storage, or null if there's nothing worth saving. */
function createSnapshot() {
  const roundResults = gameState.roundResults;

  if (gameState.isRoundCompleted) {
    const nextRound = gameState.currentRound + 1;
    if (nextRound > TOTAL_ROUNDS) return null;
    return { round: nextRound, inRound: false, puzzle: null, foundWords: [], elapsedTime: 0, roundResults };
  }

  if (!gameState.currentWords.length || !gameState.currentConfig) return null;

  return {
    round: gameState.currentRound,
    inRound: true,
    puzzle: {
      size: gameState.currentConfig.gridSize,
      grid: gameState.currentGrid,
      words: gameState.currentWords,
      placements: gameState.placements,
    },
    foundWords: gameState.foundWords.map(({ word, cells }) => ({ word, cells })),
    elapsedTime: Math.round(getElapsedTime()),
    roundResults,
  };
}

/** Saves the current game. Safe to call at any time. */
export function saveGame() {
  const snapshot = createSnapshot();
  return snapshot ? saveProgress(snapshot) : false;
}

/** Erases the saved game (used by START OVER). */
export function discardSavedGame() {
  clearProgress();
}

/** A short description of the saved game for the landing page, or null if there isn't one. */
export function getSavedGameSummary() {
  const save = loadProgress(TOTAL_ROUNDS);
  if (!save) return null;

  const config = getRoundConfig(save.round);
  return {
    round: save.round,
    title: config.title,
    inRound: save.inRound,
    found: save.inRound ? save.foundWords.length : 0,
    total: config.wordCount,
    time: formatElapsedTime(save.elapsedTime),
    roundsDone: save.roundResults.length,
    savedAt: save.savedAt,
  };
}

/** True if a found-word entry really spells its word on the saved grid. */
function isFoundEntryValid(grid, entry) {
  const letters = readLetters(grid, entry.cells);
  return letters === entry.word || [...letters].reverse().join('') === entry.word;
}

/**
 * RESUME: restores the saved round exactly (same grid, same found words,
 * same stopwatch time) and continues the clock. Returns true on success.
 */
export function resumeSavedGame() {
  const save = loadProgress(TOTAL_ROUNDS);
  if (!save) return false;

  resetGameState();
  save.roundResults.forEach((result) => recordRoundResult(result));

  // The previous round was finished: start the next one fresh.
  if (!save.inRound) return loadRound(save.round);

  const config = getRoundConfig(save.round);
  const puzzle = {
    size: save.puzzle.size,
    grid: save.puzzle.grid,
    words: save.puzzle.words,
    placements: save.puzzle.placements,
  };

  // If the saved grid doesn't match this version of the game, start that round fresh.
  const fits =
    puzzle.size === config.gridSize &&
    puzzle.words.length === config.wordCount &&
    validateGeneratedPuzzle(puzzle, puzzle.words).valid;
  if (!fits) return loadRound(save.round);

  hideAllOverlays();
  resetTimer();
  setTheme(config.theme);
  showScreen('game');

  startRoundState(save.round, config, puzzle);
  renderRound(config, puzzle, getCompletedRoundCount());

  save.foundWords
    .filter((entry) => isFoundEntryValid(puzzle.grid, entry))
    .forEach((entry) => {
      const restored = addFoundWord(entry.word, entry.cells);
      if (restored) markWordFound(restored);
    });
  updateProgress(getProgress());

  startTimer(updateTimerDisplay, save.elapsedTime);
  setSelectionPreview(`Welcome back! ${getProgress().remaining} words to go.`);
  return true;
}