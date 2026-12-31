// Blick auf das Modell: Kamerastandort, Sichtbarkeit der Tasten, Platz für die Beschriftung
import { solid, march } from './shape.mjs';
import { SPOTS } from './keyspots.mjs';

export const CENTER = [0, 47, 5];
export const VIEWS = {
  front: { name: 'Vorn', yaw: -0.32, pitch: 0.2 },
  back: { name: 'Hinten', yaw: Math.PI + 0.12, pitch: 0.12 },
  top: { name: 'Oben', yaw: Math.PI, pitch: 1.32 },
  grip: { name: 'Griffseite', yaw: -Math.PI / 2, pitch: 0.16 },
  ports: { name: 'Anschlussseite', yaw: Math.PI / 2, pitch: 0.16 },
};
export const LIMIT = 1.45;

// yaw 0 blickt von vorn auf das Objektiv, positive Winkel gehen zur Anschlussseite; pitch hebt den Blick nach oben
export const eyeAt = ({ yaw, pitch }, distance) => [
  CENTER[0] + Math.sin(yaw) * Math.cos(pitch) * distance, CENTER[1] + Math.sin(pitch) * distance, CENTER[2] + Math.cos(yaw) * Math.cos(pitch) * distance,
];

// Nächster gleichwertiger Winkel, damit ein Knopfdruck nie die lange Runde dreht
export const nearest = (from, to) => to + Math.round((from - to) / (2 * Math.PI)) * 2 * Math.PI;

const FACING = 0.26;
export function visible(id, eye) {
  const { tip, dir } = SPOTS[id], way = eye.map((v, i) => v - tip[i]), far = Math.hypot(...way), to = way.map(v => v / far);
  return to[0] * dir[0] + to[1] * dir[1] + to[2] * dir[2] > FACING && !march(solid, tip.map((v, i) => v + to[i] * 0.6), to, 200);
}
