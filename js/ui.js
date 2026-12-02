/**
 * ui.js
 * Screen rendering and DOM updates. Game logic lives elsewhere; these functions
 * only draw what they are given.
 * Phase 5: adds selection highlighting and found-word marking.
 */
import { THEMES, TOTAL_ROUNDS } from './gameConfig.js';
import { createElement } from './utils.js';

const SCREENS = {
  landing: 'screen-landing',
  instructions: 'screen-instructions',
  game: 'screen-game',
  victory: 'screen-victory',
};

const SVG_NS = 'http://www.w3.org/2000/svg';

/** cellElements[row][col] → the DOM cell, cached for fast updates during play. */
let cellElements = [];

/* --------------------------------------------------------------------------
   Screens, theme, hero and overlays
   -------------------------------------------------------------------------- */

/** Shows one screen, hides the rest, scrolls to the top and moves focus. */
export function showScreen(name) {
  const targetId = SCREENS[name];
  if (!targetId) {
    console.warn(`Unknown screen: ${name}`);
    return;
  }

  Object.values(SCREENS).forEach((id) => {
    const screen = document.getElementById(id);
    if (screen) screen.hidden = id !== targetId;
  });

  window.scrollTo({ top: 0, behavior: 'auto' });

  const focusTarget = document.querySelector(`#${targetId} [data-screen-focus]`);
  if (focusTarget) focusTarget.focus({ preventScroll: true });
}

/** Switches the colour theme: 'pink' | 'purple' | 'blue'. */
export function setTheme(theme) {
  document.body.dataset.theme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && THEMES[theme]) meta.setAttribute('content', THEMES[theme].background);
}

/**
 * Shows the "Made for:" badge only once assets/images/masisi-hero.jpeg has loaded,
 * so a missing photo never leaves an empty badge on the landing page.
 */
export function initMadeForBadge() {
  const badge = document.getElementById('made-for');
  const image = document.getElementById('made-for-image');
  if (!badge || !image) return;

  const show = () => badge.classList.remove('is-missing');
  const hide = () => badge.classList.add('is-missing');

  image.addEventListener('load', show);
  image.addEventListener('error', hide);

  // The image may have finished (or failed) before this module ran.
  if (image.complete) {
    if (image.naturalWidth > 0) show();
    else hide();
  }
}

/** Opens a modal overlay and focuses its title. */
export function showOverlay(id) {
  const overlay = document.getElementById(id);
  if (!overlay) return;
  overlay.hidden = false;
  const title = overlay.querySelector('[tabindex="-1"]');
  if (title) title.focus({ preventScroll: true });
}

/** Closes a modal overlay. */
export function hideOverlay(id) {
  const overlay = document.getElementById(id);
  if (overlay) overlay.hidden = true;
}

/** Closes every open overlay. */
export function hideAllOverlays() {
  document.querySelectorAll('.overlay').forEach((overlay) => {
    overlay.hidden = true;
  });
}

/* --------------------------------------------------------------------------
   Round rendering
   -------------------------------------------------------------------------- */

/** Draws everything for a newly loaded round. */
export function renderRound(config, puzzle, completedRounds) {
  clearGenerationError();
  renderRoundHeader(config);
  renderRoundDots(config.round, completedRounds);
  renderGrid(puzzle.grid);
  renderWordList(puzzle.words);
  updateProgress({ found: 0, total: puzzle.words.length, remaining: puzzle.words.length, percent: 0 });
  setSelectionPreview('');
}

export function renderRoundHeader(config) {
  document.getElementById('round-label').textContent = `ROUND ${config.round}`;
  document.getElementById('difficulty-label').textContent = config.title;
  document.getElementById('words-total').textContent = config.wordCount;
  document.getElementById('grid-size-label').textContent = `${config.gridSize} × ${config.gridSize}`;
  document.getElementById('timer-display').textContent = '00:00:00';
}

/** Seven dots: completed rounds filled, the current round highlighted. */
export function renderRoundDots(currentRound, completedRounds) {
  const list = document.getElementById('round-dots');
  const fragment = document.createDocumentFragment();

  for (let round = 1; round <= TOTAL_ROUNDS; round += 1) {
    const dot = createElement('li', { className: 'round-dot' });
    let status = 'locked';
    if (round === currentRound) {
      dot.classList.add('is-current');
      status = 'current';
    } else if (round <= completedRounds) {
      dot.classList.add('is-done');
      status = 'completed';
    }
    dot.setAttribute('aria-label', `Round ${round}: ${status}`);
    fragment.append(dot);
  }

  list.replaceChildren(fragment);
}

/** Builds the letter grid. Cells carry only their letter and position, never the answer key. */
export function renderGrid(grid) {
  const gridElement = document.getElementById('letter-grid');
  const size = grid.length;
  const fragment = document.createDocumentFragment();

  cellElements = grid.map((row, r) =>
    row.map((letter, c) => {
      const cell = createElement('div', {
        className: 'cell',
        text: letter,
        dataset: { row: r, col: c },
      });
      fragment.append(cell);
      return cell;
    }),
  );

  gridElement.hidden = false;
  gridElement.style.setProperty('--cols', size);
  gridElement.classList.toggle('is-dense', size >= 20);
  gridElement.setAttribute('role', 'group');
  gridElement.setAttribute('aria-label', `Letter grid, ${size} by ${size}. Drag across letters to select a word.`);
  gridElement.replaceChildren(fragment);
}

