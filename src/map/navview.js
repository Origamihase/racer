// Das Navi im Mittelbildschirm (nur „Navi ferngesteuert XXL“), in Fahrtrichtung und schräg von oben wie das Navi im
// Lkw-Spiel: nah dran die Nahansicht – die Straße so, wie die Welt sie baut (roadahead.js, COMMON.md §9), mit ihren
// echten Querschnitten (Fahrbahnen, Mittelstreifen, Leitlinien) und der Route genau darauf. Die echte Karte (Straßen,
// Orte, Landschaft, Route) nur kurz als Überblick nach einem neuen Navi-Ziel und auf Überfahrten (Besitzer, 13.12.2026:
// „Wenn sich das Navi-Ziel ändert, ist ein kurzer Zoom out in Ordnung. Bleib bitte sonst recht nah dran“). Beide liegen
// auf demselben Boden, blenden mit gleichem Kurs und Maßstab über und gehen zum Horizont hin in Dunst über. Das Navi
// bekommt fast die ganze Fläche (Besitzer, 26.11.2026: „eine große (korrekte) Karte und eine Zeile darüber“): oben eine einzige Zeile mit der Ansage als Satz
// („In 800 m bei Ausfahrt 7 Hanau rechts abfahren“, naviLine), unten eine schmale Zeile mit dem Ziel, Kartenkilometern
// und Ankunft in der Uhr des Spiels, darunter dünn der Fortschritt. Kein Bieterbalken (das Gebot steht im Chat), kein
// zweites Schild für die nächste Ausfahrt (sie steht als Knopf auf der Karte). Überfahrten hüpfen, ein neues Ziel
// zeichnet seine Route ein.
//
// Zeichnet in einen Ausschnitt der Leinwand von CenterScreen (src/cockpit/screen.js), etwa 15-mal je Sekunde. Die
// statischen Ebenen der Karte kommen aus dem Zwischenspeicher des Zeichners (MapPainter.drawTilted: WebGL legt ihn
// schräg; ohne WebGL flach mit drawRotated); je Bild entstehen nur Route, gefahrener Weg, Namen, Schilder, Auto, die
// Nahansicht und die Karten darüber. Boden: Persp/TiltView/ribbon aus persp.js.
import {
  MapPainter, View, THEMES, PLACE_BY_INDEX, visiblePlaces, bucketOf, bucketScale, dotRadius, isCity, placeLabels,
  netData, kmPerUnit, countryColor,
} from './mapview.js';
import { roadAhead, closeScene, curvePoint, riverOutline, LineBlend } from './roadahead.js';
import { Persp, TiltView, ribbon } from './persp.js';
import { places } from './graph.js';
import { SPIEGEL, seiten } from './linksverkehr.js';
import { goalName } from '../world/kit/layout.js';
import { fmtOdo } from './navroute.js';
import { drawWaterLabel } from './waterlabel.js';
import { FONT, TRANSIT_COLOR, POI_COLOR, BAU_ROT, rrect, fit, drawTurnIcon, drawTransitShape, drawShield, drawFlag, drawHeart, drawRiverName, drawKaugummi, drawPoi, drawBaustelle } from './symbols.js';
import { BAU } from '../world/baustelle-plan.js';
import { STATIONS, stationOf } from '../world/xxl/bridgeplan.js';
import { hatAutomat } from '../world/xxl/kaugummi.js';

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
/** weich von 0 bis 1 (smoothstep; außerhalb 0 bzw. 1) */
const smooth01 = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Farben der Karten über der Karte (fast deckend: keine Ortspunkte scheinen durch). */
const CARD = { light: '#102e40', dark: '#091a2b' };
// so viele Sekunden nach einer Neuplanung der Fahrt steht „Route wird neu berechnet“ unter der Ansage
const REROUTE_NOTE = 2.4;
/** Ansagen, die eine Stelle auf dem Weg meinen (Überfahrten). */
const TRANSIT_TURN = { faehre: true, zug: true, flug: true };
/** So weit voraus (m) liefert der Verlauf der Welt die Straße (course.preview: höchstens 401 Punkte alle 10 m). */
const AHEAD_MAX = 4000;
/**
 * Kamera: Neigung und Brennweite (Bildpunkte). Lange Brennweite: der Boden liegt deutlich schräg (am Auto auf cos 50°
 * gestaucht), läuft aber nur sanft zusammen; bis unter die Ansage reicht er gut doppelt so weit wie flach.
 */
export const TILT = (50 * Math.PI) / 180;
export const FOCAL = 760;
/** Dunst zum Horizont: ganz bis Bildzeile FOG_Y[0] (hinter der Ansage), frei ab FOG_Y[1]. */
export const FOG_Y = [118, 170];
/**
 * Schleier über dem Ende des bekannten Wegs (Besitzer, 17.12.2026, am Frankfurter Kreuz: „Kurven werden plötzlich zu
 * Geraden“): Die Fahrt legt ihren Weg nur gut 1,6 km voraus fest (trip.js J.horizon), das Navi blickt bis über 2 km
 * weit. Dahinter lief die Linie nur gerade weiter und bog sich erst, wenn die Fahrt den Weg verlängerte – mitten im
 * Bild. Jetzt laufen dort alle Straßen weich ins Land aus: ein Schleier in der Farbe des Lands (des Grunds der
 * Nahansicht, darum selbst unsichtbar) deckt jenseits des Endes des bekannten Wegs (course.preview end), quer zur
 * Straße an dieser Stelle (eine Gerade am Boden – biegt der Weg zur Seite ab, bleibt der Blick geradeaus frei), auf
 * len Metern davor weich frei. (In der Farbe des Dunsts am Horizont lag er schräg im Bild wie eine blaue Fläche.)
 * Verlängert die Fahrt den Weg, weicht er mit reveal Metern je Sekunde zurück und gibt die neue Straße frei; kommt das
 * Ende näher, folgt er sofort.
 */
// free: so viele len bleibt das Auto mindestens diesseits des Verlaufs (drawHaze; Audit 11, R4-Y1).
export const HAZE = { len: 250, reveal: 240, free: 1.2 };
/**
 * Was die Szene an ihrem fernen Rand aufnimmt, blendet dort ein (roadahead.js FAR_IN); den Rand dafür zieht das Navi
 * beim Zoomen (an Ausfahrten, in Orten) höchstens FAR_RATE Meter je Sekunde nach. Sonst blendete mit dem Zoom in einem
 * Bild ein Viertel eines Orts oder einer Brücke ein.
 */
export const FAR_RATE = 120;
/** Marken der Nahansicht blenden unten auf so vielen Bildpunkten aus, bevor ihr Punkt das Bild verlässt (drawCloseMarks). */
const MARK_OUT = 60;
/**
 * Was ein Zustand des Spiels in die Nahansicht bringt oder aus ihr nimmt – Fahne des Ziels, Halt des Ladestopps, Zeichen
 * am Straßenrand, Baustelle –, kommt und geht über so viele Sekunden (NaviScreen.settle). Audit 10, Befund N1: Am Ziel
 * und beim Gebotswechsel wurde aus der Fahne im selben Bild das Brunnenzeichen, nach der Folge war es im nächsten Bild
 * weg; ebenso erschien die Baustelle 1,3 km voraus auf einen Schlag.
 */
const SETTLE = 0.5;
/** Die Zeile der Ansage oben (Bildzeilen y … y + h) und die Zeile des Ziels unten (h Bildpunkte hoch, gap vom Rand). */
const LINE = { y: 56, h: 72 };
const GOAL = { h: 46, gap: 10 };
const FOG = { light: [220, 230, 238], dark: [18, 24, 33] };
/** [r, g, b] einer Farbe aus countryColor (#rrggbb oder rgb(r,g,b)). */
const rgbOf = (css) => (css.startsWith('#') ? [1, 3, 5].map((i) => parseInt(css.slice(i, i + 2), 16)) : css.match(/\d+/g).slice(0, 3).map(Number));
/**
 * Querschnitte der Welt (Paket Engine, VIS/Autobahntextur) relativ zur Linie, die closeScene liefert (MID): Asphalt
 * [a, b], Linien [x, Breite, Strich, Periode] (Strich 0 = durchgezogen). Autobahn: unsere Fahrbahn −8,25…10,5 (vier
 * Spuren, Standstreifen), Mittelstreifen bei −9, die Gegenfahrbahn gespiegelt (2 · −9 − x).
 */
const XS = {
  ab: { a: -28.5, b: 10.5, gaps: [[-9.75, -8.25]], lines: [[-3.75, 0.15, 6, 18], [0, 0.15, 6, 18], [3.75, 0.15, 6, 18], [-7.65, 0.3, 0, 0], [7.65, 0.3, 0, 0], [10.25, 0.2, 0, 0], [-14.25, 0.15, 6, 18], [-18, 0.15, 6, 18], [-21.75, 0.15, 6, 18], [-10.35, 0.3, 0, 0], [-25.65, 0.3, 0, 0], [-28.25, 0.2, 0, 0]] },
  rampe: { a: -2.5, b: 2.5, gaps: [], lines: [[-2.1, 0.25, 0, 0], [2.1, 0.25, 0, 0]] },
  verbindung: { a: -4, b: 4, gaps: [], lines: [[0, 0.15, 6, 18], [-3.6, 0.25, 0, 0], [3.6, 0.25, 0, 0]] },
  land: { a: -4, b: 4, gaps: [], lines: [[0, 0.13, 4, 12], [-3.75, 0.13, 0, 0], [3.75, 0.13, 0, 0]] },
  stadt: { a: -3.475, b: 3.625, gaps: [], lines: [[0, 0.12, 3, 9]] },
};

/** Blau der Wegweiser an der Autobahn (wie drawShield): Schilder der Ausfahrten im Navi, weiß beschriftet. */
const SIGN = '#2a5bb8';
/**
 * Nummer der Anschlussstelle im weiß umrandeten Kästchen wie auf den Tafeln (trip.signs no), linke Kante x, Mitte y,
 * Höhe h. Liefert die Breite samt Abstand dahinter (0 ohne Nummer).
 */
export function numBox(ctx, no, x, y, h) {
  if (!no) return 0;
  const w = numBoxWidth(ctx, no, h) - 10;
  ctx.save();
  ctx.font = `700 ${Math.round(h * 0.72)}px ${FONT}`;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  rrect(ctx, x + 1, y - h / 2, w, h, h * 0.2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(no), x + 1 + w / 2, y + 1);
  ctx.restore();
  return w + 10;
}
/** Breite, die numBox belegen wird (samt Abstand dahinter; 0 ohne Nummer), ohne zu zeichnen. */
export function numBoxWidth(ctx, no, h) {
  if (!no) return 0;
  ctx.save();
  ctx.font = `700 ${Math.round(h * 0.72)}px ${FONT}`;
  const w = Math.max(h, ctx.measureText(String(no)).width + h * 0.55);
  ctx.restore();
  return w + 10;
}
/** Name einer Ausfahrt für ihr Schild am Knopf: ohne das Wort „Ausfahrt“, das der Pfeil schon sagt. */
const tagOf = (title) => (title ? title.replace(/^Ausfahrt /, '') : '');

/**
 * Knopf mit dem Ausfahrtpfeil (k = Größe, 1 am Auto): weiß mit dem Rand der Route für die nächste Handlung, blau wie
 * die Wegweiser für die nächste Ausfahrt, an der die Route vorbeiführt (pass). name: ein blaues Schild rechts daneben
 * (links, wo es rechts über maxX hinausragte). Liefert das belegte Rechteck [x0, y0, x1, y1] (die Namen der Karte
 * weichen ihm aus).
 */
export function exitButton(ctx, x, y, T, k = 1, name = '', pass = false, maxX = Infinity) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 19, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pass ? SIGN : '#ffffff';
  ctx.strokeStyle = pass ? '#ffffff' : T.routeCase;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawTurnIcon(ctx, 'exit', 0, 0, 27, pass ? '#ffffff' : T.routeCase);
  let x0 = -19;
  let x1 = 19;
  if (name) {
    ctx.font = `700 19px ${FONT}`;
    const text = fit(ctx, name, 230);
    const tw = ctx.measureText(text).width;
    // das Schild rechts neben dem Knopf; ragte es über den rechten Rand (maxX), steht es links davon (Prüfung des
    // Navis, 16.12.2026: am rechten Rand stand nur „Hamburg-Ved“)
    const bx = x + (46 + tw) * k > maxX - 4 && x - (46 + tw) * k >= 4 ? -44 - tw : 24;
    ctx.fillStyle = SIGN;
    rrect(ctx, bx, -15, tw + 20, 30, 7);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    rrect(ctx, bx + 2.5, -12.5, tw + 15, 25, 5);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 10, 1);
    if (bx < 0) x0 = bx - 2;
    else x1 = 46 + tw;
  }
  ctx.restore();
  return [x + x0 * k, y - 19 * k, x + x1 * k, y + 22 * k];
}
/** Die Zielfahne hüpft kurz, wenn ein neues Ziel kommt. */
function flagPop(m) {
  const rv = m.reroute;
  return rv < 2 ? 1 + 0.35 * Math.max(0, Math.sin(clamp((rv - 1.1) / 0.5, 0, 1) * Math.PI)) : 1;
}
/**
 * Reisemaßstab der Nahansicht (Bildpunkte je Meter der Fahrt am Auto) auf Autobahn und Landstraße ohne nahe Handlung:
 * rund 2,3 km bzw. 1,9 km Straße bis zum Dunst, die Autobahn gut 17 px breit.
 */
const CRUISE_Q = { ab: 0.5, land: 0.6 };
/**
 * Kurzer Überblick nach einem neuen Navi-Ziel (Besitzer, 13.12.2026: „Wenn sich das Navi-Ziel ändert, ist ein kurzer
 * Zoom out in Ordnung“): bis hold Sekunden nach dem neuesten Ziel, zusammen höchstens max Sekunden und frühestens
 * pause Sekunden nach dem letzten Überblick, die Karte so weit hinaus, dass die neue Route zwischen Ansage und Zielzeile
 * passt (overviewK), höchstens bis minK Bildpunkte je Kartenkilometer und mindestens um den Faktor zoom weiter als die
 * Nahansicht; liegt das Ziel nicht voraus, dreht sie dabei das Ziel nach oben. carY: Lage des Autos, wenn die Route
 * erst zurückführt; rate: Tempo von Zoom und Drehung (1/s), fade: Sekunden für das Überblenden zwischen Karte und
 * Nahansicht.
 */
const OVERVIEW = { hold: 4.5, max: 7, pause: 20, carY: 0.6, minK: 1.5, zoom: 0.5, rate: 2.6, fade: 0.6 };
/** Lage des Autos im Bild (Anteil der Höhe): knapp über der Zielkarte, der Boden davor zählt. */
const CAR_Y = 0.79;
/**
 * So weit vor dem Auto (Bezugs-Bildpunkte auf dem Boden) endet eine Überfahrt im Bild (hopK): gut unter der Ansage, und
 * nicht weiter, als die Reserve der Karte reicht, die vor der Überfahrt entsteht.
 */
const HOP_DEPTH = 346;
/** Größe eines aufrechten Zeichens auf dem Boden: mit der Tiefe kleiner, aber immer gut lesbar. */
const upright = (m) => clamp(0.55 + 0.45 * m, 0.78, 1);
/**
 * Zeichen am Straßenrand in der Nahansicht (drawPois): Halbmesser r (Bildpunkte, aufrecht skaliert), Abstand gap zum
 * Punkt und zu Nachbarn, clear: so weit bleibt es von der Mitte der Straße weg (Bildpunkte am Auto, so breit wie der
 * Schein der Route), lift: so weit (in r) steht es über seinem Punkt, dot: Halbmesser des Punkts am Boden, fog:
 * Bildzeilen, über die es im Dunst und unten ausblendet. slots: Plätze [n nach außen, m voraus] in der Reihenfolge, in
 * der sie probiert werden, die ersten near höchstens einen Platz weg; merge: so nah (in r) muss ein gleiches Zeichen
 * stehen, damit eines ohne Platz in der Nähe bei ihm mitzählt (sonst probiert es die ferneren Plätze); behind: weiter
 * als so viele Meter hinter dem Auto bleibt nur der Punkt, out: über so viele Meter davor blendet das Zeichen aus (Audit
 * 10, Befund N2: es stand mit voller Deckkraft, bis sein Punkt 25 m hinter dem Auto lag, und war im nächsten Bild weg).
 */
