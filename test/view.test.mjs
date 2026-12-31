import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/vendor/three.mjs';
import { KEYS } from '../src/data/keys.mjs';
import { solid } from '../src/lib/shape.mjs';
import { SPOTS } from '../src/lib/keyspots.mjs';
import { DRUMS } from '../src/lib/shape.mjs';
import { VIEWS, CENTER, FOV, eyeAt, nearest, seen, lens, layout, sizeFor } from '../src/lib/view.mjs';

const STAGE = { w: 850, h: 560 }, from = v => eyeAt(v, 480);
const seenFrom = v => KEYS.map(k => k.id).filter(id => seen(id, from(v)));
const GRID = [];
for (let yaw = 0; yaw < 6.28; yaw += 0.17) for (const pitch of [-1, -0.4, 0, 0.2, 0.4, 0.6, 0.8, 1.05, 1.4]) GRID.push({ yaw, pitch });

test('jede Taste hat einen Platz am Gehäuse und Zielpunkte frei davor', () => {
  assert.deepEqual(Object.keys(SPOTS).sort(), KEYS.map(k => k.id).sort());
  for (const [id, { tips }] of Object.entries(SPOTS)) for (const { at, dir } of tips) {
    assert.ok(solid(...at) > 0.4, `${id} steckt im Gehäuse: ${solid(...at)}`);
    assert.ok(solid(...at) < 7, `${id} schwebt: ${solid(...at)}`);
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
    for (const view of GRID) {
      const l = lens(view, stage), items = KEYS.flatMap(k => { const tip = seen(k.id, l.eye); return tip ? [{ id: k.id, at: l.project(tip.at) }] : []; });
      const { boxes, w, h } = layout(items, stage), where = `yaw ${view.yaw.toFixed(2)}, pitch ${view.pitch}`;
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
