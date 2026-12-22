// BrunnenTV-Spezialfolgen, Sprachversionen und der 1. FC Brunnen-Fanclub (der Besitzer am 05.12.2026 zur Auswertung
// des YouTube-Kanals @BrunnenTV: „muss alles ins Game“). Jede Zeile hier hat ihren Grund in einem echten Video des
// Kanals (wissensarchiv/brunnentv/befunde.md, Whisper-Transkripte in wissensarchiv/whisper/):
//
// - Spezialfolgen: „BrunnenTV Spezial: Die Oker in Braunschweig“ (JWG3BIkmZS8, 2017: ein Fluss ist der größte
//   Brunnen der Stadt, „200 Meter breit, 300 Meter lang. Heute leider außer Betrieb, aber trotzdem ist es ein
//   Brunnen“), „Fountains of Bellagio | BrunnenTV-Spezial“ (7W0WPWAvPNs, 2019: Wassershow mit Musik, „Willkommen Leute
//   zu diesem BrunnenTV Special“), „Stickstoff-Brunnen | BrunnenTV-Spezial“ (PAZt2AIKsKw, 2020: „Ein Brunnen ohne
//   Wasser und das sieht trotzdem so aus“, „Oh, vorbei.“). Zum Wasserspiel gehören das „Farbenspiel mit dieser schönen
//   Musik“ auf Teneriffa (nVVQcC42Puw) und der Lichterbrunnen in Magdeburg (shbl96VNo1U: „so muss ein Brunnen
//   aussehen“).
// - Sprachversionen: „Willkommen auf FountainTV! … die englische Version von BrunnenTV“ (O7rL1U_QoIY, Los Angeles
//   2022), „Danske version! Danske!“ (4qD9e5UTpTw, Flensburg 2021), der Luxemburgisch-Versuch mit „Ich weiß nichts,
//   keine Sprache“ (hgZQ7AFc92k, 2021), das „niederländische Brünnchen“ (v7l7faMz158, Dinxperlo 2018).
// - Fanclub: „endlich bin ich unterwegs mit dem Brunnen-Fanclub … Macht mit beim ersten FC Brunnen-Fanclub. Wir
//   besuchen zusammen die schönsten Brunnen.“ (PKuQN8XRfok, Bilbao 2019).
//
// Der Ruf „Schöner Brunnen!“ bleibt in jeder dieser Folgen, wie er ist (der Besitzer, 27.11.: „sonst ist es kein
// BrunnenTV“): Eine Spezialfolge, Sprachversion oder Fanclub-Folge ersetzt nur den Gruß davor (gruss), die Eröffnung
// (eroeffnung, liest der Gruß der Folge, falls es eine gibt) und OMIs Satz danach (omi). Die Texte sagen nichts über
// den Brunnen, was er nicht zeigt: Das Wasserspiel und der Stickstoffnebel sind wirklich zu sehen (scenes/tv.js).
// Platzhalter: {ort}, {n} (Folge), {fluss}, {dieFluss} (mit Artikel: „die Oker“, „der Main“), {Fluss} (dasselbe am
// Satzanfang: „Die Oker“), {m} (Mitglieder).
// Reine Daten und Logik ohne Grafik (läuft unter Node, tools/spezialfolgen-test.mjs).
import { waterData } from '../map/water.js';
import { project } from '../map/graph.js';

// --- Spezialfolgen ------------------------------------------------------------------------------------------------

/** Jubiläumsfolgen: Sie sind immer ein Wasserspiel-Spezial (danach jede fünfzigste). */
export const JUBILAEEN = [10, 25, 50, 75, 100];
export const isJubilaeum = (n) => JUBILAEEN.includes(n) || (n > 100 && n % 50 === 0);

