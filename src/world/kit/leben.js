// Stadt-Baukasten, Teil Leben: alle Menschen eines Orts bewegen sich (23.12.2026, Michael: „Ja, die Welt im Spiel soll auch
// in den Städten lebendig werden“). Bis dahin gingen nur die Passanten auf dem Gehweg (walkers.js), alle anderen standen
// starr in den Ortsstücken. Jetzt kommen alle Menschen des Plans hierher: Sie gehen, stehen und sehen sich um, reden
// miteinander, winken, trinken, spielen Gitarre, sitzen auf Bänken, und wenn Mini Adams Wagen kommt, drehen sie den Kopf.
//
// Körper und Kleidung kommen aus figur.js und garderobe.js, die Bewegungen aus haltung.js. Alle liegen in drei Netzen aus
// dem matten Material des Baukastens: ganz nah (runde Form, die paar Leute neben dem Wagen), nah (jedes Bild neu) und fern
// (sparsame Form, 20-mal je Sekunde), dazu die weichen Bodenflecken. Das sind vier Zeichenaufrufe für den ganzen Ort, egal
// wie viele unterwegs sind. Gerechnet wird nur, wer in der Nähe des Wagens ist: Die Darsteller liegen längs der Straße
// geordnet, gezeichnet und hochgeladen wird ein Stück am Stück. Alles hängt allein von der Zeit und vom Ort des Wagens ab
// (kein Gedächtnis): Wer zur selben Zeit hinsieht, sieht dasselbe.
import * as THREE from 'three';
import { FLECK, fleckNormalen } from './citycore.js';
import { amStueck, ohneWurf } from '../../util.js';
import { formWert, FIGUR } from '../../curve.js';
import { figurNetz, koerper, gelenkig, GELENKE } from './figur.js';
import * as HA from './haltung.js';
import { kleide, fachFarben } from './garderobe.js';
import { STREET, DOG_AT, hashKey } from './layout.js';

const { H, wuerfel, wechsel } = HA;

export const LEBEN = {
  // so weit hinter und vor dem Wagen (m längs der Straße) zeigt ihn welche Form: rund, voll, sparsam (weiter weg: keine; der
  // Ort bewegt sich erst ab 400 m, xxl/towns.js ALIVE)
  ganzNah: [8, 14],
  nah: [45, 80],
  fern: [140, 380],
  // mehr Menschen zeigen die ersten beiden nicht auf einmal: Dann rückt ihre Grenze heran
  hoechstens: [10, 64],
  flecken: 200, // so weit voraus liegen Bodenflecken
  takt: 20, // so oft je Sekunde bewegen sich die fernen
  halb: 40, // ab hier (m) rechnet auch das nahe Netz nur jedes zweite Sechzigstel
  anlauf: 0.7, // so lange (s) kommt jemand in Gang und bleibt stehen
  wende: 1.1, // so lange dreht er sich um
  schatten: [45, 140], // so weit wirft jemand einen Schatten (sky.js SHADOW)
};

const weich = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const klemme = (v, a, b) => (v < a ? a : v > b ? b : v);
/** Winkel auf −π … π. */
const kurz = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

// --- Wer dabei ist ---------------------------------------------------------------------------------------------------
/** Was jemand tut, je Haltung des Bausteins (people.js, Name Art_Haltung). */
export const TUT = {
  stand: 'steht', walk: 'geht', wave: 'winkt', cheer: 'jubelt', sit: 'sitzt', film: 'filmt', play: 'spielt', tasse: 'trinkt',
  signHallo: 'schild', signDanke: 'schild', signEhre: 'schild', signLive: 'schild',
};
/** Kommt dieser Baustein (info aus dem Baukasten) ins Leben? */
export const lebt = (info) => info.kind === 'person' || info.kind === 'advent';

/**
 * Darsteller aus den Bausteinen eines Plans: items (die Menschen und Hunde des Plans), walkers (plan.walkers), fans
 * (people.js FANS, mit halter: die Gruppe, mit der sie verschwinden). infoOf: Angaben der Bausteine, grad: Temperatur im
 * Ort. hunde: Hunde, zu denen niemand gehört; tafeln: Baustein → wo das Schild hängt, das er hochhält ({ x, y, z, ry }).
 */
