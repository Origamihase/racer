// Bewuchs der XXL-Welt: Wald an den Waldstücken (trip.curtains) und im Keil hinter einer Ausfahrt, sonst Baumreihen,
// Büsche, Felder und Wiesen, wo die Karte Siedlung zeigt die Dörfer der Gegend (dorf.js). Alles sind Instanzen, die sich
// Landstraße und Autobahn teilen (pflanzen.js), und ein paar eigene Kleinigkeiten: ein Reh, ein Hochsitz, eine Bank.
//
// Ein Straßenstück plant seine Pflanzen einmal (planProps, deterministisch aus seinem Samen), die Rahmenansicht
// sammelt die Pläne aller ihrer Stücke in je einem InstancedMesh pro Art (PropSet): wenige Zeichenaufrufe.
import * as THREE from 'three';
import { FAR_LAYER } from '../farshadow.js';
import { windMaterials } from '../wind.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W } from '../../curve.js';
import { colorize } from '../../models/loft.js';
import { dorfStoff } from '../kit/dorfstoff.js';
import { ARTEN } from '../kit/baumarten.js';
import { SACHEN } from '../kit/waldsachen.js';
import { REH, tierGeometrie } from '../kit/tiere.js';
import { auswahl, garten, pflanze, straeucher } from './bestand.js';
import { mass } from './dorf.js';
import { bestandVon, bestelle } from './flur.js';
import { gartenjahr } from './gartenjahr.js';
import { DORF, FLUR, JAHRESFORMEN, NAHER_SCHATTEN, OHNE_SCHATTEN, PFLANZEN, TIERE, WALD, luft, pflanzGeo, tierStoff, wechsel } from './pflanzen.js';
import { ohneWurf } from '../../util.js';
import { ROW, RowCull, cullByRows } from '../rowcull.js';

// (hinten die Baumarten der Gegenden und was zwischen ihnen liegt: Welche wo steht, sagen gegend.js und bestand.js; was auf
// den Äckern und Weiden steht: flur.js, weide.js; und die Häuser und Kirchen der Dörfer: dorf.js)
export const TYPES = ['conifer', 'decid', 'bush', 'fern', 'deer', 'hide', 'bench', ...ARTEN, ...SACHEN, ...FLUR, ...DORF, ...JAHRESFORMEN];
const T = Object.fromEntries(TYPES.map((t, i) => [t, i]));
export { T as PROP };

