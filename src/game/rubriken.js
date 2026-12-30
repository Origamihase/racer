// Rubriken von BrunnenTV: Manche Folgen haben ein eigenes Format (der Besitzer am 28.11.2026 zur Probe-Rubrik: „ja,
// gerne“). Die erste ist das Brunnen-Interview: Mini Adam stellt dem Brunnen durchs Megafon eine Frage, der Brunnen
// antwortet – er plätschert –, Mini Adam ruft wie in jeder Folge zum Schluss „Schöner Brunnen!“, und OMI übersetzt.
//
// Der Ruf „Schöner Brunnen!“ bleibt in jeder Rubrik, wie er ist (der Besitzer, 27.11.: „‚Schöner Brunnen‘ muss
// wirklich immer sein, sonst ist es kein BrunnenTV“): Eine Rubrik ersetzt nur den Gruß davor und OMIs Satz danach.
//
// Längen wie in brunnentexte.js: Die Frage ersetzt den Gruß und muss zu TV.gruss zu Ende sein (höchstens gut 38
// Zeichen), OMIs Übersetzung bleibt unter 91 Zeichen (tools/rubriken-test.mjs prüft beides an jedem Ort).
// Platzhalter wie in brunnentexte.js fuelle: {brunnen}, {ort}, {stein}, {n}.
// Reine Daten und Logik ohne Grafik (läuft unter Node).
import { TV } from '../world/xxl/brunnentv.js';

/**
 * Wann die Antwort des Brunnens kommt (Sekunden der Folge): nach der Frage, vor dem Ruf am Schluss (TV.call) – wo sonst
 * Herr Schönnbrun sein Fazit spricht (TV.fazit; in einer Rubrik steht die Wertung nur auf der Karte).
 */
export const ANTWORT_T = TV.fazit + 0.2;

export const INTERVIEW = {
  key: 'interview',
  name: 'Brunnen-Interview',
  icon: '🎤',
  // (Anteil der Folgen ab der zweiten; nie dieselbe Rubrik zweimal hintereinander)
  chance: 0.2,
  // q: die Frage durchs Megafon, a: was OMI daraus übersetzt (sie beginnt immer mit „Übersetzung:“)
  fragen: [
    {
      q: 'Lieber Brunnen, wie geht es dir?',
      a: ['Übersetzung: „Danke, gut. Nur die Tauben könnten mal anklopfen.“', 'Übersetzung: „Mir geht es fließend.“', 'Übersetzung: „Gut. Seit {n} Folgen wollte ich das schon sagen.“'],
    },
    {
      q: 'Brunnen, woraus bist du gemacht?',
      a: ['Übersetzung: „Aus {stein}. Und aus sehr viel Geduld.“', 'Übersetzung: „Außen {stein}, innen ein weicher Kern.“'],
    },
    {
      q: 'Brunnen, was ist dein Lieblingswetter?',
      a: ['Übersetzung: „Regen. Dann bin ich nicht der Einzige, der nass ist.“', 'Übersetzung: „Sonne. Dann kommen Kinder und halten die Hände rein.“'],
    },
    {
      q: 'Brunnen, hast du Hobbys?',
      a: ['Übersetzung: „Plätschern. Und Münzen zählen. Heute: drei Cent.“', 'Übersetzung: „Leute beobachten. Ich stehe ja den ganzen Tag hier.“'],
    },
    {
      q: 'Brunnen, was wünschst du dir?',
      a: ['Übersetzung: „Dass öfter mal jemand Schöner Brunnen ruft. Danke!“', 'Übersetzung: „Einen Kalkentferner. Und mehr Folgen BrunnenTV.“'],
    },
    {
      q: 'Brunnen, wie alt bist du eigentlich?',
      a: ['Übersetzung: „So alt, wie ich mich fühle. Also frisch.“', 'Übersetzung: „Das fragt man einen Brunnen nicht. Nächste Frage.“'],
    },
    {
      q: 'Brunnen, magst du {ort}?',
      a: ['Übersetzung: „{ort} ist meine Heimat. Ich würde nie wegfließen.“', 'Übersetzung: „Sehr. Und {ort} mag mich auch, glaube ich.“'],
    },
    {
      q: 'Brunnen, kennst du BrunnenTV?',
      a: ['Übersetzung: „Natürlich. Ich habe alle {n} Folgen gesehen.“', 'Übersetzung: „Ja. Meine Cousine war schon in Folge 1.“'],
    },
    {
      q: 'Brunnen, was machst du nachts?',
      a: ['Übersetzung: „Ich plätschere leiser. Die Nachbarn wollen schlafen.“', 'Übersetzung: „Ich träume vom Meer. Aber nur ein bisschen.“'],
    },
    {
      q: 'Brunnen, ein Gruß an den Chat?',
      a: ['Übersetzung: „Hallo Chat! Bleibt flüssig.“', 'Übersetzung: „Liebe Grüße an alle, die gerade nicht trinken.“'],
    },
  ],
  // was im Untertitel steht, während der Brunnen antwortet (er spricht nicht, er plätschert)
  blubb: ['Blubb … plätscher … gluck.', 'Plitsch. Platsch. Blubb blubb.', 'Gluck gluck … plätscher … blubb!', 'Plätscher, plätscher … blubb.'],
  // der Chat: zur Frage, zur Antwort des Brunnens, nach der Übersetzung
  chatFrage: ['EIN INTERVIEW! 🎤', 'Jetzt wird es investigativ 🎤', 'Brunnen-Interview, mein Lieblingsformat 🎙️', 'Ob er antwortet? 👀'],
  chatAntwort: ['ER ANTWORTET!! 😱', 'Was hat er gesagt? 👀', 'OMI, übersetzen bitte!', 'Ich verstehe nur Blubb 😂', 'Fließend Brunnisch 💦'],
  chatNach: ['Weise Worte 🙏', 'Das erklärt einiges 😂', 'Bester Interviewgast bisher', 'OMI spricht Brunnisch?! 😳', 'Der Brunnen hat mehr Charisma als ich'],
};