export function darsteller(items, walkers, infoOf, { ort = '', fans = [], grad = 17 } = {}) {
  const leute = [];
  const tafeln = new Map();
  const keim = (art, x, u) => hashKey(`${ort}|${art}|${Math.round(x * 10)}|${Math.round(u * 10)}`);
  const hunde = items.filter((it) => it.name === 'dog');
  const dazu = (w, it) => {
    leute.push(w);
    // Die Tafel steht fest, der Mensch darunter hält sie (haltung.js schildhalten): Wie hoch, hängt an seinen Armen
    if (w.tut === 'schild') tafeln.set(it, tafelLage(besetze(w, grad)));
  };
  for (const it of items) {
    if (it.name === 'dog') continue;
    const info = infoOf(it.name);
    const w = { art: info.person, x: it.x, y: it.y, u: -it.z, yaw: it.ry ?? 0, tut: TUT[info.pose], seed: keim(info.person, it.x, -it.z) };
    if (info.with === 'dog') {
      // der Hund sitzt als eigener Baustein daneben (layout.js, DOG_AT): Beide sind jetzt einer
      const c = Math.cos(w.yaw);
      const s = Math.sin(w.yaw);
      const [hx, hz] = [it.x + DOG_AT[0] * c + DOG_AT[2] * s, it.z - DOG_AT[0] * s + DOG_AT[2] * c];
      const i = hunde.findIndex((q) => Math.hypot(q.x - hx, q.z - hz) < 0.6);
      if (i >= 0) hunde.splice(i, 1);
    }
    dazu(w, it);
  }
  for (const p of walkers) leute.push({ art: p.kind, x: p.x, y: p.y, u: p.u0, yaw: 0, tut: 'geht', weg: p, seed: keim(p.kind, p.x, p.u0 + p.a) });
  for (const f of fans) dazu({ ...f, tut: TUT[f.pose], seed: keim(f.art, f.x, f.u) }, f);
  return { leute, hunde, tafeln };
}
/** Ort der Tafel, die der Darsteller w hochhält: Unterkante zwei Zentimeter unter den Händen, drei davor. */
export function tafelLage(w) {
  const [y, z] = HA.schildOrt(w.K);
  const v = z * w.gross + 0.03;
  return { x: w.x + Math.sin(w.yaw) * v, y: w.y + y * w.gross - 0.02, z: -w.u + Math.cos(w.yaw) * v, ry: w.yaw };
}

/** Wer nah beieinander steht, redet miteinander: paart Stehende (höchstens 1,9 m auseinander) und dreht sie zueinander. */
function paare(ws) {
  const frei = ws.filter((w) => (w.tut === 'steht' || w.tut === 'trinkt') && !/^(polizei|markt|adventwirt|gassi|musik)$/.test(w.art));
  frei.sort((a, b) => a.u - b.u);
  for (let i = 0; i < frei.length; i++) {
    const a = frei[i];
    if (a.mit) continue;
    let best = null;
    let d0 = 1.9;
    for (let j = i + 1; j < frei.length && frei[j].u - a.u < d0; j++) {
      const d = Math.hypot(frei[j].x - a.x, frei[j].u - a.u);
      if (!frei[j].mit && d < d0 && d > 0.45) {
        d0 = d;
        best = frei[j];
      }
    }
    if (!best) continue;
    for (const [p, q, laut] of [[a, best, 0], [best, a, 1]]) {
      const ziel = Math.atan2(q.x - p.x, -(q.u - p.u));
      // (wer am Tisch oder an der Bude steht, dreht sich nur halb hin: Den Rest macht der Kopf)
      const w = kurz(ziel - p.yaw);
      p.yaw += p.tut === 'trinkt' ? klemme(w, -0.7, 0.7) : w * 0.85;
      p.mit = { seed: a.seed, laut, blick: kurz(ziel - p.yaw) };
    }
  }
  // Nachbarn auf einer Bank
  const sitzt = ws.filter((w) => w.tut === 'sitzt');
  for (const a of sitzt) for (const b of sitzt) {
    if (a === b || a.mit || b.mit || Math.hypot(a.x - b.x, a.u - b.u) > 1.2) continue;
    for (const [p, q, laut] of [[a, b, 0], [b, a, 1]]) p.mit = { seed: a.seed, laut, blick: klemme(kurz(Math.atan2(q.x - p.x, -(q.u - p.u)) - p.yaw), -1, 1) };
  }
}

// --- Bewegung --------------------------------------------------------------------------------------------------------
/**
 * Zeitplan eines Gehenden: von a nach b (u längs der Straße), stehen, umdrehen, zurück, stehen, umdrehen. Er läuft an und
 * bleibt weich stehen; die Stelle im Schritt (p) hängt am Weg, nicht an der Zeit: So steht der Fuß am Boden immer still.
 * out: { u, yaw, p, geht (0 … 1), dreht (0 … 1: macht kleine Schritte auf der Stelle) }.
 */
export function gang(w, t, out) {
  const { L, v, T, zeit, stride } = w;
  const r = LEBEN.anlauf;
  let k = (((t + w.off) % T) + T) % T;
  const zurueck = k >= T / 2;
  if (zurueck) k -= T / 2;
  const yaw = zurueck ? 0 : Math.PI;
  let d = L;
  if (k < zeit) d = k < r ? (v * k * k) / (2 * r) : k < zeit - r ? v * (k - r / 2) : L - (v * (zeit - k) ** 2) / (2 * r);
  out.u = zurueck ? w.b - d : w.a + d;
  out.p = (0.25 + d / stride) % 1;
  out.geht = k < zeit ? weich(Math.min(d, L - d) / (0.42 * stride)) : 0;
  out.dreht = 0;
  out.yaw = yaw;
  const q = (k - zeit - w.pause) / LEBEN.wende;
  if (q > 0) {
    out.yaw = yaw + w.spin * Math.PI * weich(q);
    out.dreht = Math.min(1, 4 * q * (1 - q) * 1.6);
    out.p = 0.25 + q * 1.5;
  }
  return out;
}
/** Rechnet die festen Größen des Zeitplans aus (L Weg, stride Doppelschritt, v Tempo, T Umlauf). */
function plane(w, K) {
  const { a, b, cadence, pause, spin, off } = w.weg;
  Object.assign(w, { a, b, pause, spin, off, L: b - a });
  const voll = HA.DOPPELSCHRITT * HA.beinMass(K) * w.gross;
  // so viele halbe Schritte, dass der letzte genau am Ende des Wegs schließt
  w.stride = w.L / (Math.max(1, Math.round((2 * w.L) / voll)) / 2);
  w.weite = w.stride / voll;
  w.v = w.stride * cadence;
  w.zeit = w.L / w.v + LEBEN.anlauf;
  w.T = 2 * (w.zeit + w.pause + LEBEN.wende);
}

