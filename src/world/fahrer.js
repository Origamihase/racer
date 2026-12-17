// Fahrermodell des Verkehrs (der Eigentümer, 16.12.2026: „Überarbeite die KI der NPCs“).
//
// Bis dahin regelte jeder Wagen seinen Abstand nach dem einfachen IDM und wechselte die Spur nach festen Lücken und
// Würfelwurf. Gemessen (tools/verkehr-mess.mjs, je 100 Auto-Kilometer): 28 bis 77 Notbremsungen, weil die Lücke zum
// Einscheren (8 bis 24 m) viel kleiner war als der Abstand, den der Abstandsregler danach verlangte (um 50 m); 182
// bis 291 Spurwechsel, jeder vierte bis mehr als jeder dritte nach wenigen Sekunden wieder zurück; und auf allen vier
// Spuren fast das gleiche Tempo, weil niemand dem Schnelleren Platz machte.
//
// Hier steht, wie ein Fahrer fährt – ohne Zufall und ohne Welt, als reine Rechnung, die der Verkehr (traffic.js) für
// jede Richtung und der Gegenverkehr abseits der Autobahn (xxl/gegenverkehr.js) benutzen:
//
// - Längs: das verbesserte IDM mit der Annahme gleichbleibender Beschleunigung des Vordermanns (IIDM und CAH,
//   zusammen das „ACC-Modell“ nach Treiber und Kesting, Traffic Flow Dynamics, Kap. 11.3). Es bremst vorausschauend
//   hinter Langsameren, bleibt aber gelassen, wenn jemand knapp, aber nicht langsamer vor ihm einschert.
// - Quer: MOBIL (Kesting, Treiber, Helbing 2007) mit den Regeln der Autobahn: Ein Wechsel muss sicher sein (niemand
//   muss scharf bremsen) und sich lohnen; rechts zu fahren lohnt sich von selbst ein wenig (Rechtsfahrgebot), rechts
//   wird nicht überholt, und wer einen Schnelleren aufhält, macht eher Platz (Rücksicht).
// - Fahrertypen: ruhig, normal, eilig, Mittelspur-Schleicher, Lkw – dazu wie bisher die Unachtsamen, die knapp
//   einscheren und spät blinken (sie bleiben die Geschicklichkeitsprobe des Spiels).
import { clamp } from '../util.js';

export const KMH = 1 / 3.6;

/**
 * Kennwerte des Fahrens.
 * delta: Exponent der freien Beschleunigung · kuehl: Anteil der Gelassenheit beim Einscheren (CAH) · bNot: stärkste
 * Bremsung (m/s²) · sicht: so weit voraus achtet ein Fahrer auf den Vordermann (Sekunden Fahrt, mindestens min, höchstens
 * max Meter).
 * Spurwahl: schwelle – so viel Beschleunigung muss ein Wechsel mindestens bringen (m/s², für einen Pkw mit a = 1,6;
 * träge Fahrzeuge rechnen im Verhältnis ihres a) · sicher – stärker als so muss niemand wegen eines Wechsels bremsen ·
 * vKrit – darunter (Kolonnenverkehr) darf rechts vorbeigefahren werden · ruhe – so lange nach einem Wechsel bleibt
 * ein Fahrer auf seiner Spur (s) · rueck – nach rechts nur, wenn er dort so viele Sekunden bleiben kann, ohne auf
 * den Nächsten aufzulaufen · nachgeben – so viel eigenen Nachteil nimmt ein rücksichtsvoller Fahrer höchstens hin, um
 * Platz zu machen (m/s²) · luecke – Zeitlücke, die vor und hinter ihm nach dem Wechsel mindestens bleibt (Anteil
 * seines Wunschabstands), mindestens min Meter, im Stand nur stand Meter.
 * Nach einem Wechsel (dem eigenen oder dem eines anderen vor ihm) nimmt ein Fahrer den kürzeren Abstand erst einmal
 * hin und lässt sich in entspannen Sekunden auf seinen Wunschabstand zurückfallen (mindestens knapp mal diesem).
 */
export const FAHRER = {
  delta: 4,
  kuehl: 0.99,
  bNot: 9.5,
  sicht: { zeit: 8, min: 220, max: 460 },
  schwelle: 0.12,
  sicher: 4,
  vKrit: 60 * KMH,
  ruhe: [3.5, 7],
  rueck: 14,
  nachgeben: 1.3,
  luecke: { vor: 0.55, hinter: 0.5, min: 5, stand: 3 },
  entspannen: 9,
  knapp: 0.35,
  // Nässe: so viel langsamer bei vollem Regen (Anteil des Wunschtempos), so viel mehr Abstand
  nass: { tempo: 0.14, lkw: 0.07, abstand: 0.25 },
  // Von den Überholspuren (welche das sind, weiß der Verkehr: traffic.js REGEL.schleichAb) zieht es jeden mindestens
  // so sehr nach rechts (m/s²) – auch den Mittelspur-Schleicher, den sonst nichts zieht: so sehr wie den Eiligen
  // (TYPEN.eilig.rechts). Er schleicht neben der rechten Spur, nicht weiter links.
  linksWeg: 0.22,
};

