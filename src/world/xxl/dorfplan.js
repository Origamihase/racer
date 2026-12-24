// Der Plan eines Dorfs an Landstraße und Zubringer, einmal gerechnet und dann von allen geteilt, die daran bauen: roadkit.js legt
// Gehweg, Wege und Einfahrten, forest.js stellt Häuser, Zäune und Bäume auf, saum.js lässt dort kein hohes Gras wachsen
// (24.12.2026). Was wo steht, sagen dorf.js und vorgarten.js, wo die Karte Siedlung zeigt, landcover.js. Rein rechnerisch.
import { mulberry32 } from '../../util.js';
import { bandsOf, inBand } from './bandplan.js';
import { bridgesOf, inWater } from './bridgeplan.js';
import { ABSTAND, abstandZu, dorflauf, mass, siedle } from './dorf.js';
import { fieldsOf, inField } from './fieldplan.js';
import { sectionCover } from './landcover.js';
import { WAHRZEICHEN_AB, ueberhang } from './ortsrand.js';
import { VIS } from './querschnitt.js';
import { GEHWEG, STREIFEN, VORN } from './vorgarten.js';

/** Ein Ort in Teilen von etwa so viel Metern: Jedes Haus sieht nur auf seine Nachbarn. */
const TEIL = 110;
/** Zwischen zwei Teilen läuft der Gehweg durch, wenn nicht mehr als so viel fehlt. */
const DURCH = 45;

/** Etwa so weit (d) steht die Kirche von der Straße; ist dort ein Fluss, sucht sie sich im Umkreis von SUCHE Metern einen Platz. */
const KIRCHE_BEI = 28;
const SUCHE = 120;

const plaene = new WeakMap();
/**
 * Plan des Dorfs auf der Seite side des Abschnitts base von r0 bis r1 (Meter ab seinem Anfang), alles in (d, s) ab dort: {
 * bauten: [[Name, Grundriss, Drehung, Farbe]], vorn: [[Name, Grundriss, Farbe, laengs, Drehung]], baeume: [[d, s, Maßstab, Art]],
 * wege: [{ s0, s1, d0, d1, belag }], gehwege: [[s0, s1]], quer: der Gehweg von … bis (d) oder null, streifen: so breit davon das
 * Pflaster an der Bordkante, pflaster }. frei: Stücke [[a, b]], auf denen nichts steht (ein Stummel, der Vorhangwald vor einer
 * Autobahn), burg: so weit ragt links ein Wahrzeichen des Orts davor herein (ortsrand.js).
 */