export const WASSERSPIEL = {
  key: 'wasserspiel',
  name: 'BrunnenTV Spezial: Wasserspiel',
  icon: '🎶',
  // (Adam sagte „Leute“; die Zuseher heißen im Spiel Partypeople: der Eigentümer, 22.12.2026)
  eroeffnung: 'Willkommen Partypeople zu diesem BrunnenTV Spezial!',
  gruss: ['Ein Farbenspiel mit dieser schönen Musik!', 'Guckt euch das Licht an!', 'Wie das Licht nach oben geht!'],
  omi: [
    'Folge {n}, ein Jubiläum: Wasserspiel mit Musik, wie am Bellagio in Las Vegas.',
    'Ein Farbenspiel mit dieser schönen Musik. So muss ein Brunnen aussehen.',
    'Jubiläumsfolge {n}! Licht nach oben, Musik dazu. Das ist BrunnenTV Spezial.',
  ],
  chat: ['Zauberei! ✨', 'Wie am Bellagio 😱', 'Farbenspiel 🌈🎶', 'Das ist pure Natur 😂', 'Folge {n}! 🎉', 'So muss ein Brunnen aussehen 😍'],
};

export const FLUSS = {
  key: 'fluss',
  name: 'BrunnenTV Spezial: {Fluss}',
  icon: '🌊',
  gruss: ['Der größte Brunnen hier: {dieFluss}!', 'Ist das ein Brunnen? Ja: {dieFluss}!', '{Fluss}: ein Brunnen!'],
  // (OMI nimmt den ersten, der unter OMI_MAX Zeichen bleibt)
  omi: [
    '{Fluss}: 200 Meter breit, 300 Meter lang. Heute außer Betrieb, trotzdem ein Brunnen.',
    '200 Meter breit, 300 Meter lang. Außer Betrieb, aber trotzdem ein Brunnen.',
  ],
  chat: ['Ist ein Brunnen, ist ein Brunnen, ist ein Brunnen 😂', 'Der Fluss zählt?! 😂', '200 Meter breit 😂', 'Wie die Oker in Braunschweig!', 'BrunnenTV Spezial 🌊'],
  // so nah muss ein Fluss am Ortspunkt fließen (km), so oft kommt die Folge, wenn einer da ist (ab Folge ab)
  km: 1.2,
  chance: 0.12,
  ab: 3,
  laender: ['DE', 'AT', 'CH', 'LU', 'LI'],
};

export const STICKSTOFF = {
  key: 'stickstoff',
  name: 'BrunnenTV Spezial: Brunnen ohne Wasser',
  icon: '🧪',
  gruss: ['Ein Brunnen ohne Wasser!', 'Heute: Stickstoff statt Wasser!'],
  omi: ['Ein Brunnen ohne Wasser, und das sieht trotzdem so aus. Oh, vorbei.', 'Stickstoff statt Wasser. Schön, solange es dampft. Oh, vorbei.'],
  chat: ['STICKSTOFF 🧪', 'Wo hat er den Stickstoff her?! 😂', 'Labor-Vibes 🧪'],
  // nach dem Nebel
  chatNach: ['Oh, vorbei 😢', 'So wie mit Anneliese 😂', 'Vorbei! 😭'],
  // nur an Brunnen, die heute leer sind (tv.zustand, Herrn Schönnbruns Suche), so oft. Nicht an einem, der nur aus
  // ist: Dessen Becken steht voll Wasser, und „Ein Brunnen ohne Wasser“ wäre falsch (Michael, 17.12.2026, Bild aus
  // Haidt: „aber er hat doch Wasser“). Die Chance ist dafür höher als früher (0,4 an aus oder leer).
  zustaende: ['leer'],
  chance: 0.7,
  // der Nebel: ab so vielen Sekunden nach dem Ruf, so lange (scenes/tv.js nebelAt)
  nebel: { ab: 0.4, dauer: 3.6 },
};

/**
 * Das BrunnenTV-Comeback in Valletta (Besitzer, 08.12.2026, Idee 4 aus dem Wissensarchiv): Malta, 07.06.2018, am
 * Tritonenbrunnen vor dem Stadttor (https://youtu.be/XuR-yL3Ily0?t=18304, 5:05:04: „Das ist wirklich ein guter Brunnen.
 * Da kann man nichts sagen.“). Der Chat: „BrunnenTV, Chance für ein Comeback, Adam“, „Der ist ja schöner als der
 * Schöne Brunnen“ (5:05:34). Dann die Folge (5:08:16): „Hier auf Malta habe ich den definitiven Brunnen gefunden.“
 * Davor erklärt Adam den Neuen, was BrunnenTV ist (5:07:44, erklaerung: steht im Album bei dieser Folge). Nur die erste
 * Folge an diesem Brunnen, und nur, wenn er an ist; die Texte sagen nichts über die Figur (die zeigt das Modell).
 */
