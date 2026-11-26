// Parrondo's paradox. Game A: win with probability p = 1/2 − ε. Game B: if the capital is a multiple of 3,
// win with p1 = 1/10 − ε, otherwise with p2 = 3/4 − ε. A and B alone lose; alternating them can win.
// Exact theory: the capital modulo 3 is a Markov chain; the mean gain per round is Σ_i π_i (2 q_i − 1) with
// π the stationary (or, for periodic sequences, cycle-averaged) distribution.
export function probs(game, eps = 0.005) {
  if (game === 'A') return [0.5 - eps, 0.5 - eps, 0.5 - eps];
  return [0.1 - eps, 0.75 - eps, 0.75 - eps]; // B
}
// Win probabilities by state when game A is played with probability g and B otherwise (random mixing).
export function mixed(g, eps = 0.005) { const A = probs('A', eps), B = probs('B', eps); return A.map((p, i) => g * p + (1 - g) * B[i]); }
// Transition matrix on capital mod 3 for win probabilities q[i]: i → i+1 with q_i, i → i−1 with 1 − q_i.
export function transition(q) { const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) { M[i][(i + 1) % 3] += q[i]; M[i][(i + 2) % 3] += 1 - q[i]; } return M; }
const vecMat = (v, M) => [0, 1, 2].map((j) => v[0] * M[0][j] + v[1] * M[1][j] + v[2] * M[2][j]);
export function stationary(M) { let v = [1 / 3, 1 / 3, 1 / 3]; for (let k = 0; k < 5000; k++) v = vecMat(v, M); return v; }
const gainFrom = (pi, q) => pi.reduce((s, p, i) => s + p * (2 * q[i] - 1), 0);
// Mean gain per round of a strategy: 'A', 'B', 'random' (A with probability 1/2), or a periodic pattern like 'ABB'.
export function theoryGain(strategy, eps = 0.005) {
  if (strategy === 'A' || strategy === 'B') { const q = probs(strategy, eps); return gainFrom(stationary(transition(q)), q); }
  if (strategy === 'random') { const q = mixed(0.5, eps); return gainFrom(stationary(transition(q)), q); }
  // periodic: stationary distribution at the start of the cycle, then average the gain over the cycle
  const qs = [...strategy].map((g) => probs(g, eps));
  let M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (const q of qs) { const T = transition(q); M = M.map((row) => vecMat(row, T)); }
  let pi = stationary(M), g = 0;
  for (const q of qs) { g += gainFrom(pi, q); pi = vecMat(pi, transition(q)); }
  return g / qs.length;
}
export const STRATEGIES = ['A', 'B', 'random', 'ABB'];
export function create({ N = 2000, eps = 0.005, rng = Math.random } = {}) {
  const cap = Object.fromEntries(STRATEGIES.map((s) => [s, new Int32Array(N)]));
  return { N, eps, rng, cap, t: 0, history: [] };
}
function gameAt(strategy, t, rng) { if (strategy === 'A' || strategy === 'B') return strategy; if (strategy === 'random') return rng() < 0.5 ? 'A' : 'B'; return strategy[t % strategy.length]; }
export function play(s, rounds = 1) {
  for (let r = 0; r < rounds; r++) {
    for (const st of STRATEGIES) {
      const c = s.cap[st];
      for (let i = 0; i < s.N; i++) {
        const g = gameAt(st, s.t, s.rng), q = probs(g, s.eps), m = ((c[i] % 3) + 3) % 3;
        c[i] += s.rng() < q[m] ? 1 : -1;
      }
    }
    s.t++;
  }
  s.history.push([s.t, ...STRATEGIES.map((st) => mean(s.cap[st]))]);
  if (s.history.length > 3000) s.history.splice(0, 1500);
}
export function mean(c) { let m = 0; for (const v of c) m += v; return m / c.length; }
