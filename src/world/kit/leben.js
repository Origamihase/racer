// Stadt-Baukasten, Teil Leben: alle Menschen eines Orts bewegen sich (23.12.2026, Michael: „Ja, die Welt im Spiel soll auch
// in den Städten lebendig werden“). Bis dahin gingen nur die Passanten auf dem Gehweg, alle anderen standen starr in den
// Ortsstücken. Jetzt kommen alle hierher, die Menschen des Plans (layout.js) und die vielen, die stadtleben.js dazu plant: Sie
// gehen, stehen und sehen sich um, reden miteinander, winken, trinken, spielen Gitarre, sitzen auf Bänken, Kinder rennen, und
// wenn Mini Adams Wagen kommt, drehen sie den Kopf.
//
// Körper und Kleidung kommen aus figur.js und garderobe.js, die Bewegungen aus haltung.js. Gezeichnet werden sie in fünf
// Netzen aus Plüsch (pluesch.js, ein eigenes Material): rund (die paar Leute gleich neben der Kamera), voll, sparsam und zweimal ganz
// einfach (für die Ferne; nur die näheren werfen Schatten), dazu die weichen Bodenflecken. Wer hinter der Kamera ist, steht in
// zwei eigenen Netzen für den Rückspiegel. Jeder Durchgang zeichnet nur, was er sehen kann: sechs Aufrufe, egal wie viele
// unterwegs sind. Die Netze haben feste Größen und bestehen aus Kacheln: Wer näher kommt, bekommt im genaueren Netz ein paar
// freie und gibt seine alten zurück. Neu gerechnet wird in jedem Bild nur, wer nah ist; die fernen sind reihum dran (LEBEN).
// Die Bewegung hängt allein von der Zeit und vom Ort des Wagens ab (kein Gedächtnis): Wer zur selben Zeit hinsieht, sieht
// dieselbe Haltung.
import * as THREE from 'three';
import { FLECK, fleckNormalen } from './citycore.js';
import { amStueck, ohneWurf } from '../../util.js';
import { figurNetz, figurRaten, koerper, gelenkig, GELENKE } from './figur.js';
import * as HA from './haltung.js';
import { kleide, fachFarben } from './garderobe.js';
import { STREET, DOG_AT, hashKey } from './layout.js';

const { H, wuerfel, wechsel } = HA;

export const LEBEN = {
  jedes: 18, // bis hier (m) bewegt sich auch die volle Form in jedem Bild
  neben: 0.42, // Kosinus zur Blickrichtung: darunter ist jemand neben dem Bild (65°, das Bild ist auch breit nicht weiter)
  traege: 6, // so oft je Sekunde bewegt sich, wer neben dem Bild steht
  ruhig: 34, // ab hier (m) bewegt sich halb so oft, wer nur steht oder sitzt
  // ohne Rückspiegel zählt hinter dem Auge nur, wessen Schatten noch ins Bild fallen kann (m)
  schatten: 14,
  flecken: 120, // so weit voraus liegen Bodenflecken
  anlauf: 0.7, // so lange (s) kommt jemand in Gang und bleibt stehen
  wende: 1.1, // so lange dreht er sich um
};
/**
 * Die Netze, erst die vor dem Auge, dann die dahinter (hinten: nur der Rückspiegel sieht sie). lod: Form (figurNetz), bis: So
 * weit vom Auge (m) zeigt es jemanden, bleibt: um so viel weiter, wen es schon hat, hoechstens: mehr zeigt es nicht, die
 * nächsten zuerst. takt: So oft je Sekunde bewegen sie sich (0: in jedem Bild). Je Kachel ecken Ecken und liste Einträge der
 * Dreiecksliste (ganze Dreiecke: durch 3 teilbar). Schatten wirft, wer im Kasten der Sonne sein kann (sky.js SHADOW).
 */
export const NETZE = [
  { name: 'Menschen ganz nah', lod: 2, bis: 11, bleibt: 1.12, hoechstens: 6, takt: 0, ecken: 128, liste: 672, kacheln: 224 },
  { name: 'Menschen nah', lod: 0, bis: 34, bleibt: 1.06, hoechstens: 30, takt: 30, ecken: 64, liste: 264, kacheln: 440 },
  { name: 'Menschen weiter weg', lod: 1, bis: 60, bleibt: 1.05, takt: 15, ecken: 32, liste: 126, kacheln: 800 },
  { name: 'Menschen fern', lod: 3, bis: 120, bleibt: 1.04, takt: 10, ecken: 24, liste: 78, kacheln: 1200 },
  { name: 'Menschen ganz fern', lod: 3, bis: 300, bleibt: 1, takt: 6, ecken: 24, liste: 78, kacheln: 2000, ohneSchatten: true },
  { name: 'Menschen dahinter', lod: 1, bis: 34, bleibt: 1.06, takt: 15, ecken: 32, liste: 126, kacheln: 400, hinten: true },
  { name: 'Menschen weit dahinter', lod: 3, bis: 110, bleibt: 1, takt: 6, ecken: 24, liste: 78, kacheln: 1000, hinten: true, ohneSchatten: true },
];
const VORN = NETZE.findIndex((T) => T.hinten);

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

// So viele verschiedene Leute einer Art gibt es in einem Ort; danach kommt wieder der erste. Wer sich gleicht, ist weit
// voneinander entfernt, und jede Figur entsteht nur einmal
const VERSCHIEDEN = { mann: 16, frau: 16, frau2: 12, opa: 7, oma: 8, kind: 12, fan: 10, fan2: 10, gassi: 5, polizei: 5, markt: 3, musik: 2, radler: 4, adventmann: 14, adventfrau: 14, adventkind: 8, adventwirt: 5 };

const NACHTS = { kind: 'fan', adventkind: 'adventmann' };

/**
 * Darsteller aus den Bausteinen eines Plans: items (die Menschen und Hunde des Plans), mehr (wer dazukommt: stadtleben.js
 * lebenPlanen, oder nur plan.walkers als { art, weg }), fans (people.js FANS, mit halter: die Gruppe, mit der sie verschwinden).
 * infoOf: Angaben der Bausteine, grad: Temperatur im Ort, spaet: Es ist Nacht, da ist kein Kind mehr draußen (an seiner Stelle
 * steht jemand Erwachsenes), unter: Bausteine, über denen kein Platz für einen Regenschirm ist (lebenPlanen). hunde: Hunde, zu
 * denen niemand gehört; tafeln: Baustein → wo das Schild hängt, das er hochhält ({ x, y, z, ry }).
 */
export function darsteller(items, mehr, infoOf, { ort = '', fans = [], grad = 17, spaet = false, unter = null, leereSitze } = {}) {
  const leute = [];
  const tafeln = new Map();
  const hunde = items.filter((it) => it.name === 'dog');
  const schilder = new Map();
  for (const it of items) {
    if (it.name === 'dog') continue;
    const info = infoOf(it.name);
    const w = { art: info.person, x: it.x, y: it.y, u: -it.z, yaw: it.ry ?? 0, tut: TUT[info.pose], unter: !!unter?.has(it) };
    if (info.with === 'dog') {
      // der Hund sitzt als eigener Baustein daneben (layout.js, DOG_AT): Beide sind jetzt einer
      const c = Math.cos(w.yaw);
      const s = Math.sin(w.yaw);
      const [hx, hz] = [it.x + DOG_AT[0] * c + DOG_AT[2] * s, it.z - DOG_AT[0] * s + DOG_AT[2] * c];
      const i = hunde.findIndex((q) => Math.hypot(q.x - hx, q.z - hz) < 0.6);
      if (i >= 0) hunde.splice(i, 1);
    }
    leute.push(w);
    schilder.set(w, it);
  }
  for (const f of fans) {
    const { pose, ...w } = f;
    w.tut = TUT[pose];
    leute.push(w);
    schilder.set(w, f);
  }
  if (spaet) for (const w of leute) w.art = NACHTS[w.art] ?? w.art;
  for (const p of mehr) leute.push({ ...p });
  // Kleidung reihum längs der Straße: So gleichen sich nie zwei, die nah beieinander sind
  const amWeg = (w) => (w.bahn ? w.bahn.P[Math.floor((w.s0 / w.bahn.L) * w.bahn.n) * 2 + 1] : w.weg ? w.weg.u0 : w.u);
  const zahl = new Map();
  const reihe = leute.map((q, i) => [amWeg(q), i, q]);
  // Die abwesenden Cafégäste zählen nur hier mit. Bei gleichem Abstand stehen sie wie
  // vorher unmittelbar vor dem nächsten Passanten aus „mehr“. So bleiben Kleidung und Gesten gleich.
  if (leereSitze) {
    const anfang = leute.length - mehr.length;
    for (const { art, u, i } of leereSitze) reihe.push([u, anfang + i - 0.5, { art, tut: 'sitzt' }]);
  }
  for (const [, , w] of reihe.sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const n = zahl.get(w.art) ?? 0;
    zahl.set(w.art, n + 1);
    w.kleid = hashKey(`${ort}|${w.art}|${n % (VERSCHIEDEN[w.art] ?? 8)}`);
    w.seed = hashKey(`${ort}|${w.art}|${n}|${w.tut}`);
  }
  // Die Tafel steht fest, der Mensch darunter hält sie (haltung.js schildhalten): Wie hoch, hängt an seinen Armen
  for (const [w, it] of schilder) if (w.tut === 'schild') tafeln.set(it, tafelLage(besetze(w, grad)));
  return { leute, hunde, tafeln };
}
/** Ort der Tafel, die w hochhält: Unterkante 2 cm unter der Mitte der Hände und 2 cm davor, die Finger schauen vorn heraus. */
export function tafelLage(w) {
  const [y, z] = HA.schildOrt(w.K);
  const v = z * w.gross + 0.018;
  return { x: w.x + Math.sin(w.yaw) * v, y: w.y + y * w.gross - 0.02, z: -w.u + Math.cos(w.yaw) * v, ry: w.yaw };
}

