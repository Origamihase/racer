// Kasse 2 in Königsbrunn (game/erlebnis.js, Sätze: data-erlebnis-kasse.js). Mini Adam sitzt auf dem Drehstuhl hinter dem Tresen: Der
// Kunde legt auf, das Band läuft, der Scanner piept, und der Kassenbon wird lang. Was mit dem Makrelenfilet passiert und was er
// durch den ganzen Markt ruft, sucht der Spieler aus.
//
// Markt, Laufband, Kassenbon, Geldlade und Kunde gehören zum Ort (kit/kasse.js, world/xxl/kasse.js), Mini Adam und die Waren bringt die
// Szene mit. Alles steht im Rahmen des Markts: y = 0 ist der Platz, +z zeigt zum heranfahrenden Wagen, −x zur Straße. Was jede dieser
// Szenen gleich macht, steht in erlebnis.js.
import * as THREE from 'three';
import { KASSE as M, STUHL } from '../world/kit/kasse.js';
import { KUNDE, MIKRO } from '../world/xxl/kasse.js';
import * as HA from '../world/kit/haltung.js';
import { KASSE_BESUCH } from '../data-erlebnis-kasse.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { WAREN, buildKasten, buildMuenzen, buildTrenner, buildTreue, buildWaren } from '../models/kasse.js';
import { clamp, smoothstep } from '../util.js';
import { m } from './context.js';
import { greift, greiftZu, hand, redet as redetGerade, seitJetzt, tutJetzt } from './erlebnis-spiel.js';

const { H } = HA;
/** Mini Adam auf dem Stuhl: Ursprung seines Körpers, und so weit beugt er sich über den Tresen (rad). */
const SITZT = { x: STUHL.x, y: STUHL.y - 0.17, z: STUHL.z + 0.05, beugt: 0.1 };
const OBEN = M.oben + 0.004;
const [SX, SZ] = M.scan;

const AN_DER_KASSE = { tag: 4.5, nacht: 12, weit: 6, winkel: 0.85, von: [-0.6, 2.45, 1.7], zu: [-0.1, 1.15, -0.1] };

/** Einstellungen (Felder: erlebnis.js). */
export const KASSE_SHOTS = {
  totale: { pos: [-1.6, 1.3, 5.7], look: [0, 1.78, 0], fov: 54, quer: 44, hin: [0.2, 0.05, -0.7], dauer: 4.6, hoch: { pos: [-1.0, 1.4, 6.6], look: [-0.05, 2.2, 0], quer: 56 } },
  adam: { pos: [-0.5, 1.4, 1.35], look: [-0.25, 1.32, -0.3], fov: 38, quer: 34, hin: [0.05, 0, -0.14] },
  hand: { pos: [-0.12, 1.42, 1.0], look: [-0.25, 1.2, -0.3], fov: 38, quer: 34, hin: [-0.03, 0, -0.08] },
  kunde: { pos: [-0.62, 1.55, -0.02], look: [0.92, 1.5, 0.78], fov: 38, quer: 34, hin: [0.1, 0, 0.05] },
  band: { pos: [1.95, 1.7, -0.95], look: [0.2, 1.1, 0.05], fov: 42, quer: 38, hin: [-0.2, -0.04, 0.04] },
  scanner: { pos: [-0.44, 1.52, 0.9], look: [-0.27, 1.07, -0.04], fov: 46, quer: 36, hin: [0.03, -0.03, -0.06], dauer: 1.6 },
  trenner: { pos: [0.42, 1.62, 0.78], look: [-0.06, 1.14, -0.22], fov: 44, quer: 40, hin: [-0.05, 0, -0.06] },
  beide: { pos: [-1.9, 1.6, 1.9], look: [0.22, 1.28, 0.15], fov: 42, felder: 44, hin: [0.14, 0, -0.1], hoch: { pos: [-1.75, 1.7, 1.75], look: [0.1, 1.28, 0.05], quer: 44 } },
  bon: { pos: [-1.95, 1.55, 1.75], look: [-0.62, 1.0, 0.0], fov: 44, quer: 38, hin: [0.05, -0.12, 0.12], dauer: 3 },
  kiste: { pos: [1.55, 1.75, 0.35], look: [0.05, 1.15, -0.14], fov: 44, quer: 40, hin: [-0.1, 0, -0.03] },
  leer: { pos: [-0.7, 1.5, 2.1], look: [-0.1, 1.24, -0.1], fov: 44, quer: 42, hin: [0.06, 0, -0.16] },
  stau: { pos: [-1.75, 1.72, 1.2], look: [-0.55, 1.08, -0.08], fov: 44, quer: 40, hin: [0.08, -0.03, -0.05] },
  weg: { pos: [-1.1, 1.62, 0.75], look: [-0.38, 1.18, -0.28], fov: 42, quer: 38, hin: [0.05, 0, -0.05] },
  muenzen: { pos: [0.12, 1.6, 1.05], look: [-0.2, 1.15, -0.12], fov: 40, quer: 36, hin: [-0.04, -0.05, -0.08], dauer: 2.4 },
  mikro: { pos: [0.25, 1.4, 0.95], look: [-0.29, 1.28, -0.3], fov: 38, quer: 34, hin: [-0.04, 0, -0.08] },
  schild: { pos: [-0.55, 1.12, 2.35], look: [-0.25, 1.72, -0.3], fov: 44, quer: 40, hin: [0.06, 0.02, -0.18] },
  wartet: { pos: [-0.62, 1.45, 1.35], look: [-0.25, 1.26, -0.3], fov: 40, quer: 38, tafel: true, hin: [0.05, 0, -0.08] },
};