// --- eigene kleine Geometrien ------------------------------------------------------------------------------------
function part(geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.rotateX(rx);
  g.rotateY(ry);
  g.rotateZ(rz);
  g.translate(x, y, z);
  g.deleteAttribute('uv');
  return colorize(g, hex);
}
/** Ein Plüschreh (kit/tiere.js), rundlich und freundlich; es schaut zur Straße (Kopf nach +x). */
function deerGeo() {
  // (Die Zufallsfolge des Spiels läuft weiter wie mit dem Reh aus Kugeln und Kegeln: So viele Zahlen zogen dessen 37 Formen)
  for (let i = 0; i < 148; i++) Math.random();
  return ohneWurf(() => tierGeometrie([{ name: 'reh', ry: Math.PI / 2, farben: REH }]));
}
/** Ein winziges Reh aus der Geometrie geo zum Vorwärmen (main/aufwaermen.js): Ihr Programm entstand sonst am ersten Waldrand mit Reh oder an der ersten Weide. */
export function rehMuster(geo) {
  const m = new THREE.InstancedMesh(geo, tierStoff(), 1);
  m.setMatrixAt(0, new THREE.Matrix4());
  m.setColorAt(0, new THREE.Color(1, 1, 1));
  m.receiveShadow = m.castShadow = true;
  return m;
}
function hideGeo() {
  // Hochsitz: vier schräge Stämme, Leiter, Kanzel mit Dach (Holz in warmen Tönen)
  const wood = 0x8a5a3c;
  const woodLight = 0xa8774f;
  const roof = 0x5e4636;
  const parts = [];
  for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) {
    const post = new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6);
    parts.push(part(post, wood, x * 0.92, 2.1, z * 0.92, z * -0.06, 0, x * 0.06));
  }
  const floor = new THREE.BoxGeometry(1.7, 0.1, 1.7);
  parts.push(part(floor, woodLight, 0, 3.4, 0));
  for (const [x, z, w, d] of [[0, 0.82, 1.7, 0.06], [0, -0.82, 1.7, 0.06], [-0.82, 0, 0.06, 1.7]]) {
    const wall = new THREE.BoxGeometry(w, 0.9, d);
    parts.push(part(wall, woodLight, x, 3.9, z));
  }
  const front = new THREE.BoxGeometry(0.06, 0.45, 1.7);
  parts.push(part(front, woodLight, 0.82, 3.68, 0));
  const top = new THREE.BoxGeometry(2.0, 0.08, 2.0);
  parts.push(part(top, roof, 0, 4.75, 0, 0, 0, 0.12));
  for (const [x, z] of [[0.82, 0.82], [0.82, -0.82], [-0.82, 0.82], [-0.82, -0.82]]) {
    const pole = new THREE.BoxGeometry(0.085, 1.3, 0.085); // (dicker als die Wände: Gleich dick lägen ihre Seiten in derselben Ebene und flimmerten, buendig-test)
    parts.push(part(pole, wood, x, 4.1, z));
  }
  for (const z of [-0.3, 0.3]) {
    const rail = new THREE.BoxGeometry(0.06, 3.7, 0.06);
    parts.push(part(rail, wood, 1.45, 1.75, z, 0, 0, 0.3));
  }
  // Sprossen an den schrägen Holmen (um 0,3 rad zur Kanzel geneigt, Drehpunkt in halber Höhe)
  for (let i = 0; i < 7; i++) {
    const rung = new THREE.BoxGeometry(0.05, 0.05, 0.62);
    const y = 0.35 + i * 0.47;
    parts.push(part(rung, wood, 1.45 + (1.75 - y) * Math.tan(0.3), y, 0));
  }
  return mergeGeometries(parts);
}
function benchGeo() {
  const wood = 0xb07a4a;
  const iron = 0x4a4f57;
  const parts = [];
  for (const z of [-0.12, 0.05, 0.22]) parts.push(part(new THREE.BoxGeometry(1.6, 0.05, 0.13), wood, 0, 0.45, z));
  for (const y of [0.62, 0.78]) parts.push(part(new THREE.BoxGeometry(1.6, 0.11, 0.04), wood, 0, y, 0.32, -0.15, 0, 0));
  for (const x of [-0.68, 0.68]) {
    parts.push(part(new THREE.BoxGeometry(0.06, 0.45, 0.5), iron, x, 0.225, 0.05));
    parts.push(part(new THREE.BoxGeometry(0.06, 0.45, 0.05), iron, x, 0.66, 0.33, -0.15, 0, 0));
  }
  return mergeGeometries(parts);
}

const PLANTS = new Set(PFLANZEN);
const PLUESCH = new Set(['deer', ...TIERE]);
const HAUS = new Set(DORF);
const SPAETER = new Set([...TIERE, ...DORF, ...JAHRESFORMEN, 'rebstock', 'hopfendraht']);
let shared = null;
function sharedGeo() {
  if (shared) return shared;
  const mat = W.lambert({ vertexColors: true });
  // Bäume, Büsche und Farn wiegen sich im Wind (wind.js), Häuser, Tiere, Hochsitze und Bänke nicht
  const plant = windMaterials();
  // (was hier eigens gebaut wird; Bäume, Sträucher, Steine teilt es sich mit der Autobahn, pflanzen.js)
  const eigen = { deer: deerGeo(), hide: hideGeo(), bench: benchGeo() };
  shared = {
    // (die Herden der Weiden und die Häuser der Dörfer erst, wenn das erste ihrer Art zu sehen ist: gestalt)
    geo: TYPES.map((t) => (SPAETER.has(t) ? null : WALD.includes(t) ? pflanzGeo(t) : eigen[t])),
    // (Reh und Weidetiere aus dem Stoff der Menschen, kit/pluesch.js, die Dörfer aus dem ihrer Wände, kit/dorfstoff.js)
    mat: TYPES.map((t) => (PLUESCH.has(t) ? tierStoff() : HAUS.has(t) ? dorfStoff() : PLANTS.has(t) ? plant.mat : mat)),
    depth: TYPES.map((t) => (PLANTS.has(t) ? plant.depth : undefined)),
    shadow: TYPES.map((t) => !OHNE_SCHATTEN.has(t)),
  };
  // Hüllkugel jeder Form (für die Reihen, siehe PropSet.fill)
  for (const g of shared.geo) if (g) g.computeBoundingSphere();
  return shared;
}
/** Geometrie der Art Nummer t (TYPES), mit ihrer Hüllkugel. */
const gestalt = (S, t) => (S.geo[t] ??= pflanzGeo(TYPES[t]));

