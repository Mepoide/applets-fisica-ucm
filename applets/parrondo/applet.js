// Parrondo's games — Non-equilibrium Systems experiment 14.
import { i18n } from '../../lib/i18n.js';
import { Plot } from '../../lib/plot.js';
import { Loop } from '../../lib/loop.js';
import { numberField, slider, loopControls } from '../../lib/ui.js';
import { autoResize, appletSkeleton, mountSections } from '../../lib/page.js';
import { liveEquation } from '../../lib/liveeq.js';
import * as P from './model.js';

export const meta = { slug: 'parrondo', titleKey: 'par.title', legacyPath: '../../README.md' };

const COLORS = { A: '#777', B: '#dc8214', random: '#1f4e9c', ABB: '#2a9d4a' };

i18n.register({
  es: {
    'par.eps': 'Sesgo ε', 'par.N': 'Jugadores por estrategia N', 'par.rounds': 'Rondas por fotograma',
    'par.cap.cap': 'Capital medio frente al número de rondas para cuatro estrategias: solo A (gris), solo B (naranja), A o B al azar (azul) y la secuencia periódica ABB (verde). Trazos: pendiente predicha por la cadena de Markov.',
    'par.cap.gain': 'Ganancia media por ronda de cada estrategia: medida (barras) y teórica (marcas negras). Dos juegos perdedores combinados ganan.',
    'par.readout': 'rondas {t} · ganancia por ronda: A {gA} (teoría {tA}) · B {gB} ({tB}) · azar {gR} ({tR}) · ABB {gP} ({tP})',
    'par.hint': 'El juego A es una moneda ligeramente trucada en contra. El B también pierde: cuando el capital es múltiplo de 3 usa una moneda muy mala, y en el resto una buena, pero el capital pasa por los múltiplos de 3 más de un tercio de las veces. Al intercalar A, que mezcla el capital, ese sesgo se rompe y B pasa a jugar con la moneda buena más a menudo. Pon ε = 0: A y B son justos y la mezcla gana. Sube ε hasta que la mezcla también pierda.',
    'par.eq.eps': 'sesgo de las monedas', 'par.eq.gR': 'ganancia teórica por ronda jugando al azar', 'par.eq.gB': 'ganancia teórica por ronda del juego B', 'par.eq.pi0': 'probabilidad estacionaria de capital múltiplo de 3 en B',
    'par.ind.r': 'ganancia al azar medida / teórica', 'par.ind.t': 'rondas jugadas',
  },
  en: {
    'par.eps': 'Bias ε', 'par.N': 'Players per strategy N', 'par.rounds': 'Rounds per frame',
    'par.cap.cap': 'Mean capital versus number of rounds for four strategies: A only (grey), B only (orange), A or B at random (blue) and the periodic sequence ABB (green). Dashes: slope predicted by the Markov chain.',
    'par.cap.gain': 'Mean gain per round of each strategy: measured (bars) and theoretical (black marks). Two losing games combined win.',
    'par.readout': 'rounds {t} · gain per round: A {gA} (theory {tA}) · B {gB} ({tB}) · random {gR} ({tR}) · ABB {gP} ({tP})',
    'par.hint': 'Game A is a coin slightly biased against you. B also loses: when the capital is a multiple of 3 it uses a very bad coin, otherwise a good one, but the capital sits on multiples of 3 more than a third of the time. Interleaving A, which mixes the capital, breaks that bias and B gets to use the good coin more often. Set ε = 0: A and B are fair and the mixture wins. Raise ε until the mixture loses too.',
    'par.eq.eps': 'coin bias', 'par.eq.gR': 'theoretical gain per round playing at random', 'par.eq.gB': 'theoretical gain per round of game B', 'par.eq.pi0': 'stationary probability of capital multiple of 3 in B',
    'par.ind.r': 'random gain measured / theoretical', 'par.ind.t': 'rounds played',
  },
});

