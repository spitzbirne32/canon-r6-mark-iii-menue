// Lage der Bedienelemente auf dem Gehäuse, ausgemessen in den Blattkoordinaten der Ansichten (siehe shape.mjs)
import { body, solid, march, normal, fromFront, fromRear, fromAbove, up, DRUMS } from './shape.mjs';

const land = (from, dir) => {
  const { at } = march(body, from, dir, 200);
  return { at, dir: normal(body, ...at, 1.2) };
};
const front = (X, Y) => { const [x, y] = fromFront(X, Y); return land([x, y, 80], [0, 0, -1]); };
const rear = (X, Y) => { const [x, y] = fromRear(X, Y); return land([x, y, -70], [0, 0, 1]); };
const above = (X, D) => { const [x, z] = fromAbove(X, D); return land([x, 130, z], [0, -1, 0]); };
const lid = drum => ({ at: [drum.x, drum.to, drum.z], dir: [0, 1, 0] });
const fixed = (at, dir) => ({ at, dir });

const [dx, dy] = fromRear(104.2, 75.5), wheel = rear(104.2, 75.5), [mx, mz] = fromAbove(119, 22);
export const WHEEL = { x: dx, y: dy, z: wheel.at[2], outer: 11.8, inner: 5.6 };
export const MAIN = { x: mx, y: up(12.6) - 9.4, z: mz, r: 9.4, half: 2.1 };
export const LEVER = { angle: 0.5, reach: 14.4 };

// at: Mitte auf der Oberfläche, dir: Blickrichtung nach außen, r: Halbmesser, tip: Punkt, auf den die Beschriftung zeigt
const RAW = {
  shutter: { ...above(115.2, 6.8), r: 5 },
  dof: { ...front(51.6, 86), r: 4.7 },
  release: { ...front(128.2, 56), r: 5.4 },
  mfn: { ...above(108.8, 14.8), dir: [0.12, 0.99, 0], r: 2.2 },
  main: { ...fixed([MAIN.x, MAIN.y + MAIN.r, MAIN.z], [0, 1, 0]), r: 5 },
  rec: { ...above(107.6, 33.6), r: 3.3 },
  mode: { ...lid(DRUMS.mode), r: DRUMS.mode.r },
  power: { ...fixed([DRUMS.dial2.x - Math.sin(LEVER.angle) * (LEVER.reach - 1.6), up(16.8), DRUMS.dial2.z + Math.cos(LEVER.angle) * (LEVER.reach - 1.6)], [0, 1, 0]), r: 3 },
  dial2: { ...lid(DRUMS.dial2), r: DRUMS.dial2.r },
  switch: { ...lid(DRUMS.switch), r: DRUMS.switch.r },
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
};

export const SPOTS = Object.fromEntries(Object.entries(RAW).map(([id, spot]) => {
  // Der Zielpunkt liegt so weit vor der Oberfläche, dass ihn der eigene Knopf nicht verdeckt
  let lift = 1.2, tip;
  do tip = spot.at.map((v, i) => v + spot.dir[i] * (lift += 0.4)); while (solid(...tip) < 1 && lift < 6);
  return [id, { ...spot, tip }];
}));
