// Heranzoomen, Verschieben und Drehen um das, was man gerade ansieht. Läuft ohne Browser.
import { solid, march } from './shape.mjs';
import { CENTER, ZOOM, lens } from './view.mjs';

const within = zoom => Math.max(1, Math.min(ZOOM, zoom));

// Neuer Blick, bei dem unter dem Bildpunkt to liegt, was vorher unter from lag
export function grab(view, size, zoom, from, to = from) {
  const old = lens(view, size), now = within(zoom), ratio = old.zoom / now, half = [size.w / 2, size.h / 2];
  // Was nachher in der Bildmitte steht, in den Bildpunkten von vorher
  const middle = half.map((m, i) => from[i] + (m - to[i]) * ratio);
  return { ...view, zoom: now, focus: old.lift(middle, old.depth(view.focus ?? CENTER)) };
}

// Der Punkt des Gehäuses in der Bildmitte. Dreht man um ihn, läuft er beim Drehen nicht aus dem Bild.
export function anchor(view, size) {
  const { zoom, reach, eye, lift } = lens(view, size);
  if (zoom === 1) return CENTER;
  const at = lift([size.w / 2, size.h / 2], reach), way = at.map((v, i) => v - eye[i]), far = Math.hypot(...way), dir = way.map(v => v / far);
  return march(solid, at.map((v, i) => v - dir[i] * 130), dir, 260)?.at ?? at;
}

// Faktor für eine Bewegung am Mausrad. Das Auseinanderziehen auf dem Touchpad meldet der Browser als Mausrad mit Strg.
const UNIT = [1, 40, 400];
export const notch = ({ deltaY, deltaMode, ctrlKey }) => Math.exp(-Math.max(-0.3, Math.min(0.3, deltaY * UNIT[deltaMode] * (ctrlKey ? 0.01 : 0.002))));

// Nächste Stufe für die Knöpfe, way ist 1 oder -1
export function step(zoom, way) {
  const at = Math.log(zoom) / Math.log(Math.SQRT2), next = way > 0 ? Math.floor(at + 0.25) + 1 : Math.ceil(at - 0.25) - 1;
  return within(Math.SQRT2 ** next);
}

// Blick auf dem Weg von a nach b, t läuft von 0 bis 1
export function blend(a, b, t) {
  if (t <= 0 || t >= 1) return { ...(t <= 0 ? a : b) };
  const mix = (x, y) => x + (y - x) * t;
  return { ...b, yaw: mix(a.yaw, b.yaw), pitch: mix(a.pitch, b.pitch), open: mix(a.open ?? 0, b.open ?? 0), zoom: a.zoom * (b.zoom / a.zoom) ** t, focus: a.focus.map((v, i) => mix(v, b.focus[i])) };
}
