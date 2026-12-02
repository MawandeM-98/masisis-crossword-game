// Implemented in a later phase.
/**
 * wordGenerator.js
 * Reusable word-search generator: grid creation, randomised placement in eight
 * directions, overlap validation, decoy fragments, filler letters and final validation.
 *
 * This module has no DOM code, so it can be tested in the browser console or in Node.
 */
import { DIRECTIONS, GENERATOR_SETTINGS } from './gameConfig.js';
import { randomInt, randomItem, shuffle } from './utils.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIRECTION_LIST = Object.values(DIRECTIONS);

/**
 * Two words may cross each other, but they may not share a cell while running
 * along the same line (e.g. one word lying on top of part of another word).
 */
const AXIS = { E: 'row', W: 'row', S: 'column', N: 'column', SE: 'diagonal', NW: 'diagonal', NE: 'antidiagonal', SW: 'antidiagonal' };

const DEFAULT_OPTIONS = {
  ...GENERATOR_SETTINGS,
  directionWeights: { E: 1, W: 1, S: 1, N: 1, SE: 1, SW: 1, NE: 1, NW: 1 },
  overlapBias: 0.3,
  decoyLetterRatio: 0,
  decoyFragments: 0,
};

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/* --------------------------------------------------------------------------
   Grid helpers
   -------------------------------------------------------------------------- */

/** Uppercases a word and removes anything that isn't A–Z. */
export function normaliseWord(word) {
  return String(word).toUpperCase().replace(/[^A-Z]/g, '');
}

/** Creates a size × size grid filled with null (empty cells). */
export function createEmptyGrid(size) {
  return Array.from({ length: size }, () => Array(size).fill(null));
}

function createAxisGrid(size) {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => []));
}

/** Lists the cells a word of a given length would occupy. */
export function getLineCells(row, col, direction, length) {
  return Array.from({ length }, (_, i) => ({
    row: row + direction.dr * i,
    col: col + direction.dc * i,
  }));
}

/** A placement counts as "reversed" when it reads right-to-left or bottom-to-top. */
export function isReversedDirection(direction) {
  return direction.dc < 0 || (direction.dc === 0 && direction.dr < 0);
}

export function isDiagonalDirection(direction) {
  return direction.dr !== 0 && direction.dc !== 0;
}

/* --------------------------------------------------------------------------
   Placement
   -------------------------------------------------------------------------- */

/**
 * Checks whether a word can be placed.
 * Returns the number of letters shared with words already on the grid,
 * or -1 if the placement is invalid (off the grid or conflicting letters).
 */
export function validatePlacement(grid, word, row, col, direction, axisGrid = null) {
  const size = grid.length;
  const endRow = row + direction.dr * (word.length - 1);
  const endCol = col + direction.dc * (word.length - 1);

  const inside = (value) => value >= 0 && value < size;
  if (!inside(row) || !inside(col) || !inside(endRow) || !inside(endCol)) return -1;

  let overlaps = 0;
  for (let i = 0; i < word.length; i += 1) {
    const r = row + direction.dr * i;
    const c = col + direction.dc * i;
    const existing = grid[r][c];

    if (existing === null) continue;
    if (existing !== word[i]) return -1;
    if (axisGrid && axisGrid[r][c].includes(AXIS[direction.key])) return -1;
    overlaps += 1;
  }

  // A word lying entirely on letters that are already there would be invisible.
  if (overlaps === word.length) return -1;
  return overlaps;
}

/** Writes a word into the grid and returns its location metadata. */
export function placeWord(grid, word, placement, axisGrid = null) {
  const { row, col, direction } = placement;
  const cells = getLineCells(row, col, direction, word.length);

  cells.forEach((cell, i) => {
    grid[cell.row][cell.col] = word[i];
    if (axisGrid) axisGrid[cell.row][cell.col].push(AXIS[direction.key]);
  });

  return {
    word,
    row,
    col,
    direction: direction.key,
    directionName: direction.name,
    reversed: isReversedDirection(direction),
    diagonal: isDiagonalDirection(direction),
    overlaps: placement.overlaps ?? 0,
    cells,
  };
}

/** Valid start index range along one axis so the whole word stays inside the grid. */
function getStartRange(size, length, step) {
  const span = length - 1;
  if (step === 1) return [0, size - 1 - span];
  if (step === -1) return [span, size - 1];
  return [0, size - 1];
}

function pickWeightedDirection(weights) {
  const total = DIRECTION_LIST.reduce((sum, direction) => sum + (weights[direction.key] ?? 0), 0);
  let roll = Math.random() * total;

  for (const direction of DIRECTION_LIST) {
    roll -= weights[direction.key] ?? 0;
    if (roll <= 0) return direction;
  }
  return DIRECTION_LIST[0];
}

