import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/vendor/three.mjs';
import { KEYS } from '../src/data/keys.mjs';
import { solid } from '../src/lib/shape.mjs';
import { SPOTS } from '../src/lib/keyspots.mjs';
import { VIEWS, FOV, CENTER, ZOOM, label, lens, marks } from '../src/lib/view.mjs';
import { anchor, blend, grab, notch, step } from '../src/lib/zoom.mjs';

const STAGES = { PC: { w: 870, h: 660 }, Laptop: { w: 816, h: 560 }, Tablet: { w: 700, h: 520 }, Handy: { w: 351, h: 320 }, 'kleines Handy': { w: 296, h: 320 } };
const PC = STAGES.Laptop, WHOLE = { ...VIEWS.back, zoom: 1, focus: CENTER };
const close = (a, b, far = 0.01) => a.every((v, i) => Math.abs(v - b[i]) < far);
const tip = id => SPOTS[id].tips[0].at;

test('ohne Vergrößerung ist immer die ganze Kamera im Bild, egal worauf man vorher geschaut hat', () => {
  for (const focus of [CENTER, tip('mode'), [300, -200, 90]]) {
    const l = lens({ ...WHOLE, focus }, PC);
    assert.deepEqual(l.crop, [0, 0, PC.w, PC.h]);
    for (const id of ['menu', 'trash']) assert.ok(close(l.project(tip(id)), lens(VIEWS.back, PC).project(tip(id))));
  }
});

test('vergrößert stimmt die Projektion mit der Kamera von three.js überein', () => {
  for (const [name, zoom] of [['front', 1.5], ['back', 3], ['top', 4], ['grip', 2]]) for (const focus of [CENTER, tip('set'), tip('mode')]) {
    const view = { ...VIEWS[name], zoom, focus }, l = lens(view, PC), c = new THREE.PerspectiveCamera(FOV, PC.w / PC.h, 10, 9000);
    c.position.set(...l.eye); c.lookAt(...CENTER); c.setViewOffset(PC.w, PC.h, ...l.crop); c.updateMatrixWorld();
    for (const { tips } of Object.values(SPOTS)) {
      const p = new THREE.Vector3(...tips[0].at).project(c);
      assert.ok(close([(p.x + 1) / 2 * PC.w, (1 - p.y) / 2 * PC.h], l.project(tips[0].at)), `${name} ${zoom}`);
    }
  }
});

test('der Ausschnitt verlässt das ganze Bild nie', () => {
  for (const zoom of [1, 1.3, 2, ZOOM]) for (const focus of [CENTER, tip('mode'), tip('trash'), [400, 400, 0], [-400, -400, 0]]) for (const view of Object.values(VIEWS)) {
    const [x, y, w, h] = lens({ ...view, zoom, focus }, PC).crop;
    assert.ok(x > -1e-6 && y > -1e-6 && x + w < PC.w + 1e-6 && y + h < PC.h + 1e-6);
    assert.ok(Math.abs(w * zoom - PC.w) < 1e-6 && Math.abs(h * zoom - PC.h) < 1e-6);
  }
});

test('beim Zoomen bleibt unter dem Zeiger, was dort war, mit zwei Fingern wandert es mit', () => {
  let view = { ...WHOLE };
  for (const zoom of [1.4, 2.5, 3.9, 2.2]) {
    const at = lens(view, PC).project(tip('quick'));
    view = grab(view, PC, zoom, at);
    assert.equal(view.zoom, zoom);
    assert.ok(close(lens(view, PC).project(tip('quick')), at), `Zoom ${zoom}`);
  }
  const from = lens(view, PC).project(tip('quick')), to = [from[0] - 60, from[1] + 25];
  assert.ok(close(lens(grab(view, PC, 3, from, to), PC).project(tip('quick')), to));
  // Blickrichtung ändert sich dabei nicht
  assert.deepEqual([view.yaw, view.pitch], [VIEWS.back.yaw, VIEWS.back.pitch]);
});

test('die Vergrößerung bleibt zwischen ganzer Kamera und dem größten Wert', () => {
  assert.equal(grab(WHOLE, PC, 0.2, [10, 10]).zoom, 1);
  assert.equal(grab(WHOLE, PC, 99, [10, 10]).zoom, ZOOM);
});

