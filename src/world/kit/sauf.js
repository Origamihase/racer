// „SAUF BUS“: Halte- und Parkverbote in Frankreich (Wunsch des Eigentümers, 28.12.2026, #604, mit Foto: „Die Verkehrsschilder
// mit dem Wort "SAUF" dürfen auch nicht fehlen.“). Dort heißt „sauf“ schlicht „außer“. Auf den Schildern steht nur, was es
// wirklich gibt:
//   bus        Halteverbot, „SAUF BUS“ (Foto des Eigentümers; Vorschrift für die Beschilderung, 4. Teil, Artikel 50-1)
//   riverains  Parkverbot, „SAUF RIVERAINS“, außer Anwohner (digischool.fr, „Les panneaux de stationnement interdit sauf riverains“)
// Nur in Frankreich: In Belgien heißt es „excepté“ (police.be, „Excepté circulation locale“), für Luxemburg fehlt ein Beleg.
// Im Wissensarchiv kommt das Wort auf keinem Schild vor: Niemand im Spiel sagt etwas dazu.
//
// saufStellen sucht im fertigen Ortsplan freie Plätze am rechten Bordstein (rein rechnerisch, ohne three.js), am Plan ändert
// sich nichts. saufSchilder baut sie: die Pfosten als ein Netz, die Bildseiten als ein zweites mit einer Textur.
import * as THREE from 'three';
import { Bau, compose, fitFont, textMaterial } from './citycore.js';
import { STREET, aabb, segHitsBox, sightBlockers, steleBlockers } from './layout.js';
import { hashKey } from './ortsprofil.js';
import { PAL } from './palette.js';
import { css } from '../../models/piktogramme.js';
import { sunUniforms } from '../../curve.js';
import { amStueck } from '../../util.js';

/**
 * Maße in m: Durchmesser des runden Schilds, Unterkante der Tafel, Abstand der beiden, Höhe der Tafel je Art. Die Tafel hängt
 * so tief, dass man sie aus dem Wagen unter dem Innenspiegel liest: Bei 1,75 m lag sie auf den letzten 20 m dahinter.
 */
export const SAUF = {
  d: 1,
  y: 0.88,
  luft: 0.05,
  tafel: { bus: 0.34, riverains: 0.5 },
  zeilen: { bus: ['SAUF BUS'], riverains: ['SAUF', 'RIVERAINS'] },
  x: STREET.curbR + 0.85, // Mitte quer: im Streifen, die Kante 35 cm neben der Fahrbahn
  rand: 24, // so weit weg vom Ortsanfang und -ende
  platz: 12, // … vom Brunnenplatz, der Parklücke dahinter und einem Ladepark
  mast: 14, // … von Blitzer, Tafel und Automat
  reihe: 70, // … und voneinander
  halt: [5, 24], // so viele Meter vor der Haltestelle
};
/** Oberkante eines Schilds über der Straße. */
export const saufHoehe = (art) => STREET.top + SAUF.y + SAUF.tafel[art] + SAUF.luft + SAUF.d;
/** Welche Schilder ein Ort dieser Länge hat. */
const welche = (len) => (len < 400 ? ['bus'] : len < 1000 ? ['bus', 'riverains'] : ['bus', 'riverains', 'bus', 'riverains']);
const touches = (a, b) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3];
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
const HALT = new Set(['busStop', 'cityBusStop', 'tramStop']);
/** Bäume, deren Krone tiefer hängt als das Schild. */
const NIEDRIG = new Set(['treeObst']);
// Von hier aus (Meter vor dem Schild) liest man es aus dem Wagen
const BLICKE = [9, 14, 20, 28];

/**
 * Plätze der Schilder im fertigen Plan eines Orts (layout.js planOrt): [{ art, x, y, z, u }], außerhalb Frankreichs [].
 * info: Angaben der Bausteine; masten: [{ u, x }], was der Straßenbau sonst noch an den Rand stellt (xxl/towns.js poles).
 */
export const saufStellen = (...a) => amStueck(saufRaten(...a));

