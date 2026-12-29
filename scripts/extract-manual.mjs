// Gleicht die Menüdaten mit lokal gespeicherten Seiten des Canon-Handbuchs ab.
// Aufruf: node scripts/extract-manual.mjs <ordner mit de/ und en/> [--alle datei.json]
// Schreibt data/manual-index.json (Prüfgrundlage der Tests) und src/data/en.mjs (Deutsch → Englisch).
// Übernommen werden nur Seitenaufbau, Dateinamen und die in src/data benutzten Bezeichnungen, keine Handbuchtexte.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
if (!root) { console.error('Ordner mit de/ und en/ angeben'); process.exit(1); }

const ENT = { nbsp: ' ', amp: '&', quot: '"', lt: '<', gt: '>', bdquo: '„', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', rarr: '→', times: '×', deg: '°', frac12: '½', plusmn: '±', hellip: '…', reg: '®', trade: '™', copy: '©', minus: '−', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', shy: '', auml: 'ä', ouml: 'ö', uuml: 'ü', szlig: 'ß', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü' };
const unescape = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, n) => ENT[n] ?? m);

// Symbole werden zu {name}, z. B. {still}; Größen- und Farbvarianten desselben Symbols fallen zusammen.
const ALIAS = { 'custum-picture': 'CP', 'quality-craw': 'craw', 'electric-shutter': 'es', 'card-1': 'card1', 'card-2': 'card2' };
const rawIcon = src => src.split('/').pop().replace(/\.(svg|png)$/, '').replace(/^icon_/, '').replace(/_(b|bk|w)$/, '').replace(/[-_]b(k)?$/, '').toLowerCase().replace(/_/g, '-');
const iconName = src => ALIAS[rawIcon(src)] ?? rawIcon(src);
const text = html => unescape(html.replace(/<img[^>]*src="([^"]+)"[^>]*>/g, (_, s) => `{${iconName(s)}}`).replace(/<[^>]+>/g, ''))
  .replace(/[\s\u2007\u00a0]+/g, ' ').trim();
const main = f => /<main[\s\S]*?<\/main>/.exec(readFileSync(f, 'utf8'))[0];

const MENU_PAGES = [
  ['UG-04_Shooting_0020', 'photo', 'shooting'], ['UG-04_Shooting_0030', 'movie', 'shooting'],
  ['UG-05_AF-Drive_0020', 'photo', 'af'], ['UG-05_AF-Drive_0030', 'movie', 'af'],
  ['UG-06_Playback_0020', 'both', 'playback'], ['UG-07_Network_0020', 'both', 'network'],
  ['UG-08_Set-up_0020', 'both', 'setup'], ['UG-09_Customize_0020', 'both', 'customize'],
  ['UG-10_Custom_0020', 'both', 'custom'], ['UG-10_Custom_0040', 'both', 'mymenu'],
];

function menuPages(lang, file) {
  const body = main(join(root, lang, file + '.html'));
  return body.split(/(?=<p id="[^"]+" class="stc-title")/).slice(1).map(chunk => {
    const title = text(/<p id="[^"]+" class="stc-title">([\s\S]*?)<\/p>/.exec(chunk)[1]);
    const items = [...chunk.matchAll(/<span class="caption">\(\d+\)<\/span>([\s\S]*?)(?=<\/li>|<ul)/g)].map(m => ({
      label: text(m[1]), page: /href="([^"#]*)\.html(#[^"]*)?"/.exec(m[1])?.slice(1, 3).map(x => x ?? '').join('') ?? null,
    }));
    return { title, items };
  });
}

const pages = [];
for (const [file, mode, tab] of MENU_PAGES) {
  const de = menuPages('de', file), en = menuPages('en', file);
  if (de.length !== en.length) throw new Error(`${file}: Seitenzahl weicht ab`);
  de.forEach((p, i) => {
    if (p.items.length !== en[i].items.length) throw new Error(`${file} Seite ${i + 1}: Punktzahl weicht ab`);
    pages.push({ mode, tab, de: p.title, en: en[i].title, items: p.items.map((it, k) => ({ de: it.label, en: en[i].items[k].label, page: it.page })) });
  });
}