/** Wohin die Waren kommen, wenn sie bezahlt sind (x, über dem Tresen, z, Drehung), und wie sie sich beim Rekord stauen. */
const TUETE = { pomelo: [-1.13, 0, 0.2, 0.4], dose: [-1.105, 0, -0.06, 0.05], nudeln: [-1.4, 0, 0.27, 0.4], brot: [-1.275, 0, 0.0, 1.5], milch: [-1.41, 0, 0.03, -0.15], flasche: [-1.24, 0, 0.31, 0] };
const STAU = { milch: [-1.4, 0, 0.27, 0.3], nudeln: [-1.4, 0, 0.0, 0.1], brot: [-1.2, 0, -0.02, 0.2], pomelo: [-1.18, 0, 0.24, 0], dose: [-1.2, 0.108, -0.01, 0.5], kasten: [-0.76, 0, 0.27, 0.06], flasche: [-0.5, 0, 0.31, 0], gurke: [-1.3, 0.178, 0.25, 0.35] };
/** Wo sie auf dem Band liegen, wenn es noch nicht gelaufen ist (x, z, Drehung). */
const AUFGELEGT = {
  erst: { pomelo: [0.74, 0.04, 0], gurke: [0.92, 0.14, Math.PI / 2], dose: [1.06, 0.06, 0], nudeln: [1.12, 0.27, 0.2], brot: [1.23, 0.07, 1.5], milch: [1.33, 0.26, -0.2], kasten: [1.62, 0.15, 0] },
  dann: { milch: [0.08, 0.04, 0.2], nudeln: [0.26, 0.2, 0.3], brot: [0.42, 0.06, 1.4], pomelo: [0.6, 0.17, 0], dose: [0.78, 0.08, 0.2], kasten: [1.05, 0.15, 0], flasche: [1.32, 0.06, 0], wein: [1.5, 0.1, 0.3] },
};
/** So weit ist das Band gelaufen, wenn ein Schritt beginnt … und wie schnell es dorthin läuft (m/s). */
const BAND = { band: 0.46, stopp: 0.46, pomelo: 0.62, gurke: 0.76, makrele: 1.02, rast: 1.0, staunt: 1.24, wein: 1.4 };
const TEMPO = 0.36;
/** Beim Rekord: der Reihe nach, alle 0,3 s piept es (audio.js scanner). */
const RAST = ['milch', 'nudeln', 'brot', 'pomelo', 'dose', 'kasten'];
/** Die Reihenfolge beim Auflegen. */
const LEGT = ['pomelo', 'gurke', 'dose', 'nudeln', 'brot', 'milch', 'kasten'];
const TRENNER = [0.5, 0.88, 1.26];

// ort – was der Ort dazu gebaut hat, rahmen, adam, waren – { Name: Gruppe }, trenner, berg, einzeln (Münzen), treue, wo – je Ware, wo sie
// ist: 'fort', 'band', 'hand', 'tuete', 'stau', 'schiene', seit – und seit wann, war – wo sie dabei losfährt, gang – welche Aufstellung auf
// dem Band gilt, band – so weit ist es gelaufen, soll – und so weit soll es, spielt – er
// drückt vor und stopp, muenzAb – seit wann er schüttet, bon – so lang ist der Kassenbon, lade – so weit ist sie offen
const E = { ort: null, rahmen: null, adam: null, waren: {}, trenner: [], berg: null, einzeln: [], treue: null, wo: {}, seit: {}, war: {}, gang: 'erst', band: 0, soll: 0, spielt: false, muenzAb: null, bon: 0.09, lade: 0, beugt: 0 };
const rechts = hand(-1);
const links = hand(1);
const P = new THREE.Vector3();
const Q = new THREE.Vector3();

