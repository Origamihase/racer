// Stehende Fahrzeuge eines Orts: am Straßenrand, auf Parkplätzen, an Ladesäulen, in den Wartespuren der Terminals.
//
// Der Eigentümer nach einer Testfahrt mit den neuen Wagen des Verkehrs (23.12.2026): „Parkende Wagen sollen bitte auch
// verschöndert werden.“ Bis dahin hatten sie eine eigene, gröbere Form, auf Spielzeugmaße gestaucht und matt wie eine
// Hauswand, dabei fährt man in zwei Metern Abstand an ihnen vorbei. Jetzt sind es dieselben Wagen, die auch fahren: die
// Netze, der Lack, die Scheiben, die Kennzeichen, Aufkleber und Tafeln aus models/vehicles.js. Nur sitzt niemand darin,
// und kein Licht ist an (models/fernform.js LAMPE_AUS).
//
// Welche Fahrzeuge zu einem Baustein gehören, sagt er in info.wagen (street.js, rest.js, terminal.js, lafamila.js), der Ort
// sammelt sie ein (city.js). Hier werden daraus wenige Netze, die nicht in den Ortsstücken stecken:
// - nah: Die paar Wagen vor dem Auge, die man gleich passiert, zeigen die volle Form des Verkehrs, je einer ein Aufruf.
// - bild und rest: Die mittlere Form. Alle Wagen liegen in einem Netz, jeder hat ein festes Stück seines Index, das an oder
//   aus ist. bild zeichnet das Hauptbild (dort fehlen die nahen), rest alles andere (Spiegel, Facecam, Fotos).
// - fern: ebenso die Fernform.
// - schatten: die Hülle der Fernform aller Wagen, nur für die beiden Schattenkarten.
// - schrift: Kennzeichen, Aufkleber und Tafeln vom Blatt der Folien (models/aufschriften.js), im Ausland in der Landessprache.
import * as THREE from 'three';
import { CURVE_FUSS } from '../../curve.js';
import { CAR_TYPES } from '../../models/autotypen.js';
import { lkwNetz, pkwNetz } from '../../models/autobau.js';
import { folien, fremdeFolien } from '../../models/aufschriften.js';
import { aufkleberNetz, tafelNetz } from '../../models/schriftflaechen.js';
import { SPALTEN, INSASSEN_SPALTEN, fernMuster, standMaterial, standV } from '../../models/fernform.js';
import { KLEBER, fernZoom, kleberPasst } from '../../models/vehicles.js';
import { AUFKLEBER, KENNZEICHEN, TRANSPORTER, WOHNMOBILE } from '../../data-aufschriften.js';
import { ohneWurf, shuffle } from '../../util.js';
import { FAR_LAYER } from '../farshadow.js';
import { rng } from './citycore.js';
import { hashKey } from './ortsprofil.js';
import { STREET } from './layout.js';
import { aehnlich } from './parkreihe.js';

/**
 * Welche Form ein Wagen zeigt, nach seinem Abstand vom Auge (m, mit dem Zoom der Kamera weiter: models/vehicles.js
 * fernZoom): bis nah die volle, höchstens plaetze zugleich und nur, wer nicht weiter als hinten hinter dem Auge steht; bis
 * mittel die mittlere, hinter dem Auge (dort zeigt ihn nur der kleine Rückspiegel) bis spiegel; dahinter die Fernform.
 * band: Im Bereich (1 ± band) mal der Schwelle bleibt die Form, wie sie ist.
 * An den Straßen der 427 Orte stehen so nah höchstens 7 Wagen vor dem Auge (tools/standwagen-test.mjs), in den Wartespuren
 * eines Terminals mehr.
 */
export const STAND = { nah: 28, plaetze: 8, hinten: 4, mittel: 100, spiegel: 40, band: 0.06 };
// So weit (m) reicht, was ein Durchgang zeichnet, über die Ebene durch das Auge zurück: Ein Wagen dahinter kann nicht im
// Bild sein (im Rückspiegel: davor)
const UEBER = 8;

/**
 * Netze eines Fahrzeugs im Verkehr; typ: Schlüssel aus models/autotypen.js oder 'lkw' (Sattelzug ohne Plane). Fast immer
 * gibt es sie schon (vehicles.js prewarmVehicles).
 */
const netzVon = (typ) => ohneWurf(() => (typ === 'lkw' ? lkwNetz() : pkwNetz(typ, CAR_TYPES[typ])));