/** Kleine Gewohnheiten im Stehen: alle paar Sekunden etwas anderes. */
function laune(h, w, t) {
  const T = 13;
  const x = t / T + wuerfel(3, w.seed);
  const i = Math.floor(x);
  const f = (x - i) * T;
  const g = Math.min(weich(f / 0.8), weich((T - f) / 0.8));
  const n = Math.floor(wuerfel(i, w.seed + 61) * 9);
  if (n < 2) {
    // die Hände in die Hüften
    HA.hand(h, 1, 0.3, -0.66, 0.1, 1, 0.1, -0.7, g);
    HA.hand(h, -1, 0.3, -0.66, 0.1, 1, 0.1, -0.7, g);
  } else if (n === 2 || n === 3) {
    // die Arme verschränkt
    HA.hand(h, 1, -0.3, -0.44, 0.36, 0.8, -0.7, 0.2, g);
    HA.hand(h, -1, -0.26, -0.5, 0.42, 0.8, -0.7, 0.2, g);
  } else if (n === 4) {
    // auf die Uhr sehen
    const s = g * weich((f - 2) / 0.6) * weich((6 - f) / 0.6);
    HA.hand(h, 1, -0.12, -0.3, 0.52, 0.8, -0.4, 0.1, s);
    h[H.kx] += 0.34 * s;
    h[H.ky] += (0.1 - h[H.ky]) * s;
  } else if (n === 5) {
    // sich am Kopf kratzen
    const s = g * weich((f - 3) / 0.7) * weich((6.5 - f) / 0.7);
    HA.hand(h, -1, 0.02, 0.44 + 0.02 * Math.sin(t * 11), 0.16, 1, -0.2, 0.4, s);
    h[H.kz] -= 0.1 * s;
  }
}

/**
 * Haltung des Darstellers w zur Zeit t in h; out: Ort und Blick { x, u, yaw, p, geht, dreht, hund }. carU: Ort des
 * Wagens (m ab Ortsbeginn, null: keiner da), regen 0 … 1.
 */
