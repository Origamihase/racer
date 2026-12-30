// BrunnenTV am Navi-Ziel der Reise: Der Wagen steht neben dem Brunnen (plan.js SIDE_VIEW), das Fahrerfenster geht
// herunter, Mini Adam nimmt das Megafon und spricht durchs offene Fenster zum Brunnen, drei Kameras zeigen Wagen,
// Fenster und Brunnen, der Chat jubelt, OMI sagt etwas dazu – dann geht das Fenster wieder hoch, und die Fahrt geht
// weiter. Hier steht der Fahrplan der Folge (Sekunden ab dem Halt) mit allem, was sich daraus ohne Grafik rechnen
// lässt: Das Spiel (Game.startBrunnenTV) führt die Zeit, die Sätze, den Chat und OMI, main.js zeigt Fenster,
// Megafon und Kameras. Überspringen lässt sie sich nicht (Besitzer, 21.11.2026: „BrunnenTV soll sich nicht skippen
// lassen.“) – weder am Ziel noch unterwegs: keine Taste, kein Tipp aufs Bild, kein Knopf am Gamepad; sie dauert end
// Sekunden und endet immer gleich: Fenster zu, Megafon zurück auf dem Beifahrersitz, der Wagen darf weiter.

import { clamp } from '../../util.js';
import { TROCKEN } from '../../game/zustand.js';
import { STILL_LOW } from '../kit/layout.js';

// Der Bauplan zählt die Fontäne mit. Springt kein Wasser, zählt für die Kamera nur, was noch zu sehen ist.
function bildHoehe(fi) {
  const h = fi?.h > 0 ? fi.h : 2.5;
  if (!TROCKEN.has(fi?.zustand) || !fi.spitzen?.length) return h;
  return Math.min(h, fi.spitzen.reduce((oben, q) => Math.max(oben, q[1]), 0.5));
}

/**
 * card: Bauchbinde „BrunnenTV · Folge N“ und Jingle · line: Mini Adam eröffnet durchs Megafon („Willkommen bei
 * BrunnenTV!“, dann meist „Was ist das für ein Brunnen?“ oder sein Gruß an diesen Brunnen) · chat: der Chat jubelt ·
 * gruss: bis dahin ist die Eröffnung gesprochen · karte: die Karte seiner Wertung am Rand (game/wertung.js), Zeile für
 * Zeile · fazit: Herr Schönnbruns Fazit durchs Megafon, dazu Note und Stufe auf der Karte · call: Mini Adams Ruf
 * „Schöner Brunnen!“ – in jeder Folge, gegen Ende, solange das Megafon oben ist · nomi: OMI sagt etwas zum Brunnen ·
 * end: die Folge ist vorbei (der Wagen darf weiter; das erste Gebot der nächsten Runde kommt frühestens pause Sekunden
 * später). Seit der festen Eröffnung und der Wertung (05.12.2026) dauerte sie 16 s statt 12.
 * Der Ruf kommt am Schluss (der Besitzer am 08.12.2026: „‚Schöner Brunnen‘ soll nicht gleich am Anfang von BrunnenTV zu
 * hören sein, sondern eher am Ende.“ – so enden auch die meisten Clips auf dem Kanal BrunnenTV: „meist endet ein Clip
 * einfach mit ‚Schöner Brunnen‘“, wissensarchiv/brunnentv/befunde.md): Eröffnung, Wertung und Fazit, dann der Ruf,
 * dann OMI; seitdem dauert die Folge 17,4 s.
 * window: Fenster herunter [von, bis] und wieder hoch · lift: Megafon an den Mund und wieder hinunter (ab show ist es
 * in der Hand zu sehen, darunter liegt die Hand unter der Gürtellinie) · look: Kopf zum Fenster · cams: Schnitte auf
 * die Kameras „Fenster“ und „Brunnen“ · back: zurück zur Kamera des Spielers · fade: Abblenden, wo die Kamera ins
 * Cockpit springt.
 */
export const TV = {
  card: 1.0, line: 2.0, chat: 2.6, gruss: 8.0, karte: 7.8, fazit: 9.2, call: 12.8, nomi: 15.4, end: 17.4, pause: 1.5,
  window: { down: [0.4, 1.4], up: [16.0, 17.0] },
  lift: { up: [1.2, 2.0], down: [15.6, 16.2], show: 0.4 },
  look: { on: [1.0, 1.6], off: [15.6, 16.4] },
  cams: { fenster: 3.4, brunnen: 7.6, mitte: 12.6 },
  back: [16.6, 17.4],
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
 * die klassische Folge (CLASSIC); mit S (tvShots) die Einstellungen dieser Folge (S.seq).
 */
export function shotAt(t, S = null) {
  if (S && S.seq) {
    if (t >= TV.back[0]) return 'zurueck';
    for (const [, t1, name] of S.seq) if (t < t1) return name;
    return S.seq[S.seq.length - 1][2];
  }
  if (t < TV.cams.fenster) return CLASSIC.a;
  if (t < TV.cams.brunnen) return CLASSIC.b;
  return t < TV.back[0] ? CLASSIC.c : 'zurueck';
}

/**
 * Kamerafahrten (der Besitzer am 27.11.2026 zum Vorschlag „Neue Kamerafahrten“: „1 und 3 klingen toll“): Statt immer
 * Totale, Fenster, Brunnen wählt jede Folge für jeden ihrer vier Abschnitte eine Einstellung aus einem Vorrat.
 * a: Mini Adam hebt das Megafon und eröffnet durchs Fenster – nur kurz, bis „Willkommen bei BrunnenTV“ gesprochen ist
 * (schneide) · b: der Gruß, c: Wertung und Fazit, d: der Ruf „Schöner Brunnen!“ und OMIs Satz – b bis d nur der Brunnen,
 * auf Augenhöhe (NUR_BRUNNEN). Steht in c und d dieselbe Einstellung, ist es eine lange Fahrt.
 * Seit dem 17.12.2026 zeigt nur noch a Mini Adam (der Besitzer zu zwei Bildern aus dem Staffelfinale, die Wagen und
 * Mini Adam zeigten: „Mini Adam sollte während BrunnenTV nicht zu sehen sein.“ – „Das Auto soll nicht verschwinden. Die
 * Kamera soll es nur nicht zeigen. Der Brunnen soll ins Bild.“ – „Zeige Mini Adam mit dem Megafon nur kurz. Danach soll
 * der Brunnen zu sehen sein.“; so filmt Adam BrunnenTV auch selbst, mit dem Handy auf den Brunnen,
 * wissensarchiv/brunnentv/befunde.md). Die früheren Totalen über Wagen und Brunnen (Totale, Kran, Gegenüber) und die
 * Fahrten Frosch, Figur und Taube des Staffelfinales gibt es nicht mehr.
 * Seit dem 08.12.2026 ist das immer der Schwenk um den Brunnen (der Besitzer zu Vorher/Nachher-Bildern, die einen
 * Brunnen auf Augenhöhe von vorn, schräg und nah zeigen: „So ein kleiner Kameraschwenk, wie auf den Bildern, würde mir
 * bei BrunnenTV gefallen. Es soll nur nicht Mini Adam und sein Tesla zu sehen sein. Mit dem Kameraschwenk sieht man den
 * Brunnen noch schöner.“): „Schwenk“ oder „Gegenschwenk“, dieselbe Fahrt in der anderen Richtung.
 * sees: was die Einstellung im Bild haben muss ('beide': Fenster und Brunnen; 'fenster'; 'brunnen'; 'nurBrunnen': der
 * Brunnen und nichts vom Wagen), so prüft es
 * tools/brunnen-test.mjs an jedem Ort.
 */
export const SLOTS = { a: [0, TV.cams.fenster], b: [TV.cams.fenster, TV.cams.brunnen], c: [TV.cams.brunnen, TV.cams.mitte], d: [TV.cams.mitte, TV.back[0]] };
export const POOL = { a: ['fenster', 'profil'], b: ['heran', 'brunnen', 'kreis', 'gegenkreis', 'nah', 'aufblick'], c: ['schwenk', 'gegenschwenk'], d: ['schwenk', 'gegenschwenk'] };
/**
 * Nach der Eröffnung gehört das Bild nur dem Brunnen (der Besitzer am 08.12.2026 mit einem Bild aus dem echten
 * BrunnenTV: „Im Original ist nur der Brunnen zu sehen. Adam ist nicht im Bild. Nur der Brunnen.“ – Mini Adam mit dem
 * Megafon am Anfang bleibt): Die Einstellungen der Abschnitte c und d stehen auf Augenhöhe vor dem Brunnen, er füllt
 * das Bild, Wagen und Mini Adam sind nicht darin (sees 'nurBrunnen'; tools/brunnen-test.mjs prüft das an jedem Ort,
 * quer und hochkant).
 */
export const NUR_BRUNNEN = new Set([...POOL.b, ...POOL.c, ...POOL.d]);
/** Augenhöhe der Kamera am Brunnen (wie jemand, der mit dem Handy vor ihm steht) */
export const EYE = 1.55;
/** Die klassische Folge (so sah jede bis zum 27.11. aus; auch die erste Folge jedes Spielstands). */
export const CLASSIC = { a: 'fenster', b: 'heran', c: 'schwenk', d: 'schwenk' };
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
    // (der Schwenk läuft durch c und d: eine lange Fahrt, nicht zwei halbe)
    plan.d = plan.c;
    const same = prev ? ['a', 'b', 'c', 'd'].filter((x) => plan[x] === prev[x]).length : 0;
    // nicht genau die klassische Folge (die bekommt nur die erste) und nicht fast die von eben
    const classic = ['a', 'b', 'c', 'd'].every((x) => plan[x] === CLASSIC[x]);
    if (!classic && same <= 2) return plan;
  }
  return { a: 'profil', b: 'aufblick', c: 'gegenschwenk', d: 'gegenschwenk' };
}

