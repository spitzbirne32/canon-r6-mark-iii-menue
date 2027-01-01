// Lage der Bedienelemente auf dem Gehäuse, ausgemessen in den Blattkoordinaten der Ansichten (siehe shape.mjs)
import { body, solid, march, normal, fromFront, fromRear, fromAbove, up, DRUMS, MAIN } from './shape.mjs';
import { CARDS, FLOOR, PORTS, opened } from './openings.mjs';

const land = (from, dir) => {
  const { at } = march(body, from, dir, 200);
  return { at, dir: normal(body, ...at, 1.2) };
};
const front = (X, Y) => { const [x, y] = fromFront(X, Y); return land([x, y, 80], [0, 0, -1]); };
const rear = (X, Y) => { const [x, y] = fromRear(X, Y); return land([x, y, -70], [0, 0, 1]); };
const above = (X, D) => { const [x, z] = fromAbove(X, D); return land([x, 130, z], [0, -1, 0]); };
const lid = drum => ({ at: [drum.x, drum.to, drum.z], dir: [0, 1, 0] });
const fixed = (at, dir) => ({ at, dir });

const [dx, dy] = fromRear(104.2, 75.5), wheel = rear(104.2, 75.5);
export const WHEEL = { x: dx, y: dy, z: wheel.at[2], outer: 11.8, inner: 5.6 };
export const LEVER = { angle: 0.5, reach: 14.4 };

// Seitliche Zielpunkte für alles, was übersteht: Ein Rad ist auch zu sehen, wenn man nicht auf seine Oberseite schaut
const around = ({ x, z, r, from, to }) => Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2, dir = [Math.sin(a), 0, Math.cos(a)];
  return { at: [x + dir[0] * (r + 1), from + (to - from) * 0.6, z + dir[2] * (r + 1)], dir };
});

// at: Mitte auf der Oberfläche, dir: Blickrichtung nach außen, r: Halbmesser, more: weitere Zielpunkte für die Beschriftung
const RAW = {
  shutter: { ...above(115.2, 6.8), r: 5 },
  dof: { ...front(51.6, 86), r: 4.7 },
  release: { ...front(128.2, 56), r: 3.8 },
  mfn: { ...above(108.8, 14.8), dir: [0.12, 0.99, 0], r: 2.2 },
  main: { ...fixed([MAIN.x, MAIN.y + MAIN.r, MAIN.z], [0, 1, 0]), r: 5, more: [0.8, -0.8].map(a => ({ at: [MAIN.x, MAIN.y + Math.cos(a) * (MAIN.r + 1), MAIN.z + Math.sin(a) * (MAIN.r + 1)], dir: [0, Math.cos(a), Math.sin(a)] })) },
  rec: { ...above(107.6, 33.6), r: 3.3 },
  mode: { ...lid(DRUMS.mode), r: DRUMS.mode.r, more: around(DRUMS.mode) },
  power: { ...fixed([DRUMS.dial2.x - Math.sin(LEVER.angle) * (LEVER.reach - 1.6), up(16.8), DRUMS.dial2.z + Math.cos(LEVER.angle) * (LEVER.reach - 1.6)], [0, 1, 0]), r: 3 },
  // Wo der Hebel des Netzschalters steht, ist das Rad verdeckt
  dial2: { ...lid(DRUMS.dial2), r: DRUMS.dial2.r, more: around(DRUMS.dial2).filter(({ dir }) => dir[2] * Math.cos(LEVER.angle) - dir[0] * Math.sin(LEVER.angle) < Math.cos(0.35)) },
  switch: { ...lid(DRUMS.switch), r: DRUMS.switch.r, more: around(DRUMS.switch) },
  color: { ...rear(11.6, 33.3), r: 3.4 },
  menu: { ...rear(20.8, 33.3), r: 3.4 },
  diopter: { ...fixed([fromRear(75.6, 26.3)[0], up(26.3), -28.6], [-0.6, 0, -0.8]), r: 4 },
  stick: { ...rear(88.8, 32.7), r: 4.6 },
  afon: { ...rear(102.8, 31.2), r: 3.2 },
  aelock: { ...rear(121.8, 32), r: 2.8 },
  afpoint: { ...rear(129.8, 32.9), r: 2.8 },
  magnify: { ...rear(94.9, 45.3), r: 3.3 },
  info: { ...rear(95, 54.6), r: 3.3 },
  quick: { ...rear(106.1, 54.7), r: 3.3 },
  dial1: { ...fixed([dx - 6.2, dy + 6.2, WHEEL.z - 1.8], [0, 0, -1]), r: 11.8 },
  set: { ...fixed([dx, dy, WHEEL.z - 1.6], [0, 0, -1]), r: 4.3 },
  play: { ...rear(100.4, 94.3), r: 3.2 },
  trash: { ...rear(110, 94.3), r: 3.2 },
  // Hinter den Klappen: Buchsen und die Enden der Karten, r reicht bis zum Rand der schmalen Seite
  ...Object.fromEntries(Object.entries(PORTS).map(([id, { y, z, wide, flap }]) => [id, { ...fixed([FLOOR, y, z], [1, 0, 0]), r: wide / 2 + 1, flap }])),
  ...Object.fromEntries(Object.entries(CARDS).map(([id, { y, z, tip }]) => [id, { ...fixed([tip[1], y, z], [-1, 0, 0]), r: 2, flap: 'card' }])),
};

export const SPOTS = Object.fromEntries(Object.entries(RAW).map(([id, { more = [], ...spot }]) => {
  // Der Zielpunkt liegt so weit vor der Oberfläche, dass ihn der eigene Knopf nicht verdeckt
  const around = spot.flap ? opened : solid;
  let lift = 0.8, tip;
  do tip = spot.at.map((v, i) => v + spot.dir[i] * (lift += 0.4)); while (around(...tip) < 0.8 && lift < 6);
  // Bei Knöpfen endet die Linie am Rand, damit die Aufschrift frei bleibt; bei Rädern und Schaltern am Zielpunkt selbst
  const button = !more.length && !['power', 'dial1', 'diopter'].includes(id);
  return [id, { ...spot, inset: button ? spot.r * 0.85 : 0, tips: [{ at: tip, dir: spot.dir }, ...more.filter(t => solid(...t.at) > 0.5)] }];
}));
