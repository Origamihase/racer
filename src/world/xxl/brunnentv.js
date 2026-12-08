// BrunnenTV am Navi-Ziel der Reise: Der Wagen steht neben dem Brunnen (plan.js SIDE_VIEW), das Fahrerfenster geht
// herunter, Mini Adam nimmt das Megafon und spricht durchs offene Fenster zum Brunnen, drei Kameras zeigen Wagen,
// Fenster und Brunnen, der Chat jubelt, OMI sagt etwas dazu – dann geht das Fenster wieder hoch, und die Fahrt geht
// weiter. Hier steht der Fahrplan der Folge (Sekunden ab dem Halt) mit allem, was sich daraus ohne Grafik rechnen
// lässt: Das Spiel (Game.startBrunnenTV) führt die Zeit, die Sätze, den Chat und OMI, main.js zeigt Fenster,
// Megafon und Kameras. Überspringen lässt sie sich nicht (Besitzer, 21.11.2026: „BrunnenTV soll sich nicht skippen
// lassen.“) – weder am Ziel noch unterwegs: keine Taste, kein Tipp aufs Bild, kein Knopf am Gamepad; sie dauert end
// Sekunden und endet immer gleich: Fenster zu, Megafon zurück auf dem Beifahrersitz, der Wagen darf weiter.

import { STILL_LOW } from '../kit/layout.js';

/**
 * card: Bauchbinde „BrunnenTV · Folge N“ und Jingle · line: Mini Adam eröffnet durchs Megafon („Willkommen bei
 * BrunnenTV!“, dann meist „Was ist das für ein Brunnen?“ oder sein Gruß an diesen Brunnen) · chat: der Chat jubelt ·
 * call: Mini Adams Ruf „Schöner Brunnen!“ – in jeder Folge, in der Einstellung „Brunnen“, solange das Megafon oben
 * ist · karte: die Karte seiner Wertung am Rand (game/wertung.js), Zeile für Zeile · fazit: Herr Schönnbruns Fazit
 * durchs Megafon, dazu Note und Stufe auf der Karte · nomi: OMI
 * sagt etwas zum Brunnen · end: die Folge ist vorbei (der Wagen darf weiter; das erste Gebot der nächsten Runde kommt
 * frühestens pause Sekunden später). Seit der festen Eröffnung und der Wertung (05.12.2026) dauert sie 16 s statt 12.
 * window: Fenster herunter [von, bis] und wieder hoch · lift: Megafon an den Mund und wieder hinunter (ab show ist es
 * in der Hand zu sehen, darunter liegt die Hand unter der Gürtellinie) · look: Kopf zum Fenster · cams: Schnitte auf
 * die Kameras „Fenster“ und „Brunnen“ · back: zurück zur Kamera des Spielers · fade: Abblenden, wo die Kamera ins
 * Cockpit springt.
 */
export const TV = {
  card: 1.0, line: 2.0, chat: 2.6, call: 8.0, karte: 9.0, fazit: 10.4, nomi: 14.0, end: 16.0, pause: 1.5,
  window: { down: [0.4, 1.4], up: [14.6, 15.6] },
  lift: { up: [1.2, 2.0], down: [14.2, 14.8], show: 0.4 },
  look: { on: [1.0, 1.6], off: [14.2, 15.0] },
  cams: { fenster: 1.8, brunnen: 7.6, mitte: 10.2 },
  back: [15.2, 16.0],
  fade: 0.25,
};

/** Größter senkrechter Blickwinkel des Spiels (main.js setFov) und die Breite, für die die Einstellungen gebaut sind. */
const VFOV_MAX = 78;
const HFOV = 86;

export function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Wie weit das Fahrerfenster zur Zeit t der Folge offen ist (0 zu … 1 ganz unten). */
export function windowAt(t) {
  return smooth(TV.window.down[0], TV.window.down[1], t) * (1 - smooth(TV.window.up[0], TV.window.up[1], t));
}

/** Wie weit das Megafon zur Zeit t gehoben ist (0 Hand am Lenkrad … 1 am Mund). */
export function megaphoneAt(t) {
  return smooth(TV.lift.up[0], TV.lift.up[1], t) * (1 - smooth(TV.lift.down[0], TV.lift.down[1], t));
}

