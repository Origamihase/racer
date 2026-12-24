// Die Aufwertung der SkylineTV-LIVE-Stadt aus dem Wissensarchiv (Michael am 22.12.2026: „Verwende das Wissensarchiv für
// eine Aufwertung der SkylineTV Live Stadt“): was außer Brunnen, Papphaufen und Zuschauerstraßen (modellstadt.js) wo
// steht. Rein rechnerisch (ohne three.js), für den Ortsplaner (layout.js planTown); gebaut in modellstadt-bauten.js,
// bewegt in modellstadt-leben.js, beschriftet in modellstadt-schrift.js.
//
// Der Gedanke: Die Stadt ist die Modellbahn, die Adam sich im Miniatur Wunderland ausmalt, und der Wagen fährt
// verkleinert hindurch – „Ihr seid jetzt 1 zu 87“ (Hamburg-Stream vom 29.03.2018, https://youtu.be/s-PawEX72hw, alle
// Zeiten ohne eigenen Link von dort). Jedes Stück hat seine Stelle im Archiv (INSIDER.md, „SkylineTV-LIVE-Stadt“):
// - die Hochbahn auf Stelzen, die sich um die Stadt legt (3:39:11: „fuhr ursprünglich nur auf Stelzen“; 3:40:00: „Das ist
//   aber deine Frage, die dich immer wieder beschäftigt“ – „Warum diese Hochbahn?“), mit einem Bahnhof;
// - an beiden Enden ein Schattenbahnhof im Berg (2:54:19: „ein großer Freund von Schattenbahnhöfen, wo Züge sich ein
//   bisschen ausruhen können“), der Berg aufgeschnitten: „Fliegengitter“ und Gips (3:13:28);
// - Mini Adam im echten Maßstab 1:87 als Modellbauer hinter der Bahn, daneben das Sammelheft mit Bauplan und Einzelteilen
//   (4:51:32 bis 4:52:18: „Folge zu Folge bauen wir ein Haus“, nicht 8,90 €, sondern 7,90 €);
// - Szenen am Straßenrand wie im Miniatur Wunderland, jede ein Insider (SZENEN).
import { istZeit } from '../../game/festzeit.js';
import { FANS } from './modellstadt.js';
import { STAMM } from '../../data.js';

/**
 * Die Hochbahn: y Schienenoberkante, halb halbe Breite des Viadukts, x die lange Gerade hinter der linken Zeile, r
 * Halbmesser der beiden Bögen, u so weit hinter dem Ortsanfang (und vor dem Ortsende) quert sie die Straße, tunnel: x der
 * beiden Tunnelmünder rechts, feld Länge eines Felds, frei: so hoch ist die Durchfahrt unter Träger und Tafeln.
 */
export const BAHN = { y: 6.7, halb: 2.3, x: -27.6, r: 22, u: 14, tunnel: 24, feld: 12, frei: 5.2 };

/**
 * Der Weg der Hochbahn durch einen Ort der Länge len: aus dem Schattenbahnhof rechts über die Straße, im Bogen hinter
 * die linke Zeile, dort geradeaus und am Ortsende im Bogen zurück über die Straße in den zweiten. at(s) = { x, u, ry }:
 * Ort nach s Metern (0 am ersten, len am zweiten Tunnelmund; davor und dahinter gerade weiter in den Berg), ry: Drehung
 * eines Stücks, dessen +x nach vorn zeigt.
 */
