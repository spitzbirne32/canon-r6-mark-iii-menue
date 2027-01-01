import { test } from 'node:test';
import assert from 'node:assert/strict';
import { body, solid, up } from '../src/lib/shape.mjs';
import { CARDS, FLAPS, FLOOR, PORTS, hidden, moved, opened, patch, pierced, pose, tipOf } from '../src/lib/openings.mjs';
import { SPOTS } from '../src/lib/keyspots.mjs';
import { eyeAt, VIEWS } from '../src/lib/view.mjs';

const flaps = Object.entries(FLAPS), skins = Object.fromEntries(flaps.map(([id, flap]) => [id, patch(flap)]));
const points = id => skins[id].rows.flat();
// Rechteck, das eine Buchse in der Höhe und in der Tiefe der Kamera braucht
const field = p => ({ z: [p.z - p.wide / 2, p.z + p.wide / 2], y: [p.y - p.tall / 2, p.y + p.tall / 2] });
// Richtung von einem Punkt zum Betrachter
const ray = (at, view) => { const eye = eyeAt(view, 480), way = eye.map((v, i) => v - at[i]), far = Math.hypot(...way); return way.map(v => v / far); };

test('Buchsen und Karten haben ihre genormten Maße', () => {
  const size = p => [p.tall, p.wide];
  assert.deepEqual(size(PORTS.hdmi), [14, 4.55], 'HDMI Typ A, nicht Mini (10,4 mm) oder Micro (6,4 mm)');
  assert.deepEqual(size(PORTS.usb), [8.34, 2.56], 'USB-C');
  assert.deepEqual(size(PORTS.mic), [3.5, 3.5]);
  assert.deepEqual(size(PORTS.phones), [3.5, 3.5]);
  assert.deepEqual([CARDS.card1.long, CARDS.card1.tall, CARDS.card1.thick], [38.5, 29.6, 3.8], 'CFexpress Typ B, nicht Typ A (28 x 20 x 2,8 mm)');
  assert.deepEqual([CARDS.card2.long, CARDS.card2.tall, CARDS.card2.thick], [32, 24, 2.1], 'SD');
});

test('die Reihenfolge stimmt mit den Zeichnungen im Handbuch überein', () => {
  const { mic, phones, remote, usb, hdmi } = PORTS;
  assert.ok(mic.y > phones.y && phones.y > remote.y, 'vordere Spalte von oben: Mikrofon, Kopfhörer, Fernbedienung');
  assert.ok(usb.y > hdmi.y, 'hintere Spalte: USB oben, HDMI unten');
  for (const a of [mic, phones, remote]) for (const b of [usb, hdmi]) assert.ok(a.z > b.z + 10, 'die vordere Spalte liegt näher am Objektiv');
  assert.deepEqual([mic, phones, remote, usb, hdmi].map(p => p.flap), ['audio', 'audio', 'remote', 'digital', 'digital'], 'die Fernbedienung hat ihre eigene Klappe');
  assert.ok(CARDS.card1.z < CARDS.card2.z - 5, 'Karte 1 steckt hinten, Karte 2 vorn');
});

test('jede Buchse liegt ganz unter ihrer Klappe, keine ragt in eine andere', () => {
  for (const [id, p] of Object.entries(PORTS)) {
    const { z, y } = field(p), { shape } = FLAPS[p.flap];
    for (const a of z) for (const b of y) assert.ok(shape(a, b) < -1, `${id}: ${shape(a, b)} mm bis zum Rand`);
    for (const [other, q] of Object.entries(PORTS)) if (id < other) {
      const f = field(q), gap = Math.max(z[0] - f.z[1], f.z[0] - z[1], y[0] - f.y[1], f.y[0] - y[1]);
      assert.ok(gap > 2, `${id} und ${other}: ${gap} mm`);
    }
  }
});

test('die Reihen jeder Klappe laufen so herum, dass ihre Fläche nach außen zeigt', () => {
  const less = (a, b) => a.map((v, i) => v - b[i]), cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  for (const [id, flap] of Object.entries(FLAPS)) {
    const { rows } = patch(flap);
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[0].length - 1; i++) {
      const [a, along, above] = [rows[j][i], rows[j][i + 1], rows[j + 1][i]], out = cross(less(above.at, a.at), less(along.at, a.at));
      assert.ok(out.reduce((sum, v, k) => sum + v * a.dir[k], 0) > 0, `${id}, Reihe ${j}, Spalte ${i}`);
    }
  }
});