/** Kopf zum Fenster (0 … 1) zur Zeit t. */
export function lookAt(t) {
  return smooth(TV.look.on[0], TV.look.on[1], t) * (1 - smooth(TV.look.off[0], TV.look.off[1], t));
}

/**
 * Welche Kamera zur Zeit t das Bild hat: der Name einer Einstellung oder 'zurueck' (zur Kamera des Spielers). Ohne S
 * die klassische Folge ('totale', 'fenster', 'brunnen'); mit S (tvShots) die Einstellungen dieser Folge (S.seq).
 */
export function shotAt(t, S = null) {
  if (S && S.seq) {
    if (t >= TV.back[0]) return 'zurueck';
    for (const [, t1, name] of S.seq) if (t < t1) return name;
    return S.seq[S.seq.length - 1][2];
  }
  if (t < TV.cams.fenster) return 'totale';
  if (t < TV.cams.brunnen) return 'fenster';
  return t < TV.back[0] ? 'brunnen' : 'zurueck';
}

/**
 * Kamerafahrten (der Besitzer am 27.11.2026 zum Vorschlag „Neue Kamerafahrten“: „1 und 3 klingen toll“): Statt immer
 * Totale, Fenster, Brunnen wählt jede Folge für jeden ihrer vier Abschnitte eine Einstellung aus einem Vorrat.
 * a: Eröffnung bis zum Gruß (Wagen und Brunnen) · b: der Gruß durchs Fenster · c: der Ruf „Schöner Brunnen!“ (nur der
 * Brunnen, auf Augenhöhe, NUR_BRUNNEN) · d: OMIs Satz (nur der Brunnen). Steht in c und d dieselbe Einstellung, ist es eine lange Fahrt wie früher.
 * sees: was die Einstellung im Bild haben muss ('beide': Fenster und Brunnen; 'fenster'; 'brunnen'; 'nurBrunnen': der
 * Brunnen und nichts vom Wagen), so prüft es
 * tools/brunnen-test.mjs an jedem Ort.
 */
export const SLOTS = { a: [0, TV.cams.fenster], b: [TV.cams.fenster, TV.cams.brunnen], c: [TV.cams.brunnen, TV.cams.mitte], d: [TV.cams.mitte, TV.back[0]] };
export const POOL = { a: ['totale', 'kran', 'gegen'], b: ['fenster', 'profil'], c: ['brunnen', 'kreis'], d: ['brunnen', 'nah', 'kreis'] };
/**
 * Nach der Eröffnung gehört das Bild nur dem Brunnen (der Besitzer am 08.12.2026 mit einem Bild aus dem echten
 * BrunnenTV: „Im Original ist nur der Brunnen zu sehen. Adam ist nicht im Bild. Nur der Brunnen.“ – Mini Adam mit dem
 * Megafon am Anfang bleibt): Die Einstellungen der Abschnitte c und d stehen auf Augenhöhe vor dem Brunnen, er füllt
 * das Bild, Wagen und Mini Adam sind nicht darin (sees 'nurBrunnen'; tools/brunnen-test.mjs prüft das an jedem Ort,
 * quer und hochkant).
 */
export const NUR_BRUNNEN = new Set([...POOL.c, ...POOL.d]);
/** Augenhöhe der Kamera am Brunnen (wie jemand, der mit dem Handy vor ihm steht) */
export const EYE = 1.55;
/** Die klassische Folge (so sah jede bis zum 27.11. aus; auch die erste Folge jedes Spielstands). */
export const CLASSIC = { a: 'totale', b: 'fenster', c: 'brunnen', d: 'brunnen' };
/** Brunnenarten mit nur einer Schauseite (hinten eine schlichte Wand). */
export const ONE_SIDED = new Set(['fountainLion', 'fountainCascade']);

function hash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Die Einstellungen der Folge n am Ort key: die erste Folge klassisch, danach aus dem Vorrat gezogen – fest für Folge
 * und Ort, aber zwei Folgen hintereinander teilen sich höchstens zwei Abschnitte (prev: der Plan der Folge davor).
 */