// ---------------------------------------------------------------------------
// Die Formen, einmal je Typ

/**
 * Index des Netzes geo ohne die Leute im Wagen (sie sind auf die Scheiben gesetzt, models/gesicht.js insassen; Sitze und
 * Lenkrad bleiben), zuerst die Hülle: { I, huelle }.
 */
function ohneLeute(geo) {
  const { uv } = geo.attributes;
  const alle = geo.index.array;
  const I = [];
  let huelle = null;
  for (let t = 0; t < alle.length; t += 3) {
    if (t === geo.userData.huelle) huelle = I.length;
    if (INSASSEN_SPALTEN.has(Math.floor(uv.getX(alle[t]) * SPALTEN))) continue;
    I.push(alle[t], alle[t + 1], alle[t + 2]);
  }
  return { I, huelle: huelle ?? I.length };
}

/**
 * Eine Form kompakt, für das Verschmelzen: P, N je drei Zahlen, U Spalte der Palette, L Lage und Schatten je Ecke (der
 * Schatten im Radhaus, den sonst der Shader rechnet, ist schon darin: Die Räder stehen), I der Index. nurHuelle: nur, was
 * Schatten wirft, davon nur die Orte.
 */
function kompakt(geo, nurHuelle = false) {
  const { I, huelle } = ohneLeute(geo);
  if (nurHuelle) I.length = huelle;
  const { position, normal, uv, lage } = geo.attributes;
  const neu = new Int32Array(position.count).fill(-1);
  const alt = [];
  const J = Uint16Array.from(I, (i) => {
    if (neu[i] < 0) neu[i] = alt.push(i) - 1;
    return neu[i];
  });
  const n = alt.length;
  const f = { n, I: J, P: new Float32Array(n * 3) };
  alt.forEach((i, k) => f.P.set([position.getX(i), position.getY(i), position.getZ(i)], k * 3));
  if (nurHuelle) return f;
  f.N = new Float32Array(n * 3);
  f.U = new Uint16Array(n);
  f.L = new Uint16Array(n * 2);
  alt.forEach((i, k) => {
    f.N.set([normal.getX(i), normal.getY(i), normal.getZ(i)], k * 3);
    f.U[k] = Math.round(uv.getX(i) * 65535);
    // (fernform.js mitLage: Ecken eines Rads, w die Höhe seiner Achse, sind oben im Radhaus dunkler)
    const w = lage.getW(i);
    const rad = w > 0 ? 0.35 * Math.min(1, Math.max(0, (position.getY(i) / w - 1) * 1.1)) : 0;
    f.L[k * 2] = THREE.DataUtils.toHalfFloat(lage.getX(i));
    f.L[k * 2 + 1] = THREE.DataUtils.toHalfFloat(Math.max(lage.getY(i), rad));
  });
  return f;
}

/** Flächen mit eigener Schrift, kompakt wie die Formen: UV im Feld des Blatts (0 … 1) statt der Spalte. */
function flaeche(geo) {
  const { position, normal, uv } = geo.attributes;
  return { n: position.count, I: geo.index.array, P: position.array, N: normal.array, UV: uv.array };
}

const FORMEN = new Map();
/** Alles, was ein Typ braucht; jede Form entsteht beim ersten Zugriff und bleibt. */
function formen(typ) {
  let f = FORMEN.get(typ);
  if (f) return f;
  const netz = netzVon(typ);
  const einmal = {};
  const lies = (name, bau) => (einmal[name] ??= ohneWurf(bau));
  f = {
    /**
     * Volle Form für das einzelne Netz eines nahen Wagens: die Ecken teilt sie sich mit dem Verkehr. (Sie gehört allen
     * Orten, release lässt sie stehen: kein userData.merged.)
     */
    nah: () => lies('nah', () => {
      const g = new THREE.BufferGeometry();
      for (const a of ['position', 'normal', 'uv', 'lage']) g.setAttribute(a, netz.geo.attributes[a]);
      g.setIndex(ohneLeute(netz.geo).I);
      g.boundingSphere = netz.geo.boundingSphere.clone();
      g.boundingSphere.radius += 14; // (der Shader biegt die Welt, city.js BEND_PAD)
      return g;
    }),
    mitte: () => lies('mitte', () => kompakt(netz.mitte)),
    fern: () => lies('fern', () => kompakt(netz.fern)),
    huelle: () => lies('huelle', () => kompakt(netz.fern, true)),
    tafeln: () => lies('tafeln', () => flaeche(netz.plate)),
    kleber: () => lies('kleber', () => flaeche(aufkleberNetz(netz.K))),
    firma: () => lies('firma', () => flaeche(tafelNetz(netz.K, typ))),
  };
  FORMEN.set(typ, f);
  return f;
}
/** Eine Form eines Typs, wie sie im Ort steht ('nah': Geometrie, 'mitte', 'fern' und 'huelle': siehe kompakt), für Prüfstände. */
export const standForm = (typ, form) => formen(typ)[form]();