export function stellung(w, t, carU, regen, h, out) {
  const { seed, look } = w;
  out.x = w.x;
  out.u = w.u;
  out.yaw = w.yaw;
  out.p = 0;
  out.geht = 0;
  out.dreht = 0;
  // wie nah der Wagen ist und wo er steht (Winkel zum Blick der Figur)
  if (w.weg) gang(w, t, out);
  else if (w.tut === 'geht') {
    // (als fester Baustein, people.js: mitten im Schritt)
    out.p = 0.03;
    out.geht = 1;
  }
  let wagen = 0;
  let rel = 0;
  if (carU !== null) {
    const dx = STREET.lane - out.x;
    const dz = out.u - carU;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 34) {
      rel = kurz(Math.atan2(dx, dz) - out.yaw);
      wagen = weich((34 - d) / 12);
    }
  }
  // Grundhaltung
  if (w.tut === 'sitzt') HA.sitzen(h, w.K, 0.475 / w.gross, t, seed);
  else if (w.tut === 'schild') HA.schildhalten(h, w.K, t, seed);
  else HA.stehen(h, t, seed, STILL[w.tut] ?? OFFEN);
  if (out.geht > 0 || out.dreht > 0) {
    GEHT.a = out.geht > 0 ? w.weite : 0.36;
    GEHT.arme = w.frei;
    HA.gehen(G, out.p, GEHT);
    HA.umsehen(G, t, seed, 0.45);
    HA.mische(h, G, out.geht > 0 ? out.geht : out.dreht);
  }
  const ruht = 1 - Math.max(out.geht, out.dreht);
  const mit = w.mit;
  if (w.tut === 'steht' || w.tut === 'geht') {
    if (mit) {
      const x = weich((wechsel(t, 5.5, 0.6, mit.seed + 71) - 0.5) * 4 + 0.5);
      HA.reden(h, t, mit.laut ? x : 1 - x, seed);
      h[H.ky] += (mit.blick - h[H.ky]) * 0.75;
    } else if (w.laune && ruht > 0) {
      if (ruht < 1) M.set(h);
      laune(h, w, t);
      if (ruht < 1) for (let i = 0; i < h.length; i++) h[i] = M[i] + (h[i] - M[i]) * ruht;
    }
  } else if (w.tut === 'sitzt' && mit) {
    const x = weich((wechsel(t, 5.5, 0.6, mit.seed + 71) - 0.5) * 4 + 0.5);
    h[H.ky] += (mit.blick - h[H.ky]) * 0.8;
    h[H.ry] += mit.blick * 0.2;
    if ((mit.laut ? x : 1 - x) > 0) HA.hand(h, 1, 0.12, -0.42 + 0.08 * Math.sin(t * 3.1), 0.55, 0.7, -0.6, -0.4, (mit.laut ? x : 1 - x) * 0.8);
  }
  // Was jemand in den Händen hat
  if (w.tut === 'spielt') HA.spielen(h, t, seed);
  if (look.tasche === 'becher') HA.trinken(h, t, seed);
  if (look.stock) HA.hand(h, 1, 0.12, -0.72, 0.26 + (out.geht > 0 ? 0.1 * out.geht * Math.cos(Math.PI * 2 * out.p) : 0), 0.5, -0.2, -1);
  if (look.hund) HA.hand(h, 1, 0.12, -0.8, 0.2, 0.4, -0.2, -1);
  if (look.ballon) HA.hand(h, 1, 0.2, -0.34, 0.32, 0.6, -0.7, -0.3);
  let telefon = 0;
  if (look.telefon && w.tut !== 'filmt') {
    // eine Weile aufs Telefon, dann wieder in die Welt
    telefon = weich((wechsel(t, 11, 0.9, seed + 81) - 0.42) * 8) * (1 - 0.8 * wagen);
    HA.telefon(h, t, telefon, seed);
  }
  if (look.schirm) {
    const s = weich(regen * 4);
    h[H.schirm] = s;
    if (s > 0) HA.hand(h, -1, 0.02, -0.25, 0.42, 0.8, -0.8, -0.1, s);
  }
  if (w.tut === 'filmt') HA.filmen(h, t, 1, seed);

  // Der Wagen kommt: hinschauen, winken, jubeln
  if (wagen > 0) {
    // (wer ihn im Rücken hat, sieht ihm nicht nach)
    const g = wagen * w.neugier * weich((2.5 - Math.abs(rel)) / 0.6) * (1 - 0.5 * out.geht);
    h[H.ky] += (klemme(rel, -1.15, 1.15) - h[H.ky]) * g;
    h[H.kx] += (0.04 - h[H.kx]) * g * 0.6;
    if (w.tut !== 'sitzt' && w.tut !== 'schild') h[H.ry] += klemme(rel, -0.7, 0.7) * 0.3 * g;
    if (w.winkt && g > 0.3) HA.winken(h, t, w.winkArm, weich((g - 0.3) / 0.4), seed);
  }
  if (w.tut === 'winkt') {
    const g = Math.max(weich((wechsel(t, 6.5, 0.6, seed + 91) - 0.55) * 6), wagen);
    HA.winken(h, t, w.winkArm, g, seed);
  } else if (w.tut === 'jubelt') {
    const g = Math.max(weich((wechsel(t, 5, 0.5, seed + 91) - 0.35) * 6), wagen);
    HA.jubeln(h, t, g, seed);
  }
  return out;
}
const G = HA.neueHaltung();
const M = HA.neueHaltung();
const GEHT = { a: 1, arme: 1 };
const OFFEN = { neugier: 1 };
const STILL = { spielt: { neugier: 0.3 }, filmt: { neugier: 0.15 } };

/**
 * Gibt dem Darsteller w alles, was fest ist: Aussehen (garderobe.js, passend zu grad °C), Maße, Farben, Gewohnheiten. o: was
 * er dabeihat ({ telefon, becher, schirm, ballon }, ohne: ausgewürfelt).
 */
export function besetze(w, grad = 17, o = null) {
  const r = (i) => wuerfel(i, w.seed);
  const erwachsen = !/^(kind|adventkind)$/.test(w.art);
  if (!o) {
    o = { schirm: erwachsen && w.tut !== 'sitzt' && w.tut !== 'schild' && r(1) < 0.45, becher: w.tut === 'trinkt', telefon: w.tut === 'filmt' };
    if (/^(steht|geht|sitzt)$/.test(w.tut) && /^(mann|frau|frau2|fan|fan2|gassi)$/.test(w.art) && !w.mit) o.telefon = r(2) < 0.24;
    if (w.art === 'kind' && w.tut !== 'sitzt') o.ballon = r(3) < 0.22;
    if (/^advent(mann|frau)$/.test(w.art) && w.tut === 'steht') o.becher = r(4) < 0.4;
  }
  const look = kleide(w.art, w.seed, grad, o);
  // (wer ein Schild hochhält, hat nichts in den Händen)
  if (w.tut === 'schild') for (const k of ['tasche', 'stock', 'telefon', 'schirm', 'ballon', 'gitarre', 'umhaenge']) delete look[k];
  w.look = look;
  w.gross = look.gross;
  w.K = koerper(look);
  w.farben = fachFarben(look.farben);
  w.neugier = r(5) < 0.82 ? 1 : 0.25;
  w.winkt = r(6) < (erwachsen ? 0.14 : 0.6) && !look.gitarre && w.tut !== 'schild';
  w.winkArm = look.tasche === 'becher' || look.telefon || look.schirm ? 1 : look.hund || look.stock || look.ballon || look.tasche || r(7) < 0.35 ? -1 : 1;
  w.laune = !look.gitarre && !look.tasche && !look.stock && !look.hund && !look.ballon && !look.schirm && !look.telefon && !look.schuerze;
  w.frei = 1;
  w.weite = 1;
  if (w.weg) plane(w, w.K);
  return w;
}