test('beim Drehen bleibt stehen, was in der Mitte des Ausschnitts liegt', () => {
  for (const [name, id] of [['back', 'info'], ['back', 'aelock'], ['front', 'dof'], ['top', 'rec']]) {
    const near = { ...VIEWS[name], zoom: 3, focus: tip(id) }, at = anchor(near, PC);
    assert.ok(Math.abs(solid(...at)) < 0.1, `${id}: Drehpunkt liegt auf dem Gehäuse, ${solid(...at)}`);
    // Der neue Drehpunkt verschiebt das Bild nicht
    assert.ok(close(lens({ ...near, focus: at }, PC).crop, lens(near, PC).crop, 0.05), id);
    const turned = lens({ ...near, yaw: near.yaw + 0.25, focus: at }, PC).project(at), middle = [PC.w / 2, PC.h / 2];
    assert.ok(close(turned, middle, 1), `${id}: ${turned}`);
  }
  assert.deepEqual(anchor({ ...WHOLE, focus: tip('set') }, PC), CENTER);
  // Neben der Kamera ist nichts zu treffen, das Bild darf trotzdem nicht springen
  const beside = { ...VIEWS.back, zoom: 4, focus: [200, 140, 0] };
  assert.ok(close(lens({ ...beside, focus: anchor(beside, PC) }, PC).crop, lens(beside, PC).crop, 0.05));
});

test('Mausrad und Touchpad zoomen in vernünftigen Schritten', () => {
  const wheel = (deltaY, more) => notch({ deltaY, deltaMode: 0, ctrlKey: false, ...more });
  assert.ok(wheel(-120) > 1.15 && wheel(-120) < 1.4, `Raste hinein ${wheel(-120)}`);
  assert.ok(Math.abs(wheel(-120) * wheel(120) - 1) < 1e-9);
  assert.equal(wheel(0), 1);
  // Firefox meldet Zeilen statt Bildpunkte
  assert.ok(Math.abs(wheel(3, { deltaMode: 1 }) - wheel(120)) < 0.02);
  // Zwei Finger auf dem Touchpad: kleine Werte, deutliche Wirkung. Strg und Mausrad: große Werte, trotzdem kein Sprung.
  assert.ok(wheel(-5, { ctrlKey: true }) > 1.04);
  assert.ok(wheel(-120, { ctrlKey: true }) < 1.4);
  assert.ok(wheel(-5000) < 1.4 && wheel(1, { deltaMode: 2 }) > 0.7);
});

test('die Knöpfe führen in vier Schritten ganz heran und genau zurück', () => {
  const up = [1]; while (up.at(-1) < ZOOM) up.push(step(up.at(-1), 1));
  assert.equal(up.length, 5);
  assert.equal(up.at(-1), ZOOM);
  let z = ZOOM; for (let i = 0; i < 4; i++) z = step(z, -1);
  assert.equal(z, 1);
  assert.equal(step(1, -1), 1);
  assert.equal(step(ZOOM, 1), ZOOM);
  for (let from = 1; from < ZOOM; from += 0.05) assert.ok(step(from, 1) > from && (from === 1 || step(from, -1) < from), `${from}`);
});

test('ein Schwenk beginnt und endet genau an seinen Blickpunkten', () => {
  const from = { ...VIEWS.front, zoom: 3, focus: tip('dof') }, to = { ...VIEWS.back, zoom: 1, focus: CENTER };
  assert.deepEqual(blend(from, to, 0), from);
  assert.deepEqual(blend(from, to, 1), to);
  const half = blend(from, to, 0.5);
  assert.ok(half.zoom > 1 && half.zoom < 3 && half.yaw > from.yaw && half.yaw < to.yaw);
  // Die Klappen gehen im selben Schwenk auf und zu
  assert.equal(blend(from, { ...to, open: 1 }, 0.5).open, 0.5);
  assert.equal(blend({ ...from, open: 1 }, to, 0.75).open, 0.25);
});