function bauen(rahmen) {
  E.rahmen = rahmen;
  E.adam = buildMiniAdam({ curved: true, seed: 37 });
  E.adam.setPose('drive');
  // (die Beine hängen vom Stuhl, sonst schauten die Schuhe oben aus dem Tresen)
  E.adam.legL.rotation.x = E.adam.legR.rotation.x = -0.7;
  E.waren = { ...buildWaren(), kasten: buildKasten() };
  E.trenner = buildTrenner();
  const { berg, einzeln } = buildMuenzen();
  E.treue = buildTreue();
  Object.assign(E, { berg, einzeln });
  berg.position.set(SX + 0.02, M.oben + 0.012, SZ + 0.05);
  for (const [i, t] of E.trenner.entries()) t.position.set(TRENNER[i], M.oben + 0.018, M.z - M.t / 2 + 0.055);
  rahmen.add(E.adam.root, ...Object.values(E.waren), ...E.trenner, berg, ...einzeln, E.treue);
}

function beginnt(ort) {
  Object.assign(E, { ort, wo: {}, seit: {}, war: {}, gang: 'erst', band: 0, soll: 0, spielt: false, muenzAb: null, bon: 0.09, lade: 0, beugt: 0 });
}

function endet(ort) {
  ort.ruhe();
  E.ort = null;
}

// ('curious' schaut zur Seite, auf ein Navi: hier nie)
const MIENE = {
  bereit: ['proud', 2.6], sucht: ['startled', 1.8], fragt: ['happy', 2], stopp: ['joy', 2.6], pomelo: ['startled', 2], scannt: ['happy', 1.4], gurke: ['startled', 1.8], einsortiert: ['proud', 3], makrele: ['happy', 1.2], dose: ['startled', 1.8],
  jubelt: ['joy', 2.6], fertig: ['happy', 3], treue: ['proud', 2.4], seufzt: ['sad', 2.6], rekord: ['proud', 3], rast: ['joy', 2.4], staunt: ['startled', 1.8], stau: ['startled', 2], wein: ['happy', 2], weg: ['proud', 2.4], lade: ['happy', 2.6], schuettet: ['joy', 3], herz: ['happy', 3.4],
  storno: ['startled', 2], bon: ['sad', 2.4], rechnet: ['proud', 2.4], stolz: ['proud', 2.6], sagt: ['proud', 3], ertappt: ['startled', 2.2],
};

/** Eine Ware kommt an einen anderen Platz, los: erst in so vielen Sekunden (bis dahin liegt sie auf dem Band). */
function kommt(name, wo, los = 0) {
  if (E.wo[name] === wo) return;
  const g = E.waren[name];
  E.war[name] = [g.position.x, g.position.y, g.position.z, g.rotation.y];
  E.wo[name] = wo;
  E.seit[name] = m.game.t + los;
}
const alle = (von, nach) => {
  for (const name of Object.keys(E.waren)) if (E.wo[name] === von) kommt(name, nach);
};

/** Ein Schritt beginnt. */
function schritt(s) {
  const { adam } = E;
  const { tut } = s;
  if (MIENE[tut]) adam.setMood(...MIENE[tut]);
  // (wohin das Band im letzten Schritt wollte, dort ist es jetzt)
  E.band = Math.max(E.band, E.soll);
  if (tut === 'rekord') {
    E.gang = 'dann';
    E.band = E.soll = 0;
    for (const name of Object.keys(AUFGELEGT.dann)) kommt(name, 'band');
  }
  // (was er in der Hand hatte, geht zu den bezahlten Sachen)
  if (tut === 'band') for (const name of LEGT) kommt(name, 'band');
  if (tut === 'pomelo') kommt('pomelo', 'hand');
  if (tut === 'scannt') kommt('pomelo', 'tuete');
  if (tut === 'gurke') kommt('gurke', 'hand');
  if (tut === 'einsortiert') kommt('gurke', 'schiene');
  if (tut === 'makrele') kommt('dose', 'scanner');
  if (tut === 'dose') kommt('dose', 'hand');
  if (['storno', 'rechnet', 'stolz', 'jubelt'].includes(tut)) alle('hand', 'tuete');
  if (tut === 'jubelt') for (const name of ['nudeln', 'brot', 'milch']) kommt(name, 'tuete');
  if (tut === 'staunt') kommt('flasche', 'hand');
  if (tut === 'rast') for (const [i, name] of RAST.entries()) kommt(name, 'stau', 0.02 + i * 0.3);
  if (tut === 'stau') kommt('flasche', 'stau');
  if (tut === 'wein') kommt('wein', 'hand');
  if (tut === 'weg') kommt('wein', 'fort');
}

