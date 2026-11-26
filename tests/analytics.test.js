import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldCount, routePath, standalonePath, sectionKey, pageview, event } from '../lib/analytics.js';

test('analytics: counts only on the real site, never locally nor in automated browsers', () => {
  assert.equal(shouldCount({ hostname: 'mepoide.github.io', protocol: 'https:' }), true);
  assert.equal(shouldCount({ hostname: 'localhost', protocol: 'http:' }), false);
  assert.equal(shouldCount({ hostname: '127.0.0.1', protocol: 'http:' }), false);
  assert.equal(shouldCount({ hostname: '', protocol: 'file:' }), false);
  assert.equal(shouldCount({ hostname: 'mepoide.github.io', protocol: 'https:', webdriver: true }), false);
  assert.equal(shouldCount({ hostname: 'mepoide.github.io', protocol: 'https:', search: '?nocount' }), false);
  assert.equal(shouldCount({ hostname: 'localhost', protocol: 'http:', webdriver: true, search: '?gctest=1' }), true);
});

test('analytics: one stable path per course route and per standalone page', () => {
  assert.equal(routePath({ kind: 'home', id: null }), '/curso/');
  assert.equal(routePath({ kind: 'page', id: 'creditos' }), '/curso/creditos');
  assert.equal(routePath({ kind: 'section', id: 'dc' }), '/curso/s/dc');
  assert.equal(routePath({ kind: 'experiment', id: 'maxwell', slug: 'maxwell' }), '/curso/maxwell');
  assert.equal(standalonePath('kac'), '/applet/kac');
});

test('analytics: theory sections map to the same key in both languages', () => {
  for (const [es, en, key] of [['Qué se observa', 'What you see', 'que-se-observa'], ['Modelo físico', 'Physical model', 'modelo'], ['Algoritmo', 'Algorithm', 'algoritmo'],
    ['Preguntas', 'Questions', 'preguntas'], ['Pruebas', 'Tests', 'pruebas'], ['Evaluación didáctica', 'Didactic assessment', 'evaluacion'],
    ['Cambios respecto al applet original', 'Changes with respect to the original applet', 'cambios']]) {
    assert.equal(sectionKey(es), key); assert.equal(sectionKey(en), key);
  }
  assert.equal(sectionKey('Algo raro ñ'), 'algo-raro-n');
});

test('analytics: calls are harmless when analytics is disabled (Node, no window)', () => {
  assert.doesNotThrow(() => { pageview('/curso/', 'x'); event('iniciar/kac'); });
});