// ---------------------------------------------------------------------------
// Aufschriften

/**
 * Kennzeichen, Aufkleber und Firmen für die Wagen ws, fest je Ort: Jede Liste kommt gemischt einmal dran, bevor sich etwas
 * wiederholt (wie im Verkehr, models/vehicles.js neuBeschriften). Was ein Wagen schon mitbringt, bleibt. fremd: Der Ort spricht
 * kein Deutsch.
 */
function beschriften(ws, ort, fremd) {
  const rnd = rng(hashKey('Stehende Wagen ' + ort));
  const reihum = (liste) => {
    const l = shuffle([...liste], rnd);
    let k = 0;
    // (der nächste, der passt; wer nicht passt, bleibt für den übernächsten liegen)
    return (passt = () => true) => {
      for (let i = 0; i < l.length; i++) {
        const j = (k + i) % l.length;
        if (!passt(l[j])) continue;
        [l[j], l[k % l.length]] = [l[k % l.length], l[j]];
        return l[k++ % l.length];
      }
      return null;
    };
  };
  const [platte, aufkleber, firma, spruch] = [KENNZEICHEN, AUFKLEBER, TRANSPORTER, WOHNMOBILE].map(reihum);
  // (ein Transporter in der Farbe seiner Firma sieht den Wagen vor und hinter ihm nicht ähnlich)
  const passtZu = (w) => {
    const neben = ws.filter((q) => q.typ !== 'transporter' && Math.abs(q.x - w.x) < 1.5 && Math.abs(q.u - w.u) < 12);
    return (t) => !neben.some((q) => aehnlich(q.farbe, t.lack));
  };
  for (const w of ws) {
    if (w.typ === 'transporter') w.tafel ??= firma(passtZu(w)) ?? firma();
    if (w.typ === 'wohnmobil') w.tafel ??= spruch();
    if (w.tafel?.lack !== undefined) w.farbe = w.tafel.lack;
    w.platte ??= w.tafel?.platte ?? platte().t;
    if (w.typ === 'lkw' || w.tafel) continue;
    const mit = rnd() < KLEBER.anteil;
    if (w.aufkleber === undefined) w.aufkleber = mit ? aufkleber((a) => !(fremd && a.nurDeutsch) && kleberPasst(a, w.farbe, w.platte)) : null;
  }
}

// ---------------------------------------------------------------------------
// Netze

/** Das Netz g gehört diesem Ort (citycore.js release gibt es frei), Hüllkugel um alle Wagen ws. */
function umgreife(g, ws, pad) {
  const box = new THREE.Box3();
  const p = new THREE.Vector3();
  for (const w of ws) box.expandByPoint(p.set(w.x, w.y, w.z)).expandByPoint(p.set(w.x, w.y + 4, w.z));
  g.boundingBox = box.expandByVector(p.set(9, 0.5, 9));
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  g.boundingSphere.radius += pad;
  g.userData.merged = true;
  return g;
}

/** Ecken vieler Wagen in einem Satz Felder: je Ecke 36 Byte (Ort, Normale, Palette, Lage, Fuß des Wagens für curve.js). */
class Ecken {
  constructor(n, { orte = false, uv = false } = {}) {
    this.P = new Float32Array(n * 3);
    this.F = new Float32Array(n * 2);
    if (!orte) {
      this.N = new Int8Array(n * 4);
      this.U = new Uint16Array(n * 2);
      if (!uv) this.L = new Uint16Array(n * 4);
    }
  }

