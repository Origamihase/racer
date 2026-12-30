// Das Bällebad in Leuna (game/erlebnis.js, Sätze: data-erlebnis-baellebad.js). Mini Adam zeigt seine beiden Becken, nimmt Anlauf und
// springt. Der Bällemeister ist nicht begeistert, der Gast schon. Wie er hineinkommt und was im Becken geschieht, sucht der Spieler aus.
//
// Stand, Bälle, Bällemeister und Gast gehören zum Ort (kit/baellebad.js, world/xxl/baellebad.js), Mini Adam bringt die Szene mit. Alles
// steht im Rahmen des Stands: y = 0 ist der Platz, +z zeigt zum heranfahrenden Wagen, −x zur Straße. Was jede dieser Szenen gleich
// macht, steht in erlebnis.js.
import * as THREE from 'three';
import { BAD as M, STUFEN, THEKE } from '../world/kit/baellebad.js';
import { AN_DER_KASSE, GAST, MEISTER, einBall } from '../world/xxl/baellebad.js';
import * as HA from '../world/kit/haltung.js';
import { BAELLEBAD_BESUCH } from '../data-erlebnis-baellebad.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { clamp, lerp, smoothstep } from '../util.js';
import { m } from './context.js';
import { greift, greiftZu, hand, redet as redetGerade, reicht, seitJetzt, tutJetzt } from './erlebnis-spiel.js';

const { H } = HA;
/** Mini Adams Plätze: x, y, z, Blick. Im großen Becken steht er auf dem Boden: Die Bälle reichen ihm bis zur Brust. */
const ORT = {
  platz: [-0.5, M.boden, 1.5, 0],
  start: [STUFEN.x, 0, 3.0, 0],
  kasse: [THEKE.x - 0.26, M.boden, THEKE.z - 0.44, 0],
  drin: [0.72, M.boden, -0.52, 0],
  klein: [(M.klein.x0 + M.klein.x1) / 2, -0.02, 0.3, 0],
  links: [-0.42, M.boden, -0.42, Math.PI / 2],
  rechts: [2.08, M.boden, -0.42, -0.35],
  gerettet: [0.5, M.boden + 0.1, -0.42, -0.5],
};
const DRIN = ORT.drin;
/** Wo der Bällemeister steht: am Rand, wenn er schimpft, und im Becken, wenn er rettet. */
const RUEGT = { x: -1.24, z: -0.6, ry: 1.45 };
const RETTET = { x: -0.08, y: -0.24, z: -0.62, ry: 1.2 };
/** Der Gast beim Wettrennen: am Start und im Ziel. */
const RENNT = { x0: -0.3, x1: 1.72, y: -0.3, z: -1.22 };
/**
 * Der Anlauf (s nach dem Beginn des Schritts): umdrehen, rennen bis zur Stufe, zwei Stufen hinauf, abspringen, landen. Das Klackern der
 * Bälle beginnt mit der Landung (data-erlebnis-baellebad.js PLATSCH). flug: so hoch fliegt er über der Linie dazwischen (m).
 */
export const ANLAUF = { los: 0.15, stufe: 0.85, ab: 1.12, platsch: 1.75, flug: 0.62 };
const GAST_LAUF = { los: 0, stufe: 0.7, ab: 0.92, platsch: 1.45, flug: 0.3 };

const IN_DER_HALLE = { tag: 4.5, nacht: 12, weit: 6.5, winkel: 0.95, von: [-0.2, 2.5, 2.4], zu: [0.5, 0.6, -0.4] };
// Vor dem Anlauf steht er draußen auf dem Platz: Das Licht der Halle scheint über ihn hinweg hinein, nachts stand er im Dunkeln
const VOR_DER_HALLE = { tag: 3, nacht: 12, weit: 7.5, winkel: 0.95, von: [-0.5, 2.5, 5.1], zu: [0.45, 0.6, 2.2] };

// Der Gast an der Theke schaut herein: Das Licht der Halle traf nur seinen Rücken
const AUF_DEN_KUNDEN = { ...IN_DER_HALLE, von: [0.5, 2.4, 0.1], zu: [1.6, 1.2, 1.84] };

