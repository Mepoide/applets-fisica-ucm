// Anonymous, cookieless usage statistics with GoatCounter (https://www.goatcounter.com).
// Public dashboard: https://mepoide.goatcounter.com
//
// What is counted:
//   - page views of the course, one per route (the course is a single page with routes after '#',
//     which GoatCounter would otherwise see as one page): /curso/, /curso/<page>, /curso/s/<section>,
//     /curso/<experiment>
//   - page views of the standalone applet pages (they can be embedded elsewhere): /applet/<slug>
//   - events, once per visit: the first "Start" of each experiment (iniciar/<slug>), the reader opening a
//     theory section by clicking it (teoria/<slug>/<section>), revealing the theory in predict-first mode
//     (revelar/<slug>), downloading a CSV (csv/<slug>), and switching predict-first mode (modo-prediccion/on|off)
// Nothing is counted on localhost or file://, nor in automated browsers (our own smoke tests).
// If the script is blocked or offline, nothing happens and nothing breaks.

const ENDPOINT = 'https://mepoide.goatcounter.com/count';
const SCRIPT = 'https://gc.zgo.at/count.js';

// ---- pure helpers (testable in Node) ----

export function shouldCount({ hostname = '', protocol = '', webdriver = false, search = '' } = {}) {
  const params = new URLSearchParams(search);
  if (params.has('nocount')) return false;
  if (params.has('gctest')) return true; // test hook: lets the browser smoke test exercise the wiring with a stubbed script
  if (webdriver) return false;
  if (protocol === 'file:') return false;
  if (/^(localhost|127\.|\[?::1\]?$|0\.0\.0\.0)/.test(hostname)) return false;
  return true;
}

export function routePath(route) {
  if (!route || route.kind === 'home') return '/curso/';
  if (route.kind === 'page') return `/curso/${route.id}`;
  if (route.kind === 'section') return `/curso/s/${route.id}`;
  return `/curso/${route.id}`;
}

export function standalonePath(slug) { return `/applet/${slug}`; }

// Theory sections are titled in the reader's language; events use a stable key.
const SECTION_KEYS = [
  [/^(qu[eé] se observa|what you see)/i, 'que-se-observa'],
  [/^(modelo|physical model|model)/i, 'modelo'],
  [/^(algoritmo|algorithm)/i, 'algoritmo'],
  [/^(preguntas|questions)/i, 'preguntas'],
  [/^(pruebas|tests)/i, 'pruebas'],
  [/^(evaluaci[oó]n|didactic)/i, 'evaluacion'],
  [/^(cambios|changes)/i, 'cambios'],
];
export function sectionKey(title = '') {
  const t = title.trim();
  for (const [re, key] of SECTION_KEYS) if (re.test(t)) return key;
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'otra';
}

// ---- browser side ----

let enabled = false;
let ready = false;
const queue = [];
let context = null; // slug of the experiment on screen
const seen = new Set(); // events already sent in this visit

function send(payload) {
  if (!enabled) return;
  if (!ready) { queue.push(payload); return; }
  try { window.goatcounter.count(payload); } catch { /* never break the page */ }
}

export function initAnalytics() {
  if (typeof window === 'undefined' || enabled) return;
  try {
    enabled = shouldCount({ hostname: location.hostname, protocol: location.protocol, webdriver: navigator.webdriver === true, search: location.search });
  } catch { enabled = false; }
  if (!enabled) return;
  window.goatcounter = Object.assign(window.goatcounter || {}, { no_onload: true });
  const s = document.createElement('script');
  s.async = true; s.src = SCRIPT; s.dataset.goatcounter = ENDPOINT;
  s.onload = () => {
    ready = typeof window.goatcounter?.count === 'function';
    while (ready && queue.length) send(queue.shift());
  };
  s.onerror = () => { enabled = false; queue.length = 0; };
  document.head.append(s);

  // Delegated listeners, installed once.
  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t || !context) return;
    if (t.closest('.predict-box button.reveal')) event(`revelar/${context}`, `Mostrar teoría · ${context}`);
    else if (t.closest('.loopctl button.primary')) event(`iniciar/${context}`, `Iniciar · ${context}`);
    if (t.closest('button.csv')) event(`csv/${context}`, `CSV · ${context}`);
    const sum = t.closest('.theory-sections details.sec > summary');
    if (sum && !sum.parentElement.open) { const key = sectionKey(sum.textContent); event(`teoria/${context}/${key}`, `Teoría · ${context} · ${key}`); }
  }, true);
}

export function setContext(slug) { context = slug || null; }

export function pageview(path, title) { send({ path, title: title || path }); }

// Each event is sent at most once per visit.
export function event(name, title) {
  if (seen.has(name)) return;
  seen.add(name);
  send({ path: name, title: title || name, event: true });
}
