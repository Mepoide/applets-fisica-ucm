// Minimal ES/EN internationalisation. Dictionaries are registered by each page;
// language is chosen from ?lang=, then localStorage, then navigator, default 'es'.
const dicts = { es: {}, en: {} };
export const i18n = {
  lang: 'es',
  register(d) {
    for (const l of Object.keys(d)) Object.assign(dicts[l] ??= {}, d[l]);
  },
  t(key, vars) {
    let s = dicts[this.lang]?.[key] ?? dicts.es[key] ?? key;
    if (vars) for (const k of Object.keys(vars)) s = s.replaceAll(`{${k}}`, String(vars[k]));
    return s;
  },
  setLang(l) {
    if (l !== 'es' && l !== 'en') return;
    this.lang = l;
    try { globalThis.localStorage?.setItem('lang', l); } catch { /* storage unavailable */ }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = l;
      this.apply(document);
    }
  },
  // Pick initial language. Pure w.r.t. DOM so it can run in Node.
  detect({ search = '', stored = null, navigatorLang = 'es' } = {}) {
    const q = new URLSearchParams(search).get('lang');
    if (q === 'es' || q === 'en') return q;
    if (stored === 'es' || stored === 'en') return stored;
    return navigatorLang.startsWith('en') ? 'en' : 'es';
  },
  // Replace text of every element with data-i18n="key" (and title/placeholder variants).
  apply(root) {
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = this.t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = this.t(el.dataset.i18nTitle); });
    root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = this.t(el.dataset.i18nHtml); });
  },
  init() {
    let stored = null;
    try { stored = globalThis.localStorage?.getItem('lang'); } catch { /* ignore */ }
    const l = this.detect({
      search: globalThis.location?.search ?? '',
      stored,
      navigatorLang: globalThis.navigator?.language ?? 'es',
    });
    this.setLang(l);
    return l;
  },
};