/** Einstellungen (Felder: erlebnis.js). */
export const BAELLEBAD_SHOTS = {
  totale: { pos: [-1.7, 1.3, 6.2], look: [0, 1.72, 0], fov: 54, quer: 46, hin: [0.2, 0.05, -0.8], dauer: 4.6, hoch: { pos: [-1.0, 1.4, 7.0], look: [-0.1, 2.1, 0], quer: 56 } },
  klein: { pos: [0.15, 1.35, 3.3], look: [-1.15, 0.62, 0.9], fov: 42, quer: 44, hin: [-0.1, -0.03, -0.14] },
  gross: { pos: [-1.35, 1.5, 3.35], look: [0.35, 0.78, 0.1], fov: 46, quer: 46, hin: [0.12, 0.02, -0.16] },
  adam: { pos: [-0.35, 1.02, 3.0], look: [-0.42, 0.92, 1.4], fov: 40, quer: 38, hin: [0.05, 0, -0.14] },
  anlauf: { pos: [0.02, 0.92, 4.75], look: [0.36, 0.78, 2.6], fov: 38, quer: 36, hin: [0.05, 0, -0.16], licht: VOR_DER_HALLE },
  sprung: { pos: [-1.05, 1.42, 1.6], look: [0.34, 0.86, 0.35], fov: 62, quer: 58, hin: [0, 0.02, -0.05], blick: [0.3, 0.02, -0.8], dauer: 1.9 },
  drin: { pos: [1.16, 1.2, 0.8], look: [0.68, 0.74, -0.52], fov: 40, quer: 38, hin: [-0.04, -0.02, -0.08] },
  kleinNah: { pos: [-1.35, 1.0, 2.05], look: [-1.8, 0.42, 0.3], fov: 40, quer: 38, hin: [-0.06, -0.03, -0.1] },
  beide: { pos: [-0.25, 1.36, 2.15], look: [-0.25, 0.98, -0.6], fov: 46, felder: 48, hin: [0.03, 0, -0.14], hoch: { pos: [-0.1, 1.5, 2.7], quer: 48 } },
  meister: { pos: [0.34, 1.16, 0.02], look: [-1.2, 1.4, -0.62], fov: 40, quer: 36, hin: [-0.1, 0, -0.03] },
  gast: { pos: [0.2, 1.3, 1.0], look: [1.25, 0.86, -0.75], fov: 46, felder: 44, hin: [0.05, 0, -0.1], hoch: { pos: [0.3, 1.4, 1.6], quer: 44 } },
  theke: { pos: [1.36, 1.12, 2.75], look: [1.66, 0.86, 1.0], fov: 38, quer: 36, hin: [0.03, 0, -0.14] },
  kasse: { pos: [-0.45, 1.3, 2.25], look: [1.6, 1.04, 1.4], fov: 42, felder: 42, hin: [0.16, 0, -0.06], hoch: { pos: [-0.75, 1.4, 2.5], quer: 40 } },
  kunde: { pos: [1.08, 1.14, 0.62], look: [1.62, 1.38, 1.84], fov: 44, quer: 40, hin: [0.03, 0, 0.06], licht: AUF_DEN_KUNDEN },
  rettung: { pos: [0.55, 1.34, 1.3], look: [0.22, 0.98, -0.5], fov: 50, quer: 46, hin: [-0.03, 0, -0.1] },
  becken: { pos: [-0.35, 2.1, 1.5], look: [0.95, 0.42, -0.72], fov: 56, quer: 60, hin: [0.12, 0.05, -0.1] },
  // (hochkant passt die Bahn nicht ganz ins Bild: Die Kamera steht weiter hinten und schwenkt mit, sonst fehlt Mini Adam am Start)
  rennen: {
    pos: [0.6, 1.5, 1.95], look: [0.9, 0.62, -0.75], fov: 54, quer: 62, hin: [0.3, -0.04, -0.12], dauer: 3.4,
    hoch: { pos: [0.4, 1.6, 3.0], look: [0.05, 0.62, -0.75], quer: 41, blick: [1.3, 0, 0], dauer: 5 },
  },
  sieg: { pos: [1.5, 1.12, 0.9], look: [2.02, 0.78, -0.42], fov: 40, quer: 38, hin: [0.05, 0, -0.08] },
  wartetVorn: {
    pos: [0.1, 1.0, 4.6], look: [0.32, 0.62, 2.9], fov: 40, quer: 38, tafel: true, hin: [0.05, 0, -0.1], licht: VOR_DER_HALLE,
    // Bleibt neben der Tafel nur ein sehr niedriger Streifen (375 × 309), schaut sie etwas höher, sonst stieße sein Kopf an den Chat
    imQuerformat: (F) => F.left === 0 && F.bottom - F.top >= 48 && F.bottom - F.top < 120 && { look: [0.32, 0.7, 2.9] },
  },
  wartetDrin: { pos: [1.2, 1.26, 0.88], look: [0.7, 0.72, -0.52], fov: 42, quer: 40, tafel: true, hin: [0.03, 0, -0.06] },
};

// ort – was der Ort dazu gebaut hat, rahmen, adam, ball – der eine, den er wirft, wo – sein Platz, tief: so weit ist er unter seiner Höhe,
// sort: so weit sind die Bälle sortiert, platsch: für welchen Schritt er schon gelandet ist
const E = { ort: null, rahmen: null, adam: null, ball: null, wo: '', tief: 0, sort: 0, platsch: null, koerper: [] };
const rechts = hand(-1);
const links = hand(1);
const P = new THREE.Vector3();

function bauen(rahmen) {
  E.rahmen = rahmen;
  E.adam = buildMiniAdam({ curved: true, seed: 41 });
  rahmen.add(E.adam.root);
}

function beginnt(ort) {
  if (!E.ball) {
    E.ball = einBall(ort.core, 0);
    E.rahmen.add(E.ball);
  }
  Object.assign(E, { ort, wo: '', tief: 0, sort: 0, platsch: null });
  ort.spielt(true);
}

function endet(ort) {
  ort.ruhe();
  E.ort = null;
}