// Der Wunschbrunnen (der Besitzer am 28.11.2026: „Das klingt interessant“): Mini Adam ruft dazu auf, ein Zuschauer
// wirft eine Münze und wünscht sich etwas, „Schöner Brunnen!“ wie immer, der Brunnen nimmt die Münze, OMI erklärt die
// Regel. Manchmal (WUNSCH.chance) erfüllt sich der Wunsch in der nächsten Runde, wirklich im Spiel: Ein Schauer zieht
// auf, König Knolli oder Scarbex raidet, oder Geld regnet in die Stream-Kasse. Sonst merkt der Chat, dass es nicht
// geklappt hat.
export const WUNSCHBRUNNEN = {
  key: 'wunsch',
  name: 'Wunschbrunnen',
  icon: '🪙',
  chance: 0.15,
  // Mini Adams Aufruf statt des Grußes (vor dem Ruf zu Ende: höchstens gut 38 Zeichen)
  aufruf: ['Wunschbrunnen! Wer wünscht sich was?', 'Münze rein, Wunsch raus!', 'Heute ist das hier ein Wunschbrunnen!', 'Wünsch dir was, Chat!'],
  // was im Untertitel steht, während der Brunnen die Münze nimmt
  blubb: ['Pling! … plätscher … blubb.', 'Plopp. Gluck gluck. Pling!', 'Pling … blubb blubb … plätscher.'],
  // OMIs Satz danach ({wunsch}: kurz, was gewünscht ist)
  omi: [
    'Münze ist drin. Wünsche erfüllen sich hier manchmal in der nächsten Runde.',
    'Wunsch notiert: {wunsch}. Ich gebe keine Garantie, ich bin nur das Navi.',
    'Der Brunnen hat die Münze angenommen. Ob er liefert, zeigt die nächste Runde.',
    'Registriert. Wunschbrunnen erfüllen nur manche Wünsche. Viel Glück!',
  ],
  chatAufruf: ['Ich hab eine Münze! 🪙', 'WUNSCHBRUNNEN 🪙✨', 'Darf ich auch was wünschen?', 'Augen zu und wünschen 🤞'],
  chatNach: ['Daumen drücken 🤞', 'Bitte bitte bitte 🙏', 'Das klappt nie 😂', 'Ich glaub dran ✨'],
};