// ---- Beschriftung, wenn das Bild vergrößert ist ----
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const side = (px, py, qx, qy, rx, ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
const crosses = ([a, b, c, d], [e, f, g, h]) => side(a, b, c, d, e, f) !== side(a, b, c, d, g, h) && side(e, f, g, h, a, b) !== side(e, f, g, h, c, d);

for (const [name, stage] of Object.entries(STAGES)) {
  test(`${name}, vergrößert: Schilder liegen im Bild, überdecken weder sich noch Tasten, ihre Linien kreuzen sich nicht`, () => {
    const kinds = {};
    for (let yaw = 0.05; yaw < 6.28; yaw += 0.45) for (const pitch of [-0.5, 0.1, 0.5, 1.1, 1.4]) for (const zoom of [1.1, 1.5, 2, 2.83, ZOOM]) for (const [focus, open] of [[CENTER, 1], [tip('quick')], [tip('mode')], [tip('dof')], [tip('usb'), 1], [tip('card1'), 1]]) {
      const view = { yaw, pitch, zoom, focus, open }, all = marks(view, stage), { kind, boxes } = label(all, stage, zoom), where = `${kind}, yaw ${yaw.toFixed(2)}, pitch ${pitch}, Zoom ${zoom}`;
      kinds[kind] = (kinds[kind] ?? 0) + 1;
      // Am Bildrand angeschnittene Tasten bekommen kein Schild, unter den Nummern am Rand liegende auch nicht, alle anderen immer
      const strip = kind === 'number' ? 42 : 10, ids = boxes.map(b => b.id), within = ([x, y], edge) => x > edge && x < stage.w - edge && y > 10 && y < stage.h - 10;
      for (const { id, at } of all) assert.ok(within(at, strip) ? ids.includes(id) : within(at, 10) || !ids.includes(id), `${id} bei ${at.map(Math.round)}: ${where}`);
      for (const b of boxes) {
        assert.ok(b.x >= 0 && b.x + b.w <= stage.w && b.y >= 0 && b.y + b.h <= stage.h, `${b.id} ragt hinaus, ${where}`);
        for (const { id, at: [x, y] } of all) if (kind === 'near' || ids.includes(id)) assert.ok(x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h, `${b.id} verdeckt ${id}, ${where}`);
        for (const c of boxes) if (b.id < c.id) {
          assert.ok(!overlap(b, c), `${b.id} und ${c.id} überdecken sich, ${where}`);
          assert.ok(kind !== 'near' && b.x !== c.x || !crosses(b.line, c.line), `Linien von ${b.id} und ${c.id} kreuzen sich, ${where}`);
        }
      }
    }
    assert.ok(kinds.near > 0, JSON.stringify(kinds));
  });
}

test('auf PC und Laptop stehen auch vergrößert immer die Namen da', () => {
  for (const stage of [STAGES.PC, STAGES.Laptop]) for (const view of Object.values(VIEWS)) for (const zoom of [1.7, 2, 2.83, ZOOM]) for (const k of KEYS) {
    const near = { ...view, zoom, focus: tip(k.id) };
    assert.notEqual(label(marks(near, stage), stage, zoom).kind, 'number', `${view.name} ${zoom} ${k.id}`);
  }
});

test('wählt man vergrößert eine Taste aus der Liste, steht sie danach beschriftet im Bild', () => {
  for (const stage of Object.values(STAGES)) for (const zoom of [1.2, 2, 3, ZOOM]) for (const k of KEYS) {
    const spot = marks({ ...VIEWS[k.side] }, stage).find(m => m.id === k.id), view = { ...VIEWS[k.side], zoom, focus: spot.spot };
    assert.ok(label(marks(view, stage), stage, zoom).boxes.some(b => b.id === k.id), `${k.id} bei Zoom ${zoom}, ${stage.w} px`);
  }
});

test('ohne Vergrößerung bleibt die Beschriftung in den beiden Spalten', () => {
  for (const stage of Object.values(STAGES)) for (const view of Object.values(VIEWS)) {
    const all = marks(view, stage), { kind, boxes } = label(all, stage, 1);
    assert.notEqual(kind, 'near');
    assert.equal(boxes.length, all.length);
    assert.ok(new Set(boxes.map(b => b.x)).size <= 2);
  }
});