export function tvPlan(n, key = '', prev = null) {
  if (!(n > 1)) return { ...CLASSIC };
  const base = hash32(`${key}#${n}`);
  for (let k = 0; k < 8; k++) {
    let h = hash32(`${base}:${k}`);
    const plan = {};
    for (const slot of ['a', 'b', 'c', 'd']) {
      const list = POOL[slot];
      plan[slot] = list[h % list.length];
      h = Math.floor(h / list.length) ^ hash32(slot + h);
      h >>>= 0;
    }
    const same = prev ? ['a', 'b', 'c', 'd'].filter((x) => plan[x] === prev[x]).length : 0;
    // nicht genau die klassische Folge (die bekommt nur die erste) und nicht fast die von eben
    const classic = ['a', 'b', 'c', 'd'].every((x) => plan[x] === CLASSIC[x]);
    if (!classic && same <= 2) return plan;
  }
  return { a: 'kran', b: 'profil', c: 'kreis', d: 'frosch' };
}

// Fahrerfenster und Mund von Mini Adam im Rahmen des Wagens (x rechts, y oben, vorn −z; models/tesla.js, Adam sitzt
// bei x −0,3 und dreht den Kopf zum Fenster)
const WINDOW = [-0.86, 1.12, 0.05];
const MOUTH = [-0.39, 1.0, 0.18];

// Der Wagen im eigenen Rahmen (models/tesla.js, wie tools/brunnen-test.mjs CAR) und Mini Adams Arm mit dem Megafon
// durchs offene Fenster: Punkte auf seiner Hülle, die eine Einstellung „nur Brunnen“ nicht im Bild haben darf
const CAR_BOX = { half: 0.95, front: 2.4, roof: 1.5 };
const CAR_PTS = (() => {
  const pts = [];
  for (let x = -1; x <= 1; x += 0.25) for (let z = -1; z <= 1; z += 0.125) for (const y of [0.1, 0.75, CAR_BOX.roof]) pts.push([x * CAR_BOX.half, y, z * CAR_BOX.front]);
  pts.push([-1.45, 1.1, 0.1], [-1.25, 1.0, -0.2], [-1.25, 1.2, 0.3]);
  return pts;
})();
/** So breit (halber Blickwinkel quer, Grad) darf das Bild höchstens sein, ohne den Wagen zu zeigen: bis 21:9 (setFov). */
export const NUR_HALB = 50;
/**
 * Größter senkrechter Blickwinkel dieser Einstellungen: setFov hält quer mindestens 86° (16:9: 55° senkrecht, gut 43°
 * zu jeder Seite); bei 55° ist das Bild auch in 21:9 nur gut NUR_HALB zu jeder Seite breit.
 */
const FOV_NUR = 55;

/**
 * Kleinster Winkel (Grad) zwischen der Blickrichtung look − pos und einem Punkt des Wagens (CAR_PTS), quer gemessen
 * (um die Senkrechte); Punkte hinter der Kamera zählen als 180°. Über NUR_HALB: kein Stück des Wagens im Bild.
 */
export function carOff(pos, look) {
  const a = Math.atan2(look[0] - pos[0], -(look[2] - pos[2]));
  let min = 180;
  for (const q of CAR_PTS) {
    const b = Math.atan2(q[0] - pos[0], -(q[2] - pos[2]));
    let d = b - a;
    d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
    min = Math.min(min, Math.abs((d * 180) / Math.PI));
  }
  return min;
}

/** Steht pos (Rahmen des Wagens) mit Abstand neben dem Wagen (auch neben Mini Adams Arm am Fenster)? */
function besideCar(pos) {
  return Math.abs(pos[0]) > CAR_BOX.half + 0.7 || Math.abs(pos[2]) > CAR_BOX.front + 0.6;
}