/**
 * Was sich der Chat wünschen kann (Game.wunschTick erfüllt es): wunsch – die Zeile im Chat („Ich wünsche mir …“),
 * kurz – für OMI und den Hinweis am Rand, erfuellt / nicht – was der Chat dazu sagt. Einen Raid wünscht man sich von
 * dem, der als Nächster vorbeikommt (grosse.js RAIDER): {gast} sein Name, {ruf} wie ihn der Chat nennt, {zeichen}
 * (wunschTexte setzt sie ein).
 */
export const WUENSCHE = {
  regen: {
    wunsch: 'Regen, damit der Wischer zuckt! 🌧️',
    kurz: 'Regen für den Wischer',
    erfuellt: ['WUNSCH ERFÜLLT! Es regnet! 🌧️⛲', 'Der Wunschbrunnen liefert 🌧️', 'Jetzt zuckt er gleich 😂🌧️'],
    // … und bei Frost
    schnee: {
      wunsch: 'Schnee, damit der Wischer zuckt! ❄️',
      kurz: 'Schnee für den Wischer',
      erfuellt: ['WUNSCH ERFÜLLT! Es schneit! ❄️⛲', 'Der Wunschbrunnen liefert Schnee ❄️', 'Jetzt zuckt er gleich 😂❄️'],
    },
  },
  raid: {
    wunsch: 'einen Raid von {gast}! {zeichen}',
    kurz: 'ein Raid von {gast}',
    erfuellt: ['WUNSCH ERFÜLLT! {ruf} ist da {zeichen}⛲', 'Der Wunschbrunnen hat {ruf} bestellt 😱', 'Hat jemand gewünscht? {zeichen}'],
  },
  geld: {
    wunsch: 'einen Geldregen für die Stream-Kasse! 💶',
    kurz: 'Geldregen',
    erfuellt: ['WUNSCH ERFÜLLT! 💶⛲', 'Der Wunschbrunnen zahlt aus 💶', 'Geldregen, wie bestellt 💶✨'],
  },
};
/** Die Texte eines Wunschs (wunsch, kurz, erfuellt), beim Raid mit dem, der ihn bringt (gast: grosse.js RAIDER), Regen bei Frost als Schnee. */
export function wunschTexte(kind, gast = null, schnee = false) {
  const { wunsch, kurz, erfuellt } = (schnee && WUENSCHE[kind].schnee) || WUENSCHE[kind];
  const setze = (t) => (gast ? t.replace('{gast}', gast.name).replace('{ruf}', gast.kurz).replace('{zeichen}', gast.zeichen) : t);
  return { wunsch: setze(wunsch), kurz: setze(kurz), erfuellt: erfuellt.map(setze) };
}
export const WUNSCH = {
  // wie oft sich ein Wunsch erfüllt, und wann (Sekunden nach dem Ende der Folge)
  chance: 0.6,
  delay: [45, 120],
  // Geldregen in Euro (in Fünfern)
  geld: [10, 40],
  // ein Raid nur, wenn der letzte eine Weile her ist und der nächste ohnehin bald käme (Sekunden; der Wunsch holt ihn
  // nur nach vorn, Game.raidWish)
  raidGap: 300,
  raidSoon: 600,
  // was der Chat sagt, wenn sich nichts erfüllt ({ort}: wo die Münze liegt)
  nicht: ['Der Wunschbrunnen in {ort} hat wohl geschlafen 😴', 'Meine Münze in {ort} war wohl zu klein 😢', 'Wunschbrunnen {ort}: 0 von 1 Wunsch erfüllt 😂'],
  // OMI, wenn er sich erfüllt ({wunsch} kurz, {ort})
  omi: ['Der Wunschbrunnen in {ort} hat geliefert: {wunsch}.', 'Wunsch erfüllt: {wunsch}. Danke, Brunnen in {ort}!'],
};