/** Wo Mini Adam ist, je nachdem, was er tut (sonst: im großen Becken). Während der Gast springt, macht er schon Feierabend und steht hinter ihm an. */
const WO = {
  begruesst: 'platz', zeigtKlein: 'platz', zeigtGross: 'platz', wirft: 'platz', zielt: 'start', waehltSprung: 'start', springt: 'start', dreht: 'start',
  steigt: 'klein', planscht: 'klein', ruht: 'klein', stolz: 'kasse', kassiert: 'kasse', antwortet: 'kasse', winktDurch: 'kasse', gastSpringt: 'start',
  startet: 'links', rennt: 'links', keucht: 'rechts', jubelt: 'rechts', rettet: 'gerettet', gerettet: 'gerettet', wehrtAb: 'gerettet',
};
// ('curious' schaut zur Seite, auf ein Navi, und 'ouch' macht die Augen zu)
const MIENE = {
  begruesst: ['joy', 3], zeigtKlein: ['happy', 3], zeigtGross: ['proud', 3], wirft: ['happy', 3], zielt: ['joy', 3], springt: ['joy', 3], dreht: ['startled', 2.6], reibtNase: ['ouch', 1.6], schwindlig: ['ouch', 1.4],
  steigt: ['happy', 2], planscht: ['joy', 3], ruht: ['happy', 3], versinkt: ['startled', 2.4], tastet: ['startled', 2.8], taucht: ['startled', 1], geniesst: ['joy', 3], stelltVor: ['proud', 3], ruegt: ['startled', 1.6],
  schautAnSichHerunter: ['startled', 1.8], staunt: ['happy', 3], gesteht: ['proud', 2.4], umarmt: ['joy', 3], stolz: ['proud', 3], kassiert: ['happy', 3], winktDurch: ['happy', 3], panik: ['startled', 3], ruft: ['startled', 3],
  rettet: ['startled', 1.6], gerettet: ['sad', 1.8], sortiertAn: ['happy', 2], sortiert: ['startled', 2], zweifelt: ['proud', 3], zaehlt: ['startled', 2], startet: ['proud', 2], rennt: ['joy', 3], keucht: ['startled', 1.6], jubelt: ['joy', 3],
  wehrtAb: ['startled', 2.4], sinkt: ['joy', 3], schiesstHoch: ['joy', 3],
};

/** Ein Schritt beginnt. */
function schritt(s) {
  if (MIENE[s.tut]) E.adam.setMood(...MIENE[s.tut]);
}

/** Der Weg eines Sprungs: Anlauf vom Platz aus, Stufen, Bogen ins Becken. von, nach: [x, y, z]. Ergebnis: Ort und wie weit im Flug (0 … 1). */
function sprung(ts, Z, von, nach) {
  const oben = STUFEN.stufen.at(-1)[0];
  const vorStufe = STUFEN.vorn + 0.12;
  const absprung = M.gross.z1 + M.stein + 0.24;
  if (ts < Z.stufe) {
    const k = clamp((ts - Z.los) / (Z.stufe - Z.los), 0, 1);
    const z = lerp(von[2], vorStufe, k * (0.4 + 0.6 * k));
    // (auf halbem Weg beginnt der Boden des Stands)
    return { ort: [STUFEN.x, von[1] + (M.boden - von[1]) * smoothstep(M.d / 2 + 0.12, M.d / 2 - 0.05, z), z], flug: 0, rennt: ts >= Z.los && k < 1 };
  }
  if (ts < Z.ab) {
    const k = (ts - Z.stufe) / (Z.ab - Z.stufe);
    return { ort: [STUFEN.x, lerp(M.boden, oben, k) + 0.05 * Math.sin(k * Math.PI), lerp(vorStufe, absprung, k)], flug: 0, rennt: true };
  }
  const k = clamp((ts - Z.ab) / (Z.platsch - Z.ab), 0, 1);
  return { ort: [lerp(STUFEN.x, nach[0], k), lerp(oben, nach[1], k) + Z.flug * 4 * k * (1 - k), lerp(absprung, nach[2], k)], flug: k, rennt: false };
}

/** Er taucht nach der Landung unter und kommt wieder hoch: so tief (m), s Sekunden danach. */
const tauchtUnter = (s) => 0.5 * smoothstep(0, 0.12, s) * (1 - smoothstep(0.3, 0.8, s)) - 0.05 * Math.sin(clamp((s - 0.75) / 0.3, 0, 1) * Math.PI);

/** Wie tief er im großen Becken steckt (m unter dem Stand auf dem Boden), je nachdem, was er tut. */
const TIEFE = {
  versinkt: 0.24, tastet: 0.16, geniesst: 0.12, stelltVor: 0.02, ruegt: 0.08, schautAnSichHerunter: -0.06, staunt: 0.04, gesteht: 0.04, umarmt: 0.1, reibtNase: 0.05, schwindlig: 0.08,
  panik: 0.2, ruft: 0.24, waehltBecken: 0.04, sinkt: 0.28, cap: 0.53, zweifelt: 0.02,
};