/**
 * Durch welches Fenster die Folge geht: 1 das des Fahrers, −1 das des Beifahrers. fx: Mitte des Brunnens quer im Rahmen
 * des haltenden Wagens (Simulation, x rechts), spiegel: Maßstab x des gezeichneten Wagens (−1: im Linksverkehr
 * zurückgespiegelt, main.js setSpiegel – sein Fahrerfenster liegt dann in der Simulation rechts). Das Fahrerfenster
 * liegt im Rahmen des Wagenmodells links (−x). (Der Besitzer, 20.12.2026: „Wenn der Brunnen auf der Seite des
 * Beifahrers ist, muss das Fenster auf der Beifahrerseite runter und Mini Adam ruft mit dem Megafon aus der
 * Beifahrerseite raus.“)
 */
export function brunnenSeite(fx, spiegel = 1) {
  return fx * Math.sign(spiegel || 1) > 0 ? -1 : 1;
}

// Mund von Mini Adam im Rahmen des Wagens (x rechts, y oben, vorn −z; models/tesla.js, Adam sitzt
// bei x −0,3 und dreht den Kopf zum Fenster)
const MOUTH = [-0.39, 1.0, 0.18];

// Der Wagen im eigenen Rahmen (models/tesla.js, wie tools/brunnen-test.mjs CAR) und Mini Adams Arm mit dem Megafon
// durchs offene Fenster: Punkte auf seiner Hülle, die eine Einstellung „nur Brunnen“ nicht im Bild haben darf
const CAR_BOX = { half: 0.95, front: 2.4, roof: 1.5 };
// (nur sein Umriss von oben: carOff misst quer)
const CAR_PTS = (() => {
  const pts = [];
  for (let x = -1; x <= 1; x += 0.25) for (let z = -1; z <= 1; z += 0.125) if (Math.abs(x) === 1 || Math.abs(z) === 1) pts.push([x * CAR_BOX.half, z * CAR_BOX.front]);
  pts.push([-1.45, 0.1], [-1.25, -0.2], [-1.25, 0.3]);
  return pts;
})();
/** So breit (halber Blickwinkel quer, Grad) darf das Bild höchstens sein, ohne den Wagen zu zeigen: bis 21:9 (setFov). */
export const NUR_HALB = 50;
/**
 * Größter senkrechter Blickwinkel dieser Einstellungen: setFov hält quer mindestens 86° (16:9: 55° senkrecht, gut 43°
 * zu jeder Seite); bei 55° ist das Bild auch in 21:9 nur gut NUR_HALB zu jeder Seite breit.
 */
const FOV_NUR = 55;
/** So weit darf sich das Bild höchstens öffnen, um beim Ruf Becken und Spitze zu zeigen (rufBlick); wie beim Standbild, darüber verzerrt es. */
const FOV_RUF = 65;
/** Nach diesem Teil ihrer Fahrt zeigt die Kamera den ganzen Brunnen: kurz bevor Mini Adam ruft (c und d: 7,6 bis 16,6 s). */
const RUF_BIS = 0.55;

/** Senkrechter Blickwinkel im Bild (Grad) für verlangte fov wie main/kameras.js setFov; aspect: Breite durch Höhe. */
function senkrecht(fov, aspect) {
  return Math.min(VFOV_MAX, Math.max(fov, (Math.atan(Math.tan((HFOV * Math.PI) / 360) / aspect) * 360) / Math.PI));
}

/**
 * Kleinster Winkel (Grad) zwischen der Blickrichtung look − pos und einem Punkt des Wagens (CAR_PTS), quer gemessen
 * (um die Senkrechte); Punkte hinter der Kamera zählen als 180°. Über NUR_HALB: kein Stück des Wagens im Bild.
 */
export function carOff(pos, look) {
  const a = Math.atan2(look[0] - pos[0], -(look[2] - pos[2]));
  let min = 180;
  for (const q of CAR_PTS) {
    const b = Math.atan2(q[0] - pos[0], -(q[1] - pos[2]));
    let d = b - a;
    d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
    min = Math.min(min, Math.abs((d * 180) / Math.PI));
  }
  return min;
}

/** Wie weit (Grad, quer) Laterne und Pfosten der Zierden neben der Blickrichtung stehen müssen, wenn sie vor dem Brunnen stehen. */
export const POST_OFF = { lamp: 24, sign: 16, knapp: 9 };
/**
 * In welcher Reihenfolge der Schwenk seinen Bogen sucht: [Länge (rad), Strenge] – lange Bögen streng, dann kürzere,
 * erst dann lange mit knappem Abstand zu den Pfosten (SCHWENK_LANG), dann kurze (SCHWENK_KURZ); SCHWENK_ANY, wenn an den
 * Zierden kein Bogen vorbeikommt.
 */
const SCHWENK_LANG = [[0.75, 3], [0.6, 3], [0.75, 2], [0.6, 2], [0.45, 3], [0.45, 2], [0.75, 1], [0.6, 1], [0.45, 1]];
const SCHWENK_KURZ = [[0.3, 3], [0.3, 2], [0.3, 1], [0.2, 3], [0.2, 2], [0.2, 1]];
const SCHWENK_ANY = [[0.75, 0], [0.6, 0], [0.45, 0], [0.3, 0], [0.2, 0], [0.75, -1], [0.45, -1], [0.2, -1]];
/**
 * Um so viel (rad) dürfen die Fahrten auf den Brunnen von ihrem Winkel abweichen, die nächsten zuerst. NAH reicht, wenn
 * der Wagen am Haltepunkt steht. Hält er ein paar Meter weiter, steht er oft gerade dort, wo die Kamera hin will: WEIT
 * führt sie vor die Vorderseite des Brunnens oder weiter voraus.
 */
const NAH = [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3, 0.45, -0.45, 0.6, -0.6];
const WEIT = [-0.8, 0.8, -1, 1, -1.2, 1.2, -1.4, -1.6, -1.8];

/**
 * Stört der Pfosten q (Laterne, Tafel, Schild; [x, y, z]) den Blick von p auf die Mitte c ([x, z]) des Brunnens im
 * Abstand D nicht? Nicht näher als near (Meter), und steht er näher an der Kamera als die Mitte, dann mindestens off
 * Grad neben der Blickrichtung.
 */
export function postClear(p, c, q, D, off, near = 1.5) {
  const dq = Math.hypot(p[0] - q[0], p[2] - q[2]);
  if (dq < near) return false;
  if (dq >= D) return true;
  let a = Math.atan2(q[0] - p[0], -(q[2] - p[2])) - Math.atan2(c[0] - p[0], -(c[1] - p[2]));
  a -= Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
  return Math.abs(a) * (180 / Math.PI) >= off;
}