/** Plan der Pflanzen und Dinge eines Stücks: flache Zahlenliste, je Eintrag STRIDE Werte. */
export const STRIDE = 9; // Art, x, y, s, Breite, Höhe, Tiefe, Drehung, Farbe (0xRRGGBB)
export function addProp(out, type, x, s, sx, sy, sz, rot, color, y = 0) {
  out.push(type, x, y, s, sx, sy, sz, rot, color);
}

/** Was zwischen den Stellen a und b auf den Äckern und Weiden steht (flur.js bestelle), auf die Flächen aus feldbau.js. */
export function fieldCrops(out, ctx, fields, a, b, gegend) {
  for (const f of fields) {
    if (f.s1 <= a || f.s0 >= b) continue;
    bestelle(f, bestandVon(f, ctx.kalender), a, b, (art, d, s, rot, [sx, sy, sz], rgb, y) => {
      const [cr, cg, cb] = rgb.map((v) => Math.round(v * 255));
      addProp(out, T[art], ctx.edge(s, f.side) + f.side * d, s, sx, sy, sz, rot, (cr << 16) | (cg << 8) | cb, y);
    }, { laub: f.wiese && gegend?.((f.s0 + f.s1) / 2, f.key).laub, rand: (s) => f.side * ctx.edge(s, f.side) });
  }
}

/**
 * Instanzen aller Stücke eines Rahmens, je Art ein InstancedMesh. Die Instanzen liegen in Reihen entlang der Straße
 * (rowcull.js): So zeichnen Rückspiegel, Schattenkarte und Seitenfenster nur, was bei ihnen überhaupt vorkommen kann.
 */
export class PropSet {
  constructor(parent) {
    this.group = new THREE.Group();
    this.group.name = 'XXL-Bewuchs';
    parent.add(this.group);
    this.meshes = new Array(TYPES.length).fill(null);
    this.cull = new RowCull();
  }

  // Ein abgelöster Rahmen wird sofort wieder frei. Sein Wald kann für ein paar
  // Bilder noch sichtbar sein, bis der nächste vollständig übertragen ist.
  ersatz(track) {
    return ohneWurf(() => new PropSet(track));
  }

  aufraeumen() {
    this.group.removeFromParent();
    for (const m of this.meshes) if (m) m.dispose();
  }

  /** Welche Arten hier zu sehen sind: alle, deren Netz nicht mehr auf sein erstes Bild wartet (fernnetze.js). */
  zuSehen(netze) {
    return this.meshes.map((m) => !!m?.visible && !netze.wartet(m));
  }

