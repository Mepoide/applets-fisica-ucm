// Time-dependent tunnelling of a wave packet — Quantum Devices experiment 11 (Crank–Nicolson).
import { i18n } from '../../lib/i18n.js';
import { Plot } from '../../lib/plot.js';
import { Loop } from '../../lib/loop.js';
import { numberField, slider, select, loopControls } from '../../lib/ui.js';
import { autoResize, appletSkeleton, mountSections } from '../../lib/page.js';
import { liveEquation } from '../../lib/liveeq.js';
import * as W from './model.js';

export const meta = { slug: 'paquete-ondas', titleKey: 'wp.title', legacyPath: '../../README.md' };

i18n.register({
  es: {
    'wp.kind': 'Estructura', 'wp.k.barrera': 'Barrera simple', 'wp.k.doble': 'Doble barrera (túnel resonante)', 'wp.k.superred': 'Superred de 5 barreras',
    'wp.E0': 'Energía media E₀ (meV)', 'wp.sigma': 'Anchura del paquete σ (Å)', 'wp.x': 'Fracción de Al x', 'wp.b': 'Barrera b (Å)', 'wp.w': 'Pozo w (Å)',
    'wp.cap.psi': 'Densidad de probabilidad |ψ(z, t)|² (rojo) y perfil de la banda de conducción (gris). Las líneas verticales marcan los puntos donde se mide el flujo; en los extremos un potencial absorbente evita reflexiones en los bordes.',
    'wp.cap.TE': 'Coeficiente de transmisión estacionario T(E) de la estructura (azul) y distribución de energías del paquete (naranja). La transmisión del paquete es el solapamiento de ambas.',
    'wp.cap.Tt': 'Probabilidad transmitida (rojo) acumulada frente al tiempo, medida por el flujo, y reflejada (naranja), que se muestra cuando todo el paquete ha llegado a la estructura. Trazo azul: transmisión predicha ∫|φ(k)|² T(E) dk.',
    'wp.readout': 't = {t} fs · T medida = {T} · predicha = {Tt} · R = {R} · R + T = {RT} · {state}',
    'wp.running': 'el paquete aún interactúa', 'wp.done': 'terminado',
    'wp.hint': 'Con una barrera simple el paquete se parte en dos y la fracción transmitida es justo la media de T(E) sobre su espectro. En la doble barrera, centra E₀ en la resonancia (unos 80 meV con los valores por defecto) y estrecha el espectro con σ grande: parte del paquete queda atrapada en el pozo y sale poco a poco durante cientos de femtosegundos; la escalera de la curva roja mide ese tiempo de vida ħ/Γ. Fuera de resonancia, casi todo se refleja de golpe.',
    'wp.eq.E0': 'energía media del paquete', 'wp.eq.sigma': 'anchura espacial del paquete', 'wp.eq.Tt': 'transmisión predicha', 'wp.eq.T': 'transmisión medida por el flujo',
    'wp.ind.ratio': 'T medida / T predicha', 'wp.ind.rt': 'R + T (unitariedad: 1)',
  },
  en: {
    'wp.kind': 'Structure', 'wp.k.barrera': 'Single barrier', 'wp.k.doble': 'Double barrier (resonant tunnelling)', 'wp.k.superred': '5-barrier superlattice',
    'wp.E0': 'Mean energy E₀ (meV)', 'wp.sigma': 'Packet width σ (Å)', 'wp.x': 'Al fraction x', 'wp.b': 'Barrier b (Å)', 'wp.w': 'Well w (Å)',
    'wp.cap.psi': 'Probability density |ψ(z, t)|² (red) and conduction-band profile (grey). Vertical lines mark where the flux is measured; at both ends an absorbing potential prevents reflections from the edges.',
    'wp.cap.TE': 'Stationary transmission coefficient T(E) of the structure (blue) and energy distribution of the packet (orange). The packet transmission is the overlap of the two.',
    'wp.cap.Tt': 'Transmitted probability (red) accumulated in time, measured from the flux, and reflected probability (orange), shown once the whole packet has reached the structure. Blue dash: predicted transmission ∫|φ(k)|² T(E) dk.',
    'wp.readout': 't = {t} fs · measured T = {T} · predicted = {Tt} · R = {R} · R + T = {RT} · {state}',
    'wp.running': 'the packet is still interacting', 'wp.done': 'finished',
    'wp.hint': 'With a single barrier the packet splits in two and the transmitted fraction is exactly the average of T(E) over its spectrum. In the double barrier, centre E₀ on the resonance (about 80 meV with the defaults) and narrow the spectrum with a large σ: part of the packet is trapped in the well and leaks out slowly over hundreds of femtoseconds; the staircase of the red curve measures that lifetime ħ/Γ. Off resonance, almost everything is reflected at once.',
    'wp.eq.E0': 'mean packet energy', 'wp.eq.sigma': 'spatial width of the packet', 'wp.eq.Tt': 'predicted transmission', 'wp.eq.T': 'transmission measured from the flux',
    'wp.ind.ratio': 'measured T / predicted T', 'wp.ind.rt': 'R + T (unitarity: 1)',
  },
});

