// Schrift im Linksverkehr (world/spiegel.js: dort wird die Welt gespiegelt gezeichnet). Ohne Abhängigkeiten, damit
// auch die Texturen der untersten Schicht (textures.js, Modelle, Baukästen) sich anmelden können.
//
// Schrift auf Tafeln, Kennzeichen und Planen stünde im gespiegelten Bild in Spiegelschrift. Jede Leinwand-Textur mit
// Schrift meldet sich deshalb hier an (schriftTextur); solange gespiegelt wird, zeigt sie eine Kopie ihrer Leinwand, in
// der die Felder mit Schrift (zellen, Pixel-Rechtecke [x, y, w, h]; ohne: die ganze Leinwand) an Ort und Stelle
// seitenverkehrt sind. So liest sich die Schrift im Bild richtig herum, und was nicht in einem Feld liegt (der Pfeil
// einer Ausfahrt-Tafel), bleibt mitgespiegelt: Die Ausfahrt geht im Linksverkehr nach links ab.

import { leinwandLesbar } from './lesbar.js';

/**
 * Leinwand für ein Bild, das einmal gemalt wird und dann auf die Grafikkarte geht: Schilder, Tafeln, Planen. Sie liegt im
 * Hauptspeicher (willReadFrequently). Sonst malt Chromium auf der Grafikkarte und liest das Bild für eine sRGB-Textur erst
 * zurück (dasselbe wie in cockpit/livecanvas.js): Auf dem Laptop des Eigentümers kostete eine neue Tafel von 1024 × 512
 * Punkten 10 ms, so sind es 4 (gemessen am 29.12.2026, #549). Was während der Fahrt entsteht, gehört auf so eine.
 */
export function schildLeinwand(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  // (die Art der Leinwand legt der erste Aufruf fest, jeder spätere gibt denselben Stift)
  c.getContext('2d', { willReadFrequently: true });
  return c;
}

const SCHRIFT = new Set();
let schriftAn = false;

// (alt: die Leinwand einer früheren Kopie, sie wird wieder benutzt)
function spiegelLeinwand(src, zellen, alt) {
  const c = alt && alt !== src ? alt : schildLeinwand(src.width, src.height);
  const ctx = c.getContext('2d');
  if (!ctx) return src;
  const felder = zellen || [[0, 0, src.width, src.height]];
  if (c === alt) ctx.clearRect(0, 0, src.width, src.height);
  ctx.drawImage(src, 0, 0);
  for (const feld of felder) spiegelFeld(ctx, src, feld);
  return c;
}