export function mount(root, { root: base = '../..' } = {}) {
  const ui = appletSkeleton(root, { canvases: [{ id: 'cap', caption: 'par.cap.cap', cls: 'wide' }, { id: 'gain', caption: 'par.cap.gain' }], hintKey: 'par.hint' });
  let s, th = {};
  const pe = slider({ label: 'par.eps', value: 0.005, min: 0, max: 0.03, step: 0.001, format: (v) => v.toFixed(3), onChange: () => loop.reset() });
  const pN = numberField({ label: 'par.N', value: 2000, min: 100, max: 10000, integer: true, onChange: () => loop.reset() });
  const pr = numberField({ label: 'par.rounds', value: 2, min: 1, max: 50, integer: true });
  ui.params.append(pe.el, pN.el, pr.el);
  const pc = new Plot(ui.canvas.cap, { axes: true, xlabel: 'rondas', ylabel: '⟨capital⟩' });
  const pg = new Plot(ui.canvas.gain, { axes: true, xlabel: '', ylabel: 'ganancia / ronda' });
  const eq = liveEquation(ui.panel, {
    title: 'eq.title', kind: 'B',
    equations: [
      { tex: 'A:\\ p = \\tfrac12 - \\htmlId{eps}{\\varepsilon};\\quad B:\\ p_1 = \\tfrac1{10} - \\varepsilon\\ (C \\equiv 0 \\bmod 3),\\ p_2 = \\tfrac34 - \\varepsilon;\\qquad \\pi_0^{B} = \\htmlId{pi0}{\\pi_0}', slots: { eps: { label: 'par.eq.eps' }, pi0: { label: 'par.eq.pi0' } } },
      { tex: 'g = \\sum_{i=0}^{2}\\pi_i\\,(2q_i - 1);\\qquad g_B = \\htmlId{gB}{g_B},\\quad g_{\\rm azar} = \\htmlId{gR}{g_{\\rm azar}}', slots: { gB: { label: 'par.eq.gB' }, gR: { label: 'par.eq.gR' } } },
    ],
    indicators: [{ key: 'r', label: 'par.ind.r' }, { key: 't', label: 'par.ind.t' }],
  });
  const gain = (st) => (s.t ? P.mean(s.cap[st]) / s.t : NaN);
  function reset() {
    s = P.create({ N: pN.get(), eps: pe.get() });
    th = Object.fromEntries(P.STRATEGIES.map((st) => [st, P.theoryGain(st, s.eps)]));
    const pi0 = P.stationary(P.transition(P.probs('B', s.eps)))[0];
    eq.update({ eps: s.eps, pi0, gB: th.B, gR: th.random });
  }
  function step() { P.play(s, pr.get()); }
  function draw() {
    const h = s.history, tmax = Math.max(50, s.t * 1.05);
    const ys = h.flatMap((p) => p.slice(1)), yext = Math.max(2, ...ys.map(Math.abs), ...Object.values(th).map((g) => Math.abs(g) * tmax)) * 1.1;
    pc.setScales(0, tmax, -yext, yext); pc.clear();
    pc.color('#bbb'); pc.line(0, 0, tmax, 0);
    pc.theory(() => { pc.ctx.setLineDash([5, 4]); for (const st of P.STRATEGIES) { pc.color(COLORS[st]); pc.line(0, 0, tmax, th[st] * tmax); } });
    P.STRATEGIES.forEach((st, k) => { if (h.length > 1) { pc.color(COLORS[st]); pc.lineWidth(2); pc.polyline(h.map((p) => p[0]), h.map((p) => p[k + 1])); pc.lineWidth(1); } });
    pc.end();
    const gs = P.STRATEGIES.map(gain), gm = Math.max(0.02, ...gs.filter(Number.isFinite).map(Math.abs), ...Object.values(th).map(Math.abs)) * 1.2;
    pg.setScales(0, 4, -gm, gm); pg.clear();
    pg.color('#bbb'); pg.line(0, 0, 4, 0);
    P.STRATEGIES.forEach((st, k) => { if (Number.isFinite(gs[k])) { pg.color(COLORS[st]); pg.bar(k + 0.2, k + 0.8, gs[k]); } pg.color('#222'); pg.text(k + 0.5, -gm * 0.92, st === 'random' ? 'azar' : st, { align: 'center' }); });
    pg.theory(() => { pg.color('#111'); pg.lineWidth(3); P.STRATEGIES.forEach((st, k) => pg.line(k + 0.1, th[st], k + 0.9, th[st])); });
    pg.end();
    const f = (v) => (Number.isFinite(v) ? v.toFixed(4) : '—');
    ui.readout.textContent = i18n.t('par.readout', { t: s.t, gA: f(gs[0]), tA: f(th.A), gB: f(gs[1]), tB: f(th.B), gR: f(gs[2]), tR: f(th.random), gP: f(gs[3]), tP: f(th.ABB) });
    eq.setIndicator('r', th.random ? gs[2] / th.random : NaN, Number.isFinite(gs[2]) && s.t > 100 && Math.abs(gs[2] / th.random - 1) < 0.2 ? 'ok' : 'none');
    eq.setIndicator('t', s.t, 'none');
  }
  const loop = new Loop({ step, draw, reset, stepsPerFrame: 1 });
  ui.loopctl.append(loopControls(loop, { speedMin: 1, speedMax: 20 }).el);
  reset();
  const off = autoResize([pc, pg], draw);
  if (ui.theory) mountSections(ui.theory, meta.slug, base);
  return { loop, destroy() { loop.pause(); off(); root.replaceChildren(); } };
}