/**
 * Die Kameras der Folge im Rahmen des haltenden Wagens: f = Mitte des Brunnens am Boden ({x, z}, links vor dem Wagen),
 * r = Radius seiner Insel, fi = Maße des Brunnens ({ r, h } seines Bausteins; ohne sie aus der Insel geschätzt), plan =
 * welche Einstellung in welchem Abschnitt läuft (tvPlan; ohne ihn die klassische Folge). Jede Kamera fährt in ihrer Zeit
 * langsam von a nach b (oder auf einem Bogen um den Brunnen, orbit) und schaut dabei auf look:
 * „Totale“ schräg von hinten links über die Flanke mit dem Fenster zum Brunnen, „Fenster“ von der Brunnenseite nah
 * ans offene Fenster (Megafon und Gesicht).
 * Dazu die Fahrten der neuen Folgen: „Kran“ senkt sich von hoch hinter dem Wagen, „Gegenüber“ schaut von jenseits des
 * Brunnens über ihn zum Wagen, „Profil“ schaut quer durchs offene Fenster auf Mini Adam mit dem Megafon,
 * „Frosch“ schaut vom Pflaster am Becken zur Figur hinauf, „Figur“ fährt nah an die Spitze, „Taube“ schaut von hoch
 * oben auf Brunnen und Wagen (diese drei nur noch in der Erzählung des Staffelfinales, finale.js).
 * Nach der Eröffnung nur der Brunnen, auf Augenhöhe (NUR_BRUNNEN, seit 08.12.2026): „Brunnen“ steht schräg vor ihm
 * (von der Straße voraus, der Wagen hinter der Kamera) und fährt langsam heran, „Kreis“ geht im Bogen vor ihm entlang,
 * „Nah“ steht näher und schaut zur Figur hinauf. Der Brunnen füllt das Bild wie im echten BrunnenTV. „Dreiviertel“ ist
 * die frühere Brunnen-Kamera (von vorn links aus der Höhe auf Brunnen und Wagen) – nur noch fürs Standbild im Album.
 * dolly: wie weit sie in schmalen Bildern höchstens zurückfahren darf (dollyFor). Die Kameras stehen über Fahrbahn,
 * Platz und Insel, nie im Wagen oder im Brunnen, auch zurückgefahren, und sehen, was sie zeigen (sees; tools/brunnen-
 * test.mjs prüft das an jedem Ort mit jeder Einstellung). extra: weitere Einstellungen, die gebaut werden sollen
 * (Staffelfinale, finale.js). Ergebnis: die Einstellungen nach Namen und seq (die Abschnitte der Folge der Reihe nach:
 * [von, bis, Name]).
 */