// Strings shared by every page.
i18n.register({
  es: {
    'app.title': 'Applets de Física · UCM',
    'app.subtitle': 'Simulaciones interactivas de física estadística y sistemas complejos',
    'app.home': 'Inicio',
    'ctl.start': 'Iniciar',
    'ctl.restart': 'Reiniciar',
    'ctl.pause': 'Pausa',
    'ctl.resume': 'Continuar',
    'ctl.speed': 'Velocidad',
    'ctl.stepsPerFrame': 'pasos/fotograma',
    'tab.sim': 'Simulación',
    'tab.theory': 'Teoría y notas',
    'footer.legacy': 'Código Java original (2002-2003) en la rama',
    'footer.source': 'Código de esta página',
    'docs.loading': 'Cargando documentación…',
    'docs.error': 'No se pudo cargar la documentación. Ábrela directamente:',
    'lang.switch': 'English',
    'docs.intro': 'Introducción',
    'course.title': 'Experimentos Interactivos',
    'course.fullTitle': 'Experimentos Interactivos en Sistemas Físicos Complejos',
    'course.experiments': 'experimentos', 'course.experiments.cap': 'Experimentos', 'course.soon': 'En preparación',
    'course.heroCaption': 'La imagen de entrada es una simulación en vivo: un modelo de Ising bidimensional a su temperatura crítica.',
    'course.home': 'Portada',
    'course.section': 'Experimentos',
    'course.extras': 'Material adicional',
    'course.tadNote': 'Del TAD de 2003',
    'course.theme': 'Cambiar tema claro/oscuro',
    'predict.toggle': 'Predice primero', 'predict.toggle.title': 'Ocultar la teoría en cada experimento hasta que escribas tu predicción',
    'predict.label': 'Tu predicción', 'predict.placeholder': '¿Qué crees que va a pasar? Escríbelo antes de mirar la teoría.',
    'predict.reveal': 'Mostrar teoría', 'predict.note': 'La curva teórica y los indicadores de acuerdo están ocultos. Las Preguntas de la ficha te pueden guiar.',
    'csv.download': 'Descargar datos (CSV)',
    'course.lead': 'Un curso de experimentos computacionales de Física Estadística, Sistemas fuera del Equilibrio, Estado Sólido y Dispositivos Cuánticos, con la simulación y la ecuación que la gobierna en la misma pantalla.',
    'course.intro': 'Versión actual del curso <em>Experimentos Interactivos en Sistemas Físicos Complejos</em> (UCM, 2002), reescrita en JavaScript para navegadores modernos. En cada experimento, los valores medidos en la simulación sustituyen a los símbolos de la ecuación en tiempo real y la predicción teórica se dibuja sobre los datos. Elige una sección o un experimento en la barra lateral.',
    'course.credits': 'Contenidos originales del curso: Ricardo Brito y Francisco Domínguez-Adame (UCM), con J. M. R. Parrondo. Applets Java originales (2002-2003): Mario Castro, Pedro Hidalgo y Mario Encinar. Reescritura, auditoría física y textos: Mario Encinar, 2026.',
    'course.original': 'Curso original (UCM)',
    'eq.title': 'Ecuación viva',
    'eq.kind.A': 'ecuación del modelo', 'eq.kind.A.long': 'Tipo A: es la ecuación que la simulación integra. Los valores sustituidos son lectura de parámetros y medidas, no una comprobación independiente.',
    'eq.kind.B': 'predicción frente a medida', 'eq.kind.B.long': 'Tipo B: la teoría predice algo que la simulación no tiene por qué cumplir. El acuerdo (o su ausencia) es un resultado.',
    'eq.kind.C': 'dos métodos comparados', 'eq.kind.C.long': 'Tipo C: dos formas de resolver el mismo problema (aproximado y exacto, o dos modelos). Se mide el error de la aproximación y su rango de validez.',
    'docs.authorsNote': 'Nota para los autores de la reescritura: compara con el applet Java de 2002-2003. Candidata a retirarse en la versión para alumnos.',
    'eq.theory': 'teoría', 'eq.measured': 'medido',
    'ind.chi2': 'χ²/dof medida vs teoría',
  },
  en: {
    'app.title': 'Physics Applets · UCM',
    'app.subtitle': 'Interactive simulations in statistical physics and complex systems',
    'app.home': 'Home',
    'ctl.start': 'Start',
    'ctl.restart': 'Restart',
    'ctl.pause': 'Pause',
    'ctl.resume': 'Resume',
    'ctl.speed': 'Speed',
    'ctl.stepsPerFrame': 'steps/frame',
    'tab.sim': 'Simulation',
    'tab.theory': 'Theory and notes',
    'footer.legacy': 'Original Java code (2002-2003) on branch',
    'footer.source': 'Source of this page',
    'docs.loading': 'Loading documentation…',
    'docs.error': 'Could not load the documentation. Open it directly:',
    'lang.switch': 'Español',
    'docs.intro': 'Introduction',
    'course.title': 'Interactive Experiments',
    'course.fullTitle': 'Interactive Experiments in Complex Physical Systems',
    'course.experiments': 'experiments', 'course.experiments.cap': 'Experiments', 'course.soon': 'In preparation',
    'course.heroCaption': 'The entrance image is a live simulation: a two-dimensional Ising model at its critical temperature.',
    'course.home': 'Home',
    'course.section': 'Experiments',
    'course.extras': 'Additional material',
    'course.tadNote': 'From the 2003 TAD',
    'course.theme': 'Toggle light/dark theme',
    'predict.toggle': 'Predict first', 'predict.toggle.title': 'Hide the theory in every experiment until you write your prediction',
    'predict.label': 'Your prediction', 'predict.placeholder': 'What do you think will happen? Write it before looking at the theory.',
    'predict.reveal': 'Show theory', 'predict.note': 'The theoretical curve and the agreement indicators are hidden. The Questions in the sheet can guide you.',
    'csv.download': 'Download data (CSV)',
    'course.lead': 'A course of computational experiments in Statistical Physics, Non-equilibrium Systems, Solid State and Quantum Devices, with the simulation and its governing equation on the same screen.',
    'course.intro': 'Current version of the course <em>Interactive Experiments in Complex Physical Systems</em> (UCM, 2002), rewritten in JavaScript for modern browsers. In every experiment the values measured in the simulation replace the symbols of the equation in real time, and the theoretical prediction is drawn over the data. Pick a section or an experiment in the sidebar.',
    'course.credits': 'Original course contents: Ricardo Brito and Francisco Domínguez-Adame (UCM), with J. M. R. Parrondo. Original Java applets (2002-2003): Mario Castro, Pedro Hidalgo and Mario Encinar. Rewrite, physics audit and texts: Mario Encinar, 2026.',
    'course.original': 'Original course (UCM)',
    'eq.title': 'Live equation',
    'eq.kind.A': 'model equation', 'eq.kind.A.long': 'Type A: this is the equation the simulation integrates. The substituted values are a readout of parameters and measurements, not an independent check.',
    'eq.kind.B': 'prediction vs measurement', 'eq.kind.B.long': 'Type B: theory predicts something the simulation need not obey. Agreement (or its absence) is a result.',
    'eq.kind.C': 'two methods compared', 'eq.kind.C.long': 'Type C: two ways of solving the same problem (approximate and exact, or two models). The error of the approximation and its range of validity are measured.',
    'docs.authorsNote': 'Note for the authors of the rewrite: comparison with the 2002-2003 Java applet. Candidate for removal in the student version.',
    'eq.theory': 'theory', 'eq.measured': 'measured',
    'ind.chi2': 'χ²/dof data vs theory',
  },
});