test('geschlossen liegt jede Klappe genau auf der Außenhaut', () => {
  for (const [id] of flaps) {
    assert.ok(points(id).length > 60, id);
    for (const { at, dir } of points(id)) {
      assert.ok(Math.abs(body(...at)) < 0.05, `${id}: ${body(...at)} bei ${at}`);
      assert.ok(Math.abs(Math.hypot(...dir) - 1) < 0.01, id);
      assert.ok(body(...at.map((v, i) => v + dir[i])) > 0.5, `${id} zeigt nach außen`);
      assert.deepEqual(moved(FLAPS[id], 0, at).map(v => Math.round(v * 1e6)), at.map(v => Math.round(v * 1e6)), 'zu heißt unbewegt');
    }
  }
});

test('beim Öffnen streift keine Klappe durchs Gehäuse, und am Ende steht sie weit ab', () => {
  for (const [id, flap] of flaps) {
    for (let open = 0.05; open <= 1; open += 0.05) for (const { at } of points(id)) assert.ok(solid(...moved(flap, open, at)) > -0.9, `${id} bei ${open.toFixed(2)}: ${solid(...moved(flap, open, at))}`);
    const far = Math.max(...points(id).map(({ at }) => solid(...moved(flap, 1, at))));
    assert.ok(far > 6, `${id}: ${far}`);
  }
});

test('die Kartentür wird wie am Gerät erst nach hinten geschoben und dann geschwenkt', () => {
  const start = pose(FLAPS.card, 0.15), end = pose(FLAPS.card, 1);
  assert.ok(start.slide > 1 && start.angle === 0);
  assert.ok(end.slide > start.slide && Math.abs(end.angle) > Math.PI / 2);
  // Der Anschlag ist vorn: Die Hinterkante der Tür steht offen am weitesten außen
  const rear = points('card').reduce((a, b) => (b.at[2] < a.at[2] ? b : a)).at, front = points('card').reduce((a, b) => (b.at[2] > a.at[2] ? b : a)).at;
  assert.ok(moved(FLAPS.card, 1, rear)[0] < moved(FLAPS.card, 1, front)[0] - 15);
});

test('offen ist die Kamera hinter den Klappen hohl, sonst unverändert', () => {
  for (const [id, { z, y }] of Object.entries(PORTS)) {
    assert.ok(solid(FLOOR + 1, y, z) < 0 && opened(FLOOR + 1, y, z) > 0, `${id}: Mulde`);
    assert.ok(opened(FLOOR - 1, y, z) < 0, `${id}: Boden`);
  }
  assert.ok(solid(-62, up(80), 4) < 0 && opened(-62, up(80), 4) > 0, 'Kartenschacht');
  for (const p of [[-55, 40, 48], [10, 20, -24], [69, up(25), 0], [-69, up(35), 0], [-66, 5, 0]]) assert.equal(opened(...p), solid(...p), String(p));
});

test('geschlossen passen die Karten hinter die Tür, offen schauen sie heraus', () => {
  for (const [id, card] of Object.entries(CARDS)) {
    for (const y of [card.y - card.tall / 2, card.y, card.y + card.tall / 2]) for (const z of [card.z - card.thick / 2, card.z + card.thick / 2]) {
      assert.ok(body(tipOf(card, 0), y, z) < -1.8, `${id}: ${body(tipOf(card, 0), y, z)}`);
      assert.ok(body(tipOf(card, 1), y, z) > 2, `${id}: ${body(tipOf(card, 1), y, z)}`);
    }
    // Ein Stück Karte bleibt im Schacht, sonst fiele sie heraus
    assert.ok(tipOf(card, 1) + card.long > -50, id);
    for (const open of [0.1, 0.3, 0.5]) assert.ok(tipOf(card, open) >= tipOf(card, 1) && tipOf(card, open) <= tipOf(card, 0));
  }
  // Die Tür muss weg sein, bevor eine Karte kommt
  assert.equal(tipOf(CARDS.card1, 0.4), tipOf(CARDS.card1, 0));
});

