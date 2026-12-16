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
import { roadAhead, closeScene, curvePoint } from './roadahead.js';
import { Persp, TiltView, ribbon } from './persp.js';
import { places } from './graph.js';
import { SPIEGEL, seiten } from './linksverkehr.js';
import { goalName } from '../world/kit/layout.js';
import { fmtOdo, waterAlong, waterLabelOk } from './navroute.js';
import { FONT, TRANSIT_COLOR, rrect, fit, drawTurnIcon, drawTransitShape, drawShield, drawFlag, drawHeart, drawRiverName, drawKaugummi } from './symbols.js';
import { hatAutomat } from '../world/xxl/kaugummi.js';

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Farben der Karten über der Karte (fast deckend: keine Ortspunkte scheinen durch). */
const CARD = { light: 'rgba(32,34,38,0.96)', dark: 'rgba(10,11,13,0.96)' };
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
/** Die Zeile der Ansage oben (Bildzeilen y … y + h) und die Zeile des Ziels unten (h Bildpunkte hoch, gap vom Rand). */
const LINE = { y: 56, h: 72 };
const GOAL = { h: 46, gap: 10 };
const FOG = { light: [220, 230, 238], dark: [18, 24, 33] };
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
 * Namen der Flüsse im Navi in Bildpunkten: size, close = Schriftgröße auf der Karte und in der Nahansicht; room = so
 * weit vom Weg muss der Name auf der Karte liegen, sonst ist der Fluss für einen Namen zu klein im Bild.
 */
