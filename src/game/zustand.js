// Herrn Schönnbruns Suche: In welchem Zustand Mini Adam einen Brunnen antrifft. Im Video „Der Schöne Brunnen in
// Nürnberg“ (BrunnenTV, 01.02.2018) erzählt Herr Schönenbrunn: „Ich bin jahrelang gereist, hunderte Kilometer, hab
// viele Brunnen gesehen, viele waren aus, viele waren an. Ein paar waren kaputt, andere hatten einen Zaun.“ Genau so
// sind die Brunnen der Reise: die meisten an, manche aus, leer, kaputt, hinter einem Bauzaun – und im Winter zugefroren.
// Jeder Zustand hat echte Folgen von BrunnenTV hinter sich (Wissensarchiv brunnentv/befunde.md):
//   aus       Wilhelmshaven 2017 („Schön, schöner Brunnen, aber der Brunnen ist aus, aus, aus“), Oker 2017 („Heute
//             leider außer Betrieb, aber trotzdem ist es ein Brunnen.“), St. Tönis 2019 („gar nicht eingeschaltet“)
//   leer      Solingen 2017 („Heute ist ein ausgelaufener Brunnen.“ / „Das Loch ist ausgelaufen.“), Genf 2019 („Hier
//             ist kein Wasser drin“, bei der Stadtverwaltung angerufen: „füllen Sie nach“ – „besser ist so“)
//   gefroren  Uelzen, Januar 2019 („Der heutige Brunnen ist aus Eis. Eis ist herum.“)
//   kaputt    Nürnberg 2018 („Ein paar waren kaputt“), der Tidenbrunnen in Wilhelmshaven (Stream: geht seit rund 40
//             Jahren nicht, oben hängt ein Schuh zum Trocknen, 100 € fürs Hochklettern und Schuh holen)
//   zaun      Nürnberg 2018 („andere hatten einen Zaun“), Herford 2022 (der Brunnen „gefangen im Kaufhaus“)
// Der Ruf „Schöner Brunnen!“ kommt in jedem Zustand (der Besitzer: „sonst ist es kein BrunnenTV“) – auch ein Brunnen,
// der aus ist, ist ein Brunnen.
//
// Die Welt baut den Hauptbrunnen eines Orts in seinem Zustand (world/kit/brunnen-zustand.js), das Spiel liest ihn in
// der Folge (tv.zustand) und spricht dazu. Beide fragen zustandFor: fest je Ortsdurchfahrt und Stream.
// Reine Daten und Logik ohne Grafik (läuft unter Node, tools/zustand-test.mjs).
import { jahreszeit, luft, wetterLos } from '../world/jahreszeit.js';
import { clamp, lerp, mulberry32, smoothstep } from '../util.js';

/** Die Zustände der Suche (an: wie immer). */
export const ZUSTAENDE = ['an', 'aus', 'leer', 'gefroren', 'kaputt', 'zaun'];
/** … und die, in denen kein Wasser springt (hinter dem Bauzaun läuft er; FACTS laeuft). */
export const TROCKEN = new Set(['aus', 'leer', 'gefroren', 'kaputt']);

/**
 * Wie oft ein Brunnen der Reise so ist (der Rest: an). Gefroren nur bei Frost: im Winter (Dezember bis Februar, nach
 * dem Datum des Streams) an einem Tag und in einem Ort mit 0 °C oder kälter (aussenTemp, tempAm); sonst ist er an.
 */
export const ZUSTAND_CHANCE = { aus: 0.08, leer: 0.05, kaputt: 0.06, zaun: 0.06, gefroren: 0.09 };

/** Brunnen, die nie anders als an sind: der Ursprung (Augsburg) und der Schöne Brunnen (Nürnberg). */
export const IMMER_AN = new Set(['Augsburg', 'Nürnberg']);
/**
 * Zustände, die man einer Art nicht ansähe – die werden dort nicht gewürfelt (der Brunnen ist dann an). Wer von Eis
 * spricht, muss es zeigen (Michael, 13.12.2026, nach der Testfahrt in Wüstenrot: „Der heutige Brunnen ist aus Eis“ an
 * einem Ziehbrunnen ohne sichtbares Eis). Geprüft an Bildern aus Augenhöhe (tools/brunnensicht-test.mjs prüft die
 * Liste gegen die Geometrie: Rinnsal, Wasserfläche).
 *   Ziehbrunnen  das Wasser steht tief im Schacht: aus, kaputt, leer und Eis lägen außer Sicht
 *   Wallace      die kleine Schale sitzt zwischen den Karyatiden: leer und Eis sieht man nicht
 *   Bambus       der Boden der kleinen Steinmulde liegt hinter ihrem Rand: leer sieht man nicht
 *   Tröge        (Trog, Pumpe, Holzbrunnen) in den Trog sieht man nicht hinein: leer nicht
 *   Tempel, Würfel, Bodendüsen: keine Düse sitzt hoch genug für das Rinnsal (kaputt), und den leeren Boden verdeckt
 *                der Rand (Tempel, Würfel) oder er läge unter dem Pflaster (Bodendüsen)
 */