/** Steht pos (Rahmen des Wagens) mit Abstand neben dem Wagen (auch neben Mini Adams Arm am Fenster)? */
function besideCar(pos) {
  return Math.abs(pos[0]) > CAR_BOX.half + 0.7 || Math.abs(pos[2]) > CAR_BOX.front + 0.6;
}

/** Punkte aus dem Rahmen eines Brunnens (Mitte f = { x, z }, um a gedreht um y) in den Rahmen des Wagens. */
function rahmen(f, a) {
  const sn = Math.sin(a);
  const cs = Math.cos(a);
  return (x, y, z) => [f.x + x * cs + z * sn, y, f.z - x * sn + z * cs];
}

/**
 * Wohin die Vorderseite (+z) des Brunnens zeigt, als Drehung um y im Rahmen des Wagens. Gebaut ist er zum Haltepunkt
 * gedreht (plan.js squareOf heading), halten darf der Wagen aber ein paar Meter davor und dahinter (am Ziel
 * ZIEL_FENSTER, unterwegs ziel.js WAY): Dann schaut der Brunnen an ihm vorbei, bei kleinen Inseln um mehr als 50 Grad.
 * fi.dreh: gemessen am gebauten Brunnen (scenes/tv.js); ohne sie steht der Wagen genau am Haltepunkt.
 */
function vorderseite(f, fi) {
  return fi && Number.isFinite(fi.dreh) ? fi.dreh : Math.atan2(-f.x, -f.z);
}

/**
 * Die Kameras der Folge im Rahmen des haltenden Wagens: f = Mitte des Brunnens am Boden ({x, z}, links vor dem Wagen),
 * r = Radius seiner Insel, fi = Maße des Brunnens ({ r, h } seines Bausteins; ohne sie aus der Insel geschätzt; spitzen:
 * was ihn wirklich oben begrenzt, brunnenSpitzen; water: wie hoch das Wasser im Becken steht; seite:
 * durch welches Fenster, brunnenSeite – −1: Mini Adam ruft quer über den Beifahrersitz hinaus), plan =
 * welche Einstellung in welchem Abschnitt läuft (tvPlan; ohne ihn die klassische Folge). Jede Kamera fährt in ihrer Zeit
 * langsam von a nach b (oder auf einem Bogen um den Brunnen, orbit) und schaut dabei auf look:
 * „Totale“ schräg von hinten links über die Flanke mit dem Fenster zum Brunnen, „Fenster“ von der Brunnenseite nah
 * ans offene Fenster (Megafon und Gesicht).
 * Dazu die Fahrten der neuen Folgen: „Kran“ senkt sich von hoch hinter dem Wagen, „Gegenüber“ schaut von jenseits des
 * Brunnens über ihn zum Wagen, „Profil“ schaut quer durchs offene Fenster auf Mini Adam mit dem Megafon,
 * „Frosch“ schaut vom Pflaster am Becken zur Figur hinauf, „Figur“ fährt nah an die Spitze, „Taube“ schaut von hoch
 * oben auf Brunnen und Wagen (diese drei nur noch in der Erzählung des Staffelfinales, finale.js).
 * Nach der Eröffnung der Schwenk (seit 08.12.2026, siehe POOL): ein langsamer Bogen um den Brunnen auf Augenhöhe, von
 * weit draußen näher heran, an Laternen und Pfosten der Zierden vorbei (fi.posts), „Gegenschwenk“ andersherum.
 * Für die Folge mit Walte und die Erzählung des Staffelfinales (NUR_BRUNNEN, seit 08.12.2026): „Brunnen“ steht schräg vor ihm
 * (von der Straße voraus, der Wagen hinter der Kamera) und fährt langsam heran, „Kreis“ geht im Bogen vor ihm entlang,
 * „Nah“ steht näher und schaut zur Figur hinauf. Der Brunnen füllt das Bild wie im echten BrunnenTV.
 * dolly: wie weit sie in schmalen Bildern höchstens zurückfahren darf (dollyFor). Die Kameras stehen über Fahrbahn,
 * Platz und Insel, nie im Wagen oder im Brunnen, auch zurückgefahren, und sehen, was sie zeigen (sees; tools/brunnen-
 * test.mjs prüft das an jedem Ort mit jeder Einstellung). extra: weitere Einstellungen, die gebaut werden sollen
 * (Staffelfinale, finale.js). Ergebnis: die Einstellungen nach Namen und seq (die Abschnitte der Folge der Reihe nach:
 * [von, bis, Name]).
 */
