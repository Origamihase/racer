// Eigener Zufall je Bereich (Code-Audit 6, Befund 5). Bis zum 14.12.2026 würfelte das ganze Spiel aus einem
// gemeinsamen Math.random: Jeder Regentropfen, jeder Ton und jeder Spurwechsel im Verkehr verschob die Folge für die
// Gebote, den Chat und die Gags – ein Spiel mit 60 Bildern je Sekunde würfelte anders als eines mit 30, und jede neue
// Stelle irgendwo machte Prüfstände rot, die nur mit Glück grün waren. Damit Bilder und Prüfstände trotzdem
// vergleichbar blieben, trug der Spielcode eigene Technik nur dafür (ohneWurf, bisher, schuld, keinWuerfel).
//
// Jetzt zieht jeder Bereich aus seiner eigenen Folge, mit eigenem Keim aus dem Keim des Streams (zufallKeim, Game.start).
// Was ein Bereich würfelt, ändert nichts an den anderen:
//   optik       – nur fürs Auge und Ohr: Regen, Spritzwasser, Klänge, Konfetti, Pappkartons, NOMIs Blinzeln
//   verkehr     – Verkehr auf der Autobahn: Spuren, Tempo, Spurwechsel, Fahrzeugarten, Drängler (world/traffic.js)
//   fahrzeugbau – Farbe, Kennzeichen und Kennungen eines neu gebauten Fahrzeugs des Verkehrs (auch des Gegenverkehrs)
//   gegenverkehr – Gegenverkehr abseits der Autobahn: Art, Tempo und Abstand (world/xxl/gegenverkehr.js; bis zum
//                  16.12.2026 eine eigene Folge mulberry32(1121), nie neu gesät: Audit 8, Befund W3)
// Eigen waren schon vorher der Chat (chatRnd) und die Saaten von Gags, Memes, Stammgästen und Co. Was noch aus
// Math.random zieht: die Wirtschaft (Gebote), die Ereignisse des Streams und der Bau der Welt (mit ohneWurf und den
// Zählern abgeschirmt); sie folgen als eigene Bereiche, Schritt für Schritt. Zwei Würfe beim Laden der Seite bleiben
// mit Absicht beim echten Zufall: die Kennung des Tabs (zwei Tabs sollen sich unterscheiden) und der Schmutz der
// Scheibe (jede Sitzung ein anderer).
import { hashString, mulberry32 } from './util.js';

// der Keim aller Bereiche: fest, bis ein Stream beginnt (Game.start setzt ihn aus seinem Keim)
let stamm = 0x5eed1234;
const quellen = new Map();

/**
 * Eine eigene Folge des Streams aus dem Keim k, wie mulberry32(k): die Bereiche hier, der Chat (Game.chatRnd), Gags,
 * Memes, Stammgäste, Wetten, Lava, Kaugummi, Baustelle und Muster. Nur für die Rüttel-Probe (tools/lib/ruettel.mjs):
 * Steht globalThis.__RUETTEL = K, wirft die Folge vor ihrem ersten Wurf K Würfe weg wie jeder Würfel, den ein
 * Prüfstand Math.random zuweist. Im Spiel steht dort nichts, die Folge bleibt dieselbe. (Code-Audit 9, Befund WT9,
 * 16.12.2026: Die Probe verschob nur Math.random. Mit jedem Bereich, der aus ihm auszog, schrumpfte, was sie prüft.)
 */
export function folge(k) {
  const r = mulberry32(k);
  for (let i = globalThis.__RUETTEL | 0; i > 0; i--) r();
  return r;
}

/** Ein Keim für alle Bereiche (Game.start): Jeder Bereich beginnt seine Folge von vorn, aus diesem Keim und seinem Namen. */
export function zufallKeim(k) {
  stamm = k >>> 0;
  for (const q of quellen.values()) q.neu();
}

/**
 * Die Zufallsquelle eines Bereichs: random() wie Math.random, dazu rand(a, b), randInt(a, b), pick(liste) und
 * chance(p) wie in util.js – nur aus der eigenen Folge.
 */
export function zufall(bereich) {
  let q = quellen.get(bereich);
  if (q) return q;
  let r = null;
  const random = () => {
    if (!r) r = folge((hashString(bereich) ^ stamm) >>> 0);
    return r();
  };
  q = {
    bereich,
    random,
    rand: (a = 0, b = 1) => a + random() * (b - a),
    randInt: (a, b) => Math.floor(a + random() * (b + 1 - a)),
    pick: (arr) => arr[Math.floor(random() * arr.length)],
    chance: (p) => random() < p,
    /** Die Folge beginnt beim nächsten Wurf von vorn (aus dem aktuellen Keim). */
    neu() {
      r = null;
    },
  };
  quellen.set(bereich, q);
  return q;
}

/** f() mit der Folge eines Bereichs als Math.random (für Code, der Math.random selbst aufruft, etwa der Bau eines Fahrzeugs). */
export function mitZufall(q, f) {
  const alt = Math.random;
  Math.random = q.random;
  try {
    return f();
  } finally {
    Math.random = alt;
  }
}
