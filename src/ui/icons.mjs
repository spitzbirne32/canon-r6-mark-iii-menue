// Eigene, vereinfachte Zeichnungen der Symbole. Klasse „f“ füllt die Fläche statt der Linie.
import { parts, plain } from '../lib/symbols.mjs';

const CAMERA = '<path class="f" fill-rule="evenodd" d="M4 7h3.2l1.6-2.4h6.4L16.8 7H20a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 7Zm8 2.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z"/>';
const FILM = '<path class="f" d="M2.5 11h12.5v8H2.5zM16.5 14l5-3v8l-5-3zM6.2 5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM11.7 5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z"/>';
const FRAME = '<rect x="2.5" y="5" width="19" height="14" rx="1.5"/>';
const POINTS = '<path class="f" d="M10.5 7.5h3v2h-3zM10.5 14.5h3v2h-3zM5.5 11h3v2h-3zM10.5 11h3v2h-3zM15.5 11h3v2h-3z"/>';
const STICK = '<circle class="f" cx="12" cy="12" r="3"/><path class="f" d="m12 2 2.5 3.5h-5zM12 22l-2.5-3.5h5zM2 12l3.5-2.5v5zM22 12l-3.5 2.5v-5z"/>';
const GRID3 = '<path d="M8.8 5v14M15.2 5v14M2.5 9.7h19M2.5 14.3h19"/>';
const CARD = '<path d="M4.5 3.5h11l4 4v13h-15z"/>';
const APERTURE = '<circle cx="12" cy="12" r="9"/><path d="m12 3 3.5 7M20.6 9.5l-7.6 2M18.5 18.2l-5-5.7M8 20l2-7.5M3.3 14l6.7-3.3M6 5.3l6 4.7"/>';
const SCREEN = '<rect x="2.5" y="4.5" width="19" height="12.5" rx="1.5"/><path d="M8 20.5h8"/>';

