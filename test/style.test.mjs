import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = (await Promise.all(['style', 'kamera'].map(f => readFile(new URL(`../src/ui/${f}.css`, import.meta.url), 'utf8')))).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

// Regeln als [{ selector, body, media }], eine Ebene @media genügt hier
function rules(text, media = '') {
  const list = [];
  for (let i = 0; i < text.length;) {
    const open = text.indexOf('{', i);
    if (open < 0) break;
    let depth = 1, end = open + 1;
    while (depth) { const c = text[end++]; if (c === '{') depth++; else if (c === '}') depth--; }
    const head = text.slice(i, open).split(';').at(-1).trim(), body = text.slice(open + 1, end - 1);
    if (head.startsWith('@media')) list.push(...rules(body, head.slice(6).trim()));
    else if (!head.startsWith('@')) for (const selector of head.split(/,(?![^(]*\))/)) list.push({ selector: selector.trim(), body, media });
    i = end;
  }
  return list;
}
const all = rules(css), bare = s => s.replace(/:not\([^)]*\)|\[aria-pressed="false"\]|:hover|:active|::before/g, '').replaceAll(':where()', '').trim();

test('Farben beim Darüberfahren gelten nur mit der Maus, sonst blieben sie nach dem Antippen stehen', () => {
  const hover = all.filter(r => r.selector.includes(':hover'));
  assert.ok(hover.length > 15, `${hover.length} Regeln`);
  assert.deepEqual(hover.filter(r => r.media !== '(hover: hover)').map(r => r.selector), []);
});

test('was auf die Maus reagiert, reagiert auch auf das Drücken', () => {
  const pressed = new Set(all.filter(r => r.selector.includes(':active') && !r.media).map(r => bare(r.selector)));
  const missing = all.filter(r => r.selector.includes(':hover')).map(r => bare(r.selector)).filter(s => !pressed.has(s));
  assert.deepEqual(missing, []);
});

test('alles Ausgewählte bleibt im Kontrastmodus erkennbar', () => {
  const forced = all.filter(r => r.media === '(forced-colors: active)').map(r => r.selector).join('\n');
  for (const part of ['.choice button[aria-pressed="true"]', '.mode button[aria-pressed="true"]', '.tab[aria-current]', '.lcd-pages button[aria-current]::before', '.row-active', '.step[aria-current]', '.hits li[aria-selected="true"]', '.key-row[open] summary', '.tag.is-picked', '.values .marked', '.is-next', '.switch[aria-checked="true"] .track']) assert.ok(forced.includes(part), part);
});

test('im Kontrastmodus setzt sich die Schriftfarbe der markierten Zeile auch gegen das Blau des eingestellten Wertes durch', () => {
  const [a, b] = weight('.row-on .row-name'), forced = all.filter(r => r.media === '(forced-colors: active)' && /color:\s*HighlightText/.test(r.body));
  assert.ok(forced.some(r => { const [x, y] = weight(r.selector); return r.selector.includes('.row-active') && r.selector.endsWith('.row-name') && (x > a || (x === a && y >= b)); }));
});

test('bei den Schildern am Modell wird nur seitlich abgeschnitten, nicht an den Unterlängen', () => {
  const part = all.find(r => r.selector === '.tag > *').body;
  assert.match(part, /overflow:\s*clip visible/);
});

test('Ausgewähltes sieht in allen Auswahlreihen gleich aus', () => {
  const own = all.filter(r => !r.media && /\.choice button\[aria-pressed="true"\]/.test(r.selector) && !r.selector.startsWith('.choice'));
  assert.deepEqual(own.map(r => r.selector), [], 'keine eigene Farbe je Auswahlreihe');
});