  /** Form f des Wagens w ab Ecke v. uv(k): Textur-Koordinate der Ecke k ([u, v], ohne: Spalte und Zeile der Palette). */
  setze(f, w, v, uv = null) {
    const { P, N, U, L, F } = this;
    const { c, s, x, y, z } = w;
    for (let k = 0; k < f.n; k++, v++) {
      const [px, py, pz] = [f.P[k * 3], f.P[k * 3 + 1], f.P[k * 3 + 2]];
      P[v * 3] = x + px * c + pz * s;
      P[v * 3 + 1] = y + py;
      P[v * 3 + 2] = z - px * s + pz * c;
      F[v * 2] = CURVE_FUSS + x;
      F[v * 2 + 1] = z;
      if (!N) continue;
      const [nx, ny, nz] = [f.N[k * 3], f.N[k * 3 + 1], f.N[k * 3 + 2]];
      N[v * 4] = Math.round((nx * c + nz * s) * 127);
      N[v * 4 + 1] = Math.round(ny * 127);
      N[v * 4 + 2] = Math.round((nz * c - nx * s) * 127);
      if (uv) {
        const [a, b] = uv(k);
        U[v * 2] = Math.round(a * 65535);
        U[v * 2 + 1] = Math.round(b * 65535);
      } else {
        U[v * 2] = f.U[k];
        U[v * 2 + 1] = w.zeile;
        L[v * 4] = f.L[k * 2];
        L[v * 4 + 1] = f.L[k * 2 + 1];
      }
    }
  }

  attribute() {
    const a = { position: new THREE.BufferAttribute(this.P, 3), cwFussA: new THREE.BufferAttribute(this.F, 2) };
    if (this.N) {
      a.normal = new THREE.BufferAttribute(this.N, 4, true);
      a.uv = new THREE.BufferAttribute(this.U, 2, true);
    }
    if (this.L) a.lage = new THREE.Float16BufferAttribute(this.L, 4);
    return a;
  }
}

/**
 * Ein Netz über den Ecken attr, in dem jedes Stück { w, I, v } (Wagen, Index seiner Form, ihre erste Ecke) für sich an oder
 * aus ist: Aus heißt, seine Dreiecke fallen auf einen Punkt. Die Stücke liegen in der Reihenfolge der Straße; was ein
 * Durchgang zeichnet, ist darum ein Stück am Stück: der Bereich vor dem Auge (Bild), der dahinter (Spiegel) oder alles.
 */
class Reihe {
  constructor(name, attr, stoff, stuecke, { immer = false } = {}) {
    this.stuecke = stuecke;
    this.ab = new Uint32Array(stuecke.length + 1);
    stuecke.forEach(({ I }, i) => {
      this.ab[i + 1] = this.ab[i] + I.length;
    });
    this.index = new THREE.BufferAttribute(new Uint32Array(this.ab[stuecke.length]), 1);
    if (!immer) this.index.setUsage(THREE.DynamicDrawUsage);
    this.an = new Uint8Array(stuecke.length);
    this.g = new THREE.BufferGeometry();
    for (const [n, a] of Object.entries(attr)) this.g.setAttribute(n, a);
    this.g.setIndex(this.index);
    this.mesh = new THREE.Mesh(this.g, stoff);
    this.mesh.name = name;
    /** Anfang und Ende im Index je Durchgang. */
    this.bereich = { bild: [0, 0], spiegel: [0, 0], alles: [0, 0] };
  }

  /** Stück i an oder aus. */
  schalte(i, an) {
    if (this.an[i] === (an ? 1 : 0)) return;
    this.an[i] = an ? 1 : 0;
    const { I, v } = this.stuecke[i];
    const J = this.index.array;
    const o = this.ab[i];
    if (an) for (let k = 0; k < I.length; k++) J[o + k] = I[k] + v;
    else J.fill(0, o, o + I.length);
    const u = this.index.updateRanges;
    // (viele auf einmal, nach einem Schnitt: alles in einem Rutsch hinüber)
    if (u.length >= 8) {
      this.index.clearUpdateRanges();
      this.index.addUpdateRange(0, J.length);
    } else if (!(u.length === 1 && u[0].count === J.length)) this.index.addUpdateRange(o, I.length);
    this.index.needsUpdate = true;
  }