const SVG = {
  still: CAMERA, mov: FILM,
  playback: `${FRAME}<path class="f" d="M9.5 8.5v7l6-3.5z"/>`,
  dial: '<path d="M2.5 18a9.5 9.5 0 0 1 19 0zM7.5 18a4.5 4.5 0 0 1 9 0M4.5 11.8l1.8 1M8 8.5l1 1.9M12 7.5v2M16 8.5l-1 1.9M19.5 11.8l-1.8 1"/>',
  dial2: '<path d="M2.5 6a9.5 9.5 0 0 0 19 0zM7.5 6a4.5 4.5 0 0 0 9 0M4.5 12.2l1.8-1M8 15.5l1-1.9M12 16.5v-2M16 15.5l-1-1.9M19.5 12.2l-1.8-1"/>',
  'sub-dial': '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  controlring: '<ellipse cx="15" cy="12" rx="5" ry="9.5"/><path d="M15 2.5H9.5C6.7 2.5 4.5 6.8 4.5 12s2.2 9.5 5 9.5H15M5 9h5.3M4.6 12h5.4M5 15h5.3M6.5 6h5M6.5 18h5"/>',
  'multi-controller': STICK, 'multi-controller-menu': STICK,
  'arrows-left-right': '<path d="M3 12h18M7 7.5 2.5 12 7 16.5M17 7.5l4.5 4.5-4.5 4.5"/>',
  'assigned-button': '<circle cx="12" cy="12" r="9"/><circle class="f" cx="12" cy="12" r="4.5"/>',
  'non-detect': '<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M5 19 19 5"/><circle cx="12" cy="9.5" r="2.5"/><path d="M7.5 17c.5-3 2.3-4.3 4.5-4.3s4 1.3 4.5 4.3"/>',
  'area-cross': '<path class="f" d="M10 3h4v4h-4zM10 17h4v4h-4zM3 10h4v4H3zM17 10h4v4h-4z"/><path d="M10 10h4v4h-4z"/>',
  'area-frame': FRAME + POINTS, 'btn-afframe': FRAME + POINTS,
  'pic-style': `${FRAME}<path class="f" d="m12 6.8 1.5 2h-3zM17.5 9.5l-1 2.4-1.9-1.9zM16.5 16.5l-2.5-.4 1.6-2zM7.5 16.5l.9-2.4 1.6 2zM6.5 9.5l2.9.5-1.9 1.9z"/>`,
  'exp-com': '<rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M20 4 4 20M6 8.5h5M8.5 6v5M13 16.5h5"/>',
  monitor: SCREEN, computer: '<rect x="4.5" y="5" width="15" height="10" rx="1"/><path d="M2 18.5h20"/>',
  viewfinder: '<path d="M3 9.5 6 5h12l3 4.5v7L18 19H6l-3-2.5z"/><rect class="f" x="8" y="9.5" width="8" height="5" rx="1"/>',
  'display-slash-finder': '<rect x="1.5" y="6" width="9" height="7" rx="1"/><path d="m9 19 6-14"/><path d="M14 13.5 15.5 11h5.5l1.5 2.5v3.5L21 18.5h-5.5L14 17z"/>',
  'vari-angle': '<rect x="1.5" y="9" width="8.5" height="7.5" rx="1"/><rect class="f" x="3.5" y="11" width="4.5" height="3.5"/><path d="M12 8.5h2l1-2h3l1 2h3.5v9H12z"/>',
  smartphone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  card1: `${CARD}<text x="12" y="17.5">1</text>`, card2: `${CARD}<text x="12" y="17.5">2</text>`,
  folder: '<path d="M2.5 6h7l2 2.5h10V19h-19z"/>',
  'remote-ctrl': '<path d="m10.5 9.5 4 4-6 7-5.5-5z"/><path d="M15 9a4 4 0 0 0-3-3M19 8.5A8 8 0 0 0 13 2.5"/><circle class="f" cx="10" cy="14" r="1.3"/>',
  'wifi-web-cloud': '<path d="M7 18.5a4.5 4.5 0 0 1-.4-9 6 6 0 0 1 11.4 1.3 3.9 3.9 0 0 1-.5 7.7z"/><path d="m9.5 13.5 2 2 3.5-3.8"/>',
  'ftp-server': '<path class="f" fill-rule="evenodd" d="M3 3h10v18H3zm2 3v1.8h6V6zm0 4v1.8h6V10z"/><path d="M13 12h7M20 5v14"/><circle class="f" cx="18.5" cy="12" r="2"/>',
  language: '<path d="M3 4.5h18v11.5h-9.5L7 20v-4H3z"/><path d="M7 8.5h10M7 12h6"/>',
  'time-lapse': `${FILM}<path d="M17.5 3v5M20 5.5h-5"/>`,
  'clean-now': '<rect x="7" y="9" width="13" height="10" rx="1"/><path class="f" d="m5 2.5 1 2.7 2.7 1L6 7.2 5 10 4 7.2 1.3 6.2l2.7-1zM20 3l.7 1.8 1.8.7-1.8.7L20 8l-.7-1.8-1.8-.7 1.8-.7z"/>',
  'grid-3x3': FRAME + GRID3, 'grid-diag': `${FRAME}${GRID3}<path d="m2.5 5 19 14M21.5 5l-19 14"/>`,
  'grid-6x4': `${FRAME}<path d="M5.7 5v14M8.8 5v14M12 5v14M15.2 5v14M18.3 5v14M2.5 8.5h19M2.5 12h19M2.5 15.5h19"/>`,
  fine: '<path class="f" d="M4 5a14 14 0 0 1 14 14H4z"/>', normal: '<path class="f" d="M4 5h5v5h5v4h5v5H4z"/>',
  dof: APERTURE, 'btn-dof': APERTURE,
  'shutterbtn-halfpress': '<path d="M3 17.5h18M6.5 17.5v-4a3 3 0 0 1 3-3h5a3 3 0 0 1 3 3v4M12 2v5M9.8 5 12 7.3 14.2 5"/>',
  'btn-rec': '<circle cx="12" cy="12" r="9"/><circle class="f" cx="12" cy="12" r="4"/>',
  'btn-aelock': '<path d="M12 4v16M5 8l14 8M19 8 5 16"/>',
  'btn-magnify': '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5.5 5.5"/>',
  'btn-remote1': '<circle cx="12" cy="12" r="9"/><text x="12" y="16.2">1</text>', 'btn-remote2': '<circle cx="12" cy="12" r="9"/><text x="12" y="16.2">2</text>',
  'btn-smn': '<path class="f" d="M13.5 2 5 13.5h5.5L9 22l9-12h-5.8z"/>',
  erase: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13.5h10L18 7M10 11v6M14 11v6"/>',
  // Anschlüsse
  headphones: '<path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2"/><path class="f" d="M3 13.5h4v7H5.5A2.5 2.5 0 0 1 3 18zM17 13.5h4V18a2.5 2.5 0 0 1-2.5 2.5H17z"/>',
  'release-cable': '<rect x="6" y="2.5" width="8" height="12.5" rx="3"/><circle class="f" cx="10" cy="7" r="1.8"/><path d="M10 15v2.5a3.8 3.8 0 0 0 7.6 0V13"/>',
  usb: '<path d="M12 19V5M12 16l-5.5-3.5V10M12 13.5l5.5-3.5V8"/><path class="f" d="m12 1.5 2.5 4.3h-5z"/><circle class="f" cx="12" cy="20" r="2.2"/><circle class="f" cx="6.5" cy="8.8" r="1.9"/><path class="f" d="M15.7 5h3.6v3.6h-3.6z"/>',
  // Registerkarten und Oberfläche
  'tab-shooting': CAMERA, 'tab-playback': `${FRAME}<path class="f" d="M9.5 8.5v7l6-3.5z"/>`,
  'tab-network': '<path d="M3 16c2.5-9 6-9 9-4s6.5 5 9-4M2.5 11.5 3 16l4.5-1M21.5 12.5 21 8l-4.5 1"/>',
  'tab-setup': '<path class="f" d="M8 2.5a6 6 0 0 0-1.5 9.8c.7.6 2 1.2 3 1.5V20a2.5 2.5 0 0 0 5 0v-6.2c1-.3 2.3-.9 3-1.5A6 6 0 0 0 16 2.5V8l-2 1.5h-4L8 8z"/>',
  'tab-customize': '<path class="f" fill-rule="evenodd" d="M11 6.5A8 8 0 1 0 18.5 14H11z"/><path d="M14 3h8M14 6.5h8M14 10h8"/>',
  'tab-custom': '<path class="f" fill-rule="evenodd" d="M4 5h3.5L9 3h6l1.5 2H20v10.5H4zm8 2.2a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2Z"/><path d="M4.5 18.5V21M9.5 18.5V21M14.5 18.5V21M19.5 18.5V21"/>',
  'tab-mymenu': '<path class="f" d="m12 2.5 2.9 6.3 6.9.8-5.1 4.7 1.4 6.8-6.1-3.4-6.1 3.4 1.4-6.8-5.1-4.7 6.9-.8z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5.5 5.5"/>',
  left: '<path d="m14.5 5-7 7 7 7"/>', right: '<path d="m9.5 5 7 7-7 7"/>', up: '<path d="m5 14.5 7-7 7 7"/>', down: '<path d="m5 9.5 7 7 7-7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7"/>', back: '<path d="M20 17v-2a4 4 0 0 0-4-4H5M9 6.5 4.5 11 9 15.5"/>', open: '<path d="M8 4H4v16h16v-4M13 4h7v7M20 4 10.5 13.5"/>',
};
const TEXT = {
  CP: 'CP', raw: 'RAW', craw: 'CRAW', 'hdr-mode': 'HDR', 'hdr-movie-shooting': 'HDR', es: 'ES', sf: 'S&F', 'shooting-high2': 'H', q1: 'Q1', q2: 'Q2',
  'btn-mfn': 'M-Fn', 'btn-afon': 'AF-ON', 'btn-color': 'COLOR', 'btn-set': 'SET', 'btn-lfn': 'L-Fn', 'tab-af': 'AF',
};

