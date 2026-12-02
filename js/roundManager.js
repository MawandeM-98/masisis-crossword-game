/**
 * roundManager.js
 * Round loading, found-word handling, round completion and progression
 * through all seven rounds to the final victory screen.
 */
import { getRoundConfig, TOTAL_ROUNDS } from './gameConfig.js';
import { getWordsForRound } from './wordBank.js';
import { generateWordSearch } from './wordGenerator.js';
import { detectSelectedWord } from './wordSelection.js';
import { startTimer, stopTimer, resetTimer, formatElapsedTime } from './timer.js';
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
 * Loads a round: applies its theme, builds a brand-new puzzle, renders it
 * and starts the stopwatch. The round is only shown if every word was placed.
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
  return true;
}

/** Starts a brand-new game (clears all previous round results). */
export function startNewGame(roundNumber = 1) {
  resetGameState();
  return loadRound(roundNumber);
}

/** True while the player is allowed to select letters. */
export function isRoundPlayable() {
  return gameState.currentWords.length > 0 && !gameState.isRoundCompleted;
}

/** True while a round is under way (used to ask before leaving). */
export function isRoundInProgress() {
  return gameState.isTimerRunning && !gameState.isRoundCompleted;
}

/**
 * Records a found word once, updates the grid, word list and progress.
 * Returns false if the word was already found (so it can never be counted twice).
 */
export function markWordFoundInRound(word, cells) {
  if (gameState.isRoundCompleted) return false;
  const entry = addFoundWord(word, cells);
  if (!entry) return false;

  markWordFound(entry);
  updateProgress(getProgress());

  if (getRemainingWords().length === 0) completeRound();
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

/** Leaves the current round (stopwatch stops, round progress is discarded). */
export function abandonRound() {
  resetTimer();
  gameState.isRoundCompleted = false;
  gameState.currentWords = [];
}