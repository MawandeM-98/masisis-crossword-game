/**
 * saveManager.js
 * Saves and loads game progress in the browser's localStorage, so a player can
 * pause, close the tab and come back later to exactly where they left off.
 *
 * The save lives on this device and in this browser only. Private/incognito
 * windows forget it when they close.
 */

const STORAGE_KEY = 'masisi-crossword-save';
const SAVE_VERSION = 1;

/**
 * Snapshot shape (written by roundManager.createSnapshot):
 * {
 *   round: 1–7,            the round to continue
 *   inRound: boolean,      true = mid-round (puzzle saved); false = round not started yet
 *   puzzle: { size, grid, words, placements } | null,
 *   foundWords: [{ word, cells: [{ row, col }] }],
 *   elapsedTime: number,   milliseconds already on the stopwatch
 *   roundResults: [{ round, name, wordCount, gridSize, elapsedTime }]
 * }
 */

/** Writes the snapshot. Returns false if the browser blocks storage (e.g. it's full). */
export function saveProgress(snapshot) {
  try {
    const payload = { version: SAVE_VERSION, savedAt: Date.now(), ...snapshot };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/** Removes any saved game. */
export function clearProgress() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable: nothing to clear.
  }
}

function isValidCell(cell, size) {
  return (
    cell &&
    Number.isInteger(cell.row) &&
    Number.isInteger(cell.col) &&
    cell.row >= 0 &&
    cell.col >= 0 &&
    cell.row < size &&
    cell.col < size
  );
}

/** Basic shape checks so a damaged or out-of-date save can never break the game. */
function isValidSave(data, totalRounds) {
  if (!data || data.version !== SAVE_VERSION) return false;
  if (!Number.isInteger(data.round) || data.round < 1 || data.round > totalRounds) return false;
  if (!Array.isArray(data.roundResults) || typeof data.elapsedTime !== 'number' || data.elapsedTime < 0) return false;
  if (!data.inRound) return true;

  const { puzzle } = data;
  if (!puzzle || !Array.isArray(puzzle.grid) || !Array.isArray(puzzle.words) || !Array.isArray(puzzle.placements)) {
    return false;
  }
  const size = puzzle.size;
  if (!Array.isArray(data.foundWords)) return false;
  return data.foundWords.every(
    (entry) =>
      puzzle.words.includes(entry.word) &&
      Array.isArray(entry.cells) &&
      entry.cells.length === entry.word.length &&
      entry.cells.every((cell) => isValidCell(cell, size)),
  );
}

/**
 * Returns the saved game, or null if there isn't a usable one.
 * A broken save is deleted so it can't cause problems again.
 */
export function loadProgress(totalRounds) {
  let data = null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    data = JSON.parse(raw);
  } catch {
    clearProgress();
    return null;
  }

  if (!isValidSave(data, totalRounds)) {
    clearProgress();
    return null;
  }
  return data;
}