export function tvShots(f, r, fi = null, plan = CLASSIC, extra = []) {
  const P = { ...CLASSIC, ...(plan || {}) };
  // Mini Adams Mund: geht die Folge durchs Fenster des Beifahrers (fi.seite −1, brunnenSeite), sitzt er auf der anderen
  // Seite des Wagens und ruft quer über den Beifahrersitz hinaus – Fenster und Profil stehen weiter vor dem offenen
  // Fenster zum Brunnen, schauen aber hinein auf ihn und das Megafon
  const drueben = !!fi && fi.seite < 0;
  const mund = drueben ? [-MOUTH[0], MOUTH[1], MOUTH[2]] : MOUTH;
  // Fenster: 0,1 m höher als zuerst gebaut, damit die Leiste unter dem Fenster den Trichter weiter unten quert. Ganz
  // darunter läuft sie aus keiner Kamerahöhe: Sie liegt nur gut 10 cm vor dem Trichter, dessen Rand unter ihre Höhe
  // reicht; frei wäre er erst bei knapp 2 m, und schon ab 1,4 m schiebt sich die A-Säule vor Mini Adams Auge.
  // Drüben sitzt er weiter weg, der Blick quert die Scheibe also weiter vorn und höher: Die Kamera steht dort tiefer und
  // weiter hinten, sonst läuft die A-Säule quer über Auge und Nase (London, 30.12.2026; brunnenblick-test).
  const fenster = [MOUTH[0] - 1.3, MOUTH[1] + (drueben ? 0.17 : 0.3), MOUTH[2] - (drueben ? 0.68 : 1.0)];
  // Maße des Brunnens und sein eigener Rahmen (+z: seine Vorderseite) wie beim Standbild (stillShot)
  const fr = fi && fi.r > 0 ? fi.r : Math.max(1.5, r - 0.8);
  const vorn = vorderseite(f, fi);
  const at = rahmen(f, vorn);
  const T = (slot) => SLOTS[slot];
  // (extra: Einstellungen, die die Folge außerhalb ihrer Abschnitte braucht – die Erzählung des Staffelfinales)
  const need = new Set([...Object.values(P), ...extra]);
  // (Gegenkreis und Aufblick bauen auf Kreis und Nah auf)
  for (const [x, y] of [['gegenkreis', 'kreis'], ['aufblick', 'nah']]) if (need.has(x)) need.add(y);
  const all = {
    fenster: { a: fenster, b: [fenster[0] + 0.22, fenster[1] + 0.02, fenster[2] + 0.18], look: [mund[0] - 0.28, mund[1] + 0.02, mund[2] - 0.08], fov: 44, dolly: 1, sees: 'fenster' },
  };
  // --- nur der Brunnen, auf Augenhöhe (NUR_BRUNNEN): Winkel th um ihn (0: vor seiner Vorderseite – dort steht am
  // Haltepunkt der Wagen –, +: auf der Straße voraus), so weit weg, dass er das Bild füllt; der Blick hebt sich so,
  // dass Becken und Spitze (bis 6,5 m) hineinpassen
  const hoehe = bildHoehe(fi);
  const top = Math.min(6.5, hoehe);
  // (die Fahrten, die den ganzen Brunnen zeigen – Schwenk, Heran, Aufblick –, nehmen ihn bis zur Spitze, auch den gut
  // 15 m hohen Turm des Schönen Brunnens im Staffelfinale; der Besitzer am 17.12.2026: „Der Brunnen soll ins Bild.“)
  const topS = Math.min(16, hoehe);
  const oneSided = !!(fi && fi.oneSided);
  const D0 = Math.min(fr + 3.5, Math.max(fr + 0.7, 1.25 * fr, (top + 0.3 - EYE) / Math.tan((22 * Math.PI) / 180)));
  const aim = (D, hi = 0.5) => {
    const aT = Math.atan((top + 0.25 - EYE) / D);
    const aB = Math.atan((EYE - 0.4) / D);
    const pitch = hi === 0.5 ? (aT - aB) / 2 : Math.atan((hi * top - EYE) / D);
    return { y: EYE + D * Math.tan(pitch), fov: Math.min(FOV_NUR, Math.max(50, ((aT + aB) * 180) / Math.PI * 1.15)) };
  };
  // Lage auf Augenhöhe im Winkel th und Abstand D; ok: neben dem Wagen, vor dem Becken und kein Stück Wagen im Bild
  const eye = (th, D) => at(Math.sin(th) * D, EYE, Math.cos(th) * D);
  // (seine Vorderseite bleibt zu sehen: einen Brunnen mit einer Schauseite zeigt keine Fahrt von hinten, die anderen
  // höchstens schräg von hinten; auf der Seite hinter dem Wagen führe die Kamera in den Gegenverkehr)
  const schau = (th) => th > -0.85 && th < (oneSided ? 1.4 : 1.75);
  // (rand: so viele Grad bleibt der Wagen mindestens neben dem Bild, siehe NUR_HALB)
  let rand = 4;
  const ohneWagen = (p) => besideCar(p) && carOff(p, [f.x, EYE, f.z]) > NUR_HALB + rand;
  const fine = (ths, Ds) => ths.every((th, i) => schau(th) && Ds[i] > fr + 0.6 && ohneWagen(eye(th, Ds[i])));
  // vom gewünschten Winkel aus die nächste Lage suchen, die passt (erst weiter voraus, dann näher heran); null: keine
  const place = (ths, Ds) => {
    for (const [quer, m] of [[[0, -0.1, 0.1, -0.2, 0.2, -0.3, 0.3], 4], [[-0.45, 0.45, -0.6, 0.6, ...WEIT], 4], [[...NAH, ...WEIT], 1]]) {
      rand = m;
      for (const dD of [1, 0.9, 0.8, 0.7, 0.6]) for (const dth of quer) {
        const t2 = ths.map((x) => x + dth);
        const D2 = Ds.map((x) => Math.max(fr + 0.7, x * dD));
        if (fine(t2, D2)) return [t2, D2];
      }
    }
    return null;
  };
  // Schwenk: ein langsamer Bogen um den Brunnen auf Augenhöhe, der von weit draußen (der Platz um ihn mit im Bild, wie
  // auf den Vorschaubildern: 8 bis 9 m vor einem Marktbrunnen) näher heranfährt; der Blick hebt sich dabei etwas zur
  // Spitze. Gesucht wird der längste Bogen (bis 0,75 rad, gut 40°) nahe der Mitte der freien Seite, an dem an keiner
  // Stelle ein Stück vom Wagen im Bild ist; der Gegenschwenk läuft den Bogen in der anderen Richtung (auch er beginnt
  // weit und endet nah).
  // Laternen und Pfosten der Zierden (fi.posts aus brunnen-zier.js zierPlan, im Rahmen des Brunnens): Was näher an der
  // Kamera steht als die Mitte des Brunnens, steht seitlich, nicht vor ihm – eine Laterne mindestens POST_OFF.lamp
  // neben der Blickrichtung, ein Pfosten mit Tafel oder Schild POST_OFF.sign –, und keins näher als 1,5 m
  const posts = [
    ...(fi && fi.posts && fi.posts.lamps ? fi.posts.lamps : []).map(([x, z]) => [at(x, 0, z), POST_OFF.lamp]),
    ...(fi && fi.posts && fi.posts.sign ? [[at(fi.posts.sign[0], 0, fi.posts.sign[1]), POST_OFF.sign]] : []),
  ];
  // (strict 3: alle Zierden neben der ganzen Breite des Brunnens; 2: POST_OFF neben der Blickrichtung; 1: die
  // niedrigen Pfosten nur POST_OFF.knapp; 0: nur die Laternen; −1: ohne Zierden)
  let strict = 3;
  const breit = (D) => (Math.atan((0.7 * fr) / D) * 180) / Math.PI;
  const offAt = (off, D) => (strict === 3 ? Math.max(off, breit(D)) : strict === 1 && off === POST_OFF.sign ? POST_OFF.knapp : off);
  // (eine Laterne steht auch am Rand nicht groß im Vordergrund: höchstens ein Viertel näher als die Mitte des Brunnens)
  const nearAt = (off, D) => (off === POST_OFF.lamp && strict >= 2 ? Math.max(1.5, 0.75 * D) : 1.5);
  const clear = (p, D) => strict < 0 || posts.every(([q, off]) => (strict === 0 && off === POST_OFF.sign) || postClear(p, [f.x, f.z], q, D, offAt(off, D), nearAt(off, D)));
  // Blick des Schwenks: wie aim, nur reicht das Bild unten bis an den Fuß des Beckens vorn (es steht D − 0,75 fr vor
  // der Kamera), damit der ganze Brunnen mit etwas Platz drumherum im Bild ist – wie auf den Vorschaubildern
  // (voll: bis zur echten Spitze, topS; sonst wie die übrigen Einstellungen bis top. Schwenk und Heran beginnen weit
  // mit der Spitze im Bild und senken den Blick beim Heranfahren aufs Becken – am hohen Turm im Staffelfinale ein
  // Blick von der Spitze herab, an allen anderen Brunnen ist top = topS)
  const aimS = (D, voll = false) => {
    const aT = Math.atan(((voll ? topS : top) + 0.35 - EYE) / D);
    const aB = Math.atan((EYE - 0.15) / Math.max(1.2, D - 0.75 * fr));
    const fov = Math.min(FOV_NUR, Math.max(50, ((aT + aB) * 180) / Math.PI * 1.12));
    // (passt nicht alles hinein, bleibt die Spitze im Bild und unten wird angeschnitten)
    const half = (fov * Math.PI) / 360;
    const pitch = aT - half * 0.92;
    return { y: EYE + D * Math.tan(Math.max(pitch, (aT - aB) / 2)), fov };
  };
  // (order: SCHWENK_LANG, _KURZ oder _ANY, quer: NAH oder WEIT, m: rand)
  const schwenk = (rev, order, quer, m) => {
    rand = m;
    const Dw = Math.min(fr + 6, Math.max(D0 + 1.5, 2.4 * fr));
    const Dn = Math.max(fr + 1.0, Math.min(D0, 0.75 * Dw));
    const mid = oneSided ? 0.75 : 1.0;
    // (lange Bögen zuerst – er soll ein Schwenk sein, kein Standbild –, und dabei so streng wie möglich)
    for (const [L, st] of order) {
      strict = st;
      for (const k of [1, 0.9, 0.8, 0.7, 0.6]) {
        const d0 = Math.max(fr + 1.1, Dw * k);
        const d1 = Math.max(fr + 0.7, Math.min(d0 - 0.3, Dn * Math.max(k, 0.85)));
        const w = aimS(d0, true);
        const n = aimS(d1);
        for (const dc of quer) {
          const c = mid + dc;
          const [a0, a1] = rev ? [c + L / 2, c - L / 2] : [c - L / 2, c + L / 2];
          let ok = schau(a0) && schau(a1);
          for (let j = 0; j <= 8 && ok; j++) {
            const u = j / 8;
            const D = d0 + (d1 - d0) * u;
            const p = eye(a0 + (a1 - a0) * u, D);
            ok = D > fr + 0.6 && clear(p, D) && ohneWagen(p);
          }
          if (ok) {
            const fov = Math.min(FOV_NUR, Math.max(w.fov, n.fov));
            return { orbit: { a0, a1, D: d0, D1: d1, y: EYE, c: [f.x, f.z], w: vorn }, look: [f.x, w.y, f.z], look1: [f.x, n.y, f.z], fov, dolly: 1, sees: 'nurBrunnen', frei: strict };
          }
        }
      }
    }
    return null;
  };
  // „Brunnen“: langsam heran – auch der Ersatz, wo eine andere Fahrt keinen Platz hat (sie braucht am wenigsten; an
  // keinem Brunnen und keinem Halt fand auch sie keinen)
  const heran = () => {
    if (!all.brunnen) {
      const th = oneSided ? 0.7 : 1.1;
      const [ths, Ds] = [[th + 0.08, th - 0.06], [D0 + 0.3, D0 - 0.25]];
      const { y, fov } = aim(D0);
      const [[t0, t1], [d0, d1]] = place(ths, Ds) ?? [ths, Ds];
      all.brunnen = { a: eye(t0, d0), b: eye(t1, d1), look: [f.x, y, f.z], fov, dolly: 1, sees: 'nurBrunnen' };
    }
    return { ...all.brunnen };
  };
  for (const [name, rev] of [['schwenk', false], ['gegenschwenk', true]]) {
    if (!need.has(name)) continue;
    // (lieber ein langer Bogen von etwas weiter weg als ein kurzer; nur wo keiner an den Zierden vorbeikommt, ohne sie;
    // wo gar kein Bogen frei ist, fährt die Kamera wie „Brunnen“ langsam heran)
    let s = null;
    for (const order of [SCHWENK_LANG, SCHWENK_KURZ, SCHWENK_ANY]) for (const m of [4, 1]) for (const quer of [NAH, WEIT]) s ??= schwenk(rev, order, quer, m);
    all[name] = s ?? heran();
  }
  if (need.has('brunnen')) heran();
  if (need.has('kreis')) {
    // im Bogen vor dem Brunnen entlang, auf Augenhöhe (der Wagen bleibt hinter der Kamera)
    const [a0, a1] = oneSided ? [0.95, 0.5] : [1.2, 0.75];
    const { y, fov } = aim(D0);
    // (ist der ganze Bogen nicht frei, ein kürzerer)
    let wo = null;
    for (const kurz of [1, 0.7, 0.45]) {
      const ths = [-0.5, -0.25, 0, 0.25, 0.5].map((k) => (a0 + a1) / 2 + (a1 - a0) * k * kurz);
      wo ??= place(ths, ths.map(() => D0));
    }
    all.kreis = wo ? { orbit: { a0: wo[0][0], a1: wo[0][4], D: wo[1][0], y: EYE, c: [f.x, f.z], w: vorn }, look: [f.x, y, f.z], fov, dolly: 1, sees: 'nurBrunnen' } : heran();
  }
  if (need.has('nah')) {
    // näher heran, der Blick zur Figur hinauf
    const th = oneSided ? 0.6 : 0.95;
    const D = Math.max(fr + 0.8, 0.7 * D0);
    const { y } = aim(D, 0.62);
    const wo = place([th - 0.05, th + 0.05], [D + 0.25, D - 0.2]);
    all.nah = wo ? { a: eye(wo[0][0], wo[1][0]), b: eye(wo[0][1], wo[1][1]), look: [f.x, y, f.z], fov: 50, dolly: 1, sees: 'nurBrunnen' } : heran();
  }
  // --- weitere Fahrten nur auf den Brunnen (seit 17.12.2026: nach Mini Adams kurzer Eröffnung und in der Erzählung
  // des Staffelfinales): „Heran“ fährt von weit draußen langsam auf ihn zu, „Gegenkreis“ ist der Kreis andersherum,
  // „Aufblick“ steht nah am Becken und hebt den Blick vom Wasser zur Spitze. Wie beim Schwenk: an jeder Stelle der
  // Fahrt neben dem Wagen, vor dem Becken, kein Stück vom Wagen im Bild, Laternen und Pfosten möglichst neben dem Blick
  // (gesucht nahe der Mitte der freien Seite, erst im gewünschten Abstand, dann näher heran)
  const bahn = (L, d0, d1, y0, y1, fov) => {
    const mid = oneSided ? 0.75 : 1.0;
    for (const [st, quer, m] of [[2, NAH, 4], [0, NAH, 4], [2, WEIT, 4], [0, WEIT, 4], [2, NAH, 1], [2, WEIT, 1], [-1, NAH, 1], [-1, WEIT, 1]]) {
      strict = st;
      rand = m;
      for (const k of [1, 0.9, 0.8, 0.7, 0.6]) {
        const e0 = Math.max(fr + 0.7, d0 * k);
        const e1 = Math.max(fr + 0.8, Math.min(e0, d1 * Math.max(k, 0.85)));
        for (const dc of quer) {
          const [a0, a1] = [mid + dc - L / 2, mid + dc + L / 2];
          let ok = schau(a0) && schau(a1);
          for (let j = 0; j <= 8 && ok; j++) {
            const u = j / 8;
            const D = e0 + (e1 - e0) * u;
            const p = eye(a0 + (a1 - a0) * u, D);
            ok = D > fr + 0.6 && clear(p, D) && ohneWagen(p);
          }
          if (ok) return { orbit: { a0, a1, D: e0, D1: e1, y: EYE, c: [f.x, f.z], w: vorn }, look: [f.x, y0, f.z], look1: [f.x, y1, f.z], fov, dolly: 1, sees: 'nurBrunnen', frei: st };
        }
      }
    }
    return null;
  };
  if (need.has('heran')) {
    const Dw = Math.min(fr + 6, Math.max(D0 + 1.5, 2.4 * fr));
    const Dn = Math.max(fr + 1.0, 0.95 * D0);
    const w = aimS(Dw, true);
    const n = aimS(Dn);
    all.heran = bahn(0.12, Dw, Dn, w.y, n.y, Math.min(FOV_NUR, Math.max(w.fov, n.fov))) ?? heran();
  }
  if (need.has('gegenkreis')) {
    const k = all.kreis;
    all.gegenkreis = k.orbit ? { ...k, orbit: { ...k.orbit, a0: k.orbit.a1, a1: k.orbit.a0 } } : { ...k };
  }
  if (need.has('aufblick')) {
    // nah vor dem Becken: erst aufs Wasser knapp über dem Rand, dann langsam hinauf bis zur Spitze
    const D = Math.max(fr + 1.0, 0.8 * D0);
    const y0 = 0.9;
    // (am Ende steht die Spitze knapp unter dem oberen Bildrand: 52° hoch, die Spitze 22° über der Bildmitte)
    const y1 = Math.max(y0 + 0.4, EYE + D * Math.tan(Math.atan((topS + 0.2 - EYE) / D) - (22 * Math.PI) / 180));
    all.aufblick = bahn(0.22, D + 0.15, D, y0, y1, 52) ?? { ...all.nah };
  }
  // Die Fahrten, die den ganzen Brunnen zeigen, rechnen mit einer Spitze in seiner Mitte, fi.h hoch. Gebaut ist sie an 20
  // Orten bis 0,6 m höher, was neben der Mitte zur Kamera hin steht (die Wasserwand in Houston), reicht im Bild weiter
  // hinauf, und bahn rückt näher heran als gerechnet: An 46 Orten war sie abgeschnitten, am Anfang von Schwenk und Heran
  // oder am Ende des Aufblicks, bis zu einem Drittel der Bildhöhe (Code-Audit 11 R59-D4, 22.12.2026). Wo sie fehlt, hebt
  // sich der Blick, bis sie knapp unter dem oberen Bildrand steht (fi.spitzen aus brunnenSpitzen; über 16 m wie topS).
  // (Der Aufblick, der auf „Nah“ zurückfällt, hat nur einen Blickpunkt: Dann hebt sich der. In Halle an der Saale fehlte
  // sonst die halbe Turmspitze, wenn der Wagen ein paar Meter weiter hielt – Hinweis von Codex, 22.12.2026.)
  for (const [name, u] of [['schwenk', 0], ['gegenschwenk', 0], ['heran', 0], ['aufblick', 1]]) {
    const s = all[name];
    if (!s || !fi || !fi.spitzen) continue;
    const l = u === 1 && s.look1 ? 'look1' : 'look';
    const { pos } = shotPose({ ...s, t: [0, 1] }, u);
    const [vx, vz] = [f.x - pos[0], f.z - pos[2]];
    const D = Math.hypot(vx, vz);
    let hoch = -Math.PI / 2;
    for (const [x, y, z] of fi.spitzen) {
      const p = at(x, Math.min(16, y) + 0.2, z);
      const vor = ((p[0] - pos[0]) * vx + (p[2] - pos[2]) * vz) / D;
      if (vor > 0.3) hoch = Math.max(hoch, Math.atan((p[1] - pos[1]) / vor));
    }
    const y = pos[1] + D * Math.tan(hoch - Math.atan(0.96 * Math.tan((s.fov * Math.PI) / 360)));
    if (s[l][1] < y) s[l] = [f.x, y, f.z];
  }
  // Was beim Ruf ins Bild gehört (rufBlick), für die Einstellungen, die dann laufen („Brunnen“ in Waltes Folge);
  // becken: bis dorthin hinunter, auch wo das Wasser höher in einem Trog steht
  if (fi && fi.spitzen) {
    const ganz = { x: f.x, z: f.z, r: fr, turm: fi.spitzen.some((q) => q[1] > 6.5), becken: Math.min(0.4, fi.water || 0.4), spitzen: fi.spitzen.map(([x, y, z]) => at(x, Math.min(16, y) + 0.2, z)) };
    for (const name of ['schwenk', 'gegenschwenk', 'brunnen']) if (all[name]) all[name].ganz = { ...ganz };
  }
  if (need.has('profil')) {
    // quer vor dem offenen Fenster auf Augenhöhe: Mini Adam dreht sich mit dem Megafon zum Brunnen und damit fast zur
    // Kamera; sie gleitet langsam etwas nach vorn, der Blick bleibt auf seinem Mund. Sie steht etwas vor ihm:
    // Von hinten her schob sich die B-Säule vor den halben Kopf, in London vors ganze Gesicht (30.12.2026). Und näher am
    // Wagen als am Becken, das links neben ihr liegt.
    const a = [-1.95, 1.3, drueben ? -0.1 : -0.3];
    all.profil = { a, b: [a[0] + 0.22, a[1] + 0.02, a[2] - 0.26], look: [mund[0] - 0.12, mund[1] + 0.03, mund[2] - 0.02], fov: 40, dolly: 1, sees: 'fenster' };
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
  // (das Fenster behält seine Zeit der klassischen Folge, wenn es in dieser Folge nicht läuft)
  if (!seq.some((q) => q[2] === 'fenster')) out.fenster.t = [...SLOTS.a];
  if (out.brunnen && !seq.some((q) => q[2] === 'brunnen')) out.brunnen.t = [TV.cams.brunnen, TV.back[0]];
  return out;
}

/**
 * Frühester und spätester Schnitt von Mini Adam auf den Brunnen (Sekunden der Folge): frühestens, wenn das Megafon am
 * Mund ist, spätestens so, dass die erste Brunnen-Fahrt (b) noch gut eine Sekunde läuft.
 */
export const SCHNITT = [TV.lift.up[1] + 0.4, TV.cams.brunnen - 1.2];

/**
 * Die Kamera gehört nur auf den Brunnen (game/eroeffnung.js KAMERA): Die Einstellung am Fenster (Abschnitt a, Mini
 * Adam mit dem Megafon) endet zur Sekunde t – nach seiner Eröffnung –, und die erste Fahrt auf den Brunnen (b)
 * übernimmt schon dort, dieselbe Bahn, nur langsamer. Ohne Schnitt läuft die Folge wie geplant (a bis TV.cams.fenster).
 * t liegt in SCHNITT. Ändert S (seq und die Zeiten der beiden Einstellungen); Ergebnis: die Sekunde des Schnitts oder null.
 */
export function schneide(S, t) {
  if (!S || !S.seq || S.seq.length < 3 || !(t > 0)) return null;
  const [a, b] = [S.seq[0], S.seq[1]];
  if (a[2] !== S.plan.a || b[2] !== S.plan.b || a[1] !== b[0]) return null;
  const at = Math.min(Math.max(t, SCHNITT[0]), SCHNITT[1]);
  a[1] = at;
  b[0] = at;
  S[a[2]] = { ...S[a[2]], t: [a[0], at] };
  S[b[2]] = { ...S[b[2]], t: [at, b[1]] };
  S.weg = at;
  return at;
}

/**
 * Den Schnitt der Folge übernehmen (game.tv.schnitt, game/parts/ziel.js; scenes/tv.js in jedem Bild), sobald er neu ist
 * – in jeder Folge, auch im Staffelfinale (PR 241, der Besitzer am 17.12.2026: „Mini Adam nur kurz, danach nur der
 * Brunnen – auch im Staffelfinale“). Hier statt in scenes/tv.js, damit tools/kamera-test.mjs dasselbe Bild nachrechnet.
 */
export function schnittFolgen(S, gtv) {
  if (!gtv || !gtv.schnitt || S.von === gtv.schnitt) return;
  S.von = gtv.schnitt;
  schneide(S, gtv.schnitt);
}

/**
 * Staffelfinale (game/finale.js, scenes/tv.js): die Abschnitte der Folge – kurz Mini Adam am Fenster (a), danach nur
 * der Brunnen (b bis d aus NUR_BRUNNEN; bis PR 241 Kran, Fenster, Brunnen, Frosch mit Wagen und Mini Adam im Bild).
 */
export const FINALE_PLAN = { a: 'fenster', b: 'aufblick', c: 'gegenschwenk', d: 'gegenschwenk' };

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
 * Was den gebauten Brunnen (group aus fountains.js forPlace) oben begrenzt, für tvShots: der höchste Punkt je Feld von
 * 0,2 m über seinem Grundriss, [x, y, z] in seinem Rahmen. Nur bis zu seinem Radius r: Laternen, Schilder und Bauzaun
 * stehen daneben.
 */
export function brunnenSpitzen(group, r) {
  const felder = new Map();
  for (const m of group.children) {
    const P = m.visible && m.geometry ? m.geometry.attributes.position : null;
    const e = m.matrix.elements;
    for (let i = 0; P && i < P.count; i++) {
      const [px, py, pz] = [P.getX(i), P.getY(i), P.getZ(i)];
      const [x, y, z] = [0, 1, 2].map((k) => e[k] * px + e[k + 4] * py + e[k + 8] * pz + e[k + 12]);
      if (Math.hypot(x, z) > r) continue;
      const feld = Math.round(x * 5) * 1000 + Math.round(z * 5);
      const q = felder.get(feld);
      if (!q || q[1] < y) felder.set(feld, [x, y, z]);
    }
  }
  return [...felder.values()];
}

/** Alle Dreiecke des gebauten Brunnens (group wie bei brunnenSpitzen) ohne sein Wasser: x, y, z je Ecke, in seinem Rahmen. */
export function brunnenSteine(group) {
  const out = [];
  for (const m of group.children) {
    if (!m.visible || !m.geometry || (m.material && m.material.transparent)) continue;
    const P = m.geometry.attributes.position;
    const I = m.geometry.index;
    const e = m.matrix.elements;
    for (let i = 0, n = I ? I.count : P.count; i < n; i++) {
      const k = I ? I.getX(i) : i;
      const [x, y, z] = [P.getX(k), P.getY(k), P.getZ(k)];
      for (let j = 0; j < 3; j++) out.push(e[j] * x + e[j + 4] * y + e[j + 8] * z + e[j + 12]);
    }
  }
  return new Float32Array(out);
}

/** Trifft die Strecke von o um d eines der Dreiecke (steine, 9 Zahlen je Dreieck; welche: ihre Anfänge)? */
function verdeckt(o, d, steine, welche) {
  for (const i of welche) {
    const ax = steine[i];
    const ay = steine[i + 1];
    const az = steine[i + 2];
    const ux = steine[i + 3] - ax;
    const uy = steine[i + 4] - ay;
    const uz = steine[i + 5] - az;
    const vx = steine[i + 6] - ax;
    const vy = steine[i + 7] - ay;
    const vz = steine[i + 8] - az;
    const px = d[1] * vz - d[2] * vy;
    const py = d[2] * vx - d[0] * vz;
    const pz = d[0] * vy - d[1] * vx;
    const det = ux * px + uy * py + uz * pz;
    if (Math.abs(det) < 1e-10) continue;
    const sx = o[0] - ax;
    const sy = o[1] - ay;
    const sz = o[2] - az;
    const u = (sx * px + sy * py + sz * pz) / det;
    if (u < 0 || u > 1) continue;
    const qx = sy * uz - sz * uy;
    const qy = sz * ux - sx * uz;
    const qz = sx * uy - sy * ux;
    const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v < 0 || u + v > 1) continue;
    const t = (vx * qx + vy * qy + vz * qz) / det;
    if (t > 0 && t < 1) return true;
  }
  return false;
}

