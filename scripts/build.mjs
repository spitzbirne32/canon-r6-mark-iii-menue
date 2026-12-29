// Fasst Seite, Gestaltung und Module zu einer einzigen HTML-Datei zusammen, die ohne Server und ohne Netz läuft.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = async file => (await readFile(path.join(root, file), 'utf8')).replaceAll('\r\n', '\n');

// Jedes Modul wird eine Funktion, die ihre Exporte zurückgibt. Unterstützt werden die Schreibweisen,
// die im Projekt vorkommen: import { a as b }, import * as x, export const | function.
async function bundle(entry) {
  const done = new Map(), order = [];
  async function visit(file) {
    if (done.has(file)) return done.get(file);
    const id = `m${done.size}`;
    done.set(file, id);
    let code = await read(file);
    const imports = [...code.matchAll(/^import (.+?) from '(\..+?)';$/gm)];
    for (const [line, names, target] of imports) {
      const from = await visit(path.posix.join(path.posix.dirname(file), target));
      const binding = names.startsWith('* as ') ? names.slice(5) : names.replace(/ as /g, ': ');
      code = code.replace(line, () => `const ${binding} = ${from};`);
    }
    const exported = [...code.matchAll(/^export (?:async )?(?:const|function) ([\w$]+)/gm)].map(m => m[1]);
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

export async function build() {
  const [page, css, js] = await Promise.all([read('src/index.html'), read('src/ui/style.css'), bundle('src/ui/app.mjs')]);
  return page.replace('/* STYLE */', () => css.trim()).replace('/* SCRIPT */', () => js);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = await build();
  await mkdir(path.join(root, 'dist'), { recursive: true });
  await writeFile(path.join(root, 'dist/index.html'), html);
  console.log(`dist/index.html: ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
}