/** Im Café (street.js cafeSet) beginnt die Tischplatte so weit vor der Mitte des Stuhls (m). */
const TISCH = 0.3;

/**
 * Gespräche: Wer eine Gruppe hat (mit.gruppe, stadtleben.js), redet mit ihr; dazu Stehende des Plans, die höchstens 1,9 m
 * auseinander stehen, und Nachbarn auf einer Bank. Danach hat jeder mit = { seed, k (der wievielte), zu: [Winkel zu jedem] }.
 */
function gespraeche(ws) {
  const gruppen = new Map();
  for (const w of ws) if (w.mit) {
    gruppen.set(w.mit.gruppe, [...(gruppen.get(w.mit.gruppe) ?? []), w]);
    w.tisch = /^cafe/.test(w.mit.gruppe);
  }
  const rede = (g, seed) => {
    for (const p of g) {
      const zu = g.map((q) => (q === p ? 0 : w0(p) ? p.mit.blick : kurz(Math.atan2(q.x - p.x, -(q.u - p.u)) - p.yaw)));
      p.mit = { seed, k: g.indexOf(p), zu };
      // (wer selbst redet, schaut den Nächsten an)
      zu[p.mit.k] = zu[(p.mit.k + 1) % g.length];
    }
  };
  const w0 = (p) => !!p.bahn;
  for (const [key, g] of gruppen) {
    if (g.length > 1) rede(g, hashKey(key));
    else g[0].mit = undefined;
  }
  const frei = ws.filter((w) => !w.mit && !w.schaut && !w.hoert && !w.bahn && !w.weg && (w.tut === 'steht' || w.tut === 'trinkt') && !/^(polizei|markt|adventwirt|gassi|musik|radler)$/.test(w.art));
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
    for (const [p, q] of [[a, best], [best, a]]) {
      // (wer am Tisch oder an der Bude steht, dreht sich nur halb hin: Den Rest macht der Kopf)
      const w = kurz(Math.atan2(q.x - p.x, -(q.u - p.u)) - p.yaw);
      p.yaw += p.tut === 'trinkt' ? klemme(w, -0.7, 0.7) : w * 0.85;
    }
    rede([a, best], a.seed);
  }
  const sitzt = ws.filter((w) => w.tut === 'sitzt' && !w.mit);
  for (const a of sitzt) for (const b of sitzt) if (a !== b && !a.mit && !b.mit && Math.hypot(a.x - b.x, a.u - b.u) < 1.2) rede([a, b], a.seed);
}
/**
 * Wer bei Regen seinen Schirm aufspannt: Zwei, die nebeneinander gehen oder beieinander stehen, teilen sich einen, der dann über
 * beiden steht (dach). Sonst stäche der Kopf des einen durch den Schirm des anderen, oder zwei Schirme steckten ineinander.
 * Ergebnis: alle, die ihren nicht brauchen oder dort nicht aufbekommen (unter: stadtleben.js).
 */
function schirme(ws) {
  const ohne = [];
  const offen = []; // Mitten der offenen Schirme: x, u
  const steht = [];
  const zu = (w) => {
    w.schirm = false;
    ohne.push(w);
  };
  for (const w of ws) {
    if (!w.bahn && !w.weg) {
      if (w.tut !== 'sitzt') steht.push(w);
    } else if (w.look.schirm) {
      const v = ws.find((q) => q.bahn && q.bahn === w.bahn && q.s0 === w.s0 && Math.abs(q.quer - w.quer) > 0.3);
      // (links geht, wer ihn in der rechten Hand zwischen beiden trägt; ist der andere groß, hält er ihn höher: Wo der Gehweg eng wird,
      // geht der einen halben Schritt weiter hinten und stach in Fulda mit dem Kopf durch den Rand)
      if (w.weg || v?.quer > w.quer) zu(w);
      else if (v) Object.assign(w.dach, { x: (v.quer - w.quer) / 2 / w.gross, y: w.dach.y + 0.085 + Math.max(0, v.gross - 1.01) / w.gross, z: ((v.laengs - w.laengs) / 2 + 0.12) / w.gross });
      // (nur wer allein geht, hat vor sich Platz, ihn hinunterzuschwenken)
      w.dach.schwenkt = !!w.bahn && !ws.some((q) => q !== w && q.bahn === w.bahn && q.s0 === w.s0);
    }
  }
  const spanntAuf = (w, x, z) => {
    const [c, s] = [Math.cos(w.yaw) * w.gross, Math.sin(w.yaw) * w.gross];
    const [mx, mu] = [w.x + c * x + s * z, w.u + s * x - c * z];
    if (offen.some(([a, b]) => Math.hypot(a - mx, b - mu) < 1.12)) return false;
    // (zugeklappt hält er ihn rechts vorn neben dem Kopf, haltung.js schirmen: Steht dort einer, ginge er beim Aufspannen durch ihn)
    const [kx, ku] = [w.x - 0.31 * c + 0.34 * s, w.u - 0.31 * s - 0.34 * c];
    if (steht.some((q) => q !== w && Math.hypot(q.x - kx, q.u - ku) < 0.42)) return false;
    offen.push([mx, mu]);
    // (steht jemand am Rand darunter, hält er ihn höher)
    const hoch = steht.some((q) => q !== w && Math.abs(Math.hypot(q.x - mx, q.u - mu) - 0.6) < 0.25);
    Object.assign(w.dach, { x, y: w.dach.y + (hoch ? 0.1 : 0), z });
    return true;
  };
  const allein = [];
  for (const w of steht) {
    if (!w.look.schirm) continue;
    if (w.unter) {
      zu(w);
      continue;
    }
    // der Nächste: Steht er vor ihm oder rechts, kommt er mit darunter
    let v = null;
    let d = 1.05;
    for (const q of steht) {
      const e = Math.hypot(q.x - w.x, q.u - w.u);
      if (q !== w && e < d) [v, d] = [q, e];
    }
    const [c, s] = [Math.cos(w.yaw) / w.gross, Math.sin(w.yaw) / w.gross];
    const rechts = v ? c * (v.x - w.x) + s * (v.u - w.u) : 1;
    if (rechts > 0.3) allein.push(w);
    else if (!spanntAuf(w, Math.min(-0.08, 0.42 * rechts), Math.max(0.02, 0.42 * (s * (v.x - w.x) - c * (v.u - w.u))))) zu(w);
  }
  for (const w of allein) if (!spanntAuf(w, w.dach.x, w.dach.z)) zu(w);
  return ohne;
}
/** Kinder an der Hand (hand: dieselbe Gruppe): auf welcher Seite, wie weit weg und wie hoch sich beide Hände treffen. */
function haendchen(ws) {
  const paare = new Map();
  for (const w of ws) if (w.hand) paare.set(w.hand, [...(paare.get(w.hand) ?? []), w]);
  for (const g of paare.values()) {
    if (g.length !== 2) continue;
    const [a, b] = g[0].K.yS * g[0].gross > g[1].K.yS * g[1].gross ? g : [g[1], g[0]];
    const breit = Math.abs(a.quer - b.quer);
    // (gemessen von der Mitte des Großen: etwas neben seiner Hüfte, so hoch, wie das Kind bequem reicht, aber nie tiefer, als
    // der Arm des Großen lang ist: Dann hebt das Kind die Hand)
    const quer = 0.62 * breit - a.K.schulterX * a.gross;
    const tief = a.K.yS * a.gross - Math.sqrt((0.95 * a.K.arm * a.gross) ** 2 - quer * quer - 0.01);
    const hoch = Math.max(Math.min(b.K.yS * b.gross - 0.1, a.K.yS * a.gross - 0.5), tief);
    for (const [w, x, anteil] of [[a, b, 0.62], [b, a, 0.38]]) {
      w.halt = { sx: Math.sign(x.quer - w.quer), x: anteil * breit, y: (hoch / w.gross - w.K.yS) / w.K.arm, z: -anteil, vor: w.laengs - x.laengs, arm: w.K.arm * w.gross, schulter: w.K.schulterX * w.gross };
    }
  }
}
/** Die Hand am Kind (oder am Großen): Sie geht mit, wo der Weg eng wird, und lässt los, wenn beide hintereinander gehen. */
function anDerHand(h, w, out, t) {
  const { halt } = w;
  const vor = halt.vor + Math.sign(w.quer) * 0.8 * out.eng;
  const z = vor * halt.z + 0.045 * Math.sin((Math.PI * 2 * (w.s0 + w.bahn.v * t)) / 1.25);
  HA.hand(h, halt.sx, (halt.x * (1 - out.eng) - halt.schulter) / halt.arm, halt.y, z / halt.arm, 0.5, -0.2, -1, weich((0.62 - Math.abs(vor)) * 4));
}

