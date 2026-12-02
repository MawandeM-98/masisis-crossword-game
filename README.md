# Masisi's Crossword Game

A seven-round, browser-based word-search brain-training game. Find every hidden word in the letter grid as fast as you can. Each round is bigger and harder than the last, from **Hoerskool** (20 words, 13 × 13) to **FEV** (50 words, 25 × 25).

Built with plain **HTML5, CSS3 and vanilla JavaScript (ES modules)**. No frameworks, no build step and no npm packages.

---

## Contents

1. [Features](#features)
2. [Technologies](#technologies)
3. [Folder structure](#folder-structure)
4. [Architecture](#architecture)
5. [Game mechanics](#game-mechanics)
6. [Rounds, themes and difficulty](#rounds-themes-and-difficulty)
7. [Word-search generation algorithm](#word-search-generation-algorithm)
8. [Word-selection algorithm](#word-selection-algorithm)
9. [Timer](#timer)
10. [Round progression](#round-progression)
11. [Performance](#performance)
12. [Initialise the repository](#initialise-the-repository)
13. [Run the game](#run-the-game)
14. [Add or change words](#add-or-change-words)
15. [Replace the landing-page photo](#replace-the-landing-page-photo)
16. [Test the game](#test-the-game)

---

## Features

- Seven rounds with exact word counts and grid sizes.
- Words hidden in all 8 directions, forwards and backwards, with compatible crossings.
- A fresh, randomly generated puzzle every time a round starts, validated before it is shown.
- Click-and-drag (mouse) and finger-drag (touch) selection, snapped to straight lines.
- Count-up stopwatch per round (HH:MM:SS), accurate even if the browser is busy.
- Round-complete pop-up with confetti, and a final victory screen with every round's time.
- Pink, light purple and powder-blue themes that fade smoothly between rounds.
- Glassmorphism, soft 3D tiles and animations, with reduced-motion support.
- Responsive on desktop, tablet and phone (portrait and landscape), including a **MOVE GRID** toggle for grids wider than the screen.
- Developer debug mode (`?debug`) to inspect, validate and auto-solve puzzles. It is never visible to normal players.

## Technologies

| Item | Used |
|---|---|
| Markup | HTML5 (semantic elements, ARIA labels, dialogs) |
| Styling | CSS3: custom properties, `@property`, `color-mix()`, container query units, `dvh`, grid, flexbox |
| Logic | JavaScript ES2020+, native ES modules (`import`/`export`) |
| Input | Pointer Events with pointer capture (mouse, pen and touch share one implementation) |
| Fonts | Google Fonts: Fredoka (headings), Nunito (body and grid letters) |
| Dependencies | None |

**Browser support:** Chrome or Edge 111+, Firefox 128+, Safari 16.4+.

## Folder structure

```
masisis-crossword-game/
├── index.html               App shell: every screen and pop-up, loads CSS and js/main.js
├── assets/
│   ├── images/
│   │   └── masisi-hero.jpeg Photo shown in the "Made for:" badge on the landing page
│   └── fonts/               (empty; fonts come from Google Fonts)
├── css/
│   ├── style.css            Design tokens, themes, glass, layouts, grid, word list, pop-ups
│   ├── animations.css       Keyframes: heartbeat, entrances, selection, found word, confetti
│   └── responsive.css       Laptop, tablet, phone, landscape and touch sizing
├── js/
│   ├── main.js              Entry point: button actions, selection wiring, MOVE GRID, debug tools
│   ├── gameState.js         The single central state object and the functions that change it
│   ├── gameConfig.js        Rounds, grid sizes, word counts, difficulty settings, directions, themes
│   ├── wordBank.js          The 245 words (20 + 25 + 30 + 35 + 40 + 45 + 50)
│   ├── wordGenerator.js     Puzzle generator: placement, overlaps, decoys, filler, validation
│   ├── wordSelection.js     Pointer-based selection and word detection
│   ├── timer.js             Accurate count-up stopwatch
│   ├── roundManager.js      Loading rounds, found words, completion, progression, victory
│   ├── ui.js                All DOM rendering and updates
│   └── utils.js             Small shared helpers
├── README.md
├── AI_GAME_BUILD_SPECIFICATION.md
└── .gitignore
```

## Architecture

Game logic is separate from rendering:

```
 user input ──► main.js ──► roundManager.js ──► gameState.js   (data)
                   │              │
                   │              ├──► wordGenerator.js        (pure logic, no DOM)
                   │              ├──► wordSelection.js        (detection is pure; pointer handling is DOM)
                   │              └──► timer.js
                   └──────────────────► ui.js                  (all DOM writes)
```

- **One state object:** `gameState` (in `gameState.js`) holds `currentRound`, `currentGrid`, `currentWords`, `foundWords`, `timerStart`, `elapsedTime`, `isTimerRunning`, `isRoundCompleted`, `selectedCells`, `roundResults` and the hidden `placements` answer key.
- **No inline handlers:** every button has a `data-action="..."` attribute. A single delegated click listener in `main.js` runs the matching function.
- **Pure generator:** `wordGenerator.js` has no DOM code, so it can be tested in Node or the browser console.

## Game mechanics

1. Choose **LET'S PLAY**, then **START ROUND 1**.
2. Find each word in the list by dragging across the grid in a straight line (horizontal, vertical or diagonal, in either direction).
3. When you find a word, its letters turn a colour, it is crossed off with a ✓, and the counter and progress bar update.
4. Wrong selections shake red and are not counted. Re-selecting a found word shows "already found" and is never counted twice.
5. When the last word is found, the stopwatch stops at once. The **ROUND X COMPLETED!** pop-up then shows your time.
6. **PLAY NEXT ROUND** loads the next round. After Round 7, **SEE FINAL RESULTS** opens the victory screen.
7. **HOME** during a round asks "Leave this round?" first. Leaving stops the stopwatch and discards that round.

## Rounds, themes and difficulty

| Round | Name | Words | Grid | Theme | Reversed* | Diagonal* | Decoy letters | False starts |
|---|---|---:|---|---|---:|---:|---:|---:|
| 1 | Hoerskool | 20 | 13 × 13 | Pink | ~20% | ~11% | 0% | 0 |
| 2 | Newcastle | 25 | 15 × 15 | Pink | ~36% | ~22% | 25% | 0 |
| 3 | Observatory | 30 | 17 × 17 | Pink | ~45% | ~31% | 45% | 2 |
| 4 | Varietas | 35 | 19 × 19 | Light purple | ~52% | ~45% | 60% | 4 |
| 5 | Presci | 40 | 20 × 20 | Light purple | ~57% | ~54% | 75% | 6 |
| 6 | Greenlee | 45 | 23 × 23 | Powder blue | ~58% | ~56% | 85% | 9 |
| 7 | FEV | 50 | 25 × 25 | Powder blue | ~61% | ~61% | 90% | 12 |

\* Averages measured over 200 generated puzzles per round.

Difficulty rises through six levers, not just word count:
- **Vocabulary:** from everyday matric words to obscure terms in philosophy, linguistics, maths, physics and economics.
- **Word length:** up to 22 letters (ELECTROENCEPHALOGRAPHY).
- **Directions:** more backwards and diagonal placements each round.
- **Crossings:** more words share letters.
- **Decoy letters:** filler drawn from the round's own words.
- **False starts:** fragments such as `EPISTEM` hidden in the filler.

**Theme colours**

| Theme | Background | Primary | Dark | Accent | Surface |
|---|---|---|---|---|---|
| Pink | `#FCE4EF` | `#EC4899` | `#BE185D` | `#F9A8D4` | `#FFF5FA` |
| Light purple | `#EEE7FF` | `#9B7EDE` | `#6741A5` | `#C4B5FD` | `#F8F5FF` |
| Powder blue | `#DCEEFF` | `#69A9DC` | `#28649B` | `#A5D5F5` | `#F2F9FF` |

The landing and How to Play screens are pink. The victory screen keeps Round 7's powder blue.

Colours are CSS variables registered with `@property`, so switching `<body data-theme="...">` fades every colour smoothly. A derived `--strong` colour (30% primary, 70% dark) is used wherever white text sits on colour, keeping text readable in every theme.

## Word-search generation algorithm

`generateWordSearch(words, gridSize, options)` in `js/wordGenerator.js` works like this:

1. **Check the input.** Words are uppercased, limited to A–Z, and must not be duplicates or longer than the grid. Bad input throws a clear error.
2. **Create an empty grid**, plus an "axis grid" that records which line direction already uses each cell.
3. **Sort the words** longest first (ties in random order).
4. **For each word, try random placements.** Pick a direction weighted by the round's `directionWeights`, then pick a random *valid* start cell, so the whole word fits.
5. **Validate the placement** with `validatePlacement`. Every letter must be inside the grid. An occupied cell is allowed only if it already holds the same letter (a crossing), and two words may not share a cell while running along the same line. A word may not lie entirely on existing letters.
6. **Choose a spot.** Up to 14 valid spots are collected. With probability `overlapBias`, the spot with the most crossings is chosen; otherwise a random one.
7. **Controlled fallback.** If 400 random attempts find nothing, every cell and direction is checked systematically.
8. **Regenerate.** If a word still cannot fit, the whole grid is rebuilt (up to 80 times). Words are never dropped.
9. **Add false starts.** Partial words are written into empty cells only, and are always at least 2 letters shorter than the real word.
10. **Fill the remaining cells.** Each empty cell gets either a random letter or, with probability `decoyLetterRatio`, a letter taken from the round's words.
11. **Validate.** `validateGeneratedPuzzle` confirms the grid size, that every cell is A–Z, and that every word has exactly one placement that spells it in a straight line.
12. **Return** `{ size, grid, words, placements, stats }`. `placements` is the hidden answer key, used by the selection check and debug mode only.

In testing, 1,400 puzzles (200 per round) all built and validated on the first attempt, in under 10 ms each.

## Word-selection algorithm

`js/wordSelection.js` uses Pointer Events, so mouse, pen and touch share one code path:

1. **pointerdown** on a cell captures the pointer and records the start cell. `preventDefault()` stops text highlighting and page scrolling.
2. **pointermove** converts the pointer position to a grid cell (clamped to the edges). It then snaps the drag angle to the nearest of the 8 directions (45° steps), so the selection is always a straight line, even if the hand wobbles.
3. **pointerup** reads the selected letters. `detectSelectedWord` compares them, forwards and reversed, with the words not yet found.
   - **A match** is recorded once by `addFoundWord`. That function refuses words that are already found or not in the round.
   - **No match** makes the cells shake red.
4. **Cancelling.** `pointercancel` or a lost pointer capture cancels the selection cleanly.

Any straight line that spells a remaining word is accepted, even if it is not the generator's intended copy of that word.

**MOVE GRID (phones):** when the grid is wider than the screen, a MOVE GRID button appears. While it is on, the grid allows native touch scrolling and selection is paused.

## Timer

`js/timer.js` measures elapsed time as `performance.now() − start` and never counts interval ticks. A 250 ms interval only refreshes the display, and the DOM is only touched when the text changes.
- **Start:** the stopwatch starts when a round is shown.
- **Stop:** it stops the instant the last word is found, before any animation.
- **Reset:** it resets whenever a new round loads.
- **Background tabs:** the time stays correct even if the browser throttles a background tab.

## Round progression

`js/roundManager.js` handles progression:
- **`loadRound(n)`:** applies the theme, builds a fresh puzzle, renders it and starts the timer. If generation ever fails, a **TRY AGAIN** button is shown instead of a partial puzzle.
- **`completeRound()`:** stops the timer, records `{ round, name, wordCount, gridSize, elapsedTime }`, then opens the pop-up with confetti.
- **`loadNextRound()`:** loads round n + 1, or the victory screen after Round 7.
- **`showFinalResults()`:** shows rounds completed, total words, total time, fastest round, and a table of every round's time.
- **`startNewGame()`:** used by START ROUND 1 and PLAY AGAIN. It clears all results and starts Round 1.

## Performance

- **Lighter glass during play:** frosted glass (`backdrop-filter`) is costly when anything behind it moves. On the game screen the cards use solid frosted-white backgrounds instead, and the drifting background blobs pause. This took the Round 7 screen from about 23 fps to a steady 60 fps.
- **Parallel font loading:** fonts load through `<link>` tags, so they download alongside the CSS.
- **Light grid updates:** grid cells are cached, so highlighting only touches the cells involved.

## Initialise the repository

Windows Command Prompt (or any terminal):

```bat
mkdir masisis-crossword-game
cd masisis-crossword-game
git init
git add .
git commit -m "Initialise Masisi's Crossword Game project"
```

## Run the game

ES modules do not run from `file://`, so serve the folder with any local web server:

- **VS Code (recommended):**
  1. Install the **Live Server** extension (Ritwick Dey).
  2. Right-click `index.html` and choose **Open with Live Server**.
  3. The game opens at http://127.0.0.1:5500/index.html.
- **Python:** run `python -m http.server 5500`, then open http://127.0.0.1:5500.

If the page shows a red "The game could not start" bar, press `F12 → Console`. The red error names the file that needs fixing.

**On a phone (same Wi-Fi):**
1. Run `ipconfig` and note your PC's **IPv4 Address**.
2. On the phone, open `http://<that address>:5500/index.html`.
3. If Windows asks, allow Live Server through the firewall on private networks.

## Add or change words

1. Open `js/wordBank.js` and edit the array for the round.
2. Keep these rules, which are checked automatically when a round loads:
   - Letters A–Z only. Spaces and hyphens are stripped.
   - **Exactly** the round's word count (20, 25, 30, 35, 40, 45, 50). Otherwise the round refuses to load and shows an error.
   - No word longer than the grid size.
   - No duplicates in a round.
   - **No word inside another word in the same round** (e.g. `ATOM` and `ATOMIC`). Finding one would otherwise be able to "find" the other.
   - Keep total letters at about 70% of the grid's cells or less (for example, under 118 letters for 13 × 13).
3. To change a round's name, count, grid size or difficulty, edit that round in `js/gameConfig.js`.
4. Open the game with `?debug`, start the round, and click **Validate puzzle** to stress-test all rounds.

## Replace the landing-page photo

Save the photo as `assets/images/masisi-hero.jpeg`, replacing the existing file. It appears automatically in the small round **Made for:** badge.
- **Any size is fine:** it is cropped to a circle.
- **Missing file:** the badge hides itself rather than showing an empty circle.
- **Different name or format:** to use another name or format (e.g. `.png`), change the `src` of `#made-for-image` in `index.html`.

## Test the game

**Developer debug mode**

Add `?debug` to the address, for example http://127.0.0.1:5500/index.html?debug. Add `&round=5` to make START ROUND 1 jump straight to Round 5.

A panel appears under the board (never in normal play):

| Button | What it does |
|---|---|
| Reveal answers | Outlines every hidden word and lists its row, column and direction |
| Validate puzzle | Checks the current grid, then builds and validates 10 new puzzles for every round |
| Solve one / Solve all | Marks words found using the answer key, which is useful for testing progression |

**Manual checklist**

These are the 24 checks from the specification. All passed in an automated Chrome run.

| # | Check | How |
|---|---|---|
| 1 | Landing page loads | Open the game |
| 2 | Let's Play opens instructions | Click LET'S PLAY |
| 3 | Instructions display | 8 steps, 7 features, 7 round cards |
| 4 | Round 1 is 13 × 13 | START ROUND 1 |
| 5 | Round 1 has exactly 20 words | Count the word list |
| 6–9 | Horizontal, vertical, diagonal, backwards | Drag words; use Reveal answers to find each type |
| 10 | Touch works | `F12 → Ctrl+Shift+M`, pick a phone, drag |
| 11 | Found words crossed off | ✓, strike-through and coloured cells |
| 12 | Wrong selections rejected | Shake and `✗` |
| 13 | No duplicates | Re-select a found word: "already found" |
| 14 | Progress accurate | Counter, Left and bar agree |
| 15 | Stopwatch starts/stops | Counts up; freezes on the last word |
| 16 | Completion only at the end | With 1 word left there is no pop-up |
| 17 | Next round works | PLAY NEXT ROUND: new grid, timer reset |
| 18–19 | Sizes and counts for all 7 rounds | `?debug&round=N`, or play through with Solve all |
| 20–22 | Pink 1–3, purple 4–5, blue 6–7 | Watch the background change |
| 23 | Victory screen | After Round 7 |
| 24 | Play Again resets | Back to Round 1, pink, no results |