export const VALLETTA = {
  key: 'valletta',
  name: 'BrunnenTV Spezial: Der definitive Brunnen',
  icon: '🏆',
  orte: ['Valletta'],
  gruss: ['Hier auf Malta: der definitive Brunnen!', 'Das ist wirklich ein guter Brunnen!', 'Da kann man echt nichts sagen!'],
  omi: [
    'Malta, 2018: das BrunnenTV-Comeback. Hier fand Herr Schönnbrun den definitiven Brunnen.',
    'Nach dem Schönen Brunnen in Nürnberg nun der definitive Brunnen. Da kann man nichts sagen.',
  ],
  chat: ['BrunnenTV, Chance für ein Comeback! 🔥', 'Der ist ja schöner als der Schöne Brunnen! 😱', 'Schöner Brunnen, let’s go!', 'Das ist mal ein Brunnen! 😍'],
  erklaerung:
    '„BrunnenTV ist eine kleine Miniserie, die ich mal gemacht habe. Immer wenn wir einen Brunnen gesehen haben, habe ich in einer creepy Stimme über diesen Brunnen geredet, und das haben dann findige Zuschauer ausgeschnitten.“ (Adam, Valletta 2018)',
};

export const SPEZIALE = [WASSERSPIEL, FLUSS, STICKSTOFF, VALLETTA];

// Wie ein Fluss mit Artikel heißt: die meisten deutschen Flüsse sind weiblich (die Oker, die Fulda, die Donau)
const MAENNLICH = new Set(['Rhein', 'Main', 'Neckar', 'Lech', 'Inn', 'Roter Main', 'Weißer Main', 'Regen', 'Kocher', 'Hochrhein', 'Oberrhein', 'Niederrhein', 'Alpenrhein']);
/** „die Oker“, „der Main“, „der Rote Main“. */
export function mitArtikel(name) {
  if (MAENNLICH.has(name) || /bach$/.test(name)) return 'der ' + name.replace(/^(\S+)er /, '$1e ');
  return 'die ' + name;
}

const flussCache = new Map();
/** Der Fluss am Ort (places[i]) oder null: der nächste mit Namen, höchstens FLUSS.km vom Ortspunkt. */
export function flussAm(p) {
  if (!p) return null;
  if (flussCache.has(p.key)) return flussCache.get(p.key);
  const q = project(p.lat, p.lon);
  const k = 111.32 * Math.cos((p.lat * Math.PI) / 180);
  const pad = FLUSS.km / k;
  let best = FLUSS.km / k;
  let name = null;
  for (const r of waterData().rivers) {
    const b = r.box;
    if (!r.name || /kanal/i.test(r.name) || q.x < b[0] - pad || q.x > b[2] + pad || q.y < b[1] - pad || q.y > b[3] + pad) continue;
    const P = r.pts;
    for (let i = 2; i < P.length; i += 2) {
      const d = segDist(q.x, q.y, P[i - 2], P[i - 1], P[i], P[i + 1]);
      if (d < best) {
        best = d;
        name = r.name;
      }
    }
  }
  flussCache.set(p.key, name);
  return name;
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  return Math.hypot(ax + t * dx - px, ay + t * dy - py);
}

// --- Sprachversionen ----------------------------------------------------------------------------------------------

