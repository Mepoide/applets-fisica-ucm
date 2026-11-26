// Flashing Brownian ratchet. Overdamped particles (D = kT/γ = 1, period L = 1) in a sawtooth potential
// with its minimum at x = 0 (mod 1), maximum V0 at x = a: the right barrier is at distance a, the left one
// at distance 1 − a. The potential is switched on for τ_on and off for τ_off, periodically.
// Simulation: Euler–Maruyama, dx = F(x) dt + √(2 dt) ξ.
// Theory (V0 ≫ kT and full relaxation while on): each cycle a particle starts at a minimum, diffuses freely
// for τ_off (Gaussian of variance 2τ_off) and then falls to the minimum of the well it landed in; the mean
// number of periods advanced per cycle is Σ_n n P(x ∈ (n − 1 + a, n + a)).
export function potential(x, a = 0.2, V0 = 5) {
  const u = x - Math.floor(x); // [0,1)
  return u < a ? V0 * u / a : V0 * (1 - u) / (1 - a);
}
export function force(x, a = 0.2, V0 = 5) {
  const u = x - Math.floor(x);
  return u < a ? -V0 / a : V0 / (1 - a);
}
function erfc(z) { // Numerical Recipes erfcc, |error| < 1.2e-7
  const t = 1 / (1 + 0.5 * Math.abs(z));
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? r : 2 - r;
}
const Phi = (z) => 0.5 * erfc(-z / Math.SQRT2);
// Mean displacement per cycle (in periods) in the ideal model.
export function stepsPerCycle(a, tauOff) {
  if (tauOff <= 0) return 0;
  const s = Math.sqrt(2 * tauOff);
  let m = 0;
  for (let n = -20; n <= 20; n++) m += n * (Phi((n + a) / s) - Phi((n - 1 + a) / s));
  return m;
}
export function theoryVelocity(a, tauOn, tauOff) { return stepsPerCycle(a, tauOff) / (tauOn + tauOff); }

// Finite-V0 theory (exact when the potential is on long enough to relax and thermal hops over V0 are
// negligible while it is on): the cycle starts from the Boltzmann distribution in one well, the particle
// diffuses freely for τ_off, and when the potential comes back it ends in the right-hand minimum of the
// period it is in with the splitting probability q(u) = ∫₀ᵘ e^{V} / ∫₀¹ e^{V} (committor of overdamped
// diffusion), otherwise in the left-hand one.
export function committor(u, a, V0) {
  const E = Math.expm1(V0); // e^{V0} − 1
  const num = u <= a ? (a / V0) * Math.expm1(V0 * u / a) : (a / V0) * E + ((1 - a) / V0) * (Math.exp(V0) - Math.exp(V0 * (1 - u) / (1 - a)));
  return num / (E / V0);
}
export function stepsPerCycleFinite(a, V0, tauOff, { n0 = 300, nx = 1500 } = {}) {
  const sd = Math.sqrt(2 * Math.max(tauOff, 1e-12));
  // start: Boltzmann weights over one period around the minimum, x0 ∈ (−(1 − a), a)
  const x0s = [], w0 = []; let Z = 0;
  for (let i = 0; i < n0; i++) { const x0 = -(1 - a) + (i + 0.5) / n0; const w = Math.exp(-potential(x0, a, V0)); x0s.push(x0); w0.push(w); Z += w; }
  const span = 6 * sd + 1, dx = 2 * span / nx;
  let m = 0;
  for (let i = 0; i < n0; i++) {
    let acc = 0, norm = 0;
    for (let j = 0; j < nx; j++) {
      const d = -span + (j + 0.5) * dx, g = Math.exp(-d * d / (2 * sd * sd)), x = x0s[i] + d, f = Math.floor(x);
      acc += g * (f + committor(x - f, a, V0)); norm += g;
    }
    m += w0[i] / Z * (acc / norm);
  }
  return m;
}
export function theoryVelocityFinite(a, V0, tauOn, tauOff) { return stepsPerCycleFinite(a, V0, tauOff) / (tauOn + tauOff); }

function gauss(rng) { let u = 0; while (u === 0) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); }

// Time step resolved on the steepest slope: the drift per step must be small against the thermal length a/V0.
export function defaultDt(a, V0) { return Math.min(1e-4, 0.1 * (Math.min(a, 1 - a) / V0) ** 2); }
export function create({ N = 300, a = 0.2, V0 = 10, tauOn = 0.4, tauOff = 0.03, dt, rng = Math.random } = {}) {
  dt = dt ?? defaultDt(a, V0);
  return { N, a, V0, tauOn, tauOff, dt, rng, x: new Float64Array(N), t: 0, history: [[0, 0]] };
}
export function isOn(s, t = s.t) { const T = s.tauOn + s.tauOff; return (t % T) < s.tauOn; }
export function step(s, nsteps = 1) {
  const { N, a, V0, dt, rng, x } = s, sd = Math.sqrt(2 * dt);
  for (let k = 0; k < nsteps; k++) {
    const on = isOn(s);
    if (on) for (let i = 0; i < N; i++) x[i] += force(x[i], a, V0) * dt + sd * gauss(rng);
    else for (let i = 0; i < N; i++) x[i] += sd * gauss(rng);
    s.t += dt;
  }
  s.history.push([s.t, meanX(s)]);
  if (s.history.length > 4000) s.history.splice(0, 2000);
}
export function meanX(s) { let m = 0; for (const v of s.x) m += v; return m / s.N; }