/**
 * Fahrertypen (ohne die Lkw: die haben einen eigenen). anteil: Gewicht beim Würfeln · T: Wunschabstand in Sekunden ·
 * hoef: Rücksicht (0 keine … 1 viel: wie stark Vor- und Nachteile der anderen in die Spurwahl zählen) · rechts: wie
 * sehr es ihn nach rechts zieht (Rechtsfahrgebot, m/s²; von den Überholspuren jeden mindestens FAHRER.linksWeg) ·
 * geduld: so lange bleibt er hinter jemandem auf der Spur links neben sich, bevor er doch rechts vorbeifährt (s) ·
 * eng: schert vor Mini Adam knapper ein (true).
 */
export const TYPEN = {
  normal: { anteil: 46, T: [1.1, 1.4], hoef: 0.3, rechts: 0.3, geduld: [9, 13] },
  ruhig: { anteil: 18, T: [1.4, 1.8], hoef: 0.5, rechts: 0.34, geduld: [15, 22] },
  eilig: { anteil: 24, T: [0.8, 1.05], hoef: 0.1, rechts: 0.22, geduld: [4, 7], eng: true },
  schleicher: { anteil: 12, T: [1.2, 1.6], hoef: 0, rechts: 0, geduld: [12, 16] },
};
const LKW_TYP = { T: [1.5, 1.9], hoef: 0.3, rechts: 0.3, geduld: [20, 30] };

/**
 * Was ein Fahrzeug kann: a Beschleunigung, b bequeme Bremsung (m/s²), vmax Höchsttempo (km/h, 0: keines – ein
 * Wohnmobil fährt nicht 200), s0 Abstand im Stand (m).
 */
export const KOENNEN = {
  klein: { a: 1.4, b: 2.6, vmax: 165 },
  kompakt: { a: 1.6, b: 2.8, vmax: 195 },
  limo: { a: 1.8, b: 2.8, vmax: 0 },
  kombi: { a: 1.7, b: 2.8, vmax: 0 },
  suv: { a: 1.7, b: 2.8, vmax: 0 },
  sport: { a: 2.6, b: 3.2, vmax: 0 },
  transporter: { a: 1.3, b: 2.5, vmax: 155 },
  wohnmobil: { a: 1.0, b: 2.2, vmax: 118 },
  lkw: { a: 0.6, b: 2.0, vmax: 0, s0: 4 },
  schwer: { a: 0.4, b: 1.6, vmax: 0, s0: 5 },
  begleit: { a: 1.3, b: 2.5, vmax: 0 },
  polizei: { a: 2.6, b: 3.2, vmax: 0 },
};

const zwischen = ([a, b], r) => a + (b - a) * r;

/**
 * Ein Fahrer für ein Fahrzeug der Art kind. rnd: Zufall (0 … 1), careless: unachtsam (kommt vom Verkehr, der Anteil
 * wächst mit der Strecke). Liefert seine Kennwerte: { art, a, b, T, s0, hoef, rechts, geduld, eng, careless }.
 */
export function fahrerFuer(kind, rnd, careless = false) {
  const K = KOENNEN[kind] || KOENNEN.kompakt;
  const lkw = kind === 'lkw' || kind === 'schwer';
  let art = 'lkw';
  let Y = LKW_TYP;
  if (!lkw) {
    const keys = Object.keys(TYPEN);
    let r = rnd() * keys.reduce((s, k) => s + TYPEN[k].anteil, 0);
    art = keys[keys.length - 1];
    for (const k of keys) {
      r -= TYPEN[k].anteil;
      if (r <= 0) {
        art = k;
        break;
      }
    }
    Y = TYPEN[art];
  }
  const streu = 0.9 + 0.2 * rnd();
  const f = {
    art,
    a: K.a * streu,
    b: K.b,
    T: zwischen(Y.T, rnd()),
    s0: K.s0 || 3,
    hoef: Y.hoef,
    rechts: Y.rechts,
    geduld: zwischen(Y.geduld, rnd()),
    eng: !!Y.eng,
    careless,
  };
  if (careless) {
    // unachtsam: dichter auf, ohne Rücksicht, und Regeln sind ihm gleich
    f.T = Math.max(0.6, f.T - 0.4);
    f.hoef = 0;
    f.geduld = 1.5;
  }
  return f;
}

/** Höchsttempo der Fahrzeugart in m/s (Infinity: keines). */
export const vmaxVon = (kind) => {
  const K = KOENNEN[kind];
  return K && K.vmax ? K.vmax * KMH : Infinity;
};