/** Ein Punkt der Szene in Mini Adams Körper … */
function inAdam([x, y, z]) {
  E.adam.root.updateWorldMatrix(true, false);
  E.rahmen.updateWorldMatrix(true, false);
  P.set(x, y, z).applyMatrix4(E.rahmen.matrixWorld);
  E.adam.root.worldToLocal(P);
  return P;
}
/** … und einer in seinem Körper in der Szene. */
function vonAdam(x, y, z) {
  const { root } = E.adam;
  root.updateMatrix();
  return Q.set(x, y, z).applyMatrix4(root.matrix);
}

// --- Laufband, Kassenbon, Geldlade und die Waren ----------------------------------------------------------------------------
/** Eine Ware auf dem Band: x, y, z, Drehung. */
function aufBand(name) {
  const [x, z, ry] = AUFGELEGT[E.gang][name] ?? AUFGELEGT.dann[name];
  return [Math.max(M.band[0] + 0.06, x - E.band), OBEN - 0.004, z, ry];
}
/** So hält er sie: vor der Brust, die Dose zur Kamera gekippt, die Weinflasche neben dem Mund. Kippen um x, dann x, y, z in seinem Körper. */
const HAELT = { pomelo: [0, 0, 0.4, 0.23], gurke: [0, 0, 0.43, 0.24], dose: [1.15, 0, 0.43, 0.22], flasche: [0, -0.1, 0.32, 0.22], wein: [0, -0.12, 0.31, 0.22] };