export function tvShots(f, r, fi = null, plan = CLASSIC, extra = []) {
  const P = { ...CLASSIC, ...(plan || {}) };
  // Totale: auf einen Punkt zwischen Fenster und Brunnen, näher am Fenster (der Wagen steht groß rechts im Bild)
  const totale = [-2.6 - 0.12 * r, 2.3 + 0.05 * r, 5.6 + 0.25 * r];
  const tLook = [WINDOW[0] + (f.x - WINDOW[0]) * 0.4, 0.95 + 0.03 * r, WINDOW[2] + (f.z - WINDOW[2]) * 0.4];
  // Fenster: 0,1 m höher als zuerst gebaut, damit die Leiste unter dem Fenster den Trichter weiter unten quert. Ganz
  // darunter läuft sie aus keiner Kamerahöhe: Sie liegt nur gut 10 cm vor dem Trichter, dessen Rand unter ihre Höhe
  // reicht; frei wäre er erst bei knapp 2 m, und schon ab 1,4 m schiebt sich die A-Säule vor Mini Adams Auge.
  const fenster = [MOUTH[0] - 1.3, MOUTH[1] + 0.3, MOUTH[2] - 1.0];
  const dreiv = [f.x * 0.4 - 0.6, 3.6 + 0.25 * r, f.z - 7.5 - 0.6 * r];
  // Maße des Brunnens und sein eigener Rahmen (+z: seine Vorderseite, zum Wagen) wie beim Standbild (stillShot)
  const fr = fi && fi.r > 0 ? fi.r : Math.max(1.5, r - 0.8);
  const h = Math.min(4.6, fi && fi.h > 0 ? fi.h : 2.5);
  const d = Math.hypot(f.x, f.z) || 1;
  const sn = -f.x / d;
  const cs = -f.z / d;
  const at = (x, y, z) => [f.x + x * cs + z * sn, y, f.z - x * sn + z * cs];
  const T = (slot) => SLOTS[slot];
  // über die großen Prachtbrunnen (und den Endgegner) hinweg sieht „Gegenüber“ das Fenster nicht: dort der Kran
  if (P.a === 'gegen' && fr > 6) P.a = 'kran';
  // (extra: Einstellungen, die die Folge außerhalb ihrer Abschnitte braucht – die Erzählung des Staffelfinales)
  const need = new Set([...Object.values(P), ...extra]);
  const all = {
    totale: { a: totale, b: [totale[0] + 0.35, totale[1] - 0.12, totale[2] - 0.8], look: tLook, fov: 50, dolly: 1.8, sees: 'beide' },
    fenster: { a: fenster, b: [fenster[0] + 0.22, fenster[1] + 0.02, fenster[2] + 0.18], look: [MOUTH[0] - 0.28, MOUTH[1] + 0.02, MOUTH[2] - 0.08], fov: 44, dolly: 1, sees: 'fenster' },
    dreiviertel: { a: dreiv, b: [dreiv[0] - 0.9, dreiv[1] + 0.3, dreiv[2] + 0.4], look: [f.x * 0.55 + 0.1, 1.0 + 0.06 * r, f.z * 0.5 + 0.3], fov: 46, dolly: 1.8, sees: 'beide' },
  };
  // --- nur der Brunnen, auf Augenhöhe (NUR_BRUNNEN): Winkel th um ihn (0: zum Wagen, +: auf der Straße voraus), so
  // weit weg, dass er das Bild füllt; der Blick hebt sich so, dass Becken und Spitze (bis 6,5 m) hineinpassen
  const top = Math.min(6.5, fi && fi.h > 0 ? fi.h : 2.5);
  const oneSided = !!(fi && fi.oneSided);
  const D0 = Math.min(fr + 3.5, Math.max(fr + 0.9, 1.25 * fr, (top + 0.3 - EYE) / Math.tan((22 * Math.PI) / 180)));
  const aim = (D, hi = 0.5) => {
    const aT = Math.atan((top + 0.25 - EYE) / D);
    const aB = Math.atan((EYE - 0.4) / D);
    const pitch = hi === 0.5 ? (aT - aB) / 2 : Math.atan((hi * top - EYE) / D);
    return { y: EYE + D * Math.tan(pitch), fov: Math.min(FOV_NUR, Math.max(50, ((aT + aB) * 180) / Math.PI * 1.15)) };
  };
  // Lage auf Augenhöhe im Winkel th und Abstand D; ok: neben dem Wagen, vor dem Becken und kein Stück Wagen im Bild
  const eye = (th, D) => at(Math.sin(th) * D, EYE, Math.cos(th) * D);
  const fine = (ths, Ds, lookY) => ths.every((th, i) => {
    const p = eye(th, Ds[i]);
    return besideCar(p) && Ds[i] > fr + 0.6 && carOff(p, [f.x, lookY, f.z]) > NUR_HALB + 4;
  });
  // vom gewünschten Winkel aus die nächste Lage suchen, die passt (erst weiter voraus, dann näher heran)
  const place = (ths, Ds, lookY) => {
    for (const dD of [1, 0.9, 0.8, 0.7, 0.6]) for (const dth of [0, -0.1, 0.1, -0.2, 0.2, -0.3, 0.3]) {
      const t2 = ths.map((x) => x + dth);
      const D2 = Ds.map((x) => Math.max(fr + 0.7, x * dD));
      if (fine(t2, D2, lookY)) return [t2, D2];
    }
    return [ths, Ds];
  };
  if (need.has('brunnen')) {
    const th = oneSided ? 0.7 : 1.1;
    const { y, fov } = aim(D0);
    const [[t0, t1], [d0, d1]] = place([th + 0.08, th - 0.06], [D0 + 0.3, D0 - 0.25], y);
    all.brunnen = { a: eye(t0, d0), b: eye(t1, d1), look: [f.x, y, f.z], fov, dolly: 1, sees: 'nurBrunnen' };
  }
  if (need.has('kreis')) {
    // im Bogen vor dem Brunnen entlang, auf Augenhöhe (der Wagen bleibt hinter der Kamera)
    const [a0, a1] = oneSided ? [0.95, 0.5] : [1.2, 0.75];
    const { y, fov } = aim(D0);
    const ths = [0, 0.25, 0.5, 0.75, 1].map((k) => a0 + (a1 - a0) * k);
    const [t2, D2] = place(ths, ths.map(() => D0), y);
    all.kreis = { orbit: { a0: t2[0], a1: t2[4], D: D2[0], y: EYE, c: [f.x, f.z] }, look: [f.x, y, f.z], fov, dolly: 1, sees: 'nurBrunnen' };
  }
  if (need.has('nah')) {
    // näher heran, der Blick zur Figur hinauf
    const th = oneSided ? 0.6 : 0.95;
    const D = Math.max(fr + 0.8, 0.7 * D0);
    const { y } = aim(D, 0.62);
    const [[t0, t1], [d0, d1]] = place([th - 0.05, th + 0.05], [D + 0.25, D - 0.2], y);
    all.nah = { a: eye(t0, d0), b: eye(t1, d1), look: [f.x, y, f.z], fov: 50, dolly: 1, sees: 'nurBrunnen' };
  }
  if (need.has('kran')) {
    const a = [-2.3 - 0.1 * r, 6.2 + 0.2 * r, 8.6 + 0.3 * r];
    all.kran = { a, b: [a[0] + 0.3, a[1] - 1.9, a[2] - 1.6], look: tLook, fov: 50, dolly: 1.6, sees: 'beide' };
  }
  if (need.has('gegen')) {
    // jenseits des Brunnens, seitlich versetzt (die Säule steht nicht zwischen Kamera und Fenster), über seiner Spitze
    const D = fr + 3.2;
    const y = Math.max(3.6, h + 2.4);
    const look = [WINDOW[0] + (f.x - WINDOW[0]) * 0.58, 1.0, WINDOW[2] + (f.z - WINDOW[2]) * 0.58];
    all.gegen = { a: at(Math.sin(1.4) * D, y, -Math.cos(1.4) * D), b: at(Math.sin(1.2) * (D - 0.5), y - 0.3, -Math.cos(1.2) * (D - 0.5)), look, fov: 50, dolly: 2, sees: 'beide' };
  }
  if (need.has('profil')) {
    // quer vor dem offenen Fenster auf Augenhöhe: Mini Adam dreht sich mit dem Megafon zum Brunnen und damit fast zur
    // Kamera; sie gleitet langsam etwas nach vorn, der Blick bleibt auf seinem Mund
    const a = [-2.45, 1.4, 0.55];
    all.profil = { a, b: [a[0] + 0.25, a[1] + 0.02, a[2] - 0.45], look: [MOUTH[0] - 0.12, MOUTH[1] + 0.03, MOUTH[2] - 0.02], fov: 40, dolly: 1, sees: 'fenster' };
  }
  if (need.has('frosch')) {
    // tief neben dem Becken (wo der Garten der Insel frei ist, STILL_LOW), zur Figur hinauf
    const D = fr + STILL_LOW.d;
    all.frosch = { a: at(Math.sin(STILL_LOW.a) * D, STILL_LOW.y + 0.1, Math.cos(STILL_LOW.a) * D), b: at(Math.sin(STILL_LOW.a - 0.12) * D, STILL_LOW.y + 0.35, Math.cos(STILL_LOW.a - 0.12) * D), look: at(0, 0.72 * h, 0), fov: 62, dolly: 1, sees: 'brunnen' };
  }
  if (need.has('figur')) {
    // nah an die Spitze: von vorn rechts, etwas über ihr, langsam heran
    const D = fr + 1.4;
    const y = 0.8 * h + 0.9;
    all.figur = { a: at(Math.sin(-0.45) * D, y, Math.cos(-0.45) * D), b: at(Math.sin(-0.3) * (D - 0.6), y - 0.15, Math.cos(-0.3) * (D - 0.6)), look: at(0, 0.82 * h, 0), fov: 44, dolly: 1, sees: 'brunnen' };
  }
  if (need.has('taube')) {
    // von hoch oben neben dem Becken, steil hinab auf Becken und Figur (der Wagen am Rand des Bilds)
    const y = h + 7.5;
    const D = fr + 2.2;
    all.taube = { a: at(D, y, -0.6), b: at(D - 0.4, y - 1.2, 0), look: at(0, 0.3, 0.78), fov: 55, dolly: 1.8, sees: 'brunnen' };
  }
  // die Abschnitte: gleiche Einstellung in c und d wird eine lange Fahrt
  const seq = [];
  for (const slot of ['a', 'b', 'c', 'd']) {
    const name = P[slot];
    const last = seq[seq.length - 1];
    if (last && last[2] === name) last[1] = T(slot)[1];
    else seq.push([T(slot)[0], T(slot)[1], name]);
  }
  const out = { seq, plan: P };
  for (const [name, s] of Object.entries(all)) out[name] = { ...s, t: [...(seq.find((q) => q[2] === name) ?? [0, 1]).slice(0, 2)] };
  // die klassischen drei behalten ihre Zeiten der klassischen Folge, wenn sie in dieser Folge nicht laufen (Standbild)
  if (!seq.some((q) => q[2] === 'totale')) out.totale.t = [0, TV.cams.fenster];
  if (!seq.some((q) => q[2] === 'fenster')) out.fenster.t = [TV.cams.fenster, TV.cams.brunnen];
  if (out.brunnen && !seq.some((q) => q[2] === 'brunnen')) out.brunnen.t = [TV.cams.brunnen, TV.back[0]];
  out.dreiviertel.t = [TV.cams.brunnen, TV.back[0]];
  return out;
}