/** Picks between valid spots: usually the one with most crossings on harder rounds. */
function chooseCandidate(candidates, overlapBias) {
  if (Math.random() < overlapBias) {
    const best = Math.max(...candidates.map((candidate) => candidate.overlaps));
    return randomItem(candidates.filter((candidate) => candidate.overlaps === best));
  }
  return randomItem(candidates);
}

/** Step 1: random starting coordinates and random (weighted) directions. */
function findRandomPlacement(grid, axisGrid, word, settings) {
  const size = grid.length;
  const candidates = [];
  const tried = new Set();

  for (
    let attempt = 0;
    attempt < settings.maxAttemptsPerWord && candidates.length < settings.candidatesPerWord;
    attempt += 1
  ) {
    const direction = pickWeightedDirection(settings.directionWeights);
    const [rowMin, rowMax] = getStartRange(size, word.length, direction.dr);
    const [colMin, colMax] = getStartRange(size, word.length, direction.dc);
    if (rowMin > rowMax || colMin > colMax) continue;

    const row = randomInt(rowMin, rowMax);
    const col = randomInt(colMin, colMax);
    const key = `${row},${col},${direction.key}`;
    if (tried.has(key)) continue;
    tried.add(key);

    const overlaps = validatePlacement(grid, word, row, col, direction, axisGrid);
    if (overlaps >= 0) candidates.push({ row, col, direction, overlaps });
  }

  return candidates.length ? chooseCandidate(candidates, settings.overlapBias) : null;
}

/** Step 2 (controlled fallback): check every cell and direction systematically. */
function findExhaustivePlacement(grid, axisGrid, word, settings) {
  const size = grid.length;
  const candidates = [];

  DIRECTION_LIST.forEach((direction) => {
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        const overlaps = validatePlacement(grid, word, row, col, direction, axisGrid);
        if (overlaps >= 0) candidates.push({ row, col, direction, overlaps });
      }
    }
  });

  return candidates.length ? chooseCandidate(candidates, settings.overlapBias) : null;
}

/** One full attempt at placing every word. Returns null if any word won't fit. */
function buildPuzzleAttempt(words, size, settings) {
  const grid = createEmptyGrid(size);
  const axisGrid = createAxisGrid(size);
  const placements = [];

  // Longest words first (they are hardest to fit); equal lengths in random order.
  const order = shuffle(words).sort((a, b) => b.length - a.length);

  for (const word of order) {
    const spot =
      findRandomPlacement(grid, axisGrid, word, settings) ||
      findExhaustivePlacement(grid, axisGrid, word, settings);

    if (!spot) return null;
    placements.push(placeWord(grid, word, spot, axisGrid));
  }

  return { grid, placements };
}

/* --------------------------------------------------------------------------
   Decoys and filler
   -------------------------------------------------------------------------- */

/**
 * Hides partial words ("false starts", e.g. EPISTEM) in empty cells only.
 * A fragment is always at least two letters shorter than its word,
 * so it can never be mistaken for a real answer.
 */
export function addDecoyFragments(grid, words, count) {
  const sources = words.filter((word) => word.length >= 6);
  if (!count || !sources.length) return 0;

  const size = grid.length;
  let placed = 0;
  let tries = 0;

  while (placed < count && tries < count * 80) {
    tries += 1;
    const word = randomItem(sources);
    const length = randomInt(3, Math.min(word.length - 2, 7));
    const fragment = word.slice(0, length);
    const direction = randomItem(DIRECTION_LIST);
    const [rowMin, rowMax] = getStartRange(size, length, direction.dr);
    const [colMin, colMax] = getStartRange(size, length, direction.dc);
    const row = randomInt(rowMin, rowMax);
    const col = randomInt(colMin, colMax);
    const cells = getLineCells(row, col, direction, length);

    if (cells.every((cell) => grid[cell.row][cell.col] === null)) {
      cells.forEach((cell, i) => {
        grid[cell.row][cell.col] = fragment[i];
      });
      placed += 1;
    }
  }
  return placed;
}

/**
 * Fills every empty cell. On harder rounds, more filler letters are drawn from
 * the round's own words so the real words blend into the background.
 */
export function fillEmptyCells(grid, words = [], decoyLetterRatio = 0) {
  const pool = words.join('');

  grid.forEach((row) => {
    row.forEach((cell, c) => {
      if (cell !== null) return;
      const useDecoy = pool && Math.random() < decoyLetterRatio;
      row[c] = useDecoy ? pool[randomInt(0, pool.length - 1)] : ALPHABET[randomInt(0, 25)];
    });
  });
  return grid;
}

/* --------------------------------------------------------------------------
   Validation
   -------------------------------------------------------------------------- */

