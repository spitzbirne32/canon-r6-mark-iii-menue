import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/vendor/three.mjs';
import { KEYS } from '../src/data/keys.mjs';
import { solid } from '../src/lib/shape.mjs';
import { SPOTS } from '../src/lib/keyspots.mjs';
import { DRUMS } from '../src/lib/shape.mjs';
import { hidden, opened } from '../src/lib/openings.mjs';
import { VIEWS, CENTER, FOV, eyeAt, nearest, seen, lens, layout, marks, sizeFor } from '../src/lib/view.mjs';

const STAGE = { w: 850, h: 560 }, from = v => eyeAt(v, 480);
const seenFrom = v => KEYS.map(k => k.id).filter(id => seen(id, from(v), v.open));
const BEHIND = KEYS.filter(k => ['ports', 'grip'].includes(k.side)).map(k => k.id);
const GRID = [];
for (let yaw = 0; yaw < 6.28; yaw += 0.17) for (const pitch of [-1, -0.4, 0, 0.2, 0.4, 0.6, 0.8, 1.05, 1.4]) GRID.push({ yaw, pitch });

test('jede Taste hat einen Platz am Gehäuse und Zielpunkte frei davor', () => {
  assert.deepEqual(Object.keys(SPOTS).sort(), KEYS.map(k => k.id).sort());
  for (const [id, { tips }] of Object.entries(SPOTS)) for (const { at, dir } of tips) {
    const gap = (BEHIND.includes(id) ? opened : solid)(...at);
    assert.ok(gap > 0.4, `${id} steckt im Gehäuse: ${gap}`);
    assert.ok(gap < 7, `${id} schwebt: ${gap}`);
    assert.ok(Math.abs(Math.hypot(...dir) - 1) < 0.01, id);
  }
});

test('jede Taste ist in der Ansicht ihrer eigenen Seite zu sehen', () => {
  for (const k of KEYS) assert.ok(seenFrom(VIEWS[k.side]).includes(k.id), `${k.id} fehlt in ${VIEWS[k.side].name}`);
});

test('verdeckte und abgewandte Tasten werden nicht beschriftet', () => {
  const front = seenFrom(VIEWS.front), back = seenFrom(VIEWS.back);
  for (const id of ['menu', 'color', 'stick', 'info', 'quick', 'dial1', 'set', 'play', 'trash', 'magnify', 'afon', 'diopter']) assert.ok(!front.includes(id), `${id} ist von vorn nicht zu sehen`);
  for (const id of ['shutter', 'dof', 'release', 'mfn', 'rec']) assert.ok(!back.includes(id), `${id} ist von hinten nicht zu sehen`);
  // Von unten sieht man keine Taste der Oberseite
  for (const id of ['shutter', 'mfn', 'main', 'rec', 'mode', 'power', 'switch']) assert.ok(!seenFrom({ yaw: 0.4, pitch: -1 }).includes(id), id);
});

test('überstehende Räder sind auch von hinten beschriftet', () => {
  const back = seenFrom(VIEWS.back);
  for (const id of ['mode', 'dial2', 'switch']) assert.ok(back.includes(id), id);
});

test('die Projektion stimmt mit der Kamera von three.js überein', () => {
  for (const view of [VIEWS.front, VIEWS.back, VIEWS.top, { yaw: 1, pitch: -0.7 }]) {
    const l = lens(view, { ...STAGE, scale: 3.1 }), c = new THREE.PerspectiveCamera(FOV, STAGE.w / STAGE.h, 10, 9000);
    c.position.set(...l.eye); c.lookAt(...CENTER); c.updateMatrixWorld();
    for (const { tips } of Object.values(SPOTS)) {
      const p = new THREE.Vector3(...tips[0].at).project(c), [x, y] = l.project(tips[0].at);
      assert.ok(Math.abs((p.x + 1) / 2 * STAGE.w - x) < 0.01 && Math.abs((1 - p.y) / 2 * STAGE.h - y) < 0.01);
    }
  }
});

test('ein Knopfdruck dreht nie die lange Runde', () => {
  assert.ok(Math.abs(nearest(7, 0.5) - 6.783) < 0.01);
  assert.ok(Math.abs(nearest(-9, VIEWS.back.yaw) + 9) <= Math.PI);
});