/**
 * Die Kamera gehört nur auf den Brunnen (game/eroeffnung.js KAMERA): Die Einstellung am Fenster (Abschnitt b) endet
 * zur Sekunde t, und die Einstellung des Rufs (c) übernimmt schon dort – sie fährt dann langsamer, dieselbe Bahn.
 * Ohne Schnitt läuft die Folge wie geplant (b bis TV.cams.brunnen). t liegt mindestens 0,6 s in b und vor dem Ruf.
 * Ändert S (seq und die Zeiten der beiden Einstellungen); Ergebnis: die Sekunde des Schnitts oder null.
 */
export function schneide(S, t) {
  if (!S || !S.seq || S.seq.length < 3 || !(t > 0)) return null;
  const [b, c] = [S.seq[1], S.seq[2]];
  if (b[2] !== S.plan.b || c[2] !== S.plan.c || b[1] !== c[0]) return null;
  const at = Math.min(Math.max(t, b[0] + 0.6), TV.cams.brunnen);
  b[1] = at;
  c[0] = at;
  S[b[2]] = { ...S[b[2]], t: [b[0], at] };
  S[c[2]] = { ...S[c[2]], t: [at, c[1]] };
  S.weg = at;
  return at;
}

/**
 * Hochkant (und in schmalen Fenstern) zeigt das Bild weniger Breite als die gut 86° quer, für die die Kameras gebaut
 * sind: Dann fährt jede so weit von ihrem Blickpunkt zurück, dass Wagen und Brunnen trotzdem hineinpassen – höchstens
 * um ihr dolly. aspect: Breite durch Höhe. Ergebnis: Faktor für den Abstand zum Blickpunkt (1 = wie gebaut).
 */