// --- Bewegung --------------------------------------------------------------------------------------------------------
/**
 * Zeitplan eines Gehenden: von a nach b (u längs der Straße), stehen, umdrehen, zurück, stehen, umdrehen. Er läuft an und
 * bleibt weich stehen; die Stelle im Schritt hängt am Weg, nicht an der Zeit: So steht der Fuß am Boden immer still.
 * out: { u, yaw, geht (0 … 1), dreht (0 … 1: macht kleine Schritte auf der Stelle), zurueck, c (so viele Doppelschritte ist er
 * gegangen), ende (so viele geht er, dann steht er), p (Stelle im Doppelschritt) }.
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
  out.zurueck = zurueck;
  out.u = zurueck ? w.b - d : w.a + d;
  out.c = d / stride;
  out.ende = L / stride;
  out.geht = k < zeit ? weich(Math.min(d, L - d) / (0.42 * stride)) : 0;
  out.dreht = 0;
  out.yaw = yaw;
  const q = (k - zeit - w.pause) / LEBEN.wende;
  if (q > 0) {
    out.yaw = yaw + w.spin * Math.PI * weich(q);
    out.dreht = Math.min(1, 4 * q * (1 - q) * 1.6);
    out.c = q * WENDE;
    out.ende = WENDE;
  }
  out.p = (HA.MITTE + out.c) % 1;
  return out;
}
const WENDE = 1.5; // so viele Doppelschritte macht er beim Umdrehen
/** Rechnet die festen Größen des Zeitplans aus (L Weg, stride Doppelschritt, v Tempo, T Umlauf). */
function plane(w, K) {
  const { a, b, cadence, pause, spin, off } = w.weg;
  Object.assign(w, { a, b, pause, spin, off, L: b - a });
  const voll = HA.DOPPELSCHRITT * HA.beinMass(K) * w.gross * Math.min(1, HA.schrittMax(K));
  // so viele halbe Schritte, dass der letzte genau am Ende des Wegs schließt
  w.stride = w.L / (Math.max(1, Math.round((2 * w.L) / voll)) / 2);
  w.weite = (w.stride / voll) * Math.min(1, HA.schrittMax(K));
  w.v = w.stride * cadence;
  w.zeit = w.L / w.v + LEBEN.anlauf;
  w.T = 2 * (w.zeit + w.pause + LEBEN.wende);
}
/** Wo der Körper von w nach s Metern auf seiner geschlossenen Bahn (stadtleben.js bahn) ist: x, u, yaw und eng. */
function bei(w, s, out) {
  const { P, W, L, n } = w.bahn;
  // (Kind an der Hand: Beide brauchen weniger Platz und kehren nebeneinander um)
  const E = w.hand ? w.bahn.H : w.bahn.E;
  const q = ((((s / L) % 1) + 1) % 1) * n;
  const i = Math.min(n - 1, Math.floor(q));
  const f = q - i;
  const e = E[i] + (E[i + 1] - E[i]) * f;
  const yaw = W[i] + (W[i + 1] - W[i]) * f;
  const quer = w.quer * e;
  out.x = P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * f + Math.cos(yaw) * quer;
  out.u = P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * f + Math.sin(yaw) * quer;
  out.yaw = yaw;
  out.eng = 1 - e;
  return out;
}
/**
 * Unterwegs auf seiner Bahn, ohne stehen zu bleiben: x, u, yaw, eng, c und p. Wer zu zweit geht, geht nebeneinander (quer), wo es
 * eng wird, hintereinander. Zur Bahn passt eine ganze Zahl von Schritten, so schließt sie sich.
 */
export function aufBahn(w, t, out) {
  let s = w.s0 + w.laengs + w.bahn.v * t;
  // (Fangen: mal holt einer auf, mal läuft er davon)
  if (w.fang !== undefined) s += 0.62 * Math.sin(0.83 * t + w.fang * 2.4) + 0.3 * Math.sin(1.37 * t + w.fang * 1.1);
  bei(w, s, out);
  if (out.eng > 0 && w.quer) {
    // (wer weiter innen geht, muss weniger ausweichen)
    s += klemme(w.quer / 0.24, -1, 1) * 0.4 * Math.min(1, 1.5 * out.eng);
    bei(w, s, out);
  }
  const mitte = w.eile ? HA.LAUF_MITTE : HA.MITTE;
  out.c = s / w.stride - mitte;
  out.ende = Infinity;
  out.p = (((s / w.stride) % 1) + 1) % 1;
  return out;
}

/** Ist w nach c Doppelschritten auf seiner Bahn unter einer Markise (0 … 1)? */
function markise(w, c) {
  const { R, L, n } = w.bahn;
  const q = ((((((c + HA.MITTE) * w.stride) / L) % 1) + 1) % 1) * n;
  const i = Math.min(n - 1, Math.floor(q));
  return 1 - R[i] - (R[i + 1] - R[i]) * (q - i);
}

const TRITT = { f: 0, u: 0, von: 0, bis: 0, ab: 1, auf: 1 };
const DORT = { x: 0, u: 0, yaw: 0, eng: 0 };
/**
 * Setzt die Füße eines Gehenden (o: wo sein Körper ist und wie weit er gegangen ist) dorthin, wo sie am Boden stehen, statt sie
 * mit dem Körper mitzunehmen: Ein Fuß steht neben der Stelle, an der der Körper in der Mitte seines Schritts ist, bis er sich
 * hebt, dann schwingt er zur nächsten. So rutscht er nicht, auch nicht in Kurven, beim Anlaufen und beim Umdrehen.
 */
