// Time-dependent tunnelling of a Gaussian wave packet (Crank–Nicolson). Effective-mass electron (m* = 0.067)
// on a 1 Å grid, lengths in Å, energies in eV, times in fs. Structures: single barrier, double barrier
// (resonant tunnelling) and a short superlattice, of Al_xGa_{1−x}As barriers (V0 = 0.773x eV) in GaAs.
// Measured: transmitted probability = ∫ J dt through a point beyond the structure, reflected through a point
// before it. Theory: T_packet = Σ_k |φ(k)|² T(E(k)) with the stationary T(E) of the same discrete structure.
import { HB2M0, transmission } from '../_dc/schrod.js';

export const HBAR = 0.6582119569; // eV·fs
export const M = 0.067;

export function structure({ kind = 'doble', b = 30, w = 50, x = 0.3, nb = 5 } = {}) {
  const V0 = 0.773 * x, seg = [];
  if (kind === 'barrera') seg.push([b, V0]);
  else if (kind === 'doble') seg.push([b, V0], [w, 0], [b, V0]);
  else for (let i = 0; i < nb; i++) { seg.push([b, V0]); if (i < nb - 1) seg.push([w, 0]); }
  const V = []; for (const [len, v] of seg) for (let i = 0; i < Math.round(len); i++) V.push(v);
  return { V: Float64Array.from(V), V0, kind, b, w, x, nb };
}

// Lattice dispersion of the discrete Hamiltonian: E = 2t(1 − cos k), t = ħ²/(2 m s²), s = 1 Å.
export const hop = () => HB2M0 / M;
export const energyOf = (k) => 2 * hop() * (1 - Math.cos(k));
export const kOf = (E) => Math.acos(1 - E / (2 * hop()));

export function create({ E0 = 0.08, sigma = 200, st = structure(), cap = 300, dt = 0.5 } = {}) {
  // Geometry scaled with σ so that the initial packet does not overlap the absorbers nor the structure.
  const ns = st.V.length, start = cap + Math.round(5 * sigma), xs0 = start + Math.round(5 * sigma) + 50;
  const N = xs0 + ns + 400 + cap, t = hop();
  const V = new Float64Array(N), W = new Float64Array(N);
  for (let i = 0; i < ns; i++) V[xs0 + i] = st.V[i];
  const W0 = 0.08; // eV, quadratic complex absorbing potential on both ends
  for (let i = 0; i < N; i++) { const dl = cap - i, dr = i - (N - 1 - cap); if (dl > 0) W[i] = W0 * (dl / cap) ** 2; if (dr > 0) W[i] = W0 * (dr / cap) ** 2; }
  const k0 = kOf(E0), re = new Float64Array(N), im = new Float64Array(N);
  let norm = 0;
  for (let i = 0; i < N; i++) { const g = Math.exp(-((i - start) ** 2) / (4 * sigma * sigma)); re[i] = g * Math.cos(k0 * i); im[i] = g * Math.sin(k0 * i); norm += g * g; }
  norm = Math.sqrt(norm); for (let i = 0; i < N; i++) { re[i] /= norm; im[i] /= norm; }
  // Crank–Nicolson: (1 + iαH) ψ' = (1 − iαH) ψ, α = dt/2ħ, H = tridiag(−t, V + 2t − iW, −t).
  const al = dt / (2 * HBAR), er = 0, ei = -al * t; // off-diagonal of A: −iαt
  const ar = new Float64Array(N), ai = new Float64Array(N);
  for (let i = 0; i < N; i++) { ar[i] = 1 + al * W[i]; ai[i] = al * (V[i] + 2 * t); }
  // Thomas factorisation of A (constant in time): cp = e/m_j, inverse of m_j.
  const cpr = new Float64Array(N), cpi = new Float64Array(N), mr = new Float64Array(N), mi = new Float64Array(N);
  let pr = 0, pi = 0;
  for (let i = 0; i < N; i++) {
    let xr = ar[i], xi = ai[i];
    if (i > 0) { const ur = er * pr - ei * pi, ui = er * pi + ei * pr; xr -= ur; xi -= ui; } // m = a − e·cp_{i−1}
    const d = xr * xr + xi * xi; mr[i] = xr / d; mi[i] = -xi / d; // 1/m
    pr = er * mr[i] - ei * mi[i]; pi = er * mi[i] + ei * mr[i]; cpr[i] = pr; cpi[i] = pi;
  }
  const jL = xs0 - 25, jR = xs0 + ns + 25;
  // part of the initial packet already beyond the left flux point (Gaussian tail): it never crosses it
  let p0R = 0; for (let i = jL + 1; i < N; i++) p0R += re[i] ** 2 + im[i] ** 2;
  return { p0R, N, t, al, V, W, re, im, cpr, cpi, mr, mi, dt, time: 0, st, E0, sigma, k0, start, xs0, ns, jL, jR, fluxL: 0, fluxR: 0,
    nr: new Float64Array(N), ni: new Float64Array(N), dr: new Float64Array(N), di: new Float64Array(N), history: [[0, 0, 0]] };
}

