// Suche über alle Menüpunkte und Optionen: beide Sprachen, Schlagwörter, Tippfehler.
import { plain } from './symbols.mjs';

const STOP = new Set('wie was wo ist sind ich man mir mein meine den dem der die das des ein eine einen einer im in am an auf zu zum zur von mit fur bei beim als und oder kann stelle stellen finde the a to of how do i where is my'.split(' '));
// Was man mit einer Einstellung tut („zebra einschalten“), sagt nichts darüber, wo sie liegt
const VERBS = new Set('andern andere andert einstellen einstelle einstellung einstellungen setzen festlegen wahlen auswahlen wechseln umstellen verstellen aktivieren aktiviere deaktivieren deaktiviere einschalten ausschalten anschalten abschalten schalten anmachen ausmachen ausblenden einblenden einschranken menu menupunkt'.split(' '));
// Symbole, nach denen man auch als Wort sucht
const SPOKEN = { CP: 'cp', craw: 'craw', raw: 'raw' };

export function normalize(text) {
  return text.replace(/\{([^}]*)\}/g, (_, name) => ` ${SPOKEN[name] ?? ''} `).toLowerCase()
    .replace(/ß/g, 'ss').replace(/ä|ae/g, 'a').replace(/ö|oe/g, 'o').replace(/ü|ue/g, 'u')
    .normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const FIELD = { title: 10, tags: 7.5, option: 6, trail: 3, desc: 2 };

// Wörter eines Felds; mehrteilige Bezeichnungen zusätzlich zusammengeschrieben („fokusbracketing“)
function phrases(texts) {
  const list = [...new Set(texts.filter(Boolean).map(normalize).filter(Boolean))];
  const words = new Set(list.flatMap(p => [...p.split(' '), ...(p.includes(' ') && p.length < 40 ? [p.replaceAll(' ', '')] : [])]));
  return { list, words: [...words] };
}

export function buildIndex(tabs, menu) {
  const entries = new Map();
  for (const mode of ['photo', 'movie']) menu[mode].forEach((pages, tab) => pages.forEach((page, p) => page.items.forEach((item, row) => {
    (function add(node, sub, parents) {
      const key = `${tab}/${node.id}`;
      const path = { mode, tab, page: p, row, sub };
      if (entries.has(key)) entries.get(key).paths[mode] = path;
      else {
        const trail = [tabs[tab], ...parents];
        entries.set(key, {
          node, trail, paths: { [mode]: path }, parents: parents.map(n => `${tab}/${n.id}`), order: entries.size,
          title: phrases([node.de, node.en]), tags: phrases(node.tags ?? []), desc: phrases([node.desc]),
          trailWords: phrases(trail.flatMap(n => [n.de, n.en])),
          options: (node.options ?? []).map(o => phrases([o.de, o.en])),
        });
      }
      (node.children ?? []).forEach(c => add(c, [...sub, c.id], [...parents, node]));
    })(item, [], []);
  })));
  const list = [...entries.values()];
  // Hier darf ein Bedienverb mitzählen: in Namen und Schlagwörtern, bei Optionen nur, wenn der volle Name dasteht.
  // „ISO einstellen“ ist auch eine Tastenfunktion, gesucht ist damit aber die Einstellung selbst.
  const named = { part: list.flatMap(e => [...e.title.list, ...e.tags.list]), whole: new Set(list.flatMap(e => e.options.flatMap(o => o.list)).filter(p => p.split(' ').length > 2)) };
  const vocabulary = new Set(list.flatMap(e => [e.title, e.tags, e.desc, e.trailWords, ...e.options].flatMap(f => f.words)));
  return { list, vocabulary: [...vocabulary], entries, named };
}

// Wege zu einem Punkt je Modus: { photo?: Path, movie?: Path }
export const placesOf = (index, tab, id) => index.entries.get(`${tab}/${id}`).paths;

// Name und Ort eines Treffers: { name: 'Augenerkennung', where: 'Autofokus, Seite 2' }. Steht option dabei, ist der Wert gemeint.
export function caption({ node, trail, path, option }, lang) {
  const where = [`${plain(trail[0][lang])}, Seite ${path.page + 1}`, ...[...trail.slice(1), ...(option === undefined ? [] : [node])].map(n => plain(n[lang]))];
  return { name: (option === undefined ? node : node.options[option])[lang], where: where.join(' › ') };
}