test('in ihrer Ansicht verdeckt keine offene Klappe den Blick, von der falschen Seite schon', () => {
  for (const [id, { y, z }] of Object.entries(PORTS)) assert.ok(!hidden([FLOOR + 1, y, z], ray([FLOOR + 1, y, z], VIEWS.ports)), id);
  for (const [id, card] of Object.entries(CARDS)) { const at = [tipOf(card, 1) - 1, card.y, card.z]; assert.ok(!hidden(at, ray(at, VIEWS.grip)), id); }
  // Die vordere Klappe schwingt zum Objektiv, von dort steht sie vor dem Mikrofon; die hintere zum Bildschirm
  const mic = [FLOOR + 1, PORTS.mic.y, PORTS.mic.z], usb = [FLOOR + 1, PORTS.usb.y, PORTS.usb.z];
  assert.ok(hidden(mic, ray(mic, { yaw: 0.35, pitch: 0 })));
  assert.ok(hidden(usb, ray(usb, { yaw: Math.PI - 0.35, pitch: 0 })));
});

test('das Loch in der Hülle ist dort, wo die Klappe saß, und nur dort', () => {
  for (const { y, z } of Object.values(PORTS)) assert.equal(pierced(69.2, y, z), true);
  assert.equal(pierced(-68, up(65), -10), true);
  assert.equal(pierced(-62, up(65), -22), true, 'die Tür reicht um die Ecke auf die Rückseite');
  // Andere Flächen in derselben Höhe und Tiefe: Lichtschacht, Innenseite des Griffs, Rückseite neben der Tür
  for (const p of [[-7, 45, 12], [44, 45, 12], [-50, up(65), -22], [69.2, up(60), 5.2], [69.2, up(25), 10], [-69, up(65), 20]]) assert.equal(pierced(...p), false, String(p));
});

test('verdeckt ist genau, was hinter den Flächen einer offenen Klappe liegt', () => {
  const less = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  // Außen- und Innenseite jeder offenen Klappe als Dreiecke: die zweite Meinung zu hidden()
  const lids = Object.values(FLAPS).map(flap => [0, flap.thick].flatMap(lift => {
    const rows = patch(flap).rows.map(row => row.map(({ at, dir }) => moved(flap, 1, at.map((v, i) => v - dir[i] * lift)))), list = [];
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[0].length - 1; i++) { const [a, b, c, d] = [rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]]; list.push([a, less(b, a), less(c, a)], [d, less(b, d), less(c, d)]); }
    return list;
  })).map(faces => { const corners = faces.map(f => f[0]), mid = [0, 1, 2].map(k => corners.reduce((sum, p) => sum + p[k], 0) / corners.length); return { faces, mid, far: Math.max(...corners.map(p => Math.hypot(...less(p, mid)))) + 3 }; });
  const blocked = (at, dir) => lids.some(({ faces, mid, far }) => Math.hypot(...cross(less(mid, at), dir)) < far && faces.some(([a, b, c]) => {
    const p = cross(dir, c), det = dot(b, p); if (Math.abs(det) < 1e-9) return false;
    const s = less(at, a), u = dot(s, p) / det; if (u < 0 || u > 1) return false;
    const q = cross(s, b), v = dot(dir, q) / det; return v >= 0 && u + v <= 1 && dot(c, q) / det > 0.5;
  }));
  let same = 0;
  for (let yaw = 0; yaw < 6.28; yaw += 0.13) for (const pitch of [-0.8, -0.3, 0.1, 0.5, 1]) for (const [id, { tips: [{ at }] }] of Object.entries(SPOTS)) {
    const dir = ray(at, { yaw, pitch }), truth = blocked(at, dir);
    // An der Kante einer Klappe darf beides gelten, darum zählt nur, was 2 mm ringsum gleich aussieht
    if ([[0, 1, 0], cross(dir, [0, 1, 0])].some(side => [-1, 1].some(way => blocked(at.map((v, i) => v + side[i] * way * 2), dir) !== truth))) continue;
    assert.equal(hidden(at, dir), truth, `${id}, yaw ${yaw.toFixed(2)}, pitch ${pitch}`); same++;
  }
  assert.ok(same > 5000, String(same));
});