const crosses = ([a, b, c, d], [e, f, g, h]) => {
  const side = (px, py, qx, qy, rx, ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return side(a, b, c, d, e, f) !== side(a, b, c, d, g, h) && side(e, f, g, h, a, b) !== side(e, f, g, h, c, d);
};

for (const [name, stage] of Object.entries({ PC: { w: 850, h: 560 }, Tablet: { w: 700, h: 520 }, Handy: { w: 351, h: 340 }, 'kleines Handy': { w: 296, h: 320 } })) {
  test(`${name}: Beschriftungen liegen im Bild, überdecken sich nicht und ihre Linien kreuzen sich nicht`, () => {
    for (const view of GRID.flatMap(v => [v, { ...v, open: 1 }])) {
      const l = lens(view, stage), items = KEYS.flatMap(k => { const tip = seen(k.id, l.eye, view.open); return tip ? [{ id: k.id, at: l.project(tip.at) }] : []; });
      const { boxes, w, h } = layout(items, stage), where = `yaw ${view.yaw.toFixed(2)}, pitch ${view.pitch}${view.open ? ', offen' : ''}`;
      assert.deepEqual(boxes.map(b => b.id).sort(), items.map(i => i.id).sort(), where);
      for (const b of boxes) {
        assert.ok(b.x >= 0 && b.x + w <= stage.w && b.y >= 0 && b.y + h <= stage.h, `${b.id} ragt hinaus, ${where}`);
        for (const c of boxes) if (b.id < c.id) {
          assert.ok(Math.abs(b.x - c.x) >= w || Math.abs(b.y - c.y) >= h, `${b.id} und ${c.id} überdecken sich, ${where}`);
          assert.ok(b.x !== c.x || !crosses(b.line, c.line), `Linien von ${b.id} und ${c.id} kreuzen sich, ${where}`);
        }
      }
    }
  });
}

test('die Linie endet am Rand der Taste und verdeckt ihre Aufschrift nicht', () => {
  const l = lens(VIEWS.back, STAGE), items = ['menu', 'quick', 'dial1'].map(id => { const spot = seen(id, l.eye); return { id, at: l.project(spot.at), inset: spot.inset * l.scale }; });
  const { boxes } = layout(items, STAGE), gap = id => { const { line } = boxes.find(b => b.id === id), { at } = items.find(i => i.id === id); return Math.hypot(line[2] - at[0], line[3] - at[1]) / l.scale; };
  for (const id of ['menu', 'quick']) assert.ok(gap(id) > 2 && gap(id) < SPOTS[id].r, `${id}: ${gap(id)}`);
  assert.equal(gap('dial1'), 0);
});

test('das Schild für Schnellwahlrad 2 zeigt nicht auf den Hebel des Netzschalters davor', () => {
  const [lx, , lz] = SPOTS.power.at, { x, z } = DRUMS.dial2, lever = Math.atan2(lx - x, lz - z);
  for (const { dir } of SPOTS.dial2.tips.slice(1)) assert.ok(Math.cos(Math.atan2(dir[0], dir[2]) - lever) < Math.cos(0.35));
  assert.ok(SPOTS.dial2.tips.length > 12);
});

test('auf dem PC steht in den drei Hauptansichten auch dabei, was die Taste macht', () => {
  for (const view of [VIEWS.front, VIEWS.back, VIEWS.top]) assert.equal(sizeFor(STAGE, seenFrom(view).length).kind, 'full', view.name);
  assert.equal(sizeFor({ w: 351, h: 340 }, 5).kind, 'number');
});

test('Anschlüsse und Karten sind nur beschriftet, wenn die Klappen offen sind', () => {
  assert.equal(BEHIND.length, 7);
  for (const view of GRID) assert.deepEqual(seenFrom(view).filter(id => BEHIND.includes(id)), []);
  assert.deepEqual(seenFrom(VIEWS.ports).filter(id => BEHIND.includes(id)), ['mic', 'phones', 'remote', 'usb', 'hdmi']);
  assert.deepEqual(seenFrom(VIEWS.grip).filter(id => BEHIND.includes(id)), ['card1', 'card2']);
  // Halb offen zählt erst, wenn die Klappe den Weg freigibt
  assert.equal(seen('usb', from(VIEWS.ports), 0.3), null);
});

test('nur die Ansichten der beiden Seiten öffnen die Klappen', () => {
  assert.deepEqual(Object.entries(VIEWS).filter(([, v]) => v.open).map(([name]) => name), ['grip', 'ports']);
});

test('vorn, hinten und oben stehen dieselben Schilder wie vor dem Einbau der Anschlüsse', () => {
  const before = {
    front: ['shutter', 'dof', 'release', 'main', 'mode', 'dial2', 'switch'],
    back: ['main', 'mode', 'dial2', 'switch', 'color', 'menu', 'diopter', 'stick', 'afon', 'aelock', 'afpoint', 'magnify', 'info', 'quick', 'dial1', 'set', 'play', 'trash'],
    top: ['shutter', 'mfn', 'main', 'rec', 'mode', 'power', 'dial2', 'switch', 'afon', 'aelock', 'afpoint'],
  };
  for (const [name, ids] of Object.entries(before)) assert.deepEqual(marks(VIEWS[name], STAGE).map(m => m.id), ids, name);
});

test('kein Linienende liegt auf einer offenen Klappe', () => {
  for (let yaw = 0; yaw < 6.28; yaw += 0.06) for (const pitch of [-0.6, -0.2, 0.1, 0.3, 0.6, 1]) for (const { id } of KEYS) {
    const eye = eyeAt({ yaw, pitch }, 480), spot = seen(id, eye, 1); if (!spot) continue;
    // Die Linie endet links oder rechts am Rand der Taste
    const way = eye.map((v, i) => v - spot.at[i]), far = Math.hypot(...way), to = way.map(v => v / far), flat = Math.hypot(to[0], to[2]), side = [to[2] / flat, 0, -to[0] / flat];
    for (const k of [-1, 1]) assert.ok(!hidden(spot.at.map((v, i) => v + side[i] * k * spot.inset), to), `${id}, yaw ${yaw.toFixed(2)}, pitch ${pitch}`);
  }
});

test('was hinter einer offenen Klappe verschwindet, verliert sein Schild', () => {
  const low = { yaw: 1.08, pitch: -0.5 };
  assert.ok(seenFrom(low).includes('release') && !seenFrom({ ...low, open: 1 }).includes('release'), 'schräg von unten steht die vordere Klappe vor der Objektiventriegelung');
});