function treten(w, h, o) {
  const { K, gross } = w;
  const q = HA.beinMass(K);
  const [stand, mitte] = w.eile ? [HA.LAUF, HA.LAUF_MITTE] : [HA.STAND, HA.MITTE];
  const a = o.dreht > 0 ? KLEIN : w.weite;
  const c = Math.cos(o.yaw);
  const s = Math.sin(o.yaw);
  for (let sx = 1; sx > -2; sx -= 2) {
    const T = HA.tritt(TRITT, o.c, sx, o.ende, stand, mitte);
    const weg = weich(T.u);
    const n = T.von + (T.bis - T.von) * weg;
    // wo der Körper dort ist, und ob er da nur steht (am Anfang und am Ende seines Wegs)
    let still = 0;
    if (w.bahn) bei(w, (n + mitte) * w.stride, DORT);
    else {
      DORT.x = w.x;
      DORT.yaw = o.dreht > 0 ? (o.zurueck ? 0 : Math.PI) + w.spin * Math.PI * weich(n / o.ende) : o.yaw;
      DORT.u = o.dreht > 0 ? o.u : o.zurueck ? w.b - n * w.stride : w.a + n * w.stride;
      const an = T.von <= 0 || T.von >= o.ende ? 1 : 0;
      still = an + ((T.bis >= o.ende ? 1 : 0) - an) * weg;
    }
    const dreh = kurz(DORT.yaw - o.yaw);
    const lx = sx * (K.hipX + (HA.SPUR + (HA.STEHT[0] - HA.SPUR) * still) * q) * gross;
    const dx = DORT.x - o.x;
    const dz = o.u - DORT.u;
    const x = ((dx * c - dz * s + lx * Math.cos(dreh)) / gross - sx * K.hipX) / q;
    const z = (dx * s + dz * c - lx * Math.sin(dreh)) / (gross * q);
    (w.eile ? HA.laufFuss : HA.fuss)(h, sx > 0 ? H.fL : H.fR, K, T, x, z, dreh + sx * (HA.AUSSEN + (HA.STEHT[1] - HA.AUSSEN) * still), a);
  }
}
const KLEIN = 0.36; // Weite der Schritte beim Umdrehen
function planeBahn(w, K) {
  const { L, v } = w.bahn;
  const voll = HA.DOPPELSCHRITT * HA.beinMass(K) * w.gross * (w.eile ? 1.5 : 1);
  // wer kurze Beine hat, macht mehr Schritte und etwas größere
  const weite = klemme(Math.sqrt(v / ((w.eile ? 1.7 : 1.02) * voll)), 0.62, HA.schrittMax(K));
  w.stride = L / Math.max(1, Math.round(L / (voll * weite)));
  w.weite = (w.stride / voll) * (w.eile ? 1.5 : 1);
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

/** Wer in der Runde gerade redet: setzt REDE.laut (0 … 1: so sehr redet dieser) und REDE.blick (wohin er schaut). */
const REDE = { laut: 0, blick: 0 };
function reihum({ seed, k, zu }, t) {
  const n = zu.length;
  const x = t / 5.5 + wuerfel(5, seed);
  const i = Math.floor(x);
  const f = weich(((x - i) * 5.5) / 0.7);
  const a = Math.floor(wuerfel(i - 1, seed + 71) * n);
  const b = Math.floor(wuerfel(i, seed + 71) * n);
  REDE.laut = (a === k ? 1 - f : 0) + (b === k ? f : 0);
  REDE.blick = zu[a] * (1 - f) + zu[b] * f;
}

/**
 * Haltung des Darstellers w zur Zeit t in h; out: Ort und Blick { x, u, yaw, p, geht, dreht, eng … }. carU: Ort des Wagens (m ab
 * Ortsbeginn, null: keiner da), regen 0 … 1.
 */
export function stellung(w, t, carU, regen, h, out) {
  const { seed, look } = w;
  out.x = w.x;
  out.u = w.u;
  out.yaw = w.yaw;
  out.p = 0;
  out.geht = 0;
  out.dreht = 0;
  out.eng = 0;
  if (w.bahn) {
    aufBahn(w, t, out);
    out.geht = 1;
  } else if (w.weg) gang(w, t, out);
  else if (w.tut === 'geht') {
    // (als fester Baustein, people.js: mitten im Schritt)
    out.p = 0.03;
    out.geht = 1;
  }
  // wie nah der Wagen ist und wo er steht (Winkel zum Blick der Figur)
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
  if (w.tut === 'sitzt') HA.sitzen(h, w.K, 0.475 / w.gross, t, seed, w.tisch ? TISCH / w.gross : 0);
  else if (w.tut === 'schild') HA.schildhalten(h, w.K, t, seed);
  else if (w.eile) HA.rennen(h, out.p, w.weite, w.K);
  else if (out.geht === 1) {
    GEHT.a = w.weite;
    GEHT.K = w.K;
    HA.gehen(h, out.p, GEHT);
    HA.umsehen(h, t, seed, 0.45);
  } else {
    HA.stehen(h, t, seed, STILL[w.tut] ?? (w.schaut || w.hoert ? ACHTET : OFFEN));
    if (out.geht > 0 || out.dreht > 0) {
      GEHT.a = out.geht > 0 ? w.weite : KLEIN;
      GEHT.K = w.K;
      HA.gehen(G, out.p, GEHT);
      HA.umsehen(G, t, seed, 0.45);
      HA.mische(h, G, out.geht > 0 ? out.geht : out.dreht);
    }
  }
  if ((w.bahn || w.weg) && (out.geht > 0 || out.dreht > 0)) treten(w, h, out);
  const ruht = 1 - Math.max(out.geht, out.dreht);
  if (w.mit) {
    reihum(w.mit, t);
    if (w.tut === 'sitzt') {
      h[H.ky] += (klemme(REDE.blick, -1.1, 1.1) - h[H.ky]) * 0.8;
      h[H.ry] += klemme(REDE.blick, -1, 1) * 0.2;
      if (REDE.laut > 0) HA.hand(h, 1, 0.12, -0.42 + 0.08 * Math.sin(t * 3.1), 0.55, 0.7, -0.6, -0.4, REDE.laut * 0.8);
    } else if (w.tut === 'steht') {
      HA.reden(h, t, REDE.laut, seed, !traegtLinks(look));
      h[H.ky] += (klemme(REDE.blick, -1.1, 1.1) - h[H.ky]) * 0.8;
      h[H.ry] += klemme(REDE.blick, -0.8, 0.8) * 0.15;
    } else if (w.tut === 'trinkt') h[H.ky] += (klemme(REDE.blick, -1.1, 1.1) - h[H.ky]) * 0.8;
    else {
      // im Gehen: ab und zu ein Blick zum anderen, wer redet, zeigt etwas mit der Hand
      const g = weich((wechsel(t, 4.3, 0.6, w.mit.seed + w.mit.k) - 0.4) * 5);
      h[H.ky] += (REDE.blick * 0.8 - h[H.ky]) * 0.8 * g;
      if (REDE.laut > 0 && !w.halt) HA.reden(h, t, REDE.laut * 0.55 * g, seed, !traegtLinks(look));
    }
  } else if (w.hoert) {
    // Zuhörer klatschen ab und zu
    HA.klatschen(h, t, weich((wechsel(t, 7, 0.6, seed + 87) - 0.6) * 6), seed);
    h[H.kx] += 0.05 * Math.sin(t * 3.6 + seed);
  } else if (w.laune && ruht > 0 && (w.tut === 'steht' || w.tut === 'geht')) {
    if (ruht < 1) M.set(h);
    laune(h, w, t);
    if (ruht < 1) for (let i = 0; i < h.length; i++) h[i] = M[i] + (h[i] - M[i]) * ruht;
  }
  // Was jemand in den Händen hat
  if (w.halt && w.bahn) anDerHand(h, w, out, t);
  if (w.tut === 'spielt') HA.spielen(h, w.K, t, seed);
  if (look.tasche === 'becher') HA.trinken(h, t, seed);
  if (look.stock) HA.hand(h, 1, 0.12, -0.72, 0.26 + (out.geht > 0 ? 0.1 * out.geht * Math.cos(Math.PI * 2 * out.p) : 0), 0.5, -0.2, -1);
  if (look.hund) HA.hand(h, 1, 0.18, -0.78, 0.25, 0.4, -0.2, -1);
  if (look.ballon) HA.hand(h, 1, 0.2, -0.34, 0.32, 0.6, -0.7, -0.3);
  const auf = look.schirm ? klemme((regen - w.dach.ab) / 0.3, 0, 1) : 0;
  if (look.telefon && w.tut !== 'filmt') {
    // eine Weile aufs Telefon, dann wieder in die Welt; kommt Regen, steckt er es ein, bevor er nach dem Schirm greift (schirmen)
    h[H.eingesteckt] = weich(auf * 10);
    const telefon = weich((wechsel(t, 11, 0.9, seed + 81) - 0.42) * 8) * (1 - 0.8 * wagen) * (1 - h[H.eingesteckt]);
    HA.telefon(h, t, telefon, seed);
  }
  if (look.schirm) HA.schirmen(h, w.K, auf, w.dach, out.eng, regen > 0 && w.bahn ? markise(w, out.c) : 0);
  if (w.tut === 'filmt') HA.filmen(h, t, 1, seed, !traegtLinks(look));
  // (hält die Hand, mit der er winkt, gerade den Schirm, winkt er nicht)
  const frei = w.winkArm < 0 ? 1 - weich(auf * 5) : w.winkArm;

  // Jemand steht vor ihm am Tresen (scenes/marktkauf.js): Den sieht er an, nicht den Wagen. Wer redet, zeigt etwas mit den
  // Händen, wer zuhört, nickt
  if (w.kunde) {
    HA.reden(h, t, w.kunde.laut, seed, !traegtLinks(look));
    h[H.ky] = w.kunde.blick;
    h[H.ry] += w.kunde.blick * 0.3;
    return out;
  }

  // Der Wagen kommt: hinschauen, winken, jubeln
  if (wagen > 0 && !w.eile) {
    // (wer ihn im Rücken hat, sieht ihm nicht nach, und wer geht, schaut dabei auch noch, wohin er geht)
    const da = wagen * w.neugier * weich((2.5 - Math.abs(rel)) / 0.6) * (w.hoert ? 0.3 : 1);
    const g = da * (1 - 0.5 * out.geht);
    h[H.ky] += (klemme(rel, -1.15, 1.15) - h[H.ky]) * g;
    h[H.kx] += (0.04 - h[H.kx]) * g * 0.6;
    if (w.tut !== 'sitzt' && w.tut !== 'schild') h[H.ry] += klemme(rel, -0.7, 0.7) * 0.3 * g;
    if (w.winkt && da > 0.3) HA.winken(h, t, w.winkArm, weich((da - 0.3) / 0.4) * frei, seed);
  }
  if (w.tut === 'winkt') {
    const g = Math.max(weich((wechsel(t, 6.5, 0.6, seed + 91) - 0.55) * 6), wagen);
    HA.winken(h, t, w.winkArm, g * frei, seed);
  } else if (w.tut === 'jubelt') {
    const g = Math.max(weich((wechsel(t, 5, 0.5, seed + 91) - 0.35) * 6), wagen);
    HA.jubeln(h, t, g, seed, !traegtLinks(look));
  }
  return out;
}
const G = HA.neueHaltung();
const M = HA.neueHaltung();
const GEHT = { a: 1, K: null };
const OFFEN = { neugier: 1 };
const ACHTET = { neugier: 0.35 };
const STILL = { spielt: { neugier: 0.3 }, filmt: { neugier: 0.15 } };
/** Trägt er links eine Tasche, einen Stock oder die Leine? Dann hebt er diese Hand nicht (ein Ballon darf mit hoch). */
const traegtLinks = (look) => !!(look.stock || look.hund || (look.tasche && look.tasche !== 'becher'));

// Wer einen Regenschirm dabeihaben kann (Art und was er tut): Der Wirt steht in seiner Bude, die Polizei trägt eine Mütze
const SCHIRMT = /^(mann|frau2?|opa|oma|fan2?|gassi|radler|adventmann|adventfrau)_(steht|geht|winkt)$/;
/**
 * Gibt dem Darsteller w alles, was fest ist: Aussehen (garderobe.js, passend zu grad °C), Maße, Farben, Gewohnheiten. o: was
 * er dabeihat ({ telefon, becher, schirm, ballon }, ohne: ausgewürfelt). schrank: Map, in der ein Ort seine Figuren sammelt:
 * Wer gleich aussieht, teilt sich Maße, Farben und Netze.
 */
export function besetze(w, grad = 17, o = null, schrank = null) {
  const kleid = w.kleid ?? w.seed;
  const k = (i) => wuerfel(i, kleid);
  const r = (i) => wuerfel(i, w.seed);
  const erwachsen = !/^(kind|adventkind)$/.test(w.art);
  if (!o) {
    o = { schirm: SCHIRMT.test(`${w.art}_${w.tut}`) && !w.hand && w.schirm !== false && k(1) < 0.6, becher: w.tut === 'trinkt', telefon: w.tut === 'filmt' };
    if (/^(steht|geht|sitzt)$/.test(w.tut) && /^(mann|frau|frau2|fan|fan2|gassi)$/.test(w.art) && !w.mit && !w.hand && !w.hoert) o.telefon = k(2) < 0.26;
    if (w.art === 'kind' && w.tut !== 'sitzt' && !w.eile && !w.hand) o.ballon = k(3) < 0.22;
    if (/^advent(mann|frau)$/.test(w.art) && w.tut === 'steht') o.becher = k(4) < 0.4;
  }
  // (wer ein Schild hochhält, ein Kind führt oder rennt, hat nichts in den Händen; gerannt wird in Hosen)
  const leer = w.eile ? 3 : w.tut === 'schild' ? 2 : w.hand || w.hoert ? 1 : 0;
  const key = `${w.art}|${kleid}|${grad}|${leer}|${+!!o.schirm}${+!!o.becher}${+!!o.telefon}${+!!o.ballon}`;
  let fig = schrank?.get(key);
  if (!fig) {
    const look = kleide(w.art, kleid, grad, o);
    if (leer) for (const q of ['tasche', 'stock', 'telefon', 'ballon', 'schirm']) delete look[q];
    if (leer > 1) for (const q of ['gitarre', 'umhaenge']) delete look[q];
    if (leer > 2) {
      if (look.oben === 'kleid') look.oben = 'tshirt';
      if (look.unten !== 'shorts') look.unten = 'hose';
      for (const q of ['rockLang', 'eng']) delete look[q];
    }
    fig = { look, K: koerper(look), farben: fachFarben(look.farben), netze: [null, null, null, null] };
    schrank?.set(key, fig);
  }
  const { look, K } = fig;
  Object.assign(w, { fig, look, K, gross: look.gross, farben: fig.farben, quer: w.quer ?? 0, laengs: w.laengs ?? 0 });
  w.neugier = r(5) < 0.82 ? 1 : 0.25;
  // Er winkt mit der freien Hand: links (1) trägt er Tasche, Stock, Leine oder Ballon, rechts (-1) Becher, Telefon oder Schirm. Sind
  // beide voll (0), winkt er nicht
  const links = traegtLinks(look) || look.ballon;
  const rechts = look.tasche === 'becher' || look.telefon;
  w.winkArm = links ? (rechts ? 0 : -1) : rechts || look.schirm || r(7) >= 0.35 ? 1 : -1;
  w.winkt = r(6) < (erwachsen ? 0.12 : 0.55) && !look.gitarre && w.tut !== 'schild' && !w.hand && w.winkArm !== 0;
  w.laune = !look.gitarre && !look.tasche && !look.stock && !look.hund && !look.ballon && !look.schirm && !look.telefon && !look.schuerze;
  // (ab: So stark regnet es, wenn er den Schirm aufspannt)
  w.dach = { x: -0.08, y: (1.99 + 0.04 * r(8)) / look.gross, z: 0.26, ab: 0.03 + 0.22 * r(9) };
  w.weite = 1;
  if (w.bahn) planeBahn(w, K);
  else if (w.weg) plane(w, K);
  return w;
}

// --- Netze -----------------------------------------------------------------------------------------------------------
const B = HA.neueGelenke();
const HALTUNG = HA.neueHaltung();
const ORT = { x: 0, u: 0, yaw: 0, p: 0, geht: 0, dreht: 0, eng: 0, c: 0, ende: 0, zurueck: false };
const HUND = { p: 0, weg: 1, gang: 0, sitz: 0, t: 0, seed: 1, wedeln: 0.5 };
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
function faerbe(w, g, { C, S, Z, I }, v, i) {
  for (const t of g.teile) {
    const eigen = t.eigen ?? t.n;
    S.set(t.stoff, v * 4);
    Z.set(t.naht, v * 4);
    for (let e = 0; e < eigen; e++) {
      const q = t.f[e] * 3;
      const s = (t.flach[e] ? 1 : schatten(t.y[e])) * t.k[e];
      const c = (v + e) * 3;
      C[c] = w.farben[q] * s;
      C[c + 1] = w.farben[q + 1] * s;
      C[c + 2] = w.farben[q + 2] * s;
    }
    // (runde Form: Die neuen Ecken liegen zwischen zwei anderen, ihre Farbe auch)
    for (let e = eigen, k = 0; e < t.n; e++, k += 3) {
      const a = v + t.kanten[k];
      const b = v + t.kanten[k + 1];
      for (let q = 0; q < 3; q++) C[(v + e) * 3 + q] = (C[a * 3 + q] + C[b * 3 + q]) / 2;
    }
    for (let e = 0; e < t.i.length; e++) I[i + e] = t.i[e] + v;
    v += t.n;
    i += t.i.length;
  }
  return i;
}
/** Eigene Hüllen (update setzt sie), und die Geometrie gehört diesem Ort allein: release() (citycore.js) gibt sie mit ihm frei. */
function huellen(g) {
  g.boundingBox = new THREE.Box3();
  g.boundingSphere = new THREE.Sphere();
  g.userData.merged = true;
  return g;
}

/**
 * Alle Felder eines Darstellers. Jeder hat sie alle, in dieser Reihenfolge: So findet der Browser sie beim Rechnen ohne Suche
 * (mit 29 verschiedenen Sorten Darstellern in einem Ort dauerte jedes Bild ein Fünftel länger). undefined: hat nicht jeder.
 */
const DARSTELLER = {
  // aus dem Plan (darsteller, stadtleben.js)
  art: '', tut: '', x: 0.5, y: 0.5, u: 0.5, yaw: 0.5, kleid: undefined, seed: 0, bahn: undefined, s0: undefined, weg: undefined, mit: undefined,
  hand: undefined, eile: undefined, fang: undefined, hoert: undefined, schaut: undefined, schirm: undefined, unter: undefined, halter: undefined, tisch: false,
  // wen er gerade bedient (scenes/marktkauf.js): { blick: Winkel zu ihm, laut: 0 … 1, so sehr redet er selbst }
  kunde: null,
  // was fest ist (besetze, plane, planeBahn, haendchen)
  fig: null, look: null, K: null, farben: null, gross: 0.5, quer: 0.5, laengs: 0.5, neugier: 0.5, winkt: false, winkArm: 1, laune: false,
  ruhig: false, dach: null, halt: undefined, weite: 0.5, stride: undefined, a: 0.5, b: 0.5, pause: 0.5, spin: 1, off: 0.5, L: 0.5, v: undefined, zeit: 0.5, T: 0.5,
  // wo er gerade ist und welches Netz (NETZE) ihn zeigt, −1 keins; kachel: sein Platz darin, takt: Zeit seiner Haltung, d: Abstand
  // vom Auge, hinter und neben: Er steht hinter ihm oder neben dem Bild, soll: das Netz, in das er gehört
  zeigt: -1, kachel: -1, takt: NaN, d: Infinity, hinter: false, neben: false, soll: -1, ox: 0.5, ou: 0.5, oyaw: 0.5, hx: 0.5, hz: 0.5,
};

/** Ein leeres Netz (NETZE) mit Platz für kacheln Kacheln. */
function kachelnetz(core, art, kacheln) {
  const { name, ecken, liste, ohneSchatten } = art;
  const n = kacheln * ecken;
  const m = kacheln * liste;
  const T = {
    ...art, kacheln, voll: new Uint8Array(kacheln), ende: 0, zahl: 0,
    P: new Float32Array(n * 3), N: new Int8Array(n * 4), C: new Float32Array(n * 3), S: new Int16Array(n * 4), Z: new Int16Array(n * 4), I: n > 65535 ? new Uint32Array(m) : new Uint16Array(m),
  };
  return ohneWurf(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(T.P, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(T.N, 4, true).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(T.C, 3));
    g.setAttribute('cwStoff', new THREE.BufferAttribute(T.S, 4, true));
    g.setAttribute('cwNaht', new THREE.BufferAttribute(T.Z, 4, true));
    g.setIndex(new THREE.BufferAttribute(T.I, 1));
    const mesh = new THREE.Mesh(huellen(g), core.pluesch);
    mesh.name = name;
    mesh.castShadow = !ohneSchatten;
    mesh.receiveShadow = true;
    return Object.assign(T, { mesh, g, at: g.attributes, lo: Infinity, hi: -1 });
  });
}
/** Ein winziges Stück Stoff weit unter dem Boden: Damit entsteht ihr Programm schon beim Laden (main/aufwaermen.js). */
export function stoffMuster(core) {
  const { mesh, P, N, I } = kachelnetz(core, { name: 'Stoffmuster', ecken: 3, liste: 3 }, 1);
  P.set([0.01, 0, 0.01], 3);
  P.set([0.01, 0, -0.01], 6);
  for (let e = 0; e < 3; e++) N[e * 4 + 1] = 127;
  I.set([0, 1, 2]);
  mesh.frustumCulled = false;
  mesh.position.y = -50;
  return mesh;
}
/** Der erste freie Platz für die Figur g im Netz T (Nummer der Kachel) oder −1. */
function platzFuer(T, g) {
  const n = Math.max(Math.ceil(g.n / T.ecken), Math.ceil(g.ecken / T.liste));
  for (let i = 0, k = 0; i < T.kacheln; i++) {
    k = T.voll[i] ? 0 : k + 1;
    if (k < n) continue;
    const a = i - n + 1;
    T.voll.fill(1, a, i + 1);
    T.ende = Math.max(T.ende, i + 1);
    return a;
  }
  return -1;
}
/**
 * Neues in einem Attribut anmelden, damit nur dieses Stück zur Karte geht. Sind es viele (nach einem Schnitt zieht jeder um, das
 * wären Hunderte einzelne Aufrufe), geht eines, das sie alle umfasst.
 */