/** Wie saufStellen, in Raten (city.js planOrt): In einem langen Ort misst die Suche einige tausend Stellen, am Stück 15 ms. */
export function* saufRaten(plan, info, masten = []) {
  const { place, len } = plan;
  if (place?.cc !== 'FR' || !plan.squares || !len) return [];
  const rechts = plan.items.filter((it) => it.fp.cx > STREET.curbR);
  const haeuser = [];
  const halte = [];
  const wagen = [];
  const hoch = []; // was im Weg steht oder den Blick verstellt; von Bäumen und Laternen der Stamm: Die Kronen beginnen über 2,6 m
  for (const it of rechts) {
    const i = info(it.name);
    if (HAUS.has(i.kind) && !it.tiefe) haeuser.push(aabb(it.fp));
    if (HALT.has(it.name)) halte.push(-it.z);
    if (i.kind === 'car') wagen.push(-it.z);
    const fp = NIEDRIG.has(it.name) ? it.fp : (it.fp.thin ?? it.fp);
    if (it.fp.h > STREET.top + 0.05 && fp.cx - Math.hypot(fp.hw, fp.hd) < SAUF.x + 1) hoch.push({ fp, box: aabb(fp) });
  }
  const zu = [
    ...plan.squares.filter((q) => q.side > 0 || q.kind === 'island').map((q) => [q.u0 - SAUF.platz, q.u1 + SAUF.platz + 30]),
    ...(plan.charge ? [[-plan.charge.park[3] - SAUF.platz, -plan.charge.park[2] + SAUF.platz]] : []),
    ...masten.map((m) => [m.u - SAUF.mast, m.u + SAUF.mast]),
  ];
  const wurf = hashKey('Sauf ' + (place.key ?? place.name));
  const { x } = SAUF;
  /** Wie gut der Platz bei u ist: null, wenn dort etwas steht, sonst je kleiner, desto besser zu sehen. */
  const sicht = new Map();
  const guete = (u, art) => {
    const k = art + u;
    if (!sicht.has(k)) sicht.set(k, messen(u, art));
    return sicht.get(k);
  };
  const messen = (u, art) => {
    if (zu.some(([a, b]) => u > a && u < b)) return null;
    // (vor einem Haus: So steht es nie in der Einmündung einer Querstraße, am Fluss oder vor einem Park)
    if (!haeuser.some((b) => -b[3] < u - 2 && -b[2] > u + 2)) return null;
    const fuss = [x - 0.6, x + 0.6, -u - 1, -u + 1];
    if (hoch.some((h) => touches(fuss, h.box))) return null;
    // (und es verdeckt weder einen Brunnen noch die Stele am Ladepark: dieselben Regeln wie für alles andere im Ort)
    const ding = { items: [{ name: 'busStop', fp: { cx: x, cz: -u, hw: SAUF.d / 2, hd: 0.1, ang: 0, h: saufHoehe(art) } }] };
    if (plan.fountains.some((f) => sightBlockers(ding, f).length)) return null;
    if (plan.charge?.stele && steleBlockers(ding, plan.charge.stele, info).length) return null;
    let n = 0;
    for (const d of BLICKE) if (hoch.some((h) => segHitsBox(STREET.eye, -(u - d), x, -u, h.fp, 0.1))) n++;
    return n;
  };
  const out = [];
  // (nur, wo es von mindestens zwei der vier Stellen aus zu sehen ist)
  const setze = function* (art, lo, hi, malus) {
    let best = null;
    for (let u = Math.ceil(lo); u <= hi; u++) {
      if (u % 64 === 0) yield;
      if (u < SAUF.rand || u > len - SAUF.rand || out.some((s) => Math.abs(s.u - u) < SAUF.reihe)) continue;
      const g = guete(u, art);
      if (g === null || g > 2) continue;
      const p = g * 3 + malus(u);
      if (!best || p < best.p) best = { u, p };
    }
    if (best) out.push({ art, x, y: STREET.top, z: -best.u, u: best.u });
    return !!best;
  };
  // (ohne Haltestelle und Autos steht es irgendwo im Ort, in jedem woanders)
  const irgendwo = (u) => ((wurf + u * 7919) % 101) / 50;
  const arten = welche(len);
  for (const [k, art] of arten.entries()) {
    const mitte = (len * (k + 0.5)) / arten.length;
    let steht = false;
    if (art === 'bus') {
      const [von, bis] = SAUF.halt;
      for (const h of halte.slice().sort((a, b) => Math.abs(a - mitte) - Math.abs(b - mitte))) {
        steht = yield* setze(art, h - bis, h - von, (u) => (h - u) / 20);
        if (steht) break;
      }
    }
    // ein Parkverbot, hinter dem die Anwohner stehen
    const parkt = (u) => (art === 'riverains' && !wagen.some((w) => w > u && w < u + 14) ? 2 : 0);
    if (!steht) yield* setze(art, 0, len, (u) => irgendwo(u) + parkt(u) + Math.abs(u - mitte) / len);
  }
  return out.sort((a, b) => a.u - b.u);
}

// --- Bauen --------------------------------------------------------------------------------------------------------------
const STAHL = PAL.steel;
const [BLAU, ROT, WEISS, TINTE] = [PAL.signBlue, PAL.red, PAL.marking, PAL.ink].map(css);
const PX = 512; // Kantenlänge des Bilds: je Art eine Spalte, oben das runde Schild, darunter die Tafel
const ARTEN = ['bus', 'riverains'];
const MASS = PX / 2 / SAUF.d; // Pixel je Meter

