// Fasst Seite, Gestaltung und Module zu je einer HTML-Datei zusammen, die ohne Server und ohne Netz läuft.
// Das 3D-Modell hat eine eigene Datei, damit der Menüfinder nichts davon lädt.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { TABS, MENU } from '../src/data/index.mjs';
import { buildIndex } from '../src/lib/search.mjs';
import { keyList } from '../src/ui/keylist.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = async file => (await readFile(path.join(root, file), 'utf8')).replaceAll('\r\n', '\n');

// Jedes Modul wird eine Funktion, die ihre Exporte zurückgibt. Unterstützt werden die Schreibweisen,
// die im Projekt vorkommen: import { a as b }, import * as x, export const | function.
export const missingNames = (names, exported) => (names.startsWith('*') ? [] : names.replace(/[{}]/g, '').split(',').map(n => n.trim().split(' as ')[0]).filter(n => n && !exported.includes(n)));

async function bundle(entry) {
  const done = new Map(), exportsOf = new Map(), order = [];
  async function visit(file) {
    if (done.has(file)) return done.get(file);
    const id = `m${done.size}`;
    done.set(file, id);
    let code = await read(file);
    const imports = [...code.matchAll(/^import (.+?) from '(\..+?)';$/gm)];
    for (const [line, names, target] of imports) {
      const source = path.posix.join(path.posix.dirname(file), target), from = await visit(source), missing = missingNames(names, exportsOf.get(source));
      if (missing.length) throw new Error(`${file}: ${missing.join(', ')} fehlt in ${source}. Jeder Export braucht eine eigene Zeile.`);
      const binding = names.startsWith('* as ') ? names.slice(5) : names.replace(/ as /g, ': ');
      code = code.replace(line, () => `const ${binding} = ${from};`);
    }
    const exported = [...code.matchAll(/^export (?:async )?(?:const|function) ([\w$]+)/gm)].map(m => m[1]);
    exportsOf.set(file, exported);
    code = code.replace(/^export (?=(async )?(const|function) )/gm, '');
    if (/^\s*(import|export)\b/m.test(code)) throw new Error(`${file}: nicht unterstützte import- oder export-Zeile`);
    order.push(`// ${file}\nconst ${id} = (() => {\n${code}\nreturn { ${exported.join(', ')} };\n})();`);
    return id;
  }
  await visit(entry);
  const code = `(() => {\n'use strict';\n${order.join('\n')}\n})();`;
  if (/<\/script/i.test(code)) throw new Error('Das Skript enthält ein schließendes script-Element');
  return code;
}

const PAGES = {
  index: { styles: ['src/ui/style.css'], script: 'src/ui/app.mjs' },
  kamera: { styles: ['src/ui/style.css', 'src/ui/kamera.css'], script: 'src/ui/kamera.mjs' },
};
export async function build(name) {
  const { styles, script } = PAGES[name];
  const [page, js, ...css] = await Promise.all([read(`src/${name}.html`), bundle(script), ...styles.map(read)]);
  return page.replace('/* STYLE */', () => css.join('').trim()).replace('<!-- KEYS -->', () => keyList(buildIndex(TABS, MENU))).replace('/* SCRIPT */', () => js);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await mkdir(path.join(root, 'dist'), { recursive: true });
  for (const name of Object.keys(PAGES)) {
    const html = await build(name);
    await writeFile(path.join(root, `dist/${name}.html`), html);
    console.log(`dist/${name}.html: ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
  }
}