function melde(at, von, zahl) {
  let lo = von * at.itemSize;
  let hi = lo + zahl * at.itemSize;
  if (at.updateRanges.length >= STUECKE) {
    for (const r of at.updateRanges) {
      lo = Math.min(lo, r.start);
      hi = Math.max(hi, r.start + r.count);
    }
    at.clearUpdateRanges();
  }
  at.addUpdateRange(lo, hi - lo);
  at.needsUpdate = true;
}
const STUECKE = 8;

/** Weiche Bodenflecken (citycore.js FLECK) für n Menschen und Hunde: je Bild von vorn gefüllt. */
function fleckNetz(core, n) {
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
    return { P, mesh, g, at: g.attributes };
  });
}

/**
 * Jemand für sich, den eine Szene stellt und nicht der Ort: Walte hinter dem Zielbrunnen (city.js), der Hausmeister vor der Großfamilie
 * (xxl/lafamila.js). Er ist aus demselben Stoff und hat dieselben Formen wie alle, je Form ein Netz, von denen eines zu sehen
 * ist. look: Steckbrief (people.js), pad: wie bei lebenRaten. Ergebnis: Gruppe, er steht in ihrem Ursprung und schaut nach +z, mit
 * userData.zeige(h, d, hub, t): in der Haltung h (haltung.js), wie ihn das Auge aus d Metern sieht, hub Meter über dem Boden. Hat er
 * einen Hund (look.hund), sitzt der links vor ihm; t – Zeit für Rute und Kopf, userData.hund(B, K) stellt seine Gelenke noch anders.
 */