function stelleAdam(tut, ts, dt) {
  const { adam } = E;
  const { root } = adam;
  const t = m.worldT;
  const wo = WO[tut] ?? 'drin';
  if (E.wo !== wo) {
    E.wo = wo;
    E.tief = TIEFE[tut] ?? 0;
    adam.setPose(wo === 'klein' ? 'drive' : 'stand');
  }
  adam.mic.visible = ['platz', 'start'].includes(wo) && !['zeigtGross', 'wirft', 'springt', 'dreht'].includes(tut);
  let [x, y, z, ry] = ORT[wo];
  let [rx, rz] = [0, 0];
  let r = 0.17;
  let beine = 0;
  if (tut === 'springt' || tut === 'dreht') {
    const S = sprung(ts, ANLAUF, ORT.start, [DRIN[0], DRIN[1], DRIN[2]]);
    [x, y, z] = S.ort;
    ry = Math.PI * smoothstep(0, ANLAUF.los, ts);
    if (S.rennt) {
      const w = (ts - ANLAUF.los) * 24;
      const g = smoothstep(ANLAUF.los, ANLAUF.los + 0.12, ts) * (1 - smoothstep(ANLAUF.ab - 0.1, ANLAUF.ab, ts));
      beine = 0.75 * g * Math.sin(w);
      y += 0.035 * g * Math.abs(Math.sin(w));
      rx = 0.14 * g;
    }
    if (S.flug > 0) {
      // im Flug beugt er sich vor, oder er dreht sich anderthalbmal: Dann steckt er mit dem Kopf voran
      const s = ts - ANLAUF.platsch;
      const dreh = tut === 'dreht' ? 3 * Math.PI * smoothstep(0.05, 1, S.flug) * (1 - smoothstep(0.62, 0.7, s)) : 0.75 * Math.sin(S.flug * Math.PI);
      rx = dreh;
      if (s > 0) y -= tut === 'dreht' ? (s < 0.66 ? 0.16 * smoothstep(0, 0.12, s) + 0.55 * smoothstep(0.5, 0.64, s) : 0.62 * (1 - smoothstep(0.7, 1.0, s))) : tauchtUnter(s);
      if (tut === 'dreht') {
        // (er dreht sich um seine Mitte, nicht um die Füße)
        y += 0.45 * (1 - Math.cos(dreh));
        z -= 0.45 * Math.sin(dreh) * Math.cos(ry);
        beine = s > 0 && s < 0.62 ? 0.4 * Math.sin(ts * 21) : 0.2;
      }
      // (er dreht sich zu den Zuschauern um, solange ihn die Bälle verdecken)
      ry = Math.PI * (1 - (tut === 'dreht' ? smoothstep(0.64, 0.72, s) : smoothstep(0.06, 0.42, s)));
    }
    E.tief = 0;
  } else if (tut === 'steigt') {
    const k = smoothstep(0.1, 1.0, ts);
    [y, z, ry] = [lerp(M.boden, y, smoothstep(0.7, 1, k)) + 0.42 * Math.sin(k * Math.PI), lerp(1.75, z, k), Math.PI * (1 - smoothstep(0.75, 1.15, ts))];
    if (k < 0.8) adam.legL.rotation.x = adam.legR.rotation.x = 0;
    else adam.legL.rotation.x = adam.legR.rotation.x = -1.2 * smoothstep(0.8, 1, k);
  } else if (wo === 'klein') {
    adam.legL.rotation.x = -1.2 + 0.25 * (tut === 'planscht') * Math.sin(t * 7);
    adam.legR.rotation.x = -1.2 - 0.25 * (tut === 'planscht') * Math.sin(t * 7);
    if (tut === 'ruht') [rx, z] = [-0.42 * smoothstep(0, 0.6, ts), z - 0.1 * smoothstep(0, 0.6, ts)];
  } else if (tut === 'rennt') {
    // wie ein Delfin: hoch, vor, hinein
    const k = clamp(ts / 2.75, 0, 1);
    const w = ts * 7.2;
    x = lerp(ORT.links[0], ORT.rechts[0], k);
    y += 0.16 * Math.sin(w);
    rx = 0.35 + 0.35 * Math.cos(w + 0.5);
    beine = 0.6 * Math.sin(ts * 16);
  } else if (!['platz', 'start', 'kasse'].includes(wo)) {
    let tief = TIEFE[tut] ?? 0;
    if (tut === 'taucht') tief = 0.55 * smoothstep(0.05, 0.4, ts) * (1 - smoothstep(1.25, 1.6, ts));
    if (tut === 'rettet') tief = 0.3 * (1 - smoothstep(1.3, 2.2, ts));
    if (tut === 'schiesstHoch') tief = 0.55 * (1 - smoothstep(0, 0.16, ts)) - 0.16 * Math.sin(clamp(ts / 0.7, 0, 1) * Math.PI);
    if (tut === 'panik' || tut === 'ruft') tief += 0.07 * Math.sin(t * 6);
    if (tut === 'jubelt') tief = -0.07 * Math.abs(Math.sin(ts * 6.5));
    if (tut === 'cap') tief = 0.53 + 0.012 * Math.sin(t * 5);
    const schnell = ['taucht', 'schiesstHoch', 'jubelt'].includes(tut) ? 40 : tut === 'sinkt' ? 1.1 : 3.2;
    E.tief += (tief - E.tief) * (1 - Math.exp(-dt * schnell));
    y -= E.tief;
    if (tut === 'schwindlig') rz = 0.13 * Math.sin(t * 3.2) * (1 - smoothstep(1.6, 2.6, ts));
    // (untergetaucht schließen sich die Bälle über ihm)
    r = lerp(0.17, 0.07, smoothstep(0.38, 0.5, E.tief));
  }
  root.position.set(x, y, z);
  root.rotation.set(rx, ry, rz);
  if (wo !== 'klein') {
    adam.legL.rotation.x = beine;
    adam.legR.rotation.x = -beine;
  }
  // Wo er die Bälle verdrängt: Erst wenn er landet
  const nass = y < M.gross.y;
  if (wo === 'klein' && y < 0.2) E.koerper.push({ x, z, r: 0.17 }, { x, z: z + 0.24, r: 0.1, wild: tut === 'planscht' ? 1 : 0 });
  else if (nass) E.koerper.push({ x, z, r: r * smoothstep(M.gross.y, M.gross.y - 0.25, y), wild: { panik: 1, ruft: 0.8, rennt: 0.9, tastet: 0.7, taucht: 0.8, umarmt: 0.5, jubelt: 0.5, rettet: 0.5 }[tut] ?? 0.12 });
}