export function bahnWeg(len) {
  const { x, r, u, tunnel } = BAHN;
  const quer = tunnel - (x + r); // Gerade über die Straße
  const bogen = (Math.PI / 2) * r;
  const lang = len - 2 * (u + r);
  const L = 2 * quer + 2 * bogen + lang;
  const cx = x + r; // Mitte beider Bögen
  return {
    len: L,
    // wo die Teile beginnen (für Prüfstand und Bau)
    teile: { bogen1: quer, gerade: quer + bogen, bogen2: quer + bogen + lang, quer2: quer + 2 * bogen + lang },
    at(s) {
      if (s <= quer) return { x: tunnel - s, u, ry: Math.PI };
      s -= quer;
      if (s < bogen) {
        const a = s / r;
        return { x: cx - r * Math.sin(a), u: u + r - r * Math.cos(a), ry: Math.PI - a };
      }
      s -= bogen;
      if (s < lang) return { x, u: u + r + s, ry: Math.PI / 2 };
      s -= lang;
      if (s < bogen) {
        const a = s / r;
        return { x: cx - r * Math.cos(a), u: len - u - r + r * Math.sin(a), ry: Math.PI / 2 - a };
      }
      s -= bogen;
      return { x: cx + s, u: len - u, ry: 0 };
    },
  };
}

/**
 * Mini Adam als Modellbauer: s Maßstab (die Figur misst gut 80 cm und ist hier 87-mal so groß wie die Welt der Stadt:
 * genau „1 zu 87“), x, u, ry sein Platz hinter der Bahn, sitz: so hoch liegt sein Sitz in der Figur (sie sinkt darum in
 * den Boden, bis er auf der Wiese sitzt), beine: so weit spreizt er sie (rad). Dazwischen steht die Grundplatte; hand:
 * wo seine Hand das nächste Haus darüber hält (in den Maßen der Figur), haus der Baustein, hausRy: seine Front
 * zeigt zur Straße.
 */
export const RIESE = { s: 87, x: -64, u: 281, ry: 0.46, sitz: 0.155, beine: 0.66, hand: [0.055, 0.44, 0.226], haus: 'townHouse2', hausRy: Math.PI / 2 };

/** Freie Flächen hinter der linken Zeile für den Modellbauer und seine Sachen: [x0, x1, u0, u1]. */
export const WERKSTATT = [-104, -31, 192, 330];

/**
 * Szenen und Läden am Straßenrand, jede an der Häuserflucht wie ein Haus (die Front zur Straße): name der Baustein
 * (modellstadt-bauten.js), side 1 rechts, −1 links, u Mitte längs der Straße, w so viel Straße gehört ihr. frei: davor
 * stehen auf Streifen und Gehweg weder Laternen noch Bäume und Autos (man soll die Szene aus dem Wagen sehen). teile:
 * Eine lange Szene hat im Chat mehrere Stellen, jede mit eigenen Zeilen (data-modellstadt.js), so weit (m) ab ihrer Mitte.
 * zeit: steht nur in dieser Zeit da (game/festzeit.js), ohne: nur außerhalb. Zwei, die sich so einen Platz teilen, sind
 * gleich breit und tief und haben gleich viele Leute: Dann bleibt der Rest der Stadt das ganze Jahr derselbe.
 */
export const SZENEN = [
  { name: 'msStudio', side: 1, u: 97, w: 16, frei: true },
  { name: 'msAngler', side: -1, u: 127, w: 14, frei: true },
  { name: 'msBahnhof', side: -1, u: 190, w: 34, frei: true },
  { name: 'msBuden', side: 1, u: 203, w: 18, frei: true },
  { name: 'msBauplatz', side: -1, u: 232, w: 46, frei: true },
  { name: 'msOma', side: 1, u: 300, w: 13, frei: true },
  { name: 'msBaeckerei', side: -1, u: 322, w: 9, frei: true },
  { name: 'msBuersten', side: -1, u: 331, w: 9, frei: true },
  { name: 'msBuch', side: -1, u: 340, w: 9, frei: true },
  { name: 'msPixel', side: 1, u: 392, w: 9, frei: true },
  { name: 'msAlien', side: -1, u: 530, w: 30, frei: true },
  { name: 'msPoller', side: 1, u: 548, w: 13, frei: true },
  { name: 'msServerfarm', side: -1, u: 630, w: 58, frei: true, teile: { msServerfarm: -14, farmHof: 11 } },
  { name: 'msTannen', side: 1, u: 812, w: 13, frei: true, zeit: 'advent' },
  { name: 'msPlatzhalter', side: 1, u: 812, w: 13, frei: true, ohne: 'advent' },
  { name: 'msToiletten', side: -1, u: 846, w: 11, frei: true },
  { name: 'msAnbau', side: -1, u: 1136, w: 40, frei: true },
];

