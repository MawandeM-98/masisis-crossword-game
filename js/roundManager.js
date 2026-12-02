/**
 * roundManager.js
 * Round loading and found-word handling.
 * Phase 5: checks finished selections and records found words.
 * (The stopwatch, completion screen and progression are added in Phases 6–7.)
 */
import { getRoundConfig } from './gameConfig.js';
import { getWordsForRound } from './wordBank.js';
import { generateWordSearch } from './wordGenerator.js';
import { detectSelectedWord } from './wordSelection.js';
import {
  gameState,
  startRoundState,
  getCompletedRoundCount,
  addFoundWord,
  getRemainingWords,
  getProgress,
} from './gameState.js';
import {
  setTheme,
  showScreen,
  renderRound,
  renderGenerationError,
  markWordFound,
  updateProgress,
  setSelectionPreview,
  flashInvalidSelection,
} from './ui.js';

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
 * Loads a round: applies its theme, builds a brand-new puzzle and renders it.
 * The round is only displayed if every word was placed and validated.
 * Returns true on success.
 */
export function loadRound(roundNumber) {
  const config = getRoundConfig(roundNumber);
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
  return true;
}

/** True while the player is allowed to select letters. */
export function isRoundPlayable() {
  return gameState.currentWords.length > 0 && !gameState.isRoundCompleted;
}

/**
 * Records a found word once, updates the grid, word list and progress.
 * Returns false if the word was already found (so it can never be counted twice).
 */
export function markWordFoundInRound(word, cells) {
  const entry = addFoundWord(word, cells);
  if (!entry) return false;

  markWordFound(entry);
  updateProgress(getProgress());

  if (getRemainingWords().length === 0) finishRound();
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
    if (!gameState.isRoundCompleted) setSelectionPreview(`✓ ${word}`);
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

/** Phase 5 placeholder for the end of a round: stops further selections. */
function finishRound() {
  gameState.isRoundCompleted = true;
  setSelectionPreview(`🎉 All ${gameState.currentWords.length} words found!`);
}