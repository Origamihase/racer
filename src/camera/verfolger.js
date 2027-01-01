// Verfolgerdrohne während der Fahrt. Der normale Spurwechsel gibt die Blickrichtung vor.
// Die Drohne steigt über hohe Aufbauten, ohne zum Ausweichen noch einmal herumzuschwenken.
import { curveAt } from '../curve.js';
import { clamp, easeInOut, ohneWurf } from '../util.js';

const frei = (d, breite) => easeInOut(clamp(1 - d / breite, 0, 1));
const hinderer = new Map();
let hub = 0;

export function resetVerfolger() {
  hub = 0;
  hinderer.clear();
}

/**
 * Erst nach dem Nachführen, damit die geglättete Flugbahn beim Einscheren nicht durch die Plane läuft.
 * Die Stellung der Modelle zählt (auch die Verschwenkung an der Baustelle), nicht die Nummer der Spur.
 * Ein paar Meter vor dem Dach beginnt der Aufstieg. Seitlich gehört eine freie Nachbarspur nicht dazu.
 */
export function hebeBlick(dt, frisch, auge, heck, wagen, nah, format) {
  let ziel = 0;
  // Auch eine Ecke der Nahfläche darf das Fahrerhaus nicht schneiden. setFov lässt höchstens
  // 78° zu. Die Drohne rollt nicht, daher zählt für den Abstand nach unten nur die halbe Höhe,
  // seitlich auch die halbe Breite. Der Radius deckt den Schwenk beim Spurwechsel mit ab.
  const halb = nah * Math.tan(39 * Math.PI / 180);
  const unten = Math.hypot(nah, halb);
  const radius = Math.hypot(unten, halb * format);
  const weg = auge.z - heck.z;
  const berg = curveAt(-auge.z).y;
  hinderer.clear();
  for (const c of wagen) {
    const g = c.v.group;
    if (!g.visible || g.position.z < 0 || g.position.z > auge.z + c.len / 2 + 5) continue;
    const k = g.scale.x;
    const sin = Math.sin(g.rotation.y);
    const cos = Math.cos(g.rotation.y);
    const breit = (Math.abs(cos) * c.w + Math.abs(sin) * c.len) * k / 2;
    const vorn = g.position.z - (Math.abs(cos) * c.len + Math.abs(sin) * c.w) * k / 2;
    const dach = g.position.y + c.v.height * k + berg;
    const x = g.position.x;
    const quer = Math.abs(x - auge.x) - breit;
    const lift = frei(quer - radius, Math.max(0.7, 2 - radius)) * frei(vorn - auge.z - radius, 3.5);
    ziel = Math.max(ziel, lift * (dach + unten + 0.02 - auge.y));

    // Reicht die Höhe für den Blick aufs Heck? Bei sehr kleinen Lücken müsste die Kamera
    // senkrecht nach unten sehen. Nur den Verfolger im Sichtkegel dann als Ganzes ausblenden,
    // statt mit der Nahgrenze durch Fahrerhaus, Spiegel und Straßenrand zu schneiden.
    if (weg <= 0 || vorn < 0) continue;
    const f = clamp((vorn - heck.z) / weg, 0, 1);
    const seite = Math.abs(x - (heck.x + f * (auge.x - heck.x))) - breit - (1 - f) * 1.05;
    const hoehe = heck.y + f * (auge.y - heck.y);
    const deckung = frei(Math.min(quer, seite) - 0.12, 0.9) * frei(hoehe - dach - 0.12, 0.55) * frei(vorn - auge.z, 1.2);
    if (deckung > 0) hinderer.set(g, deckung);
  }
  hub = frisch ? ziel : Math.max(ziel, hub - dt * 1.7);
  auge.y += hub;
  return hub;
}

// Materialien und Planen teilen sich mehrere Wagen. Nur für den Hauptdurchgang eine eigene,
// durchscheinende Fassung verwenden. Farben und Leuchten können sich in jedem Bild ändern.
const kopien = new WeakMap();
const zurueck = new Map();

function getoent(mat, g, deckung) {
  let varianten = kopien.get(g);
  if (!varianten) kopien.set(g, varianten = new WeakMap());
  let m = varianten.get(mat);
  if (!m) {
    m = ohneWurf(() => mat.clone());
    m.onBeforeCompile = mat.onBeforeCompile;
    m.customProgramCacheKey = mat.customProgramCacheKey;
    varianten.set(mat, m);
  }
  m.color.copy(mat.color);
  if (mat.emissive) {
    m.emissive.copy(mat.emissive);
    m.emissiveIntensity = mat.emissiveIntensity;
  }
  m.transparent = true;
  m.opacity = (1 - deckung) * mat.opacity;
  m.depthWrite = false;
  return m;
}

export function vorVerfolgerbild() {
  for (const [g, deckung] of hinderer) {
    g.traverseVisible((o) => {
      if (!o.isMesh) return;
      zurueck.set(o, o.material);
      o.material = Array.isArray(o.material)
        ? o.material.map((m) => getoent(m, g, deckung))
        : getoent(o.material, g, deckung);
    });
  }
}

export function nachVerfolgerbild() {
  for (const [o, material] of zurueck) o.material = material;
  zurueck.clear();
}