function stelleWaren(tut, ts, dt) {
  const t = m.game.t;
  const ziel = BAND[tut];
  if (ziel !== undefined) {
    E.soll = ziel;
    const tempo = tut === 'rast' ? 0.62 : TEMPO;
    // (beim zweiten Mal spielt er damit: vor, stopp, vor, stopp)
    const an = tut !== 'stopp' || E.spielt && Math.sin(ts * 5.2) > 0;
    const bis = tut === 'stopp' ? ziel + (E.spielt ? 0.16 : 0) : ziel;
    if (an) E.band = Math.min(Math.max(E.band, bis), E.band + tempo * dt);
  }
  E.ort.band(E.band);
  for (const [name, g] of Object.entries(E.waren)) {
    let wo = E.wo[name] ?? 'fort';
    const seit = t - (E.seit[name] ?? 0);
    g.visible = wo !== 'fort' || (tut === 'weg' && name === 'wein' && seit < 1.75);
    g.rotation.x = 0;
    // beim Auflegen: Eine nach der anderen kommt aus der Hand des Kunden
    if (tut === 'legt' && LEGT.includes(name)) {
      const k = LEGT.indexOf(name);
      const los = 0.1 + k * 0.27;
      g.visible = ts > los;
      const [x, y, z, ry] = aufBand(name);
      const f = smoothstep(los, los + 0.26, ts);
      g.position.set(x + (KUNDE.x - 0.15 - x) * (1 - f), y + 0.2 * (1 - f) ** 1.5, z + (0.5 - z) * (1 - f));
      g.rotation.y = ry;
      continue;
    }
    if (seit < 0) {
      wo = 'band';
      E.war[name] = aufBand(name);
    }
    if (!g.visible) continue;
    if (wo === 'band') {
      const [x, y, z, ry] = aufBand(name);
      g.position.set(x, y, z);
      g.rotation.y = ry;
    } else if (wo === 'hand') {
      const [kippt, x, y, z] = HAELT[name];
      const k = smoothstep(0, 0.35, seit);
      const w = m.worldT * 1.7;
      vonAdam(x, y + 0.012 * Math.sin(w), z);
      const [wx, wy, wz, wr] = E.war[name];
      g.position.set(wx + (Q.x - wx) * k, wy + (Q.y - wy) * k + 0.06 * Math.sin(k * Math.PI), wz + (Q.z - wz) * k);
      g.rotation.set(kippt * k, wr * (1 - k) + 0.16 * Math.sin(w) * k, 0);
      // (staunt: noch einmal über den Scanner, und es piept wieder)
      if (tut === 'staunt') g.position.y -= 0.05 * Math.abs(Math.sin(ts * 8)) * (1 - smoothstep(0.5, 0.7, ts));
    } else if (wo === 'scanner') {
      const k = smoothstep(0.05, 0.75, seit);
      const [wx, , wz, wr] = E.war[name];
      g.position.set(wx + (SX - 0.1 - wx) * k, OBEN + 0.05 * Math.sin(Math.min(1, k * 1.2) * Math.PI) + 0.014, wz + (SZ - wz) * smoothstep(0, 0.35, seit));
      g.rotation.y = wr;
    } else if (wo === 'schiene') {
      const k = smoothstep(0.15, 0.7, seit);
      const [wx, wy, wz] = E.war[name];
      g.position.set(wx + (0.12 - wx) * k, wy + (M.oben + 0.018 - wy) * k + 0.05 * Math.sin(k * Math.PI), wz + (M.z - M.t / 2 + 0.055 - wz) * k);
      g.rotation.y = 0;
    } else if (wo === 'fort') {
      // unter den Tresen
      const k = smoothstep(0.35, 1.7, seit);
      const [wx, wy, wz] = E.war[name];
      g.position.set(wx - 0.2 * k, wy + 0.05 * Math.sin(k * Math.PI) - 0.42 * k * k, wz - 0.12 * k);
    } else {
      // über den Scanner, am Bildschirm vorbei und dorthin, wo es liegen bleibt
      const [zx, zy, zz, zr] = (wo === 'stau' ? STAU : TUETE)[name];
      const [wx, wy, wz, wr] = E.war[name];
      const dauer = wo === 'stau' ? 0.55 : 0.95;
      const a = smoothstep(0, dauer * 0.4, seit);
      const b = smoothstep(dauer * 0.35, dauer, seit);
      const [mx, my, mz] = [SX - 0.12, OBEN + 0.03, 0.12];
      const [ex, ey, ez] = [zx, OBEN + zy, zz];
      const [px, py, pz] = [wx + (mx - wx) * a, wy + (my - wy) * a, wz + (mz - wz) * a];
      // (erst nach vorn, dann nach links: sonst führe es durch die Kasse)
      g.position.set(px + (ex - px) * b, py + (ey - py) * b + 0.13 * zy * 6 * Math.sin(b * Math.PI), pz + (ez - pz) * smoothstep(dauer * 0.25, dauer * 0.8, seit) + 0.14 * Math.sin(b * Math.PI));
      g.rotation.y = wr + (zr - wr) * Math.max(a * 0.3, b);
    }
  }
  // Kassenbon: Beim Storno will er nicht mehr aufhören
  const bis = { bon: 2.35, jubelt: 0.34, scannt: 0.12, makrele: 0.14, rast: 0.3 }[tut];
  if (bis) E.bon = Math.max(E.bon, Math.min(bis, E.bon + dt * (tut === 'bon' ? 0.72 : 0.5)));
  E.ort.bon(E.bon);
  E.lade += ((tut === 'lade' || tut === 'schuettet' ? 1 : tut === 'jubelt' ? smoothstep(0, 0.2, ts) : 0) - E.lade) * (1 - Math.exp(-dt * 9));
  E.ort.lade(E.lade);
  E.ort.pause(tut === 'pause');
  muenzen(tut, ts);
  E.treue.visible = tut === 'treue';
}

function muenzen(tut, ts) {
  const { berg, einzeln } = E;
  if (tut === 'schuettet') E.muenzAb ??= m.game.t;
  const f = E.muenzAb === null ? 0 : m.game.t - E.muenzAb;
  berg.visible = f > 0.35;
  berg.scale.setScalar(0.3 + 0.7 * smoothstep(0.3, 2.6, f));
  for (const [i, c] of einzeln.entries()) {
    // eine nach der anderen aus der Hand auf den Berg
    const p = f * 1.9 - i / einzeln.length;
    c.visible = tut === 'schuettet' && p > 0 && f < 2.9;
    if (!c.visible) continue;
    const k = p % 1;
    c.position.set(berg.position.x + 0.05 * Math.sin(i * 2.4) * (0.4 + k), berg.position.y + 0.05 + 0.2 * (1 - k * k), berg.position.z + 0.05 * Math.cos(i * 2.4) * (0.4 + k) - 0.03 * (1 - k));
    c.rotation.set(i + ts * 11, 0, i * 1.3 + ts * 7);
  }
}

