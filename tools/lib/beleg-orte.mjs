import { PLACES } from '../../src/map/data.js';

export const klein = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Quellen aus dem Ortsregister, ergänzt um ausdrücklich genannte Spielorte im Ortsfeld des Archivs. */
export function quellenAmOrt(ort, orte, quellen) {
  const suche = klein(ort);
  const passt = (name) => klein(name).includes(suche);
  const ids = new Set(Object.keys(orte).filter(passt).flatMap((o) => orte[o]));
  // Das Register führt z. B. Bad Godesberg nur unter Bonn. Hauptort und Ortsteil
  // dürfen auf dieselbe Quelle zeigen, der umgekehrte Schluss gilt nicht.
  // Zusätze wie „(Hessen)“ sind nur beim vollständigen Namen Teil der Suche.
  const ortPasst = (name) => klein(name) === suche || passt(name.split(' (')[0]);
  const namen = new Set();
  for (const [wiki, anzeige] of PLACES) {
    if (ortPasst(wiki) || ortPasst(anzeige)) namen.add(wiki);
  }
  if (!namen.size) return ids;
  for (const [id, quelle] of Object.entries(quellen)) {
    const feld = quelle[7];
    if (!feld) continue;
    // „Binz (Prora)“ auf YouTube, „Binz - Prora“ im Wiki. Nur ganze Ortsnamen
    // ergänzen, keine Länder, Kennzeichen oder beiläufig im Titel erwähnten Orte.
    const name = feld.replace(/ \(([^()]+)\)$/, ' - $1');
    const teil = name.split(' - ')[1];
    if (namen.has(feld) || namen.has(name) || namen.has(teil)) ids.add(id);
  }
  return ids;
}