export const UNSICHTBAR = {
  fountainWell: ['aus', 'kaputt', 'leer', 'gefroren'],
  fountainWallace: ['leer', 'gefroren'],
  fountainBamboo: ['leer'],
  fountainTrough: ['leer'],
  fountainPump: ['leer'],
  fountainWood: ['leer'],
  fountainTempel: ['kaputt', 'leer'],
  fountainCube: ['kaputt', 'leer'],
  fountainJets: ['kaputt', 'leer'],
};
/**
 * Dasselbe für einzelne Orte, deren eigener Bau anders aussieht als die Vorlage seiner Art (Audit 11 R58-B1):
 *   Bodendüsen ohne Becken (Büsum, Mellieha, Osijek, Rumia): leer sähe aus wie aus, und kein Rand trägt den Schuh
 *   hohe Schalen (Feldkirch, Fulda, Vaduz, Èze): das Wasser liegt über Augenhöhe hinter dem Schalenrand, leer sieht man nicht
 *   Zürich: die Rosen liegen dicht an dicht über dem Wasser
 *   Seesen: Die Säule ist oben schräg und hat kein Becken, der Schuh schwebte über der Spitze
 */
export const UNSICHTBAR_ORT = {
  'Büsum': ['kaputt', 'leer'],
  Mellieha: ['kaputt', 'leer'],
  Osijek: ['kaputt', 'leer'],
  Rumia: ['kaputt', 'leer'],
  Seesen: ['kaputt'],
  Feldkirch: ['leer', 'gefroren'],
  Fulda: ['leer'],
  Vaduz: ['leer'],
  'Zürich': ['leer'],
  Berchtesgaden: ['leer'], // das Becken steht auf fünf hohen Stufen
  Hamburg: ['kaputt'], // die Düse steht mitten auf dem Ponton, dort tröpfelt nichts ins Wasser
  Hannover: ['kaputt'], // ebenso auf dem Tuffhügel
  'Èze': ['leer'],
  'Bad Arolsen': ['leer'], // der schmale Trog steht vor der Bank, von seinem Boden sieht man fast nichts
  Kleve: ['leer'], // das Wasser steht in einer Schale über Augenhöhe
  Eschborn: ['kaputt'], // die Düsen liegen knapp über dem Wasser, von dort rinnt nichts
  Scharbeutz: ['kaputt'], // ebenso am Fuß der Klingen
  Bielefeld: ['kaputt'], // das Wasser sprudelt ohne Düse aus der flachen Schale
  Buxtehude: ['kaputt'], // ebenso aus der Mulde im Pflaster
  Bremerhaven: ['kaputt', 'leer'], // sieben Stelen auf Rosten im Pflaster, ohne Becken
  Inglewood: ['kaputt'], // das Wasser läuft ohne Düse über die Stufen
  Pohlheim: ['kaputt'], // die Quelle steht in ihrer Kammer, dort fällt kein Strahl
  Baunatal: ['kaputt'], // die Rohre sitzen oben an der gepflasterten Schräge, ein Rinnsal fiele auf Stein
};
export const unsichtbar = (kind, z, key = '') => !!(UNSICHTBAR[kind]?.includes(z) || UNSICHTBAR_ORT[key]?.includes(z));

/**
 * Der Zustand des Hauptbrunnens eines Orts bei einer Durchfahrt: key = Ortsschlüssel, seed = Keim der Durchfahrt
 * (Welt: hashString(secSeedKey(sec))), salt = Keim des Streams, winter = Frost an diesem Tag und in diesem Ort (tempAm
 * ≤ 0; nur dann friert ein Brunnen zu), kind = Art des Brunnens.
 */
export function zustandFor({ key = '', seed = 0, salt = 0, winter = false, kind = '', force = null } = {}) {
  if (IMMER_AN.has(key)) return 'an';
  // (Prüfbilder und Debug: ein Zustand für alle Brunnen, die danach gebaut werden: __MA.xxl.zustand({ force }))
  if (force) return unsichtbar(kind, force, key) ? 'an' : force;
  const roll = mulberry32((Math.imul(seed >>> 0, 2654435761) ^ (salt >>> 0) ^ 0x51ab) >>> 0)();
  let sum = 0;
  for (const z of ['aus', 'leer', 'kaputt', 'zaun', 'gefroren']) {
    sum += ZUSTAND_CHANCE[z];
    if (roll < sum) {
      if (z === 'gefroren' && !winter) return 'an';
      if (unsichtbar(kind, z, key)) return 'an';
      return z;
    }
  }
  return 'an';
}