// --- Kunde -----------------------------------------------------------------------------------------------------------------
/** Eine Hand des Kunden (seite 1 links, −1 rechts) geht zu einem Punkt der Szene. */
function kundeGreift(h, K, seite, [x, y, z], w) {
  const [dx, dz] = [x - KUNDE.x, z - KUNDE.z];
  const [s, c] = [Math.sin(KUNDE.ry), Math.cos(KUNDE.ry)];
  const a = [(seite * (dx * c - dz * s) - K.schulterX) / K.arm, (y - M.boden - K.yS) / K.arm, (dx * s + dz * c) / K.arm];
  const l = Math.max(1, Math.hypot(...a) / 0.96);
  HA.hand(h, seite, a[0] / l, a[1] / l, a[2] / l, 0.7, -0.75, -0.2, w);
}

function kunde(R, tut, ts) {
  const { er } = E.ort;
  const redet = redetGerade(R, 'kunde');
  const { K } = er;
  er.spiele((h, t) => {
    // (er schaut Mini Adam an, der sitzt tiefer)
    h[H.kx] += 0.16;
    if (tut === 'legt') {
      const k = clamp((ts - 0.05) / 0.27, 0, LEGT.length - 0.01);
      const [x, , z] = aufBand(LEGT[Math.floor(k)]);
      const hin = Math.sin((k % 1) * Math.PI);
      kundeGreift(h, K, Math.floor(k) % 2 ? 1 : -1, [x, M.oben + 0.16 + 0.12 * (1 - hin), z + 0.14 * (1 - hin)], smoothstep(0, 0.2, ts) * (1 - smoothstep(1.95, 2.2, ts)));
      h[H.rx] += 0.2;
      h[H.kx] += 0.2;
    } else if (tut === 'jubelt') HA.jubeln(h, t, smoothstep(0.2, 0.6, ts) * (1 - smoothstep(2.6, 3.2, ts)), 3);
    else if (tut === 'ueberlegt') {
      // Hand ans Kinn, Blick nach oben
      const w = smoothstep(0, 0.4, ts);
      HA.hand(h, -1, -0.28, 0.12 + 0.02 * Math.sin(t * 6), 0.42, 0.7, -0.8, 0.1, w);
      h[H.kx] -= 0.42 * w;
      h[H.kz] += 0.12 * Math.sin(t * 2) * w;
    } else if (tut === 'schuettet') {
      // so klein hatte er es nicht gemeint
      const w = smoothstep(0.5, 0.9, ts);
      for (const s of [1, -1]) HA.hand(h, s, 0.34, -0.12 + 0.03 * Math.sin(t * 3), 0.5, 0.8, -0.7, -0.2, w);
      h[H.kx] += 0.14;
    } else if (tut === 'pause') h[H.ky] += 0.75 * Math.sin(ts * 1.7);
    else if (tut === 'fertig' || tut === 'treue') HA.klatschen(h, t, 0.9 * smoothstep(0, 0.3, ts) * (1 - smoothstep(1.8, 2.3, ts)), 2);
    HA.reden(h, t, redet, 9, false);
    if (tut === 'pomelo' && redet) h[H.kz] += 0.12 * redet;
  });
}

// --- Mini Adam -------------------------------------------------------------------------------------------------------
/** So breit sind die Waren (halb): Dort liegen seine Hände an. */
const HALB = { pomelo: 0.1, gurke: 0.125, dose: 0.095, flasche: 0.048, wein: 0.05 };