/** Die Szenen, die am gestellten Tag (game/festzeit.js stelleTag) da sind. */
export const szenenJetzt = () => SZENEN.filter((s) => istZeit(s.zeit) && !(s.ohne && istZeit(s.ohne)));

/** Links hinter der Straße schaut der Modellbauer über die Dächer: bis hierhin stehen dort nur niedrige Häuser. */
export const NIEDRIG_BIS = 250;

/**
 * „Zahlreiche Wegweiser weisen den Weg zum nächsten Wegweiser“ (https://youtu.be/igKN8Pbw2cg?t=138): [side, u] ungefähr;
 * wegweiserPlatz sucht in der Nähe die nächste freie Stelle. d: so weit hinter der Bordsteinkante, suche: höchstens so weit
 */
export const WEGWEISER = { plaetze: [[1, 862], [-1, 893], [1, 924], [-1, 955], [1, 986], [-1, 1017], [1, 1048]], d: 2.6, suche: 15 };
/** Erste freie Stelle um u: 0, 1 davor, 1 dahinter, 2 davor … (geht(u) prüft sie); undefined, wenn keine frei ist. */
export function wegweiserPlatz(u, geht) {
  for (let k = 0; k <= WEGWEISER.suche; k++) for (const v of k ? [u - k, u + k] : [u]) if (geht(v)) return v;
  return undefined;
}

const deckt = (a0, a1, b0, b1) => a1 > b0 && a0 < b1;
// So viel weiter rückt ein Brunnenplatz hinter einer Szene ab: Vom Fahrersitz aus sieht man den Brunnen 45 m vorher
// (layout.js sightBlockers), rechts liegt er flacher zur Sichtlinie als links
const SICHT = { 1: 13, [-1]: 10 };

/**
 * Was in der Zeile an der Straße nicht bebaut wird: { side, u0, u1, nach? } für busy (layout.js). Die Enden gehören der
 * Hochbahn und den Schattenbahnhöfen, dazu jede Szene; eine Szene, die auf etwas Belegtes fiele (Hauptplatz,
 * Ladepark, Insel, je nach Lage der Ladesäule), entfällt.
 */
export function modellBelegt(len, busy) {
  const out = [
    { side: 1, u0: 0, u1: 40 },
    { side: -1, u0: 0, u1: BAHN.u + 8 },
    { side: 1, u0: len - 38, u1: len },
    { side: -1, u0: len - BAHN.u - 8, u1: len },
  ];
  const szenen = [];
  for (const s of szenenJetzt()) {
    const q = { side: s.side, u0: s.u - s.w / 2, u1: s.u + s.w / 2, nach: SICHT[s.side], frei: !!s.frei, szene: s };
    if (q.u1 > len || [...busy, ...out].some((b) => b.side === q.side && deckt(q.u0, q.u1, b.u0, b.u1))) continue;
    szenen.push(q);
    out.push(q);
  }
  return { belegt: out, szenen };
}

/** Kästen [x0, x1, z0, z1], in die keine hintere Häuserreihe ragt: Hochbahn, Berge und die Werkstatt des Modellbauers. */
export function modellSperren(len) {
  const { x, r, u, halb } = BAHN;
  const b = halb + 1.1;
  const innen = x + r;
  const box = (x0, x1, u0, u1) => [x0, x1, -u1, -u0];
  return [
    box(x - b, x + b, u + r - 1, len - u - r + 1),
    box(x - b, innen, u - b, u + r),
    box(x - b, innen, len - u - r, len - u + b),
    box(BAHN.tunnel - 1, 70, -2, 40),
    box(BAHN.tunnel - 1, 70, len - 40, len + 2),
    box(...WERKSTATT),
  ];
}