// Gewicht eines Selektors, soweit es hier vorkommt: Klassen, Attribute und Zustände, dann Elementnamen
const weight = s => { const t = s.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '').replace(/::[\w-]+/g, ''); return [(t.match(/\.[\w-]+|\[[^\]]+\]|:(?!not)[\w-]+/g) ?? []).length, (t.match(/(^|[\s(])[a-z]\w*/g) ?? []).length]; };
test('„gedrückt“ setzt sich auch unter dem Mauszeiger durch', () => {
  for (const h of all.filter(r => r.selector.includes(':hover'))) {
    const rivals = all.filter(r => r.selector.includes(':active') && !r.media && bare(r.selector) === bare(h.selector)).map(r => weight(r.selector)), [a, b] = weight(h.selector);
    assert.ok(rivals.some(([x, y]) => x > a || (x === a && y >= b)), h.selector);
  }
});

// ---- Farben: oklch nach sRGB und WCAG-Helligkeit umgerechnet, damit sich Kontraste ohne Browser prüfen lassen ----
function linear([l, c, h]) {
  const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180);
  const [x, y, z] = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map(v => v ** 3);
  return [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z].map(v => Math.min(1, Math.max(0, v)));
}
const luminance = color => { const [r, g, b] = linear(color); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const hex = color => `#${linear(color).map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('')}`;
const DARK = '(prefers-color-scheme: dark)', MORE = '(prefers-contrast: more)';
// Die Variablen, wie sie bei diesen Geräteeinstellungen gelten: spätere Regeln überschreiben frühere
function colors(...on) {
  const map = {};
  for (const r of all.filter(r => r.selector === ':root' && (!r.media || r.media.split(' and ').every(m => on.includes(m))))) for (const [, name, value] of r.body.matchAll(/--([\w-]+):\s*([^;]+)/g)) map[name] = value.trim();
  const color = name => {
    const value = map[name], link = value?.match(/^var\(--([\w-]+)\)$/), m = value?.match(/^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/);
    if (link) return color(link[1]);
    assert.ok(m, `--${name}: ${value}`);
    return [m[1] / 100, Number(m[2]), Number(m[3])];
  };
  return color;
}
function tokens(...on) {
  const color = colors(...on);
  return (a, b) => { const [x, y] = [luminance(color(a)), luminance(color(b))]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
}
const MODES = { hell: [], dunkel: [DARK], 'hell mit mehr Kontrast': [MORE], 'dunkel mit mehr Kontrast': [DARK, MORE] };
const TEXT = [
  ['ink', 'desk'], ['ink', 'paper'], ['ink', 'cotton'], ['ink', 'mark'], ['ink-2', 'desk'], ['ink-2', 'paper'], ['ink-2', 'cotton'], ['ink-2', 'mark'], ['print', 'paper'], ['print', 'cotton'],
  ['muted', 'desk'], ['muted', 'paper'], ['muted', 'cotton'], ['cotton', 'accent-2'], ['call-type', 'call'], ['call-type', 'call-lit'], ['board-type', 'cap'], ['ink', 'badge'],
  ['board-type', 'board'], ['board-type', 'key'], ['board-type', 'key-lit'], ['board-muted', 'board'], ['accent', 'key'],
].map(pair => pair.map(n => `color-${n}`)).concat([['lcd-type', 'lcd'], ['lcd-dim', 'lcd'], ['lcd-dim', 'lcd-2'], ['lcd-now', 'lcd'], ['lcd-now', 'lcd-2']]);
// Was kein Text ist, aber zum Bedienen gesehen werden muss
const SHAPE = [['color-accent-2', 'color-mark'], ['color-accent-2', 'color-desk'], ['color-focus', 'color-desk'], ['color-focus', 'color-paper'], ['color-accent', 'color-board'], ['color-muted', 'color-desk'], ['lcd-line', 'lcd']];

for (const [name, on] of Object.entries(MODES)) {
  const least = on.includes(MORE) ? 7 : 4.5;
  test(`Text ist ${name} gut lesbar, mindestens ${least} zu 1`, () => {
    const k = tokens(...on);
    assert.deepEqual(TEXT.map(([a, b]) => [`${a} auf ${b}`, k(a, b)]).filter(([, v]) => v < least).map(([n, v]) => `${n}: ${v.toFixed(2)}`), []);
  });
  test(`Striche, Rahmen und Markierungen sind ${name} erkennbar, mindestens 3 zu 1`, () => {
    const k = tokens(...on);
    assert.deepEqual(SHAPE.map(([a, b]) => [`${a} auf ${b}`, k(a, b)]).filter(([, v]) => v < 3).map(([n, v]) => `${n}: ${v.toFixed(2)}`), []);
  });
}

test('die dunkle Ansicht folgt dem Gerät und ist wirklich dunkel', () => {
  const k = tokens(DARK);
  assert.ok(all.some(r => r.selector === ':root' && r.media === DARK && /color-scheme:\s*dark/.test(r.body)), 'Bildlaufleisten und Felder folgen mit');
  assert.ok(k('color-desk', 'lcd') < 1.3, 'der Grund ist fast so dunkel wie der Kamerabildschirm');
  assert.ok(k('color-board', 'color-desk') > 1.15 && k('color-paper', 'color-desk') > 1.15, 'Kamera und Zettel heben sich ab');
});

test('im Dunkeln liegt der Ladehinweis nicht auf dem hellen Schein hinter dem Modell', () => {
  assert.ok(all.some(r => r.selector === '.wait' && r.media === DARK && /background:\s*var\(--color-desk\)/.test(r.body)));
});

test('Farben stehen nur in den Variablen, sonst blieben sie im Dunkeln hell', () => {
  const loose = all.filter(r => r.selector !== ':root').flatMap(r => (r.body.match(/oklch\((?!var\()[^)]*\)|#[0-9a-f]{3,8}\b|\b(?:white|black)\b(?!-)|rgba?\([^)]*\)/gi) ?? []).map(c => `${r.selector}: ${c}`));
  assert.deepEqual(loose, []);
});

test('die Leiste des Browsers bekommt die Farbe der Seite, hell und dunkel', async () => {
  for (const page of ['index', 'kamera']) {
    const html = await readFile(new URL(`../src/${page}.html`, import.meta.url), 'utf8');
    for (const [mode, on] of [['light', []], ['dark', [DARK]]]) assert.ok(html.includes(`<meta name="theme-color" media="(prefers-color-scheme: ${mode})" content="${hex(colors(...on)('color-desk'))}">`), `${page}, ${mode}`);
  }
});

test('mit dem Finger ist alles hoch genug zum Treffen, auf jedem Gerät', () => {
  const touch = all.filter(r => r.media === '(pointer: coarse)'), high = s => Math.max(0, ...touch.filter(r => r.selector === s).flatMap(r => [...r.body.matchAll(/(?:^|[\s;])(?:min-)?height:\s*(\d+)px/g)].map(m => Number(m[1]))));
  for (const s of ['.row', '.choice button', '.mode button', '.quiet', '.play', '.lcd-foot button', '.note button']) assert.ok(high(s) >= 44, `${s}: ${high(s)}`);
  assert.ok(high('.lcd-pages button') >= 28, 'Seitenstriche');
  assert.ok(touch.some(r => r.selector === '.source a' && /padding-block/.test(r.body)), 'Link zum Handbuch');
});

test('eine Menüzeile ist so hoch wie ihr Inhalt, große Schrift läuft nicht in die nächste', () => {
  const list = all.filter(r => r.selector === '.rows').map(r => r.body).join(';'), item = all.filter(r => r.selector === '.rows li').map(r => r.body).join(';');
  assert.doesNotMatch(list, /grid-auto-rows/, 'feste Rasterzeilen wachsen nicht, wenn der Platz fehlt');
  assert.match(item, /flex:\s*none/);
  assert.match(item, /min-height:\s*calc\(100% \/ 7\)/);
});

test('der Hinweis auf die Schrägstrich-Taste steht nur da, wo es eine Tastatur gibt', () => {
  assert.ok(all.some(r => r.media === '(pointer: coarse)' && r.selector === '.find-key' && /display:\s*none/.test(r.body)));
});