// Walte von vorn: Punkte quer und hoch (m) auf Mütze, Schultern, Hüfte und Beinen
const WALTE = [[0, 1.72], [0, 1.58], [-0.17, 1.35], [0.17, 1.35], [0, 1.2], [-0.2, 1.05], [0.2, 1.05], [-0.1, 0.75], [0.1, 0.75], [-0.1, 0.4], [0.1, 0.4]];
/**
 * „Wo ist Walte?“: An welchem seiner Plätze zeigt ihn die Einstellung s (in seiner Folge „Brunnen“)? Der erste, an dem
 * sie im Mittel ihrer Fahrt mindestens die Hälfte von ihm sieht, sonst der mit dem meisten: Säule, Schalen und Mauern
 * verdeckten ihn an 57 von 427 Orten ganz, und der Chat rief trotzdem „Ich hab Walte gesehen!“ (Audit 11, 22.12.2026).
 * f, dreh: Mitte und Drehung des Brunnens im Rahmen des Wagens; plaetze: [x, z] in seinem Rahmen; steine: brunnenSteine;
 * aspect: Breite durch Höhe des Bilds. Ergebnis: { i: Platz, sicht: 0 … 1 }.
 */
export function walteWo(s, f, dreh, plaetze, steine, aspect = 16 / 9) {
  const [sn, cs] = [Math.sin(dreh), Math.cos(dreh)];
  const zu = ([x, y, z]) => [(x - f.x) * cs - (z - f.z) * sn, y, (x - f.x) * sn + (z - f.z) * cs];
  const halb = Math.atan(Math.tan((senkrecht(s.fov, aspect) * Math.PI) / 360) * aspect) - 0.03;
  const best = { i: 0, sicht: -1 };
  for (let i = 0; i < plaetze.length && best.sicht < 0.5; i++) {
    let sicht = 0;
    for (const u of [0, 0.5, 1]) {
      const { pos, look } = shotPose({ ...s, t: [0, 1] }, u);
      const [o, l] = [zu(pos), zu(look)];
      const [vx, vz] = [plaetze[i][0] - o[0], plaetze[i][1] - o[2]];
      const weit = Math.hypot(vx, vz);
      const [bx, bz] = [l[0] - o[0], l[2] - o[2]];
      if (Math.abs(Math.atan2(vx * bz - vz * bx, vx * bx + vz * bz)) > halb) continue;
      // (nur die Dreiecke, die in den Streifen vor ihm ragen: Der Brunnen hat bis zu 36 000, und die Folge beginnt gerade)
      const quer = (k) => ((steine[k] - o[0]) * vz - (steine[k + 2] - o[2]) * vx) / weit;
      const davor = [];
      for (let k = 0; k < steine.length; k += 9) {
        const [a, b, c] = [quer(k), quer(k + 3), quer(k + 6)];
        if (Math.min(a, b, c) < 0.25 && Math.max(a, b, c) > -0.25) davor.push(k);
      }
      const frei = WALTE.filter(([q, y]) => !verdeckt(o, [vx - (vz / weit) * q, y - o[1], vz + (vx / weit) * q], steine, davor));
      sicht += frei.length / WALTE.length / 3;
    }
    if (sicht > best.sicht) Object.assign(best, { i, sicht });
  }
  return best;
}