export const SPRACHEN = [
  {
    key: 'fountain',
    cc: ['US', 'GB', 'IE', 'CA'],
    logo: 'FountainTV',
    name: 'Englische Version',
    eroeffnung: 'Willkommen auf FountainTV!',
    gruss: ['Das ist die englische Version von BrunnenTV!', 'Finally, wir sind hier!', 'Das ist ein schönes Brunnen!'],
    omi: ['FountainTV, die englische Version von BrunnenTV. Ein schönes Brunnen, so toll.', 'FountainTV aus {ort}: englische Version, deutscher Ruf. So toll!'],
    chat: ['FOUNTAINTV! 🌍', 'Finally! 🙌', 'Ein schönes Brunnen 😂', 'So toll, so toll 😍', 'Englische Version, deutscher Ruf 😂'],
  },
  {
    key: 'danske',
    cc: ['DK'],
    // (Flensburg: dort hat er die dänische Version erfunden)
    orte: ['Flensburg'],
    name: 'Danske version',
    gruss: ['Danske version! Danske!'],
    omi: ['Danske version, wie 2021 am Neptunbrunnen in Flensburg.', 'Das war die Danske version von BrunnenTV. Der Ruf bleibt deutsch.'],
    chat: ['DANSKE! 🇩🇰', 'Danske version 😂', 'Hej hej! 🇩🇰', 'Danske! Danske!'],
  },
  {
    // Danzig, 16.11.2017: Der Chat stimmte über die Sprache ab, Polnisch gewann; Adam erklärte dem polnischen
    // Kameramann auf gebrochenem Polnisch, dass die Kamera nur auf den Brunnen gehört („Brunnen“ kannte er auf
    // Polnisch nicht), dann Polnisch-Deutsch-Mischmasch: „Ich liebe BrunnenTV Polska“ (eroeffnung.js KAMERA)
    key: 'polska',
    cc: ['PL'],
    name: 'BrunnenTV Polska',
    kamera: true,
    gruss: ['Kamera tylko na … Brunnen! Brunnen!', 'Proszę, kamera tylko na Brunnen!'],
    omi: ['BrunnenTV Polska, wie 2017 am Neptunbrunnen in Danzig. Die Kamera blieb auf dem Brunnen.', 'BrunnenTV Polska aus {ort}. Die Kamera gehört nur auf den Brunnen.'],
    chat: ['BRUNNENTV POLSKA 🇵🇱', 'Ich liebe BrunnenTV Polska ❤', 'Kamera auf den Brunnen! 📷', 'Polnisch-Deutsch-Mischmasch 😂'],
  },
  {
    key: 'luxemburg',
    cc: ['LU'],
    name: 'Luxemburgische Version',
    gruss: ['Das ist eine schöne Bure, der Luxemburgische!', 'Willkommen! Eine schöne Bure hier!'],
    omi: ['Luxemburgisch-Versuch beendet. Mini Adams Fazit: „Ich weiß nichts, keine Sprache.“'],
    chat: ['Ich weiß nichts, keine Sprache 😂', 'Bure?! 😂', 'Luxemburgisch, Stufe eins 😂', 'Moien! 🇱🇺'],
  },
  {
    key: 'niederlande',
    cc: ['NL'],
    name: 'Niederländische Version',
    gruss: ['Das ist ein niederländisches Brünnchen!', 'Ja, ich bin ein Niederländer!'],
    omi: ['Ein niederländisches Brünnchen, wie 2018 in Dinxperlo. Ein schönes Brünnchen.'],
    chat: ['Brünnchen 😍', 'Hoi! 🇳🇱', 'Ein schönes Brünnchen!', 'Niederländische Version 🇳🇱'],
  },
];

/** Die Sprachversion einer Folge am Ort p (places[i]) oder null. */
export function spracheFor(p) {
  if (!p) return null;
  return SPRACHEN.find((s) => (s.orte && s.orte.includes(p.key)) || s.cc.includes(p.cc)) ?? null;
}

/** Flagge eines Landes als Emoji („US“ → 🇺🇸). */
export const flagge = (cc) => (cc && /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((c) => 0x1f1a5 + c.charCodeAt(0))) : '');

// --- 1. FC Brunnen-Fanclub ----------------------------------------------------------------------------------------