/** Das Bild beider Schilder. */
function male(ctx) {
  ctx.fillStyle = WEISS;
  ctx.fillRect(0, 0, PX, PX);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ARTEN.forEach((art, k) => {
    const r = PX / 4;
    const cx = r + k * 2 * r;
    // Rand und Balken rot auf Blau: ein Kreuz heißt nicht halten, ein Strich nicht parken
    ctx.fillStyle = BLAU;
    ctx.fillRect(cx - r, 0, 2 * r, 2 * r);
    ctx.strokeStyle = ROT;
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.arc(cx, r, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = r * 0.17;
    const e = r * 0.62;
    for (const s of art === 'bus' ? [1, -1] : [1]) {
      ctx.beginPath();
      ctx.moveTo(cx - e * s, r - e);
      ctx.lineTo(cx + e * s, r + e);
      ctx.stroke();
    }
    const h = SAUF.tafel[art] * MASS;
    const oben = 2 * r + 4;
    ctx.strokeStyle = TINTE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx - r + 7, oben + 7, 2 * r - 14, h - 14, 14);
    ctx.stroke();
    ctx.fillStyle = TINTE;
    const zeilen = SAUF.zeilen[art];
    const zh = (h - 26) / zeilen.length;
    zeilen.forEach((t, i) => {
      fitFont(ctx, t, Math.round(zh * 0.98), 2 * r - 34);
      ctx.fillText(t, cx, oben + 14 + zh * (i + 0.5));
    });
  });
}

/** Pfosten, Rückseiten und Kanten eines Schilds; die Bildseiten liegen 3 mm davor. */
const DICKE = 0.03;
const pfosten = {};
function gestell(art) {
  if (!pfosten[art]) {
    const b = new Bau({ fade: 0.6, low: 0.85 });
    const r = SAUF.d / 2;
    const t = SAUF.tafel[art];
    const rund = SAUF.y + t + SAUF.luft + r;
    b.F.cyl(0, 0, -0.05, 0.035, 0.035, rund + r - 0.1, STAHL, { seg: 8 });
    b.F.rod([0, rund, -DICKE], [0, rund, 0], r, STAHL, { seg: 28, caps: true });
    b.F.box(0, SAUF.y, -DICKE / 2, SAUF.d, t, DICKE, STAHL);
    pfosten[art] = b.done({ w: SAUF.d, d: 0.15, h: rund + r, kind: 'sign' });
  }
  return pfosten[art];
}

/** Die Schilder eines Orts an ihren Plätzen (saufStellen) als Group, im Rahmen des Orts. */
export function saufSchilder(core, stellen) {
  const g = compose(core, stellen.map((s) => ({ g: gestell(s.art), x: s.x, y: s.y, z: s.z, ry: 0 })));
  g.name = 'SAUF-Schilder';
  const pos = [];
  const uv = [];
  const idx = [];
  const ecke = (x, y, z, px, py) => {
    pos.push(x, y, z);
    uv.push(px / PX, 1 - py / PX);
  };
  for (const s of stellen) {
    const k = ARTEN.indexOf(s.art);
    const r = SAUF.d / 2;
    const t = SAUF.tafel[s.art];
    const [y0, y1] = [s.y + SAUF.y, s.y + SAUF.y + t + SAUF.luft + r];
    const z = s.z + 0.003;
    const n = 28;
    const cx = PX / 4 + (k * PX) / 2;
    let a = pos.length / 3;
    ecke(s.x, y1, z, cx, PX / 4);
    for (let i = 0; i < n; i++) {
      const w = (i / n) * Math.PI * 2;
      const [c, d] = [Math.cos(w), Math.sin(w)];
      ecke(s.x + c * r, y1 + d * r, z, cx + (c * PX) / 4, PX / 4 - (d * PX) / 4);
      idx.push(a, a + 1 + i, a + 1 + ((i + 1) % n));
    }
    a = pos.length / 3;
    const [u0, u1, o0, o1] = [cx - PX / 4, cx + PX / 4, PX / 2 + 4, PX / 2 + 4 + t * MASS];
    ecke(s.x - r, y0, z, u0, o1);
    ecke(s.x + r, y0, z, u1, o1);
    ecke(s.x + r, y0 + t, z, u1, o0);
    ecke(s.x - r, y0 + t, z, u0, o0);
    idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  geo.userData.merged = true; // (citycore.js release gibt sie mit dem Ort frei)
  const mat = textMaterial(core, 'sauf', PX, PX, male);
  const bild = new THREE.Mesh(geo, mat);
  bild.receiveShadow = true;
  // Verkehrszeichen werfen das Abblendlicht zurück, wie die Tafeln der Straße (xxl/signs.js), und leuchten auch im Schatten
  bild.onBeforeRender = () => mat.color.setScalar(1.35 + 1.6 * sunUniforms.uLampe.value);
  g.add(bild);
  g.userData.tris = (g.userData.tris ?? 0) + idx.length / 3;
  return g;
}