export function* einzelnerRaten(core, look, { pad = 14 } = {}) {
  const w = { look, K: koerper(look), farben: fachFarben(look.farben), gross: 1, seed: 7 };
  const formen = [];
  for (const art of NETZE.slice(0, VORN - 1)) {
    const g = yield* figurRaten(look, art.lod);
    const T = kachelnetz(core, { ...art, ecken: g.n, liste: g.ecken }, 1);
    faerbe(w, g, T, 0, 0);
    T.mesh.visible = false;
    formen.push(Object.assign(T, { teile: g.teile }));
  }
  const fl = fleckNetz(core, 1);
  const [b, l] = [0.4 * w.K.s, 0.35 * w.K.s];
  fl.P.set([-b, FLECK.y, -l, b, FLECK.y, -l, b, FLECK.y, l, -b, FLECK.y, l]);
  for (const { g } of [...formen, fl]) {
    g.boundingBox.set(new THREE.Vector3(-1.4, 0, -1.4), new THREE.Vector3(1.4, 2.8, 1.4)).getBoundingSphere(g.boundingSphere);
    g.boundingSphere.radius += pad;
  }
  const group = ohneWurf(() => new THREE.Group());
  group.add(...formen.map((T) => T.mesh), fl.mesh);
  group.userData.zeige = (h, d = 0, hub = 0, t = 0) => {
    const T = formen.find((q) => d < q.bis * (q.mesh.visible ? q.bleibt : 1)) ?? formen.at(-1);
    for (const q of formen) q.mesh.visible = q === T;
    stelleAuf(w, h, VORNE, t);
    group.userData.hund?.(B, w.K);
    setze(1, 0, hub, 0);
    let v = 0;
    for (const teil of T.teile) {
      gelenkig(teil, B, T.P, T.N, v, 4, 127);
      v += teil.n;
    }
    T.at.position.needsUpdate = T.at.normal.needsUpdate = true;
  };
  return group;
}
const VORNE = { yaw: 0, p: 0, geht: 0, dreht: 0 };

/** Alle Menschen eines Orts als bewegte Gruppe, am Stück (für Prüfstände). */
export const baueLeben = (core, leute, o) => amStueck(lebenRaten(core, leute, o));
/**
 * Alle Menschen eines Orts, in Teilen (xxl/raten.js). leute: darsteller(), grad: Temperatur im Ort (°C), pad: so viel
 * größer die Hüllen sind, weil der Shader die Welt biegt (city.js BEND_PAD), carU: Ort des Wagens am Anfang (−Infinity:
 * noch weit weg, null: keiner da, dann stehen alle in voller Form). Ergebnis: Gruppe mit userData.update(t, carU, auge); auge:
 * { x, u, rx, ru, kamera, spiegel } Ort und Blickrichtung der Kamera im Ort, sie selbst und ob es einen Rückspiegel gibt (ohne:
 * am Steuer).
 */