// Bezeichnungen aus eckigen Klammern, Originaltext-Auszeichnungen und Optionslisten beider Sprachen paarweise zuordnen
const blocks = html => html.split(/<\/?(?:li|p|td|th|h\d|div|dt|dd|tr|ul|ol|table|section)\b[^>]*>/).map(b => b.trim()).filter(b => b);
function terms(block) {
  const out = [];
  const t = text(block.replace(/<span class="tm [^"]*">([\s\S]*?)<\/span>/g, '⟦$1⟧'));
  for (const m of t.matchAll(/⟦([^⟦⟧]+)⟧/g)) out.push(m[1]);
  const plain = t.replace(/[⟦⟧]/g, '');
  for (const m of plain.matchAll(/\[((?:[^\[\]]|\[[^\[\]]*\])+)\]/g)) out.push(m[1].replace(/^\{[^}]+\}\s*:\s*/, ''));
  const opt = /^(\S[^:]{0,24}):\s+(\S.{0,70})$/.exec(plain);
  if (opt) out.push(opt[2]);
  if (plain.length <= 60 && !/[.:]$/.test(plain)) out.push(plain);
  return out.map(x => x.replace(/^\[|\]$/g, '').trim()).filter(x => x && !/^\{[^}]*\}$/.test(x));
}
const map = {}, files = [];
let aligned = 0, total = 0;
for (const f of readdirSync(join(root, 'de')).filter(f => /^UG-.*\.html$/.test(f)).sort()) {
  files.push(f.replace('.html', ''));
  const d = blocks(main(join(root, 'de', f))), e = blocks(main(join(root, 'en', f)));
  const same = d.length === e.length;
  d.forEach((b, i) => {
    const td = terms(b), te = same ? terms(e[i]) : [];
    total++;
    const ok = same && td.length === te.length; if (ok) aligned++;
    td.forEach((x, k) => {
      const count = (a, b) => { map[a] ??= {}; if (ok) map[a][b] = (map[a][b] ?? 0) + 1; };
      count(x, te[k]);
      // „{symbol}Text“ zusätzlich ohne vorangestelltes Symbol führen
      const icon = /^(\{[^}]+\})\s*:?\s*(.+)$/.exec(x);
      if (icon) count(icon[2], ok && te[k].startsWith(icon[1]) ? te[k].slice(icon[1].length).replace(/^\s*:?\s*/, '') : te[k]);
    });
  });
}
// Häufigste englische Entsprechung zuerst
const variants = de => Object.entries(map[de] ?? {}).sort((a, b) => b[1] - a[1]).map(([en]) => en);
const base = { source: 'https://cam.start.canon/de/C022/manual/html/', firmware: '1.1.0', pages };
const all = process.argv.indexOf('--alle');
if (all > 0) writeFileSync(process.argv[all + 1], JSON.stringify({ ...base, terms: Object.fromEntries(Object.keys(map).map(k => [k, variants(k)])), files }, null, 1));

const { TABS, MENU } = await import('../src/data/index.mjs');
const used = new Set();
const collect = x => { if (!x.shot && !x.icon) used.add(x.de); for (const k of ['items', 'children', 'options']) x[k]?.forEach(collect); };
TABS.forEach(collect);
Object.values(MENU).flat(2).forEach(collect);
const sorted = [...used].sort((a, b) => a.localeCompare(b, 'de') || (a < b ? -1 : 1));
const labels = {}, en = {};
for (const de of sorted) {
  const own = pages.flatMap(p => [p, ...p.items]).filter(x => x.de === de).map(x => x.en);
  const list = [...new Set([...own, ...variants(de)])];
  if (!list.length) continue;
  labels[de] = list;
  if (de !== list[0] || /\p{L}{2}/u.test(de.replace(/\{[^}]*\}/g, ''))) en[de] = list[0];
}
writeFileSync('data/manual-index.json', JSON.stringify({ ...base, terms: labels, files }, null, 1) + '\n');
writeFileSync('src/data/en.mjs', '// Erzeugt von scripts/extract-manual.mjs. Abweichungen im Einzelfall stehen als \'Deutsch|English\' in den Menüdaten.\nexport const EN = ' + JSON.stringify(en, null, 1) + ';\n');
console.log({ seiten: pages.length, punkte: pages.reduce((n, p) => n + p.items.length, 0), bezeichnungen: sorted.length, ohneBeleg: sorted.filter(d => !labels[d]) });