export const drawn = name => Boolean(SVG[name] || TEXT[name]);

// Dieselbe Zeichnung als Pfade für eine Zeichenfläche (Aufdrucke am 3D-Modell)
export const shapes = name => [...SVG[name].matchAll(/<(path|circle|rect|ellipse)([^>]*)>/g)].map(([, tag, rest]) => {
  const at = Object.fromEntries([...rest.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])), n = key => Number(at[key] ?? 0), path = new Path2D(tag === 'path' ? at.d : undefined);
  if (tag === 'circle') path.arc(n('cx'), n('cy'), n('r'), 0, 7);
  if (tag === 'ellipse') path.ellipse(n('cx'), n('cy'), n('rx'), n('ry'), 0, 0, 7);
  if (tag === 'rect') path.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx'));
  return { path, filled: at.class === 'f' };
});
const escape = text => text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Zeichnungen sind Schmuck; wer sie nicht sieht, bekommt plain() als Bezeichnung.
export const icon = name => (SVG[name]
  ? `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${SVG[name]}</svg>`
  : `<span class="chip${name.startsWith('btn-') ? ' chip-key' : ''}" aria-hidden="true">${escape(TEXT[name])}</span>`);

// Text mit Zeichnungen. Ein Symbol hält mit seinem Wort zusammen (.tie), damit es nie allein am Zeilenende steht;
// lange Doppelwörter dürfen nach dem Schrägstrich umbrechen.
export const rich = text => text.split(/([^\s{}]*(?:\{[^}]+\})+ ?[^\s{}/-]*(?:-|\/(?!\p{L}))?)/u).map((piece, i) => {
  const html = parts(piece).map(p => (p.symbol ? icon(p.symbol) : escape(p.text).replace(/\/(?=\p{L}{4})/gu, '/<wbr>'))).join('');
  return i % 2 && piece.replace(/\{[^}]+\}/g, '').trim() ? `<span class="tie">${html}</span>` : html;
}).join('');

// Dieselbe Bezeichnung als aria-label: ohne Zeichnungen, die Symbole beim Namen genannt
export const spoken = text => escape(plain(text));