export function dollyFor(aspect, max) {
  const half = Math.atan(Math.tan((VFOV_MAX * Math.PI) / 360) * aspect);
  return Math.min(max, Math.max(1, Math.tan((HFOV * Math.PI) / 360) / Math.tan(half)));
}

/**
 * Lage der Kamera einer Einstellung s zur Zeit t: pos und look (Arrays im Rahmen des Wagens, out wird gefüllt);
 * dolly (dollyFor): so viel weiter steht sie von ihrem Blickpunkt weg.
 */
export function shotPose(s, t, out = { pos: [0, 0, 0], look: [0, 0, 0] }, dolly = 1) {
  const k = smooth(s.t[0], s.t[1], t);
  if (s.orbit) {
    // Bogen um den Brunnen: Winkel von a0 nach a1 um look (im Rahmen des Brunnens wie tvShots at: 0 = zum Wagen)
    const o = s.orbit;
    const a = o.a0 + (o.a1 - o.a0) * k;
    const c = s.look;
    // (um die Mitte des Brunnens o.c; die Kamera schaut auf look)
    const fx = o.c ? o.c[0] : c[0];
    const fz = o.c ? o.c[1] : c[2];
    const d = Math.hypot(fx, fz) || 1;
    const sn = -fx / d;
    const cs = -fz / d;
    const x = Math.sin(a) * o.D;
    const z = Math.cos(a) * o.D;
    const p = [fx + x * cs + z * sn, o.y, fz - x * sn + z * cs];
    for (let i = 0; i < 3; i++) {
      out.look[i] = c[i];
      out.pos[i] = c[i] + (p[i] - c[i]) * dolly;
    }
    return out;
  }
  for (let i = 0; i < 3; i++) {
    const p = s.a[i] + (s.b[i] - s.a[i]) * k;
    out.look[i] = s.look[i];
    out.pos[i] = s.look[i] + (p - s.look[i]) * dolly;
  }
  return out;
}

