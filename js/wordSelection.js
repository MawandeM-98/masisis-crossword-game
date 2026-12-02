// Implemented in a later phase.
/**
 * wordSelection.js
 * Mouse, pen and touch selection (one Pointer Events implementation) and word detection.
 *
 * How a drag works:
 *  1. pointerdown records the starting cell and captures the pointer.
 *  2. pointermove snaps the drag to the nearest of the 8 straight directions,
 *     so the selection is always a clean horizontal, vertical or diagonal line.
 *  3. pointerup reads the selected letters and checks them forwards and backwards
 *     against the words that have not been found yet.
 */
import { DIRECTIONS } from './gameConfig.js';
import { reverseString } from './utils.js';

const DIRECTION_LIST = Object.values(DIRECTIONS);

/* --------------------------------------------------------------------------
   Pure logic (no DOM): easy to test and reuse
   -------------------------------------------------------------------------- */

/**
 * Returns the straight line of cells from start towards target.
 * The drag is snapped to the closest of the eight directions and clipped to the grid.
 */
export function getLineCells(start, target, size) {
  const dRow = target.row - start.row;
  const dCol = target.col - start.col;
  if (dRow === 0 && dCol === 0) return [{ row: start.row, col: start.col }];

  // Snap the drag angle to the nearest 45° step.
  const octant = Math.round(Math.atan2(dRow, dCol) / (Math.PI / 4));
  const stepRow = Math.round(Math.sin((octant * Math.PI) / 4));
  const stepCol = Math.round(Math.cos((octant * Math.PI) / 4));

  // How far along that direction the pointer has travelled.
  let length;
  if (stepRow === 0) length = Math.abs(dCol);
  else if (stepCol === 0) length = Math.abs(dRow);
  else length = Math.round((Math.abs(dRow) + Math.abs(dCol)) / 2);

  const cells = [];
  for (let i = 0; i <= length; i += 1) {
    const row = start.row + stepRow * i;
    const col = start.col + stepCol * i;
    if (row < 0 || col < 0 || row >= size || col >= size) break;
    cells.push({ row, col });
  }
  return cells;
}

/** The letters under a list of cells. */
export function readLetters(grid, cells) {
  return cells.map(({ row, col }) => grid[row][col]).join('');
}

/** The direction (E, SW, …) of a straight line of cells, or null for a single cell. */
export function getSelectionDirection(cells) {
  if (cells.length < 2) return null;
  const dr = Math.sign(cells[1].row - cells[0].row);
  const dc = Math.sign(cells[1].col - cells[0].col);
  return DIRECTION_LIST.find((direction) => direction.dr === dr && direction.dc === dc) ?? null;
}

/**
 * Compares the selected letters (forwards and backwards) with the candidate words.
 * Returns the matching word or null.
 */
export function detectSelectedWord(grid, cells, candidateWords) {
  if (cells.length < 2) return null;
  const letters = readLetters(grid, cells);
  const backwards = reverseString(letters);
  return candidateWords.find((word) => word === letters || word === backwards) ?? null;
}

/* --------------------------------------------------------------------------
   Pointer handling
   -------------------------------------------------------------------------- */

/**
 * Connects pointer selection to the grid element.
 * @param {HTMLElement} gridElement  The #letter-grid element (its cells can be re-rendered freely).
 * @param {object} hooks
 *   getGrid()                   → current 2D letter array
 *   canSelect()                 → false while the round is finished or not shown
 *   onSelectionChange(cells, letters)
 *   onSelectionEnd(cells, letters) → called on release (the round manager decides what it means)
 *   onSelectionCancel()
 */
export function initWordSelection(gridElement, hooks) {
  let activePointerId = null;
  let startCell = null;
  let currentCells = [];

  /** Converts a screen position to a grid cell, clamped to the edges. */
  function cellFromPoint(clientX, clientY) {
    const grid = hooks.getGrid();
    const size = grid.length;
    const rect = gridElement.getBoundingClientRect();
    if (!size || rect.width === 0) return null;

    const pitchX = rect.width / size;
    const pitchY = rect.height / size;
    const col = Math.min(size - 1, Math.max(0, Math.floor((clientX - rect.left) / pitchX)));
    const row = Math.min(size - 1, Math.max(0, Math.floor((clientY - rect.top) / pitchY)));
    return { row, col };
  }

  function updateSelection(target) {
    const grid = hooks.getGrid();
    const cells = getLineCells(startCell, target, grid.length);
    const unchanged =
      cells.length === currentCells.length &&
      cells.every((cell, i) => cell.row === currentCells[i].row && cell.col === currentCells[i].col);
    if (unchanged) return;

    currentCells = cells;
    hooks.onSelectionChange(cells, readLetters(grid, cells));
  }

  function reset() {
    const pointerId = activePointerId;
    activePointerId = null; // cleared first so the release below isn't treated as a cancel
    if (pointerId !== null && gridElement.hasPointerCapture(pointerId)) {
      gridElement.releasePointerCapture(pointerId);
    }
    startCell = null;
    currentCells = [];
  }

  function handlePointerDown(event) {
    if (activePointerId !== null) return; // ignore a second finger
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (!event.target.closest('.cell') || !hooks.canSelect()) return;

    event.preventDefault(); // stops text highlighting and touch scrolling
    activePointerId = event.pointerId;
    gridElement.setPointerCapture(event.pointerId);

    startCell = cellFromPoint(event.clientX, event.clientY);
    currentCells = [];
    updateSelection(startCell);
  }

  function handlePointerMove(event) {
    if (event.pointerId !== activePointerId) return;
    event.preventDefault();
    const target = cellFromPoint(event.clientX, event.clientY);
    if (target) updateSelection(target);
  }

  function handlePointerUp(event) {
    if (event.pointerId !== activePointerId) return;
    const cells = currentCells;
    const letters = readLetters(hooks.getGrid(), cells);
    reset();
    hooks.onSelectionEnd(cells, letters);
  }

  function handlePointerCancel(event) {
    if (event.pointerId !== activePointerId) return;
    reset();
    hooks.onSelectionCancel();
  }

  gridElement.addEventListener('pointerdown', handlePointerDown);
  gridElement.addEventListener('pointermove', handlePointerMove);
  gridElement.addEventListener('pointerup', handlePointerUp);
  gridElement.addEventListener('pointercancel', handlePointerCancel);
  gridElement.addEventListener('lostpointercapture', handlePointerCancel);
  gridElement.addEventListener('contextmenu', (event) => event.preventDefault());
  gridElement.addEventListener('dragstart', (event) => event.preventDefault());
}