// "Predict first" mode. When it is on, every experiment opens with the theoretical overlay of its
// plots and the agreement indicators of its live-equation panel hidden; the reader writes a
// prediction and then reveals the theory. The mode is remembered in the browser (localStorage).
// Plots draw theory through Plot.theory(fn), which is skipped while the theory is hidden.
const KEY = 'predict-first';
let hidden = false;
let listeners = [];

export function predictMode() { try { return globalThis.localStorage?.getItem(KEY) === '1'; } catch { return false; } }
export function setPredictMode(on) { try { globalThis.localStorage?.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ } }

// Called once per experiment shown (course navigation or standalone page).
export function beginApplet() { hidden = predictMode(); listeners = []; }
export function theoryHidden() { return hidden; }
export function onReveal(fn) { listeners.push(fn); }
export function reveal() {
  if (!hidden) return;
  hidden = false;
  for (const fn of listeners) { try { fn(); } catch { /* ignore */ } }
  // Redraw paused applets: every applet redraws on resize.
  globalThis.dispatchEvent?.(new Event('resize'));
}
// Test helper.
export function _setHidden(v) { hidden = v; }
