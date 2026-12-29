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
//   beschriftung – welche Aufschrift ein Fahrzeug trägt: Plane, Heck, Tafel, Aufkleber, Kennzeichen (models/vehicles.js
//                  neuBeschriften, seit dem 22.12.2026)
//   spendentexte – was Zuschauer zu ihrer Spende schreiben (game/spendentexte.js, seit dem 22.12.2026)
//   fundstuecke – was in der Mysterybox, im Paket und im Laden steckt (game/gags.js, seit dem 22.12.2026)
//   kleinraids   – wann welcher kleine Streamer mit wie vielen Leuten raidet (game/kleine.js, seit dem 23.12.2026)
//   gaeste       – welche Fans als Nächstes in Speyer einen Glückskeks bekommen (game/erlebnis.js, seit dem 29.12.2026)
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
    /** Wie oft die Folge schon von vorn begann (stapel: dann ist auch der Stapel wieder neu). */
    saat: 0,
    random,
    rand: (a = 0, b = 1) => a + random() * (b - a),
    randInt: (a, b) => Math.floor(a + random() * (b + 1 - a)),
    pick: (arr) => arr[Math.floor(random() * arr.length)],
    chance: (p) => random() < p,
    /** Die Folge beginnt beim nächsten Wurf von vorn (aus dem aktuellen Keim). */
    neu() {
      r = null;
      q.saat++;
    },
  };
  quellen.set(bereich, q);
  return q;
}

/**
 * Ein Stapel aus liste, gemischt aus dem Bereich q: Jeder Eintrag kommt einmal dran, bevor sich einer wiederholt, danach
 * kommt alles Verbrauchte neu gemischt unter das, was noch liegt. Liefert eine Funktion: ziehen(passt) gibt den nächsten
 * Eintrag, für den passt(eintrag) gilt (was nicht passt, bleibt liegen), oder null, wenn keiner in der Liste passt. Nie
 * kommt zweimal derselbe hintereinander, außer es passt nur einer. Beginnt der Bereich von vorn (zufallKeim), beginnt
 * auch der Stapel neu.
 */
export function stapel(q, liste) {
  let rest = [];
  let saat = -1;
  let zuletzt = -1;
  const nachlegen = () => {
    const neu = liste.map((_, i) => i).filter((i) => !rest.includes(i));
    for (let i = neu.length - 1; i > 0; i--) {
      const j = q.randInt(0, i);
      [neu[i], neu[j]] = [neu[j], neu[i]];
    }
    rest = [...neu, ...rest];
  };
  // Die oberste Karte, die passt. Die zuletzt gezogene liegt nur gleich nach dem Nachlegen wieder im Stapel und ist dann
  // erst an der Reihe, wenn keine andere passt. (Codex, 22.12.2026: Früher tauschte das Mischen nur die oberste Karte.
  // Passte sie nicht, konnte die nächste passende wieder die zuletzt gezogene sein.)
  const suche = (passt) => {
    let doppelt = -1;
    for (let i = rest.length - 1; i >= 0; i--) {
      if (passt && !passt(liste[rest[i]])) continue;
      if (rest[i] !== zuletzt) return i;
      doppelt = i;
    }
    return doppelt;
  };
  return (passt = null) => {
    if (saat !== q.saat) {
      saat = q.saat;
      rest = [];
      zuletzt = -1;
    }
    let i = suche(passt);
    if (i < 0) {
      nachlegen();
      i = suche(passt);
      if (i < 0) return null;
    }
    [zuletzt] = rest.splice(i, 1);
    return liste[zuletzt];
  };
}

/** Eine eigene Folge rnd (folge) als Quelle für stapel: für alles, was sich je Stream selbst sät. */
export const wuerfel = (rnd) => ({ saat: 0, randInt: (a, b) => Math.floor(a + rnd() * (b + 1 - a)) });

/** n Zeitpunkte zwischen von und bis (Sekunden), gewürfelt mit rnd: in jedem der n gleich langen Abschnitte einer. */
export const verteilt = (rnd, n, von, bis) => Array.from({ length: n }, (_, i) => von + ((bis - von) * (i + rnd())) / n);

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