/** Liegt ein Datum (ms) im Winter (Dezember, Januar, Februar)? */
export const isWinter = (t) => jahreszeit(t) === 'winter';

/** Außentemperatur (°C) im Sommerhalbjahr und an sonnigen Tagen der übrigen Monate: wie das Cockpit sie bisher zeigte. */
export const SOMMER_TEMP = 17;
/** Ab so viel Grad ist es warm: Die Läden verkaufen Eis (gags.js angebotAmOrt), im Chat gilt das Stichwort warm. */
export const WARM_AB = 15;

/**
 * Referenz für den Stream im Rhein-Main-Tiefland (DWD Frankfurt/Main). Auf der Straße und an jedem Brunnen gilt
 * der örtliche Wert nach demselben Kalender (world/temperatur.js). Ohne gestellten Kalender bleibt der bisherige
 * Wert für Vorgaben mit fester Temperatur erhalten.
 */
export function aussenTemp(t, salt, k) {
  if (k) return Math.round(luft(k, 50.026, 8.521, 100));
  if (!isWinter(t)) return SOMMER_TEMP;
  return wetterLos(salt) - 4;
}

/**
 * Die Temperatur an der Stelle lat, lon (Grad), wenn es bei uns basis °C hat (aussenTemp): Auf der Fahrt nach Süden wird
 * es im Winter nach und nach wärmer, am Mittelmeer sind es rund 10 °C, auf Madeira und in Florida so viele wie sonst auch
 * (SOMMER_TEMP). In Europa und an der amerikanischen Westküste beginnt der milde Winter schon bei den Alpen (47 bis 43,5
 * Grad), an der Ostküste und in Asien erst weiter südlich (42 bis 26 Grad). Dazwischen geht es über sechs Längengrade
 * ineinander über. Der Breitengrad zählt ohne Vorzeichen: In Kapstadt ist im Dezember Sommer. Das trifft die Januarmittel
 * der Städte auf 5 °C genau (schoennbrun-test, Zahlen von snl.no/gjennomsnittstemperatur_i_utvalgte_byer).
 * (22.12.2026, beim Ansehen des Weihnachtsmarkts in Funchal: Das Cockpit zeigte dort −1 °C, während der Chat Adams „first
 * time in life Christmas market when hot“ zitierte, und in Miami und Kapstadt froren Brunnen zu. Codex fand die harte Grenze
 * bei 114 Grad West: Auf der I-80 sprang die Anzeige von einem Meter zum nächsten von 10 auf −4 °C)
 */
export function tempAm(basis, lat, lon) {
  if (basis >= SOMMER_TEMP) return basis;
  const breite = Math.abs(lat);
  // wie sehr das Meer den Winter mildert: in Europa und an der Westküste ganz (1), im Landesinneren und in Asien nicht (0)
  const meer = Math.max(smoothstep(-36, -30, lon) * smoothstep(24, 18, lon), smoothstep(-112, -118, lon));
  const anteil = lerp(smoothstep(42, 26, breite), smoothstep(47, 43.5, breite), meer);
  const sueden = lerp(8, SOMMER_TEMP, clamp((43.5 - breite) / 10.5, 0, 1));
  return Math.round(lerp(basis, sueden, anteil));
}

/** So stark regnet es im schwächsten Schauer, wenn er ganz da ist (parts/spur-wetter.js, der stärkste: 1). */
export const SCHAUER = 0.6;

/**
 * Die Temperatur im Regen (level 0 bis 1), wenn es trocken temp Grad hat: bis 5 °C um 2 kühler, bei SOMMER_TEMP um 6,
 * dazwischen gleitend. (Bis zum 22.12.2026 waren es ab 11 °C gleich 6: Hinter Neapel wurde es im Regen um 3 Grad kälter,
 * als die Luft wärmer wurde.) Unter null kühlt der Schauer nicht mehr: Dort fällt Schnee (flockenBei), und die Anzeige
 * bleibt, wo sie war. (Entscheidung des Eigentümers, 30.12.2026: „Ja, bei Frost fallen Flocken“. Bis dahin stieg sie mit
 * dem Schauer auf 0 °C, damit es nicht bei −6 °C regnete, Audit 11 R66-A10)
 */
export function imRegen(temp, level) {
  const kuehler = temp - level * lerp(2, 6, clamp((temp - 5) / (SOMMER_TEMP - 5), 0, 1));
  return Math.max(kuehler, Math.min(temp, 0));
}

