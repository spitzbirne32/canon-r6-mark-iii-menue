// Kürzt three.js auf die Teile, die die 3D-Ansicht braucht, und legt sie als src/vendor/three.mjs ab.
// Nur beim Wechsel der Version nötig: npm install --no-save three@0.187.0 esbuild && node scripts/vendor-three.mjs
import { writeFile, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modules = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'node_modules');
const require = createRequire(path.join(modules, 'x.js'));
const { buildSync } = require('esbuild');
const { version } = JSON.parse(await readFile(path.join(modules, 'three/package.json'), 'utf8'));

const NAMES = `BufferAttribute BufferGeometry CanvasTexture CircleGeometry Color CylinderGeometry DirectionalLight ExtrudeGeometry Group HemisphereLight
  LatheGeometry Mesh MeshBasicMaterial MeshStandardMaterial Path PerspectiveCamera PlaneGeometry PMREMGenerator Raycaster Scene Shape SphereGeometry SRGBColorSpace TorusGeometry Vector2 Vector3 WebGLRenderer
  ACESFilmicToneMapping BoxGeometry Quaternion DoubleSide BackSide`.split(/\s+/);

const { outputFiles } = buildSync({
  stdin: { contents: `export { ${NAMES.join(', ')} } from 'three';`, resolveDir: path.dirname(modules) },
  nodePaths: [modules], bundle: true, minify: true, write: false, format: 'iife', globalName: 'THREE', target: 'es2022', legalComments: 'none', charset: 'utf8',
});
const code = outputFiles[0].text.trim().replace(/^var THREE=/, 'export const THREE=');
if (!code.startsWith('export const THREE=')) throw new Error('unerwarteter Aufbau der gebauten Datei');
// Die Lizenz verlangt ihren vollen Text in jeder Kopie, also auch in der gebauten Seite
const license = await readFile(path.join(modules, 'three/LICENSE'), 'utf8');
await writeFile(path.join(root, 'src/vendor/LICENSE'), license);
await writeFile(path.join(root, 'src/vendor/three.mjs'), `/*! three.js ${version}, gekürzt mit scripts/vendor-three.mjs\n\n${license.trim()}\n*/\n${code}\n`);
console.log(`three.js ${version}: ${Math.round(code.length / 1024)} KB`);
