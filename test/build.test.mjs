import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { build } from '../scripts/build.mjs';

const html = await build();
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);

test('dist/index.html entspricht dem Quelltext', async () => {
  const dist = (await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  assert.ok(dist === html, 'veraltet: npm run build ausführen');
});

test('das Skript ist eine Datei ohne Module und syntaktisch gültig', () => {
  assert.equal(scripts.length, 1);
  assert.doesNotMatch(scripts[0], /^\s*(import|export)\b/m);
  new vm.Script(scripts[0]);
});

test('die Seite lädt nichts nach und verweist nur auf Canons Handbuch', () => {
  assert.doesNotMatch(html, /<(link|img|iframe|script)[^>]+(src|href)=(?!"data:)/i);
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|@import|import\(/);
  const hosts = new Set([...html.matchAll(/https?:\/\/([^/"'`\s)]+)/g)].map(m => m[1]));
  assert.deepEqual([...hosts].filter(h => h !== 'www.w3.org'), ['cam.start.canon']);
});

test('das Symbol für den Browser-Tab steckt in der Datei, sonst fragt der Browser vergeblich nach favicon.ico', () => {
  assert.match(html, /<link rel="icon" href="data:image\/svg\+xml,[^"<>#]+">/);
});

test('Sprache, Titel, Beschreibung und Hinweis ohne JavaScript sind da', () => {
  for (const part of [/<html lang="de">/, /<title>[^<]{10,}<\/title>/, /<meta name="description" content="[^"]{30,}">/, /<meta name="viewport"/, /<noscript>/, /[Ii]noffiziell/]) assert.match(html, part);
});

test('nur Kopfangaben, die Browser und Suchmaschinen kennen', () => {
  assert.deepEqual([...html.matchAll(/<meta name="([^"]+)"/g)].map(m => m[1]), ['viewport', 'description']);
});

test('Trefferzahl und „Nichts gefunden“ werden Screenreadern gemeldet', () => {
  assert.match(html, /<p [^>]*id="hits-head"[^>]*aria-live="polite"/);
});