const RIVER_NAME = { size: 15, close: 17, room: 34 };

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
    this.tilt = undefined; // schräge Sicht möglich (WebGL)? Beim ersten Bild geprüft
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
    this.budget = 3; // ms je Bild für die nächsten Kartenausschnitte (mindestens ein Stück)
    this.closeW = 1; // 0 = Karte, 1 = Nahansicht (dazwischen blenden beide über)
    this.closeOn = true;
    this.ov = null; // Überblick nach einem neuen Ziel: 'out' (hinaus), 'back' (auf der Karte zurück), null (Nahansicht)
    this.prev = new Map(); // Lage der Namen vom letzten Bild
    this.tags = []; // Rechtecke der Ausfahrt-Knöpfe auf der Karte (die Namen weichen ihnen aus)
    this.top = LINE.y + LINE.h + 4; // bis hierher (Bildzeile) reicht die Ansage (mit dem Hinweis auf eine neue Route)
    this.progress = { target: -1, km: 0 }; // Kilometer zum Ziel, als es kam (Streifen unten)
    this.arrival = { target: -1, min: 0 }; // die angezeigte Minute der Ankunft (arrivalMinute)
    this.fahrt = null; // das NavModel, dem progress und arrival gehören (drawBottom)
    this.t = 0;
    this.stats = { ms: 0, n: 0, total: 0, max: 0 };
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
   * hält dafür eine Reserve bereit, damit das Hinauszoomen nie auf die Karte warten muss.
   */
  reserveK(m, ins, kT, hop) {
    // gut eine halbe Stufe gröber als das Ziel des Zooms: Der Zeichner hält die Reserve nur, solange sie deutlich gröber
    // ist als die Ansicht (drawTilted), und so deckt sie den Boden, bis der vordere Ausschnitt im Zielmaßstab fertig ist
    if (hop) return kT * 0.6;
    let k = OVERVIEW.minK * 0.6;
    const R = m.route;
    if (R && TRANSIT_TURN[ins.turn]) {
      const a0 = m.routeA();
      const mp = R.line.map.find((q) => q.kind === 'transit' && q.a1 > a0);
      if (mp) k = Math.min(k, this.hopK((mp.a1 - mp.a0) * kmPerUnit(m.pose.y)) * 0.6);
    }
    return k;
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

  draw(ctx, x0, y0, w, h, st, step = 1 / 15) {
    const t0 = performance.now();
    const nav = st.nav;
    const m = nav.model;
    const dt = clamp(step, 0, 0.5);
    this.t += dt;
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
    const line = roadAhead(trip, trip.s, Math.min(this.gz1 / qNow + 120, AHEAD_MAX));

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
    const reserve = this.reserveK(m, ins, kT, hop) * kmPerUnit(pose.y);
    if (cw < 1) this.drawMapGround(ctx, m, T, theme, hop, reserve);
    else if (this.tilt) {
      // die Karte für ihre Rückkehr vorbereiten (ein neues Ziel kann jederzeit kommen): die Reserve für den Überblick und
      // den vorderen Ausschnitt im Maßstab hier, mit dem das Hinauszoomen beginnt
      this.painter.drawTilted(null, this.tv, { yTop: FOG_Y[0] - 4, reserve, budget: this.budget });
    }
    if (cw > 0) {
      ctx.globalAlpha = cw;
      close = this.drawCloseGround(ctx, m, ins, T, theme, w, h, qNow, line);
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

    this.drawBanner(ctx, ins, w, theme, hop);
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
  /** Band auf dem Boden füllen. */
  band(ctx, G, hw, color) {
    ctx.fillStyle = color;
    ctx.fill(ribbon(this.cam, G, hw, this.gz0, this.gz1));
  }
  /**
   * Fläche auf dem Boden füllen: Vieleck G = [gx, gz, …] (Bezugs-Bildpunkte), auf die sichtbare Scheibe gz0 … gz1
   * zugeschnitten – ein Fluss liegt quer zur Fahrt, seine Ufer reichen vor und hinter den Bildrand.
   */
  area(ctx, G, color) {
    let poly = G;
    for (const [lim, sg] of [[this.gz0, 1], [this.gz1, -1]]) {
      const out = [];
      const n = poly.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const a = (poly[i * 2 + 1] - lim) * sg;
        const b = (poly[j * 2 + 1] - lim) * sg;
        if (a >= 0) out.push(poly[i * 2], poly[i * 2 + 1]);
        if (a >= 0 !== b >= 0) {
          const t = a / (a - b);
          out.push(poly[i * 2] + (poly[j * 2] - poly[i * 2]) * t, lim);
        }
      }
      poly = out;
    }
    if (poly.length < 6) return;
    const o = [0, 0, 0];
    ctx.beginPath();
    for (let i = 0; i < poly.length; i += 2) {
      this.cam.project(poly[i], poly[i + 1], o);
      if (i) ctx.lineTo(o[0], o[1]);
      else ctx.moveTo(o[0], o[1]);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  /** Die Karte auf dem Boden: statische Ebenen, gefahrener Weg, Route. */
  drawMapGround(ctx, m, T, theme, hop, reserve) {
    let ok = false;
    if (this.tilt) {
      const [r, g, b] = FOG[theme];
      ok = this.painter.drawTilted(ctx, this.tv, { fog: [r / 255, g / 255, b / 255], yTop: FOG_Y[0] - 4, reserve, budget: this.budget });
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
    // Namen von Fluss und See, wo der Weg darüber führt (navroute.js waterMarks): neben der Brücke auf dem Wasser,
    // längs des Flusses
    ctx.font = `italic 600 ${RIVER_NAME.size}px ${FONT}`;
    for (const r of m.rivers) {
      if (!waterLabelOk(r, tv.scale)) continue;
      const room = (RIVER_NAME.room + ctx.measureText(r.name).width / 2) / tv.scale;
      const at = waterAlong(r, room) || waterAlong(r, -room);
      if (r.ri >= 0 && !at) continue;
      const P = at || { x: r.x, y: r.y + room * 0.6, dx: 1, dy: 0 };
      if (!seen(P)) continue;
      tv.toScreen(P.x, P.y, o);
      const q = tv.toScreen(P.x + P.dx * room * 0.2, P.y + P.dy * room * 0.2, [0, 0, 0]);
      if (o[2] > 0 && q[2] > 0) drawRiverName(ctx, r.name, o[0], o[1], Math.atan2(q[1] - o[1], q[0] - o[0]), Math.round(RIVER_NAME.size * upright(o[2])), T.seaText, T.sea);
    }
    this.drawLabels(ctx, m, T, w, h, flagAt, tags, nav.visited);
    if (flagAt) drawFlag(ctx, flagAt[0], flagAt[1], flagPop(m) * flagAt[2], theme === 'dark' ? '#e6e8eb' : '#1d1f22');
  }

  /**
   * Die Nahansicht auf dem Boden: Fahrbahnen mit ihren echten Querschnitten, Route, Orte – genau so, wie die Fahrt sie
   * der Welt vorgibt (closeScene in Fahrtmetern), längs der Linie des Adapters gebogen; q = Bildpunkte je Meter am
   * Auto. Liefert, was drawCloseMarks braucht.
   */
  drawCloseGround(ctx, m, ins, T, theme, w, h, q, line) {
    const trip = m.trip;
    const ahead = Math.min(this.gz1 / q + 80, AHEAD_MAX);
    const sc = closeScene(trip, ahead, Math.min(-this.gz0 / q + 80, 3000), ins);
    const P = [0, 0];
    const cx = sc.carX;
    /** Linienzug [d, X, …] der Szene, seitlich um dx Meter versetzt → Boden. */
    const G = (pts, dx = 0, upTo = Infinity) => {
      const n = pts.length / 2;
      const out = [];
      for (let i = 0; i < n; i++) {
        const d = pts[i * 2];
        if (d > upTo) {
          if (i > 0) {
            const t = (upTo - pts[i * 2 - 2]) / (d - pts[i * 2 - 2]);
            curvePoint(line, upTo, pts[i * 2 - 1] + (pts[i * 2 + 1] - pts[i * 2 - 1]) * t + dx - cx, P);
            out.push(P[0] * q, P[1] * q);
          }
          break;
        }
        curvePoint(line, d, pts[i * 2 + 1] + dx - cx, P);
        out.push(P[0] * q, P[1] * q);
      }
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
      // weicher Rand: zwei blasse Säume, dann die Fläche mit feiner Kante
      ctx.globalAlpha = base * 0.3;
      this.band(ctx, g, band * 1.45, T.town);
      ctx.globalAlpha = base * 0.55;
      this.band(ctx, g, band * 1.2, T.town);
      ctx.globalAlpha = base;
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
    // Flüsse der Orte: Wasser in der Farbe der Karte von Ufer zu Ufer, über der bebauten Fläche und unter allen
    // Fahrbahnen – die Ortsdurchfahrt läuft als Brücke darüber
    // ebenso das Wasser unter den Brücken der Landstraßen und Autobahnen (so weit, wie die Welt es zeigt)
    for (const wasser of [...sc.towns.map((t) => t.river), ...(sc.waters || [])]) {
      if (!wasser) continue;
      const near = G(wasser.near);
      const far = G(wasser.far);
      const poly = near.slice();
      for (let i = far.length - 2; i >= 0; i -= 2) poly.push(far[i], far[i + 1]);
      this.area(ctx, poly, T.sea);
    }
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
      return { r, ab, X, k, hw, g: G(r.pts, mid), a: (r.role === 'cur' || r.role === 'ahead' ? 1 : 0.8) * r.fade };
    });
    for (const it of roads) {
      ctx.globalAlpha = base * it.a;
      this.band(ctx, it.g, it.hw + 1.8, it.ab ? T.hwyCase : T.roadCase);
    }
    // Reihenfolge: Straßen, Autobahn, dann was auf Brücken über ihr liegt (Querstraßen der Anschlussstellen, over)
    const layer = (it) => (it.r.over ? 2 : it.ab ? 1 : 0);
    for (const ly of [0, 1, 2]) {
      for (const it of roads) {
        const ab = it.ab;
        if (layer(it) !== ly) continue;
        if (ly === 2) {
          ctx.globalAlpha = base * it.a;
          this.band(ctx, it.g, it.hw + 1.8, ab ? T.hwyCase : T.roadCase);
        }
        ctx.globalAlpha = base * it.a;
        this.band(ctx, it.g, it.hw, ab ? T.hwy : T.road);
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
        const path = new Path2D();
        for (const [x, lw, dash, per] of it.X.lines) {
          const hw = Math.max((lw / 2) * q, 0.55);
          if (!dash) {
            ribbon(this.cam, G(pts, x), hw, this.gz0, this.gz1, path, false);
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
            const seg = G([da, xa, (da + db) / 2, (xa + xb) / 2, db, xb], x);
            ribbon(this.cam, seg, hw, this.gz0, this.gz1, path, false);
          }
        }
        ctx.fillStyle = it.ab ? lineCol : lineDark;
        ctx.fill(path);
      }
    }
    ctx.globalAlpha = base;
    // gefahrener Weg und Route (nach einem neuen Ziel wächst sie vom Auto aus nach vorn); eine Spur breit, wo es geht
    const wRt = clamp(1.9 * q, 3, 6);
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
    return { sc, G, q };
  }

  /** Aufrecht in der Nahansicht: Ortsnamen am Ortsanfang, Terminal, angesagte Ausfahrt, Zielpunkt. */
  drawCloseMarks(ctx, m, T, theme, w, h, close) {
    const { sc, G, q } = close;
    const band = Math.max(75 * q, 18);
    const o = [0, 0, 0];
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const mk of sc.marks) {
      const g = G([mk.d, mk.X]);
      if (g.length < 2) continue;
      this.cam.project(g[0], g[1], o);
      if (!(o[2] > 0) || o[1] < FOG_Y[1] - 20 || o[1] > h + 30 || o[0] < -60 || o[0] > w + 60) continue;
      const k = upright(o[2]);
      if (mk.type === 'town') {
        // Name links der Straße, wo das Ortsschild steht (nicht unter Ansage und Karten)
        const name = places[mk.place].name;
        const y = clamp(o[1], FOG_Y[1] + 20, h - GOAL.h - GOAL.gap - 20);
        if (Math.abs(y - o[1]) > 120) continue;
        ctx.font = `700 ${Math.round(21 * k)}px ${FONT}`;
        ctx.textAlign = 'right';
        const x = o[0] - band * o[2] - 10;
        ctx.strokeStyle = T.halo;
        ctx.lineWidth = 5;
        ctx.strokeText(name, x, y);
        ctx.fillStyle = T.text;
        ctx.fillText(name, x, y);
      } else if (mk.type === 'term') {
        ctx.save();
        ctx.translate(o[0], o[1]);
        ctx.scale(k, k);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = T.routeCase;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawTransitShape(ctx, mk.transit, 0, 0, 0.85, TRANSIT_COLOR[mk.transit] || '#4d86c6');
        ctx.restore();
      } else if (mk.type === 'park') {
        // Halt des Ladestopps: grüner Kreis mit Stecker
        ctx.save();
        ctx.translate(o[0], o[1]);
        ctx.scale(k, k);
        ctx.fillStyle = '#2f8f4e';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawTurnIcon(ctx, 'stop', 0, 0, 26, '#ffffff');
        ctx.restore();
      } else if (mk.type === 'kaugummi') {
        // der Kaugummiautomat an seinem Platz rechts der Straße (world/xxl/kaugummi.js)
        drawKaugummi(ctx, o[0] + 18 * k, o[1] - 16 * k, 20 * k);
      } else if (mk.type === 'river') {
        // Name des Flusses auf dem Wasser rechts neben der Brücke
        drawRiverName(ctx, mk.name, o[0], o[1], 0, Math.round(RIVER_NAME.close * k), T.seaText, T.sea);
      } else if (mk.type === 'exit') exitButton(ctx, o[0], o[1], T, k, tagOf(mk.name), false, w);
      else if (mk.type === 'pin') drawFlag(ctx, o[0], o[1], flagPop(m) * k, theme === 'dark' ? '#e6e8eb' : '#1d1f22');
    }
    ctx.textAlign = 'left';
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
    this.band(ctx, G, 6.5, T.routeCase);
    this.band(ctx, G, 4.5, T.route);
    // Überfahrten auf der Route gestrichelt in ihrer Farbe
    for (const mp of L.map) {
      if (mp.kind !== 'transit' || mp.a1 < a0) continue;
      const g = this.ground(L.slice(Math.max(mp.a0, a0), Math.min(mp.a1, a1)));
      this.band(ctx, g, 4.5, '#ffffff');
      this.band(ctx, dashes(g, 10, 10), 3.5, T.route);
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

  /** Ortsnamen und Autobahnschilder, ohne dass sich etwas überdeckt; Karten, Auto, Fahne und Handlungsknopf bleiben frei. */
  drawLabels(ctx, m, T, w, h, flagAt, tags, visited) {
    const tv = this.tv;
    const v = this.view;
    const b = bucketOf(v.scale);
    const vis = visiblePlaces(b);
    const bs = bucketScale(b);
    const yTop = this.cam.k > 0 ? FOG_Y[1] : 0;
    const [x0, y0, x1, y1] = tv.bounds(40, yTop);
    const o = [0, 0, 0];
    const cands = [];
    const dots = [];
    let n = 0;
    for (const i of vis) {
      const p = PLACE_BY_INDEX[i];
      if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
      tv.toScreen(p.x, p.y, o);
      if (!(o[2] > 0) || o[1] < yTop - 30 || o[1] > h + 30 || o[0] < -200 || o[0] > w + 200) continue;
      const k = upright(o[2]);
      const city = isCity(p);
      const size = Math.round((city ? 21 : 18) * k);
      const font = `${city ? 700 : 600} ${size}px ${FONT}`;
      ctx.font = font;
      const tw = ctx.measureText(p.name).width;
      const r = dotRadius(p, bs) * 1.3 * o[2];
      dots.push({ x: p.x, y: p.y, r });
      cands.push({ x: p.x, y: p.y, w: tw + 6, h: size + 4, r, key: 'p' + i, text: p.name, font, imp: p.imp + (i === m.trip.target ? 10 : 0) });
      if (++n > 60) break;
    }
    // Schilder: Mitte der Autobahn-Etappen im Bild (die längsten zuerst), höchstens sechs
    const shields = [];
    for (const mk of netData().marks) {
      if (mk.kind !== 'ab' && mk.kind !== 'land') continue;
      if (mk.x < x0 || mk.x > x1 || mk.y < y0 || mk.y > y1) continue;
      if (mk.len * v.scale < 140) continue;
      tv.toScreen(mk.x, mk.y, o);
      if (!(o[2] > 0) || o[1] < yTop) continue;
      shields.push({ x: mk.x, y: mk.y, w: 0, h: Math.round(26 * upright(o[2])), r: 0, key: 's' + mk.edge, text: mk.text, kind: mk.kind, imp: 6.5 });
      if (shields.length >= 6) break;
    }
    for (const s of shields) {
      ctx.font = `700 ${Math.round(s.h * 0.62)}px ${FONT}`;
      s.w = Math.max(s.h * 1.25, ctx.measureText(s.text).width + s.h * 0.55) + 4;
    }
    const all = cands.concat(shields).sort((a, c) => c.imp - a.imp);
    // frei bleiben: Dunst und Ansage oben, Karten unten, Auto, Fahne
    const avoid = [[0, 0, w, Math.max(this.top, yTop)], [0, h - GOAL.h - GOAL.gap - 6, w, h], [w / 2 - 34, h * this.carY - 30, w / 2 + 34, h * this.carY + 26]];
    if (flagAt) avoid.push([flagAt[0] - 6 * flagAt[2], flagAt[1] - 40 * flagAt[2], flagAt[0] + 26 * flagAt[2], flagAt[1] + 4]);
    for (const r of tags) avoid.push(r);
    const placed = placeLabels(tv, all, { dots, avoid, pad: 6, gap: 4, prev: this.prev });
    const prev = new Map();
    for (const L of placed) {
      const c = L.c;
      prev.set(c.key, L.spot);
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
    // besuchte Orte: ein Herz statt des Punkts; Orte mit Kaugummiautomat (world/xxl/kaugummi.js): oben links daneben
    // ein kleiner Automat
    for (const c of cands) {
      const i = +c.key.slice(1);
      tv.toScreen(c.x, c.y, o);
      if (!(o[2] > 0 && o[0] > -10 && o[1] > yTop && o[0] < w + 10 && o[1] < h + 10)) continue;
      const k = upright(o[2]);
      if (visited && i !== m.trip.target && visited[places[i].key] > 0) drawHeart(ctx, o[0], o[1], (c.r / o[2]) * 1.25 * k, T.heart, '#ffffff');
      if (hatAutomat(places[i])) {
        const d = Math.max(c.r, 5 * k) + 6 * k;
        drawKaugummi(ctx, o[0] - d, o[1] - d, 8 * k);
      }
    }
  }

  /**
   * Die Ansage oben in einer einzigen Zeile: links der Pfeil, daneben der Satz aus naviLine – die Entfernung fett
   * vorn, dann was dort zu tun ist, die Nummer der Ausfahrt im Kästchen der Tafeln. Passt der Satz nicht, wird die
   * Schrift kleiner, dann tritt die kürzere Fassung an (Ort statt Brunnen, „bei“ statt „bei Ausfahrt“), zuletzt wird
   * der Name gekürzt. Liefert den gezeigten Text (für Prüfstände).
   */
  drawBanner(ctx, ins, w, theme, hop) {
    const x = 14;
    const y = LINE.y;
    const bw = w - 28;
    const bh = LINE.h;
    ctx.fillStyle = CARD[theme];
    rrect(ctx, x, y, bw, bh, 16);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    rrect(ctx, x + 8, y + 8, bh - 16, bh - 16, 11);
    ctx.fill();
    drawTurnIcon(ctx, hop ? hop.kind : ins.turn === 'none' ? 'straight' : ins.turn, x + bh / 2, y + bh / 2, bh - 24, '#ffffff');
    const tx = x + bh + 6;
    const room = x + bw - 14 - tx;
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
      for (let k = 1; k >= 0.7 - 1e-9; k -= 0.04) {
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
      ctx.fillStyle = q.name ? '#ffffff' : '#c9d6ff';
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
    // Streifen und Minute der Ankunft gehören der Fahrt: Der NaviScreen lebt so lange wie das Cockpit, jede Fahrt bringt
    // ein neues NavModel (main/fahrt.js xxlStart). (Audit 8, Befund K4, 16.12.2026: beide hingen nur an der Nummer des
    // Ziels – eine neue Fahrt zum Ort des letzten Ziels begann mit dem Streifen der vorigen, teilgefüllt, und mit ihrer
    // Minute der Ankunft.)
    if (this.fahrt !== m) {
      this.fahrt = m;
      this.progress = { target: -1, km: 0 };
      this.arrival = { target: -1, min: 0 };
    }
    if (trip.target < 0 || !m.route) {
      // derselbe Kilometerzähler wie HUD und Pause-Karte
      const odo = 'Gefahren: ' + fmtOdo(trip.km);
      ctx.font = `500 18px ${FONT}`;
      const ow = ctx.measureText(odo).width;
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText(odo, x + bw - 16, mid);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#c9d6ff';
      ctx.fillText(shrink(ctx, nav.wait || '⏳ Warte auf das nächste Gebot …', bw - ow - 50, 600, 20, 16), x + 16, mid);
      return;
    }
    const pl = places[trip.target];
    const km = m.remainingKm(ins);
    // Ankunft = Uhr + Reisezeit des Rests (ins.clock: Sekunden der Uhr im Tempo, das die Fahrt je Abschnitt annimmt)
    const eta = nav.eta || (isFinite(ins.clock) && nav.clockMin !== undefined ? 'Ankunft ' + clock(this.arrivalMinute(trip.target, nav.clockMin + ins.clock / 60)) : '');
    // die Entfernung zum Ziel in Worten: dieselbe wie in der HUD-Zeile und, im Zielort, in der Ansage (fmtDistance)
    const right = ins.toTarget + (eta ? ' · ' + eta : '');
    ctx.font = `600 20px ${FONT}`;
    const rw = ctx.measureText(right).width;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(right, x + bw - 16, mid - 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c9d6ff';
    // das Ziel: der Brunnen und sein Ort, der Name wie auf der Ortstafel; lange Namen kleiner gesetzt, nie um einen
    // Zusatz gekürzt – passt beides nicht, steht der Ort allein da
    ctx.fillText(shrink(ctx, prefer(ctx, '⛲ ' + goalName(pl), '⛲ ' + pl.name, bw - rw - 46, 700, 15), bw - rw - 46, 700, 21, 15), x + 16, mid - 1);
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
    const head = ins.head && ins.turn === hop.kind ? ins.head : HOP_HEAD[hop.kind];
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

/** Text in die Breite: erst die Schrift von px bis minPx verkleinern, dann kürzen (setzt ctx.font). */
/** text, wenn er in der kleinsten Schrift (minPx) in maxW passt, sonst alt (wo es eines gibt). */
function prefer(ctx, text, alt, maxW, weight, minPx) {
  if (!alt) return text;
  ctx.font = `${weight} ${minPx}px ${FONT}`;
  return ctx.measureText(text).width <= maxW ? text : alt;
}

function shrink(ctx, text, maxW, weight, px, minPx) {
  for (let size = px; size >= minPx; size--) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    if (ctx.measureText(text).width <= maxW) return text;
  }
  return fit(ctx, text, maxW);
}

function clock(min) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

/** Striche auf einem Boden-Linienzug: je dash Bezugs-Bildpunkte Strich, gap Lücke (NaN trennt die Striche). */
function dashes(G, dash, gap) {
  const out = [];
  let acc = 0;
  let on = true;
  let open = false; // ein Strich ist begonnen (sein Anfang steht in out)
  const n = G.length / 2;
  for (let i = 0; i + 1 < n; i++) {
    let ax = G[i * 2];
    let az = G[i * 2 + 1];
    const bx = G[i * 2 + 2];
    const bz = G[i * 2 + 3];
    if (Number.isNaN(ax) || Number.isNaN(bx)) {
      // Lücke im Linienzug: der Strich endet hier und geht dahinter weiter
      if (open) out.push(NaN, NaN);
      open = false;
      continue;
    }
    let len = Math.hypot(bx - ax, bz - az);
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
  }
  return out;
}