/** Confirms the finished puzzle is complete and every word is really in the grid. */
export function validateGeneratedPuzzle(puzzle, expectedWords) {
  const errors = [];
  const { grid, size, placements } = puzzle;

  if (!Array.isArray(grid) || grid.length !== size) {
    errors.push(`Grid should have ${size} rows.`);
  } else {
    grid.forEach((row, r) => {
      if (row.length !== size) errors.push(`Row ${r} should have ${size} cells.`);
      row.forEach((cell, c) => {
        if (typeof cell !== 'string' || !/^[A-Z]$/.test(cell)) {
          errors.push(`Cell (${r}, ${c}) is empty or invalid.`);
        }
      });
    });
  }

  if (placements.length !== expectedWords.length) {
    errors.push(`Expected ${expectedWords.length} placed words but found ${placements.length}.`);
  }

  expectedWords.forEach((word) => {
    const matches = placements.filter((placement) => placement.word === word);
    if (matches.length !== 1) {
      errors.push(`${word} has ${matches.length} placements (expected exactly 1).`);
      return;
    }

    const { cells } = matches[0];
    const spelled = cells.map((cell) => grid[cell.row]?.[cell.col] ?? '?').join('');
    if (spelled !== word) errors.push(`${word} reads as ${spelled} in the grid.`);

    const dr = cells.length > 1 ? cells[1].row - cells[0].row : 0;
    const dc = cells.length > 1 ? cells[1].col - cells[0].col : 0;
    const straight = cells.every(
      (cell, i) => cell.row === cells[0].row + dr * i && cell.col === cells[0].col + dc * i,
    );
    if (!straight) errors.push(`${word} is not in a straight line.`);
  });

  return { valid: errors.length === 0, errors };
}

/* --------------------------------------------------------------------------
   Main entry point
   -------------------------------------------------------------------------- */

/**
 * Builds a complete word-search puzzle.
 * @param {string[]} words    Words to hide (every one must be placed).
 * @param {number}   gridSize Grid width and height.
 * @param {object}   options  directionWeights, overlapBias, decoyLetterRatio, decoyFragments, limits.
 * @returns {{ size, grid, words, placements, stats }}
 * @throws  If the words are invalid or cannot all be placed after every regeneration.
 */
export function generateWordSearch(words, gridSize, options = {}) {
  const settings = { ...DEFAULT_OPTIONS, ...options };
  const cleanWords = words.map(normaliseWord);

  const problems = [];
  if (!Number.isInteger(gridSize) || gridSize < 2) problems.push(`Invalid grid size: ${gridSize}.`);
  cleanWords.forEach((word, i) => {
    if (word.length < 2) problems.push(`"${words[i]}" is too short.`);
    if (word.length > gridSize) problems.push(`${word} is longer than the ${gridSize} × ${gridSize} grid.`);
  });
  const duplicates = cleanWords.filter((word, i) => cleanWords.indexOf(word) !== i);
  if (duplicates.length) problems.push(`Duplicate words: ${[...new Set(duplicates)].join(', ')}.`);
  if (problems.length) throw new Error(problems.join(' '));

  const started = now();

  for (let generation = 1; generation <= settings.maxRegenerations; generation += 1) {
    const attempt = buildPuzzleAttempt(cleanWords, gridSize, settings);
    if (!attempt) continue; // a word didn't fit: regenerate from scratch

    const decoys = addDecoyFragments(attempt.grid, cleanWords, settings.decoyFragments);
    fillEmptyCells(attempt.grid, cleanWords, settings.decoyLetterRatio);

    const puzzle = {
      size: gridSize,
      grid: attempt.grid,
      words: cleanWords,
      placements: attempt.placements,
      stats: {
        generations: generation,
        decoyFragments: decoys,
        milliseconds: Math.round(now() - started),
      },
    };

    if (validateGeneratedPuzzle(puzzle, cleanWords).valid) return puzzle;
  }

  throw new Error(
    `Could not place all ${cleanWords.length} words in a ${gridSize} × ${gridSize} grid ` +
      `after ${settings.maxRegenerations} attempts.`,
  );
}

/** Summary numbers for the debug panel. */
export function getPuzzleStats(puzzle) {
  const directions = {};
  DIRECTION_LIST.forEach((direction) => {
    directions[direction.key] = 0;
  });

  let reversed = 0;
  let diagonal = 0;
  let intersections = 0;

  puzzle.placements.forEach((placement) => {
    directions[placement.direction] += 1;
    if (placement.reversed) reversed += 1;
    if (placement.diagonal) diagonal += 1;
    intersections += placement.overlaps;
  });

  return { directions, reversed, diagonal, intersections };
}