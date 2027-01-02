// Wo das Bild beim Fahren beginnt (die nahe Ebene der Hauptkamera). Je weiter vorn, desto gröber trennt die Grafikkarte
// die Tiefe in der Ferne: Auf der Adreno flackerten bei 0,5 m noch Häuser in Bühl, Langen und Dießen, bei 1 m keins mehr.
// Ein fester Meter schneidet aber ab, was dicht neben dem Wagen ist, am linken Bildrand entsteht ein Loch: an der
// Mittelleitplanke in 332 von 333 Bildern, 5 cm neben einem Lkw in 35 von 38. Auf einem 32:9-Bildschirm war dort schon
// ein halber Meter zu viel (#680, 02.01.2027). Darum richtet sich der Beginn nach dem freien Platz.
import { Vector3 } from 'three';
import { curveAt } from '../curve.js';
import { clamp } from '../util.js';

/**
 * frei: wenn nichts in der Nähe ist (m), nass: höchstens so viel bei Regen und Schnee, sonst fehlen die nächsten Tropfen
 * und Flocken, drohne: nie näher als hier (ihren Abstand zu den Dächern hält camera/verfolger.js), eng: nie näher, auch
 * nicht bei einer Berührung, reserve: So viel mehr Platz muss zur Seite sein, als die Rechnung verlangt, hoch: So schnell
 * geht es wieder hinauf (m je Sekunde). Hinunter geht es sofort: Ein Loch am Rand ist schlimmer als ein Flimmern weit weg.
 * spiegel: So weit stehen die Außenspiegel höchstens über die Breite des Wagens hinaus (der Transporter, auf Augenhöhe).
 */
export const BEGINN = { frei: 1, nass: 0.5, drohne: 0.5, eng: 0.15, reserve: 1.2, hoch: 0.5, spiegel: 0.13 };

// die vier Ecken des Bilds: Richtung vom Auge, je Meter Tiefe
const ecken = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];

/** So weit vorn darf das Bild beginnen, wenn in Richtung (x, y, z) nach luft Metern eine Wand steht. */
function bisWand(luft, x, y, z) {
  if (luft <= 0) return 0;
  let weit = 0;
  for (const e of ecken) weit = Math.max(weit, e.x * x + e.y * y + e.z * z);
  return weit > 0 ? luft / weit : Infinity;
}

/**
 * Dasselbe für einen Wagen: Liegt das Bild ganz auf der anderen Seite einer seiner sechs Flächen, schneidet es ihn nicht.
 * Die Fläche mit dem meisten Platz zählt. quer: um so viel (m) kann ihn die Kurve am Auge zur Seite schieben.
 */
function bisWagen(auge, c, berg, quer) {
  const g = c.v.group;
  if (!g.visible) return Infinity;
  const k = g.scale.x;
  const x = auge.x - g.position.x;
  const z = auge.z - g.position.z;
  if (Math.abs(z) > (c.len * k) / 2 + 4 || Math.abs(x) > c.len * k + 6) return Infinity;
  const cos = Math.cos(g.rotation.y);
  const sin = Math.sin(g.rotation.y);
  const { reserve, spiegel } = BEGINN;
  const seite = Math.abs(cos * x - sin * z) - (c.w * k) / 2 - quer;
  const laengs = Math.abs(sin * x + cos * z) - (c.len * k) / 2;
  const a = cos * x - sin * z < 0 ? 1 : -1;
  const b = sin * x + cos * z < 0 ? 1 : -1;
  return Math.max(
    bisWand(Math.min(seite / reserve, seite - spiegel), a * cos, 0, -a * sin),
    bisWand(laengs / reserve, b * sin, 0, b * cos),
    bisWand((auge.y - g.position.y - berg - c.v.height * k) / reserve, 0, -1, 0),
  );
}

/**
 * So weit vorn darf das Bild dieser Kamera beginnen. platz: { links, rechts } Querlage, an der neben dem Wagen etwas
 * stehen kann (Leitplanke, Betonwand, Baken, Tunnel), wagen: Listen von Fahrzeugen, drohne: Die Kamera fliegt hinter dem
 * Wagen, dort hat die Kurve die Welt schon ein Stück zur Seite geschoben.
 */
export function freierBeginn(camera, platz, wagen, drohne = false) {
  const hoch = Math.tan((camera.fov * Math.PI) / 360);
  const breit = hoch * camera.aspect;
  ecken.forEach((e, i) => e.set(i & 1 ? breit : -breit, i & 2 ? hoch : -hoch, -1).applyQuaternion(camera.quaternion));
  const auge = camera.position;
  let quer = 0;
  let berg = 0;
  if (drohne) {
    const c = curveAt(-auge.z);
    quer = Math.abs(c.x);
    berg = c.y;
  }
  let n = Math.min(
    BEGINN.frei,
    bisWand((auge.x - platz.links - quer) / BEGINN.reserve, -1, 0, 0),
    bisWand((platz.rechts - auge.x - quer) / BEGINN.reserve, 1, 0, 0),
  );
  for (const liste of wagen) for (const c of liste) n = Math.min(n, bisWagen(auge, c, berg, quer));
  return n;
}

/** Der Beginn dieses Bilds: jetzt der des letzten, soll: freierBeginn, regen: Es fallen Tropfen oder Flocken. */
export function gleite(jetzt, soll, dt, { regen = false, drohne = false } = {}) {
  const grenze = drohne ? BEGINN.drohne : BEGINN.eng;
  const ziel = clamp(soll, grenze, regen ? BEGINN.nass : BEGINN.frei);
  // Beim Wechsel aus dem engen Cockpit oder aus einer Szene springt die Drohne gleich auf ihre Grenze und gleitet erst von dort
  return Math.min(ziel, Math.max(grenze, jetzt + BEGINN.hoch * dt));
}