export function* lebenRaten(core, leute, { grad = 17, pad = 14, carU = null } = {}) {
  const ws = leute.map((w) => Object.assign({ ...DARSTELLER }, w));
  gespraeche(ws);
  yield;
  const schrank = new Map();
  for (const [i, w] of ws.entries()) {
    besetze(w, grad, null, schrank);
    w.ruhig = !w.bahn && !w.weg && /^(steht|sitzt|trinkt|filmt|schild)$/.test(w.tut);
    w.ox = w.x; // wo er zuletzt stand
    w.ou = w.u;
    w.oyaw = w.yaw;
    if (i % 12 === 11) yield;
  }
  for (const w of schirme(ws)) besetze(w, grad, null, schrank);
  yield;
  haendchen(ws);
  let k = 0;
  for (const f of new Set(ws.map((w) => w.fig))) {
    for (const lod of [0, 1, 3]) f.netze[lod] = figurNetz(f.look, lod);
    if (++k % 3 === 0) yield;
  }
  const n = ws.length;
  const group = ohneWurf(() => new THREE.Group());
  group.name = 'Leben';
  // (ohne Wagen zeigt die volle Form alle auf einmal)
  const bedarf = (T) => ws.reduce((a, { fig }) => a + Math.max(Math.ceil(fig.netze[T.lod].n / T.ecken), Math.ceil(fig.netze[T.lod].ecken / T.liste)), 0);
  const netze = [];
  for (const [i, T] of NETZE.entries()) {
    netze.push(kachelnetz(core, T, i === 0 ? T.kacheln : i === 1 && carU === null ? bedarf(T) : Math.min(T.kacheln, bedarf(T))));
    yield;
  }
  const fl = fleckNetz(core, ws.reduce((a, w) => a + (w.tut === 'sitzt' ? 0 : w.look.hund ? 2 : 1), 0));
  group.add(...netze.map((T) => T.mesh), fl.mesh);
  // Was geschrieben ist, bleibt angemeldet, bis es auf der Karte liegt: Ein Netz hinter der Kamera lädt erst hoch, wenn es
  // wieder ins Bild kommt
  for (const T of netze) T.at.position.onUpload(() => ((T.lo = Infinity), (T.hi = -1)));

  let flecken = 0;
  const fleck = (ox, oz, fw, fd, x, y, z, c, s) => {
    const cx = x + ox * c + oz * s;
    const cz = z - ox * s + oz * c;
    const a = fl.P;
    let o = flecken++ * 12;
    for (let e = 0; e < 4; e++) {
      const lx = (e === 1 || e === 2 ? 0.5 : -0.5) * fw;
      const lz = (e > 1 ? 0.5 : -0.5) * fd;
      a[o] = cx + lx * c + lz * s;
      a[o + 1] = y + FLECK.y;
      a[o + 2] = cz - lx * s + lz * c;
      o += 3;
    }
  };
  /** w in seinem Netz zeigen, wie er zur Zeit t dasteht. */
  const zeige = (w, t, wagen, regen) => {
    const h = HALTUNG;
    const o = stellung(w, t, wagen, regen, h, ORT);
    stelleAuf(w, h, o, t);
    setze(w.gross, o.x, w.y, -o.u);
    const T = netze[w.zeigt];
    const v0 = w.kachel * T.ecken;
    let v = v0;
    for (const teil of w.fig.netze[T.lod].teile) {
      gelenkig(teil, B, T.P, T.N, v, 4, 127);
      v += teil.n;
    }
    if (v0 < T.lo) T.lo = v0;
    if (v > T.hi) T.hi = v;
    T.neu = true;
    w.ox = o.x;
    w.ou = o.u;
    w.oyaw = o.yaw;
    w.hx = HUND_AT[0];
    w.hz = HUND_AT[1];
  };
  /** w aus seinem Netz nehmen: Seine Dreiecke fallen auf einen Punkt, die Kacheln sind wieder frei. */
  const raus = (w) => {
    const T = netze[w.zeigt];
    const g = w.fig.netze[T.lod];
    const m = Math.max(Math.ceil(g.n / T.ecken), Math.ceil(g.ecken / T.liste));
    T.voll.fill(0, w.kachel, w.kachel + m);
    while (T.ende > 0 && !T.voll[T.ende - 1]) T.ende--;
    T.I.fill(0, w.kachel * T.liste, (w.kachel + m) * T.liste);
    melde(T.g.index, w.kachel * T.liste, m * T.liste);
    w.zeigt = -1;
    w.takt = NaN;
  };
  /** w bekommt Kacheln im Netz f: seine Farben und Dreiecke hinein. Ist keins mehr frei, bleibt er unsichtbar. */
  const rein = (w, f) => {
    const T = netze[f];
    const g = (w.fig.netze[T.lod] ??= figurNetz(w.look, T.lod));
    const p = platzFuer(T, g);
    if (p < 0) return;
    w.kachel = p;
    w.zeigt = f;
    faerbe(w, g, T, p * T.ecken, p * T.liste);
    melde(T.at.color, p * T.ecken, g.n);
    melde(T.at.cwStoff, p * T.ecken, g.n);
    melde(T.at.cwNaht, p * T.ecken, g.n);
    melde(T.g.index, p * T.liste, g.ecken);
  };

  // Hülle für die Auswahl nach Sicht: Was hinter der Kamera liegt, zeichnet keiner
  const huelle = (g, b) => {
    g.boundingBox.min.set(b.x0 - 1.5, 0, -b.u1 - 1.5);
    g.boundingBox.max.set(b.x1 + 1.5, b.y1 + 2.8, -b.u0 + 1.5);
    g.boundingBox.getBoundingSphere(g.boundingSphere);
    g.boundingSphere.radius += pad;
  };
  const Z = [...netze, fl].map(() => ({ x0: 0, x1: 0, y1: 0, u0: 0, u1: 0 }));
  const weiter = (z, w) => {
    if (w.ox < z.x0) z.x0 = w.ox;
    if (w.ox > z.x1) z.x1 = w.ox;
    if (w.y > z.y1) z.y1 = w.y;
    if (w.ou < z.u0) z.u0 = w.ou;
    if (w.ou > z.u1) z.u1 = w.ou;
  };

  // Jeder Durchgang zeichnet nur, wen er sehen kann: der Rückspiegel die Netze hinter dem Auge, das Hauptbild die davor. Die
  // Schattenkarte und alle anderen (Fotos, das Seitenfenster der Facecam) nehmen beide
  const blick = { kamera: null, x: 0, z: 0, rx: 0, rz: 0 };
  const hauptbild = (kamera) => {
    if (kamera !== blick.kamera) return false;
    // (nach einem Schnitt sieht sie woanders hin als eben, da noch einmal beide)
    const e = kamera.matrixWorld.elements;
    return Math.abs(e[12] - blick.x) + Math.abs(e[14] - blick.z) < 3 && e[8] * blick.rx + e[10] * blick.rz > 0.8;
  };
  for (const T of netze) {
    const alles = () => T.g.setDrawRange(0, T.ende * T.liste);
    T.mesh.onBeforeRender = (_renderer, _scene, kamera) => {
      if (T.hinten ? hauptbild(kamera) : kamera.userData.rowLod === 'spiegel') T.g.setDrawRange(0, 0);
      else alles();
    };
    T.mesh.onBeforeShadow = T.mesh.onAfterRender = alles;
  }

  // alle nach ihrem Abstand geordnet (die Reihe vom letzten Bild ist schon fast richtig)
  const reihe = ws.slice();
  const letzt = { t: NaN, u: NaN, x: NaN, a: NaN };
  const STEUER = { x: STREET.eye, u: 0, rx: 0, ru: 1, kamera: null, spiegel: true };
  let bild = 0;
  let runder = null; // wessen runde Form gerade entsteht, und wie weit sie ist
  /** Wie weit jeder vom Auge weg ist (alle: auch die, bei denen das nur alle paar Bilder nötig ist). */
  const messen = (t, a, alle) => {
    const lang = Math.hypot(a.rx, a.ru) || 1;
    const { frei } = group.userData;
    for (let i = 0; i < n; i++) {
      const w = ws[i];
      if (!alle && w.d > 60 && (i + bild) % 4) continue;
      if (w.halter && !w.halter.visible) {
        w.d = Infinity;
        continue;
      }
      if (w.bahn) aufBahn(w, t, ORT);
      else if (w.weg) gang(w, t, ORT);
      const x = w.bahn ? ORT.x : w.x;
      const u = w.bahn || w.weg ? ORT.u : w.u;
      if (frei && Math.hypot(x - frei.x, u - frei.u) < frei.r) {
        w.d = Infinity;
        continue;
      }
      const dx = x - a.x;
      const du = u - a.u;
      const d = Math.sqrt(dx * dx + du * du);
      const vorn = (dx * a.rx + du * a.ru) / lang;
      w.hinter = vorn < (w.hinter ? -0.7 : -1.5);
      w.neben = !w.hinter && d > 4 && vorn < d * LEBEN.neben;
      w.d = w.hinter && !a.spiegel && d > LEBEN.schatten ? Infinity : d;
    }
    for (let i = 1; i < n; i++) {
      const w = reihe[i];
      let j = i - 1;
      while (j >= 0 && reihe[j].d > w.d) {
        reihe[j + 1] = reihe[j];
        j--;
      }
      reihe[j + 1] = w;
    }
  };
  /** Wer in welches Netz kommt; an den Grenzen behält jeder das seine noch ein Stück. */
  const verteilen = (alleVoll) => {
    for (const T of netze) T.zahl = 0;
    let warten = null;
    for (let i = 0; i < n; i++) {
      const w = reihe[i];
      const z = w.zeigt;
      const { d } = w;
      let soll = -1;
      if (alleVoll) soll = d < Infinity ? 1 : -1;
      else {
        for (let f = w.hinter ? VORN : 0, bis = w.hinter ? netze.length : VORN; f < bis && soll < 0; f++) {
          const T = netze[f];
          if (d < T.bis * (z === f ? T.bleibt : 1) && !(T.zahl >= T.hoechstens)) soll = f;
        }
        if (!w.fig.netze[2]) {
          if (!warten && !w.hinter && d < 40 && netze[0].zahl + netze[1].zahl < 24) warten = w.fig;
          if (soll === 0) soll = 1;
        }
      }
      w.soll = soll;
      if (soll >= 0) netze[soll].zahl++;
      if (z >= 0 && z !== soll) raus(w);
    }
    // Die runde Form ist die größte: Sie entsteht vorher, in jedem Bild ein Körperteil
    if (!runder && warten) runder = { fig: warten, gen: figurRaten(warten.look, 2) };
    if (runder) {
      const r = runder.gen.next();
      if (r.done) {
        runder.fig.netze[2] = r.value;
        runder = null;
      }
    }
  };
  const update = (t, wagen = null, auge = null) => {
    if (t === letzt.t && Object.is(wagen, letzt.u)) return;
    let a = auge;
    if (!a) {
      a = STEUER;
      a.u = wagen ?? 0;
    }
    const regen = core.uWater ? core.uWater.value.y : 0;
    bild++;
    // (nach einem Schnitt oder Sprung stimmt nichts mehr von eben)
    messen(t, a, !(Math.abs(t - letzt.t) < 0.3 && Math.abs(a.x - letzt.x) + Math.abs(a.u - letzt.a) < 4));
    if (wagen === null) for (const w of ws) w.d = w.halter && !w.halter.visible ? Infinity : 20;
    verteilen(wagen === null);
    blick.kamera = a.kamera;
    if (a.kamera) {
      const e = a.kamera.matrixWorld.elements;
      blick.x = e[12];
      blick.z = e[14];
      blick.rx = e[8];
      blick.rz = e[10];
    }
    letzt.t = t;
    letzt.u = wagen;
    letzt.x = a.x;
    letzt.a = a.u;
    for (const z of Z) {
      z.x0 = z.u0 = Infinity;
      z.x1 = z.u1 = z.y1 = -Infinity;
    }
    flecken = 0;
    for (let i = 0; i < n; i++) {
      const w = reihe[i];
      if (w.soll < 0) continue;
      if (w.zeigt < 0) rein(w, w.soll);
      if (w.zeigt < 0) continue;
      // Die fernen bewegen sich seltener, in jedem Bild ein anderer Teil von ihnen: So viele, wie im Netz beieinander liegen,
      // dann geht auch nur dieses Stück zur Karte
      let q = t;
      let takt = w.neben ? LEBEN.traege : w.soll === 1 && w.d < LEBEN.jedes ? 0 : netze[w.soll].takt;
      if (wagen === null) takt = 0;
      if (takt) {
        const teile = 60 / takt;
        const phase = Math.min(teile - 1, Math.floor((w.kachel * teile) / netze[w.zeigt].ende)) / teile;
        let nr = Math.floor(t * takt - phase);
        // (reihum: die einen in den geraden, die anderen in den ungeraden)
        if (w.ruhig && w.d > LEBEN.ruhig) nr -= (nr + w.seed) & 1;
        q = (nr + phase) / takt;
      }
      if (q !== w.takt) {
        w.takt = q;
        zeige(w, q, wagen, regen);
      }
      weiter(Z[w.zeigt], w);
      if (w.tut !== 'sitzt' && w.d < LEBEN.flecken) {
        const c = Math.cos(w.oyaw);
        const s = Math.sin(w.oyaw);
        const m = w.gross;
        fleck(0, 0, 0.8 * w.K.s * m, 0.7 * w.K.s * m, w.ox, w.y, -w.ou, c, s);
        if (w.look.hund) fleck(w.hx * m, (w.hz - 0.05) * m, 0.55 * m, 0.8 * m, w.ox, w.y, -w.ou, c, s);
        weiter(Z[netze.length], w);
      }
    }
    for (let f = 0; f < netze.length; f++) {
      const T = netze[f];
      T.mesh.visible = T.ende > 0 && Z[f].u1 >= Z[f].u0;
      if (T.mesh.visible) {
        T.g.setDrawRange(0, T.ende * T.liste);
        huelle(T.g, Z[f]);
      }
      if (!T.neu) continue;
      T.neu = false;
      for (const at of [T.at.position, T.at.normal]) {
        at.clearUpdateRanges();
        melde(at, T.lo, T.hi - T.lo);
      }
    }
    fl.mesh.visible = flecken > 0;
    if (flecken) {
      fl.g.setDrawRange(0, flecken * 6);
      fl.at.position.clearUpdateRanges();
      melde(fl.at.position, 0, flecken * 4);
      huelle(fl.g, Z[netze.length]);
    }
  };
  yield;
  update(0, carU);
  group.userData.update = update;
  group.userData.leute = ws;
  // { x, u, r }: In diesem Kreis ist gerade keiner zu sehen (eine Szene spielt dort, scenes/erlebnis.js)
  group.userData.frei = null;
  group.userData.info = { n, animated: true, figuren: schrank.size };
  return group;
}

