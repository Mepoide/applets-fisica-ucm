import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../applets/trinquete/model.js';
import * as P from '../applets/parrondo/model.js';

function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

test('trinquete: symmetric sawtooth or no flashing gives no drift; committor goes from 0 to 1 and equals a at the top', () => {
  assert.ok(Math.abs(T.stepsPerCycle(0.5, 0.05)) < 1e-9);
  assert.ok(Math.abs(T.stepsPerCycleFinite(0.5, 10, 0.05)) < 1e-6);
  assert.equal(T.stepsPerCycle(0.2, 0), 0);
  assert.ok(Math.abs(T.committor(0, 0.2, 10)) < 1e-12 && Math.abs(T.committor(1, 0.2, 10) - 1) < 1e-12 && Math.abs(T.committor(0.2, 0.2, 10) - 0.2) < 1e-12);
  // finite-V0 theory tends to the ideal one for a very high potential
  assert.ok(Math.abs(T.stepsPerCycleFinite(0.2, 200, 0.03) - T.stepsPerCycle(0.2, 0.03)) < 0.01);
});

test('trinquete: Langevin simulation drifts at the finite-V0 theoretical velocity', () => {
  const rng = mulberry32(11), a = 0.2, V0 = 10, ton = 0.4, toff = 0.03;
  const s = T.create({ N: 1000, a, V0, tauOn: ton, tauOff: toff, rng });
  const cyc = Math.round((ton + toff) / s.dt);
  for (let k = 0; k < cyc; k++) T.step(s, 1);
  const x1 = T.meanX(s), t1 = s.t;
  for (let k = 0; k < 4 * cyc; k++) T.step(s, 1);
  const v = (T.meanX(s) - x1) / (s.t - t1), th = T.theoryVelocityFinite(a, V0, ton, toff);
  assert.ok(Math.abs(v / th - 1) < 0.12, `v=${v} theory=${th}`);
  assert.ok(th < T.theoryVelocity(a, ton, toff)); // finite V0 always slower than the ideal limit
});

test('parrondo: A and B lose, random mixing and ABB win (exact values)', () => {
  assert.ok(Math.abs(P.theoryGain('A') + 0.01) < 1e-12);
  assert.ok(Math.abs(P.theoryGain('B') + 0.00870) < 2e-4);
  assert.ok(Math.abs(P.theoryGain('random') - 0.0157) < 2e-4);
  assert.ok(P.theoryGain('ABB') > 0.05);
  assert.ok(P.theoryGain('B', 0) > -1e-9 && P.theoryGain('B', 0) < 1e-9); // fair at ε = 0
});

test('parrondo: Monte Carlo gains agree with the Markov-chain theory', () => {
  const s = P.create({ N: 3000, rng: mulberry32(3) });
  P.play(s, 300);
  for (const st of P.STRATEGIES) {
    const g = P.mean(s.cap[st]) / s.t, th = P.theoryGain(st);
    // σ of the mean capital ≈ √(t/N) → σ of the gain ≈ 1/√(tN) ≈ 0.001
    assert.ok(Math.abs(g - th) < 0.005, `${st}: ${g} vs ${th}`);
  }
});

import * as W from '../applets/paquete-ondas/model.js';
test('paquete de ondas: free packet goes through; R + T = 1 (exact discrete continuity of Crank–Nicolson)', () => {
  const s = W.runToEnd(W.create({ E0: 0.1, sigma: 200, st: W.structure({ kind: 'barrera', x: 0 }) }));
  assert.ok(W.transmitted(s) > 0.99, String(W.transmitted(s)));
  const b = W.runToEnd(W.create({ E0: 0.15, sigma: 200, st: W.structure({ kind: 'barrera' }) }));
  assert.ok(Math.abs(W.transmitted(b) + W.reflected(b) - 1) < 1e-3);
});
test('paquete de ondas: transmitted probability equals ∫|φ(k)|² T(E(k)) for a barrier and at a double-barrier resonance', () => {
  for (const [kind, E0, sigma] of [['barrera', 0.15, 200], ['doble', 0.05, 200], ['doble', 0.0795, 300]]) {
    const st = W.structure({ kind }), s = W.runToEnd(W.create({ E0, sigma, st })), th = W.theoryT(st, E0, sigma);
    assert.ok(Math.abs(W.transmitted(s) - th) < 0.02 * Math.max(th, 0.05), `${kind} ${E0}: ${W.transmitted(s)} vs ${th}`);
  }
});
