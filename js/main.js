/**
 * main.js
 * Application entry point: event wiring and developer debug tools.
 * Phase 4: START ROUND 1 now generates and displays a real puzzle.
 */
import { ROUNDS, TOTAL_ROUNDS } from './gameConfig.js';
import { gameState } from './gameState.js';
import { loadRound, buildRoundPuzzle } from './roundManager.js';
import { validateGeneratedPuzzle, getPuzzleStats } from './wordGenerator.js';
import {
  showScreen,
  setTheme,
  initHeroImage,
  hideAllOverlays,
  showDebugPanel,
  hideDebugPanel,
  writeDebugOutput,
  setDebugReveal,
} from './ui.js';
import { isDebugMode } from './utils.js';

const DEBUG = isDebugMode();
let debugRevealOn = false;

/* --------------------------------------------------------------------------
   Actions: every button declares data-action="..." and is handled here.
   -------------------------------------------------------------------------- */
const actions = {
  'go-instructions': () => {
    setTheme('pink');
    showScreen('instructions');
  },

  'go-home': goHome,

  'start-game': () => startRound(getStartingRound()),

  'retry-round': () => startRound(gameState.currentRound),

  // Phase 4 only: goes straight home. Phase 6 adds the "Leave this round?" dialog.
  'request-leave': goHome,

  'debug-reveal': toggleDebugReveal,

  'debug-validate': runDebugValidation,
};

function goHome() {
  hideAllOverlays();
  hideDebugPanel();
  setTheme('pink');
  showScreen('landing');
}

function startRound(roundNumber) {
  const loaded = loadRound(roundNumber);
  debugRevealOn = false;
  if (!DEBUG) return;
  showDebugPanel(); // only on the game screen, so it never covers other pages
  writeDebugOutput(loaded ? describePuzzle() : 'Puzzle generation failed. See the console.');
}

function handleActionClick(event) {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;

  const handler = actions[trigger.dataset.action];
  if (handler) {
    event.preventDefault();
    handler(trigger);
  }
}

/* --------------------------------------------------------------------------
   Developer debug tools (open the game with ?debug, e.g. index.html?debug)
   Add &round=5 to jump straight to a round: index.html?debug&round=5
   -------------------------------------------------------------------------- */

/** Normal players always start at Round 1. */
function getStartingRound() {
  if (!DEBUG) return 1;
  const requested = Number(new URLSearchParams(window.location.search).get('round'));
  return Number.isInteger(requested) && requested >= 1 && requested <= TOTAL_ROUNDS ? requested : 1;
}

function describePuzzle() {
  const config = gameState.currentConfig;
  if (!config) return 'No round loaded yet.';

  const puzzle = { placements: gameState.placements };
  const stats = getPuzzleStats(puzzle);
  const directions = Object.entries(stats.directions)
    .map(([key, count]) => `${key} ${count}`)
    .join(' · ');

  return [
    `Round ${config.round}: ${config.title} | ${config.gridSize} × ${config.gridSize} | ${gameState.currentWords.length} words`,
    `Reversed ${stats.reversed} · Diagonal ${stats.diagonal} · Shared letters ${stats.intersections}`,
    `Directions: ${directions}`,
  ].join('\n');
}

function describeAnswerKey() {
  return [...gameState.placements]
    .sort((a, b) => a.word.localeCompare(b.word))
    .map((p) => `${p.word.padEnd(22)} row ${p.row + 1}, col ${p.col + 1} → ${p.directionName}`)
    .join('\n');
}

function toggleDebugReveal() {
  debugRevealOn = !debugRevealOn;
  setDebugReveal(gameState.placements, debugRevealOn);
  writeDebugOutput(debugRevealOn ? `${describePuzzle()}\n\n${describeAnswerKey()}` : describePuzzle());
}

/** Validates the current grid, then builds 10 fresh puzzles for every round. */
function runDebugValidation() {
  const lines = [];

  if (gameState.currentConfig) {
    const puzzle = { size: gameState.currentConfig.gridSize, grid: gameState.currentGrid, placements: gameState.placements };
    const check = validateGeneratedPuzzle(puzzle, gameState.currentWords);
    lines.push(
      check.valid
        ? `Current puzzle: VALID (all ${gameState.currentWords.length} words verified in the grid)`
        : `Current puzzle: INVALID\n${check.errors.join('\n')}`,
    );
  }

  lines.push('Stress test: 10 new puzzles per round…');
  writeDebugOutput(lines.join('\n'));

  let index = 0;
  const testNextRound = () => {
    const config = ROUNDS[index];
    let failures = 0;
    const started = performance.now();

    for (let i = 0; i < 10; i += 1) {
      try {
        const puzzle = buildRoundPuzzle(config.round);
        const ok =
          puzzle.grid.length === config.gridSize &&
          puzzle.placements.length === config.wordCount &&
          validateGeneratedPuzzle(puzzle, puzzle.words).valid;
        if (!ok) failures += 1;
      } catch {
        failures += 1;
      }
    }

    const average = ((performance.now() - started) / 10).toFixed(1);
    lines.push(
      `Round ${config.round}: ${config.gridSize}×${config.gridSize}, ${config.wordCount} words → ` +
        `${10 - failures}/10 valid, ${average} ms average`,
    );
    writeDebugOutput(lines.join('\n'));

    index += 1;
    if (index < ROUNDS.length) setTimeout(testNextRound, 0); // keeps the page responsive
  };

  setTimeout(testNextRound, 0);
}

function initDebugMode() {
  if (!DEBUG) return;
  // "Solve" buttons arrive with word selection in Phase 5.
  document.querySelectorAll('[data-action^="debug-solve"]').forEach((button) => {
    button.hidden = true;
  });
}

/* --------------------------------------------------------------------------
   Start-up
   -------------------------------------------------------------------------- */
function initializeApp() {
  // Tells CSS that JavaScript started, which hides the boot warning.
  document.documentElement.classList.add('js-ready');

  initHeroImage();
  setTheme('pink');
  showScreen('landing');
  initDebugMode();

  document.addEventListener('click', handleActionClick);
}

initializeApp();