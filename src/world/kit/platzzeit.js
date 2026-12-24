// Auf dem Dorfplatz stand der weiß-blaue Maibaum bisher das ganze Jahr, selbst auf Helgoland und im Vatikan.
// Den Ersatz direkt aus dem Steckbrief nehmen. Ein zusätzlicher Wurf würde die übrigen Bäume und Häuser ändern.
const MAI_IM_AUSLAND = new Set(['Großarl', 'Rattenberg', 'Seefeld in Tirol', 'Roßhaupt']);

/** Baum am Platz. Mehrjährige Maibäume stehen im Steckbrief, die übrigen vom 30. April bis 31. Mai. */
export function platzbaum(place, prof, mai, advent) {
  if (prof.maibaum) return 'maypole';
  const ort = place.key ?? place.name;
  if ((place.cc === 'DE' && ort !== 'Helgoland') || MAI_IM_AUSLAND.has(ort)) {
    if (mai) return 'maypole';
    if (advent) return 'xmasTree';
  }
  return prof.trees[0] ?? 'treeKugel';
}