/**
 * Die Stücke der Hochbahn und alles, was sonst keinen Platz in der Zeile hat: { name, x, y, z, ry } wie plan.items, aber
 * außerhalb der Regeln, die um Brunnen und Schilder freiräumen (sie stehen über oder weit hinter der Straße).
 */
export function modellBauten(len) {
  const { x, r, u, feld } = BAHN;
  const out = [];
  const add = (name, px, pu, ry = 0, py = 0) => out.push({ name, x: px, y: py, z: -pu || 0, ry });
  const cx = x + r;
  add('msBruecke', 0, u);
  add('msBogen', cx, u + r);
  const n = Math.round((len - 2 * (u + r)) / feld);
  for (let i = 0; i < n; i++) add('msFeld', x, u + r + (i + 0.5) * feld, Math.PI / 2);
  add('msJoch', x, len - u - r, Math.PI / 2);
  add('msBogen', cx, len - u - r, -Math.PI / 2);
  add('msBruecke', 0, len - u);
  add('msTafelAnfang', 0, u);
  add('msTafelEnde', 0, len - u);
  add('msBerg', BAHN.tunnel + 1, u);
  add('msBergEnde', BAHN.tunnel + 1, len - u);
  // in seinem Maßstab: die Grundplatte unter dem Haus in seiner Hand, daneben Heft 1
  const c = Math.cos(RIESE.ry);
  const s = Math.sin(RIESE.ry);
  const [hx, , hz] = RIESE.hand;
  add('msPlatte', RIESE.x + (hx * c + hz * s) * RIESE.s, RIESE.u - (-hx * s + hz * c) * RIESE.s, RIESE.hausRy);
  add('msHeft', -80, 214, 0.42);
  add('msFlasche', -59, 233, 0.75);
  return out;
}

// Straßenschilder: so weit auseinander stehen zwei auf einer Seite mindestens (m)
const SCHILD_ABSTAND = 14;
/** Straßenschild einer Seite: d Pfosten hinter der Bordsteinkante, w × h Tafel, y ihre Mitte, arm: so weit ragt sie. */
export const SCHILD = { d: 4.55, w: 3, h: 0.6, y: 3.3 };

/**
 * Wo Straßenschilder stehen: an jeder Querstraße (gaps { side, u }) und an der Ecke jedes Brunnenplatzes (squares), nach
 * u geordnet, auf einer Seite nie näher als SCHILD_ABSTAND.
 */
export function schilderPlaetze(gaps, squares, len) {
  const alle = [
    ...gaps.map((g) => ({ side: g.side, u: g.u + 0.5 })),
    ...squares.filter((q) => q.kind === 'extra').map((q) => ({ side: q.side, u: q.u0 - 0.35 })),
  ].sort((a, b) => a.u - b.u || b.side - a.side);
  const zuletzt = { 1: -Infinity, [-1]: -Infinity };
  const orte = alle.filter((s) => {
    if (s.u - zuletzt[s.side] < SCHILD_ABSTAND || s.u < BAHN.u + 8 || s.u > len - BAHN.u - 8) return false;
    zuletzt[s.side] = s.u;
    return true;
  });
  // Für die 12 Stammgäste und 35 Fans reichen in manchen Plänen die ersten Ecken nicht.
  // Nur dann auch die andere Ecke eines langen Platzes nutzen. Der Abstand bleibt derselbe.
  for (const q of squares) {
    if (orte.length >= STAMM.length + FANS.length) break;
    const u = q.u1 + 0.35;
    if (q.kind !== 'extra' || u < BAHN.u + 8 || u > len - BAHN.u - 8) continue;
    if (!orte.some((s) => s.side === q.side && Math.abs(s.u - u) < SCHILD_ABSTAND)) orte.push({ side: q.side, u });
  }
  return orte.sort((a, b) => a.u - b.u || b.side - a.side);
}
