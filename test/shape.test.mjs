import { test } from 'node:test';
import assert from 'node:assert/strict';
import { body, cup, solid, march, normal } from '../src/lib/shape.mjs';
import { surfaceNet } from '../src/lib/mesh.mjs';

const BOX = [[-73, -4, -44], [73, 102, 54]];
const net = surfaceNet(body, BOX, 1.5);
const range = axis => { let lo = Infinity, hi = -Infinity; for (let i = axis; i < net.position.length; i += 3) { lo = Math.min(lo, net.position[i]); hi = Math.max(hi, net.position[i]); } return [lo, hi]; };

test('das Gehäuse hat die Außenmaße aus dem Handbuch', () => {
  const [x0, x1] = range(0), [y0, y1] = range(1), z1 = range(2)[1];
  assert.ok(Math.abs(x1 - x0 - 138.4) < 1.5, `Breite ${x1 - x0}`);
  assert.ok(Math.abs(y0) < 1 && y1 > 94 && y1 < 98.4, `Höhe ohne Zubehörschuh ${y0} bis ${y1}`);
  let deepest = 0;
  for (let x = -5; x < 42; x++) for (let y = 62; y < 92; y += 2) deepest = Math.min(deepest, march(cup, [x, y, -60], [0, 0, 1], 60)?.at[2] ?? 0);
  assert.equal(march(cup, [18, 72, -60], [0, 0, 1], 60), null, 'die Augenmuschel ist in der Mitte offen');
  assert.ok(Math.abs(z1 - deepest - 88.4) < 1.5, `Tiefe ${z1 - deepest}`);
});

test('das Netz ist geschlossen: jede Kante gehört zu genau zwei Dreiecken in Gegenrichtung', () => {
  const edges = new Map();
  for (let i = 0; i < net.index.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = net.index[i + e], b = net.index[i + ((e + 1) % 3)];
    edges.set(`${a}/${b}`, (edges.get(`${a}/${b}`) ?? 0) + 1);
  }
  let open = 0;
  for (const [key, n] of edges) { const [a, b] = key.split('/'); if (edges.get(`${b}/${a}`) !== n) open++; }
  assert.equal(open, 0);
});

test('Dreiecke und Normalen zeigen nach außen', () => {
  let wrong = 0;
  const p = i => net.position.subarray(i * 3, i * 3 + 3), n = i => net.normal.subarray(i * 3, i * 3 + 3);
  for (let i = 0; i < net.index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => p(net.index[i + k])), u = [0, 1, 2].map(k => b[k] - a[k]), v = [0, 1, 2].map(k => c[k] - a[k]);
    const face = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = n(net.index[i]);
    if (face[0] * m[0] + face[1] * m[1] + face[2] * m[2] < 0) wrong++;
  }
  assert.ok(wrong / (net.index.length / 3) < 0.01, `${wrong} von ${net.index.length / 3}`);
});

test('Strahlen treffen die Oberfläche, vorbei geht auch', () => {
  const hit = march(solid, [-55, 40, 200], [0, 0, -1], 400);
  assert.ok(hit.at[2] > 40 && hit.at[2] < 50, `Griff vorn bei z = ${hit.at[2]}`);
  assert.ok(normal(solid, ...hit.at)[2] > 0.6);
  assert.equal(march(solid, [100, 40, 200], [0, 0, -1], 400), null);
});
