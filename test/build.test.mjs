import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { build, missingNames } from '../scripts/build.mjs';

const html = await build('index'), kamera = await build('kamera');
// Kurze Zeilen, die schon beim Laden etwas einblenden, zählen nicht zum Programm
const EARLY = /^document\.getElementById\('\w+'\)\.hidden = false;$/;
const scriptsIn = page => [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(code => !EARLY.test(code));

for (const [name, page] of Object.entries({ index: html, kamera })) {
  test(`dist/${name}.html entspricht dem Quelltext`, async () => {
    const dist = (await readFile(new URL(`../dist/${name}.html`, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
    assert.ok(dist === page, 'veraltet: npm run build ausführen');
  });

  test(`${name}: das Skript ist eine Datei ohne Module und syntaktisch gültig`, () => {
    const scripts = scriptsIn(page);
    assert.equal(scripts.length, 1);
    assert.doesNotMatch(scripts[0], /^\s*(import|export)\b/m);
    new vm.Script(scripts[0]);
  });

  test(`${name}: die Seite lädt nichts nach und verweist nur auf Canons Handbuch`, () => {
    assert.doesNotMatch(page, /<(link|img|iframe|script)[^>]+(src|href)=(?!"data:)/i);
    assert.doesNotMatch(page, /\bfetch\(|XMLHttpRequest|@import|import\(/);
    const hosts = new Set([...page.matchAll(/https?:\/\/([^/"'`\s)]+)/g)].map(m => m[1]));
    assert.deepEqual([...hosts].filter(h => h !== 'www.w3.org'), ['cam.start.canon']);
  });
}

test('der Menüfinder enthält nichts vom 3D-Modell, nur den Weg zur eigenen Seite', () => {
  assert.doesNotMatch(html, /WebGL|vendor\/three|surfaceNet/);
  assert.match(html, /<a [^>]*href="kamera\.html"/);
  assert.match(kamera, /<a [^>]*href="index\.html"/);
});

test('ohne JavaScript bleibt die Liste der Tasten lesbar, die 3D-Teile sind dann ausgeblendet', () => {
  assert.equal([...kamera.matchAll(/<details /g)].length, 31);
  assert.match(kamera, /<noscript>/);
  for (const id of ['show', 'filter']) assert.match(kamera, new RegExp(`id="${id}"[^>]* hidden`), id);
});

test('Modell und Filter haben schon beim Laden ihren Platz, sonst spränge die Liste nach unten', () => {
  const early = kamera.slice(0, kamera.indexOf('<details '));
  for (const id of ['show', 'filter']) assert.match(early, new RegExp(`id="${id}"[\\s\\S]+<script>document\\.getElementById\\('${id}'\\)\\.hidden = false;</script>`), id);
  assert.ok(early.indexOf("('show').hidden") < early.indexOf('id="keys"'), 'vor der Liste');
});

test('das Bauskript merkt, wenn ein importierter Name im Zielmodul nicht als eigener Export steht', () => {
  assert.deepEqual(missingNames('{ A, b as c }', ['A', 'b']), []);
  assert.deepEqual(missingNames('* as all', []), []);
  assert.deepEqual(missingNames('{ A, B }', ['A']), ['B']);
});

test('das Symbol für den Browser-Tab steckt in der Datei, sonst fragt der Browser vergeblich nach favicon.ico', () => {
  for (const page of [html, kamera]) assert.match(page, /<link rel="icon" href="data:image\/svg\+xml,[^"<>#]+">/);
});

test('das Modell lässt sich auch ohne Mausrad und zweiten Finger zoomen: zwei beschriftete Knöpfe', () => {
  for (const [way, name] of [['in', 'Näher heran'], ['out', 'Weiter weg']]) assert.match(kamera, new RegExp(`<button type="button" data-zoom="${way}" aria-label="${name}">`));
});

test('Sprache, Titel, Beschreibung und Hinweis ohne JavaScript sind da', () => {
  for (const part of [/<html lang="de">/, /<title>[^<]{10,}<\/title>/, /<meta name="description" content="[^"]{30,}">/, /<meta name="viewport"/, /<noscript>/, /[Ii]noffiziell/]) for (const page of [html, kamera]) assert.match(page, part);
});

test('nur Kopfangaben, die Browser und Suchmaschinen kennen', () => {
  for (const page of [html, kamera]) assert.deepEqual([...page.matchAll(/<meta name="([^"]+)"/g)].map(m => m[1]), ['viewport', 'theme-color', 'theme-color', 'description']);
});

test('Trefferzahl und „Nichts gefunden“ werden Screenreadern gemeldet', () => {
  assert.match(html, /<p [^>]*id="hits-head"[^>]*aria-live="polite"/);
});

test('am Handy führt eine Kurzinfo unter der Suche zur Erklärung, und der Hinweis trägt den Knopf zum Anhalten', () => {
  const order = ['role="search"', 'id="brief"', 'id="to-slip"', 'id="camera"', 'id="hint"', 'id="trip"', 'id="slip"'].map(part => html.indexOf(part));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), order.join(' '));
  assert.match(html, /<div class="brief" id="brief" hidden>/);
  assert.match(html, /<button type="button" [^>]*id="trip" hidden>/);
});

test('der Knopf für die Klappen nennt, was er tut, und ob sie offen sind', () => {
  assert.match(kamera, /<button type="button" id="flaps" aria-pressed="false"[^>]*>/);
  assert.match(kamera, /<button type="button" data-filter="all">Alle 31<\/button>/);
});

test('der Schalter für alle Beschriftungen ist ein echter Schalter und steht am Anfang auf aus', () => {
  assert.match(kamera, /<button type="button" [^>]*id="all" role="switch" aria-checked="false"[^>]*>[\s\S]*?Alle Beschriftungen[\s\S]*?<\/button>/);
  const show = kamera.slice(kamera.indexOf('id="show"'), kamera.indexOf('</section>', kamera.indexOf('id="show"')));
  assert.match(show, /id="all"/, 'ohne 3D-Modell ist auch der Schalter weg');
});
