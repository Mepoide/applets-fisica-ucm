import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VERSION } from '../lib/version.js';
import { PAGES } from '../lib/registry.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
// Release headings look like '## 1.2.0 · 2026-12-08'.
const releases = (md) => [...md.matchAll(/^## (.+)$/gm)].map((m) => {
  const h = /^(\d+)\.(\d+)\.(\d+) · (\d{4}-\d{2}-\d{2})$/.exec(m[1]);
  assert.ok(h, `release heading must be "X.Y.Z · YYYY-MM-DD": ${m[1]}`);
  return { version: `${h[1]}.${h[2]}.${h[3]}`, key: [+h[1], +h[2], +h[3]], date: h[4] };
});
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

test('one version number: package.json, lib/version.js and the newest entry of What\'s new', () => {
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
  assert.equal(JSON.parse(read('package.json')).version, VERSION);
  for (const lang of ['es', 'en']) assert.equal(releases(read(`docs/${lang}/curso/novedades.md`))[0].version, VERSION, lang);
});

test('What\'s new lists the same releases in both languages, newest first', () => {
  const es = releases(read('docs/es/curso/novedades.md')), en = releases(read('docs/en/curso/novedades.md'));
  assert.deepEqual(es.map((r) => [r.version, r.date]), en.map((r) => [r.version, r.date]));
  for (let i = 1; i < es.length; i++) {
    assert.ok(cmp(es[i - 1].key, es[i].key) > 0, `${es[i - 1].version} must be newer than ${es[i].version}`);
    assert.ok(es[i - 1].date >= es[i].date, `dates must not go backwards at ${es[i].version}`);
  }
});

test('What\'s new is a course page and the header shows the version', () => {
  assert.ok(PAGES.some((p) => p.id === 'novedades'));
  assert.match(read('index.html'), /id="site-version"[^>]*href="#\/novedades"/);
});