export function mount(root, { root: base = '../..' } = {}) {
  const ui = appletSkeleton(root, { canvases: [{ id: 'psi', caption: 'wp.cap.psi', cls: 'wide' }, { id: 'TE', caption: 'wp.cap.TE' }, { id: 'Tt', caption: 'wp.cap.Tt' }], hintKey: 'wp.hint' });
  let s, st, Tth = 0, rho0 = 1, Es = [], TE = [], spec = [], ta = 0;
  const pk = select({ label: 'wp.kind', value: 'doble', options: ['barrera', 'doble', 'superred'].map((v) => ({ value: v, label: `wp.k.${v}` })), onChange: () => loop.reset() });
  const pE = slider({ label: 'wp.E0', value: 80, min: 10, max: 300, step: 1, onChange: () => loop.reset() });
  const ps = slider({ label: 'wp.sigma', value: 250, min: 80, max: 400, step: 10, onChange: () => loop.reset() });
  const px = slider({ label: 'wp.x', value: 0.3, min: 0.1, max: 0.45, step: 0.01, format: (v) => v.toFixed(2), onChange: () => loop.reset() });
  const pb = numberField({ label: 'wp.b', value: 30, min: 10, max: 80, step: 5, onChange: () => loop.reset() });
  const pw = numberField({ label: 'wp.w', value: 50, min: 20, max: 120, step: 5, onChange: () => loop.reset() });
  ui.params.append(pk.el, pE.el, ps.el, px.el, pb.el, pw.el);
  const pp = new Plot(ui.canvas.psi, { axes: true, xlabel: 'z (Å)', ylabel: '|ψ|² / máx. inicial' });
  const pt = new Plot(ui.canvas.TE, { axes: true, xlabel: 'E (meV)', ylabel: 'T(E)' });
  const pr = new Plot(ui.canvas.Tt, { axes: true, xlabel: 't (fs)', ylabel: 'probabilidad' });
  const eq = liveEquation(ui.panel, {
    title: 'eq.title', kind: 'B',
    equations: [
      { tex: '\\Big(1 + \\frac{i\\,\\Delta t}{2\\hbar}H\\Big)\\psi^{n+1} = \\Big(1 - \\frac{i\\,\\Delta t}{2\\hbar}H\\Big)\\psi^{n},\\quad \\psi(z,0) \\propto e^{-(z-z_0)^2/4\\sigma^2 + ik_0z},\\ E_0 = \\htmlId{E0}{E_0},\\ \\sigma = \\htmlId{sigma}{\\sigma}', slots: { E0: { label: 'wp.eq.E0' }, sigma: { label: 'wp.eq.sigma' } } },
      { tex: 'T_{\\rm paq} = \\int |\\phi(k)|^2\\,T\\big(E(k)\\big)\\,dk = \\htmlId{Tt}{T_{\\rm th}};\\qquad T_{\\rm med} = \\int J(z_R, t)\\,dt = \\htmlId{T}{T}', slots: { Tt: { label: 'wp.eq.Tt' }, T: { label: 'wp.eq.T' } } },
    ],
    indicators: [{ key: 'ratio', label: 'wp.ind.ratio' }, { key: 'rt', label: 'wp.ind.rt' }],
  });
  const finished = () => s.time > ta && W.between(s) < 1e-5;
  function reset() {
    st = W.structure({ kind: pk.get(), b: pb.get(), w: pw.get(), x: px.get() });
    const E0 = pE.get() / 1000, sigma = ps.get();
    s = W.create({ E0, sigma, st }); ta = W.arrivalTime(s);
    Tth = W.theoryT(st, E0, sigma);
    rho0 = Math.max(...W.density(s));
    const emax = Math.max(0.3, E0 * 2.2); Es = []; TE = [];
    for (let i = 1; i <= 500; i++) { const E = emax * i / 500; Es.push(E * 1000); TE.push(W.T(st, E)); }
    const { ks, ws } = W.packetWeights(s.k0, sigma, 300); const wmax = Math.max(...ws);
    spec = ks.map((k, i) => [W.energyOf(k) * 1000, ws[i] / wmax]);
    eq.update({ E0: E0 * 1000, sigma, Tt: Tth, T: 0 });
  }
  function step() { if (finished()) { loop.pause(); return; } W.step(s, 6); }
  function draw() {
    const rho = W.density(s), zs = Array.from({ length: s.N }, (_, i) => i), stride = 2;
    const zx = zs.filter((_, i) => i % stride === 0), ry = Array.from(rho).filter((_, i) => i % stride === 0).map((r) => r / rho0);
    const Vmax = Math.max(st.V0, 0.01);
    pp.setScales(0, s.N, 0, 1.25); pp.clear();
    pp.color('rgba(120,120,120,0.85)'); pp.polyline(zx, zx.map((z) => s.V[z] / Vmax * 1.1));
    pp.color('rgba(31,78,156,0.25)'); pp.bar(0, 300, 1.25); pp.bar(s.N - 300, s.N, 1.25);
    pp.color('#2a9d4a'); pp.line(s.jL, 0, s.jL, 1.25); pp.line(s.jR, 0, s.jR, 1.25);
    pp.color('rgba(181,40,30,0.95)'); pp.lineWidth(1.6); pp.polyline(zx, ry); pp.lineWidth(1);
    pp.end();
    pt.setScales(0, Es[Es.length - 1], 0, 1.05); pt.clear();
    pt.color('rgba(220,130,20,0.35)'); for (const [E, w] of spec) if (E <= pt.xmax) pt.bar(E - 0.4, E + 0.4, w);
    pt.theory(() => { pt.color('#1f4e9c'); pt.lineWidth(2); pt.polyline(Es, TE); });
    pt.color('#222'); pt.line(pE.get(), 0, pE.get(), 1.05);
    pt.end();
    const h = s.history, tmax = Math.max(200, s.time * 1.05);
    pr.setScales(0, tmax, 0, 1.05); pr.clear();
    pr.theory(() => { pr.ctx.setLineDash([5, 4]); pr.color('#1f4e9c'); pr.lineWidth(1.5); pr.line(0, Tth, tmax, Tth); });
    if (h.length > 1) { const hr = h.filter((p) => p[0] >= ta); if (hr.length > 1) { pr.color('rgba(220,130,20,0.9)'); pr.polyline(hr.map((p) => p[0]), hr.map((p) => Math.max(0, p[2]))); } pr.color('rgba(181,40,30,0.95)'); pr.lineWidth(2); pr.polyline(h.map((p) => p[0]), h.map((p) => p[1])); pr.lineWidth(1); }
    pr.end();
    const T = W.transmitted(s), R = W.reflected(s), done = finished();
    ui.readout.textContent = i18n.t('wp.readout', { t: s.time.toFixed(0), T: T.toFixed(4), Tt: Tth.toFixed(4), R: R.toFixed(4), RT: (R + T).toFixed(4), state: i18n.t(done ? 'wp.done' : 'wp.running') });
    eq.update({ T });
    eq.setIndicator('ratio', done && Tth > 1e-6 ? T / Tth : NaN, done && Math.abs(T / Tth - 1) < 0.03 ? 'ok' : 'none');
    eq.setIndicator('rt', R + T, done && Math.abs(R + T - 1) < 2e-3 ? 'ok' : 'none');
  }
  const loop = new Loop({ step, draw, reset, stepsPerFrame: 1 });
  ui.loopctl.append(loopControls(loop, { speedMin: 1, speedMax: 20 }).el);
  reset();
  const off = autoResize([pp, pt, pr], draw);
  if (ui.theory) mountSections(ui.theory, meta.slug, base);
  return { loop, destroy() { loop.pause(); off(); root.replaceChildren(); } };
}