/**
 * Lage der Kamera einer Einstellung s zur Zeit t: pos und look (Arrays im Rahmen des Wagens, out wird gefüllt);
 * dolly (dollyFor): so viel weiter steht sie von ihrem Blickpunkt weg.
 */
export function shotPose(s, t, out = { pos: [0, 0, 0], look: [0, 0, 0] }, dolly = 1) {
  const k = smooth(s.t[0], s.t[1], t);
  if (s.orbit) {
    // Bogen um den Brunnen: Winkel von a0 nach a1 um look (im Rahmen des Brunnens wie tvShots at: 0 = vor seiner
    // Vorderseite, o.w ihre Drehung; ohne sie zum Wagen)
    // (der Schwenk fährt dabei näher heran, D bis D1, und hebt den Blick, look bis look1)
    const o = s.orbit;
    const a = o.a0 + (o.a1 - o.a0) * k;
    const D = o.D1 === undefined ? o.D : o.D + (o.D1 - o.D) * k;
    const l1 = s.look1 || s.look;
    const c = [0, 1, 2].map((i) => s.look[i] + (l1[i] - s.look[i]) * k);
    // (um die Mitte des Brunnens o.c; die Kamera schaut auf look)
    const fx = o.c ? o.c[0] : c[0];
    const fz = o.c ? o.c[1] : c[2];
    const w = a + (o.w ?? Math.atan2(-fx, -fz));
    const p = [fx + Math.sin(w) * D, o.y, fz + Math.cos(w) * D];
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
 * „Schöner Brunnen!“ – dazu gehört der Brunnen ins Bild. Die Fahrt auf ihn beginnt an der Spitze und senkte sich bis zum
 * Ruf nur halb: In Hamburg, Hannover, Halle an der Saale und Genf füllte dann ein Stück Wassersäule das Bild, Becken und
 * Spitze lagen beide außerhalb, in gut dreißig weiteren das Becken (30.12.2026). Zurück kann die Kamera nicht: Hinter ihr
 * käme der Wagen ins Bild. Wo etwas fehlt, senkt sich der Blick deshalb schon bis RUF_BIS der Fahrt und öffnet sich
 * dabei langsam (höchstens FOV_RUF, und nie bis zum Wagen), bis Becken und Spitze hineinpassen; danach steht er. Reicht
 * auch das nicht, gehört das Bild dem Becken und der Säule darüber, oder der Spitze, wenn sie ohnehin zu sehen ist.
 * pose: von shotPose zur Zeit t (Einstellung s), ihr Blickpunkt look wird gehoben oder gesenkt; aspect: Breite durch Höhe
 * des Bilds. Ergebnis: der senkrechte Blickwinkel (Grad) für setFov.
 */
export function rufBlick(s, t, { pos, look }, aspect) {
  const b = s.ganz;
  if (b && b.aspect !== aspect) Object.assign(b, { aspect, ziel: rufZiel(s, aspect) });
  if (!b || !b.ziel) return s.fov;
  const D = Math.hypot(b.x - pos[0], b.z - pos[2]);
  const k = smooth(s.t[0], s.t[0] + (s.t[1] - s.t[0]) * RUF_BIS, t);
  const jetzt = Math.atan((look[1] - pos[1]) / D);
  look[1] = pos[1] + D * Math.tan(jetzt + (b.ziel.hoch - jetzt) * k);
  return b.ziel.fov0 + (b.ziel.fov - b.ziel.fov0) * k;
}

/**
 * Wohin der Blick der Einstellung s beim Ruf geht (rufBlick): hoch (rad über der Waagrechten), Bildwinkel von fov0 nach
 * fov (Grad). null: Das Becken ist von da an bis zum Ende der Fahrt ohnehin im Bild, über 6,5 m hoch (turm: höher zielt
 * tvShots am Ende nicht) auch die Spitze. Gerechnet für das Ende, wo die Kamera am nächsten steht: Was dort hineinpasst,
 * passt auch vorher.
 */
function rufZiel(s, aspect) {
  const b = s.ganz;
  const GRAD = 180 / Math.PI;
  const fov0 = senkrecht(s.fov, aspect);
  let halb = 80;
  let fehlt = false;
  let ende;
  for (const u of [RUF_BIS, 0.7, 0.85, 1]) {
    const { pos, look } = shotPose({ ...s, t: [0, 1] }, u);
    const [vx, vz] = [b.x - pos[0], b.z - pos[2]];
    const D = Math.hypot(vx, vz);
    halb = Math.min(halb, carOff(pos, look) - 1.5);
    // (alle Winkel in Grad über der Waagrechten durch die Kamera, mit etwas Luft zum Bildrand)
    let steil = -1;
    for (const [x, y, z] of b.spitzen) {
      const vor = ((x - pos[0]) * vx + (z - pos[2]) * vz) / D;
      if (vor > 0.3) steil = Math.max(steil, (y - pos[1]) / vor);
    }
    const zu = (y, d) => Math.atan((y - pos[1]) / d) * GRAD;
    ende = { spitze: Math.atan(steil) * GRAD + 0.3, becken: zu(b.becken, D) - 2.5, vorn: zu(b.becken, D - 0.5 * b.r), jetzt: zu(look[1], D) };
    fehlt ||= ende.becken < ende.jetzt - fov0 / 2 || (b.turm && ende.spitze > ende.jetzt + fov0 / 2);
  }
  if (!fehlt) return null;
  const { spitze, becken, vorn, jetzt } = ende;
  const weit = Math.max(fov0, Math.min(FOV_RUF, 2 * GRAD * Math.atan(Math.tan(halb / GRAD) / aspect)));
  // Passt nicht beides hinein, reicht das Bild unten bis ans Becken, damit oben wenig fehlt. Ist die Spitze ohnehin weit
  // weg (Genf), zeigt es mehr vom Becken: bis zur Mitte zwischen Fontäne und vorderem Rand.
  // Wo die Spitze aber ohnehin zu sehen ist, bleibt sie es: Sonst verlöre in 21:9 die Figur in Worms ihren Kopf.
  // (wird es knapp wie in Potsdam, darf der untere Bildrand dicht ans Becken heran)
  const passt = spitze - weit <= becken + 2.2 || spitze <= jetzt + fov0 / 2 + 2.5;
  const unten = passt ? Math.max(becken, spitze - weit) : b.turm && spitze - weit > becken + 10 ? vorn : becken;
  const fov = passt ? Math.max(fov0, spitze - unten) : weit;
  return { fov0, fov, hoch: Math.min(unten + fov / 2, Math.max(jetzt, spitze - fov / 2)) / GRAD };
}

/**
 * Standbild einer Folge fürs Album und den Abspann (main.js takeAlbumShot, zur Sekunde t der Folge): reihum nach der
 * Nummer der Folge einer von vier Blickwinkeln, damit die Bilder nicht alle gleich aussehen – vorn (auf Augenhöhe
 * gerade vor dem Brunnen), dreiviertel (schräg von der Seite), tief
 * (neben dem Becken zur Figur hinauf) und oben (über den Beckenrand ins Wasser).
 */
export const STILL = { t: TV.cams.brunnen + 1, kinds: ['vorn', 'dreiviertel', 'tief', 'oben'] };

/** Blickwinkel des Standbilds der Folge n (1, 2, …): 'vorn', 'dreiviertel', 'tief' oder 'oben'. */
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
  const h = Math.min(4.6, bildHoehe(fi));
  // Koordinaten des Brunnens (+z: seine Vorderseite) → Rahmen des Wagens. Hält der Wagen ein paar Meter weiter, steht er
  // womöglich dort, wo die Kamera hin will, oder mit einer Ecke im Bild: erste geht der Reihe nach durch, was bild(a)
  // liefert ({ pos, look, fov }), und nimmt das erste ohne den Wagen, sonst das erste mit der Kamera neben ihm
  const at = rahmen(f, vorderseite(f, fi));
  const neben = (p) => Math.abs(p[0]) > CAR_BOX.half + 0.05 || Math.abs(p[2]) > CAR_BOX.front + 0.05;
  const ohneWagen = ({ pos, look, fov }) => {
    const tan = Math.tan((fov * Math.PI) / 360);
    const quer = tan * (16 / 9);
    if (carOff(pos, look) <= (Math.atan(quer) * 180) / Math.PI + 1) return false;
    // Bei geneigter Kamera kann die untere Bildecke trotzdem den Wagen zeigen.
    // Mindestens eine Bildebene muss ihn einschließlich Außenspiegel ganz ausschließen.
    const d = Math.hypot(look[0] - pos[0], look[2] - pos[2]);
    const x = (look[0] - pos[0]) / d;
    const z = (look[2] - pos[2]) / d;
    const neigung = Math.atan2(look[1] - pos[1], d);
    const c = Math.cos(neigung);
    const s = Math.sin(neigung);
    // Größter Abstand der Karosserie entlang der Normalen jeder Seite des Sichtkegels.
    const frei = (nx, ny, nz) => nx * pos[0] + ny * pos[1] + nz * pos[2] > Math.abs(nx) * 1.15 + Math.max(0, ny) * 1.55 + Math.abs(nz) * 2.5;
    for (const seite of [-1, 1]) {
      if (frei(x * c * quer + seite * z, s * quer, z * c * quer - seite * x)) return true;
      const vor = c * tan - seite * s;
      if (frei(x * vor, s * tan + seite * c, z * vor)) return true;
    }
    return false;
  };
  // Hohe Figuren brauchen etwas Luft über dem Kopf. Ist die Spitze am oberen Rand, den Blick nur so
  // weit anheben wie nötig. Die Mitte des Motivs bleibt sichtbar, der tiefe Blick wie in Darmstadt unverändert.
  const bisZurSpitze = (b) => {
    if (kind === 'tief' || !fi?.spitzen?.length) return b;
    const dx = b.pos[0] - f.x;
    const dz = b.pos[2] - f.z;
    const d = Math.hypot(dx, dz);
    const y = b.pos[1];
    const halb = b.fov * Math.PI / 360;
    const blick = Math.atan2(b.look[1] - y, d);
    let oben = blick + halb;
    for (const q of fi.spitzen) {
      const [x, hoehe, z] = at(...q);
      const tief = d - ((x - f.x) * dx + (z - f.z) * dz) / d;
      oben = Math.max(oben, Math.atan2(Math.min(16, hoehe) + 0.18 - y, tief));
    }
    if (oben <= blick + halb) return b;
    // Mindestens vier Grad unter der Bildmitte des Motivs. Keine Weitwinkelverzerrung bei hohen Fontänen.
    const unten = Math.atan2(Math.min(0.5 * h, 1.6) - y, d) - Math.PI / 45;
    const neu = Math.max(halb, (oben - unten) / 2);
    if (neu > 32.5 * Math.PI / 180) return b;
    return { ...b, look: at(0, y + d * Math.tan(oben - neu), 0), fov: neu * 360 / Math.PI };
  };
  const erste = (winkel, bild) => {
    let ersatz;
    for (const nah of kind === 'vorn' ? [false, true] : [false]) {
      for (const a of winkel) {
        const b = bild(a, nah);
        if (!neben(b.pos)) continue;
        const ganz = bisZurSpitze(b);
        if (ohneWagen(ganz)) return ganz;
        if (ganz !== b && ohneWagen(b)) return b;
        ersatz ??= b;
      }
    }
    return ersatz ?? bild(winkel[0], false);
  };
  if (kind === 'vorn') {
    // Wenn der Wagen sehr nah an der Insel steht, rückt die Kamera bei Bedarf näher ans Becken.
    const bild = (a, nah) => {
      const stelle = (q) => at(0.35 * Math.cos(a) + q * Math.sin(a), 1.45, q * Math.cos(a) - 0.35 * Math.sin(a));
      let D = fr + (nah ? 0.7 : 2.6);
      while (D > fr + 0.7 && Math.hypot(stelle(D)[0], stelle(D)[2]) < 2.4) D -= 0.1;
      D = Math.max(fr + 0.7, D);
      const wide = Math.atan((fr * 1.2) / D / (16 / 9));
      const tall = Math.atan((0.6 * h) / D);
      const fov = Math.min(62, Math.max(34, (2 * Math.max(wide, tall) * 180) / Math.PI));
      return { kind, pos: stelle(D), look: at(0, 0.42 * h, 0), fov };
    };
    return erste([0, -0.12, 0.12, -0.25, 0.25, -0.4, 0.4, -0.6, 0.6, -0.8, 0.8], bild);
  }
  if (kind === 'tief') {
    const D = fr + STILL_LOW.d;
    const bild = (a) => ({ kind, pos: at(Math.sin(a) * D, STILL_LOW.y, Math.cos(a) * D), look: at(0, 0.7 * h, 0), fov: 62 });
    return erste([0, 0.1, 0.2, 0.3, -0.3, -0.5, -0.7, -0.9].map((x) => STILL_LOW.a + x), bild);
  }
  // Auch in den beiden anderen Ansichten gehört das Bild dem Brunnen. Schräg von links
  // zeigt sich die Figur im Profil, von rechts oben sieht man Becken und Wasserspiele.
  const oben = kind === 'oben';
  const d = fr + (oben ? 0.8 : 1.45);
  const y = oben ? Math.max(h + 0.4, d * 0.62 + 1.35) : 1.9;
  const blick = 0.42 * h;
  const abstand = Math.hypot(d, y - blick);
  const bild = (a) => ({
    kind, pos: at(Math.sin(a) * d, y, Math.cos(a) * d), look: at(0, blick, 0),
    fov: clamp((360 / Math.PI) * Math.atan(Math.max(fr * (oben ? 0.9 : 0.8), h * 0.65) / abstand), 36, 62),
  });
  return erste([0.72, 0.54, 0.88, 0.38, 0.2, 0, -0.2, -0.38, -0.54, -0.72, -0.88].map((a) => oben ? a : -a), bild);
}