/** Einmal je Schritt: Jetzt landet jemand. */
function platsch(R, ab, ts, x, z, k, raus) {
  if (ts < ab || E.platsch === R.schritt) return;
  E.platsch = R.schritt;
  E.ort.baelle.platsch(x, z, m.worldT, k, raus);
}

function baelle(R, tut, ts, dt) {
  const { ort } = E;
  if (tut === 'springt' || tut === 'dreht') platsch(R, ANLAUF.platsch, ts, DRIN[0], DRIN[2], 1, true);
  else if (tut === 'gastSpringt') platsch(R, GAST_LAUF.platsch, ts, GAST.x, GAST.z, 1.15, true);
  else if (tut === 'schiesstHoch') platsch(R, 0.02, ts, DRIN[0], DRIN[2], 0.8, false);
  else if (tut === 'steigt') platsch(R, 0.85, ts, ORT.klein[0], ORT.klein[2], 0.55, false);
  if (tut === 'sortiert') E.sort = Math.max(E.sort, clamp(ts / 2.9, 0, 1));
  else if (E.sort > 0) E.sort = 1;
  ort.baelle.sortiert(E.sort);
  ort.baelle.stelle(dt, m.worldT, E.koerper);
  // Special Effects: Er wirft einen Ball über die Schulter ins große Becken
  const { ball } = E;
  ball.visible = tut === 'wirft' && ts < 2.35;
  if (tut === 'wirft') {
    const k = clamp((ts - 1.5) / 0.8, 0, 1);
    const [hx, hy, hz] = [ORT.platz[0] - 0.25, M.boden + 0.72 + 0.1 * Math.max(0, Math.sin(ts * 5)) * (1 - k), ORT.platz[2] + 0.12];
    ball.position.set(lerp(hx, 0.2, k), lerp(hy, M.gross.y, k) + 0.95 * 4 * k * (1 - k) * 0.5, lerp(hz, -0.3, k));
  }
}

// --- Bällemeister und Gast ------------------------------------------------------------------------------------------------
function bmeister(R, tut, ts) {
  const { meister } = E.ort;
  const redet = redetGerade(R, 'baellemeister');
  const rettung = E.wo === 'gerettet';
  const amRand = ['stelltVor', 'ruegt', 'schautAnSichHerunter', 'ruft'].includes(tut);
  if (rettung) {
    // Er steigt hinein und versinkt dabei selbst
    const k = tut === 'rettet' ? smoothstep(0, 0.9, ts) : 1;
    meister.wo({ x: lerp(-0.7, RETTET.x, k), y: lerp(0.32, RETTET.y, k), z: RETTET.z, ry: RETTET.ry });
    if (k > 0.3) E.koerper.push({ x: meister.fig.position.x, z: RETTET.z, r: 0.2 * smoothstep(0.3, 0.8, k), wild: 0.3 * (1 - smoothstep(1, 2, ts)) });
  } else meister.wo(amRand ? RUEGT : MEISTER);
  meister.spiele((h, t) => {
    if (rettung) {
      reicht(h, meister, -1, [ORT.gerettet[0] - 0.2, M.gross.y + 0.24, ORT.gerettet[2]], tut === 'rettet' ? smoothstep(0.5, 1.1, ts) : 1);
      h[H.rx] += 0.2;
      h[H.kx] += 0.22;
      h[H.kz] += tut === 'wehrtAb' ? 0.12 * Math.sin(t * 2.2) : 0;
      return;
    }
    if (tut === 'ruegt' || tut === 'schautAnSichHerunter') {
      // Der Zeigefinger geht hoch, die andere Hand bleibt an der Hüfte
      HA.hand(h, 1, 0.3, -0.62, 0.1, 1, -0.2, -0.3, 1);
      HA.hand(h, -1, 0.12 + 0.03 * Math.sin(t * 8) * redet, 0.12 + 0.06 * Math.sin(t * 7) * redet, 0.52, 0.8, -0.7, -0.1, 0.35 + 0.65 * redet);
      h[H.kx] += 0.24;
      h[H.kz] += 0.05 * Math.sin(t * 6.4) * redet;
      h[H.kx] += 0.05 * Math.sin(t * 7.1) * redet;
    } else {
      // Arme verschränkt gibt es nicht: Hände an die Hüften
      for (const s of [1, -1]) HA.hand(h, s, 0.3, -0.62, 0.1, 1, -0.2, -0.3, amRand ? 1 : 0.9);
      h[H.kx] += 0.14;
      if (tut === 'stelltVor') h[H.kx] += 0.1 * Math.max(0, Math.sin(ts * 5)) * smoothstep(1.2, 1.5, ts);
    }
  });
}