/** Returns the DOM element for a grid cell (used by selection and debug tools). */
export function getCellElement(row, col) {
  return cellElements[row]?.[col] ?? null;
}

function createCheckIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 12 12');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M2.5 6.2 L5 8.6 L9.5 3.4');
  svg.append(path);
  return svg;
}

/** Renders the word list alphabetically, every word in its unchecked state. */
export function renderWordList(words) {
  const list = document.getElementById('word-list');
  const fragment = document.createDocumentFragment();

  [...words].sort().forEach((word) => {
    const item = createElement('li', { className: 'word', dataset: { word } });
    const check = createElement('span', { className: 'word__check' });
    check.append(createCheckIcon());
    const text = createElement('span', { className: 'word__text', text: word });
    const status = createElement('span', { className: 'sr-only', text: ' (not found yet)' });
    item.append(check, text, status);
    fragment.append(item);
  });

  list.replaceChildren(fragment);
}

/** Updates the counter, pill, progress bar and words remaining. */
export function updateProgress({ found, total, remaining, percent }) {
  document.getElementById('progress-text').textContent = `${found} / ${total} words found`;
  document.getElementById('words-pill').textContent = `${found} / ${total}`;
  document.getElementById('words-remaining').textContent = remaining;

  const bar = document.getElementById('progress-bar');
  bar.setAttribute('aria-valuemax', total);
  bar.setAttribute('aria-valuenow', found);
  document.getElementById('progress-fill').style.setProperty('--progress', `${percent}%`);
}

/** Text shown under the grid while dragging (the letters selected so far). */
export function setSelectionPreview(text) {
  document.getElementById('selection-preview').textContent = text;
}

/* --------------------------------------------------------------------------
   Selection and found words
   -------------------------------------------------------------------------- */

let selectedElements = [];

/** Highlights the cells currently being dragged over. */
export function highlightSelection(cells) {
  clearSelectionHighlight();
  selectedElements = cells.map(({ row, col }) => getCellElement(row, col)).filter(Boolean);
  selectedElements.forEach((cell) => cell.classList.add('is-selecting'));
}

export function clearSelectionHighlight() {
  selectedElements.forEach((cell) => cell.classList.remove('is-selecting'));
  selectedElements = [];
}

/** Briefly shakes the cells of a selection that isn't a word. */
export function flashInvalidSelection(cells) {
  const elements = cells.map(({ row, col }) => getCellElement(row, col)).filter(Boolean);
  elements.forEach((cell) => cell.classList.add('is-invalid'));
  window.setTimeout(() => elements.forEach((cell) => cell.classList.remove('is-invalid')), 350);
}

/** Adds an animation class and removes it when the animation ends. */
function playOnce(element, className) {
  element.classList.remove(className);
  void element.offsetWidth; // restart the animation if it's already applied
  element.classList.add(className);
  window.setTimeout(() => element.classList.remove(className), 700);
}

function setFoundColour(element, colourIndex) {
  for (let i = 0; i < 8; i += 1) element.classList.remove(`found-${i}`);
  element.classList.add(`found-${colourIndex}`);
}

/** Colours a found word's cells and crosses it off the word list. */
export function markWordFound({ word, cells, colourIndex }) {
  cells.forEach(({ row, col }, i) => {
    const cell = getCellElement(row, col);
    if (!cell) return;
    cell.classList.add('is-found');
    setFoundColour(cell, colourIndex);
    window.setTimeout(() => playOnce(cell, 'just-found'), i * 35);
  });

  const item = document.querySelector(`#word-list [data-word="${word}"]`);
  if (item) {
    item.classList.add('is-found');
    setFoundColour(item, colourIndex);
    item.querySelector('.sr-only').textContent = ' (found)';
    playOnce(item, 'just-found');
  }
}

/* --------------------------------------------------------------------------
   Generation failure (only shown if a puzzle could not be built)
   -------------------------------------------------------------------------- */

export function renderGenerationError(config, message) {
  renderRoundHeader(config);
  document.getElementById('word-list').replaceChildren();
  document.getElementById('letter-grid').hidden = true;
  clearGenerationError();

  const box = createElement('div', { className: 'page-header', attrs: { id: 'generation-error', role: 'alert' } });
  box.append(
    createElement('p', { className: 'board-hint', text: `This puzzle could not be built. ${message}` }),
    createElement('button', {
      className: 'btn btn--primary',
      text: 'TRY AGAIN',
      attrs: { type: 'button' },
      dataset: { action: 'retry-round' },
    }),
  );
  document.getElementById('board-scroll').append(box);
}

function clearGenerationError() {
  document.getElementById('generation-error')?.remove();
}

/* --------------------------------------------------------------------------
   Developer debug panel (only visible with ?debug in the URL)
   -------------------------------------------------------------------------- */

export function showDebugPanel() {
  document.getElementById('debug-panel').hidden = false;
}

export function hideDebugPanel() {
  document.getElementById('debug-panel').hidden = true;
}

export function writeDebugOutput(text) {
  document.getElementById('debug-output').textContent = text;
}

/** Outlines (or un-outlines) every hidden word's cells. */
export function setDebugReveal(placements, enabled) {
  cellElements.flat().forEach((cell) => cell.classList.remove('is-debug'));
  if (!enabled) return;

  placements.forEach((placement) => {
    placement.cells.forEach(({ row, col }) => getCellElement(row, col)?.classList.add('is-debug'));
  });
}