// BrunnenTV Sport (Besitzer, 08.12.2026, Idee 8 aus dem Wissensarchiv): Magdeburg, 03.05.2018, am Brunnen am
// Ulrichplatz (https://youtu.be/CcC1Kzms8r4?t=2559). Adam watet barfuß durch den Brunnen, der Stadtführer nimmt das
// Mikrofon und wird zum Sportreporter: „Hier sehen Sie einen Adam, der sich gerade bereit macht für seinen
// 50-Meter-Sprint durch den Brunnen“, „Wie bereiten Sie sich auf Ihren täglichen Sportmarathon vor?“ – Adam: „Training,
// Training, Training. Das ist alles.“ – „Sie haben ein sehr erfolgreiches Zweitformat namens BrunnenTV. Wird das jetzt
// Ihr drittes Standbein, BrunnenTV Sport?“ Im Wasser dann: „Oh, das ist kalt.“ Im Spiel fragt ein namenloser
// Sportreporter (Stimme Brüll-William) statt des Grußes, Herr Schönnbrun antwortet vor dem Ruf (antwort, der Ruf kommt am Schluss), OMI fasst
// zusammen. Mini Adam läuft währenddessen eine Runde um den Brunnen (scenes/brunnenlauf.js).
// (Jede Frage muss zu „Training, Training, Training.“ passen: Bis 29.12.2026 antwortete er das auch auf „Wird das jetzt
// BrunnenTV Sport?“. Das dritte Standbein nennt jetzt nur OMI. tools/verstaendlich-test.mjs prüft es.)
export const SPORT = {
  key: 'sport',
  name: 'BrunnenTV Sport',
  icon: '🏃',
  chance: 0.1,
  reporter: 'Sportreporter',
  stimme: 'william',
  // die Frage des Reporters statt des Grußes (vor dem Ruf zu Ende: höchstens gut 38 Zeichen)
  fragen: ['Wie bereiten Sie sich vor?', 'Ihr Sportmarathon: Wie trainieren Sie?', 'Wie bleiben Sie so gut in Form?'],
  // Herrn Schönnbruns Antwort an der Stelle seines Fazits, vor dem Ruf („Das ist alles.“ passt nicht mehr davor)
  antwort: ['Training, Training, Training.'],
  // (ohne den Ort von damals: Gesprochen wird in einer Folge nur über den Brunnen im Bild. Und gelaufen wird um ihn
  // herum, nicht hindurch)
  omi: [
    'BrunnenTV Sport: eine ganze Runde um den Brunnen. Training ist alles.',
    'Erst der Stream, dann BrunnenTV, jetzt BrunnenTV Sport: das dritte Standbein.',
    'Sportmarathon am Brunnen in {ort}: Training, Training, Training.',
  ],
  chat: ['BRUNNENTV SPORT 🏃', 'Renn mal durchs Wasser! 💦', 'BrunnenTV Sport, sein drittes Standbein 😂', 'Sportmarathon 💪', 'Magdeburg 2018: 50-Meter-Sprint mittendurch 😱'],
  chatNach: ['Training, Training, Training 💪', 'Training ist alles 😂', 'Magdeburg 2018, im Wasser: „Oh, das ist kalt“ 🥶', 'Viel Erfolg, Herr Schönnbrun! 🏅'],
};

/** Alle Rubriken. */
export const RUBRIKEN = [INTERVIEW, WUNSCHBRUNNEN, SPORT];

/**
 * Welche Rubrik Folge n hat (oder null für eine gewöhnliche Folge). R: der Zufall der Folge (game.js startBrunnenTV),
 * last: die Rubrik der Folge davor, abroad: im Ausland grüßt er mit eigenem Gag (data-memes.js MEGAFON_AUSLAND) – der
 * bleibt. force: eine Rubrik erzwingen (Debug, Prüfstände).
 */
export function rubrikFor(n, R, { last = null, abroad = false, force = null } = {}) {
  if (force) return RUBRIKEN.find((r) => r.key === force) ?? null;
  if (n < 2 || abroad) return null;
  const roll = R();
  let sum = 0;
  for (const r of RUBRIKEN) {
    sum += r.chance;
    if (roll < sum) return r === last ? null : r;
  }
  return null;
}