// Editierabstände zwischen dem Suchwort und jedem Anfang des Worts; zwei vertauschte Nachbarn zählen als ein Fehler.
// Der letzte Wert gilt für das ganze Wort. Leer, wenn alle über max liegen.
function distances(token, word, max) {
  let before, row = Array.from({ length: word.length + 1 }, (_, j) => j);
  for (let i = 1; i <= token.length; i++) {
    const next = [i];
    let low = i;
    for (let j = 1; j <= word.length; j++) {
      let cost = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (token[i - 1] === word[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && token[i - 1] === word[j - 2] && token[i - 2] === word[j - 1]) cost = Math.min(cost, before[j - 2] + 1);
      next.push(cost); low = Math.min(low, cost);
    }
    if (low > max) return [];
    before = row; row = next;
  }
  return row;
}

function likeness(token, word) {
  if (word === token) return 1;
  if (word.startsWith(token)) return 0.8 + 0.15 * (token.length / word.length);
  if (token.length >= 3 && word.includes(token)) return 0.6;
  const max = token.length >= 8 ? 2 : token.length >= 5 ? 1 : 0;
  const d = max && token[0] === word[0] ? Math.min(...distances(token, word, max)) : Infinity;
  return d <= max ? 0.45 - 0.1 * (d - 1) : 0;
}

// Ein Suchwort und die Wörter des Menüs, die dazu passen
function lookUp(token, vocabulary) {
  const scores = new Map(vocabulary.map(w => [w, likeness(token, w)]).filter(([, s]) => s > 0));
  const top = Math.max(0, ...scores.values());
  // Kurze Tippfehler passen zu vielem. Verziehen werden sie nur gegen ganze Wörter und nur, wenn kein Wort so beginnt, bei drei Buchstaben: keines sie enthält.
  if ((token.length === 4 && top <= 0.6) || (token.length === 3 && !top)) for (const w of vocabulary) {
    if (!scores.has(w) && w[0] === token[0] && w.length > 2 && Math.abs(w.length - token.length) <= 1 && distances(token, w, 1).at(-1) <= 1) scores.set(w, 0.45);
  }
  // known: Das Wort kommt so vor. Ähnlich klingende Wörter sind dann nicht gemeint.
  // Vier Buchstaben mitten in einem Wort sind oft Zufall („leel“ in „variableelectronic“) und zählen dafür nicht.
  return Object.assign(scores, { known: top > (token.length === 4 ? 0.6 : 0.5), top, length: token.length });
}

// „tiererkennung“ steht nirgends, „tiere“ und „motiverkennung“ schon: zwei bekannte Teile.
// Mit dem vorderen muss ein Wort beginnen, der hintere muss eines beginnen oder beenden.
function takeApart(token, vocabulary) {
  let winner = null;
  for (let i = 4; i <= token.length - 4; i++) {
    const head = lookUp(token.slice(0, i), vocabulary), end = token.slice(i);
    if (head.top <= 0.6) break; // beginnt kein Wort so, dann auch keines mit noch mehr Buchstaben
    if (!vocabulary.some(w => w.startsWith(end) || w.endsWith(end))) continue;
    const tail = lookUp(end, vocabulary);
    if (!winner || head.top + tail.top > winner[0].top + winner[1].top) winner = [head, tail];
  }
  // Ähnlich klingende Wörter bleiben hier weg, sonst träfe „nachtmodus“ auch jedes „nicht“.
  for (const part of winner ?? []) for (const [w, s] of part) if (s <= 0.5) part.delete(w);
  return winner;
}

const best = (field, scores) => field.words.reduce((top, w) => Math.max(top, scores.get(w) ?? 0), 0);

function phraseBonus(field, query) {
  let bonus = 0;
  for (const p of field.list) {
    if (p === query) return 12;
    if (p.startsWith(query)) bonus = Math.max(bonus, 5);
    else if (` ${p}`.includes(` ${query}`)) bonus = Math.max(bonus, 3);
  }
  return bonus;
}

function rate(entry, tokens, queries, strict) {
  // Ohne Option und mit jeder Option einzeln bewerten; bei Gleichstand gewinnt der Punkt selbst.
  let winner = null;
  for (let o = -1; o < entry.options.length; o++) {
    let sum = 0, found = 0, usesOption = false, guessed = false, named = true;
    for (const scores of tokens) {
      const parts = [FIELD.title * best(entry.title, scores), FIELD.tags * best(entry.tags, scores), FIELD.trail * best(entry.trailWords, scores), FIELD.desc * best(entry.desc, scores)];
      const own = Math.max(...parts), option = o < 0 ? 0 : FIELD.option * best(entry.options[o], scores);
      if (option > own) usesOption = true;
      if (Math.max(own, option) > 0) found++;
      sum += Math.max(own, option);
      const likest = Math.max(best(entry.title, scores), best(entry.tags, scores), o < 0 ? 0 : best(entry.options[o], scores));
      if (!likest) named = false;
      else if (likest < 0.5 && !scores.known) guessed = true;
    }
    if (o >= 0 && !usesOption) continue;
    if (strict ? found < tokens.length : found === 0) continue;
    let score = (sum / tokens.length) * (found / tokens.length);
    const bonus = field => Math.max(...queries.map(q => phraseBonus(field, q)));
    score += o < 0 ? Math.max(bonus(entry.title), 0.8 * bonus(entry.tags)) : 0.5 * bonus(entry.options[o]);
    const typo = named && guessed;
    // Besteht der ganze Name aus dem falsch geschriebenen Wort, ist er eher gemeint als ein Name, in dem es nur vorkommt.
    if (typo && o < 0 && tokens.length === 1 && entry.title.list.some(p => tokens[0].get(p) && Math.abs(p.length - tokens[0].length) <= 2)) score += 2;
    if (!winner || score > winner.score + 0.01) winner = { score, option: o < 0 ? undefined : o, typo };
  }
  return winner;
}

const twin = h => [...h.trail, h.node].map(n => n.de).join('/');

export function search(index, text, { mode = 'photo', limit = 30 } = {}) {
  const all = normalize(text).split(' ').filter(Boolean);
  if (!all.length) return [];
  // Füllwörter nur in ganzen Sätzen überlesen, sonst ginge „IS Modus“ verloren.
  const kept = all.length > 2 ? all.filter(w => !STOP.has(w)) : all;
  // Bedienverben zählen nur, wenn sie wirklich so im Menü stehen („Movie-Rot.info ändern“).
  const topic = kept.filter(w => !VERBS.has(w)), phrase = kept.join(' ');
  const words = topic.length && topic.length < kept.length && !index.named.whole.has(phrase) && !index.named.part.some(n => ` ${n} `.includes(` ${phrase} `)) ? topic : kept.length ? kept : all;
  // Ein Wort, das nirgends vorkommt, sagt nichts darüber, welcher Punkt gemeint ist, und zählt nicht mit.
  const known = words.map(word => {
    const scores = lookUp(word, index.vocabulary);
    return { word, parts: scores.size ? [scores] : takeApart(word, index.vocabulary) ?? [] };
  }).filter(w => w.parts.length);
  if (!known.length) return [];
  const tokens = known.flatMap(w => w.parts);
  const queries = [all, words, known.map(w => w.word)].map(list => list.join(' '));
  const run = strict => {
    const rated = new Map();
    index.list.forEach(entry => { const r = rate(entry, tokens, queries, strict); if (r) rated.set(`${entry.paths.photo?.tab ?? entry.paths.movie.tab}/${entry.node.id}`, { entry, ...r }); });
    return rated;
  };
  // Erst Punkte, zu denen alle Wörter passen. Bleibt davon keiner übrig, genügt ein Teil der Wörter.
  const exact = shown(run(true), tokens, mode);
  return (exact.length || tokens.length === 1 ? exact : shown(run(false), tokens, mode)).slice(0, limit).map(({ order, ...hit }) => hit);
}

// Bewertete Punkte als sortierte Trefferliste, ohne Doppeltes und ohne alles unter der Anzeigeschwelle
function shown(rated, tokens, mode) {
  const hits = [...rated.values()].map(({ entry, score, option, typo }) => {
    // Heißt schon der übergeordnete Punkt so, steht er vor seinen Unterpunkten.
    const above = entry.parents.map(k => rated.get(k)).filter(p => p && tokens.every(t => best(p.entry.title, t) === 1));
    // Unterpunkte stehen hinter Hauptpunkten. Bei Tippfehlern sind alle Werte klein, ein fester Abzug ließe dort nichts übrig.
    if (entry.parents.length) score -= typo ? 0.2 * score : 3 + entry.parents.length;
    for (const p of above) score = Math.min(score, p.score - 0.1);
    if (!entry.paths[mode]) score -= 1.5;
    const modes = ['photo', 'movie'].filter(m => entry.paths[m]);
    return { path: { ...(entry.paths[mode] ?? entry.paths[modes[0]]), ...(option !== undefined && { option }) }, node: entry.node, ...(option !== undefined && { option }), trail: entry.trail, modes, score, order: entry.order };
  });
  // Gibt es denselben Punkt auch im aktuellen Modus, genügt dieser.
  const here = new Set(hits.filter(h => h.modes.includes(mode)).map(twin));
  // Dieselbe Option bei mehreren Geschwistern (eine Funktion für viele Tasten) steht nur einmal da, beim besten Treffer.
  const seen = new Set();
  const repeated = ({ option, node, trail, path }) => {
    if (option === undefined || trail.length < 2) return false;
    const key = `${path.tab}/${trail.at(-1).id}/${node.options[option].de}`;
    return seen.has(key) || !seen.add(key);
  };
  return hits.filter(h => h.score > 0.5 && (h.modes.includes(mode) || !here.has(twin(h)))).sort((a, b) => b.score - a.score || a.order - b.order)
    .filter(h => !repeated(h));
}