/** Das Feld [x, y, w, h] der Leinwand src seitenverkehrt an dieselbe Stelle von ctx. */
function spiegelFeld(ctx, src, [x, y, w, h]) {
  const x0 = Math.max(0, Math.floor(x));
  const x1 = Math.min(src.width, Math.ceil(x + w));
  const y0 = Math.max(0, Math.floor(y));
  const y1 = Math.min(src.height, Math.ceil(y + h));
  if (x1 <= x0 || y1 <= y0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.clip();
  ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
  ctx.translate(x0 + x1, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  ctx.restore();
}

/**
 * Wie spiegelFeld, für ein einzelnes Feld in der Fahrt: über seine Bildpunkte. drawImage hielte die ganze Leinwand fest, und
 * der nächste Strich auf ihr legte erst eine Kopie davon an (2048 × 2048: 10 bis 14 ms je Feld vor einem Ort in England,
 * so sind es 1 bis 2).
 */
function spiegelZelle(ctx, src, [x, y, w, h]) {
  const von = src.getContext('2d');
  if (!von.getImageData || !ctx.putImageData || !leinwandLesbar()) return spiegelFeld(ctx, src, [x, y, w, h]);
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const breit = Math.min(src.width, Math.ceil(x + w)) - x0;
  const hoch = Math.min(src.height, Math.ceil(y + h)) - y0;
  if (breit <= 0 || hoch <= 0) return;
  const bild = von.getImageData(x0, y0, breit, hoch);
  const punkte = new Uint32Array(bild.data.buffer);
  for (let z = 0; z < hoch; z++) punkte.subarray(z * breit, (z + 1) * breit).reverse();
  ctx.putImageData(bild, x0, y0);
}

function zeige(e, on) {
  if (on && !e.mir) {
    e.mir = spiegelLeinwand(e.orig, e.zellen, e.alt);
    e.alt = null;
  }
  const img = on ? e.mir : e.orig;
  if (e.tex.image === img) return;
  e.tex.image = img;
  e.tex.needsUpdate = true;
  for (const b of e.blicke) b.needsUpdate = true;
}

/**
 * Leinwand-Textur tex mit Schrift anmelden (zellen: die Felder mit Schrift, [x, y, w, h] in Pixeln; ohne: die ganze
 * Leinwand). Gibt tex zurück. Wird die Leinwand danach neu beschrieben, muss schriftNeu folgen (sonst zeigt die
 * gespiegelte Welt weiter die alte Kopie).
 */
export function schriftTextur(tex, zellen = null) {
  if (!tex || !tex.image || typeof document === 'undefined') return tex;
  const e = { tex, orig: tex.image, mir: null, alt: null, zellen, blicke: [] };
  SCHRIFT.add(e);
  tex.addEventListener('dispose', () => SCHRIFT.delete(e));
  if (schriftAn) zeige(e, true);
  return tex;
}

/**
 * Die Leinwand der angemeldeten Textur tex wurde neu beschrieben (die Laufschrift der Polizei, models/vehicles.js): die
 * gespiegelte Kopie verwerfen, solange gespiegelt wird gleich neu bilden, und die Textur neu hochladen lassen.
 * (Audit 9, Befund RD4, 16.12.2026: Die Laufschrift meldete sich nie an, weil sie je Einsatz neu beschrieben wird –
 * im Linksverkehr stand sie in Spiegelschrift.)
 */
export function schriftNeu(tex) {
  for (const e of SCHRIFT) {
    if (e.tex !== tex) continue;
    if (e.mir) e.alt = e.mir;
    e.mir = null;
    zeige(e, schriftAn);
    for (const b of e.blicke) b.needsUpdate = true;
  }
  tex.needsUpdate = true;
}

/**
 * Nur das Feld [x, y, w, h] der angemeldeten Leinwand wurde neu beschrieben: Es kommt in die gespiegelte Kopie, wenn
 * gerade gespiegelt wird. Hochladen muss es, wer es beschrieben hat (world/kit/schilder-sprachen.js: ein Blatt mit fast
 * zweihundert Feldern, das während der Fahrt Feld für Feld entsteht).
 */
export function schriftZelle(tex, feld) {
  for (const e of SCHRIFT) {
    if (e.tex !== tex) continue;
    if (!schriftAn) {
      if (e.mir) e.alt = e.mir;
      e.mir = null;
    } else if (e.mir) spiegelZelle(e.mir.getContext('2d'), e.orig, feld);
    else zeige(e, true);
  }
}

/**
 * Blick auf ein Feld [x, y, w, h] (Pixel) der angemeldeten Textur tex: eine Textur mit eigenem Ausschnitt, die sich
 * die Leinwand mit ihr teilt – auf der Grafikkarte ist es eine (die Aufschriften der Fahrzeuge, models/aufschriften.js).
 * Beim Umschalten in den Linksverkehr lädt sie mit neu hoch. Ein neuer Blick lädt die ganze Leinwand noch einmal hoch,
 * sobald sie schon auf der Karte liegt: alle vor dem ersten Bild anlegen.
 */
export function schriftBlick(tex, [x, y, w, h]) {
  const b = tex.clone();
  const { width: W, height: H } = tex.image;
  b.repeat.set(w / W, h / H);
  b.offset.set(x / W, 1 - (y + h) / H);
  for (const e of SCHRIFT) if (e.tex === tex) e.blicke.push(b);
  return b;
}

/** Alle angemeldeten Schriften umschalten (main.js beim Wechsel der Spiegelung, in der Abblende der Überfahrt). */
export function schriftSpiegeln(on) {
  schriftAn = on;
  for (const e of SCHRIFT) zeige(e, on);
}

/** Wie viele Texturen mit Schrift angemeldet sind (Prüfstand). */
export const schriftZahl = () => SCHRIFT.size;

// Felder mit Schrift sammeln: Zeichnungen, in denen auch Richtungspfeile stehen (Wegweiser, Vorwegweiser,
// Ausfahrt), melden ihre Schriftfelder mit schriftFeld; nur die werden dann zurückgespiegelt.
let sammler = null;

/** Rechteck (x, y, w, h im Maß der Zeichnung, ohne Drehung) als Feld mit Schrift melden, falls gerade gesammelt wird. */
export function schriftFeld(ctx, x, y, w, h) {
  if (!sammler) return;
  const m = ctx.getTransform ? ctx.getTransform() : null;
  const a = m ? m.a : 1;
  const d = m ? m.d : 1;
  const e = m ? m.e : 0;
  const f = m ? m.f : 0;
  const x0 = a * x + e;
  const x1 = a * (x + w) + e;
  const y0 = d * y + f;
  const y1 = d * (y + h) + f;
  sammler.push([Math.min(x0, x1) - 2, Math.min(y0, y1) - 2, Math.abs(x1 - x0) + 4, Math.abs(y1 - y0) + 4]);
}

/** fn() zeichnen lassen und die dabei gemeldeten Schriftfelder liefern (leer: keine gemeldet). */
export function sammleFelder(fn) {
  const vor = sammler;
  sammler = [];
  try {
    fn();
    return sammler;
  } finally {
    sammler = vor;
  }
}