export const FANCLUB = {
  key: 'fanclub',
  name: '1. FC Brunnen-Fanclub',
  icon: '⚽',
  badge: 'FC ⛲',
  // Gründung: ab dieser Folge kann eine Folge den Fanclub gründen (so oft), in Bilbao immer
  ab: 3,
  gruendung: 0.35,
  // danach so oft eine Fanclub-Folge (Aufruf zum Mitmachen)
  chance: 0.1,
  orte: ['Bilbao'],
  aufruf: ['Macht mit beim ersten FC Brunnen-Fanclub!', 'Werdet Mitglied im Brunnen-Fanclub!'],
  gruss: ['Endlich unterwegs mit dem Brunnen-Fanclub!', 'Heute mit dem ganzen Brunnen-Fanclub!'],
  omiGruendung: ['Neu: 1. FC Brunnen-Fanclub, {m} Mitglieder. Wir besuchen zusammen die schönsten Brunnen.'],
  omi: ['Der 1. FC Brunnen-Fanclub hat {m} Mitglieder. Zusammen zu den schönsten Brunnen!', 'So viele Brunnenliebhaber: {m} Mitglieder im 1. FC Brunnen-Fanclub.'],
  beitritt: ['Bin dabei! ⛲', 'Ich trete bei 🙋', 'Wo unterschreibe ich? ⛲', 'Mitglied werden, sofort!', 'Ich auch! ⛲⚽', 'Nehmt mich auf! 🙏'],
  // im Chat einer gewöhnlichen Folge tritt ab und zu einer bei
  beitrittNebenbei: ['Ich trete dem 1. FC Brunnen-Fanclub bei! ⛲', 'Bin jetzt auch im Brunnen-Fanclub ⛲'],
  nebenbei: 0.25,
  // so viele treten in einer Fanclub-Folge bei
  neu: [3, 6],
  // der Chor nach dem Ruf: Mitglieder rufen mit (Bilbao: „So viele Brunnenliebhaber haben sich zusammengeschlossen“)
  chor: ['Schöner Brunnen! ⛲', 'SCHÖNER BRUNNEN!', 'Schöner Brunnen! ⚽⛲', 'Schööööner Brunnen!'],
  chorMax: 3,
  // so viele Namen merkt sich der Spielstand (die Zahl der Mitglieder zählt weiter)
  namen: 60,
  meilensteine: [10, 25, 50, 100, 250, 500],
  meilenstein: '⚽ Der 1. FC Brunnen-Fanclub hat {m} Mitglieder!',
};

/** Der Fanclub eines Spielstands, aufgeräumt: { m: Mitglieder, seit: Folge der Gründung (0: noch keiner), namen }. */
export function cleanFanclub(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const m = Number.isInteger(r.m) && r.m > 0 ? r.m : 0;
  const seit = Number.isInteger(r.seit) && r.seit > 0 && m > 0 ? r.seit : 0;
  const namen = Array.isArray(r.namen) ? r.namen.filter((x) => typeof x === 'string' && x.length <= 40).slice(-FANCLUB.namen) : [];
  return { m, seit, namen: m ? namen : [] };
}

/** Der Fanclub im Spielstand (legt ihn an, wenn er fehlt). */
export function fanclubOf(save) {
  if (!save.fanclub || typeof save.fanclub !== 'object' || !Array.isArray(save.fanclub.namen)) save.fanclub = cleanFanclub(save.fanclub);
  return save.fanclub;
}

/** Neue Mitglieder aufnehmen (ohne doppelte Namen). Ergebnis: die neu Aufgenommenen. */
export function beitreten(fc, namen, folge) {
  const neu = namen.filter((x, i) => x && !fc.namen.includes(x) && namen.indexOf(x) === i);
  if (!neu.length) return [];
  if (!fc.seit) fc.seit = folge;
  fc.m += neu.length;
  fc.namen.push(...neu);
  if (fc.namen.length > FANCLUB.namen) fc.namen.splice(0, fc.namen.length - FANCLUB.namen);
  return neu;
}

// --- Welche Folge was ist -----------------------------------------------------------------------------------------

/**
 * Was Folge n am Ort p besonders macht: { spezial, sprache, fanclub } (jeweils null, wenn nicht). R: eigener Zufall
 * der Folge (0 … 1), last: das Besondere der Folge davor ({ spezial, fanclub }), rubrik: die Rubrik der Folge
 * (rubriken.js; eine Spezialfolge außer dem Jubiläum lässt sie stehen), zustand: wie der Brunnen heute ist (Herrn
 * Schönnbruns Suche: 'an', 'aus', 'leer' …), finale: das Staffelfinale am Schönen Brunnen (dann nichts), gegruendet:
 * gibt es den Fanclub schon, force: { spezial, fanclub } erzwingen (Debug, Prüfstände), jubel: ein Jubiläum ist fällig
 * (Standard: Folge n ist eins), erste: die erste Folge an diesem Ort (für Valletta). Ergebnis rubrik: die Rubrik, die bleibt (das Jubiläum verdrängt sie, eine
 * Sprachversion auch); jubelOffen: das Jubiläum fiel aus (Brunnen ohne Wasser, Finale) und kommt in der nächsten Folge.
 */
