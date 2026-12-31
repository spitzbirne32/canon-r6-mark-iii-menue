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
