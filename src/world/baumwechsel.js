// Prüfschalter des Baum-Prototyps (Stylized 3D, Ausbaustufe B4, Gate 1; ?debug: __MA.baeume): tauscht in allen Netzen
// der Bäume und Büsche (scenery.js, xxl/forest.js) die Geometrie gegen die neue aus kit/baeume.js. Material, Textur und
// Zeichenaufrufe bleiben dieselben. Aus: alles wie gebaut, Bild und Zahlen wie ohne den Schalter. Gebaut wird erst beim
// ersten Einschalten, das Laden des Spiels bleibt, wie es war. Fällt mit dem Ausroll-PR der neuen Bäume (Entscheidung E3).
import { neuePflanze } from './kit/baeume.js';
import { windGeo } from './wind.js';
import { ohneWurf } from '../util.js';

const NETZE = new Map(); // Netz → { art, alt (Geometrie wie gebaut) }
let neu = false;
let gebaut = null;

function bau() {
  if (gebaut) return gebaut;
  gebaut = ohneWurf(() => {
    const out = {};
    for (const art of ['decid', 'conifer', 'bush']) out[art] = windGeo(neuePflanze(art));
    return out;
  });
  return gebaut;
}

function setze(mesh, info) {
  mesh.geometry = neu ? bau()[info.art] : info.alt;
}

/** Ein Netz mit Instanzen einer Pflanze ('decid', 'conifer', 'bush') anmelden; es folgt dem Schalter von nun an. */
export function baumNetz(mesh, art) {
  if (!['decid', 'conifer', 'bush'].includes(art)) return mesh;
  const info = { art, alt: mesh.geometry };
  NETZE.set(mesh, info);
  if (mesh.addEventListener) mesh.addEventListener('dispose', () => NETZE.delete(mesh));
  if (neu) setze(mesh, info);
  return mesh;
}

/** Schalter: true zeichnet die neuen Bäume, false die gebauten. */
export function setBaeume(an) {
  if (neu === !!an) return;
  neu = !!an;
  for (const [mesh, info] of NETZE) setze(mesh, info);
}
export const baeumeNeu = () => neu;