function adamTut(R, tut, ts, dt) {
  const { adam, treue } = E;
  const s = R.schritt;
  const t = m.worldT;
  const redet = redetGerade(R, 'adam');
  const w = t * 4.4;
  const waehlt = R.phase === 'wahl';
  adam.root.visible = tut !== 'pause';
  // Er beugt sich vor, wenn er etwas greift, ins Mikrofon spricht oder zählt
  const beugt = { scannt: 0.2, makrele: 0.2, rast: 0.22, einsortiert: 0.16, schuettet: 0.16, rechnet: 0.18, sagt: 0.06, seufzt: 0.16, jubelt: -0.02, stolz: -0.04, bereit: 0, rekord: 0, herz: 0 }[tut] ?? SITZT.beugt;
  E.beugt += (beugt - E.beugt) * (1 - Math.exp(-dt * 7));
  adam.root.position.set(SITZT.x, SITZT.y, SITZT.z);
  adam.root.rotation.set(E.beugt, 0, tut === 'rechnet' ? -0.08 : 0);

  // Ruhig liegen beide Hände an der Kante des Tresens, die eine redet mit
  const auf = redet * Math.max(0, Math.sin(w));
  greift(rechts, -0.16, 0.31 + 0.13 * auf, 0.17 + 0.04 * auf, 0, -1 + 1.4 * auf, 0.5);
  greift(links, 0.16, 0.31, 0.17, 0, -1, 0.5);
  const kam = (x, y, z) => {
    const p = inAdam(kameraOrt(R));
    return [p.x - x, p.y - y, p.z - z];
  };
  const haelt = Object.keys(E.waren).find((n) => E.wo[n] === 'hand');
  if (haelt) {
    const g = E.waren[haelt];
    const k = smoothstep(0, 0.3, m.game.t - E.seit[haelt]);
    const p = inAdam([g.position.x, g.position.y + WAREN[haelt] * (haelt === 'dose' ? 0 : 1), g.position.z]);
    const [x, y, z] = [clamp(p.x, -0.14, 0.14), p.y, Math.min(p.z, 0.25)];
    greiftZu(rechts, k, x - HALB[haelt], y, z - 0.01, 1, 0.15, 0.25);
    // (eine Flasche hält er mit einer Hand neben sich)
    if (HAELT[haelt][1] === 0) greiftZu(links, k, x + HALB[haelt], y, z - 0.01, -1, 0.15, 0.25);
  } else if (tut === 'scannt' || tut === 'makrele') {
    const g = E.waren[tut === 'scannt' ? 'pomelo' : 'dose'];
    const p = inAdam([g.position.x, g.position.y + 0.07, g.position.z]);
    const k = 1 - smoothstep(0.75, 1.05, ts);
    greiftZu(p.x > 0 ? links : rechts, k, clamp(p.x + (p.x > 0 ? 0.09 : -0.09), -0.3, 0.3), Math.max(0.33, p.y), Math.min(0.24, p.z), p.x > 0 ? -1 : 1, -0.3, 0.3);
  } else if (tut === 'rast') {
    // beide Hände wischen über den Scanner
    const a = Math.sin((ts / 0.3) * Math.PI);
    greift(rechts, -0.06 - 0.17 * a, 0.36, 0.22, 0.6, -0.8, 0.2);
    greift(links, 0.08 + 0.17 * a, 0.36, 0.22, -0.6, -0.8, 0.2);
  } else if (tut === 'einsortiert') {
    const g = E.waren.gurke;
    const p = inAdam([g.position.x, g.position.y + 0.05, g.position.z]);
    greiftZu(links, 1 - smoothstep(1.4, 1.9, ts), clamp(p.x + 0.02, 0.1, 0.36), p.y, clamp(p.z, 0.05, 0.24), -0.2, -1, 0.2);
  } else if (tut === 'treue') {
    greift(rechts, -0.085, 0.42 + 0.012 * Math.sin(w), 0.22, 1, 0.1, 0.4);
    greift(links, 0.085, 0.42 + 0.012 * Math.sin(w), 0.22, -1, 0.1, 0.4);
    const p = vonAdam(0, 0.42 + 0.012 * Math.sin(w), 0.235);
    treue.position.copy(p);
    treue.rotation.set(-0.12, 0.12 * Math.sin(w * 0.4), 0);
  } else if (tut === 'schuettet') {
    greift(rechts, -0.03 + 0.03 * Math.sin(t * 7), 0.56, 0.23, 0.3, -1, 0.3);
    greift(links, 0.09 + 0.03 * Math.sin(t * 7 + 2), 0.55, 0.22, -0.3, -1, 0.3);
  } else if (tut === 'rechnet') {
    // er tippt die Reihen ab
    greift(links, 0.3, 0.47 + 0.035 * Math.abs(Math.sin(w * 1.2)), 0.1 + 0.05 * Math.sin(w * 0.6), 0.2, -1, 0.2);
  } else if (tut === 'sagt' || tut === 'ertappt' || tut === 'mikro') {
    // die rechte Hand am Schwanenhals, beim Ertapptwerden lässt sie los
    const p = inAdam([MIKRO.kopf[0] - 0.03, MIKRO.kopf[1] - 0.06, MIKRO.kopf[2]]);
    greiftZu(rechts, tut === 'ertappt' ? 1 - smoothstep(0, 0.3, ts) : 1, p.x, p.y, p.z, 0.8, 0.2, 0.3);
  } else if (tut === 'herz') {
    const k = smoothstep(0, 0.5, ts);
    greiftZu(rechts, k, 0.02, 0.41, 0.2, 0.2, 0, -1);
  } else if (tut === 'stolz' || tut === 'rekord' || tut === 'bereit') {
    // eine Hand geht hoch: Daumen hoch gibt es bei ihm nicht, die Hand schon
    const k = smoothstep(0.1, 0.5, ts);
    greiftZu(rechts, k, -0.25, 0.6 + 0.02 * Math.sin(w), 0.13, ...kam(-0.25, 0.6, 0.13));
  } else if (tut === 'fragt' || tut === 'storno' || tut === 'lade') {
    greiftZu(rechts, 1, -0.24, 0.43 + 0.05 * auf, 0.14, 0.2, 0.7, 0.7);
    greiftZu(links, 1, 0.24, 0.43 + 0.04 * redet * Math.max(0, Math.sin(w + 1)), 0.14, -0.2, 0.7, 0.7);
  } else if (tut === 'jubelt') {
    // beide Arme hoch
    const k = smoothstep(0, 0.25, ts) * (1 - smoothstep(2.6, 3.1, ts));
    const h = 0.03 * Math.sin(t * 9);
    greiftZu(rechts, k, -0.3, 0.7 + h, 0.08, 0.2, 0, 1);
    greiftZu(links, k, 0.3, 0.7 - h, 0.08, -0.2, 0, 1);
  }
  const reach = Object.assign(rechts, { k: 1 });
  const reach2 = Object.assign(links, { k: 1 });

  // Blick: in die Kamera, wenn er mit den Zuschauern redet, sonst zum Kunden oder dorthin, wo etwas geschieht
  let ziel = [KUNDE.x, 1.62, KUNDE.z];
  if (R.phase === 'aus') ziel = [-1, 1.3, 5];
  else if (waehlt) ziel = Math.sin(t * 1.1) > -0.2 ? KASSE_SHOTS.wartet.pos : ziel;
  else if (s?.zu === 'chat' || tut === 'sagt' || tut === 'rekord') ziel = KASSE_SHOTS[s.bild].pos;
  else if (haelt && Math.sin(t * 1.3) > 0.2) ziel = E.waren[haelt].position.toArray();
  else if (['scannt', 'makrele', 'rast', 'schuettet'].includes(tut)) ziel = [SX, M.oben, SZ + 0.05];
  else if (tut === 'einsortiert') ziel = ts < 1.6 ? [0.15, M.oben, -0.1] : ziel;
  else if (tut === 'bon') ziel = [-0.9, M.oben + 0.1, 0.2];
  else if (tut === 'rechnet') ziel = E.waren.kasten.position.toArray();
  else if (tut === 'weg') ziel = [-0.45, 0.9, -0.2];
  const p = inAdam(ziel);
  adam.lookAt([p.x, p.y, p.z], 0.3);
  adam.animate(t, { reach, reach2, talk: redet > 0 ? 1 : 0 });
  if (tut === 'seufzt') adam.head.rotation.x += 0.1 * smoothstep(0, 0.6, ts) * (1 - redet * 0.6);
}