export function step(s, nsteps = 1) {
  const { N, t, al, V, W, re, im, cpr, cpi, mr, mi, nr, ni, dr, di, jL, jR } = s;
  const fac = 2 * t / HBAR;
  for (let n = 0; n < nsteps; n++) {
    // right-hand side r = (1 − iαH) ψ: diag (1 − αW) − iα(V + 2t), off +iαt
    for (let i = 0; i < N; i++) {
      const br = 1 - al * W[i], bi = -al * (V[i] + 2 * t);
      let rr = br * re[i] - bi * im[i], ri = br * im[i] + bi * re[i];
      const sr = (i > 0 ? re[i - 1] : 0) + (i < N - 1 ? re[i + 1] : 0), si = (i > 0 ? im[i - 1] : 0) + (i < N - 1 ? im[i + 1] : 0);
      rr += -al * t * si; ri += al * t * sr; // iαt·(s)
      // forward sweep: d_i = (r_i − e·d_{i−1}) / m_i, e = −iαt
      if (i > 0) { const er = 0, ei = -al * t; rr -= er * dr[i - 1] - ei * di[i - 1]; ri -= er * di[i - 1] + ei * dr[i - 1]; }
      dr[i] = rr * mr[i] - ri * mi[i]; di[i] = rr * mi[i] + ri * mr[i];
    }
    nr[N - 1] = dr[N - 1]; ni[N - 1] = di[N - 1];
    for (let i = N - 2; i >= 0; i--) { nr[i] = dr[i] - (cpr[i] * nr[i + 1] - cpi[i] * ni[i + 1]); ni[i] = di[i] - (cpr[i] * ni[i + 1] + cpi[i] * nr[i + 1]); }
    // flux with the midpoint state (exact discrete continuity for Crank–Nicolson)
    const J = (j) => { const ar = 0.5 * (re[j] + nr[j]), ai = 0.5 * (im[j] + ni[j]), br = 0.5 * (re[j + 1] + nr[j + 1]), bi = 0.5 * (im[j + 1] + ni[j + 1]); return fac * (ar * bi - ai * br); };
    s.fluxL += J(jL) * s.dt; s.fluxR += J(jR) * s.dt;
    re.set(nr); im.set(ni); s.time += s.dt;
  }
  s.history.push([s.time, s.fluxR, 1 - s.p0R - s.fluxL]);
  if (s.history.length > 5000) s.history.splice(0, 2500);
}

export const transmitted = (s) => s.fluxR;
export const reflected = (s) => 1 - s.p0R - s.fluxL;
export function normInside(s) { let n = 0; for (let i = 0; i < s.N; i++) n += s.re[i] ** 2 + s.im[i] ** 2; return n; }
export function density(s) { const d = new Float64Array(s.N); for (let i = 0; i < s.N; i++) d[i] = s.re[i] ** 2 + s.im[i] ** 2; return d; }

// Stationary transmission of the structure and the packet's energy distribution.
export function T(st, E) { return transmission(st.V, 1, E, M); }
export function packetWeights(k0, sigma, n = 600) {
  const sk = 1 / (2 * sigma), ks = [], ws = []; let Z = 0;
  for (let i = 0; i < n; i++) { const k = k0 + sk * (-6 + 12 * i / (n - 1)); if (k <= 0) continue; const w = Math.exp(-((k - k0) ** 2) / (2 * sk * sk)); ks.push(k); ws.push(w); Z += w; }
  return { ks, ws: ws.map((w) => w / Z) };
}
export function theoryT(st, E0, sigma) {
  const { ks, ws } = packetWeights(kOf(E0), sigma);
  let tt = 0; for (let i = 0; i < ks.length; i++) tt += ws[i] * T(st, energyOf(ks[i]));
  return tt;
}
// Run until the packet has left the region between the flux points (or tmax). Used by tests.
// Group velocity of the lattice dispersion, in Å/fs.
export const groupVelocity = (k) => 2 * hop() * Math.sin(k) / HBAR;
// Time by which the slow tail of the packet (k0 − 4σ_k, starting 4σ behind the centre) reaches the left flux point.
export function arrivalTime(s) { const k = Math.max(1e-4, s.k0 - 4 / (2 * s.sigma)); return (s.jL - (s.start - 4 * s.sigma)) / groupVelocity(k); }
export function between(s) { let p = 0; for (let i = s.jL; i <= s.jR; i++) p += s.re[i] ** 2 + s.im[i] ** 2; return p; }
// Run until the whole packet has arrived and nothing is left between the flux points (or tmax).
export function runToEnd(s, { tmax = 20000, tol = 1e-5 } = {}) {
  const ta = arrivalTime(s);
  while (s.time < tmax) { step(s, 20); if (s.time > ta && between(s) < tol) break; }
  return s;
}
