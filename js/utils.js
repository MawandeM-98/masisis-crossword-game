/**
 * utils.js
 * Small, reusable helpers shared by the rest of the application.
 * Nothing here touches the DOM until a function is actually called,
 * so this module can also be imported by tests that run in Node.
 */

/** Shorthand for querySelector. */
export const $ = (selector, root = document) => root.querySelector(selector);

/** Shorthand for querySelectorAll that returns a real array. */
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/** Random integer between min and max (both inclusive). */
export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Random element from an array. */
export function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/** Returns a new, shuffled copy of an array (Fisher–Yates). */
export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Keeps a number inside a range. */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/** Left-pads a number with zeros, e.g. 7 → "07". */
export function padNumber(value, length = 2) {
  return String(value).padStart(length, '0');
}

/** Reverses a string. */
export function reverseString(text) {
  return [...text].reverse().join('');
}

/**
 * Creates an element with optional class, text, attributes and data-* values.
 * Example: createElement('li', { className: 'word', text: 'ATOM', dataset: { word: 'ATOM' } })
 */
export function createElement(tag, options = {}) {
  const element = document.createElement(tag);
  const { className, text, attrs, dataset } = options;

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  if (attrs) {
    Object.entries(attrs).forEach(([name, value]) => element.setAttribute(name, value));
  }
  if (dataset) {
    Object.entries(dataset).forEach(([key, value]) => {
      element.dataset[key] = value;
    });
  }
  return element;
}

/** True when the player has asked the OS for reduced motion. */
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** True when the page was opened with ?debug in the URL (developer mode). */
export function isDebugMode() {
  return new URLSearchParams(window.location.search).has('debug');
}