// --- Netze -----------------------------------------------------------------------------------------------------------
const B = HA.neueGelenke();
const HALTUNG = HA.neueHaltung();
const ORT = { x: 0, u: 0, yaw: 0, p: 0, geht: 0, dreht: 0 };
const HUND = { p: 0, gang: 0, sitz: 0, t: 0, seed: 1, wedeln: 0.5 };
/** Gelenke um den Ursprung mit m skalieren und nach (x, y, z) schieben. */
function setze(m, x, y, z) {
  for (let i = 0; i < GELENKE * 12; i += 12) {
    for (let k = 0; k < 9; k++) B[i + k] *= m;
    B[i + 9] = B[i + 9] * m + x;
    B[i + 10] = B[i + 10] * m + y;
    B[i + 11] = B[i + 11] * m + z;
  }
}
/** Dieselbe Tönung wie der Baukasten (citycore.js Bau mit fade 0,9 und low 0,84): unten am Boden etwas dunkler. */
const schatten = (y) => {
  const t = Math.min(1, Math.max(0, y) / 0.9);
  return 0.84 + 0.16 * t * (2 - t);
};

/** Farben, Schatten am Boden und Dreiecke des Darstellers w in der Form g (figurNetz) ab Ecke v und Platz i in die Listen. */
function faerbe(w, g, { C, A, I }, v, i) {
  for (const t of g.teile) {
    const eigen = t.eigen ?? t.n;
    for (let e = 0; e < eigen; e++) {
      const q = t.f[e] * 3;
      const s = (t.flach[e] ? 1 : schatten(t.y[e])) * t.k[e];
      const c = (v + e) * 3;
      C[c] = w.farben[q] * s;
      C[c + 1] = w.farben[q + 1] * s;
      C[c + 2] = w.farben[q + 2] * s;
      A[v + e] = formWert(t.flach[e] ? null : t.y[e] / 0.09, FIGUR);
    }
    // (runde Form: Die neuen Ecken liegen zwischen zwei anderen, ihre Farbe auch)
    for (let e = eigen, k = 0; e < t.n; e++, k += 3) {
      const a = v + t.kanten[k];
      const b = v + t.kanten[k + 1];
      for (let q = 0; q < 3; q++) C[(v + e) * 3 + q] = (C[a * 3 + q] + C[b * 3 + q]) / 2;
      A[v + e] = (A[a] + A[b]) / 2;
    }
    for (let e = 0; e < t.i.length; e++) I[i + e] = t.i[e] + v;
    v += t.n;
    i += t.i.length;
  }
  return i;
}
/** Leeres Netz für n Ecken und m Plätze der Dreiecksliste. */
function leeresNetz(core, name, n, m) {
  const L = { P: new Float32Array(n * 3), N: new Int8Array(n * 4), C: new Float32Array(n * 3), A: new Float32Array(n), I: n > 65535 ? new Uint32Array(m) : new Uint16Array(m) };
  return ohneWurf(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(L.P, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(L.N, 4, true).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(L.C, 3));
    g.setAttribute('cwForm', new THREE.BufferAttribute(L.A, 1));
    g.setIndex(new THREE.BufferAttribute(L.I, 1));
    const mesh = new THREE.Mesh(huellen(g), core.matte);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return Object.assign(L, { mesh, g, at: g.attributes, lo: Infinity, hi: -1 });
  });
}
/** Eigene Hüllen (update setzt sie), und die Geometrie gehört diesem Ort allein: release() (citycore.js) gibt sie mit ihm frei. */
function huellen(g) {
  g.boundingBox = new THREE.Box3();
  g.boundingSphere = new THREE.Sphere();
  g.userData.merged = true;
  return g;
}

/** Ein Netz für alle Darsteller in der Form lod; jeder hat sein festes Stück Ecken [w.v0[lod], w.v1[lod]) und Dreiecke. */
function* netzRaten(core, ws, lod) {
  let n = 0;
  let m = 0;
  let k = 0;
  for (const w of ws) {
    const g = (w.netze[lod] = figurNetz(w.look, lod));
    w.v0[lod] = n;
    w.i0[lod] = m;
    w.v1[lod] = n += g.n;
    w.i1[lod] = m += g.ecken;
    if (++k % 4 === 0) yield;
  }
  const T = leeresNetz(core, lod ? 'Menschen fern' : 'Menschen nah', n, m);
  for (const w of ws) {
    faerbe(w, w.netze[lod], T, w.v0[lod], w.i0[lod]);
    if (++k % 16 === 0) yield;
  }
  return T;
}