function badegast(R, tut, ts) {
  const { gast } = E.ort;
  const redet = redetGerade(R, 'kunde');
  const kauft = ['kassiert', 'antwortet', 'winktDurch'].includes(tut);
  const laeuft = tut === 'rennt' || tut === 'startet';
  let lauf = null;
  gast.fig.visible = tut !== 'stolz';
  if (tut === 'gastSpringt') {
    lauf = sprung(ts, GAST_LAUF, [STUFEN.x, 0, 3.0], [GAST.x, GAST.y, GAST.z]);
    const s = ts - GAST_LAUF.platsch;
    const [x, y, z] = lauf.ort;
    gast.wo({ x, y: y - (s > 0 ? 0.6 * tauchtUnter(s) : 0), z, ry: lerp(Math.PI, GAST.ry, smoothstep(0.06, 0.5, s)) });
  } else if (kauft) gast.wo(AN_DER_KASSE);
  else if (laeuft || E.wo === 'rechts') {
    const k = tut === 'startet' ? 0 : tut === 'rennt' ? clamp(ts / 3.3, 0, 1) * 0.86 : 0.86 + 0.14 * smoothstep(0, 0.8, ts);
    gast.wo({ x: lerp(RENNT.x0, RENNT.x1, k), y: RENNT.y + (tut === 'rennt' ? 0.05 * Math.sin(ts * 9) : 0), z: RENNT.z, ry: E.wo === 'rechts' ? 0.5 * smoothstep(0.6, 1, ts) + (Math.PI / 2) * (1 - smoothstep(0.6, 1, ts)) : Math.PI / 2 });
  } else gast.wo(GAST);
  const { x, y, z } = gast.fig.position;
  if (y < 0 && z < M.gross.z1) E.koerper.push({ x, z, r: 0.2, wild: laeuft && tut === 'rennt' ? 0.8 : tut === 'staunt' ? 0.5 : 0.15 });
  gast.spiele((h, t) => {
    if (lauf?.rennt) HA.rennen(h, ts * 2.6, 1.5, gast.K);
    else if (lauf?.flug > 0 && lauf.flug < 1) HA.jubeln(h, t, 1, 2);
    else if (tut === 'rennt') {
      // er krault
      for (const s of [1, -1]) HA.hand(h, s, 0.2, 0.1 + 0.55 * Math.sin(ts * 9 + s * 1.6), 0.55 + 0.35 * Math.cos(ts * 9 + s * 1.6), 0.9, -0.5, -0.1, 1);
      h[H.rx] += 0.28;
    } else if (tut === 'sortiert') {
      for (const s of [1, -1]) HA.hand(h, s, 0.25 + 0.2 * Math.sin(ts * 5 + s), -0.62, 0.6, 0.8, -0.6, -0.2, 1);
      h[H.rx] += 0.3;
      h[H.kx] += 0.1;
    } else if (tut === 'sortiertAn') {
      HA.reden(h, t, redet, 7, true);
      h[H.kx] += 0.12;
    } else if (kauft) {
      HA.reden(h, t, redet, 7, false);
      h[H.kx] += 0.24;
      if (tut === 'antwortet') h[H.kz] += 0.14 * Math.sin(ts * 3);
      if (tut === 'winktDurch') HA.jubeln(h, t, smoothstep(1.6, 2, ts), 3);
    } else if (E.wo === 'rechts') HA.klatschen(h, t, smoothstep(0.8, 1.2, ts), 2);
    else if (['staunt', 'gesteht', 'umarmt', 'springt', 'dreht', 'schiesstHoch', 'gastSpringt'].includes(tut)) HA.jubeln(h, t, 0.9 * smoothstep(-0.6, 0.2, Math.sin(ts * 1.6 + 0.4)), 2);
  });
}

// --- Mini Adam -------------------------------------------------------------------------------------------------------
/** Ein Punkt der Szene in Mini Adams Körper. */
function inAdam([x, y, z]) {
  E.adam.root.updateWorldMatrix(true, false);
  E.rahmen.updateWorldMatrix(true, false);
  P.set(x, y, z).applyMatrix4(E.rahmen.matrixWorld);
  E.adam.root.worldToLocal(P);
  return P;
}