export function besonderesFor(n, p, R, { last = null, rubrik = null, zustand = 'an', finale = false, gegruendet = false, force = null, jubel = isJubilaeum(n), erste = false } = {}) {
  const out = { spezial: null, sprache: spracheFor(p), fanclub: null, rubrik, jubelOffen: false };
  // (am Schönen Brunnen läuft das Staffelfinale: nichts dazu – das Jubiläum wartet auf die nächste Folge)
  if (finale) return { ...out, sprache: null, jubelOffen: jubel };
  const f = force || {};
  const lastKey = last && last.spezial ? last.spezial.key : null;
  if (f.spezial) out.spezial = SPEZIALE.find((s) => s.key === f.spezial) ?? null;
  // die erste Folge am definitiven Brunnen (Valletta) ist das Comeback: Ein Jubiläum wartet dann auf die nächste
  else if (erste && p && VALLETTA.orte.includes(p.key) && zustand === 'an') {
    out.spezial = VALLETTA;
    out.jubelOffen = jubel;
  }
  // das Wasserspiel braucht Wasser: Ist der Brunnen heute aus, leer, gefroren …, feiert die nächste Folge das Jubiläum
  else if (jubel && zustand === 'an') out.spezial = WASSERSPIEL;
  else if (jubel) out.jubelOffen = true;
  else if (!rubrik) {
    const fluss = p && FLUSS.laender.includes(p.cc) ? flussAm(p) : null;
    const roll = R();
    if (STICKSTOFF.zustaende.includes(zustand) && roll < STICKSTOFF.chance && lastKey !== 'stickstoff') out.spezial = STICKSTOFF;
    else if (fluss && p.key === 'Braunschweig') out.spezial = FLUSS;
    else if (fluss && n >= FLUSS.ab && lastKey !== 'fluss' && R() < FLUSS.chance) out.spezial = FLUSS;
  }
  // (eine Sprachversion grüßt mit ihrem eigenen zweiten Satz, wo die Rubrik ihre Frage oder ihren Aufruf hätte: Sie hat
  // keine Rubrik. Bis 08.12.2026 blieb die Rubrik stehen, halb: Im Wunschbrunnen rief niemand zur Münze und keiner
  // wünschte etwas, im Interview antwortete der Brunnen auf eine Frage, die nie gestellt wurde – gefunden vom Prüfstand
  // rubriken, als eine fremde Änderung den Zufall verschob)
  if (out.sprache && out.sprache.gruss && out.sprache.gruss.length) out.rubrik = null;
  if (out.spezial) {
    // eine Spezialfolge ohne Rubrik (nur das Jubiläum verdrängt eine)
    out.rubrik = null;
    if (out.spezial === FLUSS) out.fluss = flussAm(p) || 'Oker';
    return out;
  }
  if (f.fanclub) Object.assign(out, { fanclub: FANCLUB, rubrik: null });
  else if (!rubrik && p && (FANCLUB.orte.includes(p.key) || (n >= FANCLUB.ab && !(last && last.fanclub) && R() < (gegruendet ? FANCLUB.chance : FANCLUB.gruendung)))) out.fanclub = FANCLUB;
  return out;
}

/** Platzhalter füllen: {ort}, {n}, {fluss}, {dieFluss}, {Fluss}, {m}. */
export function fuelleSpezial(l, { ort = '', n = '', fluss = '', m = '' } = {}) {
  const art = fluss ? mitArtikel(fluss) : '';
  return l
    .replaceAll('{Fluss}', art ? art[0].toUpperCase() + art.slice(1) : '')
    .replaceAll('{dieFluss}', art)
    .replaceAll('{fluss}', fluss)
    .replaceAll('{ort}', ort)
    .replaceAll('{n}', String(n))
    .replaceAll('{m}', String(m));
}

/** So lang darf OMIs Satz einer besonderen Folge höchstens sein (wie die Übersetzung im Interview, rubriken.js). */
export const OMI_MAX = 91;