/** Weiche Bodenflecken (citycore.js FLECK): einer je Mensch, der steht oder geht, einer je Hund. */
function fleckNetz(core, ws) {
  let n = 0;
  for (const w of ws) {
    w.f0 = n;
    if (w.tut !== 'sitzt') n += w.look.hund ? 2 : 1;
    w.f1 = n;
  }
  const P = new Float32Array(n * 12);
  const U = new Float32Array(n * 8);
  const I = new Uint16Array(n * 6);
  for (let j = 0; j < n; j++) {
    U.set([0, 0, 1, 0, 1, 1, 0, 1], j * 8);
    I.set([j * 4, j * 4 + 2, j * 4 + 1, j * 4, j * 4 + 3, j * 4 + 2], j * 6);
  }
  return ohneWurf(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
    // (Normalen: sonst ein eigenes Programm, siehe citycore.js fleckGeo)
    g.setAttribute('normal', new THREE.BufferAttribute(fleckNormalen(n * 4), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    const mesh = new THREE.Mesh(huellen(g), core.fleck);
    mesh.name = 'Bodenflecken';
    mesh.renderOrder = -1;
    return { P, mesh, g, at: g.attributes, lo: Infinity, hi: -1 };
  });
}

/** Alle Menschen eines Orts als bewegte Gruppe, am Stück (für Prüfstände). */
export const baueLeben = (core, leute, o) => amStueck(lebenRaten(core, leute, o));
/**
 * Alle Menschen eines Orts, in Teilen (xxl/raten.js). leute: darsteller(), grad: Temperatur im Ort (°C), pad: so viel
 * größer die Hüllen sind, weil der Shader die Welt biegt (city.js BEND_PAD), carU: Ort des Wagens am Anfang (−Infinity:
 * noch weit weg, null: keiner da, dann stehen alle in voller Form). Ergebnis: Gruppe mit userData.update(t, carU).
 */
export function* lebenRaten(core, leute, { grad = 17, pad = 14, carU = null } = {}) {
  const ws = leute.map((w) => ({ ...w, netze: [], v0: [], v1: [], i0: [], i1: [] })).sort((a, b) => (a.weg ? a.weg.a : a.u) - (b.weg ? b.weg.a : b.u) || a.x - b.x);
  paare(ws);
  for (const [i, w] of ws.entries()) {
    if (!w.look) besetze(w, grad);
    w.von = w.weg ? w.weg.a : w.u;
    w.bis = w.weg ? w.weg.b : w.u;
    w.zeigt = -1; // welche Form ihn gerade zeigt (figurNetz lod): 2 ganz nah, 0 nah, 1 fern, −1 keine
    w.takt = NaN;
    w.platz = -1; // sein Platz im Netz der runden Form
    if (i % 8 === 7) yield;
  }
  const n = ws.length;
  const group = ohneWurf(() => new THREE.Group());
  group.name = 'Leben';
  const nah = yield* netzRaten(core, ws, 0);
  const fern = yield* netzRaten(core, ws, 1);
  yield;
  // Die runde Form ist groß, und nur ein paar stehen je neben dem Wagen: Sie teilen sich wenige Plätze
  const [FEIN, NAH] = LEBEN.hoechstens;
  const rundum = leeresNetz(core, 'Menschen ganz nah', FEIN * PLATZ[0], FEIN * PLATZ[1]);
  const plaetze = new Array(FEIN).fill(null);
  const netze = [nah, fern, rundum];
  const fl = fleckNetz(core, ws);
  group.add(...netze.map((T) => T.mesh), fl.mesh);
  // Was geschrieben ist, bleibt angemeldet, bis es auf der Karte liegt: Ein Netz hinter der Kamera lädt erst hoch, wenn es
  // wieder ins Bild kommt
  for (const T of [...netze, fl]) T.at.position.onUpload(() => ((T.lo = Infinity), (T.hi = -1)));
  const neu = (T, lo, hi) => {
    if (lo < T.lo) T.lo = lo;
    if (hi > T.hi) T.hi = hi;
    T.neu = true;
  };
  const hoch = (T) => {
    if (!T.neu) return;
    T.neu = false;
    for (const at of [T.at.position, T.N && T.at.normal]) {
      if (!at) continue;
      at.clearUpdateRanges();
      at.addUpdateRange(T.lo * at.itemSize, (T.hi - T.lo) * at.itemSize);
      at.needsUpdate = true;
    }
  };

  const fleck = (j, ox, oz, fw, fd, x, y, z, c, s) => {
    const cx = x + ox * c + oz * s;
    const cz = z - ox * s + oz * c;
    const a = fl.P;
    let o = j * 12;
    for (let e = 0; e < 4; e++) {
      const lx = (e === 1 || e === 2 ? 0.5 : -0.5) * fw;
      const lz = (e > 1 ? 0.5 : -0.5) * fd;
      a[o] = cx + lx * c + lz * s;
      a[o + 1] = y + FLECK.y;
      a[o + 2] = cz - lx * s + lz * c;
      o += 3;
    }
  };
  /** w in der Form lod zeigen, wie er zur Zeit t dasteht. */
  const zeige = (w, lod, t, wagen, regen) => {
    const { K, gross: m } = w;
    const h = HALTUNG;
    const o = stellung(w, t, wagen, regen, h, ORT);
    const z = -o.u;
    stelleAuf(w, h, o, t);
    setze(m, o.x, w.y, z);
    const T = netze[lod];
    const v0 = lod === 2 ? w.platz * PLATZ[0] : w.v0[lod];
    let v = v0;
    for (const teil of w.netze[lod].teile) {
      gelenkig(teil, B, T.P, T.N, v, 4, 127);
      v += teil.n;
    }
    neu(T, v0, v);
    if (w.f1 > w.f0 && (w.weg || w.fleckT !== o.yaw)) {
      const c = Math.cos(o.yaw);
      const s = Math.sin(o.yaw);
      const g = K.s * m;
      fleck(w.f0, 0, 0, 0.8 * g, 0.7 * g, o.x, w.y, z, c, s);
      if (w.f1 - w.f0 > 1) fleck(w.f0 + 1, DOG_AT[0] * m, (DOG_AT[2] - 0.05) * m, 0.55 * m, 0.8 * m, o.x, w.y, z, c, s);
      neu(fl, w.f0 * 4, w.f1 * 4);
      w.fleckT = o.yaw;
    }
  };
  /** w aus der Form lod nehmen: alle seine Ecken auf einen Punkt. */
  const leere = (w, lod) => {
    const T = netze[lod];
    const v0 = lod === 2 ? w.platz * PLATZ[0] : w.v0[lod];
    const v1 = v0 + w.netze[lod].n;
    T.P.fill(0, v0 * 3, v1 * 3);
    neu(T, v0, v1);
    if (lod !== 2) return;
    plaetze[w.platz] = null;
    w.platz = -1;
  };
  /** w bekommt einen Platz im Netz der runden Form: seine Farben und Dreiecke hinein, der Rest des Platzes bleibt leer. */
  const nimmPlatz = (w) => {
    const g = (w.netze[2] = figurNetz(w.look, 2));
    const p = (w.platz = plaetze.indexOf(null));
    plaetze[p] = w;
    const i0 = p * PLATZ[1];
    rundum.I.fill(0, faerbe(w, g, rundum, p * PLATZ[0], i0), i0 + PLATZ[1]);
    for (const [at, a, len] of [[rundum.at.color, p * PLATZ[0], g.n], [rundum.at.cwForm, p * PLATZ[0], g.n], [rundum.g.index, i0, PLATZ[1]]]) {
      at.addUpdateRange(a * at.itemSize, len * at.itemSize);
      at.needsUpdate = true;
    }
  };

  // Hülle des Stücks von u0 bis u1 (für die Auswahl nach Sicht: Was hinter der Kamera liegt, zeichnet keiner)
  let x0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const w of ws) {
    x0 = Math.min(x0, w.x - 1.3);
    x1 = Math.max(x1, w.x + 1.3);
    y1 = Math.max(y1, w.y + 2.8);
  }
  const huelle = (g, u0, u1) => {
    g.boundingBox.min.set(x0, 0, -u1 - 1.3);
    g.boundingBox.max.set(x1, y1, -u0 + 1.3);
    g.boundingBox.getBoundingSphere(g.boundingSphere);
    g.boundingSphere.radius += pad;
  };
  /** So viele stehen von a (m hinter) bis b (m vor dem Wagen); sind es mehr als hoechstens, rücken beide Grenzen heran. */
  const fenster = ([a, b], wagen, hoechstens, out) => {
    let k = 0;
    for (const w of ws) if (w.bis > wagen - a && w.von < wagen + b && (!w.halter || w.halter.visible)) k++;
    const q = k > hoechstens ? hoechstens / k : 1;
    out[0] = wagen - a * q;
    out[1] = wagen + b * q;
  };
  const F2 = [0, 0];
  const F0 = [0, 0];
  // je Form der erste und der letzte, den sie zeigt, und das Stück Straße dazwischen
  const Z = netze.map(() => ({ a: 0, b: 0, u0: 0, u1: 0 }));

  let lastT = NaN;
  let lastU = NaN;
  const update = (t, wagen = null) => {
    if (t === lastT && Object.is(wagen, lastU)) return;
    lastT = t;
    lastU = wagen;
    const regen = core.uWater ? core.uWater.value.y : 0;
    if (wagen !== null) {
      fenster(LEBEN.ganzNah, wagen, FEIN, F2);
      fenster(LEBEN.nah, wagen, NAH, F0);
    }
    let ferne = 0;
    let feine = 0;
    for (let i = 0; i < n; i++) {
      const w = ws[i];
      if (w.halter && !w.halter.visible) w.soll = -1;
      else if (wagen === null) w.soll = 0;
      else if (w.bis > F2[0] && w.von < F2[1] && feine < FEIN) {
        w.soll = 2;
        feine++;
      } else if (w.bis > F0[0] && w.von < F0[1]) w.soll = 0;
      else if (w.bis > wagen - LEBEN.fern[0] && w.von < wagen + LEBEN.fern[1]) {
        w.soll = 1;
        ferne++;
      } else w.soll = -1;
      if (w.zeigt === w.soll) continue;
      if (w.zeigt >= 0) leere(w, w.zeigt);
      if (w.soll < 0 && w.f1 > w.f0) {
        fl.P.fill(0, w.f0 * 12, w.f1 * 12);
        neu(fl, w.f0 * 4, w.f1 * 4);
        w.fleckT = NaN;
      }
      w.zeigt = -1;
      w.takt = NaN;
    }
    for (const q of Z) {
      q.a = n;
      q.b = -1;
      q.u0 = Infinity;
      q.u1 = -Infinity;
    }
    let j = 0;
    let s0 = n; // wer von den fernen noch einen Schatten wirft
    let s1 = -1;
    for (let i = 0; i < n; i++) {
      const w = ws[i];
      if (w.soll < 0) continue;
      if (w.zeigt !== w.soll) {
        if (w.soll === 2) nimmPlatz(w);
        w.zeigt = w.soll;
      }
      let q = t;
      if (w.soll === 1) {
        // die fernen in drei Dritteln, eins je Bild (bei 60 Bildern je Sekunde)
        const d = Math.floor((3 * j++) / ferne) / 3;
        q = (Math.floor(t * LEBEN.takt - d) + d) / LEBEN.takt;
        if (w.bis > wagen - LEBEN.schatten[0] && w.von < wagen + LEBEN.schatten[1]) {
          if (i < s0) s0 = i;
          s1 = i;
        }
      } else if (wagen !== null && (w.von > wagen + LEBEN.halb || w.bis < wagen - LEBEN.halb / 2)) q = Math.floor(t * 30 + (i & 1) / 2) / 30;
      const z = Z[w.soll];
      if (i < z.a) z.a = i;
      z.b = i;
      if (w.von < z.u0) z.u0 = w.von;
      if (w.bis > z.u1) z.u1 = w.bis;
      if (q === w.takt) continue;
      w.takt = q;
      zeige(w, w.soll, q, wagen, regen);
    }
    for (let f = 0; f < 3; f++) {
      const T = netze[f];
      const { a, b, u0, u1 } = Z[f];
      T.mesh.visible = b >= a;
      if (T.mesh.visible) {
        // (die runde Form zeichnet alle Plätze: Leere haben keine Dreiecke)
        if (f < 2) T.g.setDrawRange(ws[a].i0[f], ws[b].i1[f] - ws[a].i0[f]);
        huelle(T.g, u0, u1);
      }
      hoch(T);
    }
    // (den Schatten der fernen zeichnet nur, wer noch im Schattenbild steht)
    fern.stueck = [fern.g.drawRange.start, fern.g.drawRange.count];
    fern.schatten = s1 >= s0 ? [ws[s0].i0[1], ws[s1].i1[1] - ws[s0].i0[1]] : [0, 0];
    // Bodenflecken: alle vom ersten bis zum letzten, der gezeigt wird
    const a = Math.min(Z[0].a, Z[1].a, Z[2].a);
    let b = Math.max(Z[0].b, Z[1].b, Z[2].b);
    if (wagen !== null) while (b > a && ws[b].von > wagen + LEBEN.flecken) b--;
    fl.mesh.visible = b >= a && ws[b].f1 > ws[a].f0;
    if (fl.mesh.visible) {
      fl.g.setDrawRange(ws[a].f0 * 6, (ws[b].f1 - ws[a].f0) * 6);
      huelle(fl.g, ws[a].von, Math.max(Z[0].u1, Z[1].u1, Z[2].u1));
    }
    hoch(fl);
  };
  fern.mesh.onBeforeShadow = () => fern.g.setDrawRange(...fern.schatten);
  fern.mesh.onAfterShadow = () => fern.g.setDrawRange(...fern.stueck);
  update(0, carU);
  group.userData.update = update;
  group.userData.leute = ws;
  group.userData.info = { n, animated: true };
  return group;
}

/** Platz für eine Figur im Netz der runden Form: so viele Ecken und so viele Einträge der Dreiecksliste (leben-test prüft es). */
export const PLATZ = [2600, 12000];

/** Gelenke des Darstellers w für die Haltung h am Ort o, noch um den Ursprung und in seiner Grundgröße (setze). */
export function stelleAuf(w, h, o, t, G0 = B) {
  const { K } = w;
  HA.gelenke(K, h, G0, 0, 0, 0, o.yaw);
  HA.anhang(K, h, G0, 0, 0, 0, o.yaw);
  if (!w.look.hund) return G0;
  const c = Math.cos(o.yaw);
  const s = Math.sin(o.yaw);
  HUND.p = (o.p * 2) % 1;
  HUND.gang = Math.max(o.geht, o.dreht * 0.5);
  HUND.sitz = 1 - weich(HUND.gang * 2.5);
  HUND.t = t;
  HUND.seed = w.seed % 1000;
  HA.hundGelenke(G0, w.look.hund, DOG_AT[0] * c + DOG_AT[2] * s, 0, DOG_AT[2] * c - DOG_AT[0] * s, o.yaw, HUND);
  HA.leine(K, G0);
  return G0;
}