  /**
   * lists: Pläne (siehe addProp); sRef: Bezugspunkt (die Instanzen stehen relativ dazu, kleine Zahlen). netze: Neue Netze
   * weit voraus kommen über mehrere Bilder verteilt (fernnetze.js). da: je Plan, welche Arten seines Stücks schon zu sehen
   * waren (zuSehen der Ansicht, in der es stand), nichts bei einem ganz neuen. Warten darf nur, was noch nie zu sehen war:
   * Ein Netz entsteht auch, wenn eine Art mehr Platz braucht oder ein neues Ziel den Rahmen wechselt, und dann fehlten die
   * Bäume, die schon dastanden, für ein paar Bilder (#534).
   */
  fill(lists, sRef, netze, da, beiWechsel = false) {
    const pruefen = [];
    // Hamburg → Bremen. Die Auffahrt ändert zwei Arten am Ende des Rahmens. Die übrigen
    // 14 behalten ihre Puffer. Nur beim Austausch prüfen und je Art bis zum ersten Unterschied.
    const geaendert = beiWechsel ? new Uint8Array(TYPES.length) : null;
    const S = sharedGeo();
    const counts = new Array(TYPES.length).fill(0);
    const stand = new Uint8Array(TYPES.length); // Arten, von denen schon etwas zu sehen war
    // Reihen: ROW Meter Strecke je Reihe, die erste dort, wo das hinterste Stück beginnt
    let row0 = Infinity;
    let row1 = -Infinity;
    for (const [j, L] of lists.entries()) {
      for (let i = 0; i < L.length; i += STRIDE) {
        counts[L[i]]++;
        if (da?.[j]?.[L[i]]) stand[L[i]] = 1;
        const row = Math.floor(L[i + 3] / ROW);
        if (row < row0) row0 = row;
        if (row > row1) row1 = row;
      }
    }
    const rows = row1 >= row0 ? row1 - row0 + 1 : 0;
    this.cull.reset(rows);
    for (let t = 0; t < TYPES.length; t++) {
      let m = this.meshes[t];
      let warte = !!m && !!netze?.wartet(m); // sein Netz war noch in keinem Bild
      if (m && m.instanceMatrix.count < counts[t]) {
        this.group.remove(m);
        m.dispose();
        m = this.meshes[t] = null;
      }
      if (!m && counts[t] > 0) {
        let cap = 64;
        while (cap < counts[t]) cap *= 2;
        // (ohneWurf: Welche Art zuerst auftaucht, hängt an der Strecke, die Zufallsfolge des Spiels darf das nicht)
        m = this.meshes[t] = ohneWurf(() => cullByRows(new THREE.InstancedMesh(gestalt(S, t), S.mat[t], cap), this.cull));
        m.castShadow = S.shadow[t];
        if (S.depth[t]) m.customDepthMaterial = S.depth[t];
        if (S.shadow[t] && !NAHER_SCHATTEN.has(TYPES[t])) m.layers.enable(FAR_LAYER);
        m.receiveShadow = true;
        m.name = 'XXL-' + TYPES[t];
        m.setColorAt(0, _c.setRGB(1, 1, 1));
        this.group.add(m);
        warte = !!netze;
      }
      if (!m) continue;
      if (warte && counts[t]) {
        // (das Netz kann noch auf andere Bäume warten, wenn welche dazukommen, die in einem anderen Rahmen schon dastanden)
        if (stand[t]) netze.vormerken(m, -Infinity);
        else pruefen.push(m);
      }
      // (Arten einer anderen Gegend stehen auf null: Sie sollen auch keinen leeren Zeichenaufruf kosten)
      m.visible = counts[t] > 0;
      m.count = m.userData.rowTotal = counts[t];
      // erste Instanz jeder Reihe: zuerst zählen (um eins versetzt), dann aufsummieren
      m.userData.rowStart = new Uint32Array(rows + 1);
    }
    for (const L of lists) for (let i = 0; i < L.length; i += STRIDE) this.meshes[L[i]].userData.rowStart[Math.floor(L[i + 3] / ROW) - row0 + 1]++;
    // Neue oder noch wartende Netze nur zurückstellen, wenn selbst die erste Reihe weit genug weg ist.
    for (const m of pruefen) {
      const row = m.userData.rowStart.findIndex((n) => n > 0) - 1;
      netze.vormerken(m, (row0 + row) * ROW);
    }
    const next = this.meshes.map((m) => {
      if (!m) return null;
      const st = m.userData.rowStart;
      for (let r = 1; r <= rows; r++) st[r] += st[r - 1];
      return st.slice(0, rows);
    });
    this.group.position.z = -sRef;
    for (const L of lists) {
      for (let i = 0; i < L.length; i += STRIDE) {
        const t = L[i];
        const m = this.meshes[t];
        const row = Math.floor(L[i + 3] / ROW) - row0;
        const at = next[t][row]++;
        _p.set(L[i + 1], L[i + 2], -(L[i + 3] - sRef));
        _q.setFromAxisAngle(_y, L[i + 7]);
        _s.set(L[i + 4], L[i + 5], L[i + 6]);
        _m.compose(_p, _q, _s);
        _c.setHex(L[i + 8]);
        if (!beiWechsel || geaendert[t] || !wieBisher(m, at)) {
          if (beiWechsel) geaendert[t] = 1;
          m.setMatrixAt(at, _m);
          m.setColorAt(at, _c);
        }
        // Hülle der Reihe: die Kugel der Form, mit der Instanz gedreht, verschoben und um ihr größtes Maß gestreckt.
        // Bäume melden dieses Maß dazu: Die Reihe wechselt die Formen der Ferne um so viel später (pflanzen.js wechsel)
        const ball = S.geo[t].boundingSphere;
        const big = Math.max(Math.abs(L[i + 4]), Math.abs(L[i + 5]), Math.abs(L[i + 6]));
        _v.copy(ball.center).applyMatrix4(_m);
        this.cull.add(row, _v.x, _v.y, _v.z, ball.radius * big, wechsel(S.geo[t], big), (S.geo[t].userData.steif ?? 0) * big);
      }
    }
    for (const [t, m] of this.meshes.entries()) {
      if (!m || (beiWechsel && !geaendert[t])) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
const _p = new THREE.Vector3();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _y = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4();
const _c = new THREE.Color();

// Vor dem Schreiben mit genau der Genauigkeit der Instanzpuffer vergleichen.
function wieBisher(m, at) {
  const matrix = m.instanceMatrix.array, farbe = m.instanceColor.array;
  for (let j = 0; j < 16; j++) if (matrix[at * 16 + j] !== Math.fround(_m.elements[j])) return false;
  return farbe[at * 3] === Math.fround(_c.r) && farbe[at * 3 + 1] === Math.fround(_c.g) && farbe[at * 3 + 2] === Math.fround(_c.b);
}

// --- Planung ---------------------------------------------------------------------------------------------------

/**
 * Freier Streifen neben der Straße bei s: Seite side (−1 links, +1 rechts), von near (Abstand zur Fahrbahnkante) bis
 * far. ctx.edge(s, side): äußere Kante des Straßenbands (Asphalt + Bankett), ctx.limit(s, side): weiter draußen ist
 * fremdes Gebiet (Keil zur Autobahn), ctx.blocked(x, s, r): dort steht etwas anderes (Stummel, Platz, Schild).
 * ctx.vorstadt(s, side): so tief stehen dort Häuser einer Vorstadt, alles beginnt erst dahinter.
 */
function spot(ctx, s, side, dist) {
  const x = ctx.edge(s, side) + side * (dist + (ctx.vorstadt?.(s, side) ?? 0));
  const lim = ctx.limit(s, side);
  if (side < 0 ? x < lim : x > lim) return null;
  return x;
}

/** Wie spot, für einen Körper der Länge len entlang der Straße: der Abstand gilt zur äußersten Kante daneben. */
function spotSpan(ctx, s, len, side, dist) {
  const kante = (q) => ctx.edge(q, side) + side * (ctx.vorstadt?.(q, side) ?? 0);
  let e = kante(s);
  for (const t of [-0.5, -0.25, 0.25, 0.5]) {
    const q = kante(s + t * len);
    e = side < 0 ? Math.min(e, q) : Math.max(e, q);
  }
  const x = e + side * dist;
  const lim = ctx.limit(s, side);
  if (side < 0 ? x < lim : x > lim) return null;
  return x;
}

/** Ein Baum der Flur an (x, s), Maßstab zwischen k0 und k1; arten: { Art: Gewicht } (bestand.js ART), sonst die der Gegend g. */
function baum(out, rnd, g, x, s, k0, k1, arten = g.frei) {
  const [art, farbe, form] = auswahl(arten, rnd, g);
  const k = Math.min(k0 + rnd() * (k1 - k0), art.max);
  addProp(out, T[form], x, s, k * art.b, k * art.h * (0.92 + rnd() * 0.2), k * art.b, rnd() * 6.3, farbe);
}
/** Ein Strauch der Flur an (x, s), breit k, um hoch gestreckt. */
function strauch(out, rnd, g, x, s, k, hoch = 1) {
  const [art, farbe, form] = auswahl(straeucher(g), rnd, g);
  addProp(out, T[form], x, s, k * art.b, k * art.h * hoch, k * art.b, rnd() * 6.3, farbe);
}

/** Wald auf einer Seite: der Bestand b (bestand.js BESTAENDE oder vorhang) der Gegend g, depth Meter tief. */
function forestSide(out, rnd, ctx, s0, s1, side, depth, b, g) {
  pflanze(b, g, rnd, s0, s1, depth, (form, d, s, breite, hoehe, rot, farbe, platz) => {
    const x = spot(ctx, s, side, d);
    if (x === null || ctx.blocked(x, s, platz)) return;
    // (ohne Drehung: die Schauseite, +x, zeigt zur Straße)
    addProp(out, T[form], x, s, breite, hoehe, breite, rot ?? (side < 0 ? 0 : Math.PI), farbe);
  }, luft(b, 'land'));
}

/** Lockerer Straßenrand: Baumgruppen, Büsche, wo sie steht, die Allee ([Art, Abstand, Größe], gegend.js alleeVon). */
function openSide(out, rnd, ctx, s0, s1, side, allee, g) {
  if (allee) {
    // Allee: Bäume einer Art in gleichem Abstand am Bankett, die großen ein Stück weiter draußen
    const [art, step, groesse] = allee;
    for (let s = Math.ceil(s0 / step) * step; s < s1; s += step) {
      const x = spot(ctx, s, side, 1.5 + Math.max(0, groesse - 1) * 2.4);
      if (x === null || ctx.blocked(x, s, 3)) continue;
      baum(out, rnd, g, x, s, groesse * 0.94, groesse * 1.1, { [art]: 1 });
    }
  }
  let s = s0 + rnd() * 30;
  while (s < s1) {
    // eine Gruppe aus Bäumen und Büschen
    const n = 2 + Math.floor(rnd() * 5);
    const d0 = (allee ? 9 : 4) + rnd() * 16;
    for (let i = 0; i < n; i++) {
      const ss = s + (rnd() - 0.5) * 14;
      if (ss < s0 || ss >= s1) continue;
      const x = spot(ctx, ss, side, d0 + rnd() * 9);
      if (x === null || ctx.blocked(x, ss, 3)) continue;
      if (rnd() < 0.35) strauch(out, rnd, g, x, ss, 0.8 + rnd() * 0.5);
      else baum(out, rnd, g, x, ss, 0.9, 1.35);
    }
    s += 25 + rnd() * 60;
  }
}

/**
 * Flur hinter dem lockeren Rand (Landstraße, Zubringer, Verbindung), damit die Wiese nicht kahl bis zum Dunst reicht:
 * Feldhecken quer zur Straße teilen sie in Felder (in Holstein und England alle paar Dutzend Meter, in der Börde kaum
 * eine, gegend.js hecken), weiter hinten stehen Baumreihen und Feldgehölze in Abschnitten, dazwischen mal ein einzelner
 * großer Baum. Nichts davon steht näher als 7 m an der Straße.
 */
function fieldSide(out, rnd, ctx, s0, s1, side, g) {
  // Feldhecken: Büsche dicht an dicht, leicht schräg (Felder sind selten rechtwinklig), manche mit Bäumen darin
  const takt = 1 / g.hecken;
  for (let s = s0 + (30 + rnd() * 150) * takt; s < s1; s += (170 + rnd() * 230) * takt) {
    const d0 = 7 + rnd() * 6;
    const len = 18 + rnd() * 30;
    const lean = (rnd() - 0.5) * 0.5;
    const trees = rnd() < 0.45;
    let next = 4 + rnd() * 6;
    for (let d = d0; d < d0 + len; d += 2.3 + rnd() * 0.9) {
      const ss = s + (d - d0) * lean;
      if (ss < s0 || ss >= s1) break;
      const x = spot(ctx, ss, side, d);
      if (x === null || ctx.blocked(x, ss, 2)) break;
      if (trees && d - d0 > next) {
        next += 9 + rnd() * 8;
        baum(out, rnd, g, x, ss, 1.05, 1.4);
      } else strauch(out, rnd, g, x, ss, (0.85 + rnd() * 0.4) * 1.15, 0.8 + rnd() * 0.2);
    }
  }
  // Baumreihen und Feldgehölze weiter hinten: Abschnitte von 40 bis 180 m, dazwischen Blick in die Weite
  for (let s = s0 + rnd() * 120; s < s1; ) {
    const len = 40 + rnd() * 140;
    const d = 40 + rnd() * 38;
    const copse = rnd() < 0.35; // Gehölz: zwei, drei versetzte Reihen statt einer
    for (let t = s; t < Math.min(s + len, s1); t += 6 + rnd() * 4) {
      for (let r = 0; r < (copse ? 3 : 1); r++) {
        if (r > 0 && rnd() < 0.3) continue;
        const ss = t + (r % 2) * 3 + (rnd() - 0.5) * 2;
        if (ss < s0 || ss >= s1) continue;
        const x = spot(ctx, ss, side, d + r * 6 + (rnd() - 0.5) * 4);
        if (x === null || ctx.blocked(x, ss, 3)) continue;
        baum(out, rnd, g, x, ss, 1.25, 1.75);
      }
    }
    s += len + 50 + rnd() * 190;
  }
  // einzelne große Bäume auf der Wiese
  for (let s = s0 + rnd() * 250; s < s1; s += 200 + rnd() * 320) {
    const x = spot(ctx, s, side, 14 + rnd() * 24);
    if (x === null || ctx.blocked(x, s, 4)) continue;
    baum(out, rnd, g, x, s, 1.55, 1.95);
  }
}

/**
 * Dorf am Rand einer Landstraße (wo die Karte Siedlung zeigt; dorfplan.js, in Metern ab s0) zwischen den Stellen a und b: Häuser,
 * Zäune und Bäume. Gehweg und Wege baut roadkit.js.
 */
/** jahr: was dort jetzt blüht (gartenjahr.js). */
function dorfSeite(out, rnd, ctx, { bauten, vorn, baeume }, s0, side, a, b, g, jahr = gartenjahr(null)) {
  const hier = (s) => s0 + s >= a && s0 + s < b;
  // (die Front, im Modell +z, zeigt bei dreh = 0 zur Straße)
  const stelle = (name, { d, s }, dreh, farbe, lang, laengs = 1) => {
    const x = spotSpan(ctx, s0 + s, lang, side, d);
    if (x !== null) addProp(out, T[jahr.form(name)], x, s0 + s, laengs, 1, 1, side < 0 ? Math.PI / 2 - dreh : dreh - Math.PI / 2, farbe);
  };
  for (const [name, o, dreh, farbe] of bauten) if (hier(o.s)) stelle(name, o, dreh, farbe, mass(name)[0]);
  for (const [name, o, farbe, laengs, dreh] of vorn) if (hier(o.s)) stelle(name, o, dreh, name === 'beet' ? jahr.bluete(farbe, o.s) : farbe, 0, laengs);
  for (const [d, s, k, art] of baeume) {
    if (!hier(s)) continue;
    const x = spot(ctx, s0 + s, side, d);
    if (x === null) continue;
    if (k < 0.72) strauch(out, rnd, g, x, s0 + s, k * 1.1);
    else baum(out, rnd, g, x, s0 + s, k * 0.95, k * 1.05, art ? { [art]: 1 } : garten(g));
  }
}

/**
 * Offene Wiese (wo die Karte weder Wald noch Acker noch Dorf zeigt): Weideland mit einzelnen Bäumen, Buschgruppen und
 * ab und zu einer Baumreihe am Bach, ohne die Feldhecken der Äcker.
 */
function meadowSide(out, rnd, ctx, s0, s1, side, g) {
  for (let s = s0 + rnd() * 60; s < s1; s += 45 + rnd() * 110) {
    const x = spot(ctx, s, side, 12 + rnd() * 40);
    if (x === null || ctx.blocked(x, s, 4)) continue;
    baum(out, rnd, g, x, s, 1.2, 1.8);
    // ein paar Büsche um den Baum
    for (let b = 0; b < Math.floor(rnd() * 4); b++) {
      const bs = s + (rnd() - 0.5) * 10;
      const bx = x + (rnd() - 0.5) * 8;
      if (bs < s0 || bs >= s1 || ctx.blocked(bx, bs, 1.5)) continue;
      strauch(out, rnd, g, bx, bs, 0.6 + rnd() * 0.5);
    }
  }
}

export { baum, strauch, forestSide, openSide, fieldSide, dorfSeite, meadowSide, spot };
