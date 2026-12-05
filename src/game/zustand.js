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
import { mulberry32 } from '../util.js';

/** Die Zustände der Suche (an: wie immer). */
export const ZUSTAENDE = ['an', 'aus', 'leer', 'gefroren', 'kaputt', 'zaun'];

/**
 * Wie oft ein Brunnen der Reise so ist (der Rest: an). Gefroren nur im Winter (Dezember bis Februar, nach dem Datum
 * des Streams); sonst ist er an.
 */
export const ZUSTAND_CHANCE = { aus: 0.08, leer: 0.05, kaputt: 0.06, zaun: 0.06, gefroren: 0.09 };

/** Brunnen, die nie anders als an sind: der Ursprung (Augsburg) und der Schöne Brunnen (Nürnberg). */
export const IMMER_AN = new Set(['Augsburg', 'Nürnberg']);
/** Arten ohne Strahl (der Ziehbrunnen): aus oder kaputt sähe man ihnen nicht an. */
const OHNE_STRAHL = new Set(['fountainWell']);

/**
 * Der Zustand des Hauptbrunnens eines Orts bei einer Durchfahrt: key = Ortsschlüssel, seed = Keim der Durchfahrt
 * (Welt: hashString(secSeedKey(sec))), salt = Keim des Streams, winter = Stream im Winter, kind = Art des Brunnens.
 */
export function zustandFor({ key = '', seed = 0, salt = 0, winter = false, kind = '', force = null } = {}) {
  if (IMMER_AN.has(key)) return 'an';
  // (Prüfbilder und Debug: ein Zustand für alle Brunnen, __MA.xxl.zustandCfg = { force })
  if (force) return (force === 'aus' || force === 'kaputt') && OHNE_STRAHL.has(kind) ? 'an' : force;
  const roll = mulberry32((Math.imul(seed >>> 0, 2654435761) ^ (salt >>> 0) ^ 0x51ab) >>> 0)();
  let sum = 0;
  for (const z of ['aus', 'leer', 'kaputt', 'zaun', 'gefroren']) {
    sum += ZUSTAND_CHANCE[z];
    if (roll < sum) {
      if (z === 'gefroren' && !winter) return 'an';
      if ((z === 'aus' || z === 'kaputt') && OHNE_STRAHL.has(kind)) return 'an';
      return z;
    }
  }
  return 'an';
}

/** Liegt ein Datum (ms) im Winter (Dezember, Januar, Februar)? Dann können Brunnen zugefroren sein. */
export const isWinter = (t) => [11, 0, 1].includes(new Date(t).getMonth());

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
    omi: ['Der Brunnen ist aus. Außer Betrieb, aber trotzdem ist es ein Brunnen.', 'Kein Strahl heute. Das Wasser im Becken steht ganz still.'],
  },
  leer: {
    name: 'leer',
    mega: ['Heute ist ein ausgelaufener Brunnen!', 'Hier ist kein Wasser drin!', 'Das Loch ist ausgelaufen!'],
    chat: ['Das Loch ist ausgelaufen 😂', 'Stadtverwaltung anrufen! ☎️', 'Kein Wasser drin 😭', 'Wie in Solingen 😂'],
    omi: ['Ich habe bei der Stadtverwaltung angerufen: Füllen Sie nach! Antwort: Besser ist so.', 'Das Becken ist leer. Messwert Wasser: nichts.'],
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
    chat: ['Da hängt ein Schuh oben drauf 😂👟', 'Wie der Tidenbrunnen in Wilhelmshaven 😂', 'Der tröpfelt nur noch 💧', '100 € fürs Schuh holen! 👟'],
    omi: ['Der Brunnen ist kaputt. Es kommt nur ein Rinnsal, und oben trocknet ein Schuh.', 'Rinnsal statt Fontäne. Wem gehört eigentlich der Schuh da oben?'],
  },
  zaun: {
    name: 'mit Zaun',
    mega: ['Andere hatten einen Zaun. Der auch!', 'Hallo Brunnen hinter dem Zaun!'],
    chat: ['Warum steht da ein Zaun? 🚧', 'Der Brunnen ist gefangen 😢', 'Freiheit für den Brunnen! ✊', 'Bauzaun-Brunnen 🚧⛲'],
    omi: ['Der Brunnen steht hinter einem Bauzaun. Schön ist er trotzdem.', 'Bauzaun um den Brunnen. Ich habe durch das Gitter gemessen.'],
  },
};