const HUND_AT = [DOG_AT[0], DOG_AT[2]];
/** Gelenke des Darstellers w für die Haltung h am Ort o, noch um den Ursprung und in seiner Grundgröße (setze). */
export function stelleAuf(w, h, o, t, G0 = B) {
  const { K } = w;
  HA.gelenke(K, h, G0, 0, 0, 0, o.yaw);
  HA.anhang(K, h, G0, 0, 0, 0, o.yaw);
  if (!w.look.hund) return G0;
  const c = Math.cos(o.yaw);
  const s = Math.sin(o.yaw);
  HUND.p = o.p;
  HUND.weg = (o.dreht > 0 ? KLEIN : 1) * (w.stride ?? 1) / w.gross;
  HUND.gang = Math.max(o.geht, o.dreht * 0.5);
  HUND.sitz = 1 - weich(HUND.gang * 2.5);
  HUND.t = t;
  HUND.seed = w.seed % 1000;
  let x = DOG_AT[0] * c + DOG_AT[2] * s;
  let z = DOG_AT[2] * c - DOG_AT[0] * s;
  let { yaw } = o;
  if (w.bahn) {
    // im Gehen läuft er auf derselben Bahn ein Stück voraus und näher bei Fuß, an Engstellen vor seinem Menschen her: So biegt er
    // vor ihm um die Ecke, statt mit ihm herumzuschwenken
    bei(w, (o.c + HA.MITTE) * w.stride + (DOG_AT[2] + 0.12 + 0.35 * o.eng) * w.gross, DORT);
    yaw = DORT.yaw;
    const quer = DOG_AT[0] - 0.2 - 0.32 * o.eng;
    x = (DORT.x - o.x) / w.gross + Math.cos(yaw) * quer;
    z = (o.u - DORT.u) / w.gross - Math.sin(yaw) * quer;
  }
  HUND_AT[0] = x * c - z * s;
  HUND_AT[1] = x * s + z * c;
  HA.hundGelenke(G0, w.look.hund, x, 0, z, yaw, HUND);
  HA.leine(K, G0);
  return G0;
}