  /** Die Bereiche nach dem, was an ist und wo es vom Auge aus steht (w.vorn: m in Blickrichtung). */
  bereiche() {
    const { bild, spiegel, alles } = this.bereich;
    for (const b of [bild, spiegel, alles]) {
      b[0] = Infinity;
      b[1] = 0;
    }
    const dazu = (b, i) => {
      if (this.ab[i] < b[0]) b[0] = this.ab[i];
      b[1] = this.ab[i + 1];
    };
    for (let i = 0; i < this.stuecke.length; i++) {
      if (!this.an[i]) continue;
      const { vorn } = this.stuecke[i].w;
      dazu(alles, i);
      if (vorn > -UEBER) dazu(bild, i);
      if (vorn < UEBER) dazu(spiegel, i);
    }
  }

  /** Nur zeichnen, was der Durchgang d braucht ('bild', 'spiegel', 'alles' oder null: nichts). */
  zeige(d) {
    const [a, b] = d ? this.bereich[d] : [0, 0];
    this.g.setDrawRange(b > a ? a : 0, Math.max(0, b - a));
  }
}

/** Material aller Aufschriften: das ganze Blatt der Folien, sonst wie die Folien des Verkehrs (dasselbe Programm). */
const schriftStoff = () => folien().ganz;

/**
 * Für das Vorwärmen beim Laden (main/aufwaermen.js): je ein winziges Dreieck mit den Materialien der Wagen und ihrer
 * Aufschriften. Auf stehende Wagen fallen die Schatten der Häuser und Bäume, auf fahrende nicht: eigene Programme, die
 * sonst erst im ersten Ort entstünden. Die Materialien bleiben. In ohneWurf aufrufen.
 */
export function standMuster() {
  const group = fernMuster();
  const schrift = group.clone();
  group.material = standMaterial();
  schrift.material = schriftStoff();
  group.add(schrift);
  for (const m of [group, schrift]) {
    m.receiveShadow = true;
    m.frustumCulled = false;
  }
  return group;
}

const NAH_STOFF = new Map();
/** Material eines einzelnen Wagens in dieser Farbe. */
function nahStoff(farbe) {
  let m = NAH_STOFF.get(farbe);
  if (!m) NAH_STOFF.set(farbe, (m = ohneWurf(() => standMaterial(farbe))));
  return m;
}

/**
 * Alle stehenden Fahrzeuge eines Orts. liste: [{ typ, x, y, z, ry, farbe }] im Rahmen des Orts (Front des Wagens −z, wie im
 * Verkehr), dazu nach Wunsch platte, aufkleber und tafel (Einträge aus data-aufschriften.js). ort: Danach verteilen sich
 * die Aufschriften, sprache: In ihr stehen sie da ('de', 'fr' …). pad: So viel größer sind die Hüllkugeln (city.js BEND_PAD). Ergebnis: { group, fern, nah }, zwei
 * Arbeiten in Teilen (xxl/raten.js): Nach fern steht der Ort da, wie man ihn von weitem sieht, nah holt die mittlere und
 * die volle Form dazu. Danach stellt group.userData.update(t, carU, auge) in jedem Bild die Formen ein (auge: siehe
 * xxl/towns.js augeIn; carU null: kein Wagen, dann zeigen alle die mittlere Form).
 */