/**
 * So viel eines Schauers fällt bei temp Grad (trocken) als Schnee: bei Frost alles, über 0,5 °C nichts, dazwischen
 * Schneeregen. Ab der Hälfte heißt es überall Schnee (Game.schneit), das ist genau bei 0 °C.
 */
export const flockenBei = (temp) => smoothstep(0.5, -0.5, temp);

/**
 * Was Mini Adam, der Chat und OMI in einer Folge an einem Brunnen in diesem Zustand sagen. mega: Gruß durchs Megafon
 * (kurz, er muss vor dem Ruf zu Ende sein), chat: der Chat, omi: OMIs Satz nach dem Ruf. Jede Zeile hat ihr Vorbild in
 * BrunnenTV oder im Stream (oben); Platzhalter wie in brunnentexte.js ({brunnen}, {ort}).
 */
export const ZUSTAND_TEXTE = {
  aus: {
    name: 'aus',
    mega: ['Schöner Brunnen, aber er ist aus!', 'Heute leider außer Betrieb!', 'Der ist gar nicht eingeschaltet!'],
    chat: ['Aus, aus, aus 😢', 'Wer hat den Brunnen ausgemacht? 😂', 'Außer Betrieb, aber trotzdem ein Brunnen ✊', 'Wie in Wilhelmshaven 😂'],
    omi: ['Der Brunnen ist aus. Außer Betrieb, aber trotzdem ist es ein Brunnen.', 'Kein Strahl heute. Hier ist es ganz still.'],
  },
  leer: {
    name: 'leer',
    mega: ['Heute ist ein ausgelaufener Brunnen!', 'Hier ist kein Wasser drin!', 'Das Loch ist ausgelaufen!'],
    chat: ['Das Loch ist ausgelaufen 😂', 'Stadtverwaltung anrufen! ☎️', 'Kein Wasser drin 😭', 'Wie in Solingen 😂'],
    omi: ['Ich habe bei der Stadtverwaltung angerufen: Füllen Sie nach! Antwort: Besser ist so.', 'Der Brunnen ist leer. Ich messe keinen Tropfen Wasser.'],
  },
  gefroren: {
    name: 'gefroren',
    mega: ['Der heutige Brunnen ist aus Eis!', 'Eis ist herum!'],
    chat: ['Eis ist herum 🥶', 'Wie in Uelzen ❄️', 'Der Brunnen hat Winterpause 🧊', 'Brrr, aus Eis ❄️'],
    omi: ['Der Brunnen ist zugefroren. Ich messe: Eis, und zwar ringsherum.', 'Die Düsen tragen Eiszapfen. Der Brunnen macht Winterpause.'],
  },
  kaputt: {
    name: 'kaputt',
    mega: ['Oh, der Brunnen ist kaputt!', 'Ein paar waren kaputt. Der auch!'],
    // (der Schuh liegt oben auf Säule oder Figur oder, wo man ihn dort nicht sähe, vorn auf dem Beckenrand,
    // world/kit/brunnen-zustand.js: Kein Satz sagt, wo. Code-Audit 11 R78-A30, 24.12.2026: Alle drei sagten „oben“, an 148
    // von 373 Brunnen lag er auf dem Rand)
    chat: ['Da liegt ein Schuh drauf 😂👟', 'Wie der Tidenbrunnen in Wilhelmshaven 😂', 'Der tröpfelt nur noch 💧', '100 € fürs Schuh holen! 👟'],
    omi: ['Der Brunnen ist kaputt. Es kommt nur ein Rinnsal, und jemand trocknet hier einen Schuh.', 'Rinnsal statt Fontäne. Wem gehört eigentlich der Schuh?'],
  },
  zaun: {
    name: 'mit Zaun',
    mega: ['Andere hatten einen Zaun. Der auch!', 'Hallo Brunnen hinter dem Zaun!'],
    chat: ['Warum steht da ein Zaun? 🚧', 'Der Brunnen ist gefangen 😢', 'Freiheit für den Brunnen! ✊', 'Bauzaun-Brunnen 🚧⛲'],
    omi: ['Der Brunnen steht hinter einem Bauzaun. Schön ist er trotzdem.', 'Bauzaun um den Brunnen. Ich habe durch das Gitter gemessen.'],
  },
};

/**
 * Was der Chat zum Zustand z in ort (Name) sagt: ohne die Zeilen, die den Brunnen mit genau diesem Ort vergleichen –
 * „Wie in Wilhelmshaven 😂“ schreibt vor dem Brunnen in Wilhelmshaven niemand (Code-Audit 11 R61-I4, 22.12.2026).
 */
export const zustandChat = (z, ort) => ZUSTAND_TEXTE[z].chat.filter((l) => !ort || !l.includes(ort));
