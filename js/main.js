/**
 * main.js
 * Application entry point: event wiring and developer debug tools.
 * Phases 8–9: adds the MOVE GRID toggle so large grids can be scrolled on phones.
 */
import { ROUNDS, TOTAL_ROUNDS } from './gameConfig.js';
import { gameState } from './gameState.js';
import {
  loadRound,
  startNewGame,
  loadNextRound,
  buildRoundPuzzle,
  isRoundPlayable,
  isRoundInProgress,
  abandonRound,
  submitSelection,
  markWordFoundInRound,
} from './roundManager.js';
import { validateGeneratedPuzzle, getPuzzleStats } from './wordGenerator.js';
import { initWordSelection } from './wordSelection.js';
import {
  showScreen,
  setTheme,
  initMadeForBadge,
  hideAllOverlays,
  showOverlay,
  hideOverlay,
  highlightSelection,
  clearSelectionHighlight,
  setSelectionPreview,
  showDebugPanel,
  hideDebugPanel,
  writeDebugOutput,
  setDebugReveal,
  isGridOverflowing,
  setPanToggleVisible,
  setPanMode,
} from './ui.js';
import { isDebugMode } from './utils.js';

const DEBUG = isDebugMode();
let debugRevealOn = false;
let panMode = false; // true while MOVE GRID is on (finger scrolls instead of selecting)

/* --------------------------------------------------------------------------
   Actions: every button declares data-action="..." and is handled here.
   -------------------------------------------------------------------------- */
const actions = {
  'go-instructions': () => {
    setTheme('pink');
    showScreen('instructions');
  },

  'go-home': goHome,

  // START ROUND 1 always begins a brand-new game.
  'start-game': () => afterRoundLoad(startNewGame(getStartingRound())),

  'retry-round': () => afterRoundLoad(loadRound(gameState.currentRound)),

  // HOME during a round asks first, because leaving loses the round.
  'request-leave': () => {
    if (isRoundInProgress()) showOverlay('overlay-leave');
    else goHome();
  },

  'cancel-leave': () => hideOverlay('overlay-leave'),

  'confirm-leave': goHome,

  'next-round': () => {
    loadNextRound();
    if (!document.getElementById('screen-game').hidden) afterRoundLoad(true);
  },

  'play-again': () => afterRoundLoad(startNewGame(1)),

  'debug-reveal': toggleDebugReveal,

  'debug-validate': runDebugValidation,

  'debug-solve-one': () => solveWords(1),

  'debug-solve-all': () => solveWords(Infinity),
};

function goHome() {
  if (isRoundInProgress()) abandonRound();
  hideAllOverlays();
  hideDebugPanel();
  setTheme('pink');
  showScreen('landing');
}

/** Housekeeping after a round has been (re)loaded. */
function afterRoundLoad(loaded) {
  togglePanMode(false);
  refreshPanToggle();
  debugRevealOn = false;
  if (!DEBUG) return;
  showDebugPanel(); // it lives on the game screen, so it never covers other pages
  writeDebugOutput(loaded ? describePuzzle() : 'Puzzle generation failed. See the console.');
}

/** Escape closes the Leave-round dialog (the safe choice: keep playing). */
function handleKeydown(event) {
  if (event.key === 'Escape' && !document.getElementById('overlay-leave').hidden) {
    hideOverlay('overlay-leave');
  }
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
   MOVE GRID: on phones, the larger grids are wider than the screen. A finger on the
   grid normally selects letters, so this toggle lets the same finger scroll it.
   -------------------------------------------------------------------------- */
function togglePanMode(force) {
  panMode = typeof force === 'boolean' ? force : !panMode;
  setPanMode(panMode);
}

/** Shows MOVE GRID only while the grid is wider than the screen. */
function refreshPanToggle() {
  const needed = isGridOverflowing();
  setPanToggleVisible(needed);
  if (!needed && panMode) togglePanMode(false);
}

function initPanToggle() {
  document.getElementById('pan-toggle').addEventListener('click', () => togglePanMode());
  // Re-check whenever the board changes size (rotation, window resize, new round).
  new ResizeObserver(refreshPanToggle).observe(document.getElementById('board-scroll'));
}

/* --------------------------------------------------------------------------
   Word selection
   -------------------------------------------------------------------------- */
function initSelection() {
  const gridElement = document.getElementById('letter-grid');

  initWordSelection(gridElement, {
    getGrid: () => gameState.currentGrid,
    canSelect: () => !panMode && isRoundPlayable(),
    onSelectionChange: (cells, letters) => {
      gameState.selectedCells = cells;
      highlightSelection(cells);
      setSelectionPreview(letters.split('').join(' '));
    },
    onSelectionEnd: (cells, letters) => {
      gameState.selectedCells = [];
      clearSelectionHighlight();
      submitSelection(cells, letters);
    },
    onSelectionCancel: () => {
      gameState.selectedCells = [];
      clearSelectionHighlight();
      setSelectionPreview('');
    },
  });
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

/** Marks words as found using the hidden answer key (debug only). */
function solveWords(limit) {
  if (!isRoundPlayable()) return;
  const remaining = gameState.placements.filter(
    (placement) => !gameState.foundWords.some((entry) => entry.word === placement.word),
  );
  remaining.slice(0, limit).forEach((placement) => markWordFoundInRound(placement.word, placement.cells));
}

/* --------------------------------------------------------------------------
   Start-up
   -------------------------------------------------------------------------- */
function initializeApp() {
  // Tells CSS that JavaScript started, which hides the boot warning.
  document.documentElement.classList.add('js-ready');

  initMadeForBadge();
  setTheme('pink');
  showScreen('landing');
  initSelection();
  initPanToggle();

  document.addEventListener('click', handleActionClick);
  document.addEventListener('keydown', handleKeydown);
}

initializeApp();