function adamTut(R, tut, ts) {
  const { adam, ort } = E;
  const s = R.schritt;
  const t = m.worldT;
  const redet = redetGerade(R, 'adam');
  const w = t * 4.4;
  const auf = redet * Math.max(0, Math.sin(w));
  const drin = !['platz', 'start', 'kasse', 'klein'].includes(E.wo);
  // Im Becken liegen die Hände auf den Bällen, an der Kasse auf der Platte
  const flach = drin ? 0.47 : E.wo === 'kasse' ? 0.55 : E.wo === 'klein' ? 0.36 : 0.3;
  greift(rechts, -0.27, flach + 0.16 * auf, 0.12 + 0.03 * auf, 0, -1 + 1.4 * auf, 0.5);
  greift(links, 0.27, flach + 0.02 * Math.sin(w * 0.5), 0.12, 0, -1, 0.5);
  if (E.wo === 'kasse') {
    greift(rechts, -0.14, flach + 0.14 * auf, 0.2, 0, -1 + 1.4 * auf, 0.5);
    greift(links, 0.16, flach, 0.2, 0, -1, 0.5);
  }
  const k = smoothstep(0.05, 0.4, ts);
  const kam = (h, x, y, z, anteil = k) => {
    const p = inAdam(kameraOrt(R));
    greiftZu(h, anteil, x, y, z, p.x - x, p.y - y, p.z - z);
  };
  if (E.wo === 'platz' || tut === 'zielt' || tut === 'waehltSprung') {
    // (in der linken Hand hält er das Mikrofon, außer er zeigt damit aufs große Becken)
    greift(links, 0.13, 0.5, 0.2, -0.7, -0.1, 0.2);
    if (tut === 'begruesst') kam(rechts, -0.26, 0.68 + 0.03 * Math.sin(w * 1.6), 0.08);
    else if (tut === 'zeigtKlein') greiftZu(rechts, k, -0.3, 0.52 + 0.02 * Math.sin(w), 0.03, 0.2, 0.7, 0.6);
    else if (tut === 'zeigtGross') greiftZu(links, k, 0.3, 0.6 + 0.02 * Math.sin(w), -0.02, 0.2, 0.7, 0.6);
    else if (tut === 'zielt') greiftZu(rechts, k, -0.24, 0.66 + 0.02 * Math.sin(w), -0.08, 0.2, 0.6, 0.7);
  }
  if (tut === 'wirft') {
    // Der Ball liegt auf der Hand, dann fliegt er
    greift(rechts, -0.25, 0.62 + 0.1 * Math.max(0, Math.sin(ts * 5)) * (ts < 1.5 ? 1 : 0) + 0.12 * smoothstep(1.4, 1.6, ts), 0.12 - 0.16 * smoothstep(1.4, 1.65, ts), 0, 1, 0.1);
    greift(links, 0.24, 0.4 + 0.08 * auf, 0.16, -0.2, 0.7, 0.5);
  } else if (tut === 'springt' || tut === 'dreht') {
    const flug = ts > ANLAUF.ab;
    const sch = Math.sin(ts * 24);
    if (!flug) {
      // (immer ein Stück vor der Schulter: Genau darunter klappt der Ellbogen von hinten nach vorn um)
      greift(rechts, -0.2, 0.36 + 0.06 * sch, 0.1 + 0.12 * sch, 0.6, 0, 0.4);
      greift(links, 0.2, 0.36 - 0.06 * sch, 0.1 - 0.12 * sch, -0.6, 0, 0.4);
    } else {
      greift(rechts, -0.32, 0.72, 0.06, 0.2, 0, 1);
      greift(links, 0.32, 0.72, 0.06, -0.2, 0, 1);
    }
  } else if (tut === 'reibtNase') {
    greiftZu(rechts, k * (1 - smoothstep(2.4, 2.8, ts)), -0.05 + 0.02 * Math.sin(ts * 9), 0.73, 0.22, 0.2, 0, -1);
  } else if (tut === 'schwindlig') {
    greiftZu(rechts, k, -0.2, 0.86, 0.1, 0.8, 0, -0.2);
  } else if (tut === 'tastet') {
    // beide Hände wühlen
    greift(rechts, -0.2 + 0.1 * Math.sin(ts * 7), 0.44, 0.2 + 0.05 * Math.cos(ts * 7), 0, -1, 0.3);
    greift(links, 0.2 + 0.1 * Math.sin(ts * 7 + 1), 0.44, 0.2 - 0.05 * Math.cos(ts * 7), 0, -1, 0.3);
  } else if (tut === 'stelltVor') {
    // nach links zum Bällemeister
    greiftZu(rechts, k, -0.31, 0.6 + 0.02 * Math.sin(w), 0.04, 0.2, 0.7, 0.6);
  } else if (tut === 'schautAnSichHerunter') {
    greiftZu(rechts, k, -0.13, 0.46, 0.17, 0.4, 0.2, -1);
    greiftZu(links, k, 0.13, 0.46, 0.17, -0.4, 0.2, -1);
  } else if (tut === 'gesteht') {
    greiftZu(rechts, k, 0.0, 0.5, 0.17, 0.3, 0, -1);
  } else if (tut === 'umarmt') {
    // er zieht einen Arm voll Bälle an sich
    const zu = smoothstep(0.4, 1.2, ts);
    greift(rechts, lerp(-0.33, -0.15, zu), 0.5, 0.22, 0.8, -0.2, -0.3);
    greift(links, lerp(0.33, 0.15, zu), 0.5, 0.22, -0.8, -0.2, -0.3);
  } else if (tut === 'geniesst' || tut === 'sinkt') {
    greift(rechts, -0.33, 0.52, 0.02, 0, -1, 0.3);
    greift(links, 0.33, 0.52, 0.02, 0, -1, 0.3);
  } else if (tut === 'ruht') {
    greiftZu(rechts, k, -0.32, 0.46, 0.0, 0, -1, 0.3);
    greiftZu(links, k, 0.32, 0.46, 0.0, 0, -1, 0.3);
  } else if (tut === 'planscht') {
    greift(rechts, -0.29, 0.42 + 0.1 * Math.max(0, Math.sin(t * 8)), 0.13, 0, -1, 0.4);
    greift(links, 0.29, 0.42 + 0.1 * Math.max(0, -Math.sin(t * 8)), 0.13, 0, -1, 0.4);
  } else if (tut === 'panik' || tut === 'ruft' || tut === 'rennt') {
    const tempo = tut === 'rennt' ? 14 : 11;
    greift(rechts, -0.28, 0.7 + 0.1 * Math.sin(ts * tempo), 0.1 + 0.08 * Math.cos(ts * tempo), 0.2, -0.3, 1);
    greift(links, 0.28, 0.7 - 0.1 * Math.sin(ts * tempo), 0.1 - 0.08 * Math.cos(ts * tempo), -0.2, -0.3, 1);
  } else if (E.wo === 'gerettet') {
    // Die rechte Hand hält der Bällemeister
    greiftZu(rechts, tut === 'rettet' ? smoothstep(0.5, 1.1, ts) : 1, -0.26, 0.6, 0.14, 0.7, 0.2, 0.4);
    if (tut === 'wehrtAb') greift(links, 0.27, 0.6 + 0.08 * redet * Math.sin(w * 1.4), 0.13, -0.2, 0.3, 1);
  } else if (tut === 'zaehlt') {
    greiftZu(rechts, k, -0.2, 0.62 + 0.05 * Math.abs(Math.sin(ts * 4)), 0.16, 0.2, 0.2, 1);
  } else if (tut === 'winktDurch') {
    greift(rechts, -0.24, 0.66, 0.14, 0.2, 0.1, 1);
    greift(links, 0.24 + 0.05 * Math.sin(w), 0.66, 0.14, -0.2, 0.1, 1);
  } else if (tut === 'stolz') kam(rechts, -0.26, 0.68 + 0.02 * Math.sin(w), 0.1);
  else if (tut === 'jubelt' || tut === 'schiesstHoch') {
    const h = 0.03 * Math.sin(t * 9);
    greiftZu(rechts, smoothstep(0, 0.2, ts), -0.3, 0.74 + h, 0.06, 0.2, 0, 1);
    greiftZu(links, smoothstep(0, 0.2, ts), 0.3, 0.74 - h, 0.06, -0.2, 0, 1);
  } else if (tut === 'keucht') {
    greift(rechts, -0.24, 0.5, 0.18, 0, -1, 0.4);
    greift(links, 0.24, 0.5, 0.18, 0, -1, 0.4);
  }
  const reach = Object.assign(rechts, { k: 1 });
  const reach2 = Object.assign(links, { k: 1 });

  // Blick: in die Kamera, wenn er mit den Zuschauern redet, sonst dorthin, wo etwas geschieht
  const kopfVon = (wer, y = 1.55) => {
    const p = wer.fig.position;
    return [p.x, p.y + y, p.z];
  };
  let ziel;
  if (R.phase === 'aus') ziel = [0.4, 1.0, 5];
  else if (R.phase === 'wahl') ziel = Math.sin(t * 1.1) > -0.3 ? kameraOrt(R) : E.wo === 'start' ? [0.4, 0.8, 0] : [1.6, 1.2, -0.9];
  else if (tut === 'springt' || tut === 'dreht') ziel = ts > ANLAUF.platsch + 0.75 ? kameraOrt(R) : null;
  else if (s?.zu === 'chat') ziel = tut === 'zeigtKlein' && ts < 1.4 && ts > 0.5 ? [-1.8, 0.3, 0.5] : tut === 'zeigtGross' && ts < 1.2 && ts > 0.4 ? [0.9, 0.5, -0.6] : tut === 'staunt' && ts < 1.4 ? kopfVon(ort.gast, 1.4) : kameraOrt(R);
  else if (tut === 'ruegt' || tut === 'ruft' || E.wo === 'gerettet') ziel = kopfVon(ort.meister);
  else if (tut === 'schautAnSichHerunter' && ts > 0.7 && ts < 2.2) ziel = null;
  else if (tut === 'schautAnSichHerunter') ziel = kopfVon(ort.meister);
  else if (E.wo === 'kasse') ziel = kopfVon(ort.gast);
  else if (tut === 'sortiertAn' || tut === 'zweifelt') ziel = kopfVon(ort.gast, 1.4);
  else if (tut === 'tastet') ziel = [DRIN[0] + 0.2 * Math.sin(ts * 3), M.gross.y, DRIN[2] + 0.4];
  else if (tut === 'panik') ziel = [DRIN[0] + 0.5 * Math.sin(ts * 5), M.gross.y, DRIN[2] + 0.5];
  else ziel = [DRIN[0], 0.9, 2];
  if (ziel) {
    const p = inAdam(ziel);
    adam.lookAt([p.x, p.y, p.z], 0.3);
  } else adam.lookAt(tut === 'schautAnSichHerunter' ? [0, 0.1, 0.5] : [0, 0.7, 2], 0.3);
  adam.animate(t, { reach, reach2, talk: redet > 0 ? 1 : 0 });
  if (tut === 'schautAnSichHerunter') adam.head.rotation.x += 0.25 * smoothstep(0.6, 0.9, ts) * (1 - smoothstep(2.1, 2.5, ts));
}

