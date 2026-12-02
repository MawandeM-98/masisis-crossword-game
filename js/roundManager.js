// Implemented in a later phase.
/**
 * roundManager.js
 * Round loading (Phase 4). Completion and progression are added in Phases 6–7.
 */
import { getRoundConfig } from './gameConfig.js';
import { getWordsForRound } from './wordBank.js';
import { generateWordSearch } from './wordGenerator.js';
import { gameState, startRoundState, getCompletedRoundCount } from './gameState.js';
import { setTheme, showScreen, renderRound, renderGenerationError } from './ui.js';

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