// --- Bild --------------------------------------------------------------------------------------------------------------
const amMikro = (R) => R.frage === KASSE_BESUCH.wahlen.durchsage;
const bild = (R) => (R.phase === 'aus' ? 'totale' : R.phase === 'wahl' ? 'wartet' : R.schritt?.bild);
const kameraOrt = (R) => KASSE_SHOTS[bild(R) ?? 'adam'].pos;

function zeichne(R, { dt, probe }) {
  const tut = R.phase === 'aus' ? 'bereit' : R.phase === 'wahl' ? (amMikro(R) ? 'mikro' : 'dose') : tutJetzt(R) ?? 'bereit';
  const ts = R.phase === 'aus' ? 0 : seitJetzt(R);
  E.spielt = tut === 'stopp' && !!R.schritt.ton;
  stelleWaren(tut, ts, dt);
  kunde(R, tut, ts);
  adamTut(R, tut, ts, dt);
  if (!probe) return;
  for (const o of [...Object.values(E.waren), E.berg, ...E.einzeln, E.treue]) o.visible = true;
  E.ort.probe();
}

/** Was außer den Leuten weich hinübergeht (hinueber.js): Die Dose hält er zur Kamera gekippt, in der Tüte liegt sie gerade. */
const dinge = () => Object.values(E.waren);

/** Diese Szene für erlebnis.js. */
export const KASSE_SZENE = { name: 'Kasse 2: Besuch', shots: KASSE_SHOTS, licht: AN_DER_KASSE, bauen, beginnt, endet, schritt, bild, zeichne, dinge, frei: [-0.6, 2.8, 4.6] };