// --- Bild --------------------------------------------------------------------------------------------------------------
const vorDemSprung = (R) => R.frage === BAELLEBAD_BESUCH.wahlen.sprung;
const bild = (R) => (R.phase === 'aus' ? 'totale' : R.phase === 'wahl' ? (vorDemSprung(R) ? 'wartetVorn' : 'wartetDrin') : R.schritt?.bild);
const kameraOrt = (R) => BAELLEBAD_SHOTS[bild(R) ?? 'adam'].pos;

function zeichne(R, { dt, probe }) {
  const tut = R.phase === 'aus' ? 'begruesst' : R.phase === 'wahl' ? (vorDemSprung(R) ? 'waehltSprung' : 'waehltBecken') : tutJetzt(R) ?? 'begruesst';
  const ts = R.phase === 'aus' ? 0 : seitJetzt(R);
  E.koerper = [];
  stelleAdam(tut, ts, dt);
  bmeister(R, tut, ts);
  badegast(R, tut, ts);
  adamTut(R, tut, ts);
  baelle(R, tut, ts, dt);
  if (probe) E.ball.visible = true;
}

/** Diese Szene für erlebnis.js. */
export const BAELLEBAD_SZENE = { name: 'Das Bällebad: Besuch', shots: BAELLEBAD_SHOTS, licht: IN_DER_HALLE, bauen, beginnt, endet, schritt, bild, zeichne, frei: [-0.3, 3.1, 4.6] };