export function dorfplan(base, side, r0, r1, frei = [], burg = 0) {
  let je = plaene.get(base);
  if (!je) plaene.set(base, (je = new Map()));
  const id = `${side}:${r0}:${r1}:${frei.map(([a, b]) => `${a.toFixed(1)}-${b.toFixed(1)}`)}:${burg}`;
  let plan = je.get(id);
  if (plan) return plan;
  const Q = VIS[base.profile] ?? VIS.land;
  const [wasser, ufer, felder] = [bridgesOf(base), bandsOf(base), fieldsOf(base)];
  // (dieselben Abstände, die alles andere neben der Straße hält: world.js randVon)
  const voll = (sg, d, s, r) => {
    const [x, m] = [sg > 0 ? Q.aR + Q.verge + d : Q.aL - Q.verge - d, base.s0 + s];
    if (sg < 0 && burg && s < burg + r + 2 && d + r > WAHRZEICHEN_AB) return true;
    return inWater(wasser, x, m, r + 3) || inBand(ufer, x, m, r + 2) || inField(felder, sg, d, m, r);
  };
  const besetzt = (d, s, r) => frei.some(([a, b]) => s > a - r && s < b + r) || voll(side, d, s, r);
  /** Der Platz für eine Kirche, der auf der Seite sg am nächsten bei s liegt (undefined: im Umkreis von SUCHE keiner). */
  const hin = base.de & 1 ? -1 : 1;
  const kirchplatz = (sg, s) => {
    for (let i = 0; i <= SUCHE / 12; i++) for (const ds of i ? [i * 12 * hin, -i * 12 * hin] : [0]) if (!voll(sg, KIRCHE_BEI, s + ds, KIRCHE_BEI / 2 + 3)) return s + ds;
    return undefined;
  };
  const { key, keim, form, kirchen } = dorflauf(base, side, r0, r1, (sg, s) => kirchplatz(sg, s) !== undefined);
  // (vor einem Ort ohne eigenen Stadtbaukasten liegt schon ein Gehweg)
  const garten = base.profile !== 'stadt';
  plan = { bauten: [], vorn: [], baeume: [], wege: [], gehwege: [], quer: GEHWEG[form] ?? null, streifen: STREIFEN[form] ?? 0, pflaster: (VORN[key] ?? VORN.mitte).pflaster };
  const n = Math.max(1, Math.round((r1 - r0) / TEIL));
  const stellen = kirchen.map((s) => Math.min(Math.max(kirchplatz(side, s) ?? s, r0 + 18), r1 - 18));
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((j) => r0 + ((r1 - r0) * j) / n);
    siedle(key, mulberry32(keim + i * 7919), a + ABSTAND / 2, b - ABSTAND / 2, {
      wo: 'land', form, side, kirche: stellen.find((s) => s >= a && s < b) ?? null,
      put: (name, o, dreh, farbe) => !besetzt(o.d, o.s, Math.max(...mass(name)) / 2 + 0.5) && plan.bauten.push([name, o, dreh, farbe]) > 0,
      baum: (d, s, k, art) => besetzt(d, s, 2) || plan.baeume.push([d, s, k, art]),
      vorn: garten ? (...stueck) => plan.vorn.push(stueck) : null,
      pfad: (weg) => plan.wege.push(weg),
      gehweg: (s0, s1) => {
        const l = plan.gehwege.at(-1);
        if (l && s0 - l[1] < DURCH && !frei.some(([p, q]) => q > l[1] && p < s0)) l[1] = s1;
        else plan.gehwege.push([s0, s1]);
      },
    });
  }
  je.set(id, plan);
  return plan;
}

const LEER = [];
/**
 * Die Dörfer eines Abschnitts an Landstraße und Zubringer: [{ side, r0, r1, plan }]. st: sein Stummel (roadkit.js stubOf), davor: der
 * Abschnitt vor ihm (ein Ort, dessen Burg über ihn hinausragt). belegt: Stücke [{ s0, s1 }] (Meter der Fahrt), auf denen schon etwas
 * steht: der Vorhangwald vor einer Autobahn und die Vorstadt einer Großstadt (vorstadt.js), ein Dorf beginnt erst hinter ihr.
 */
export function doerferAn(sec, st = null, belegt = LEER, davor = null) {
  if (sec.profile !== 'land') return LEER;
  const base = sec.orig || sec;
  const c = sectionCover(base);
  if (!c) return LEER;
  const out = [];
  const burg = ueberhang(davor);
  for (const [side, laeufe] of [[-1, c.left], [1, c.right]]) {
    for (const [r0, r1, art] of laeufe) {
      if (art !== 'dorf') continue;
      const frei = [...(side < 0 && st ? [[st.a, st.b]] : []), ...belegt.map((w) => [w.s0, w.s1])].map(([a, b]) => [a - base.s0, b - base.s0]).filter(([a, b]) => b > r0 && a < r1);
      out.push({ side, r0, r1, plan: dorfplan(base, side, r0, r1, frei, r0 < burg + 200 ? burg : 0) });
    }
  }
  return out;
}

/** Liegt (d, s) auf einem Gehweg, einem Weg, in einem Vorgarten oder einem Haus der doerfer (doerferAn)? Dort wächst kein hohes Gras. */
export function imDorf(doerfer, side, d, s) {
  for (const { side: sg, r0, r1, plan } of doerfer) {
    if (sg !== side || s < r0 || s > r1) continue;
    const { quer, gehwege, wege, bauten } = plan;
    for (const [a, b] of gehwege) if (s > a - 0.2 && s < b + 0.2 && d > (quer ? quer[0] - 0.2 : 0.2) && d < 14) return true;
    for (const w of wege) if (s > w.s0 - 0.15 && s < w.s1 + 0.15 && d > w.d0 && d < w.d1 + 0.2) return true;
    for (const [, o] of bauten) if (abstandZu(o, d, s) < 0.3) return true;
  }
  return false;
}
