// Verknüpft die Bedienelemente mit dem Menü: Werksbelegung und Sprungziele
export function target(index, id) {
  const entry = index.list.find(e => e.node.id === id);
  if (!entry) throw new Error(`Menüpunkt fehlt: ${id}`);
  return entry;
}

const shown = node => [node.def].flat().map(i => node.options[i].de).join(', ');

// Werksbelegung als [{ when, value, id }]. Gilt für Foto und Movie dasselbe, steht es nur einmal da.
export function factory(index, key) {
  const rows = (key.set ?? []).map(([when, id]) => ({ when, id, value: shown(target(index, id).node) }));
  const [photo, movie] = ['Foto', 'Movie'].map(when => rows.find(r => r.when === when));
  if (photo && photo.value === movie?.value) return rows.filter(r => r !== movie).map(r => (r === photo ? { ...r, when: 'Foto und Movie' } : r));
  return rows;
}

// Sprung von außen: index.html#kennung wird zum Weg im Menü, im eingestellten Modus, sofern es den Punkt dort gibt.
// Vor der Kennung können der Modus und die Registerkarte stehen: #movie/kennung, #movie/af/kennung
export function linked(index, hash, mode) {
  let parts;
  try { parts = decodeURIComponent(hash.slice(1)).split('/'); } catch { return null; }
  const id = parts.pop(), found = index.list.filter(e => e.node.id === id);
  const paths = (found.find(e => parts.includes(e.trail[0].id)) ?? found[0])?.paths;
  return paths ? paths[['photo', 'movie'].find(m => parts.includes(m)) ?? mode] ?? Object.values(paths).find(Boolean) : null;
}

// Adresse zu einem Weg, Umkehrung von linked für eine frisch geladene Seite. Sie nennt nur, was sonst nicht klar wäre.
export function address(index, { mode, tab, sub, option, ...rest }) {
  const same = p => p && p.mode === mode && p.tab === tab && p.page === rest.page && p.row === rest.row && p.sub.join() === sub.join();
  const { node, trail } = index.list.find(e => same(e.paths[mode]));
  return [`#${node.id}`, `#${mode}/${node.id}`, `#${mode}/${trail[0].id}/${node.id}`].find(hash => same(linked(index, hash, 'photo')));
}
