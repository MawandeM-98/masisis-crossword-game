/**
 * timer.js
 * Count-up stopwatch for each round. Pausing = stopTimer(); resuming = startTimer(cb, elapsed).
 *
 * Accuracy: elapsed time is always calculated as performance.now() − start,
 * never by counting interval ticks. If the browser delays or skips ticks
 * (busy PC, background tab), the time shown is still correct on the next tick.
 */
import { gameState } from './gameState.js';
import { padNumber } from './utils.js';

const TICK_MS = 250; // display refresh rate; does not affect accuracy

let intervalId = null;
let onTick = null;

/** 754321 ms → "00:12:34" */
export function formatElapsedTime(milliseconds) {
  const totalSeconds = Math.floor(Math.max(0, milliseconds) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${padNumber(hours)}:${padNumber(minutes)}:${padNumber(seconds)}`;
}

/** Milliseconds since the round started (or the final time once stopped). */
export function getElapsedTime() {
  if (!gameState.isTimerRunning) return gameState.elapsedTime;
  return performance.now() - gameState.timerStart;
}

function tick() {
  gameState.elapsedTime = getElapsedTime();
  if (onTick) onTick(formatElapsedTime(gameState.elapsedTime));
}

/**
 * Starts the stopwatch. tickCallback receives "HH:MM:SS".
 * startFrom (ms) lets a paused or saved round carry on from where it stopped.
 */
export function startTimer(tickCallback, startFrom = 0) {
  stopTimer();
  gameState.timerStart = performance.now() - startFrom;
  gameState.elapsedTime = startFrom;
  gameState.isTimerRunning = true;
  onTick = tickCallback;
  tick();
  intervalId = window.setInterval(tick, TICK_MS);
}

/** Stops the stopwatch and returns the final elapsed time in milliseconds. */
export function stopTimer() {
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
  if (gameState.isTimerRunning) {
    gameState.elapsedTime = performance.now() - gameState.timerStart;
    gameState.isTimerRunning = false;
    if (onTick) onTick(formatElapsedTime(gameState.elapsedTime));
  }
  return gameState.elapsedTime;
}

/** Stops the stopwatch and clears it back to zero. */
export function resetTimer() {
  stopTimer();
  gameState.timerStart = null;
  gameState.elapsedTime = 0;
  onTick = null;
}

// When a hidden tab becomes visible again, refresh the display straight away.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && gameState.isTimerRunning) tick();
});