export function standwagen(liste, { pad = 14, ort = '', sprache = 'de', carU = null } = {}) {
  const ws = liste.map((w) => ({ ...w, u: -w.z, c: Math.cos(w.ry), s: Math.sin(w.ry), zeile: 0, stufe: 2, platz: -1, vorn: 0, d: Infinity }))
    .sort((a, b) => a.u - b.u || a.x - b.x);
  beschriften(ws, ort, sprache !== 'de');
  // (die Zeile der Palette zu seiner Farbe; die erste baut die Palette)
  ohneWurf(() => {
    for (const w of ws) w.zeile = Math.round(standV(w.farbe) * 65535);
  });
  const n = ws.length;
  const group = ohneWurf(() => new THREE.Group());
  group.name = 'Stehende Wagen';
  // Zuerst im Bild (three.js ordnet nach der Gruppe): Ihr Lack rechnet je Bildpunkt am meisten, und was sie verdecken,
  // Straße, Gehsteig und Häuser, rechnet die Grafikkarte dann gar nicht erst
  group.renderOrder = -1;
  const netze = { bild: null, rest: null, fern: null, schrift: null };
  const reihen = []; // dieselben als Liste
  let schatten = null;
  const plaetze = [];

  // --- Welche Kamera zeichnet gerade? ------------------------------------------------------------------------------------
  // (wie kit/leben.js: Das Hauptbild ist das der Kamera, nach der sich die Formen gerichtet haben; nach einem Schnitt sieht
  // sie woanders hin als eben, dann noch einmal alles wie in den anderen Durchgängen)
  const blick = { kamera: null, x: 0, z: 0, rx: 0, rz: 0, zoom: 1 };
  const merke = (kamera) => {
    blick.kamera = kamera;
    if (!kamera) return;
    const e = kamera.matrixWorld.elements;
    blick.x = e[12];
    blick.z = e[14];
    blick.rx = e[8];
    blick.rz = e[10];
  };
  const hauptbild = (kamera) => {
    if (kamera !== blick.kamera) return false;
    const e = kamera.matrixWorld.elements;
    return Math.abs(e[12] - blick.x) + Math.abs(e[14] - blick.z) < 3 && e[8] * blick.rx + e[10] * blick.rz > 0.8;
  };
  const durchgang = (kamera) => (hauptbild(kamera) ? 'bild' : kamera.userData.rowLod === 'spiegel' && blick.kamera ? 'spiegel' : 'alles');

  /**
   * Reihe r in die Gruppe; fuer(Durchgang) → Bereich, den sie dort zeichnet, oder null. Zwischen zwei Durchgängen steht jede
   * so da, wie das Hauptbild sie bräuchte (wer die Szene ohne zu zeichnen durchsucht, sieht jeden Wagen einmal).
   */
  const dazu = (r, fuer) => {
    umgreife(r.g, ws, pad);
    const ruht = () => r.zeige(fuer('bild') && 'alles');
    r.mesh.onBeforeRender = (_renderer, _szene, kamera) => r.zeige(fuer(durchgang(kamera)));
    r.mesh.onAfterRender = ruht;
    r.ruht = ruht;
    r.mesh.receiveShadow = true;
    r.mesh.matrixAutoUpdate = false;
    group.add(r.mesh);
    reihen.push(r);
    return r;
  };

  // --- Bau ---------------------------------------------------------------------------------------------------------------
  /** Ecken aller Wagen in der Form form(w), in Teilen: { attr, stuecke } für eine Reihe. */
  function* ecken(wagen, form, opt) {
    for (const typ of new Set(wagen.map((w) => w.typ))) {
      formen(typ)[form]();
      yield;
    }
    const F = wagen.map((w) => formen(w.typ)[form]());
    const E = new Ecken(F.reduce((a, f) => a + f.n, 0), opt);
    const stuecke = [];
    let v = 0;
    let offen = 0;
    for (const [i, w] of wagen.entries()) {
      E.setze(F[i], w, v);
      stuecke.push({ w, I: F[i].I, v });
      v += F[i].n;
      if ((offen += F[i].n) > ECKEN_JE_TEIL) {
        offen = 0;
        yield;
      }
    }
    return { attr: E.attribute(), stuecke };
  }

  /** Kennzeichen und Aufkleber (nur aus der Nähe) und die Tafeln der Transporter (immer), je Wagen ein oder zwei Stücke. */
  function* schrift() {
    const { felder, tex } = ohneWurf(folien);
    const { width: B, height: H } = tex.image;
    const teile = [];
    for (const w of ws) {
      const f = formen(w.typ);
      const nah = [[f.tafeln(), 'k:' + w.platte]];
      if (w.aufkleber) nah.push([f.kleber(), 'a:' + w.aufkleber.t]);
      teile.push({ w, nah: true, flaechen: nah });
      if (w.tafel) teile.push({ w, nah: false, flaechen: [[f.firma(), (w.tafel.n ? 't:' : 'w:') + (w.tafel.n ?? w.tafel.t)]] });
    }
    yield;
    const E = new Ecken(teile.reduce((a, t) => a + t.flaechen.reduce((b, [f]) => b + f.n, 0), 0), { uv: true });
    let v = 0;
    const stuecke = teile.map(({ w, nah, flaechen }) => {
      const st = { w, nah, I: [], v };
      for (const [f, name] of flaechen) {
        const feld = felder.get(name);
        if (!feld) throw new Error('standwagen.js: kein Feld für ' + name);
        E.setze(f, w, v, (k) => [(feld.x + f.UV[k * 2] * feld.w) / B, 1 - (feld.y + (1 - f.UV[k * 2 + 1]) * feld.h) / H]);
        for (const i of f.I) st.I.push(i + v - st.v);
        v += f.n;
      }
      return st;
    });
    return { attr: E.attribute(), stuecke };
  }

  // Ihr Blatt für das Ausland gehört diesen Wagen, bis der Ort sie abbaut (citycore.js release: unref)
  let blatt = null;
  const gibZurueck = () => {
    if (blatt) fremdeFolien().lass(blatt);
    blatt = null;
  };
  function* baueFern() {
    let fertig = false;
    try {
      if (sprache !== 'de') {
        blatt = fremdeFolien().nimm(sprache);
        yield* fremdeFolien().malen(blatt);
      }
      yield* baueWagen();
      group.userData.unref = gibZurueck;
      fertig = true;
    } finally {
      if (!fertig) gibZurueck();
    }
  }

  function* baueWagen() {
    const f = yield* ecken(ws, 'fern');
    yield;
    const s = yield* schrift();
    yield;
    const h = yield* ecken(ws, 'huelle', { orte: true });
    yield;
    ohneWurf(() => {
      netze.fern = dazu(new Reihe('Stehende Wagen fern', f.attr, standMaterial(), f.stuecke), (d) => d);
      netze.schrift = dazu(new Reihe('Kennzeichen stehender Wagen', s.attr, blatt?.stoff.ganz ?? schriftStoff(), s.stuecke), (d) => d);
      schatten = new Reihe('Schatten stehender Wagen', h.attr, standMaterial(), h.stuecke, { immer: true });
      umgreife(schatten.g, ws, pad);
      const { mesh } = schatten;
      mesh.castShadow = true;
      mesh.layers.enable(FAR_LAYER);
      mesh.matrixAutoUpdate = false;
      // (nur in den Schattenkarten: die nahe ruft onBeforeShadow, die weite ist ein Bild mit eigener Kamera, farshadow.js)
      const nichts = () => schatten.zeige(null);
      mesh.onBeforeRender = (_r, _s, kamera) => schatten.zeige(kamera.userData.rowLod === 'weit' ? 'alles' : null);
      mesh.onBeforeShadow = (_r, _o, kamera, licht) => {
        werferBereich(kamera, licht);
        schatten.zeige('bild');
      };
      mesh.onAfterRender = mesh.onAfterShadow = nichts;
      group.add(mesh);
      nichts();
    });
    for (let i = 0; i < n; i++) for (const r of [netze.fern, schatten]) r.schalte(i, true);
    schatten.bereiche();
    s.stuecke.forEach((st, i) => netze.schrift.schalte(i, !st.nah));
    reihen.forEach(stelleBereiche);
  }
  const stelleBereiche = (r) => {
    r.bereiche();
    r.ruht();
  };

  /**
   * Wer in die nahe Schattenkarte kommt: Sie reicht längs der Straße 40 m hinter das Auge und je nach Stand der Sonne 136 m
   * und mehr voraus (sky.js SHADOW, placeShadow). Vom Hauptbild aus gerechnet; zeichnet eine andere Kamera, alle.
   */
  const werferBereich = (kamera, licht) => {
    const b = schatten.bereich.bild;
    b[0] = Infinity;
    b[1] = 0;
    const da = hauptbild(kamera);
    const weit = (licht.top - licht.bottom) / Math.max(0.2, Math.abs(licht.matrixWorld.elements[6]));
    schatten.stuecke.forEach(({ w }, i) => {
      if (da && (w.vorn < -60 || w.vorn > weit)) return;
      b[0] = Math.min(b[0], schatten.ab[i]);
      b[1] = schatten.ab[i + 1];
    });
  };

  let bereit = false;
  function* baueNah() {
    const m = yield* ecken(ws, 'mitte');
    yield;
    for (const typ of new Set(ws.map((w) => w.typ))) {
      formen(typ).nah();
      yield;
    }
    ohneWurf(() => {
      // (beide über denselben Ecken)
      netze.bild = dazu(new Reihe('Stehende Wagen', m.attr, standMaterial(), m.stuecke), (d) => (d === 'bild' ? d : null));
      netze.rest = dazu(new Reihe('Stehende Wagen im Spiegel', m.attr, standMaterial(), m.stuecke), (d) => (d === 'bild' ? null : d));
      for (let i = 0; i < Math.min(STAND.plaetze, n); i++) {
        const mesh = new THREE.Mesh(formen(ws[0].typ).nah(), nahStoff(ws[0].farbe));
        mesh.name = 'Stehender Wagen';
        mesh.visible = false;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.onBeforeRender = (_r, _s, kamera) => mesh.geometry.setDrawRange(0, hauptbild(kamera) ? Infinity : 0);
        mesh.onAfterRender = () => mesh.geometry.setDrawRange(0, Infinity);
        plaetze.push({ mesh, w: null });
        group.add(mesh);
      }
    });
    bereit = true;
    update(0, carU);
  }

  // --- Je Bild -----------------------------------------------------------------------------------------------------------
  /** Wagen i zeigt jetzt die Form stufe (0 voll, 1 mittel, 2 fern). */
  const stelle = (w, i, stufe) => {
    if (w.stufe === stufe) return;
    if (w.platz >= 0 && stufe !== 0) {
      const p = plaetze[w.platz];
      p.w = null;
      p.mesh.visible = false;
      w.platz = -1;
    }
    w.stufe = stufe;
    netze.bild.schalte(i, stufe === 1);
    netze.rest.schalte(i, stufe < 2);
    netze.fern.schalte(i, stufe === 2);
  };
  const STEUER = { x: STREET.eye, u: 0, rx: 0, ru: 1, kamera: null };
  const letzt = { x: NaN, u: NaN, rx: NaN, ru: NaN, zoom: NaN, alle: null };
  const nahe = [];
  const update = (_t, wagen = null, auge = null) => {
    let a = auge;
    if (!a) {
      a = STEUER;
      a.u = wagen ?? 0;
    }
    merke(a.kamera);
    if (!bereit) return;
    const zoom = a.kamera ? fernZoom(a.kamera) : 1;
    const alle = wagen === null;
    if (a.x === letzt.x && a.u === letzt.u && a.rx === letzt.rx && a.ru === letzt.ru && zoom === letzt.zoom && alle === letzt.alle) return;
    Object.assign(letzt, { x: a.x, u: a.u, rx: a.rx, ru: a.ru, zoom, alle });
    const lang = Math.hypot(a.rx, a.ru) || 1;
    nahe.length = 0;
    for (const w of ws) {
      const dx = w.x - a.x;
      const du = w.u - a.u;
      w.vorn = (dx * a.rx + du * a.ru) / lang;
      w.d = Math.hypot(dx, du) / zoom;
      const bis = (m, bleibt) => w.d < m * (1 + (bleibt ? STAND.band : -STAND.band));
      w.soll = bis(w.vorn < -STAND.hinten ? STAND.spiegel : STAND.mittel, w.stufe < 2) ? 1 : 2;
      if (w.vorn > -STAND.hinten && bis(STAND.nah, w.stufe === 0)) nahe.push(w);
    }
    // (sind es mehr als Plätze, die nächsten; wer schon einen hat, gibt ihn erst her, wenn ein anderer deutlich näher ist)
    if (nahe.length > STAND.plaetze) {
      const rang = (w) => w.d * (w.platz >= 0 ? 0.85 : 1);
      nahe.sort((p, q) => rang(p) - rang(q));
      nahe.length = STAND.plaetze;
    }
    for (const w of nahe) w.soll = 0;
    if (alle) for (const w of ws) w.soll = 1;
    for (let i = 0; i < n; i++) stelle(ws[i], i, ws[i].soll);
    for (const w of nahe) {
      if (alle || w.platz >= 0) continue;
      w.platz = plaetze.findIndex((p) => !p.w);
      const p = plaetze[w.platz];
      p.w = w;
      p.mesh.geometry = formen(w.typ).nah();
      p.mesh.material = nahStoff(w.farbe);
      p.mesh.position.set(w.x, w.y, w.z);
      p.mesh.rotation.y = w.ry;
      p.mesh.updateMatrix();
      p.mesh.matrixWorldNeedsUpdate = true;
      p.mesh.visible = true;
    }
    netze.schrift.stuecke.forEach(({ w, nah }, i) => {
      if (nah) netze.schrift.schalte(i, w.stufe < 2);
    });
    reihen.forEach(stelleBereiche);
  };

  group.userData.update = update;
  group.userData.wagen = ws;
  group.userData.netze = netze;
  group.userData.plaetze = plaetze;
  group.userData.info = { n, animated: true };
  return { group, fern: baueFern, nah: baueNah };
}
/** So viele Ecken kommen höchstens etwa in einem Teil der Arbeit an ihren Platz (rund 1 ms). */
const ECKEN_JE_TEIL = 12000;