/**
 * Standbild einer Folge fürs Album und den Abspann (main.js takeAlbumShot, zur Sekunde t der Folge): reihum nach der
 * Nummer der Folge einer von vier Blickwinkeln, damit die Bilder nicht alle gleich aussehen – vorn (auf Augenhöhe
 * gerade vor dem Brunnen), dreiviertel (die Brunnen-Kamera der Folge: Brunnen, Wagen und Mini Adam am Fenster), tief
 * (neben dem Becken zur Figur hinauf) und vom Auto (hinter dem offenen Fenster über die Flanke zum Brunnen).
 */
export const STILL = { t: TV.cams.brunnen + 1, kinds: ['vorn', 'dreiviertel', 'tief', 'auto'] };

/** Blickwinkel des Standbilds der Folge n (1, 2, …): 'vorn', 'dreiviertel', 'tief' oder 'auto'. */
export function stillKind(n) {
  const k = STILL.kinds;
  return k[(((Math.round(n) - 1) % k.length) + k.length) % k.length];
}

/**
 * Kamera des Standbilds der Folge n im Rahmen des haltenden Wagens (wie tvShots): f = Mitte des Brunnens ({x, z}), r =
 * Radius seiner Insel, fi = Maße des Brunnens ({ r, h } seines Bausteins; ohne sie aus der Insel geschätzt). Ergebnis
 * { kind, pos, look, fov } mit fov senkrecht in Grad für ein Bild in 16:9. Die Kameras stehen außerhalb von Wagen und
 * Becken und sehen den Brunnen frei (tools/brunnen-test.mjs prüft das an allen Orten).
 */
export function stillShot(f, r, fi, n) {
  const kind = stillKind(n);
  const fr = fi && fi.r > 0 ? fi.r : Math.max(1.5, r - 0.8);
  // (beim hohen Endgegner zählt, was bis 4,6 m reicht: Becken und Figuren, nicht die Spitze)
  const h = Math.min(4.6, fi && fi.h > 0 ? fi.h : 2.5);
  const d = Math.hypot(f.x, f.z) || 1;
  // Koordinaten des Brunnens (+z: seine Vorderseite, zum Wagen) → Rahmen des Wagens
  const sn = -f.x / d;
  const cs = -f.z / d;
  const at = (x, y, z) => [f.x + x * cs + z * sn, y, f.z - x * sn + z * cs];
  if (kind === 'dreiviertel') {
    const s = tvShots(f, r).dreiviertel;
    const p = shotPose(s, STILL.t);
    return { kind, pos: p.pos, look: p.look, fov: s.fov };
  }
  if (kind === 'vorn') {
    // so weit vor dem Brunnen, dass er ganz ins Bild passt, aber nie näher als 2,4 m an der Mitte des Wagens
    const D = Math.max(fr + 0.9, Math.min(fr + 2.6, d - 2.4));
    const wide = Math.atan((fr * 1.2) / D / (16 / 9));
    const tall = Math.atan((0.6 * h) / D);
    const fov = Math.min(62, Math.max(34, (2 * Math.max(wide, tall) * 180) / Math.PI));
    return { kind, pos: at(0.35, 1.45, D), look: at(0, 0.42 * h, 0), fov };
  }
  if (kind === 'tief') {
    const D = fr + STILL_LOW.d;
    return { kind, pos: at(Math.sin(STILL_LOW.a) * D, STILL_LOW.y, Math.cos(STILL_LOW.a) * D), look: at(0, 0.7 * h, 0), fov: 62 };
  }
  // vom Auto: links hinter dem Wagen in Augenhöhe, an der Flanke entlang über das offene Fenster (Mini Adam mit dem
  // Megafon) zum Brunnen; die Kamera schaut zwischen beide und ist so weit, dass beide ins Bild passen
  const pos = [-1.55, 1.7, 2.75];
  const aw = Math.atan2(WINDOW[0] - pos[0], pos[2] - WINDOW[2]);
  const af = Math.atan2(f.x - pos[0], pos[2] - f.z);
  const a = (aw + af) / 2;
  const far = Math.hypot(f.x - pos[0], f.z - pos[2]) * 0.7;
  const half = Math.abs(aw - af) / 2 + (9 * Math.PI) / 180;
  const fov = Math.min(62, Math.max(40, (2 * Math.atan(Math.tan(half) / (16 / 9)) * 180) / Math.PI));
  return { kind, pos, look: [pos[0] + Math.sin(a) * far, 0.95 + 0.1 * h, pos[2] - Math.cos(a) * far], fov };
}
