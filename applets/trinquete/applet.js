// Flashing Brownian ratchet — Non-equilibrium Systems experiment 13.
import { i18n } from '../../lib/i18n.js';
import { Plot } from '../../lib/plot.js';
import { Loop } from '../../lib/loop.js';
import { numberField, slider, loopControls } from '../../lib/ui.js';
import { autoResize, appletSkeleton, mountSections } from '../../lib/page.js';
import { liveEquation } from '../../lib/liveeq.js';
import * as R from './model.js';

export const meta = { slug: 'trinquete', titleKey: 'rat.title', legacyPath: '../../README.md' };

i18n.register({
  es: {
    'rat.a': 'Asimetría a (posición del máximo)', 'rat.V0': 'Altura V₀ (unidades de k_BT)', 'rat.ton': 'Tiempo encendido τ_on', 'rat.toff': 'Tiempo apagado τ_off', 'rat.N': 'Partículas N',
    'rat.cap.pot': 'Partículas brownianas (histograma rojo de posiciones) en el potencial de diente de sierra (gris; punteado mientras está apagado). El máximo está a distancia a del mínimo por la derecha y 1 − a por la izquierda.',
    'rat.cap.x': 'Desplazamiento medio ⟨x⟩(t) en periodos (rojo) y predicción v·t (azul). Sin fuerza neta en ningún instante, el conjunto avanza hacia la derecha.',
    'rat.cap.v': 'Velocidad media frente a τ_off: teoría con V₀ finito (azul), límite V₀ ≫ k_BT (punteado) y medidas de la simulación (puntos rojos, una por cada τ_off probado).',
    'rat.readout': 't = {t} · ciclos {c} · ⟨x⟩ = {x} · v medida = {v} · v teórica = {vt} (límite ideal {vi}) · potencial {state}',
    'rat.on': 'encendido', 'rat.off': 'apagado',
    'rat.hint': 'El potencial nunca empuja en promedio: su fuerza media en un periodo es cero, y encendido o apagado por separado no produce corriente. Encenderlo y apagarlo sí: mientras está apagado las partículas se difunden simétricamente, pero al encenderse caen al pozo siguiente con más facilidad por el lado cercano al máximo (distancia a) que por el lejano (1 − a). Con a = 0.5 la corriente desaparece. Prueba varios τ_off: si es muy corto no da tiempo a difundirse; si es muy largo el ciclo se alarga para nada. Hay un óptimo.',
    'rat.eq.V0': 'altura del potencial', 'rat.eq.a': 'distancia del mínimo al máximo por la derecha', 'rat.eq.ton': 'tiempo con el potencial encendido', 'rat.eq.toff': 'tiempo con el potencial apagado', 'rat.eq.vt': 'velocidad media predicha (periodos por unidad de tiempo)', 'rat.eq.v': 'velocidad media medida',
    'rat.ind.ratio': 'v medida / v teórica', 'rat.ind.cyc': 'ciclos completos',
  },
  en: {
    'rat.a': 'Asymmetry a (position of the maximum)', 'rat.V0': 'Height V₀ (units of k_BT)', 'rat.ton': 'On time τ_on', 'rat.toff': 'Off time τ_off', 'rat.N': 'Particles N',
    'rat.cap.pot': 'Brownian particles (red histogram of positions) in the sawtooth potential (grey; dotted while off). The maximum is at distance a from the minimum on the right and 1 − a on the left.',
    'rat.cap.x': 'Mean displacement ⟨x⟩(t) in periods (red) and prediction v·t (blue). With no net force at any instant, the ensemble moves to the right.',
    'rat.cap.v': 'Mean velocity versus τ_off: finite-V₀ theory (blue), V₀ ≫ k_BT limit (dotted) and simulation measurements (red dots, one per τ_off tried).',
    'rat.readout': 't = {t} · cycles {c} · ⟨x⟩ = {x} · measured v = {v} · theoretical v = {vt} (ideal limit {vi}) · potential {state}',
    'rat.on': 'on', 'rat.off': 'off',
    'rat.hint': 'The potential never pushes on average: its mean force over a period is zero, and on or off alone it produces no current. Switching it on and off does: while off, particles diffuse symmetrically, but when it comes back they fall into the next well more easily on the side close to the maximum (distance a) than on the far side (1 − a). With a = 0.5 the current vanishes. Try several τ_off: too short leaves no time to diffuse; too long stretches the cycle for nothing. There is an optimum.',
    'rat.eq.V0': 'potential height', 'rat.eq.a': 'distance from the minimum to the maximum on the right', 'rat.eq.ton': 'time with the potential on', 'rat.eq.toff': 'time with the potential off', 'rat.eq.vt': 'predicted mean velocity (periods per unit time)', 'rat.eq.v': 'measured mean velocity',
    'rat.ind.ratio': 'measured v / theoretical v', 'rat.ind.cyc': 'complete cycles',
  },
});

