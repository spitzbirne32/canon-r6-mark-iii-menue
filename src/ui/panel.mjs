// Der Zettel neben der Kamera: Name, Weg an der Kamera, Erklärung
import { TABS } from '../data/index.mjs';
import { getValue, isChanged } from '../lib/menu.mjs';
import { formatNumber } from '../lib/values.mjs';
import { named } from '../lib/symbols.mjs';
import { icon, rich, spoken } from './icons.mjs';

const MANUAL = 'https://cam.start.canon/de/C022/manual/html/';
const WHERE = {
  switch: 'oben links', mode: 'oben rechts neben dem Sucher', menu: 'links neben dem Sucher', color: 'links neben der MENU-Taste', main: 'oben rechts, vorn beim Auslöser', dial2: 'oben rechts, hinten am Daumen',
  dial1: 'das Rad rechts neben dem Bildschirm', set: 'in der Mitte von Schnellwahlrad 1', info: 'rechts neben dem Bildschirm', quick: 'rechts neben der INFO-Taste',
};
const GLYPH = { switch: 'still', mode: 'A+', menu: 'MENU', color: 'COLOR', main: 'dial', dial2: 'dial2', dial1: 'sub-dial', set: 'SET', info: 'INFO', quick: 'Q', here: 'monitor' };
const MODE = { photo: 'Foto', movie: 'Movie' };

const glyph = ({ control, at }) => {
  const name = control === 'switch' && at.path.mode === 'movie' ? 'mov' : GLYPH[control];
  return /^[A-Z]+\+?$/.test(name) ? `<span class="cap cap-text">${name}</span>` : `<span class="cap">${icon(name)}</span>`;
};

function stepList(steps, current) {
  const seen = new Set();
  return steps.map((step, i) => {
    const where = !seen.has(step.control) && WHERE[step.control];
    seen.add(step.control);
    const tab = step.control === 'dial2' ? `<span class="tabchip" data-tab="${TABS[step.at.path.tab].id}">${icon(`tab-${TABS[step.at.path.tab].id}`)}</span>` : '';
    return `<li><button type="button" class="step" data-step="${i}" data-for="${step.control}" aria-label="Schritt ${i + 1}: ${spoken(step.text)}${where ? `, ${where}` : ''}" ${i === current ? 'aria-current="step"' : ''}>${glyph(step)}<span class="step-text"><span>${rich(step.text).replace(/(\d\.) (?=Zeile|Registerkarte)/, '$1&nbsp;')}${tab && `&nbsp;${tab}`}</span>${where ? `<small>${where}</small>` : ''}</span></button></li>`;
  }).join('');
}

function values(s, node, lang, marked) {
  if (node.type === 'range') return `<p>Bereich ${formatNumber(node, node.min)} bis ${formatNumber(node, node.max)}${node.unit ? ` ${node.unit.replace('± ', '')}` : ''}.</p>`;
  const all = node.options.map((o, i) => [o, i]);
  const now = [getValue(s, node)].flat();
  // Lange Listen gekürzt: was erklärt, eingestellt oder gerade markiert ist
  const told = all.length > 12 ? all.filter(([o, i]) => o.desc || now.includes(i) || i === marked) : all;
  return `<dl class="values">${told.map(([o, i]) => `<div${i === marked ? ' class="marked"' : ''}><dt>${rich(named(o[lang]))}${now.includes(i) ? '<em>eingestellt</em>' : ''}</dt>${o.desc ? `<dd>${rich(o.desc)}</dd>` : ''}</div>`).join('')}</dl>${told.length < all.length ? `<p class="only">Insgesamt ${all.length} Werte, alle stehen auf dem Kamerabildschirm zur Auswahl.</p>` : ''}`;
}

const defaultText = (node, lang) => (node.type === 'range' ? formatNumber(node, node.def) : [node.def].flat().map(i => rich(named(node.options[i][lang]))).join(', ') || 'nichts ausgewählt');

export function drawPanel(slip, { s, node, path, places, steps, current, playing, lang }) {
  const other = lang === 'de' ? 'en' : 'de', elsewhere = path.mode === 'photo' ? 'movie' : 'photo';
  const there = places[elsewhere];
  const moved = there && ['tab', 'page', 'row'].some(k => there[k] !== path[k]);
  slip.innerHTML = `
    <h2 aria-label="${spoken(node[lang])}">${rich(named(node[lang]))}</h2>
    ${node.de === node.en ? '' : `<p class="aka">${lang === 'de' ? 'Englisch' : 'Deutsch'}: <span lang="${other}">${rich(node[other])}</span></p>`}
    <p class="lead">${rich(node.desc)}</p>
    <div class="way-head"><h3>Weg an der Kamera</h3><button type="button" class="play" data-play aria-pressed="${playing}">${playing ? 'Anhalten' : 'Weg abspielen'}</button></div>
    ${there ? '' : `<p class="only">Gibt es nur im ${MODE[path.mode]}-Modus.</p>`}
    <ol class="way">${stepList(steps, current)}</ol>
    ${moved ? `<p class="else">Im ${MODE[elsewhere]}-Modus liegt der Punkt woanders: ${TABS[there.tab][lang]}, Seite ${there.page + 1}, ${there.row + 1}. Zeile. <button type="button" class="link" data-elsewhere>Dort zeigen</button></p>` : ''}
    ${node.type === 'range' || node.options ? `<h3>Werte</h3>${values(s, node, lang, path.option)}` : ''}
    ${node.partial ? '<p class="only">Das Handbuch nennt nicht alle Werte. An der Kamera kann es weitere geben.</p>' : ''}
    ${node.note ? `<h3>Zu beachten</h3><p>${rich(node.note)}</p>` : ''}
    ${'def' in node && isChanged(s, node) ? `<p class="changed">Hier geändert. Standard ist ${defaultText(node, lang)}. <button type="button" class="link" data-default>Auf Standard</button></p>` : ''}
    <p class="source"><a href="${MANUAL}${node.man.replace('#', '.html#').replace(/^([^#]+?)(?<!\.html)$/, '$1.html')}" target="_blank" rel="noopener noreferrer">Im Canon-Handbuch nachlesen</a></p>`;
}