/** Freie Fahrt: Beschleunigung bei Tempo v mit Wunschtempo v0 (über v0 sanft zurück, nie stärker als b). */
export function freieFahrt(f, v, v0) {
  const w = Math.max(v0, 0.1);
  if (v <= w) return f.a * (1 - Math.pow(v / w, FAHRER.delta));
  return -f.b * (1 - Math.pow(w / v, (f.a * FAHRER.delta) / f.b));
}

/**
 * Längsregelung: Beschleunigung eines Fahrers f bei Tempo v mit Wunschtempo v0 hinter einem Vordermann in gap Metern
 * (Stoßstange zu Stoßstange; Infinity: frei), der mit vl fährt und mit al beschleunigt. T: sein Abstand in Sekunden
 * gerade jetzt (nach einem Wechsel kürzer als f.T, siehe FAHRER.entspannen).
 */
export function beschleunigung(f, v, v0, gap, vl, al = 0, T = f.T) {
  const frei = freieFahrt(f, v, v0);
  if (!(gap < Infinity)) return frei;
  const s = Math.max(gap, 0.1);
  const dv = v - vl;
  const sStern = f.s0 + Math.max(0, v * T + (v * dv) / (2 * Math.sqrt(f.a * f.b)));
  const z = sStern / s;
  // IIDM
  let aI;
  if (v <= v0) aI = z >= 1 ? f.a * (1 - z * z) : frei > 1e-3 ? frei * (1 - Math.pow(z, (2 * f.a) / frei)) : frei;
  else aI = z >= 1 ? frei + f.a * (1 - z * z) : frei;
  // CAH: was nötig wäre, wenn der Vordermann so weiterbeschleunigt wie jetzt. (Rollt er gleichmäßig oder steht er,
  // alT = 0, gilt immer die zweite Zeile: Die erste ergäbe hinter einem Stehenden 0 durch 0 – „nichts nötig“.)
  const alT = Math.min(al, f.a);
  let aC;
  if (Math.abs(alT) > 1e-6 && vl * dv <= -2 * s * alT) aC = (v * v * alT) / Math.max(1e-6, vl * vl - 2 * s * alT);
  else aC = alT - (dv > 0 ? (dv * dv) / (2 * s) : 0);
  if (aI >= aC) return aI;
  const c = FAHRER.kuehl;
  return (1 - c) * aI + c * (aC + f.b * Math.tanh((aI - aC) / f.b));
}

/**
 * Darf ein Fahrer vor Mini Adam einscheren? gap: Lücke zwischen seinem Heck und Mini Adams Bug (m), closing: um so
 * viel ist Mini Adam schneller (m/s), vP: dessen Tempo. Ein rücksichtsvoller Fahrer rechnet: Bis ich drüben bin
 * (dauer Sekunden), ist er um closing · dauer näher, und dann soll ihm sanftes Bremsen (brems m/s²) genügen. Ein
 * eiliger rechnet knapper, ein unachtsamer schaut kaum (wie bisher: 6 m und gut eine halbe Sekunde).
 */
export const VOR_SPIELER = {
  normal: { dauer: 2.2, brems: 4, fuss: 8, zeit: 0.5 },
  eng: { dauer: 1.6, brems: 6.5, fuss: 8, zeit: 0.3 },
  schlampig: { fuss: 6, zeit: 0.6 },
};
export function vorSpielerFrei(gap, closing, vP, weise) {
  const cl = Math.max(0, closing);
  if (weise === 'schlampig') return gap >= VOR_SPIELER.schlampig.fuss + cl * VOR_SPIELER.schlampig.zeit;
  const R = weise === 'eng' ? VOR_SPIELER.eng : VOR_SPIELER.normal;
  return gap >= Math.max(R.fuss, vP * R.zeit) + cl * R.dauer + (cl * cl) / (2 * R.brems);
}

/**
 * Mini Adam als Fahrer, wie ihn die anderen einschätzen (er hat keinen Abstandsregler; sie rechnen mit einem, der es
 * eilig hat): Er möchte ein gutes Stück schneller fahren, als er gerade fährt, und kann kräftig beschleunigen und bremsen.
 */
const SPIELER = { a: 3, b: 4, T: 0.9, s0: 2.5 };
export function spielerBeschl(v, gap, vl, al = 0) {
  return clamp(beschleunigung(SPIELER, v, Math.max(v * 1.15, v + 6), gap, vl, al), -FAHRER.bNot, SPIELER.a);
}

/** So weit voraus achtet ein Fahrer bei Tempo v auf Vordermänner (m). */
export const sichtweite = (v) => clamp(v * FAHRER.sicht.zeit, FAHRER.sicht.min, FAHRER.sicht.max);