export function mount(root, { root: base = '../..' } = {}) {
  const ui = appletSkeleton(root, { canvases: [{ id: 'pot', caption: 'rat.cap.pot', cls: 'wide' }, { id: 'x', caption: 'rat.cap.x' }, { id: 'v', caption: 'rat.cap.v' }], hintKey: 'rat.hint' });
  let s, curve = null, measured = new Map(), vth = 0, vid = 0;
  const pa = slider({ label: 'rat.a', value: 0.2, min: 0.1, max: 0.5, step: 0.05, format: (v) => v.toFixed(2), onChange: () => { measured.clear(); loop.reset(); } });
  const pV = slider({ label: 'rat.V0', value: 10, min: 4, max: 15, step: 1, onChange: () => { measured.clear(); loop.reset(); } });
  const pon = numberField({ label: 'rat.ton', value: 0.4, min: 0.1, max: 2, step: 0.1, onChange: () => { measured.clear(); loop.reset(); } });
  const poff = slider({ label: 'rat.toff', value: 0.03, min: 0.005, max: 0.3, step: 0.005, format: (v) => v.toFixed(3), onChange: () => loop.reset() });
  const pN = numberField({ label: 'rat.N', value: 300, min: 50, max: 800, integer: true, onChange: () => loop.reset() });
  ui.params.append(pa.el, pV.el, pon.el, poff.el, pN.el);
  const pp = new Plot(ui.canvas.pot, { axes: true, xlabel: 'x (periodos)', ylabel: 'n(x)' });
  const px = new Plot(ui.canvas.x, { axes: true, xlabel: 't', ylabel: '⟨x⟩' });
  const pv = new Plot(ui.canvas.v, { axes: true, xlabel: 'τ_off', ylabel: 'v' });
  const eq = liveEquation(ui.panel, {
    title: 'eq.title', kind: 'B',
    equations: [
      { tex: '\\dot x = -V\'(x)\\,\\mathbb 1_{\\rm on}(t) + \\sqrt{2}\\,\\xi(t),\\qquad V_0 = \\htmlId{V0}{V_0},\\ a = \\htmlId{a}{a},\\ \\tau_{\\rm on} = \\htmlId{ton}{\\tau_{\\rm on}},\\ \\tau_{\\rm off} = \\htmlId{toff}{\\tau_{\\rm off}}', slots: { V0: { label: 'rat.eq.V0' }, a: { label: 'rat.eq.a' }, ton: { label: 'rat.eq.ton' }, toff: { label: 'rat.eq.toff' } } },
      { tex: 'v = \\frac{\\langle\\Delta n\\rangle}{\\tau_{\\rm on} + \\tau_{\\rm off}},\\quad \\langle\\Delta n\\rangle = \\!\\int\\! dx_0\\,p_{\\rm eq}(x_0)\\!\\int\\! dx\\,G_{2\\tau_{\\rm off}}(x - x_0)\\,\\big[\\lfloor x\\rfloor + q(x - \\lfloor x\\rfloor)\\big];\\quad v_{\\rm th} = \\htmlId{vt}{v_{\\rm th}},\\ v = \\htmlId{v}{v}', slots: { vt: { label: 'rat.eq.vt' }, v: { label: 'rat.eq.v' } } },
    ],
    indicators: [{ key: 'ratio', label: 'rat.ind.ratio' }, { key: 'cyc', label: 'rat.ind.cyc' }],
  });
  const cycles = () => Math.floor(s.t / (s.tauOn + s.tauOff));
  const vMeasured = () => { const T = s.tauOn + s.tauOff, h = s.history.filter((p) => p[0] >= T); return h.length > 2 && h[h.length - 1][0] > 2 * T ? (h[h.length - 1][1] - h[0][1]) / (h[h.length - 1][0] - h[0][0]) : NaN; };
  function theoryCurve() {
    const a = pa.get(), V0 = pV.get(), ton = pon.get(), xs = [], yf = [], yi = [];
    for (let i = 0; i <= 30; i++) { const toff = 0.005 + 0.295 * i / 30; xs.push(toff); yf.push(R.stepsPerCycleFinite(a, V0, toff, { n0: 100, nx: 500 }) / (ton + toff)); yi.push(R.theoryVelocity(a, ton, toff)); }
    return { xs, yf, yi };
  }
  function reset() {
    s = R.create({ N: pN.get(), a: pa.get(), V0: pV.get(), tauOn: pon.get(), tauOff: poff.get() });
    vth = R.theoryVelocityFinite(s.a, s.V0, s.tauOn, s.tauOff); vid = R.theoryVelocity(s.a, s.tauOn, s.tauOff);
    if (!curve || curve.key !== `${s.a}|${s.V0}|${s.tauOn}`) curve = { key: `${s.a}|${s.V0}|${s.tauOn}`, ...theoryCurve() };
    eq.update({ V0: s.V0, a: s.a, ton: s.tauOn, toff: s.tauOff, vt: vth, v: NaN });
  }
  function step() { R.step(s, Math.min(4000, Math.round(0.01 / s.dt))); const v = vMeasured(); if (Number.isFinite(v) && cycles() >= 3) measured.set(s.tauOff, v); }
  function draw() {
    const xs = Array.from(s.x), m = R.meanX(s), lo = Math.floor(Math.min(m - 3, ...xs.slice(0, 50))), hi = lo + 9;
    const nb = 9 * 24, hist = new Float64Array(nb); for (const x of xs) { const k = Math.floor((x - lo) / 9 * nb); if (k >= 0 && k < nb) hist[k]++; }
    const hmax = Math.max(1, ...hist);
    pp.setScales(lo, hi, 0, hmax * 1.15); pp.clear();
    const on = R.isOn(s), vx = [], vy = []; for (let i = 0; i <= 400; i++) { const x = lo + 9 * i / 400; vx.push(x); vy.push(R.potential(x, s.a, s.V0) / s.V0 * hmax); }
    pp.color(on ? 'rgba(90,90,90,0.8)' : 'rgba(150,150,150,0.6)'); if (!on) pp.ctx.setLineDash([4, 4]); pp.polyline(vx, vy); pp.ctx.setLineDash([]);
    pp.color('rgba(181,40,30,0.75)'); for (let k = 0; k < nb; k++) if (hist[k] > 0) pp.bar(lo + 9 * k / nb, lo + 9 * (k + 1) / nb, hist[k]);
    pp.end();
    const h = s.history, tmax = Math.max(1, s.t * 1.05), ymax = Math.max(0.5, Math.abs(m) * 1.3, Math.abs(vth) * tmax * 1.1);
    px.setScales(0, tmax, -0.1 * ymax, ymax); px.clear();
    px.theory(() => { px.color('#1f4e9c'); px.lineWidth(1.5); px.line(0, 0, tmax, vth * tmax); });
    px.color('rgba(181,40,30,0.9)'); px.lineWidth(2); if (h.length > 1) px.polyline(h.map((p) => p[0]), h.map((p) => p[1])); px.lineWidth(1);
    px.end();
    const vmax = Math.max(0.1, ...curve.yi, ...[...measured.values()].map(Math.abs)) * 1.15;
    pv.setScales(0, 0.3, Math.min(0, ...[...measured.values()]) * 1.1, vmax); pv.clear();
    pv.theory(() => { pv.color('#1f4e9c'); pv.lineWidth(2); pv.polyline(curve.xs, curve.yf); pv.lineWidth(1); pv.ctx.setLineDash([4, 4]); pv.color('#888'); pv.polyline(curve.xs, curve.yi); });
    pv.color('#222'); pv.line(s.tauOff, pv.ymin, s.tauOff, vmax);
    pv.color('rgba(181,40,30,0.9)'); for (const [t, v] of measured) pv.disk(t, v, 0.004);
    pv.end();
    const v = vMeasured();
    ui.readout.textContent = i18n.t('rat.readout', { t: s.t.toFixed(2), c: cycles(), x: m.toFixed(3), v: Number.isFinite(v) ? v.toFixed(3) : '—', vt: vth.toFixed(3), vi: vid.toFixed(3), state: i18n.t(on ? 'rat.on' : 'rat.off') });
    eq.update({ v });
    eq.setIndicator('ratio', Number.isFinite(v) && vth ? v / vth : NaN, Number.isFinite(v) && Math.abs(v / vth - 1) < 0.15 ? 'ok' : 'none');
    eq.setIndicator('cyc', cycles(), 'none');
  }
  const loop = new Loop({ step, draw, reset, stepsPerFrame: 1 });
  ui.loopctl.append(loopControls(loop, { speedMin: 1, speedMax: 10 }).el);
  reset();
  const off = autoResize([pp, px, pv], draw);
  if (ui.theory) mountSections(ui.theory, meta.slug, base);
  return { loop, destroy() { loop.pause(); off(); root.replaceChildren(); } };
}