const POI = {
  r: 19,
  gap: 4,
  clear: 12,
  lift: 0.45,
  dot: 3,
  fog: 40,
  slots: [[0, 0], [1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [2, 0], [2, 1], [0, 2], [2, -1], [1, 2], [2, 2]],
  near: 6,
  merge: 5,
  behind: -25,
  out: 15,
};
/**
 * Namen der Flüsse im Navi in Bildpunkten: size, close = Schriftgröße auf der Karte und in der Nahansicht; room = so
 * weit vom Weg muss der Name auf der Karte liegen, sonst ist der Fluss für einen Namen zu klein im Bild.
 */
const RIVER_NAME = { size: 15, close: 17, room: 34, upright };
/**
 * Namen der Flüsse in der Nahansicht (drawRiverNames), Bildpunkte: road = so viel Luft halten sie zu jeder Fahrbahn,
 * step = so fein wird der Platz längs des Wassers gesucht, wide = ab so viel Schriftgröße mal dieser Zahl Breite des
 * Wassers steht der Name im Wasser, sonst unterbricht er das schmale Band; pad = Luft um die Schrift.
 */
export const RIVER_LABEL = { road: 12, step: 3, wide: 1.3, pad: 2 };
/**
 * Wasser einer Brücke vor anderen Fahrbahnen der Nahansicht (waterGround), Meter: gap = so weit vor dem Rand einer
 * fremden Fahrbahn darf es höchstens reichen (wie die Welt: bridges.js CLEAR ab ihrer Mitte; es endet an der letzten
 * Stützstelle der Welt davor), zone = so weit um die Brücke zählt die eigene Fahrbahn nicht (dort kreuzt sie ihn).
 */
export const RIVER_CLIP = { gap: 30, zone: 60 };
/**
 * Wasser quer zur Straße in der Nahansicht, unter einer Brücke oder in einem Ort (Besitzer, 17.12.2026, zur Regnitz an
 * der Brücke des Zubringers vor Veitsbronn: „Ok, es gibt doch noch seltsame blaue Linien“ – das Wasser lief als dünner
 * Strich bis 1,5 km weit über das Land oder hörte vor einer fremden Straße mitten im Feld auf; seine Wahl: „An der
 * Brücke, weich auslaufend“): an der Brücke deckend, zu den Seiten weich ausgeblendet – keine langen Linien, keine
 * harten Enden, nie mehr, als die Welt zeigt. Meter längs des Flusses von der Straße: deckend bis full, ganz
 * ausgeblendet ab end (breites Wasser: wide bzw. wideEnd mal seine halbe Breite, wenn das mehr ist). Der deckende Teil
 * ist so lang, dass der Name darin Platz hat, sobald die Brücke nicht mehr weit voraus liegt (weiter weg, wo er nicht
 * passt, steht keiner). Endet das Wasser schon vorher (vor einer fremden Straße, rund wie in der Welt), ist es an seiner
 * Spitze ganz ausgeblendet und im selben Verhältnis deckend. steps = Stützstellen der Blende je Seite (der Verlauf im
 * Bild ist zwischen ihnen gerade).
 */
export const RIVER_FADE = { full: 250, end: 450, wide: 3, wideEnd: 9, steps: 8 };
/** So weit (Meter) überlappt die Blende eines Arms das deckende Wasser eines Flusses neben der Straße (bandGround). */
const BAND_LAP = 4;

/** Blende einer Seite des Wassers (RIVER_FADE): ext = so weit reicht es dort, half = seine halbe Breite (Meter) → [deckend bis, aus ab]. */
export function riverFade(ext, half) {
  const F = RIVER_FADE;
  const full = Math.max(F.full, F.wide * half);
  const end = Math.max(F.end, F.wideEnd * half);
  const b = clamp(ext, 0, end);
  return [(b * full) / end, b];
}

/** Deckkraft des Wassers x Meter neben der Straße bei der Blende [a, b] (weich, ohne Knick an ihren Grenzen). */
export function fadeAlpha(x, [a, b]) {
  if (x <= a) return 1;
  if (x >= b) return 0;
  const t = (x - a) / (b - a);
  return 1 - t * t * (3 - 2 * t);
}

/**
 * Das Wasser mit seiner Blende: Stützstellen X (Meter längs des Flusses, von links nach rechts) und hs (halbe Breite
 * dort) → nur noch bis zum Ende der Blende je Seite, mit Stützstellen an ihren Grenzen und in ihr. Liefert { X, hs, al:
 * Deckkraft je Stützstelle, at: je Stützstelle [i, f] (zwischen den alten Stützstellen i und i + 1, Anteil f – für die
 * Ufer), fade: [[a, b] links, [a, b] rechts], ext: [links, rechts] so weit reichte es }.
 */
export function fadeCut(X, hs, half) {
  const n = X.length;
  const ext = [Math.max(-X[0], 0), Math.max(X[n - 1], 0)];
  const fade = [riverFade(ext[0], half), riverFade(ext[1], half)];
  const want = [];
  for (const x of X) if (x >= -fade[0][1] && x <= fade[1][1]) want.push(x);
  for (const [sg, [a, b]] of [[-1, fade[0]], [1, fade[1]]]) {
    if (!(b > 0)) continue;
    for (let k = 0; k <= RIVER_FADE.steps; k++) want.push(sg * (a + ((b - a) * k) / RIVER_FADE.steps));
  }
  want.sort((p, q) => p - q);
  const out = { X: [], hs: [], al: [], at: [], fade, ext };
  let i = 0;
  for (const x of want) {
    if (out.X.length && x - out.X[out.X.length - 1] < 1e-6) continue;
    if (x < X[0] - 1e-9 || x > X[n - 1] + 1e-9) continue;
    while (i < n - 2 && X[i + 1] < x) i++;
    const f = X[i + 1] > X[i] ? clamp((x - X[i]) / (X[i + 1] - X[i]), 0, 1) : 0;
    out.X.push(x);
    out.hs.push(hs[i] + (hs[i + 1] - hs[i]) * f);
    out.al.push(fadeAlpha(Math.abs(x), fade[x < 0 ? 0 : 1]));
    out.at.push([i, f]);
  }
  return out;
}

/** '#rrggbb' oder '#rgb' mit Deckkraft a als rgba(). */
function rgbaOf(hex, a) {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, (c) => c + c) : hex;
  const v = parseInt(h.slice(1, 7), 16);
  return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${+a.toFixed(4)})`;
}
/**
 * Die Baustelle in der Nahansicht (drawWorks): Die Route liegt auf der Autobahn fast über der ganzen Fahrbahn (die
 * gesperrten Spuren wären darunter kaum vier Bildpunkte breit), darum laufen die rot-weißen Streifen außen neben ihr:
 * w = so breit (Bezugs-Bildpunkte) ist ein Streifen, wo mindestens eine Spur gesperrt ist (BAU.by; schmaler gesperrt:
 * schmaler, unter thin Metern gar nicht – rechts der Gasse steht sonst nur eine Bakenreihe vor dem Standstreifen),
 * gap = so weit liegt er vom Rand der Route (ihrem Saum), block = so lang ist ein rotes oder weißes Feld (Meter, fest an
 * der Straße; kürzere flimmern in der Tiefe), white = die hellen Felder, edge = ihr dunkler Saum (hebt sie vom Gelb der
 * Autobahn ab); sign = Maßstab des Warnzeichens, fade = so viele Meter vor dem Auto blendet es aus (darüber 60 m weich).
 */
export const WORKS = { w: 5, gap: 0.5, thin: 1, block: 18, white: '#ffffff', edge: 'rgba(90,20,20,0.45)', sign: 46, fade: 40 };
/**
 * Linienzug g am Boden mit halber Breite hw als Strecken im Bild: je [x0, y0, x1, y1, halbe Breite] ab Stelle n in segs.
 * Liefert, wo es dort weitergeht. (Eigene Funktion: So rechnet der Browser die Schleife ohne Zwischenobjekte.)
 */
function streckenImBild(cam, g, hw, segs, n) {
  const o = PUNKT;
  let px = NaN;
  let py = NaN;
  let pr = 0;
  for (let i = 0; i + 1 < g.length; i += 2) {
    cam.project(g[i], g[i + 1], o);
    const x = o[0];
    const y = o[1];
    const r = hw * o[2];
    if (o[2] > 0 && Number.isFinite(px) && Number.isFinite(x)) {
      segs[n++] = px;
      segs[n++] = py;
      segs[n++] = x;
      segs[n++] = y;
      segs[n++] = Math.max(pr, r);
    }
    px = o[2] > 0 ? x : NaN;
    py = y;
    pr = r;
  }
  return n;
}
const PUNKT = [0, 0, 0];
/** Abstand des Punkts p von der Strecke 0–1, im Quadrat. */
function ptSeg2(px, py, x0, y0, x1, y1) {
  const vx = x1 - x0;
  const vy = y1 - y0;
  const l2 = vx * vx + vy * vy;
  const t = l2 > 1e-9 ? Math.min(Math.max(((px - x0) * vx + (py - y0) * vy) / l2, 0), 1) : 0;
  const dx = px - x0 - vx * t;
  const dy = py - y0 - vy * t;
  return dx * dx + dy * dy;
}
/** Auf welcher Seite der Geraden 0–1 der Punkt p liegt (Vorzeichen). */
const seite = (x0, y0, x1, y1, px, py) => (x1 - x0) * (py - y0) - (y1 - y0) * (px - x0);
/** Liegen die Strecken a–b und c–d näher beieinander als r (Bildpunkte)? */
export function segNah(ax, ay, bx, by, cx, cy, dx, dy, r) {
  // die meisten Strecken liegen weit weg: Ihre Rechtecke trennt schon mehr als r
  if (Math.min(cx, dx) - Math.max(ax, bx) >= r || Math.min(ax, bx) - Math.max(cx, dx) >= r) return false;
  if (Math.min(cy, dy) - Math.max(ay, by) >= r || Math.min(ay, by) - Math.max(cy, dy) >= r) return false;
  if (seite(ax, ay, bx, by, cx, cy) * seite(ax, ay, bx, by, dx, dy) < 0 && seite(cx, cy, dx, dy, ax, ay) * seite(cx, cy, dx, dy, bx, by) < 0) return r > 0;
  const r2 = r * r;
  return ptSeg2(ax, ay, cx, cy, dx, dy) < r2 || ptSeg2(bx, by, cx, cy, dx, dy) < r2 || ptSeg2(cx, cy, ax, ay, bx, by) < r2 || ptSeg2(dx, dy, ax, ay, bx, by) < r2;
}

/**
 * Das Auto als kleiner schwarzer Pfeil, flach auf dem Boden (c = cos der Neigung staucht ihn), mit etwas Dicke wie ein
 * Spielzeug und einem weichen Hof.
 */
function drawGroundCar(ctx, x, y, size, c, glow, ang = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (glow) {
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.95, size * 0.95 * c, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const k = size / 40;
  // ang: Drehung auf dem Boden (im Uhrzeigersinn), wenn die Karte im Überblick nicht in Fahrtrichtung zeigt
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const P = (px, py, dy = 0) => [(px * ca - py * sa) * k, (px * sa + py * ca) * k * c + dy];
  const body = (dy) => {
    ctx.beginPath();
    ctx.moveTo(...P(0, -21, dy));
    ctx.lineTo(...P(13, 13.5, dy));
    ctx.quadraticCurveTo(...P(14.2, 17.4, dy), ...P(10.6, 16.2, dy));
    ctx.lineTo(...P(0, 7, dy));
    ctx.lineTo(...P(-10.6, 16.2, dy));
    ctx.quadraticCurveTo(...P(-14.2, 17.4, dy), ...P(-13, 13.5, dy));
    ctx.closePath();
  };
  const lift = 4 * (1 - c) + 1;
  ctx.lineJoin = 'round';
  // Schatten, Dicke (Seitenwand), weißer Rand, Oberseite mit hellerer rechter Hälfte
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  body(lift + 2);
  ctx.fill();
  body(0);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.5 * k;
  ctx.save();
  ctx.translate(0, lift);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#0b0c0e';
  for (let d = lift; d > 0; d -= 1) {
    body(d);
    ctx.fill();
  }
  body(-0.5);
  ctx.stroke();
  ctx.fillStyle = '#17181b';
  ctx.fill();
  ctx.fillStyle = '#3a3d44';
  ctx.beginPath();
  ctx.moveTo(...P(0, -21, -0.5));
  ctx.lineTo(...P(13, 13.5, -0.5));
  ctx.quadraticCurveTo(...P(14.2, 17.4, -0.5), ...P(10.6, 16.2, -0.5));
  ctx.lineTo(...P(0, 7, -0.5));
  ctx.closePath();
  ctx.fill();
  // Mini Adams rote Kappe als Punkt vorn auf dem Pfeil
  ctx.fillStyle = '#e0301e';
  ctx.beginPath();
  const cap = P(0, -2, -0.5);
  ctx.ellipse(cap[0], cap[1], 3 * k, 3 * k * c, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Zwischenspeicher für area (Ecken nach dem ersten und dem zweiten Schnitt) und waterFill (Umriss, Linien im Bild). */
const ECKEN0 = [];
const ECKEN1 = [];
const UFER = [];
const ACHSE0 = [];
const ACHSE1 = [];
/** Ein Strich der Leitlinien: [d, X, …] in der Szene und seine Punkte am Boden (drawCloseGround). */
const STRICH = [0, 0, 0, 0, 0, 0];
const STRICH_G = [];
/** Linear auf einem Linienzug [d, X, …] (nach d sortiert): X bei d (außerhalb NaN). */
function xAt(pts, d) {
  const n = pts.length / 2;
  if (n < 2 || d < pts[0] || d > pts[(n - 1) * 2]) return NaN;
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid * 2] <= d) lo = mid;
    else hi = mid;
  }
  const d0 = pts[lo * 2];
  const d1 = pts[hi * 2];
  const t = d1 > d0 ? (d - d0) / (d1 - d0) : 0;
  return pts[lo * 2 + 1] + (pts[hi * 2 + 1] - pts[lo * 2 + 1]) * t;
}

/**
 * Das Navi. draw() zeichnet in den Bereich (x0, y0, w, h) der Leinwand; st wie bei CenterScreen.update, dazu
 * st.nav = {model: NavModel, bidder, bid, clockMin, eta?, visible}; step = Sekunden seit dem letzten Bild. clockMin ist
 * die Uhr des Spiels in Minuten – in der XXL-Welt die Reisezeit (Game.travelStep), in der die Ankunft gerechnet wird.
 */
export class NaviScreen {
  constructor() {
    this.painter = new MapPainter({ theme: 'light', look: 'navi' });
    this.view = new View();
    this.cam = new Persp();
    this.tv = new TiltView(this.view, this.cam);
    // die Ansicht, in der der Überblick nach einem neuen Ziel stehen bleibt (für den Kartenzeichner, drawTilted aim)
    this.aimTv = new TiltView(new View(), new Persp());
    this.tilt = undefined; // schräge Sicht möglich (WebGL)? Beim ersten Bild geprüft
    this.budget = 3; // ms je Bild für die nächsten Kartenausschnitte (mindestens ein Stück)
    this.prev = new Map(); // Lage der Namen vom letzten Bild
    this.tags = []; // Rechtecke der Ausfahrt-Knöpfe auf der Karte (die Namen weichen ihnen aus)
    this.top = LINE.y + LINE.h + 4; // bis hierher (Bildzeile) reicht die Ansage (mit dem Hinweis auf eine neue Route)
    this.neueFahrt(null);
    this.t = 0;
    this.stats = { ms: 0, n: 0, total: 0, max: 0 };
    this.lineBlend = new LineBlend(); // die Linie der Straße voraus, weit vorn weich (roadahead.js LINE_BLEND)
    this.hazeS = NaN; // Weg-Stelle, ab der der Schleier über dem Ende des bekannten Wegs deckt (HAZE)
    this.hazeAt = null; // [Fahrt, Weg-Stelle] im letzten Bild
    this.haze = null; // der Schleier am Wegende in diesem Bild (drawHaze, für die Marken: hazeAlpha)
    this.farAhead = NaN; // bis hierhin (m voraus) blendet ein, was die Szene am fernen Rand aufnimmt (FAR_RATE)
    this.sceneAhead = NaN; // so weit reicht die Szene (closeScene ahead)
    // Listen, die jedes Bild wieder benutzt, statt neue anzulegen: Jede neue landet beim Aufräumen des Speichers, und
    // dabei bleibt die Fahrt für ein Bild hängen (#549)
    this.listen = []; // Bodenpunkte der Nahansicht (drawCloseGround G), der Reihe nach vergeben …
    this.listenNr = 0; // … so viele in diesem Bild
    this.segs = []; // die Fahrbahnen im Bild (drawRiverNames)
  }

  /**
   * Was der NaviScreen sich je Fahrt merkt, beginnt mit jeder Fahrt neu: Der NaviScreen lebt so lange wie das Cockpit,
   * jede Fahrt bringt ein neues NavModel (main/fahrt.js xxlStart). m: das NavModel der Fahrt (draw, drawBottom).
   * (Audit 8, Befund K4, 16.12.2026: Streifen und Minute der Ankunft. Code-Audit 11 R25-S1, 19.12.2026: ebenso der
   * Überblick – endete der letzte des vorigen Streams weniger als OVERVIEW.pause Sekunden vor „Neustart“, bekam das
   * erste Ziel des neuen Streams keinen, und Maßstab, Drehung und Lage des Autos liefen aus dem alten weiter.)
   */
  neueFahrt(m) {
    this.fahrt = m; // das NavModel, dem alles hier gehört
    this.logQ = Math.log(0.6); // Maßstab der Nahansicht: Bildpunkte je Meter der Fahrt (am Auto)
    this.logK = this.logQ - Math.log(0.019); // … und der Karte: Bildpunkte je Kartenkilometer
    this.ovFrom = 0; // Maßstab der Karte, als der Überblick begann
    this.ovStart = 0; // this.t am Anfang des letzten Überblicks …
    this.ovEndT = -Infinity; // … und an seinem Ende
    this.lastTargetT = Infinity; // m.targetT im letzten Bild
    this.carY = CAR_Y; // Lage des Autos im Bild (Anteil der Höhe): im Überblick ggf. weiter oben (OVERVIEW.carY) …
    this.ovY = CAR_Y; // … dorthin rückt es im laufenden Überblick
    this.ovPhi = null; // im Überblick oben: diese Richtung (Winkel in der Karte, zum Ziel) oder null (Fahrtrichtung)
    this.ovFits = true; // passt die ganze neue Route in den Überblick (sonst zeigt er, so viel von ihr geht)
    this.phiOff = 0; // Drehung der Karte gegen die Fahrtrichtung (Bogenmaß), im Überblick zum Ziel hin
    this.kmPerM0 = 0; // Stauchung der letzten Straße (Kartenkilometer je Meter der Fahrt)
    this.closeW = 1; // 0 = Karte, 1 = Nahansicht (dazwischen blenden beide über)
    this.closeOn = true;
    this.ov = null; // Überblick nach einem neuen Ziel: 'out' (hinaus), 'back' (auf der Karte zurück), null (Nahansicht)
    this.progress = { target: -1, km: 0 }; // Kilometer zum Ziel, als es kam (Streifen unten)
    this.arrival = { target: -1, min: 0 }; // die angezeigte Minute der Ankunft (arrivalMinute)
  }

  /**
   * Maßstab der Karte (Bildpunkte je Kartenkilometer), wenn sie statt der Nahansicht zu sehen ist: auf einer Überfahrt
   * ihr Maßstab, sonst (kurz nach einem neuen Ziel) der Überblick über die neue Route (overviewK).
   */
  targetK(m, ins, w, h) {
    const hop = m.hop ? m.hopPose() : null;
    if (hop) return this.hopK((hop.a1 - hop.a0) * kmPerUnit(m.pose.y));
    return this.overviewK(m, w, h, this.ovY, this.ovPhi ?? Math.atan2(m.pose.dy, m.pose.dx));
  }

  /** Maßstab einer Überfahrt von km Kartenkilometern: sie liegt ganz zwischen Auto und Ansage. */
  hopK(km) {
    return clamp(HOP_DEPTH / Math.max(km, 1), 0.05, 40);
  }

  /**
   * Überblick nach einem neuen Navi-Ziel: so weit hinaus, dass die neue Route vom Auto bis zum Ziel zwischen Ansage,
   * Zielzeile und Bildränder passt, aber nie weiter als OVERVIEW.minK (dort liegt die Reserve des Kartenzeichners
   * bereit) und immer ein gutes Stück weiter als die Nahansicht (sonst wäre es kein Überblick). Geprüft wird mit der
   * Kamera des Navis an jedem Punkt der Route (höchstens gut 300), für die Lage des Autos yCar (Anteil der Höhe) und
   * die Richtung phi (Winkel in der Karte), die im Bild nach oben zeigt. Liefert
   * den Maßstab in Bildpunkten je Kartenkilometer. out (wenn gegeben) erfährt, ob die ganze Route so ins Bild passt
   * (fits), und wenn nicht, wie viele Kilometer von ihr vom Auto an im Bild bleiben, bevor sie es zum ersten Mal
   * verlässt (seen, im Maßstab minK).
   */
  overviewK(m, w, h, yCar = this.carY, phi = Math.atan2(m.pose.dy, m.pose.dx), out = null) {
    const close = (this.ovFrom || Math.exp(this.logK)) * OVERVIEW.zoom;
    const R = m.route;
    if (out) {
      out.fits = true;
      out.seen = Infinity;
    }
    if (!R || !w) return close;
    const L = R.line;
    const a0 = Math.max(m.routeA(), 0);
    const P = L.pts;
    const pose = m.pose;
    const ku = kmPerUnit(pose.y);
    const ux = Math.cos(phi);
    const uy = Math.sin(phi);
    // Punkte der Route im Rahmen des Autos (nach oben zeigt phi) in Kartenkilometern: seitlich, voraus; dazu je Punkt
    // die Kilometer der Route bis dorthin
    const pts = [];
    const along = [];
    const n = L.A.length;
    const stride = Math.max(1, Math.ceil(n / 300));
    const take = (x, y, a) => {
      const ex = x - pose.x;
      const ey = y - pose.y;
      pts.push((ex * uy - ey * ux) * ku, (ex * ux + ey * uy) * ku);
      along.push((a - a0) * ku);
    };
    for (let i = 0; i < n; i += stride) if (L.A[i] >= a0) take(P[i * 2], P[i * 2 + 1], L.A[i]);
    if (n) take(P[n * 2 - 2], P[n * 2 - 1], L.A[n - 1]);
    const cam = (this.fitCam || (this.fitCam = new Persp())).set(w / 2, h * yCar, this.tilt ? TILT : 0, FOCAL);
    const far = cam.k ? cam.depthAtY(FOG_Y[1] + 30) : Infinity;
    const yMin = FOG_Y[1] + 16;
    const yMax = h - GOAL.h - GOAL.gap - 14;
    const o = [0, 0, 0];
    const inView = (i, k) => {
      const gz = pts[i + 1] * k;
      if (gz > far) return false;
      cam.project(pts[i] * k, gz, o);
      return !(!(o[2] > 0) || o[1] < yMin || o[1] > yMax || o[0] < 24 || o[0] > w - 24);
    };
    const fits = (k) => {
      for (let i = 0; i < pts.length; i += 2) if (!inView(i, k)) return false;
      return true;
    };
    if (fits(close)) return close;
    if (!fits(OVERVIEW.minK)) {
      if (out) {
        out.fits = false;
        out.seen = 0;
        for (let i = 0; i < pts.length && inView(i, OVERVIEW.minK); i += 2) out.seen = along[i / 2];
      }
      return OVERVIEW.minK;
    }
    let lo = Math.log(OVERVIEW.minK);
    let hi = Math.log(close);
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      if (fits(Math.exp(mid))) lo = mid;
      else hi = mid;
    }
    return Math.exp(lo);
  }

  /**
   * Maßstab (Bildpunkte je Kartenkilometer), auf den die Karte als Nächstes hinauszoomen kann: der gröbste Überblick
   * nach einem neuen Ziel (das kann jederzeit kommen), vor und während einer Überfahrt ihr Maßstab. Der Kartenzeichner
   * hält dafür eine Reserve bereit, damit das Hinauszoomen nie auf die Karte warten muss. Liefert { k, bare }: bare,
   * wenn die Reserve dem Überblick dient – dann nur aus Flächen (MapPainter.renderStatic): Der Überblick bleibt oft
   * zehnmal näher als sie, und bis der vordere Ausschnitt in seinem Maßstab steht, wären ihre Ortspunkte große weiße
   * Scheiben und ihre Straßen und Flüsse breite unscharfe Bänder (Besitzer, 17.12.2026: „Das Navi sieht oft nicht so
   * schön aus“). Vor einer Überfahrt liegt sie dagegen nur gut eine halbe Stufe unter deren Maßstab und behält alles.
   */
  reserveK(m, ins, kT, hop) {
    // gut eine halbe Stufe gröber als das Ziel des Zooms: Der Zeichner hält die Reserve nur, solange sie deutlich gröber
    // ist als die Ansicht (drawTilted), und so deckt sie den Boden, bis der vordere Ausschnitt im Zielmaßstab fertig ist
    if (hop) return { k: kT * 0.6, bare: false };
    const k = OVERVIEW.minK * 0.6;
    const R = m.route;
    if (R && TRANSIT_TURN[ins.turn]) {
      const a0 = m.routeA();
      const mp = R.line.map.find((q) => q.kind === 'transit' && q.a1 > a0);
      if (mp) return { k: Math.min(k, this.hopK((mp.a1 - mp.a0) * kmPerUnit(m.pose.y)) * 0.6), bare: false };
    }
    return { k, bare: true };
  }

  /**
   * Zielmaßstab der Nahansicht in Bildpunkten je Meter der Fahrt (am Auto). Das Navi bleibt nah dran (Besitzer,
   * 13.12.2026: „Bleib bitte sonst recht nah dran“): auf Autobahn und Landstraße im Reisemaßstab CRUISE_Q; kommt die
   * nächste Handlung näher, rückt sie bis knapp unter die Ansage (weiter hinein, nie hinaus).
   */
  targetQ(m, ins) {
    const sec = m.trip.section;
    // die Stelle der Handlung knapp unter der Ansage, damit man sieht, wie der Weg dort abgeht: die Marke einer
    // Ausfahrt (am Ende der Sperrfläche) oder eines Terminals gut 20 px darunter, die Zielfahne mit ihrem ganzen Mast
    const room = this.cam.depthAtY(FOG_Y[1] + (ins.turn === 'arrive' ? 66 : 42));
    const fitQ = (d) => room / Math.max(d + 60, 1);
    const act = ins.dist > 0 && (ins.turn === 'exit' || ins.turn === 'arrive' || ins.turn === 'stop' || TRANSIT_TURN[ins.turn]);
    if (sec.kind === 'ab' || sec.kind === 'land') {
      const q0 = CRUISE_Q[sec.kind];
      return act ? clamp(fitQ(ins.dist), q0, 1.6) : q0;
    }
    if (sec.kind === 'stadt') return act && ins.turn === 'arrive' ? clamp(fitQ(ins.dist), 0.5, 1.6) : 0.7;
    if (sec.kind === 'term') return 0.8;
    return act && ins.dist < 1200 ? clamp(fitQ(ins.dist), 0.5, 1.6) : 0.6;
  }

  /**
   * Beim Laden: Was das erste Navi-Ziel sonst mitten in der Fahrt aufbaut, das erste Stück Karte (mapview.js vorwaermen) und
   * die Schriften. Ansage und Zielzeile probieren ihren Text von groß nach klein, und jede Größe, die der Browser noch nicht
   * kennt, kostet eine Suche nach ihren Zeichen (24.12.2026, auf dem Laptop des Besitzers zusammen 34 ms in einem Bild).
   */
  vorwaermen(ctx) {
    this.painter.vorwaermen();
    ctx.save();
    for (const [weight, von, bis, text] of SCHRIFTEN) {
      for (let px = von; px <= bis; px++) {
        ctx.font = `${weight} ${px}px ${FONT}`;
        ctx.measureText(text);
      }
    }
    ctx.restore();
  }

  /** Ein Bild, in dem der Bildschirm nicht neu zeichnet: Die Karte arbeitet an ihren nächsten Ausschnitten weiter. */
  voraus() {
    if (this.tilt) this.painter.tiltVoraus(this.budget);
  }

  draw(ctx, x0, y0, w, h, st, step = 1 / 15) {
    const t0 = performance.now();
    const nav = st.nav;
    const m = nav.model;
    if (this.fahrt !== m) this.neueFahrt(m);
    const dt = clamp(step, 0, 0.5);
    this.t += dt;
    this.dt = dt;
    const theme = st.dark ? 'dark' : 'light';
    const T = THEMES[theme];
    this.painter.setTheme(theme);
    const ins = m.instruction();
    const hop = m.hopPose();
    // (das kleine Navi der Drohnenansicht auf dem Handy zeichnet sich daraus selbst, ui/drone-hud.js)
    this.ins = ins;
    this.hop = hop;
    const pose = hop || m.pose;
    const trip = m.trip;
    const sec = trip.section;
    const onRoad = sec.kind === 'ab' || sec.kind === 'land';
    const kmPerM = onRoad ? sec.kmPerM : 0;
    const ox = w / 2;
    // schräg nur mit WebGL (die Karte braucht es); sonst alles flach wie von oben – und wieder schräg, sobald ein
    // verlorenes WebGL zurück ist
    const wp = this.painter.warp;
    if (this.tilt === false && wp && wp.ready && wp.gen !== this.tiltGen) this.tilt = undefined;
    if (this.tilt === undefined) this.tilt = this.painter.canTilt();

    // Die Nahansicht (die Straße genau so, wie die Welt sie baut) ist immer zu sehen – außer auf einer Überfahrt und
    // kurz nach einem neuen Navi-Ziel: dann zoomt die Karte für den Überblick über die neue Route hinaus (OVERVIEW) und
    // danach erst auf der Karte wieder bis zum Maßstab der Nahansicht hinein, bevor diese übernimmt. Beim Wechsel
    // blenden beide über, Kurs und Lage des Autos bleiben dieselben.
    const follow = (cur, target, rate) => cur + (target - cur) * (1 - Math.exp(-dt * rate));
    if (kmPerM > 0) this.kmPerM0 = kmPerM;
    const kpm = kmPerM || this.kmPerM0 || 0.019;
    // ein neues Ziel (die Zeit seit dem letzten springt zurück); in einer schnellen Gebotsrunde kommen mehrere
    // hintereinander: Der Überblick folgt dann dem jeweils neuesten, endet aber nach OVERVIEW.max, und der nächste kommt
    // erst nach OVERVIEW.pause – sonst stünde die Karte im Bieterduell dauernd weit draußen
    const phiH = Math.atan2(m.pose.dy, m.pose.dx);
    const fresh = m.targetT < this.lastTargetT;
    this.lastTargetT = m.targetT;
    if (hop) this.ov = null;
    else {
      if (fresh && m.route && this.ov !== 'out' && this.t - this.ovEndT >= OVERVIEW.pause) {
        this.ov = 'out';
        this.ovStart = this.t;
        this.ovFrom = Math.exp(this.logK);
        // Liegt das neue Ziel nicht voraus (die Route führt erst zurück oder biegt weit ab), dreht die Karte für den
        // Überblick so, dass das Ziel oben liegt, und rückt das Auto wenn nötig zur Mitte: so passt die ganze neue
        // Route ins Bild. Gewählt wird, was am wenigsten hinauszoomen muss (Fahrtrichtung oben bevorzugt). Passt sie
        // in keiner Lage ganz hinein (ein Ziel weit weg), zählt, wie viel von ihr vom Auto an im Bild bleibt: Liegt
        // das Ziel hinter dem Wagen, dreht die Karte es so trotzdem nach oben. (Prüfung des Navis, 16.12.2026: Bei
        // Berlin als neuem Ziel auf der A66 Richtung Westen zeigte der Überblick Paris, Kassel lag unten rechts, und
        // die Route lief nach einem kurzen Stück unten aus dem Bild.)
        const L = m.route.line;
        const n = L.pts.length;
        const phiT = n >= 2 ? Math.atan2(L.pts[n - 1] - m.pose.y, L.pts[n - 2] - m.pose.x) : phiH;
        const option = (y, phi, bias) => {
          const o = {};
          const k = this.overviewK(m, w, h, y, phi ?? phiH, o) * bias;
          return { k, y, phi, fits: o.fits, seen: o.seen * bias };
        };
        // eine Lage, in der die ganze Route passt, schlägt jede, in der sie es nicht tut
        const better = (a, b) => (a.fits !== b.fits ? a.fits : a.fits ? a.k > b.k : a.seen > b.seen);
        let best = option(CAR_Y, null, 1.25);
        for (const y of [CAR_Y, OVERVIEW.carY]) {
          const c = option(y, phiT, y === CAR_Y ? 1.1 : 1);
          if (better(c, best)) best = c;
        }
        this.ovY = best.y;
        this.ovPhi = best.phi;
        this.ovFits = best.fits;
      }
      if (this.ov === 'out' && (!m.route || m.targetT >= OVERVIEW.hold || this.t - this.ovStart >= OVERVIEW.max)) {
        this.ov = 'back';
        this.ovEndT = this.t;
      }
    }
    let kT;
    if (this.ov === 'back') {
      // zurück: auf der Karte hinein bis fast zum Maßstab der Nahansicht, dann übernimmt sie
      kT = this.targetQ(m, ins) / kpm;
      if (Math.abs(this.logK - Math.log(kT)) < 0.3 && Math.abs(this.carY - CAR_Y) < 0.01 && Math.abs(this.phiOff) < 0.03) this.ov = null;
    } else kT = this.targetK(m, ins, w, h);
    this.carY = follow(this.carY, this.ov === 'out' ? this.ovY : CAR_Y, OVERVIEW.rate);
    // Drehung der Karte gegen die Fahrtrichtung (im Überblick zum Ziel hin, sonst keine)
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    this.phiOff = this.ov === 'out' && this.ovPhi !== null ? this.phiOff + wrap(wrap(this.ovPhi - phiH) - this.phiOff) * (1 - Math.exp(-dt * OVERVIEW.rate)) : follow(this.phiOff, 0, OVERVIEW.rate);
    if (hop || !this.ov) this.phiOff = 0;
    const oy = h * this.carY;
    const cam = this.cam.set(ox, oy, this.tilt ? TILT : 0, FOCAL);
    const near = !hop && !this.ov;
    if (near) {
      if (!this.closeOn) this.logQ = this.logK + Math.log(kpm);
      this.logQ = follow(this.logQ, Math.log(this.targetQ(m, ins)), 1.1);
      // die Karte läuft mit der Stauchung der Straße mit: so liegt die Karte, die im Voraus entsteht, nah an dem
      // Maßstab, mit dem sie zurückkommt
      this.logK = this.logQ - Math.log(kpm);
    } else {
      if (this.closeOn) this.logK = this.logQ - Math.log(kpm);
      this.logK = follow(this.logK, Math.log(kT), hop ? 2.5 : OVERVIEW.rate);
      this.logQ = this.logK + Math.log(kpm);
    }
    this.closeOn = near;
    this.closeW = clamp(this.closeW + (near ? dt : -dt) / OVERVIEW.fade, 0, 1);
    const cw = ease(this.closeW);
    const kNow = Math.exp(this.logK);
    m.chordKm = 40 / kNow;
    // sichtbarer Boden in Bezugs-Bildpunkten: von unter dem unteren Rand bis in den vollen Dunst
    const flat = cam.k === 0;
    this.gz0 = cam.depthAtY(h + 30);
    this.gz1 = flat ? oy + 60 : cam.depthAtY(FOG_Y[0] - 6);
    // die Linie der Straße voraus (Adapter: ohne Kurven gerade, mit K2 course.preview) samt Kurs im Kartenrahmen
    const qNow = Math.exp(this.logQ);
    // (eine neue Fahrt oder ein Sprung: Schleier und Rand der Szene beginnen neu)
    const ha = this.hazeAt;
    const anew = !ha || ha[0] !== trip || !(Math.abs(trip.s - ha[1]) <= 150);
    this.hazeAt = [trip, trip.s];
    // die Szene reicht bis 80 m hinter den vollen Dunst, beim Hineinzoomen eine Weile weiter (FAR_RATE)
    const aView = Math.min(this.gz1 / qNow + 80, AHEAD_MAX);
    const lim = FAR_RATE * dt;
    this.farAhead = anew || !Number.isFinite(this.farAhead) ? aView : clamp(aView, this.farAhead - lim, this.farAhead + lim);
    this.sceneAhead = Math.max(aView, this.farAhead);
    const line = this.lineBlend.apply(roadAhead(trip, trip.s, Math.min(this.sceneAhead + 40, AHEAD_MAX)), trip, trip.s, dt);
    // der Schleier über dem Ende des bekannten Wegs: folgt ihm sofort heran, weicht mit HAZE.reveal zurück
    const known = trip.s + (line.end ?? Infinity);
    if (anew || !Number.isFinite(this.hazeS)) this.hazeS = known;
    else this.hazeS = Math.min(known, this.hazeS + HAZE.reveal * dt);

    ctx.save();
    ctx.translate(x0, y0);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const v = this.view;
    let close = null;
    // Kartenansicht: Kurs aus dem Weg auf der Karte. So zeigt die Straße der Karte am Auto nach vorn wie die der
    // Nahansicht, und die Übergabe stimmt am Auto. Den Kurs der Welt (psi) nimmt sie nicht: die Welt staucht die Karte
    // und legt ihre Bögen zwischen gerade Ruhezonen, ihr Kurs weicht im Mittel gut 15° von dem der Karte ab.
    const rot = -Math.PI / 2 - phiH - this.phiOff;
    v.set(pose.x, pose.y, kNow * kmPerUnit(pose.y), rot, w, h, ox, oy);
    const res = this.reserveK(m, ins, kT, hop);
    const mapOpt = { yTop: FOG_Y[0] - 4, reserve: res.k * kmPerUnit(pose.y), bare: res.bare, budget: this.budget, aim: null };
    // Der Überblick bleibt in einer Ansicht stehen, die schon jetzt feststeht: Maßstab kT, das Ziel (ovPhi) oder die
    // Fahrtrichtung oben, das Auto bei ovY. Der vordere Ausschnitt der Karte entsteht gleich für sie – so steht die
    // scharfe Karte nach einem Durchgang (bei einem Stück je Bild gut anderthalb Sekunden), statt beim Hinauszoomen auf
    // jeder halben Stufe neu zu beginnen
    if (this.ov === 'out' && this.tilt) {
      const ya = h * this.ovY;
      this.aimTv.cam.set(ox, ya, TILT, FOCAL);
      this.aimTv.view.set(pose.x, pose.y, kT * kmPerUnit(pose.y), -Math.PI / 2 - (this.ovPhi ?? phiH), w, h, ox, ya);
      mapOpt.aim = this.aimTv;
    }
    if (cw < 1) this.drawMapGround(ctx, m, T, theme, hop, mapOpt);
    else if (this.tilt) {
      // die Karte für ihre Rückkehr vorbereiten (ein neues Ziel kann jederzeit kommen): nur die Reserve für den Überblick.
      // Der vordere Ausschnitt entsteht, wenn er zu sehen ist: Bis zum 24.12.2026 zog er unter der Nahansicht mit und
      // machte zwei Drittel aller Stücke aus, nur um in den ersten Zehnteln eines Überblicks durchzuschimmern
      this.painter.drawTilted(null, this.tv, { ...mapOpt, front: false });
    }
    if (cw > 0) {
      ctx.globalAlpha = cw;
      close = this.drawCloseGround(ctx, m, ins, T, theme, w, h, qNow, line);
      ctx.globalAlpha = 1;
    }
    // (für Prüfstände: was die Nahansicht zuletzt auf den Boden gelegt hat)
    this.lastClose = close;
    this.haze = null;
    if (close && !flat) {
      ctx.globalAlpha = cw;
      this.drawHaze(ctx, theme, line, qNow, this.hazeS - trip.s, countryColor(trip.country, theme));
      ctx.globalAlpha = 1;
    }
    if (!flat) this.drawFog(ctx, w, theme);
    // unter der Ansage kurz der Hinweis auf eine neue Route; darunter beginnen Namen und Knöpfe der Karte
    const rerouting = m.trip.target >= 0 && m.reroute < REROUTE_NOTE;
    this.top = LINE.y + LINE.h + (rerouting ? 46 : 4);
    // aufrecht auf dem Boden: Namen, Schilder, Knopf der Handlung, Fahne (je Ansicht mit ihrem Anteil)
    if (cw < 1) {
      ctx.globalAlpha = 1 - cw;
      this.drawMapMarks(ctx, m, ins, T, theme, w, h, hop, nav);
    }
    if (close) {
      ctx.globalAlpha = cw;
      this.drawCloseMarks(ctx, m, T, theme, w, h, close);
    } else {
      // (ohne Nahansicht keine Zeichen am Straßenrand: für Prüfstände leer)
      this.pois = [];
      this.poiDots = [];
      this.taken = [];
    }
    ctx.globalAlpha = 1;
    if (hop) {
      const bounce = Math.sin(hop.f * Math.PI);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(ox, oy + 16, 16 - bounce * 5, (5 - bounce * 1.5) * cam.c, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ox, oy - bounce * 26, 25, 0, Math.PI * 2);
      ctx.fill();
      drawTransitShape(ctx, hop.kind, ox, oy - bounce * 26, 1.05 + bounce * 0.25, TRANSIT_COLOR[hop.kind] || '#4d86c6');
    } else drawGroundCar(ctx, ox, oy, 40, cam.c, theme === 'dark' ? 'rgba(76,141,255,0.24)' : 'rgba(47,111,228,0.17)', -this.phiOff);

    this.drawBanner(ctx, ins, w, theme, hop, places[m.trip.target]?.name);
    if (rerouting) this.drawReroute(ctx, w, theme, m.reroute);
    this.drawBottom(ctx, m, ins, nav, w, h, theme);
    ctx.restore();

    const ms = performance.now() - t0;
    const S = this.stats;
    S.ms = ms;
    S.n++;
    S.total += ms;
    S.max = Math.max(S.max, ms);
  }

  /**
   * Schleier über dem Ende des bekannten Wegs (HAZE) in der Farbe land des Grunds, H Meter voraus: am Boden jenseits
   * der Geraden quer zur Straße an ihrem Punkt bei H deckend, davor auf HAZE.len Metern weich frei – eine Fläche mit
   * einem Verlauf im Bild vom Punkt bei H − HAZE.len zu dem bei H (die Fläche beginnt weiter vorn, wo der Verlauf noch
   * nichts deckt: keine harte Kante, auch wenn die Gerade im Bild schräg liegt). Merkt sich Lage und Richtung
   * (this.haze, Bezugs-Bildpunkte) für die Marken (hazeAlpha).
   */
  drawHaze(ctx, theme, line, q, H, land) {
    if (!(H < AHEAD_MAX)) return;
    const A = curvePoint(line, H, 0, [0, 0]);
    const B = curvePoint(line, H - 5, 0, [0, 0]);
    let tx = A[0] - B[0];
    let tz = A[1] - B[1];
    const l = Math.hypot(tx, tz);
    if (!(l > 1e-6)) return;
    tx /= l;
    tz /= l;
    // Das Auto bleibt frei (Audit 10, N4; Audit 11, R4-Y1): Läuft der Weg an seinem Ende zurück zum Auto (Kehre,
    // Wende im Ort, nach einem Gebotswechsel), läge es samt dem nahen Weg jenseits der Geraden quer zur Straße – der
    // Schleier deckte die ganze Nahansicht in der Farbe des Lands, und mit der Richtung am Ende, die sich dort von Bild
    // zu Bild dreht, deckte er Marken 500 m voraus mal ganz, mal gar nicht. Dann dreht die Gerade nur so weit zur Sehne
    // Auto → Ende, dass das Auto HAZE.free · HAZE.len diesseits des Verlaufs liegt (bei nahem Ende 90 % des Abstands);
    // zeigt die Straße genau auf das Auto, ganz auf die Sehne – stetig, ohne Sprung. Sonst bleibt sie quer zur Straße.
    // (Die Linie jenseits des Endes läuft dann gerade auf das Auto zu; ihr Stück vor der Geraden bleibt im Dunst.)
    const ra = Math.hypot(A[0], A[1]);
    let turned = false;
    // (liegt das Ende näher am Auto, als der Verlauf lang ist – der Weg läuft in einer Schleife neben dem Auto zurück, und
    // der Schleier weicht dort nach einer Verlängerung entlang –, wird der Verlauf kürzer: Sonst läge das Auto mit 90 %
    // des Abstands mitten im Verlauf, in der Abfahrt von Darmstadt nach Dreieich bis 0,78 gedeckt; Audit 11 R5-U2)
    let len = HAZE.len;
    if (ra > 1e-6) {
      len = Math.min(HAZE.len, (0.9 * ra) / HAZE.free);
      const pc = Math.atan2(A[1], A[0]);
      const beta = Math.acos(Math.min(HAZE.free * HAZE.len, 0.9 * ra) / ra);
      let w = Math.atan2(tz, tx) - pc;
      w = Math.atan2(Math.sin(w), Math.cos(w));
      if (Math.abs(w) > beta) {
        const th = pc + Math.sign(w) * beta * ((Math.PI - Math.abs(w)) / (Math.PI - beta));
        tx = Math.cos(th);
        tz = Math.sin(th);
        turned = true;
      }
    }
    const hz = { px: A[0] * q, pz: A[1] * q, tx, tz, len: len * q, turned };
    const at = (u) => {
      const o = this.cam.project(hz.px + tx * u, hz.pz + tz * u, [0, 0, 0]);
      return o[2] > 0 && Number.isFinite(o[0]) && Number.isFinite(o[1]) ? o : null;
    };
    const o0 = at(-hz.len);
    const o1 = at(0);
    if (!o0 || !o1 || Math.hypot(o1[0] - o0[0], o1[1] - o0[1]) < 1) return;
    this.haze = hz;
    const [r, g, b] = rgbOf(land);
    const gr = ctx.createLinearGradient(o0[0], o0[1], o1[0], o1[1]);
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      gr.addColorStop(t, `rgba(${r},${g},${b},${+(t * t * (3 - 2 * t)).toFixed(3)})`);
    }
    // die Fläche am Boden: von 3 · HAZE.len vor dem Punkt bei H weit hinaus, quer weit nach beiden Seiten
    const W = 1e6;
    const P = [];
    for (const [u, v] of [[-3 * hz.len, -W], [W, -W], [W, W], [-3 * hz.len, W]]) P.push(hz.px + tx * u + tz * v, hz.pz + tz * u - tx * v);
    this.area(ctx, P, gr);
  }

  /** Wie dicht der Schleier am Wegende (drawHaze) am Punkt (gx, gz) des Bodens ist: 0 … 1. */
  hazeAlpha(gx, gz) {
    const h = this.haze;
    if (!h) return 0;
    const u = ((gx - h.px) * h.tx + (gz - h.pz) * h.tz + h.len) / h.len;
    const t = clamp(u, 0, 1);
    return t * t * (3 - 2 * t);
  }

  /** Bis zu dieser Bildzeile hinauf stehen Marken der Nahansicht (darüber Dunst am Horizont). */
  markTop() {
    return FOG_Y[1] - 20;
  }

  /** Dunst zum Horizont über allem, was auf dem Boden liegt (gleich in Karte und Nahansicht). */
  drawFog(ctx, w, theme) {
    const [r, g, b] = FOG[theme];
    const c = (a) => `rgba(${r},${g},${b},${a})`;
    const gr = ctx.createLinearGradient(0, FOG_Y[0], 0, FOG_Y[1]);
    // weich wie smoothstep
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      gr.addColorStop(t, c(+(1 - t * t * (3 - 2 * t)).toFixed(3)));
    }
    ctx.fillStyle = c(1);
    ctx.fillRect(0, 0, w, FOG_Y[0]);
    ctx.fillStyle = gr;
    ctx.fillRect(0, FOG_Y[0], w, FOG_Y[1] - FOG_Y[0]);
  }

  /**
   * Kartenlinie (Kartenkoordinaten) → Boden (Bezugs-Bildpunkte vor dem Auto). trail: in den eigenen Puffer des
   * gefahrenen Wegs (bis zu Tausende Punkte in jedem Bild; gilt bis zum nächsten Aufruf mit trail).
   */
  ground(P, trail = false) {
    const n = P.length / 2;
    if (trail && !(this.trailG && this.trailG.length >= n * 2)) this.trailG = new Float64Array(Math.ceil(n * 1.25) * 2);
    const G = trail ? this.trailG.subarray(0, n * 2) : new Float64Array(n * 2);
    const o = [0, 0];
    for (let i = 0; i < n; i++) {
      if (Number.isNaN(P[i * 2])) {
        G[i * 2] = G[i * 2 + 1] = NaN;
        continue;
      }
      this.tv.toGround(P[i * 2], P[i * 2 + 1], o);
      G[i * 2] = o[0];
      G[i * 2 + 1] = o[1];
    }
    return G;
  }
  /** Band auf dem Boden füllen (im Pfad der Leinwand selbst, ohne eigenen Path2D je Band). */
  band(ctx, G, hw, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ribbon(this.cam, G, hw, this.gz0, this.gz1, ctx);
    ctx.fill();
  }
  /**
   * Fläche auf dem Boden füllen: Vieleck G = [gx, gz, …] (Bezugs-Bildpunkte), auf die sichtbare Scheibe gz0 … gz1
   * zugeschnitten – ein Fluss liegt quer zur Fahrt, seine Ufer reichen vor und hinter den Bildrand.
   */
  area(ctx, G, color) {
    let poly = G;
    let len = G.length;
    for (let rand = 0; rand < 2; rand++) {
      const lim = rand ? this.gz1 : this.gz0;
      const sg = rand ? -1 : 1;
      const out = rand ? ECKEN1 : ECKEN0;
      const n = len / 2;
      let k = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const a = (poly[i * 2 + 1] - lim) * sg;
        const b = (poly[j * 2 + 1] - lim) * sg;
        if (a >= 0) {
          out[k++] = poly[i * 2];
          out[k++] = poly[i * 2 + 1];
        }
        if (a >= 0 !== b >= 0) {
          const t = a / (a - b);
          out[k++] = poly[i * 2] + (poly[j * 2] - poly[i * 2]) * t;
          out[k++] = lim;
        }
      }
      poly = out;
      len = k;
    }
    if (len < 6) return;
    const o = [0, 0, 0];
    ctx.beginPath();
    for (let i = 0; i < len; i += 2) {
      this.cam.project(poly[i], poly[i + 1], o);
      if (i) ctx.lineTo(o[0], o[1]);
      else ctx.moveTo(o[0], o[1]);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  /**
   * Wasser füllen (waterGround: Ufer D.near, D.far am Boden): mit seiner Blende (D.al, Deckkraft je Stützstelle;
   * RIVER_FADE) als Verlauf längs seiner Achse. Die Achse liegt am Boden gerade (Brücke, Arm) oder fast (Ort), im Bild
   * also auch; zwischen den Stützstellen der Blende ändert sich die Deckkraft im Bild gleichmäßig. Ein Vieleck, ein
   * Verlauf: keine Nähte. D.pieces: so in Stücken (bandGround).
   */
  waterFill(ctx, D, color) {
    if (D.pieces) {
      for (const pc of D.pieces) this.waterFill(ctx, pc, color);
      return;
    }
    const poly = UFER;
    let ecken = 0;
    for (const v of D.near) poly[ecken++] = v;
    for (let i = D.far.length - 2; i >= 0; i -= 2) {
      poly[ecken++] = D.far[i];
      poly[ecken++] = D.far[i + 1];
    }
    if (poly.length !== ecken) poly.length = ecken;
    const al = D.al;
    if (!al || !al.some((a) => a < 1)) {
      this.area(ctx, poly, color);
      return;
    }
    // längs einer Linie des Wassers am Boden (Achse oder ein Ufer: die, die am längsten im Bild liegt – liegt die Achse
    // schon unter dem Bildrand, ist ein breiter Fluss dort noch halb zu sehen), auf die sichtbare Scheibe zugeschnitten,
    // je Punkt mit seiner Deckkraft
    const n = al.length;
    const o = [0, 0, 0];
    // die beste Linie bisher in P (m Punkte: x, y, Deckkraft), die neue daneben in Q
    let P = ACHSE0;
    let Q = ACHSE1;
    let m = 0;
    let best = -Infinity;
    for (let side = 0; side < 3; side++) {
      const sg = side === 0 ? 0 : side === 1 ? -1 : 1;
      let k = 0;
      const add = (gx, gz, a) => {
        this.cam.project(gx, gz, o);
        if (!(o[2] > 0 && Number.isFinite(o[0]) && Number.isFinite(o[1]))) return;
        Q[k++] = o[0];
        Q[k++] = o[1];
        Q[k++] = a;
      };
      let px = 0;
      let pz = 0;
      for (let i = 0; i < n; i++) {
        const gx = (D.near[i * 2] + D.far[i * 2]) / 2 + ((D.far[i * 2] - D.near[i * 2]) / 2) * sg;
        const gz = (D.near[i * 2 + 1] + D.far[i * 2 + 1]) / 2 + ((D.far[i * 2 + 1] - D.near[i * 2 + 1]) / 2) * sg;
        if (i) {
          // wo die Strecke die Scheibe betritt und verlässt, der Reihe nach
          const t0 = (pz - this.gz0) * (gz - this.gz0) < 0 ? (this.gz0 - pz) / (gz - pz) : NaN;
          const t1 = (pz - this.gz1) * (gz - this.gz1) < 0 ? (this.gz1 - pz) / (gz - pz) : NaN;
          const a = t1 < t0 ? t1 : t0;
          const b = t1 < t0 ? t0 : t1;
          if (a === a) add(px + (gx - px) * a, pz + (gz - pz) * a, al[i - 1] + (al[i] - al[i - 1]) * a);
          if (b === b) add(px + (gx - px) * b, pz + (gz - pz) * b, al[i - 1] + (al[i] - al[i - 1]) * b);
        }
        if (gz >= this.gz0 && gz <= this.gz1) add(gx, gz, al[i]);
        px = gx;
        pz = gz;
      }
      const len = k >= 6 ? Math.hypot(Q[k - 3] - Q[0], Q[k - 2] - Q[1]) : -1;
      if (len > best) {
        best = len;
        m = k / 3;
        [P, Q] = [Q, P];
      }
    }
    if (!(best >= 1)) {
      // (so gut wie nichts davon im Bild: so deckend wie sein deckendster Punkt dort)
      let aMax = 0;
      for (let k = 0; k < m; k++) aMax = Math.max(aMax, P[k * 3 + 2]);
      if (m && aMax > 0) this.area(ctx, poly, rgbaOf(color, aMax));
      return;
    }
    const dx = P[(m - 1) * 3] - P[0];
    const dy = P[(m - 1) * 3 + 1] - P[1];
    const l2 = dx * dx + dy * dy;
    const gr = ctx.createLinearGradient(P[0], P[1], P[(m - 1) * 3], P[(m - 1) * 3 + 1]);
    let tPrev = 0;
    for (let k = 0; k < m; k++) {
      const t = Math.max(clamp(((P[k * 3] - P[0]) * dx + (P[k * 3 + 1] - P[1]) * dy) / l2, 0, 1), tPrev);
      gr.addColorStop(t, rgbaOf(color, P[k * 3 + 2]));
      tPrev = t;
    }
    this.area(ctx, poly, gr);
  }

  /** Die Karte auf dem Boden: statische Ebenen, gefahrener Weg, Route. mapOpt: Vorgaben für drawTilted (ohne fog). */
  drawMapGround(ctx, m, T, theme, hop, mapOpt) {
    let ok = false;
    if (this.tilt) {
      const [r, g, b] = FOG[theme];
      ok = this.painter.drawTilted(ctx, this.tv, { ...mapOpt, fog: [r / 255, g / 255, b / 255] });
      // WebGL verloren: ab dem nächsten Bild flach (dieses noch mit der flachen Karte unter schrägen Linien), bis es
      // wiederhergestellt ist
      if (!ok) {
        this.tilt = false;
        this.tiltGen = this.painter.warp?.gen;
      }
    }
    if (!ok) this.painter.drawRotated(ctx, this.view, 1);
    // gefahrener Weg (hinter dem Auto), dann die Route nach vorn
    if (m.trail.length >= 4) {
      const G = this.ground(m.trail, true);
      this.band(ctx, G, 4.5, T.drivenCase);
      this.band(ctx, G, 3, T.driven);
    }
    this.drawRoute(ctx, m, T, hop);
  }

  /** Aufrecht auf der Karte: Handlungsknopf, Namen und Schilder, Fahne. */
  drawMapMarks(ctx, m, ins, T, theme, w, h, hop, nav) {
    const tv = this.tv;
    const o = [0, 0, 0];
    const tags = this.tags;
    tags.length = 0;
    // ein Knopf nur ganz unter der Ansage (this.top), nie halb von ihr verdeckt
    const top = Math.max(FOG_Y[1] - 20, this.top + 19);
    const seen = (p) => {
      tv.toScreen(p.x, p.y, o);
      return o[2] > 0 && o[0] > -20 && o[0] < w + 20 && o[1] > top && o[1] < h + 20;
    };
    if (ins.turn === 'exit' && ins.node >= 0 && !hop && seen(m.nodeXY(ins.node))) tags.push(exitButton(ctx, o[0], o[1], T, upright(o[2]), tagOf(ins.head), false, w));
    // die nächste Ausfahrt, an der die Route vorbeiführt: blauer Knopf mit ihrem Namen
    const nx = ins.next;
    if (nx && !hop && nx.fork !== ins.fork && nx.fork.node !== ins.node && seen(m.nodeXY(nx.fork.node))) {
      tags.push(exitButton(ctx, o[0], o[1], T, upright(o[2]) * 0.9, nx.name, true, w));
    }
    let flagAt = null;
    if (m.route && m.trip.target >= 0) {
      const P = PLACE_BY_INDEX[m.trip.target];
      tv.toScreen(P.x, P.y, o);
      if (o[2] > 0 && o[0] > -40 && o[0] < w + 40 && o[1] > FOG_Y[1] - 10 && o[1] < h + 50) flagAt = [o[0], o[1], upright(o[2])];
    }
    // Erst die Ortsnamen und Schilder setzen. Flussnamen weichen ihnen und den Knöpfen aus.
    const avoid = this.drawLabels(ctx, m, T, w, h, flagAt, tags, nav.visited);
    for (const r of m.rivers) drawWaterLabel(ctx, tv, T, r, RIVER_NAME, avoid, top);
    if (flagAt) drawFlag(ctx, flagAt[0], flagAt[1], flagPop(m) * flagAt[2], theme === 'dark' ? '#e6e8eb' : '#1d1f22');
  }

  /**
   * Die Nahansicht auf dem Boden: Fahrbahnen mit ihren echten Querschnitten, Route, Orte – genau so, wie die Fahrt sie
   * der Welt vorgibt (closeScene in Fahrtmetern), längs der Linie des Adapters gebogen; q = Bildpunkte je Meter am
   * Auto. Liefert, was drawCloseMarks braucht.
   */
  drawCloseGround(ctx, m, ins, T, theme, w, h, q, line) {
    const trip = m.trip;
    const ahead = this.sceneAhead ?? Math.min(this.gz1 / q + 80, AHEAD_MAX);
    const sc = closeScene(trip, ahead, Math.min(-this.gz0 / q + 80, 3000), ins, undefined, this.farAhead ?? ahead);
    this.settle(sc, trip);
    const P = [0, 0];
    const cx = sc.carX;
    /**
     * Linienzug [d, X, …] der Szene, seitlich um dx Meter versetzt → Boden. Die Liste gilt bis zum nächsten Bild (sie
     * kommt aus this.listen und wird dort wieder benutzt), mit out: bis out das nächste Mal dran ist.
     */
    this.listenNr = 0;
    const G = (pts, dx = 0, upTo = Infinity, out = (this.listen[this.listenNr++] ??= [])) => {
      const n = pts.length / 2;
      let k = 0;
      for (let i = 0; i < n; i++) {
        const d = pts[i * 2];
        if (d > upTo) {
          if (i > 0) {
            const t = (upTo - pts[i * 2 - 2]) / (d - pts[i * 2 - 2]);
            curvePoint(line, upTo, pts[i * 2 - 1] + (pts[i * 2 + 1] - pts[i * 2 - 1]) * t + dx - cx, P);
            out[k++] = P[0] * q;
            out[k++] = P[1] * q;
          }
          break;
        }
        curvePoint(line, d, pts[i * 2 + 1] + dx - cx, P);
        out[k++] = P[0] * q;
        out[k++] = P[1] * q;
      }
      if (out.length !== k) out.length = k;
      return out;
    };
    const base = ctx.globalAlpha;
    // Grund: das Land unter dem Auto in der Farbe der Karte
    ctx.fillStyle = countryColor(trip.country, theme);
    ctx.fillRect(0, 0, w, h);
    // Orte: bebaute Fläche längs der Ortsdurchfahrt (von Ortsanfang bis Ortsende), darin die Straßen des Baukastens
    const band = Math.max(75 * q, 18);
    for (const t of sc.towns) {
      if (t.pts.length < 4) continue;
      const g = G(t.pts);
      const tf = base * (t.fade ?? 1);
      // weicher Rand: zwei blasse Säume, dann die Fläche mit feiner Kante
      ctx.globalAlpha = tf * 0.3;
      this.band(ctx, g, band * 1.45, T.town);
      ctx.globalAlpha = tf * 0.55;
      this.band(ctx, g, band * 1.2, T.town);
      ctx.globalAlpha = tf;
      this.band(ctx, g, band + 1.2, T.townEdge);
      this.band(ctx, g, band, T.town);
      for (const st of t.streets) this.band(ctx, G(st.pts), Math.max((st.w * q) / 2, 1.5), T.road);
      if (t.square) {
        const g2 = G([t.square.d, t.square.X]);
        const r = Math.max(t.square.r * q, 4);
        const o = this.cam.project(g2[0], g2[1], [0, 0, 0]);
        if (o[2] > 0) {
          ctx.fillStyle = T.road;
          ctx.beginPath();
          ctx.ellipse(o[0], o[1], r * o[2], r * o[2] * this.cam.c * o[2], 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = base;
    // Fahrbahnen mit echtem Querschnitt: erst alle Ränder, dann der Asphalt (die Autobahn obenauf), dann die Linien.
    // Ganz klein bleibt jede Straße mindestens so breit wie auf der Karte.
    const lo = -this.gz0 / q;
    const roads = sc.roads.map((r) => {
      const X = XS[r.kind] || XS.land;
      const ab = r.kind === 'ab';
      const minHw = ab ? 5.5 : 3.2;
      const real = ((X.b - X.a) / 2) * q;
      const hw = Math.max(real, minHw);
      const k = hw / real;
      const mid = (X.a + X.b) / 2;
      const g = G(r.pts, mid);
      return { r, ab, X, k, hw, g, a: (r.role === 'cur' || r.role === 'ahead' ? 1 : 0.8) * r.fade, ends: r.ends ? this.endFade(r, g) : null };
    });
    // Farbe einer Fahrbahn (an den Enden der Querstraßen weich ausgeblendet: endFade)
    const paint = (it, color) => (it.ends ? this.endPaint(ctx, it.ends, color) : color);
    // Flüsse der Orte: Wasser in der Farbe der Karte von Ufer zu Ufer, über der bebauten Fläche und unter allen
    // Fahrbahnen – die Ortsdurchfahrt läuft als Brücke darüber
    // ebenso das Wasser unter den Brücken der Landstraßen und Autobahnen (so weit, wie die Welt es zeigt, starr wie auf
    // einer Karte: waterGround)
    // – an der Brücke deckend, zu den Seiten weich ausgeblendet (RIVER_FADE)
    for (const wasser of [...sc.towns.map((t) => t.river), ...(sc.waters || [])]) {
      if (!wasser) continue;
      ctx.globalAlpha = base * (wasser.fade ?? 1);
      this.waterFill(ctx, this.waterGround(wasser, line, q, cx, roads, G), T.sea);
    }
    for (const it of roads) {
      ctx.globalAlpha = base * it.a;
      this.band(ctx, it.g, it.hw + 1.8, paint(it, it.ab ? T.hwyCase : T.roadCase));
    }
    // Reihenfolge: Straßen, Autobahn, dann was auf Brücken über ihr liegt (Querstraßen der Anschlussstellen, over)
    const layer = (it) => (it.r.over ? 2 : it.ab ? 1 : 0);
    for (const ly of [0, 1, 2]) {
      for (const it of roads) {
        const ab = it.ab;
        if (layer(it) !== ly) continue;
        if (ly === 2) {
          ctx.globalAlpha = base * it.a;
          this.band(ctx, it.g, it.hw + 1.8, paint(it, ab ? T.hwyCase : T.roadCase));
        }
        ctx.globalAlpha = base * it.a;
        this.band(ctx, it.g, it.hw, paint(it, ab ? T.hwy : T.road));
        // Mittelstreifen der Autobahn (nur wenn breit genug, um als Spalt zu lesen)
        if (it.k <= 1.01 && !it.r.noLines) {
          for (const [a, b] of it.X.gaps) if ((b - a) * q >= 1.2) this.band(ctx, G(it.r.pts, (a + b) / 2), ((b - a) / 2) * q, T.hwyCase);
        }
      }
    }
    // Leit- und Randlinien, wo die Spuren breit genug sind (Striche fest an der Straße, sie ziehen vorbei)
    if (q >= 0.75) {
      const lineCol = theme === 'dark' ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.92)';
      const lineDark = theme === 'dark' ? 'rgba(255,255,255,0.3)' : 'rgba(150,140,125,0.55)';
      const s0 = trip.s;
      for (const it of roads) {
        if (it.k > 1.01 || it.r.noLines) continue;
        ctx.globalAlpha = base * it.a * clamp((q - 0.75) / 0.3, 0, 1);
        const pts = it.r.pts;
        const d0 = Math.max(pts[0], -lo);
        const d1 = Math.min(pts[pts.length - 2], this.gz1 / q);
        ctx.beginPath();
        for (const [x, lw, dash, per] of it.X.lines) {
          const hw = Math.max((lw / 2) * q, 0.55);
          if (!dash) {
            ribbon(this.cam, G(pts, x), hw, this.gz0, this.gz1, ctx, false);
            continue;
          }
          // Striche: Weltmeter s mit (s mod Periode) < Strich
          const first = Math.floor((s0 + d0) / per) * per - s0;
          for (let a = first; a < d1; a += per) {
            const da = Math.max(a, d0);
            const db = Math.min(a + dash, d1);
            if (db <= da) continue;
            const xa = xAt(pts, da);
            const xb = xAt(pts, db);
            if (Number.isNaN(xa) || Number.isNaN(xb)) continue;
            STRICH[0] = da;
            STRICH[1] = xa;
            STRICH[2] = (da + db) / 2;
            STRICH[3] = (xa + xb) / 2;
            STRICH[4] = db;
            STRICH[5] = xb;
            ribbon(this.cam, G(STRICH, x, Infinity, STRICH_G), hw, this.gz0, this.gz1, ctx, false);
          }
        }
        ctx.fillStyle = it.ab ? lineCol : lineDark;
        ctx.fill();
      }
    }
    ctx.globalAlpha = base;
    // gefahrener Weg und Route (nach einem neuen Ziel wächst sie vom Auto aus nach vorn); eine Spur breit, wo es geht
    const wRt = clamp(1.9 * q, 4.8, 6);
    if (sc.trail.length >= 4) {
      const g = G(sc.trail);
      this.band(ctx, g, wRt + 1.5, T.drivenCase);
      this.band(ctx, g, wRt, T.driven);
    }
    if (sc.route.length >= 4) {
      const reach = m.reroute < 1.2 ? ahead * ease(clamp(m.reroute / 1.2, 0, 1)) : Infinity;
      const g = G(sc.route, 0, reach);
      this.band(ctx, g, wRt + 6, T.routeGlow);
      this.band(ctx, g, wRt + 2, T.routeCase);
      this.band(ctx, g, wRt, T.route);
    }
    for (const wk of sc.works || []) {
      ctx.globalAlpha = base * (wk.fade ?? 1);
      this.drawWorks(ctx, wk, G, wRt + 2);
    }
    ctx.globalAlpha = base;
    return { sc, G, q, roads };
  }

  /**
   * Marken mit Schlüssel (mk.key) und Baustellen der Szene kommen und gehen über SETTLE Sekunden, statt mit dem Zustand
   * des Spiels auf einen Schlag: Was neu ist, blendet ein; was fehlt, bleibt als Geist an seinem Ort auf der Straße
   * und blendet aus (closeScene ist ohne Gedächtnis und weiß nur, was jetzt gilt). Ändert die Szene selbst die Blende
   * (Dunst, Wegende, verlassener Zweig), gilt das weiter wie bisher.
   */
  settle(sc, trip) {
    // (nur vom letzten Bild: nach der Übersicht, einer neuen Fahrt oder einem Sprung beginnt alles neu)
    const old = this.settled;
    const was = old && old.trip === trip && this.t - old.t < 0.6 && Math.abs(trip.s - old.s) <= 150 ? old : null;
    const ds = was ? trip.s - was.s : 0;
    const step = (this.dt ?? 1 / 15) / SETTLE;
    const next = new Map();
    const keep = (k, o) => {
      const a = Math.min(1, (was?.items.get(k)?.a ?? 0) + step);
      next.set(k, { a, o, fade: o.fade ?? 1 });
      o.fade = (o.fade ?? 1) * a;
    };
    for (const mk of sc.marks) if (mk.key !== undefined) keep('m' + mk.type + ':' + mk.key, mk);
    for (const w of sc.works) keep('w' + w.key, w);
    if (was) {
      const shift = (pts) => pts.map((v, i) => (i % 2 ? v : v - ds));
      for (const [k, e] of was.items) {
        if (next.has(k)) continue;
        const a = e.a - step;
        if (!(a > 0)) continue;
        const o = k[0] === 'm' ? { ...e.o, d: e.o.d - ds } : { ...e.o, s0: e.o.s0 - ds, left: shift(e.o.left), gl: shift(e.o.gl), gr: shift(e.o.gr), right: shift(e.o.right) };
        next.set(k, { a, o, fade: e.fade });
        o.fade = e.fade * a;
        (k[0] === 'm' ? sc.marks : sc.works).push(o);
      }
    }
    this.settled = { trip, s: trip.s, t: this.t, items: next };
  }

  /**
   * Die Blende an den Enden einer Querstraße (closeScene ends, Meter längs des Strangs am Anfang und am Ende): als
   * Verlauf im Bild längs des Strangs (er ist gerade: quer zur Fahrt an einer Stelle d), mit Stützstellen in Metern,
   * damit die Tiefe ihn nicht verzieht. g: der Strang am Boden (Bezugs-Bildpunkte). Liefert {x0, y0, x1, y1, stops:
   * [[t, Deckkraft], …]} oder null (nicht im Bild, oder zu kurz).
   */
  endFade(r, g) {
    const pts = r.pts;
    const n = pts.length / 2;
    if (n < 2 || g.length !== pts.length) return null;
    const arc = [0];
    for (let i = 1; i < n; i++) arc.push(arc[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]));
    const L = arc[n - 1];
    const [e0, e1] = r.ends;
    if (!(L > e0 + e1 + 1)) return null;
    const o = [0, 0, 0];
    const at = (a) => {
      let i = 1;
      while (i < n - 1 && arc[i] < a) i++;
      const f = clamp((a - arc[i - 1]) / Math.max(arc[i] - arc[i - 1], 1e-9), 0, 1);
      this.cam.project(g[i * 2 - 2] + (g[i * 2] - g[i * 2 - 2]) * f, g[i * 2 - 1] + (g[i * 2 + 1] - g[i * 2 - 1]) * f, o);
      return o[2] > 0 && Number.isFinite(o[0]) && Number.isFinite(o[1]) ? [o[0], o[1]] : null;
    };
    const A = at(0);
    const B = at(L);
    if (!A || !B) return null;
    const dx = B[0] - A[0];
    const dy = B[1] - A[1];
    const l2 = dx * dx + dy * dy;
    if (!(l2 > 4)) return null;
    const stops = [];
    const add = (a, al) => {
      const p = at(a);
      if (p) stops.push([clamp(((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / l2, 0, 1), al]);
    };
    const sm = (t) => t * t * (3 - 2 * t);
    for (let k = 0; k <= 4; k++) add((e0 * k) / 4, sm(k / 4));
    for (let k = 4; k >= 0; k--) add(L - (e1 * k) / 4, sm(k / 4));
    stops.sort((p, q) => p[0] - q[0]);
    return { x0: A[0], y0: A[1], x1: B[0], y1: B[1], stops };
  }

  /** Füllung mit der Blende eines Strangs (endFade) in der Farbe color ('#rrggbb'). */
  endPaint(ctx, E, color) {
    const gr = ctx.createLinearGradient(E.x0, E.y0, E.x1, E.y1);
    let t0 = 0;
    for (const [t, a] of E.stops) {
      t0 = Math.max(t, t0);
      gr.addColorStop(t0, rgbaOf(color, a));
    }
    return gr;
  }

  /**
   * Die Baustelle neben der Route (Besitzer, 16.12.2026: „Bitte zeichne auch die Baustellen im Navi ein“): Die Route
   * führt durch die Gasse (roadahead.js), und wo Spuren gesperrt sind, läuft außen an ihr ein rot-weißer Streifen wie die
   * Baken, Feld für Feld fest an der Straße (WORKS.block Meter, sie ziehen vorbei) – links mit der Verengung wachsend
   * und am Ende schwindend, rechts, wo die Gasse nach links schwenkt. Die Lage quer zur Straße nimmt er von der Gasse
   * (ihre Mitte ist die Route, ihr Rand zeigt nach außen), die Breite in Bildpunkten (WORKS): Die Route bleibt frei.
   * rt: halbe Breite der Route samt Saum.
   */
  drawWorks(ctx, wk, G, rt) {
    const n = wk.u.length;
    const L = G(wk.gl);
    const R = G(wk.gr);
    if (L.length < n * 2 || R.length < n * 2) return;
    // Mitte der Gasse und Richtung nach links (Bodenpunkte); dort, wo sie schmal ist, die Richtung des Nachbarn
    const C = new Float64Array(n * 2);
    const N = new Float64Array(n * 2);
    for (let i = 0; i < n; i++) {
      C[i * 2] = (L[i * 2] + R[i * 2]) / 2;
      C[i * 2 + 1] = (L[i * 2 + 1] + R[i * 2 + 1]) / 2;
      const nx = L[i * 2] - R[i * 2];
      const ny = L[i * 2 + 1] - R[i * 2 + 1];
      const l = Math.hypot(nx, ny);
      if (l > 1e-6) {
        N[i * 2] = nx / l;
        N[i * 2 + 1] = ny / l;
      } else if (i > 0) {
        N[i * 2] = N[i * 2 - 2];
        N[i * 2 + 1] = N[i * 2 - 1];
      }
    }
    const a0 = rt + WORKS.gap;
    // gesperrt (Meter quer zur Straße) → Anteil der vollen Breite, weich
    const part = (m) => {
      const t = clamp((m - WORKS.thin) / (BAU.by - WORKS.thin), 0, 1);
      return t * t * (3 - 2 * t);
    };
    for (const [sg, shut] of [[1, (i) => wk.gl[i * 2 + 1] - wk.left[i * 2 + 1]], [-1, (i) => wk.right[i * 2 + 1] - wk.gr[i * 2 + 1]]]) {
      const f = new Float64Array(n);
      let any = false;
      for (let i = 0; i < n; i++) any = (f[i] = part(shut(i))) > 0 || any;
      if (!any) continue;
      const at = (i, o, out) => {
        out.push(C[i * 2] + N[i * 2] * o * sg, C[i * 2 + 1] + N[i * 2 + 1] * o * sg);
      };
      // Saum: je zusammenhängendem Stück ein Vieleck (halb durchsichtig, ohne Nähte), dann die Felder darüber
      for (let i = 0; i + 1 < n; ) {
        if (f[i] <= 0 && f[i + 1] <= 0) {
          i++;
          continue;
        }
        let j = i + 1;
        while (j + 1 < n && (f[j] > 0 || f[j + 1] > 0)) j++;
        const poly = [];
        for (let k = i; k <= j; k++) at(k, f[k] > 0 ? a0 - 0.7 : a0, poly);
        for (let k = j; k >= i; k--) at(k, a0 + (f[k] > 0 ? WORKS.w * f[k] + 0.7 : 0), poly);
        this.area(ctx, poly, WORKS.edge);
        i = j;
      }
      for (let i = 0; i + 1 < n; i++) {
        if (f[i] <= 0 && f[i + 1] <= 0) continue;
        const quad = [];
        at(i, a0, quad);
        at(i + 1, a0, quad);
        at(i + 1, a0 + WORKS.w * f[i + 1], quad);
        at(i, a0 + WORKS.w * f[i], quad);
        const red = Math.floor((wk.u[i] + 0.5) / WORKS.block) % 2 === 0;
        this.area(ctx, quad, red ? BAU_ROT : WORKS.white);
      }
    }
  }

  /**
   * Das Wasser einer Brücke auf dem Boden der Nahansicht (Besitzer, 16.12.2026, zu Aisch und Regnitz in der Kurve vor
   * Erlangen: „Auch hier sind seltsame blaue Striche“): Die Nahansicht biegt alles längs der Linie der Straße (curvePoint,
   * wie die Welt, curve.js). Weit neben der Straße dehnt das einen Fluss, der sie schräg kreuzt, auf der Außenseite der
   * Kurve und staucht ihn innen bis zur Spitze – im Navi lagen Keile über dem Land. Hier liegt er starr wie auf einer
   * Karte: gerade und überall gleich breit, an der Kreuzung genau dort, wo die Biegung ihn hinlegt (ihre Ableitung an
   * der Brücke), so weit, wie die Welt ihn zeigt (riverOutline), und vor jeder anderen Fahrbahn im Bild endet er rund wie
   * die Welt vor einer fremden Straße (RIVER_CLIP) – auch vor der eigenen, wenn sie sich in einer engen Kurve zu ihm
   * zurückbiegt. Ohne Brücke (Fluss eines Orts: dessen Ortsdurchfahrt ist gerade) gilt die Biegung. Gezeichnet wird
   * davon nur, was die Blende zeigt (RIVER_FADE, fadeCut: an der Brücke deckend, zu den Seiten weich aus). Liefert und
   * merkt sich am Wasser (drawn, für waterFill und drawRiverNames) { near, far: Ufer am Boden, X, hs, al: Deckkraft je
   * Stützstelle, fade, ext: Blende und Reichweite je Seite }.
   */
  waterGround(wt, line, q, cx, roads, G) {
    if (wt.part) {
      wt.drawn = this.bandGround(wt, G);
      return wt.drawn;
    }
    if (!wt.lin || !wt.br) {
      if (wt.X && wt.hs && wt.X.length >= 2) {
        // quer zur Straße (Fluss eines Orts): mit Blende (RIVER_FADE), die Ufer zwischen den Stützstellen geteilt
        const C = fadeCut(wt.X, wt.hs, Math.max(...wt.hs));
        const part = (P) => {
          const out = [];
          for (const [i, f] of C.at) {
            const j = Math.min(i + 1, wt.X.length - 1);
            out.push(P[i * 2] + (P[j * 2] - P[i * 2]) * f, P[i * 2 + 1] + (P[j * 2 + 1] - P[i * 2 + 1]) * f);
          }
          return out;
        };
        wt.drawn = { near: G(part(wt.near)), far: G(part(wt.far)), X: C.X, hs: C.hs, al: C.al, fade: C.fade, ext: C.ext };
        return wt.drawn;
      }
      wt.drawn = { near: G(wt.near), far: G(wt.far), X: wt.X || null, hs: wt.hs || null };
      return wt.drawn;
    }
    const [d0, l0, ddX, dlX, ddD, dlD] = wt.lin;
    const P0 = curvePoint(line, d0, l0 - cx, [0, 0]);
    const a = curvePoint(line, d0 + 1, l0 - cx, [0, 0]);
    const b = curvePoint(line, d0 - 1, l0 - cx, [0, 0]);
    const c = curvePoint(line, d0, l0 + 1 - cx, [0, 0]);
    const e = curvePoint(line, d0, l0 - 1 - cx, [0, 0]);
    const Jd = [(a[0] - b[0]) / 2, (a[1] - b[1]) / 2];
    const JX = [(c[0] - e[0]) / 2, (c[1] - e[1]) / 2];
    // Fluss (X längs, D quer, Meter) → Boden (Meter): P0 + mX·X + mD·D
    const mX = [Jd[0] * ddX + JX[0] * dlX, Jd[1] * ddX + JX[1] * dlX];
    const mD = [Jd[0] * ddD + JX[0] * dlD, Jd[1] * ddD + JX[1] * dlD];
    const det = mX[0] * mD[1] - mD[0] * mX[1];
    const br = wt.br;
    const reach = [wt.reach[0], wt.reach[1], wt.reach[2]];
    if (Math.abs(det) > 1e-6) {
      // andere Fahrbahnen im Band des Flusses: Wo die erste beginnt, endet er je Seite RIVER_CLIP.gap davor, an der
      // letzten Stützstelle der Welt davor, mindestens aber unter den Kappen der Brücke hervor (bridgeplan.js stationOf,
      // wie bridges.js update); ohne Welt (Prüfstände) ohne Kappen
      const zone = br.half / Math.max(Math.abs(br.cos), 0.2) + RIVER_CLIP.zone;
      const capX = reach[2] ?? 0;
      for (const it of roads) {
        const g = it.g;
        const pts = it.r.pts;
        const own = it.r === wt.road;
        const wM = (it.hw + 1.8) / q + br.half;
        let pX = NaN;
        let pD = NaN;
        for (let i = 0; i + 1 < g.length; i += 2) {
          const gx = g[i] / q - P0[0];
          const gz = g[i + 1] / q - P0[1];
          const X = (gx * mD[1] - gz * mD[0]) / det;
          const D = (mX[0] * gz - mX[1] * gx) / det;
          // (die eigene Fahrbahn an der Brücke selbst kreuzt ihn ja: jede ihrer Strecken, die dort liegt – eine gerade
          // Strecke kreuzt ihn nur einmal, auch wenn sie lang ist)
          const skip = own && i > 0 && Math.min(pts[i - 2], pts[i]) < d0 + zone && Math.max(pts[i - 2], pts[i]) > d0 - zone;
          if (!skip && Number.isFinite(pX) && Number.isFinite(X)) {
            // das Stück der Strecke von (pX, pD) nach (X, D), das im Band |D| < wM liegt: seine Lage längs X
            let t0 = 0;
            let t1 = 1;
            const dD = D - pD;
            if (Math.abs(dD) < 1e-9) {
              if (Math.abs(pD) >= wM) t1 = -1;
            } else {
              const ta = (-wM - pD) / dD;
              const tb = (wM - pD) / dD;
              t0 = Math.max(t0, Math.min(ta, tb));
              t1 = Math.min(t1, Math.max(ta, tb));
            }
            if (t1 >= t0) {
              for (const t of [t0, t1]) {
                const Xh = pX + (X - pX) * t;
                const side = Xh > 0 ? 1 : 0;
                reach[side] = Math.min(reach[side], STATIONS[stationOf(Math.abs(Xh) - RIVER_CLIP.gap, capX)]);
              }
            }
          }
          pX = X;
          pD = D;
        }
      }
    }
    // so weit, wie die Welt es zeigt, davon an der Brücke deckend und zu den Seiten weich ausgeblendet (RIVER_FADE)
    const XH = riverOutline(br, reach);
    const X0 = [];
    const hs0 = [];
    for (let i = 0; i < XH.length; i += 2) {
      X0.push(XH[i]);
      hs0.push(XH[i + 1]);
    }
    const C = fadeCut(X0, hs0, br.half);
    const near = [];
    const far = [];
    for (let i = 0; i < C.X.length; i++) {
      const x = C.X[i];
      const h = C.hs[i];
      near.push((P0[0] + mX[0] * x - mD[0] * h) * q, (P0[1] + mX[1] * x - mD[1] * h) * q);
      far.push((P0[0] + mX[0] * x + mD[0] * h) * q, (P0[1] + mX[1] * x + mD[1] * h) * q);
    }
    wt.drawn = { near, far, X: C.X, hs: C.hs, al: C.al, fade: C.fade, ext: C.ext };
    return wt.drawn;
  }

  /**
   * Ein Fluss neben der Straße (bandplan.js, roadahead.js closeScene) auf dem Boden der Nahansicht: die Strecke an ihr
   * und die Bögen deckend, die Arme weg von ihr mit derselben Blende wie das Wasser einer Brücke (RIVER_FADE: vorher
   * liefen sie als dünne Striche bis in den Dunst oder hörten vor einer fremden Straße im Feld auf). Gezeichnet in Stücken
   * (das Deckende, je Arm seine Blende ab ein paar Metern vor ihrem Anfang: Die Stücke überlappen dort, wo beide decken –
   * keine Naht). Liefert { near, far: Ufer am Boden (so weit gezeichnet), pieces: [{ near, far, al }], arms: je Arm
   * { st: Meter von der Straße, al: Deckkraft } (für Prüfstände) }.
   */
  bandGround(wt, G) {
    const n = wt.part.length;
    const pt = (P, i) => [P[i * 2], P[i * 2 + 1]];
    const lerp2 = (u, v, f) => [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f];
    // je Arm seine Punkte von der Straße nach außen [Meter, Ufer nah, Ufer fern], geschnitten an seiner Blende
    const arms = [0, 2].map((part, k) => {
      const L = [];
      for (let i = 0; i < n; i++) if (wt.part[i] === part) L.push([wt.st[i], pt(wt.near, i), pt(wt.far, i)]);
      if (part === 0) L.reverse();
      if (L.length < 2) return { L, fade: null };
      const fade = riverFade(Math.min(wt.ext[k], L[L.length - 1][0]), wt.half);
      const [a, b] = fade;
      const at = (x) => {
        let j = 1;
        while (j < L.length - 1 && L[j][0] < x) j++;
        const f = L[j][0] > L[j - 1][0] ? clamp((x - L[j - 1][0]) / (L[j][0] - L[j - 1][0]), 0, 1) : 0;
        return [x, lerp2(L[j - 1][1], L[j][1], f), lerp2(L[j - 1][2], L[j][2], f)];
      };
      const want = L.map((p) => p[0]).filter((x) => x <= b);
      const lap = Math.max(a - BAND_LAP, 0);
      want.push(lap);
      for (let i = 0; i <= RIVER_FADE.steps; i++) want.push(a + ((b - a) * i) / RIVER_FADE.steps);
      want.sort((p, q) => p - q);
      const C = [];
      for (const x of want) if (!C.length || x - C[C.length - 1][0] > 1e-6) C.push(at(x));
      return { L: C, fade, lap };
    });
    const flat = (list, k) => {
      const out = [];
      for (const p of list) out.push(p[k][0], p[k][1]);
      return out;
    };
    // das Deckende: Arm vorn von seinem Blendenanfang zur Straße, die Strecke an ihr, Arm hinten bis zum Blendenanfang
    const opaque = (A, rev) => {
      const list = A.fade ? A.L.filter((p) => p[0] <= A.fade[0] + 1e-6) : A.L;
      return rev ? list.slice().reverse() : list;
    };
    const core = [];
    for (let i = 0; i < n; i++) if (wt.part[i] === 1) core.push([0, pt(wt.near, i), pt(wt.far, i)]);
    const body = [...opaque(arms[0], true), ...core, ...opaque(arms[1], false)];
    const pieces = [{ near: G(flat(body, 1)), far: G(flat(body, 2)) }];
    const out = [];
    for (const A of arms) {
      if (!A.fade) {
        out.push(null);
        continue;
      }
      const list = A.L.filter((p) => p[0] >= A.lap - 1e-6);
      const al = list.map((p) => fadeAlpha(p[0], A.fade));
      pieces.push({ near: G(flat(list, 1)), far: G(flat(list, 2)), al });
      out.push({ st: A.L.map((p) => p[0]), al: A.L.map((p) => fadeAlpha(p[0], A.fade)), fade: A.fade });
    }
    // die Ufer im Ganzen, so weit gezeichnet
    const whole = [...arms[0].L.slice().reverse(), ...core, ...arms[1].L];
    return { near: G(flat(whole, 1)), far: G(flat(whole, 2)), X: null, hs: null, pieces, arms: out };
  }

  /**
   * Aufrecht in der Nahansicht: Ortsnamen am Ortsanfang, Terminal, angesagte Ausfahrt, Zielpunkt, Halt des Ladestopps,
   * dazu die Zeichen am Straßenrand (drawPois). Was diese Marken belegen, merkt sich taken (Bildrechtecke).
   */
  drawCloseMarks(ctx, m, T, theme, w, h, close) {
    const { sc, G, q } = close;
    const band = Math.max(75 * q, 18);
    const o = [0, 0, 0];
    const taken = [];
    // (je Rechteck die Art der Marke, für Prüfstände)
    const take = (type, r) => {
      r.type = type;
      taken.push(r);
    };
    const pois = [];
    const rivers = [];
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const top = this.markTop();
    const a0 = ctx.globalAlpha;
    for (const mk of sc.marks) {
      // (für Prüfstände: wie deutlich sie gezeichnet wurde, 0 … 1)
      mk.shown = 0;
      // (was gerade erst erscheint, blendet ein: closeScene fade)
      const fa0 = mk.fade ?? 1;
      if (!(fa0 > 0.02)) continue;
      const g = G([mk.d, mk.X]);
      if (g.length < 2) continue;
      // unter dem Schleier am Wegende blendet sie aus wie im Dunst am Horizont (bei halbem Schleier ist sie weg)
      let fa = fa0 * clamp((0.5 - this.hazeAlpha(g[0], g[1])) / 0.5, 0, 1);
      if (!(fa > 0.02)) continue;
      this.cam.project(g[0], g[1], o);
      if (!(o[2] > 0) || o[1] < top - MARK_OUT / 3 || o[1] > h + 30 || o[0] < -60 || o[0] > w + 60) continue;
      // aus dem Dunst am Horizont kommend: weich bis zu seinem klaren Rand (FOG_Y), statt an ihrer obersten Zeile auf
      // einen Schlag; ebenso unten und an den Seiten auf den letzten MARK_OUT Bildpunkten, bevor ihr Punkt das Bild
      // verlässt (ein Name oder Zeichen steht neben seinem Punkt und war sonst noch zu sehen, als es ging)
      fa *= smooth01((o[1] - top + MARK_OUT / 3) / (FOG_Y[1] - top + MARK_OUT / 3)) * smooth01((h + 30 - o[1]) / MARK_OUT);
      fa *= smooth01((o[0] + 60) / MARK_OUT) * smooth01((w + 60 - o[0]) / MARK_OUT);
      if (!(fa > 0.02)) continue;
      mk.shown = fa;
      ctx.globalAlpha = a0 * fa;
      const k = upright(o[2]);
      if (POI_COLOR[mk.type]) {
        // die Seite der Straße: Bildrichtung der Querachse dort (+X, in Linksverkehr gespiegelt wie die Straße)
        const gr = G([mk.d, mk.Xr, mk.d, mk.Xr + 10]);
        const a = this.cam.project(gr[0], gr[1], [0, 0, 0]);
        const b = this.cam.project(gr[2], gr[3], [0, 0, 0]);
        let nx = b[0] - a[0];
        let ny = b[1] - a[1];
        const nl = Math.hypot(nx, ny);
        if (!(nl > 1e-6) || !(a[2] > 0) || !(b[2] > 0)) {
          nx = 1;
          ny = 0;
        } else {
          nx /= nl;
          ny /= nl;
        }
        const dX = mk.X - mk.Xr;
        const sgn = Math.abs(dX) > 0.5 ? Math.sign(dX) : mk.type === 'brunnen' ? -1 : 1;
        // du: so weit liegt der Punkt außen neben der Mitte der Straße; clr: so weit bleibt das Zeichen von ihr weg
        const du = a[2] > 0 ? ((o[0] - a[0]) * nx + (o[1] - a[1]) * ny) * sgn : 0;
        pois.push({ mk, ax: o[0], ay: o[1], k, ux: nx * sgn, uy: ny * sgn, du, clr: POI.clear * o[2] + 2, fade: fa });
        continue;
      }
      if (mk.type === 'town') {
        // Name links der Straße, wo das Ortsschild steht (nicht unter Ansage und Karten)
        const name = places[mk.place].name;
        const y = clamp(o[1], FOG_Y[1] + 20, h - GOAL.h - GOAL.gap - 20);
        // je weiter er von seinem Punkt weg geschoben ist, desto blasser (bei 120 Bildpunkten weg)
        const fy = smooth01((120 - Math.abs(y - o[1])) / 40);
        if (!(fy > 0.02)) {
          mk.shown = 0;
          continue;
        }
        mk.shown = fa * fy;
        ctx.globalAlpha = a0 * fa * fy;
        const fs = Math.round(21 * k);
        ctx.font = `700 ${fs}px ${FONT}`;
        ctx.textAlign = 'right';
        const x = o[0] - band * o[2] - 10;
        ctx.strokeStyle = T.halo;
        ctx.lineWidth = 5;
        ctx.strokeText(name, x, y);
        ctx.fillStyle = T.text;
        ctx.fillText(name, x, y);
        take('town', [x - ctx.measureText(name).width - 3, y - fs * 0.62, x + 3, y + fs * 0.62]);
      } else if (mk.type === 'term' || mk.type === 'park') {
        ctx.save();
        ctx.translate(o[0], o[1]);
        ctx.scale(k, k);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        if (mk.type === 'term') {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = T.routeCase;
          ctx.fill();
          ctx.stroke();
          drawTransitShape(ctx, mk.transit, 0, 0, 0.85, TRANSIT_COLOR[mk.transit] || '#4d86c6');
        } else {
          // Halt des Ladestopps: grüner Kreis mit Stecker
          ctx.fillStyle = '#2f8f4e';
          ctx.strokeStyle = '#ffffff';
          ctx.fill();
          ctx.stroke();
          drawTurnIcon(ctx, 'stop', 0, 0, 26, '#ffffff');
        }
        ctx.restore();
        take(mk.type, [o[0] - 22 * k, o[1] - 22 * k, o[0] + 22 * k, o[1] + 22 * k]);
      } else if (mk.type === 'bau') {
        // das Warnzeichen am Beginn der Verengung, auf der Route wie die Hinweise in Navis; vor dem Auto blendet es aus
        const fb = clamp((mk.d - WORKS.fade) / 60, 0, 1);
        if (!(fb > 0)) continue;
        const hgt = WORKS.sign * k;
        const y = o[1] - hgt * 0.3;
        ctx.save();
        ctx.globalAlpha *= fb;
        drawBaustelle(ctx, o[0], y, hgt);
        ctx.restore();
        take('bau', [o[0] - hgt * 0.55, y - hgt * 0.62, o[0] + hgt * 0.55, y + hgt * 0.4]);
      } else if (mk.type === 'river' && mk.water) rivers.push({ mk, k, fade: fa });
      else if (mk.type === 'river') {
        // Name eines Flusses neben der Straße auf dem Wasser
        const size = Math.round(RIVER_NAME.close * k);
        drawRiverName(ctx, mk.name, o[0], o[1], 0, size, T.seaText, T.sea);
        ctx.font = `italic 600 ${size}px ${FONT}`;
        const hw = ctx.measureText(mk.name).width / 2 + 3;
        take('river', [o[0] - hw, o[1] - size * 0.65, o[0] + hw, o[1] + size * 0.65]);
      } else if (mk.type === 'exit') take('exit', exitButton(ctx, o[0], o[1], T, k, tagOf(mk.name), false, w));
      else if (mk.type === 'pin') {
        const fk = flagPop(m) * k;
        drawFlag(ctx, o[0], o[1], fk, theme === 'dark' ? '#e6e8eb' : '#1d1f22');
        take('pin', [o[0] - 7 * fk, o[1] - 38 * fk, o[0] + 24 * fk, o[1] + 3 * fk]);
      }
    }
    ctx.globalAlpha = a0;
    this.drawRiverNames(ctx, rivers, close, T, countryColor(m.trip.country, theme), w, h, taken);
    this.taken = taken;
    this.drawPois(ctx, pois, taken, w, h);
    ctx.textAlign = 'left';
  }

  /**
   * Namen der Flüsse unter den Brücken und in den Orten (Besitzer, 16.12.2026, zu Wetter, Nidda und Nidder an der A45:
   * „Diese blauen Striche sehen seltsam aus“ – die Namen standen an einer festen Stelle 62 m rechts der Straße, oft am
   * abgeschnittenen Ende des Wassers oder schon daneben): längs des Wassers wie auf der Karte, auf der Seite der Straße,
   * auf der es weiter in voller Breite reicht (sonst auf der anderen), so nah an der Straße, wie es geht, mit Luft zu
   * jeder Fahrbahn und zu allen Marken, ganz im Bild, nie über das runde Ende hinaus und nur, wo das Wasser deckend ist
   * (RIVER_FADE; Besitzer, 17.12.2026: der Name im deckenden Teil). Ist das Wasser breiter als die
   * Schrift, steht der Name darin (Rand in Wasserfarbe), sonst unterbricht er das schmale Band (Rand in der Farbe des
   * Lands). Ohne Platz kein Name. this.riverLabels: was gezeichnet wurde (für Prüfstände).
   */
  drawRiverNames(ctx, list, close, T, land, w, h, taken) {
    const out = (this.riverLabels = []);
    if (!list.length) return;
    const L = RIVER_LABEL;
    const o = [0, 0, 0];
    const yTop = Math.max(this.top + 2, this.markTop() - 10);
    const yBot = h - GOAL.h - GOAL.gap - 4;
    const cy = h * this.carY;
    const car = [w / 2 - 30, cy - 28, w / 2 + 30, cy + 24];
    // die Fahrbahnen im Bild: Strecken mit halber Breite (samt Rand)
    const segs = this.segs;
    let ns = 0;
    for (const it of close.roads || []) ns = streckenImBild(this.cam, it.g, it.hw + 1.8, segs, ns);
    const clearOfRoads = (ax, ay, bx, by, rad) => {
      for (let i = 0; i < ns; i += 5) {
        if (segNah(ax, ay, bx, by, segs[i], segs[i + 1], segs[i + 2], segs[i + 3], rad + segs[i + 4] + L.road)) return false;
      }
      return true;
    };
    // (Zahlen statt Listen: Für jeden Namen probiert die Schleife unten je Bild viele Plätze durch)
    const trifft = (x0, y0, x1, y1, b) => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1];
    const belegt = (x0, y0, x1, y1) => {
      for (const b of taken) if (trifft(x0, y0, x1, y1, b)) return true;
      return trifft(x0, y0, x1, y1, car);
    };
    for (const { mk, k, fade } of list) {
      const dr = mk.water.drawn;
      if (!dr || !dr.X || !dr.hs) continue;
      const wt = dr;
      const n = wt.X.length;
      // Achse des Wassers im Bild (Mitte zwischen den Ufern) und seine Breite dort, je Stützstelle
      const ax = new Float64Array(n);
      const ay = new Float64Array(n);
      const th = new Float64Array(n);
      const gn = dr.near;
      const gf = dr.far;
      for (let i = 0; i < n; i++) {
        this.cam.project(gn[i * 2], gn[i * 2 + 1], o);
        const nx = o[0];
        const ny = o[1];
        const okN = o[2] > 0;
        this.cam.project(gf[i * 2], gf[i * 2 + 1], o);
        ax[i] = okN && o[2] > 0 ? (nx + o[0]) / 2 : NaN;
        ay[i] = (ny + o[1]) / 2;
        th[i] = Math.hypot(o[0] - nx, o[1] - ny);
      }
      let i0 = 0;
      for (let i = 1; i < n; i++) if (Math.abs(wt.X[i]) < Math.abs(wt.X[i0])) i0 = i;
      if (!Number.isFinite(ax[i0])) continue;
      const size = Math.round(RIVER_NAME.close * k);
      ctx.font = `italic 600 ${size}px ${FONT}`;
      const half = ctx.measureText(mk.name).width / 2 + L.pad;
      const hh = size * 0.6 + L.pad;
      // je Seite der Weg längs der Achse von der Straße nach außen: Stützstellen, Bogenlänge, und wie weit das Wasser
      // in voller Breite reicht (dahinter läuft es rund zu)
      const sides = [1, -1].map((sg) => {
        const idx = [];
        for (let i = i0; i >= 0 && i < n && Number.isFinite(ax[i]); i += sg) idx.push(i);
        const len = [0];
        for (let j = 1; j < idx.length; j++) len.push(len[j - 1] + Math.hypot(ax[idx[j]] - ax[idx[j - 1]], ay[idx[j]] - ay[idx[j - 1]]));
        let full = 0;
        const hsMax = Math.max(...wt.hs);
        // (und nur, wo es deckend ist: nie in der Blende, RIVER_FADE)
        for (let j = 0; j < idx.length; j++) if (wt.hs[idx[j]] >= hsMax * 0.999 && (!wt.al || wt.al[idx[j]] >= 0.999)) full = len[j];
        return { idx, len, full };
      });
      sides.sort((a, b) => b.full - a.full);
      const at = (S, t, P) => {
        const { idx, len } = S;
        let j = 1;
        while (j < len.length - 1 && len[j] < t) j++;
        const f = len[j] > len[j - 1] ? clamp((t - len[j - 1]) / (len[j] - len[j - 1]), 0, 1) : 0;
        const a = idx[j - 1];
        const b = idx[j];
        P[0] = ax[a] + (ax[b] - ax[a]) * f;
        P[1] = ay[a] + (ay[b] - ay[a]) * f;
        P[2] = th[a] + (th[b] - th[a]) * f;
        return P;
      };
      const P = [0, 0, 0];
      const Q = [0, 0, 0];
      const C = [0, 0, 0];
      let best = null;
      for (const S of sides) {
        if (S.idx.length < 2) continue;
        for (let t = 0; t + 2 * half <= S.full && !best; t += L.step) {
          at(S, t, P);
          at(S, t + 2 * half, Q);
          at(S, t + half, C);
          let ux = Q[0] - P[0];
          let uy = Q[1] - P[1];
          const ul = Math.sqrt(ux * ux + uy * uy);
          if (!(ul > 1)) continue;
          ux /= ul;
          uy /= ul;
          const wide = C[2] >= size * L.wide;
          const cx = (P[0] + Q[0]) / 2;
          const cy2 = (P[1] + Q[1]) / 2;
          // Mitte außerhalb: Je Bildpunkt t rückt sie höchstens einen weiter, so viele Plätze sind sicher auch noch
          // draußen (ein Fluss neben dem Auto ist im Bild Tausende Punkte lang)
          const weg = Math.max(2 - cx, cx - w + 2, yTop - cy2, cy2 - yBot);
          if (weg > 0) {
            t += Math.max(Math.ceil(weg / L.step) - 1, 0) * L.step;
            continue;
          }
          // Umriss der gedrehten Schrift
          const ex = Math.abs(ux) * half + Math.abs(uy) * hh;
          const ey = Math.abs(uy) * half + Math.abs(ux) * hh;
          const x0 = cx - ex;
          const y0 = cy2 - ey;
          const x1 = cx + ex;
          const y1 = cy2 + ey;
          if (x0 < 2 || x1 > w - 2 || y0 < this.top + 2 || y1 > yBot) continue;
          if (belegt(x0, y0, x1, y1)) continue;
          if (!clearOfRoads(cx - ux * half, cy2 - uy * half, cx + ux * half, cy2 + uy * half, hh)) continue;
          best = { x: cx, y: cy2, a: Math.atan2(uy, ux), box: [x0, y0, x1, y1], wide, th: C[2], side: S === sides[0] ? 'lang' : 'kurz' };
        }
        if (best) break;
      }
      if (!best) continue;
      const a0 = ctx.globalAlpha;
      ctx.globalAlpha = a0 * fade;
      drawRiverName(ctx, mk.name, best.x, best.y, best.a, size, T.seaText, best.wide ? T.sea : land);
      ctx.globalAlpha = a0;
      best.box.type = 'river';
      taken.push(best.box);
      out.push({ name: mk.name, x: best.x, y: best.y, a: best.a, half, hh, wide: best.wide, th: best.th, box: best.box, drawn: dr });
    }
  }

  /**
   * Die Zeichen am Straßenrand (Besitzer, 16.12.2026: „Ich hätte gerne jeden Brunnen, jede Ladesäule und jeden
   * Kaugummiautomaten im Navi“; roadahead.js closeScene): Jedes hat seinen Punkt am Boden, genau dort, wo es in der Welt
   * steht. Das Zeichen steht daneben, auf der Seite der Straße, auf der es steht, nie über ihr, ein feiner Strich führt
   * zum Punkt. Liegen gleiche Zeichen auf derselben Seite so dicht, dass sie sich überdecken würden (die Brunnenallee der
   * Modellstadt, alles weit voraus im Dunst), trägt eines ihre Zahl und Striche zu allen ihren Punkten. Würde ein Zeichen
   * etwas überdecken (eine andere Marke, ein anderes Zeichen, das Auto, Ansage oder Karte unten) oder ragte es aus dem
   * Bild, rückt es um einen Platz nach außen oder längs der Straße; ist auch dort nichts frei, zählt es beim nächsten
   * gleichen Zeichen mit, und gibt es keins, rückt es weiter – nie liegt ein Zeichen auf einem anderen; wo gar kein Platz
   * ist (am Bildrand), bleibt vorerst nur sein Punkt. Was so seinen Platz verliert oder in einem anderen aufgeht, blendet an
   * seinem letzten Platz über SETTLE Sekunden aus, unter den anderen Zeichen. Ladesäulen und Automaten zuerst, dann die Brunnen, je die nächsten
   * zuerst; jedes behält seinen Platz, solange sein eigener nicht frei wird. Was schon hinter dem Auto liegt,
   * behält nur seinen Punkt (das Zeichen blendet davor auf POI.out Metern aus); im Dunst und unter der Karte unten blendet alles aus. this.pois, this.poiDots: was
   * gezeichnet wurde (für Prüfstände).
   */
  drawPois(ctx, list, taken, w, h) {
    const P = POI;
    const yTop = this.top + 2;
    const yBot = h - GOAL.h - GOAL.gap - 4;
    const cy = h * this.carY;
    const avoid = [[w / 2 - 34, cy - 30, w / 2 + 34, cy + 26]];
    const hit = (r, list2) => list2.some((b) => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]);
    // die nächsten zuerst, was hinter dem Auto liegt zuletzt
    const prio = (p) => (p.mk.d >= 0 ? p.mk.d : 1e5 - p.mk.d);
    list.sort((a, b) => prio(a) - prio(b));
    // Gruppen gleicher Zeichen auf derselben Seite, deren Zeichen sich überdecken würden (gemessen am ersten)
    const groups = [];
    // was schon ein Stück hinter dem Auto liegt, behält nur seinen Punkt (dort ist zwischen Auto und Karte kein Platz)
    const dots = [];
    for (const p of list) {
      // ausblenden: im Dunst (der Punkt verschwindet dort im Grau) und unter der Karte unten, und solange es erscheint
      p.alpha = clamp((p.ay - this.markTop()) / P.fog, 0, 1) * clamp((yBot + 6 - p.ay) / P.fog, 0, 1) * p.fade;
      p.mk.shown = p.alpha;
      if (!(p.alpha > 0.02)) continue;
      // das Zeichen selbst (der Punkt bleibt): blendet auf den letzten P.out Metern vor P.behind aus
      p.icon = p.alpha * smooth01((p.mk.d - P.behind) / P.out);
      if (!(p.icon > 0.02)) {
        dots.push(p);
        continue;
      }
      const g = groups.find((c) => c.type === p.mk.type && c.ux * p.ux + c.uy * p.uy > 0.5 && Math.hypot(p.ax - c.lx, p.ay - c.ly) < 2 * c.R + P.gap);
      if (g) g.members.push(p);
      else groups.push({ type: p.mk.type, key: p.mk.key, lx: p.ax, ly: p.ay, R: P.r * p.k, ux: p.ux, uy: p.uy, members: [p] });
    }
    // Ladesäulen und Automaten vor den Brunnen: jede ist allein in ihrem Ort, Brunnen können sich zusammentun
    groups.sort((a, b) => (a.type === 'brunnen') - (b.type === 'brunnen'));
    const prev = this.poiPrev || new Map();
    const next = new Map();
    const placed = [];
    for (const g of groups) {
      const R = g.R;
      const n = g.members.length;
      // Bezugspunkt: die Mitte ihrer Punkte; so weit liegt sie neben der Straße (du), so weit bleibt das Zeichen weg
      let ax = 0;
      let ay = 0;
      let du = 0;
      let clr = 0;
      for (const p of g.members) {
        ax += p.ax / n;
        ay += p.ay / n;
        du += p.du / n;
        clr = Math.max(clr, p.clr);
      }
      // Rahmen am Punkt: u nach außen (weg von der Straße), v quer dazu nach oben im Bild (voraus)
      let vx = -g.uy;
      let vy = g.ux;
      if (vy > 0) {
        vx = -vx;
        vy = -vy;
      }
      const at = (sn, sm) => {
        const a = Math.max(R + P.gap, clr + R - du) + sn * (2 * R + P.gap);
        const b = P.lift * R + sm * (2 * R + P.gap);
        return [ax + g.ux * a + vx * b, ay + g.uy * a + vy * b];
      };
      // (samt der Zahl oben außen, falls es mehrere werden)
      const box = (c) => [c[0] - R - 1 - (g.ux < 0 ? 0.3 * R : 0), c[1] - 1.3 * R - 1, c[0] + R + 1 + (g.ux >= 0 ? 0.3 * R : 0), c[1] + R + 1];
      const free = (c) => {
        const r = box(c);
        return r[0] >= 2 && r[2] <= w - 2 && r[1] >= yTop && r[3] <= yBot && !hit(r, taken) && !hit(r, avoid) && !placed.some((b) => hit(r, [b.rect]));
      };
      // erst sein eigener Platz, dann der vom letzten Bild (kein Springen), dann die übrigen
      const was = prev.get(g.key);
      const near = [...P.slots.keys()].slice(0, P.near);
      const order = was > 0 && was < P.near ? [0, was, ...near] : near;
      let slot = -1;
      for (const i of order) {
        if (free(at(...P.slots[i]))) {
          slot = i;
          break;
        }
      }
      if (slot < 0) {
        // kein Platz in der Nähe: beim nächsten gleichen Zeichen derselben Seite mitzählen
        const c0 = at(0, 0);
        let best = null;
        let bd = P.merge * R;
        for (const b of placed) {
          if (b.type !== g.type || b.ux * g.ux + b.uy * g.uy < 0.5) continue;
          const dd = Math.hypot(b.x - c0[0], b.y - c0[1]);
          if (dd < bd) {
            bd = dd;
            best = b;
          }
        }
        if (best) {
          best.members.push(...g.members);
          next.set(g.key, -1);
          continue;
        }
        // sonst weiter weg (mit längerem Strich); ist nirgends Platz, bleiben vorerst nur die Punkte
        slot = P.slots.findIndex((q, i) => i >= P.near && free(at(...q)));
        if (slot < 0) {
          dots.push(...g.members);
          next.set(g.key, -1);
          continue;
        }
      }
      next.set(g.key, slot);
      const c = at(...P.slots[slot]);
      placed.push({ type: g.type, key: g.key, x: c[0], y: c[1], r: R, rect: box(c), slot, ux: g.ux, uy: g.uy, ax, ay, members: g.members });
    }
    // Ein Zeichen kommt und geht über SETTLE Sekunden (Audit 10, Befund N2: fand es keinen Platz mehr oder ging es in
    // einem anderen auf, war es im nächsten Bild weg): Was keinen Platz mehr hat, blendet an seinem letzten Platz neben
    // seinem Punkt aus, ohne anderen den Platz zu nehmen.
    const step = (this.dt ?? 1 / 15) / SETTLE;
    const iconWas = this.poiIcons || new Map();
    const icons = new Map();
    for (const b of placed) {
      b.n = b.members.length;
      b.alpha = Math.min(Math.max(...b.members.map((p) => p.icon)), (iconWas.get(b.key)?.a ?? 0) + step);
      b.ay = Math.max(...b.members.map((p) => p.ay));
      const p0 = b.members[0];
      icons.set(b.key, { a: b.alpha, dx: b.x - p0.ax, dy: b.y - p0.ay });
    }
    for (const [key, e] of iconWas) {
      if (icons.has(key)) continue;
      const p = list.find((q) => q.mk.key === key);
      const a = p ? Math.min(e.a - step, p.alpha) : 0;
      if (!(a > 0.02)) continue;
      icons.set(key, { a, dx: e.dx, dy: e.dy });
      const b = { type: p.mk.type, key, x: p.ax + e.dx, y: p.ay + e.dy, r: P.r * p.k, slot: -1, ux: p.ux, uy: p.uy, ax: p.ax, ay: p.ay, members: [p], n: 1, alpha: a, ghost: true };
      placed.push(b);
    }
    this.poiPrev = next;
    this.poiIcons = icons;
    // erst Striche und Punkte (die fernen zuerst), dann die Zeichen darüber
    const base = ctx.globalAlpha;
    // (die ausblendenden Geister zuunterst)
    const byDepth = placed.slice().sort((a, b) => !!b.ghost - !!a.ghost || a.ay - b.ay);
    ctx.lineCap = 'round';
    const done = new Set();
    for (const b of [...byDepth, { type: null, members: dots }]) {
      for (const p of b.members) {
        const col = POI_COLOR[p.mk.type];
        const dot = P.dot * p.k;
        // der Strich vom Punkt bis an den Rand des Zeichens (zu einer Gruppe feiner)
        const dx = b.type ? p.ax - b.x : 0;
        const dy = b.type ? p.ay - b.y : 0;
        const dl = Math.hypot(dx, dy);
        if (b.type && dl > b.r + dot + 1) {
          const ex = b.x + (dx / dl) * (b.r - 1);
          const ey = b.y + (dy / dl) * (b.r - 1);
          ctx.globalAlpha = base * (b.ghost ? b.alpha : Math.min(p.icon, b.alpha)) * (b.n > 1 ? 0.75 : 1);
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = b.n > 1 ? 3 : 3.5;
          ctx.beginPath();
          ctx.moveTo(p.ax, p.ay);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.strokeStyle = col;
          ctx.lineWidth = b.n > 1 ? 1.2 : 1.6;
          ctx.stroke();
        }
        // (ein Punkt, an dem auch der Geist eines Zeichens hängt, nur einmal)
        if (done.has(p)) continue;
        done.add(p);
        ctx.globalAlpha = base * p.alpha;
        ctx.fillStyle = col;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.ax, p.ay, dot, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const b of byDepth) {
      ctx.globalAlpha = base * b.alpha;
      drawPoi(ctx, b.type, b.x, b.y, b.r);
      if (b.n > 1) {
        // so viele gleiche stehen hier: die Zahl oben außen am Zeichen
        const cr = b.r * 0.5;
        const bx = b.x + (b.ux >= 0 ? 1 : -1) * b.r * 0.8;
        const by = b.y - b.r * 0.8;
        ctx.fillStyle = '#1d1f22';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.round(cr * 1.35)}px ${FONT}`;
        ctx.fillText(String(b.n), bx, by + 0.5);
      }
    }
    ctx.globalAlpha = base;
    this.pois = placed.map((b) => ({ type: b.type, key: b.key, keys: b.members.map((p) => p.mk.key), x: b.x, y: b.y, r: b.r, n: b.n, slot: b.slot, alpha: b.alpha, ghost: !!b.ghost, ax: b.ax, ay: b.ay, ux: b.ux, uy: b.uy, anchors: b.members.map((p) => [p.ax, p.ay]) }));
    this.poiDots = dots.map((p) => ({ type: p.mk.type, key: p.mk.key, x: p.ax, y: p.ay }));
    this.poiSeen = { all: list.length, faded: list.filter((p) => !(p.alpha > 0.02)).length };
  }

  /** Route vom Auto bis zum Ziel: Schein, Rand, Füllung; nach einem neuen Ziel wächst sie vom Auto aus nach vorn. */
  drawRoute(ctx, m, T, hop) {
    const R = m.route;
    if (!R) return;
    const L = R.line;
    const a0 = hop ? Math.max(m.routeA(), hop.a0) : m.routeA();
    if (a0 < 0) return;
    const v = this.view;
    // altes Ziel blendet aus
    if (m.oldRoute && m.reroute < 0.6) {
      const Lo = m.oldRoute.line;
      const ao = Math.min(Lo.aOf(m.trip.s), Lo.len);
      if (ao >= 0) {
        const base = ctx.globalAlpha;
        ctx.globalAlpha = base * (1 - m.reroute / 0.6);
        this.band(ctx, this.ground(Lo.slice(ao, Lo.len)), 3.5, T.route);
        ctx.globalAlpha = base;
      }
    }
    // ein neues Ziel: die Route wächst in gut einer Sekunde vom Auto bis über den Bildrand (dahinter ist sie gleich ganz)
    let a1 = L.len;
    let growing = false;
    if (m.reroute < 1.2) {
      const reach = ((this.gz1 + 200) / v.scale) * ease(clamp(m.reroute / 1.2, 0, 1));
      if (a0 + reach < L.len) {
        a1 = a0 + reach;
        growing = true;
      }
    }
    if (a1 <= a0) return;
    const G = this.ground(L.slice(a0, a1));
    this.band(ctx, G, 11, T.routeGlow);
    this.band(ctx, G, 8, T.routeEdge);
    this.band(ctx, G, 6, T.route);
    // Überfahrten auf der Route gestrichelt in ihrer Farbe
    for (const [u, w] of L.crossings(a0, a1)) {
      const g = this.ground(L.slice(u, w));
      this.band(ctx, g, 6.4, '#ffffff');
      // (Striche nur im Bild: seitlich so weit, wie der Boden ganz hinten breit ist)
      const c = this.cam;
      const x = (Math.max(c.ox, this.tv.w - c.ox) + 40) * (1 + this.gz1 * c.k);
      this.band(ctx, dashes(g, 10, 10, [-x, this.gz0 - 20, x, this.gz1 + 20]), 3.5, T.route);
    }
    // Kopf der wachsenden Route: ein heller Punkt
    if (growing) {
      const o = [0, 0, 0];
      const e = [0, 0];
      L.at(a1, e);
      this.tv.toScreen(e[0], e[1], o);
      if (o[2] > 0) {
        const k = upright(o[2]);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(o[0], o[1], (7 + 4 * Math.sin(m.reroute * 12)) * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = T.route;
        ctx.beginPath();
        ctx.arc(o[0], o[1], 5 * k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Abstand zur Route in Kartenkoordinaten. Beim Zoomen bleibt die Linie dieselbe,
  // nur der Vergleich mit der Breite des sichtbaren Korridors ändert sich.
  routeDistance2(line, p) {
    if (this.focusLine !== line) {
      this.focusLine = line;
      this.placeDistances = new Map();
    }
    if (this.placeDistances.has(p)) return this.placeDistances.get(p);
    const pts = line.pts;
    let best = Infinity;
    for (let i = 2; i < pts.length; i += 2) {
      const x = p.x - pts[i - 2];
      const y = p.y - pts[i - 1];
      const dx = pts[i] - pts[i - 2];
      const dy = pts[i + 1] - pts[i - 1];
      const t = clamp((x * dx + y * dy) / (dx * dx + dy * dy || 1), 0, 1);
      best = Math.min(best, (x - t * dx) ** 2 + (y - t * dy) ** 2);
    }
    this.placeDistances.set(p, best);
    return best;
  }

  /** Ortsnamen und Autobahnschilder, ohne dass sich etwas überdeckt; Karten, Auto, Fahne und Handlungsknopf bleiben frei. */
  drawLabels(ctx, m, T, w, h, flagAt, tags, visited) {
    const tv = this.tv;
    const v = this.view;
    const b = bucketOf(v.scale);
    const focus = this.ov === 'out' || m.hop ? m.route?.line : null;
    const vis = visiblePlaces(b);
    // Auch kleine Ziele bekommen in der Übersicht einen Namen.
    const goal = m.trip.target;
    const bs = bucketScale(b);
    const yTop = this.cam.k > 0 ? FOG_Y[1] : 0;
    const [x0, y0, x1, y1] = tv.bounds(40, yTop);
    const o = [0, 0, 0];
    const cands = [];
    const dots = [];
    let n = 0;
    for (const i of focus && goal >= 0 && !vis.has(goal) ? [goal, ...vis] : vis) {
      const p = PLACE_BY_INDEX[i];
      if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
      tv.toScreen(p.x, p.y, o);
      if (!(o[2] > 0) || o[1] < yTop - 30 || o[1] > h + 30 || o[0] < -200 || o[0] > w + 200) continue;
      if (focus && i !== goal) {
        // Platz für den eigenen Standort lassen, die Übersicht liest sich von dort zum Ziel.
        if (Math.hypot(o[0] - w / 2, o[1] - h * this.carY) < 46) continue;
        if (this.routeDistance2(focus, p) * v.scale ** 2 > 32 ** 2) continue;
      }
      const k = upright(o[2]);
      const city = isCity(p);
      const size = Math.round((i === goal ? 27 : 21) * k);
      const font = `${city ? 700 : 600} ${size}px ${FONT}`;
      ctx.font = font;
      const tw = ctx.measureText(p.name).width;
      const r = dotRadius(p, bs) * 1.3 * o[2];
      dots.push({ x: p.x, y: p.y, r });
      cands.push({ x: p.x, y: p.y, w: tw + 6, h: size + 4, r, key: 'p' + i, text: p.name, font, imp: p.imp + (i === goal ? 10 : 0) });
      if (++n > 60) break;
    }
    // Schilder: Mitte der Autobahn-Etappen im Bild (die längsten zuerst), höchstens sechs
    const shields = [];
    for (const mk of focus ? [] : netData().marks) {
      if (mk.kind !== 'ab' && mk.kind !== 'land') continue;
      if (mk.x < x0 || mk.x > x1 || mk.y < y0 || mk.y > y1) continue;
      if (mk.len * v.scale < 140) continue;
      tv.toScreen(mk.x, mk.y, o);
      if (!(o[2] > 0) || o[1] < yTop) continue;
      shields.push({ x: mk.x, y: mk.y, w: 0, h: Math.round(26 * upright(o[2])), r: 0, key: mk.key, text: mk.text, kind: mk.kind, imp: 6.5 });
      if (shields.length >= 6) break;
    }
    for (const s of shields) {
      ctx.font = `700 ${Math.round(s.h * 0.62)}px ${FONT}`;
      s.w = Math.max(s.h * 1.25, ctx.measureText(s.text).width + s.h * 0.55) + 4;
    }
    const all = cands.concat(shields).sort((a, c) => c.imp - a.imp);
    if (focus && all.length > 4) all.length = 4;
    // frei bleiben: Dunst und Ansage oben, Karten unten, Auto, Fahne
    const avoid = [[0, 0, w, Math.max(this.top, yTop)], [0, h - GOAL.h - GOAL.gap - 6, w, h], [w / 2 - 34, h * this.carY - 30, w / 2 + 34, h * this.carY + 26]];
    if (flagAt) avoid.push([flagAt[0] - 6 * flagAt[2], flagAt[1] - 40 * flagAt[2], flagAt[0] + 26 * flagAt[2], flagAt[1] + 4]);
    for (const r of tags) avoid.push(r);
    // Das Ziel zuerst, auch über die Punkte seiner Nachbarn hinweg: Frei bleiben nur Fahne, Karten, Auto und Knopf.
    // (Code-Audit 11 R59-D3, 22.12.2026: Lagen rund um die Fahne andere Ortspunkte, fehlte im Überblick gerade der Name
    // des Ziels – von Berlin aus bei jedem vierten Ziel, auch bei Frankfurt, Nürnberg und Dortmund –, während die Namen
    // der Orte unterwegs dastanden.)
    const opt = { avoid, pad: 6, gap: 4, prev: this.prev };
    const placed = placeLabels(tv, all[0]?.key === 'p' + goal ? [all.shift()] : [], opt);
    for (const L of placed) avoid.push([L.x - 2, L.y - 1, L.x + L.w + 2, L.y + L.h + 1]);
    placed.push(...placeLabels(tv, all, { ...opt, dots }));
    const prev = new Map();
    for (const L of placed) {
      const c = L.c;
      prev.set(c.key, L.spot);
      if (m.rivers.length) avoid.push([L.x, L.y, L.x + L.w, L.y + L.h]);
      if (c.r === 0) {
        drawShield(ctx, c.text, L.x + c.w / 2, L.y + c.h / 2, c.h - 2, c.kind);
        continue;
      }
      ctx.font = c.font;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = T.halo;
      ctx.lineWidth = 5;
      ctx.strokeText(c.text, L.x + 3, L.y + c.h / 2 + 1);
      ctx.fillStyle = T.text;
      ctx.fillText(c.text, L.x + 3, L.y + c.h / 2 + 1);
    }
    this.prev = prev;
    if (focus) return avoid;
    // besuchte Orte: ein Herz statt des Punkts; Orte mit Kaugummiautomat (world/xxl/kaugummi.js): oben links daneben
    // ein kleiner Automat
    for (const c of cands) {
      const i = +c.key.slice(1);
      tv.toScreen(c.x, c.y, o);
      if (!(o[2] > 0 && o[0] > -10 && o[1] > yTop && o[0] < w + 10 && o[1] < h + 10)) continue;
      const k = upright(o[2]);
      if (m.rivers.length) {
        const d = (c.r / o[2]) * 1.25 * k;
        avoid.push([o[0] - d, o[1] - d, o[0] + d, o[1] + d]);
      }
      if (visited && i !== m.trip.target && visited[places[i].key] > 0) drawHeart(ctx, o[0], o[1], (c.r / o[2]) * 1.25 * k, T.heart, '#ffffff');
      if (hatAutomat(places[i])) {
        const d = Math.max(c.r, 5 * k) + 6 * k;
        if (m.rivers.length) avoid.push([o[0] - d - 8 * k, o[1] - d - 8 * k, o[0] - d + 8 * k, o[1] - d + 8 * k]);
        drawKaugummi(ctx, o[0] - d, o[1] - d, 8 * k);
      }
    }
    return avoid;
  }

  /**
   * Die Ansage oben in einer einzigen Zeile: links der Pfeil, daneben der Satz aus naviLine – die Entfernung fett
   * vorn, dann was dort zu tun ist, die Nummer der Ausfahrt im Kästchen der Tafeln. Passt der Satz nicht, wird die
   * Schrift kleiner, dann tritt die kürzere Fassung an (Ort statt Brunnen, „bei“ statt „bei Ausfahrt“), zuletzt wird
   * der Name gekürzt. Liefert den gezeigten Text (für Prüfstände).
   */
  drawBanner(ctx, ins, w, theme, hop, goal) {
    const x = 14;
    const y = LINE.y;
    const bw = w - 28;
    const bh = LINE.h;
    ctx.fillStyle = CARD[theme];
    rrect(ctx, x, y, bw, bh, 16);
    ctx.fill();
    ctx.fillStyle = theme === 'dark' ? '#07586a' : '#00736f';
    rrect(ctx, x + 8, y + 8, bh - 16, bh - 16, 11);
    ctx.fill();
    drawTurnIcon(ctx, hop ? hop.kind : ins.turn === 'none' ? 'straight' : ins.turn, x + bh / 2, y + bh / 2, bh - 24, '#ffffff');
    const tx = x + bh + 6;
    const room = x + bw - 14 - tx;
    if (hop && Number.isFinite(hop.f)) {
      const name = hop.name === 'Luftfracht' ? 'Frachtflug' : hop.name;
      const f = clamp(hop.f, 0, 1);
      const mid = y + bh / 2;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#a2f9ef';
      ctx.font = `700 21px ${FONT}`;
      const percent = Math.round(f * 100) + ' %';
      ctx.fillText(percent, tx + room, mid);
      const textWidth = room - ctx.measureText(percent).width - 14;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 25px ${FONT}`;
      const label = fit(ctx, goal ? name + '  ·  ' + goal : name, textWidth);
      ctx.fillText(label, tx, mid);
      ctx.fillStyle = '#315268';
      rrect(ctx, tx, y + bh - 11, room, 4, 2);
      ctx.fill();
      if (f > 0) {
        ctx.fillStyle = '#61f9cd';
        rrect(ctx, tx, y + bh - 11, room * f, 4, Math.min(2, room * f / 2));
        ctx.fill();
      }
      return label;
    }
    const L = naviLine(ins, hop);
    const mid = y + bh / 2 + 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    // Fassungen von lang nach kurz, je von voller bis kleinster Schrift
    const BOX = 1; // Kästchen der Nummer im Verhältnis zur Schrift
    const measure = (parts, k) => {
      let wsum = 0;
      if (L.lead) {
        ctx.font = `700 ${Math.round(34 * k)}px ${FONT}`;
        wsum += ctx.measureText(L.lead).width;
      }
      ctx.font = `600 ${Math.round(29 * k)}px ${FONT}`;
      const sp = ctx.measureText(' ').width;
      for (const q of parts) {
        if (wsum > 0) wsum += sp;
        wsum += q.no ? numBoxWidth(ctx, q.no, Math.round(29 * k * BOX)) - sp : ctx.measureText(q.t).width;
      }
      return wsum;
    };
    let pick = null;
    for (const parts of L.forms) {
      // Auch die kleinste Schrift (20 px) versuchen, ehe der Brunnen aus dem Ziel fällt.
      for (let step = 0; step <= 8; step++) {
        const k = Math.max(0.7, 1 - step * 0.04);
        if (measure(parts, k) <= room) {
          pick = { parts, k };
          break;
        }
      }
      if (pick) break;
    }
    if (!pick) {
      // auch die kürzeste Fassung in der kleinsten Schrift zu lang: den Namen kürzen
      const k = 0.7;
      const parts = L.forms[L.forms.length - 1].map((q) => ({ ...q }));
      const nm = parts.find((q) => q.name);
      if (nm) {
        ctx.font = `600 ${Math.round(29 * k)}px ${FONT}`;
        const rest = measure(parts.filter((q) => q !== nm), k) + ctx.measureText(' ').width;
        ctx.font = `600 ${Math.round(29 * k)}px ${FONT}`;
        nm.t = fit(ctx, nm.t, Math.max(room - rest, 40));
      }
      pick = { parts, k };
    }
    const { parts, k } = pick;
    let cx = tx;
    const shown = [];
    if (L.lead) {
      ctx.font = `700 ${Math.round(34 * k)}px ${FONT}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(L.lead, cx, mid);
      cx += ctx.measureText(L.lead).width;
      shown.push(L.lead);
    }
    ctx.font = `600 ${Math.round(29 * k)}px ${FONT}`;
    const sp = ctx.measureText(' ').width;
    for (const q of parts) {
      if (cx > tx) cx += sp;
      if (q.no) {
        cx += numBox(ctx, q.no, cx, mid - 1, Math.round(29 * k * BOX)) - sp;
        ctx.font = `600 ${Math.round(29 * k)}px ${FONT}`;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        shown.push(String(q.no));
        continue;
      }
      // der Ort oder die Ausfahrt hell wie auf dem Schild, das Übrige etwas ruhiger
      ctx.fillStyle = q.name ? '#ffffff' : '#a2f9ef';
      ctx.fillText(q.t, cx, mid);
      cx += ctx.measureText(q.t).width;
      shown.push(q.t);
    }
    return shown.join(' ');
  }

  /**
   * Hinweis unter der Ansage, solange die Fahrt gerade neu geplant hat (neues Ziel oder an der angesagten Ausfahrt
   * vorbei; t: Sekunden seither) – nur dann, nie als bloße Zierde.
   */
  drawReroute(ctx, w, theme, t) {
    const text = '🔄 Route wird neu berechnet …';
    ctx.font = `600 20px ${FONT}`;
    const bw = ctx.measureText(text).width + 36;
    const y = LINE.y + LINE.h + 6;
    ctx.globalAlpha = clamp((REROUTE_NOTE - t) / 0.4, 0, 1);
    ctx.fillStyle = CARD[theme];
    rrect(ctx, (w - bw) / 2, y, bw, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, y + 19);
    ctx.globalAlpha = 1;
  }

  /**
   * Die Minute der Ankunft, die die Zeile zeigt: abgerundet wie die Uhr (wer im Tempo des Navis fährt, kommt in
   * genau dieser Minute an) und erst neu, wenn die Rechnung eine Viertelminute aus ihr herausläuft – kein Flackern.
   */
  arrivalMinute(target, min) {
    const A = this.arrival;
    if (A.target !== target || min < A.min - 0.25 || min >= A.min + 1.25) {
      A.target = target;
      A.min = Math.floor(min);
    }
    return A.min;
  }

  /**
   * Unten eine schmale Zeile: links das Ziel (der Brunnen und sein Ort), rechts Kartenkilometer und Ankunft, an ihrer
   * Unterkante dünn der Fortschritt seit das Ziel kam. Ohne Ziel sagt sie, worauf das Navi wartet (nav.wait).
   */
  drawBottom(ctx, m, ins, nav, w, h, theme) {
    const x = 14;
    const bw = w - 28;
    const bh = GOAL.h;
    const cy = h - GOAL.gap - bh;
    ctx.fillStyle = CARD[theme];
    rrect(ctx, x, cy, bw, bh, 14);
    ctx.fill();
    const trip = m.trip;
    const mid = cy + bh / 2;
    ctx.textBaseline = 'middle';
    // Streifen und Minute der Ankunft gehören der Fahrt (neueFahrt; draw ruft es schon vorher, hier für sich allein).
    // (Audit 8, Befund K4, 16.12.2026: beide hingen nur an der Nummer des Ziels – eine neue Fahrt zum Ort des letzten
    // Ziels begann mit dem Streifen der vorigen, teilgefüllt, und mit ihrer Minute der Ankunft.)
    if (this.fahrt !== m) this.neueFahrt(m);
    if (trip.target < 0 || !m.route) {
      // derselbe Kilometerzähler wie HUD und Pause-Karte
      const odo = 'Gefahren: ' + fmtOdo(trip.km);
      ctx.font = `500 18px ${FONT}`;
      const ow = ctx.measureText(odo).width;
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText(odo, x + bw - 16, mid);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#a2f9ef';
      const room = bw - ow - 50;
      ctx.fillText(shrink(ctx, nav.wait || '⏳ Warte auf das nächste Gebot …', room, 600, 20, 16), x + 16, mid, room);
      return;
    }
    const pl = places[trip.target];
    const km = m.remainingKm(ins);
    // Ankunft = Uhr + Reisezeit des Rests (ins.clock: Sekunden der Uhr im Tempo, das die Fahrt je Abschnitt annimmt)
    const eta = nav.eta || (isFinite(ins.clock) && nav.clockMin !== undefined ? 'Ankunft ' + clock(this.arrivalMinute(trip.target, nav.clockMin + ins.clock / 60)) : '');
    // die Entfernung zum Ziel in Worten: dieselbe wie in der HUD-Zeile und, im Zielort, in der Ansage (fmtDistance)
    const right = ins.toTarget + (eta ? ' · ' + eta : '');
    // Bei langen Brunnennamen dürfen die Kilometer und die Ankunft etwas kleiner werden,
    // wenn dadurch noch das ganze Ziel Platz hat. Der Ort behält immer alle Zusätze.
    const goal = '⛲ ' + goalName(pl);
    ctx.font = `700 15px ${FONT}`;
    const need = ctx.measureText(goal).width;
    ctx.font = `600 20px ${FONT}`;
    let room = bw - 46 - ctx.measureText(right).width;
    if (need > room) {
      ctx.font = `600 18px ${FONT}`;
      const wider = bw - 46 - ctx.measureText(right).width;
      if (need <= wider) room = wider;
      else ctx.font = `600 20px ${FONT}`;
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(right, x + bw - 16, mid - 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a2f9ef';
    const text = need <= room ? shrink(ctx, goal, room, 700, 21, 15, need) : shrink(ctx, '⛲ ' + pl.name, room, 700, 21, 15);
    ctx.fillText(text, x + 16, mid - 1, room);
    this.drawProgress(ctx, trip.target, x + 16, cy + bh - 5, bw - 32, km);
  }

  /** Fortschritt seit das Ziel kam, als dünne Linie (wird der Weg länger, wächst sie mit, ohne zurückzuspringen). */
  drawProgress(ctx, target, x, y, len, km) {
    const P = this.progress;
    if (P.target !== target || !(P.km > 0)) {
      P.target = target;
      P.km = Math.max(km, 1e-6);
    } else if (km > P.km) P.km = km;
    const f = clamp(1 - km / P.km, 0, 1);
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
    if (f > 0.002) {
      ctx.strokeStyle = '#4c8dff';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len * f, y);
      ctx.stroke();
    }
  }
}

/** Überfahrten in der Ansage: so heißt es in der Zeile („auf die Fähre nach …“). */
const HOP_INTO = { faehre: 'auf die ', zug: 'auf den ', flug: 'zur ' };
const HOP_HEAD = { faehre: 'Überfahrt mit der Fähre', zug: 'Mit dem Autozug', flug: 'Im Frachtflieger' };
/**
 * Überfahrten mit eigenem Namen (hop.name, der Name der Verbindung der Karte): Der Shuttle durch den Ärmelkanal ist
 * ein Autozug, heißt aber auf HUD und Tafeln „Eurotunnel“. (Entscheidung des Eigentümers 20.12.2026, Code-Audit 11
 * R32-Antwort-w: Das Kärtchen sagte dort „Mit dem Autozug – gleich geht es weiter“.)
 */
export const HOP_HEAD_NAME = { Eurotunnel: 'Durch den Eurotunnel' };

/**
 * Die Ansage als ein Satz für die Zeile über der Karte (Besitzer, 26.11.2026: „zB in Xm (oder km) bei Ausfahrt Y
 * rechts abbiegen“), nur aus der Ansage (NavModel.instruction) – dieselben Namen, Nummern und Entfernungen wie Tafeln
 * und HUD. {lead: die Entfernung („In 800 m“, fett) oder '', forms: Fassungen von lang nach kurz, je eine Liste von
 * Stücken {t} bzw. {no} (Nummer im Kästchen); name: das Stück, das zuletzt gekürzt werden darf}.
 */
export function naviLine(ins, hop) {
  const L = naviLineSim(ins, hop);
  if (!SPIEGEL.on) return L;
  // Linksverkehr: die Ansage der seitenverkehrten Simulation mit getauschten Seiten (map/linksverkehr.js)
  return { ...L, forms: L.forms.map((f) => f.map((p) => (typeof p.t === 'string' ? { ...p, t: seiten(p.t) } : p))) };
}

function naviLineSim(ins, hop) {
  if (hop) {
    const head = ins.head && ins.turn === hop.kind ? ins.head : HOP_HEAD_NAME[hop.name] || HOP_HEAD[hop.kind];
    return { lead: '', forms: [[{ t: head, name: true }, { t: '– gleich geht es weiter' }], [{ t: head, name: true }]] };
  }
  const act = ins.dist > 0 && ins.turn !== 'none' && ins.turn !== 'straight' && ins.turn !== 'merge';
  const lead = act && ins.say ? 'In ' + ins.say : '';
  const head = ins.head || '';
  const N = (t) => ({ t, name: true });
  const T = (t) => ({ t });
  if (ins.turn === 'exit') {
    if (head === 'Autobahnende') {
      const end = lead ? 'endet die Autobahn:' : 'Autobahnende:';
      return { lead, forms: [[T(end), T('rechts abfahren')]] };
    }
    const turn = ins.wende ? 'rechts abfahren und wenden' : 'rechts abfahren';
    // die kürzesten Fassungen: Führt der Weg hinter der Ausfahrt zurück, bleibt „wenden“ stehen und „rechts“ fällt weg
    // (das zeigt der Pfeil daneben). Vorher hieß es dann nur „In 900 m bei 7 Hanau rechts“ (Prüfung des Navis,
    // 16.12.2026: so stand es vor Hanau bis 350 m davor, erst „In 100 m“ ließ Platz für das Wenden)
    const short = (pre, no, name) => (ins.wende ? [[T(pre), ...no, N(name), T('abfahren und wenden')], [T(pre), ...no, N(name), T('wenden')]] : [[T(pre), ...no, N(name), T('rechts')]]);
    if (head.startsWith('Ausfahrt ')) {
      const name = head.slice(9);
      const no = ins.no ? [{ no: ins.no }] : [];
      return {
        lead,
        forms: [
          [T('bei Ausfahrt'), ...no, N(name), T(turn)],
          [T('bei'), ...no, N(name), T(turn)],
          ...short('bei', no, name),
        ],
      };
    }
    // Kreuz oder Dreieck: weiter auf der Straße dahinter, wenn die Fahrt sie schon kennt
    const onto = ins.road && !ins.wende ? 'rechts auf die ' + ins.road : turn;
    const no = ins.no ? [{ no: ins.no }] : [];
    return { lead, forms: [[T('am'), ...no, N(head), T(onto)], ...short('am', no, head)] };
  }
  if (ins.turn === 'arrive') {
    const forms = [[T(lead ? 'am Ziel:' : 'Ziel:'), N(head)]];
    if (ins.short && ins.short !== head) forms.push([T(lead ? 'am Ziel:' : 'Ziel:'), N(ins.short)]);
    return { lead, forms };
  }
  if (ins.turn === 'stop') return { lead, forms: [[T('Ladestopp:'), N(head)], [T('Laden:'), N(head)]] };
  if (HOP_INTO[ins.turn]) {
    const [what, ...to] = head.split(' nach ');
    const dest = to.join(' nach ');
    if (dest) return { lead, forms: [[T((lead ? HOP_INTO[ins.turn] + what : what) + ' nach'), N(dest)]] };
    return { lead, forms: [[N(head)]] };
  }
  if ((ins.turn === 'straight' || ins.turn === 'merge') && ins.road) {
    const verb = ins.turn === 'straight' ? ' folgen' : '';
    const pre = ins.turn === 'straight' ? ins.road : head;
    const forms = [];
    if (ins.towards) forms.push([T(pre), T('Richtung'), N(ins.towards + verb)]);
    forms.push([N(pre + verb)]);
    return { lead: '', forms };
  }
  return { lead: '', forms: [[N(head || 'Der Straße folgen')]] };
}

// Die Schriften der Ansage (29 und 34 px, bis 70 % davon) und der Zielzeile (21 bis 15 px): Stärke, von, bis, Zeichen
const ZEICHEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜabcdefghijklmnopqrstuvwxyzäöüß0123456789 .,-·';
const SCHRIFTEN = [[600, 20, 29, ZEICHEN], [700, 24, 34, ZEICHEN], [700, 15, 21, '⛲' + ZEICHEN]];

/** Einmal in der kleinsten Schrift messen. Rundungsreste fängt die Breite bei fillText ab. */
function shrink(ctx, text, maxW, weight, px, minPx, gemessen) {
  ctx.font = `${weight} ${minPx}px ${FONT}`;
  const breite = gemessen ?? ctx.measureText(text).width;
  if (breite > maxW) return fit(ctx, text, maxW);
  const size = breite > 0 ? clamp(Math.floor(minPx * maxW / breite), minPx, px) : px;
  if (size !== minPx) ctx.font = `${weight} ${size}px ${FONT}`;
  return text;
}

function clock(min) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

/**
 * Striche auf einem Boden-Linienzug: je dash Bezugs-Bildpunkte Strich, gap Lücke (NaN trennt die Striche), nur im
 * Rechteck box [x0, z0, x1, z1]. Was außerhalb liegt, zählt für die Teilung mit: Die Striche stehen fest auf der Karte,
 * und eine Überfahrt weit voraus (in der Nahansicht Hunderttausende Bildpunkte lang) kostet nichts.
 */
export function dashes(G, dash, gap, box) {
  const out = [];
  let acc = 0;
  let on = true;
  let open = false; // ein Strich ist begonnen (sein Anfang steht in out)
  const end = () => {
    if (open) out.push(NaN, NaN);
    open = false;
  };
  // unsichtbar weiter: nur die Teilung läuft mit
  const skip = (d) => {
    if (!(d > 0)) return;
    end();
    const at = ((on ? acc : dash + acc) + d) % (dash + gap);
    on = at < dash;
    acc = on ? at : at - dash;
  };
  const n = G.length / 2;
  for (let i = 0; i + 1 < n; i++) {
    let ax = G[i * 2];
    let az = G[i * 2 + 1];
    let bx = G[i * 2 + 2];
    let bz = G[i * 2 + 3];
    if (Number.isNaN(ax) || Number.isNaN(bx)) {
      // Lücke im Linienzug: der Strich endet hier und geht dahinter weiter
      end();
      continue;
    }
    let len = Math.hypot(bx - ax, bz - az);
    // der sichtbare Teil u0 … u1 des Stücks
    let u0 = 0;
    let u1 = 1;
    for (const [p, d, lo, hi] of [[ax, bx - ax, box[0], box[2]], [az, bz - az, box[1], box[3]]]) {
      if (d) {
        u0 = Math.max(u0, Math.min((lo - p) / d, (hi - p) / d));
        u1 = Math.min(u1, Math.max((lo - p) / d, (hi - p) / d));
      } else if (p < lo || p > hi) u1 = -1;
    }
    if (!(u0 < u1)) {
      skip(len);
      continue;
    }
    const rest = len * (1 - u1);
    skip(len * u0);
    [ax, az, bx, bz, len] = [ax + (bx - ax) * u0, az + (bz - az) * u0, ax + (bx - ax) * u1, az + (bz - az) * u1, len * (u1 - u0)];
    if (on && !open) {
      out.push(ax, az);
      open = true;
    }
    while (len > 0) {
      const room = (on ? dash : gap) - acc;
      if (len < room) {
        acc += len;
        if (on) out.push(bx, bz);
        break;
      }
      const t = room / len;
      ax += (bx - ax) * t;
      az += (bz - az) * t;
      len -= room;
      acc = 0;
      if (on) out.push(ax, az, NaN, NaN);
      else out.push(ax, az);
      open = !on;
      on = !on;
    }
    skip(rest);
  }
  return out;
}
