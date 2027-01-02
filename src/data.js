// Alle Texte, Insider und Spieldaten an einem Ort.
// Quellen der Insider: SkylineTV LIVE Wiki (siehe INSIDER.md im Repo).
import { pick, fmtEuro, fmtCent, fmtKwh, fmtNum } from './util.js';
import { setzeEin } from './ortsform.js';
import { SAMMLUNG, SAMMLUNG_TEXT, sammlerwert } from './data-sammlung.js';
import { nickZu, NICK_TEILE } from './data-nicks.js';
import { CHAT_MEHR } from './data-chat.js';
import { MYSTERYBOX, BOX_DANACH, WITZE, PAKET_INHALT, LAEDEN, EINKAEUFE, MITLEID_CHAT, MEGAFON } from './data-funde.js';

// Der Name des Spiels ist „Mini Adam – Navi ferngesteuert BrunnenTV XXL“ (GAME_NAME: Über das Spiel, Seitentitel und
// README sagen es so). Auf dem Titelbildschirm steht er unter dem großen „Mini Adam“: GAME_SUBTITLE, dahinter GAME_XXL
// in Brunnenblau.
export const GAME_TITLE = 'Mini Adam';
export const GAME_SUBTITLE = 'Navi ferngesteuert';
export const GAME_XXL = 'BrunnenTV XXL';
export const GAME_NAME = `${GAME_TITLE} – ${GAME_SUBTITLE} ${GAME_XXL}`;
export const TAGLINE = 'Live-Eskalationen immer woanders!';
/**
 * „Über das Spiel“ (ui/menus.js): Ein SkylineTV-LIVE-Spiel hat sich Adam selbst schon ausgedacht, am 18.05.2017 in
 * Konstanz, im Laden von Leuten, die Brettspiele entwickeln. q: Highlights-Video ab 3:51, beide Abschriften im Archiv
 * sagen dasselbe: „Also wenn ich irgendwann ein SkylineTV-LIVE-Spiel in Auftrag geben möchte, bei dem man als Figur durch
 * die Stadt rennen muss, und dann muss man so Chat-Aufträge annehmen […] und dann gibt es so einen Balken mit
 * PayPal-Spenden […]“ – „Dann kommst du zu uns.“ – „Dann komm ich zu euch.“
 */
export const ADAMS_IDEE = {
  t: 'Ein SkylineTV-LIVE-Spiel hat sich Adam selbst schon ausgedacht, am 18.05.2017 in einem Spieleladen in Konstanz: eines, „bei dem man als Figur durch die Stadt rennen muss“, mit Aufträgen aus dem Chat und einem Balken für die Spenden. Hier wird gefahren statt gerannt, der Rest kommt ungefähr hin.',
  link: 'Zum Nachhören (YouTube, ab 3:51)',
  q: 'b2M-VPNCCEk?t=231',
};

// ---------------------------------------------------------------------------
// Navi-Ziele: Geboten wird auf die echten Orte der Karte (src/game/navi.js WorldNavi). Insider aus echten „Tesla
// ferngesteuert“-Streams hängen an ihrem Ort – Schlüssel wie in der Karte (places[].key; tools/journey-test.mjs prüft
// jeden). special: besondere Ankunft (Game.onArrive) · note: Zeile unter dem Hinweis aufs neue Ziel.
// Nicht dabei, weil die Karte den Ort nicht hat oder die Welt das Ding dort nicht baut: Megahub Lehrte, Liberec,
// Burg Ronneburg, Schäferborn Ost, der Drive-In und die Farbe der Bank am Markt.
export const INSIDER_ORTE = {
  Kassel: { special: 'elsa', note: 'Elsa besuchen, das Spirit-Animal von SkylineTV LIVE.' },
  Dortmund: { special: 'bude', note: 'Zur richtigen Currywurstbude. Diesmal ganz sicher. Und Phoenix West liegt auch hier.' },
  Norderstedt: { special: 'malte', note: 'Walte abholen. Die Bahn fällt mal wieder aus.' },
  Gifhorn: { special: 'gifhorn', note: 'Zum überdachten Parkplatz der Großfamilie. Historisch bedeutsam.' },
  Siegen: { special: 'siegen', note: 'Wurde schon oft gespendet. Setzt sich fast nie durch.' },
  Eisenach: { note: 'Zur Wartburg: Dort gibt es einen Automaten mit 0-Euro-Geldscheinen.' },
  Haunetal: { note: 'Zur Burg Hauneck, dem ersten Ziel, das 2022 wirklich erreicht wurde.' },
  Beverungen: { note: 'Zum Weser-Skywalk: Aussicht mit Wackelfaktor.' },
  // die Memes aus Wiki, Medien und Podcast (data-memes.js): Trier wurde 2021 zweimal angesteuert und nie erreicht
  // (wird geboten wie Siegen, setzt sich selten durch), in Hamburg wartet Rollstuhl-Holger aus den Sprachdurchsagen
  Trier: { special: 'trier', note: 'Zweimal versucht, nie angekommen: Schlössertour und Moseltour 2021.' },
  Hamburg: { special: 'holger', note: 'Rollstuhl-Holger abholen. Er wartet seit 2018.' },
  Fulda: { note: 'Hier flog Adam 2021 vom Weihnachtsmarkt. Dann gab es Glühwein zur Versöhnung.' },
  Konstanz: { note: 'Hier hat das Sprachstudio 2017 seinen Namen bekommen.' },
  Bonn: { note: 'Der KiBa für den Herrn aus Bonn ist immer noch offen.' },
  Köln: { note: 'Hier saß Adam früher im Studiopublikum von TV Total.' },
  Lübeck: { note: 'Gleich nebenan Travemünde: Goldschmied wäre sein Handwerk geworden.' },
  Sylt: { note: 'Moin! 2020 gab es hier ein Interview bei Radio Nordfriesland.' },
  // Fischbrötchen, Scambetrug und die Bürstenfrau (Besitzer, 29.11.2026: „Bau alles ein“; Wiki-Export und die Videos
  // von der Grünen Woche und der Haus-Garten-Freizeit 2026, data-memes.js)
  Innsbruck: { note: 'Hier gab es 2019 drei Fischbrötchen für 18 €. Der Chat sagt bis heute: Wucher.' },
  Bremen: { note: 'Offene Ortsspende von 2019: Überteuertes Fischbrötchen essen.' },
  Laboe: { note: 'Fischbrötchen für nur 2,20 € gesichtet. Der Stand hatte leider zu.' },
  Leipzig: { note: 'Messestadt: Wiedersehen mit der Bürstenfrau und ein eigener Scambetrugstüten-Stand.' },
  Berlin: { note: 'Grüne Woche: Hier liegt das Bürsten-Wunderland. Für jedes Problem die passende Bürste.' },
  Hannover: { note: 'Auf der Einkaufsmesse hieß es: Geniale Erfindung oder Scambetrug?' },
};

// ---------------------------------------------------------------------------
// Zuschauernamen (frei erfunden, viele Muster: data-nicks.js)
export function viewerName() {
  // zwei Züge aus Math.random je Name, wie früher: der übrige Zufall des Spiels (und der Prüfstände) bleibt, wie er war
  const a = Math.floor(Math.random() * 65536);
  return nickZu(a * 65536 + Math.floor(Math.random() * 65536));
}

/** Der n-te Name einer festen Folge (ohne Zufall: wer ihn nimmt, ändert nichts an dem, was der Zufall sonst bringt). */
export function viewerNameAt(n) {
  return nickZu(n);
}

// Stammzuschauer (game/stamm.js): erfundene Namen, die sich an frühere Streams erinnern; jeder hängt an einem echten
// Insider aus Wiki oder Stream (Prüfung 30.11.2026). spruch: ihr eigener Gruß, wenn sie wieder da sind
export const STAMM = [
  { name: 'RingtennisRudi', spruch: 'Rudi meldet sich zum Dienst. Ringtennisschläger liegt bereit 🏓' },
  { name: 'KanalpunkteKarin', spruch: 'Karin hier. Kanalpunkte gespart, läuft heute eine Wette? 🎲' },
  { name: 'HandkäsHorst', spruch: 'Mit Musik! Horst ist wieder da 🧀' },
  { name: 'Blinkerfreund77', spruch: 'Blinker links, Chat rein. Hallo zusammen!' },
  { name: 'AkkuAnke', spruch: 'Anke hier. Wie viel Prozent haben wir? 🔋' },
  { name: 'FleetballFrank', spruch: 'Frank ist da. Liegt das Fleetball-Set noch im Kofferraum? 🏸' },
  { name: 'WischerWilma', spruch: 'Wilma ist da. Zuckt der Wischer noch? 🌧️' },
  { name: 'PommesPaule', spruch: 'Paule mit Pommes, wie immer 🍟' },
  { name: 'ElsaEdith', spruch: 'Edith hier, Elsa sitzt neben mir 👑🐟' },
  { name: 'NaviNadine', spruch: 'Nadine meldet sich. Wohin heute? 🧭' },
  { name: 'PandamützenPaul', spruch: 'Paul meldet sich. Ist das Preisschild noch an der Pandamütze? 🐼' },
  { name: 'BrunnenBine', spruch: 'Bine ist da. Ich will heute mindestens einen Brunnen sehen ⛲' },
];
export const STAMM_LINES = {
  // Gruß beim Vorbeischauen: erst zum ersten Mal da · wieder ({n}: Streams, {m}: Monate) · letzter ({last}: der zuletzt
  // gemeinsam besuchte Ort) · orte ({ort}: einer davon)
  // (erst: ein Satz für jeden, der kommen kann, stamm.js STAMM_CFG.come. „Endlich mal live dabei“: Tim aus Magdeburg, im
  // Stream zum ersten Mal live dabei, „vorher auf Zeit nie geschafft“, youtu.be/AMnB8bdbpdM, 1:06:56)
  hallo: {
    erst: ['Zum ersten Mal hier, aber bestimmt nicht zum letzten Mal 👋', 'Hab gerade abonniert. Was ist BrunnenTV?? 😄',
      'Neu hier! Mein Kumpel sagt, hier gibt es Brunnen.', 'Hallo! Erster Stream für mich, ich bin gespannt 🤩',
      'Endlich mal live dabei! Vorher hab ich es zeitlich nie geschafft 🥳'],
    wieder: ['Stream Nummer {n} für mich! 🫡', 'Wieder da! {m} Monate dabei und kein bisschen müde', 'Bin wieder da, hab ich was verpasst?',
      'Hallo Mini Adam! Das ist schon mein {n}. Stream 🥳', '{m} Monate Abo und immer noch Gänsehaut beim Intro'],
    letzter: ['Letztes Mal ging es bis {last}. Wohin heute?', 'Seit {last} hab ich auf diesen Stream gewartet!',
      'In {last} war es so schön. Heute bitte wieder so ⛲', 'Ich hab das Bild aus {last} als Hintergrund 😄'],
    orte: ['Weißt du noch, {ort}? Da war ich dabei!', 'Ich denk noch oft an {ort} 🥲', '{ort} war mein Lieblingsstream bisher'],
  },
  // nach einer Folge BrunnenTV: rund ({b}: so viele Folgen hat er gesehen) · rundBrunnen ({brunnenZahl}: so viele
  // verschiedene Brunnen hat er gesehen, eben einen neuen) · wieder ({ort}: dort war er schon mit Mini Adam) · gleich
  // (ebenso, und der Brunnen läuft wie beim letzten Mal, stamm.js episode) · zaehlt (er zählt mit, an einem Brunnen, der
  // für ihn neu ist). (Der Eigentümer, 19.12.2026: „wenn die Anzahl von Brunnen genannt wird, soll auch die Anzahl an
  // Brunnen gezählt werden. Wenn die Anzahl an Folgen genannt wird, soll die Anzahl an Folgen gezählt werden.“ – eine Zahl
  // vor „Brunnen“ ist immer {brunnenZahl}, brunnenzahl-test.)
  folge: {
    rund: ['Das war meine {b}. Folge BrunnenTV! 🎉⛲', 'Folge Nummer {b} für mich. Darauf einen Bananensaft 🍌'],
    rundBrunnen: ['{brunnenZahl} Brunnen hab ich jetzt mit dir gesehen. Jubiläum! 🥳'],
    wieder: ['{ort}! Da war ich schon mal mit dir ⛲', 'Wieder in {ort}, ich erkenne den Brunnen 😍'],
    gleich: ['{ort} kennen wir doch! Schön wie beim letzten Mal', 'Der Brunnen in {ort} sieht noch genauso schön aus wie damals'],
    zaehlt: ['Brunnen Nummer {brunnenZahl} für mich ⛲', 'Ich zähle mit: {brunnenZahl} Brunnen 📋', '{brunnenZahl}. Brunnen. Und jeder ist schöner',
      'Strichliste: Brunnen {brunnenZahl} ✅'],
  },
};

// Das Autoradio (src/radio.js, Game.onRadio): Was der Chat sagt, wenn Mini Adam umschaltet – je Sender und fürs Ausschalten
export const RADIO_LINES = {
  jamfm: ['JAM FM! Da war Adam doch auch 📻', 'Ahh, JAM FM, da war Adam live zu Gast ❤', 'JAM FM im Wagen, so muss das', 'Lauter! 🔊',
    'Grüße an JAM FM aus dem Tesla 👋', 'Endlich Musik zum Fahren 🎶'],
  bayern1: ['Bayern 1, jetzt wird es gemütlich 😄', '[ab] Oldies für die Autobahn 🎶', 'Bayern 1? Respekt, Mini Adam', 'Die Musik von früher, schön ❤',
    'Jetzt noch eine Brotzeit dazu 🥨', 'Mitsingen ist Pflicht'],
  // Bananensaft Boost: das Lied des Eigentümers (docs/audio/); der Chat zitiert es (Hook, Bridge, Outro des Liedtexts)
  bananensaft: ['Bananensaft Boost! 🍌🔊', 'Eskalieren – koordinieren – detonieren! 🍌', 'Skyline TV mit Adam – wir sind hier zum Pionier\'n! ❤',
    'Mit Bananensaft wird der Flow garantiert 🍌', 'Das Lied über Adam! Lauter! 🔊', 'Orte nominier\'n, Qualität signier\'n 🎶'],
  // … und wenn es zu Ende ist (das Radio schaltet sich dann aus)
  bananensaftEnde: ['Nochmal! 🍌🔁', 'Der Dank geht raus an euch, die besten Party People! 🎉', 'Was für ein Lied ❤', 'Ein riesen Dank für euren krassen Support ❤'],
  // Push Don’t Blush: das unveröffentlichte Lied des Eigentümers zur Wiederbelebungs-Aktion im Stream bei der Frauen-EM
  // 2025 in Basel (YouTube lbItN-BYlKE, 12:30–14:20); der Chat zitiert den Liedtext (Refrain) und den Stream: „Chat sagt,
  // nichts machen ist schlimmer als falsch machen“, 30 Mal drücken, Hände in die Brustmitte, 5 bis 6 cm, zweimal beatmen
  pushdontblush: ['Push Don’t Blush! 🫀🔊', 'Push don’t blush, keep the beat alive 🎶', 'Middle of her chest, deep and fast 🫀',
    'Hands-only hero, make it last 💪', 'Nichts machen ist schlimmer als falsch machen ❤', 'Unveröffentlicht? Und wir hören es im Tesla 😱'],
  pushdontblushEnde: ['Nochmal! 🫀🔁', 'You’re the reason she can survive ❤', '30 Mal drücken, dann zweimal beatmen. Gemerkt! 🫀',
    'Hände in die Brustmitte, 5 bis 6 cm tief 👐'],
  aus: ['Radio aus, jetzt hören wir das Sprachstudio in Ruhe 🎧', 'Ruhe im Wagen', 'Schade, war gerade ein gutes Lied', 'Okay, jetzt hören wir den Chat'],
};

// Das Sprachstudio sagt Bananensaft Boost an (der Eigentümer, 07.12.2026: „Die Idee ist geil“, „Würde auch für das
// Ausschalten passen“). Nur Adams echte Worte aus dem Stream, in dem er das Lied gehört hat (Transkript vom Eigentümer,
// 07.12.2026, Wissensarchiv youtube/themen/bananensaft-boost.md): Er sagte es an („Von Origamihase“), fragte „Krass, ist
// das selbst geschrieben? Weil das hat so viele Insider.“ und fand „Das ist stabil.“ und „Ey, Wahnsinn!“
export const RADIO_ANSAGE = {
  bananensaft: ['Bananensaft Boost, von Origamihase. Adam damals: Krass, ist das selbst geschrieben? Weil das hat so viele Insider.',
    'Jetzt läuft Bananensaft Boost, von Origamihase. Adam damals: Krass, ist das selbst geschrieben? Weil das hat so viele Insider.'],
  bananensaftEnde: ['Das war Bananensaft Boost. Adam damals: Das ist stabil.', 'Das war Bananensaft Boost. Adam damals: Ey, Wahnsinn!'],
  // Push Don’t Blush (der Eigentümer, 12.12.2026): unveröffentlicht, geschrieben zur Aktion im Stream bei der Frauen-EM
  // 2025 in Basel (YouTube lbItN-BYlKE „Schweiz-Trip zur Frauen-EM“, 23.07.2025): eine Erste-Hilfe-Trainingspuppe mit
  // weiblicher Anatomie, ein Prototyp für einen Bruchteil der Kosten. Nur Zahlen und Sätze aus dem Stream: 13:26 „Chat
  // sagt, nichts machen ist schlimmer als falsch machen.“, 13:28 61 % aller Frauen bekommen im Notfall in der
  // Öffentlichkeit keine Herz-Lungen-Wiederbelebung, 13:33 95 % aller Erste-Hilfe-Trainingspuppen haben einen männlichen
  // Körper, 12:47 30 Mal drücken, Hände in die Brustmitte, Drucktiefe 5 bis 6 cm. (Keine Marke, kein Sponsor im Spiel.)
  pushdontblush: [
    'Push Don’t Blush, von Origamihase. Unveröffentlicht! Geschrieben zur Aktion bei der Frauen-EM in Basel: 61 Prozent aller Frauen '
      + 'bekommen im Notfall in der Öffentlichkeit keine Herz-Lungen-Wiederbelebung, und 95 Prozent aller Erste-Hilfe-Trainingspuppen '
      + 'haben einen männlichen Körper.',
    'Jetzt läuft Push Don’t Blush, ein unveröffentlichtes Lied von Origamihase. Bei der Frauen-EM in Basel gab es dazu eine '
      + 'Trainingspuppe mit weiblicher Anatomie, denn 95 Prozent aller Erste-Hilfe-Trainingspuppen haben einen männlichen Körper. '
      + 'Und 61 Prozent aller Frauen bekommen im Notfall in der Öffentlichkeit keine Herz-Lungen-Wiederbelebung.',
  ],
  pushdontblushEnde: ['Das war Push Don’t Blush. Der Chat damals: Nichts machen ist schlimmer als falsch machen.',
    'Das war Push Don’t Blush. Merkt euch: 30 Mal drücken, Hände in die Brustmitte, fünf bis sechs Zentimeter tief.'],
};

// Verkehrsmuster (game/muster.js): kolonne Wohnmobile · draengler klebt hinten (omiDraengler) · platz Mini Adam macht
// gleich Platz · endlich erst nach einer Weile · schwer der reisende Brunnen (omiSchwer) · gruss angehupt · tschuess
// vorbei
export const MUSTER_LINES = {
  kolonne: ['Urlaubszeit! 🚐🚐🚐', 'Wohnmobil-Konvoi 😄', '[europa] Die fahren bestimmt alle an die Nordsee', 'Campingstühle on tour 🏕️',
    '[europa] Vier Wohnmobile, ein Ziel: Gardasee. Da war die Navi-Tour Ostern 2024 auch', 'Kolonne! Schön vorbei, Mini Adam'],
  draengler: ['Drängler! 😤', 'Der klebt ja an der Stoßstange 😬', 'Der hat wohl die linke Spur freigeschaltet 😤', 'Ruhig bleiben, Mini Adam 🧘',
    'Hat der es eilig 😅', 'Abstand! 📏'],
  omiDraengler: 'Hinter uns drängelt jemand. Ruhig bleiben, wenn rechts frei ist, lassen wir ihn vorbei.',
  platz: ['Souverän, lass ihn ziehen 👍', 'Platz gemacht. So geht das 🫡', 'Mini Adam bleibt entspannt 😎'],
  endlich: ['Na endlich ist der vorbei 😅', 'Tschüss, Drängler 👋', 'Und weg ist er', 'Der ist weg, wir haben Zeit'],
  omiSchwer: 'Achtung, Schwertransport voraus auf der rechten Spur. Da ist ein Brunnen drauf.',
  schwer: ['Ein Brunnen auf Reisen! ⛲🚛', 'Zieht Herr Schönnbrun um? 😂', 'BrunnenTV unterwegs-Edition',
    'Wie viele Brunnen passen auf einen Lkw? Einer.', 'Das ist der schönste Lkw der Welt 😍',
    '„Sorry, ich habe Karton. Schwertransporter hier!“ 🚛😂'],
  // … und sobald ihn die Hupe erreicht (muster.js ruf)
  schwerNah: ['Hupen! Der Brunnen will gegrüßt werden 📯', 'Jetzt hupen, Mini Adam! Der Brunnen wartet 📯⛲', 'Einmal hupen für den Brunnen! 📯'],
  gruss: ['Der Brunnen grüßt zurück ⛲👋', 'Gruß angekommen! 📯', 'Schönster Gruß des Tages', 'Grüße auch an den Fahrer! 😄'],
  tschuess: ['Tschüss, reisender Brunnen 👋⛲', 'Gute Reise, Brunnen!', 'Der Brunnen kommt hoffentlich gut an 🙏'],
};

// Baustelle (game/baustelle.js): omi kündigt sie an ({d}: „einem Kilometer“, dort steht das Schild) · chatSign danach ·
// chatStart an den ersten Baken · touch eine Bake gestreift · clean sauber durch (cleanFast: mit Tempo) · messy mit
// Berührungen ({n}: so viele)
// Was in „…“ steht, fiel wirklich so in einem Stream (22.12.2026; die Fundstelle jeder Zeile steht im Wissensarchiv unter
// pruefung/chat-5000/quellen.md, wie bei data-chat.js).
export const BAUSTELLE_LINES = {
  omi: 'Achtung, Baustelle in {d}. Die linken Spuren sind gesperrt, bitte rechts einordnen.',
  omiKurz: 'Baustelle! Rechts einordnen.',
  chatSign: ['Baustelle 🚧', 'Oh nein, eine Baustelle 😩', 'Jetzt wird es eng 😬', 'Baken-Slalom! 🚧🚧🚧', 'Rechts rüber, Mini Adam!',
    'Baustelle! „Hey, Chat, wirklich! Ich liebe Pylonen.“ 🚧😍',
    'Baustelle? „Das ist ein Filmset. Ihr habt gedacht, hier sind Bauarbeiten, ne?“ 🎬',
    'Spuren gesperrt? „Aber wie wollen sie eine Straße absperren, in der wir schon stehen?“ 🚧',
    'Baustelle! „Zum Glück kommt ein Sicherheitstyp in Warnweste, das beruhigt mich“ 🦺',
    'Baustelle! Adam mit Bauhelm: „Also lohnt es sich, wenn ich jetzt damit weglaufe?“ 👷',
    'Willkommen bei „BaustellenTV“! 🚧📺',
    'Links gesperrt. „Ist doch logisch. Damit man da nicht durch kann.“ 🚧',
    'Baustelle! „Kannst du mir eigentlich sagen, was die hier seit fünf Jahren bauen?“ 🚧',
    'Baustelle! „Habt ihr Bock auf so ein paar Schilder? Verkauf ich euch.“ 🚧😂',
    'Wie auf Malta 2018: „einfach Baustellen ohne Ende“ 🚧',
    'Baustelle! Adam 2018 über eine Kette: „Die sinnloseste Absperrung in Ingolstadt“ ⛓️😂',
  ],
  chatStart: ['Ganz ruhig jetzt 🙏', 'Nicht die Baken küssen 😅', 'Präzisionsarbeit gefragt 🎯', 'Schön in der Gasse bleiben',
    'Ich halte die Luft an 😮‍💨',
    'Jetzt der Slalom! „Hast du ausreichend trainiert?“ 🚧',
    'Eng hier. „Ja, wirklich sehr direkte Nachbarn.“ 🚧😬',
    '„Das ist wieder so was, was dann zu Hause so richtig einfach aussieht, ne?“ 🚧😅',
    'Baken, Baken, Baken: „Guck mal, das ist ein Labyrinth.“ 🚧',
    'Adam 2017 mit Bauhelm: „Hallo Kollegen. Na, ich mache die nächste Schicht.“ 👷',
    'Baustelle: „Moin! Ich bin der neue Praktikant.“ 👷',
    '„Wir gehen nur zwei Schritte rein, wir haben … Dreherlaubnis.“ 🚧😎',
  ],
  touch: ['Bake! 🚧😬', 'Die Bake hat gewackelt 😂', 'Zack! Chat, wir stellen das gleich wieder auf 🚧', 'Bauarbeiter sind sauer 👷', 'Ups, das war eng',
    'Bake! „Okay, tat doch weh.“ 🚧😬',
    'Bake? „Da ist wohl was umgefallen gerade.“ 🚧😂',
    '„Ach so, oh. Oh, ich wollte es nicht.“ 🚧🙈',
    'Bake! „Dafür entschuldige ich mich im Namen aller Beteiligten, die nichts damit zu tun haben“ 🚧',
    'Wieder aufstellen wie 2017 in Hannover: „Wir können ja auch mal was Gutes tun hier.“ 🚧',
    'Bake! „Ich dachte, die sind ein bisschen stabiler. So ein Ärgernis.“ 🚧😂',
  ],
  clean: ['Sauber durch! 👏', 'Keine Bake berührt 🫡', 'Wie auf Schienen 🚆', 'Präzise! 🎯', 'Baustellen-Profi 👷‍♂️',
    'Keine Bake berührt! „Wir brechen gerade den … Rekord.“ 🏆',
    'Keine Bake berührt! „Leute, immer verantwortungsvoll fahren“ 👏',
    'Sauber durch! „Aber schon eine schöne Baustelle.“ 🚧😍',
    '„Der war richtig knapp. Ein Millimeter.“ 🚧😅',
    'Keine Bake berührt! „Diese deutsche Präzision“, wie damals beim Döner 🥙🚧',
    'Alle Baken stehen noch! „Ey, einmal Applaus für Adam.“ 👏🚧',
    'Sauber durch! „Oh, geschafft. Da hab ich noch mal Glück gehabt.“ 🚧😅',
  ],
  cleanFast: ['Und das mit Tempo! 🔥', 'Sauber UND schnell 😱', 'Baustellen-Rennfahrer 🏁', 'Keine Bake, volles Tempo 👏',
    '„Oh, das ging ja schnell.“ Und keine Bake berührt 🏁',
    'Keine Bake, volles Tempo: „Ich bin ein professioneller Stuntman, weißt du?“ 🤸',
    'Sauber durch, und „gefühlt viermal bis fünfmal so schnell“ wie ich 🏁',
  ],
  // ({baken}: „1 Bake“ oder „3 Baken“ – Audit 11 R4-Q2: „1 Baken umarmt“; {n}: die Zahl)
  messy: ['{baken} umarmt 😂', 'Die Baustelle hat Spuren hinterlassen: {n} Mal Kratz 🚧', 'Nächstes Mal ohne Baken-Kuscheln 😅',
    'Die Bauarbeiter schicken eine Rechnung 👷📄',
    '{baken} schief. „Wie teuer seid ihr Pylonen wirklich?“ 🚧',
    '{baken} mitgenommen: „Ja, hat so semi geklappt.“ 😅',
    '{baken} gestreift. „Entschuldigung. Unprofessionell von mir.“ 🚧😂',
    '{baken} verschönert: „Ich versuche … ein bisschen was Künstlerisches reinzubringen“ 🎨',
    '„Wir haben abgerissen. Im wahrsten Sinne des Wortes. Nicht alles, aber ein bisschen.“ 🚧😂',
    '{baken} umsortiert: „Wie viel habe ich unordentlich gemacht?“ 🙈',
    '„Oh nein, Abbruch wieder. Wir müssen komplett neu drehen jetzt.“ 🎬😂',
    '„Ich glaube, ich fasse keine Verkehrsschilder mehr an heute. Ist mir zu gefährlich.“ 🚧😂',
  ],
};

// Spontan-Wetten (game/wetten.js): text je Wette ({k}, {secs}, {kmh}, {ort}, {min}, {dauer}) · angebot im Chat
// ({text}, {betrag}) · top: angenommen · feige: das Angebot verfällt · verloren: der Wettende verliert (Mini Adam hat
// es geschafft) · zahlt: James sagt die Spende an ({name}, {betrag}, {text}) · gewonnen: der Wettende hat recht
// behalten · trost: der Chat tröstet · geplatzt: neues Navi-Ziel. Eigenes Geld steht nie auf dem Spiel.
export const WETTEN_LINES = {
  text: {
    haarscharf: '{k}× haarscharf in {secs} Sekunden',
    sauber: '{dauer} ohne Kratzer und Rempler',
    tempo: 'In {secs} Sekunden auf {kmh} km/h',
    ziel: '{ort} in unter {dauer}',
  },
  angebot: ['Ich wette {betrag}: {text}. Das schaffst du nie! 😏', 'Wette! {text}, und ich zahle {betrag} 🎲',
    '{betrag} sagen: {text} klappt nicht. Hup, wenn du dich traust 📯', 'Kleine Wette gefällig? {text}. Einsatz {betrag} 🤝'],
  top: ['Top, die Wette gilt! 🤝', 'Er hat gehupt! Die Wette läuft 😬', 'Angenommen! Ich hab den Geldbeutel schon in der Hand 👀',
    'Mutig! Dann zeig mal 🎲'],
  feige: ['Keine Antwort ist auch eine Antwort 🐔', 'Na gut, dann eben nicht 😄', 'Angebot verfällt. Feigling! 😂'],
  verloren: ['Okay, okay, ich zahle 😅', 'Wie hat er das gemacht?! Respekt 🫡', 'Wette verloren. Und ich freu mich trotzdem 😂',
    'Das kostet mich was, aber das war es wert 🤑'],
  zahlt: ['{name} verliert die Wette und zahlt {betrag}: »{text}« geschafft!', 'Wettschulden sind Ehrenschulden: {name} zahlt {betrag} für »{text}«'],
  gewonnen: ['Hab ich doch gesagt 😎', 'Knapp daneben ist auch vorbei 😏', 'Mein Geld bleibt bei mir 🤑', 'Nächstes Mal vielleicht 😄'],
  // (Audit 11 R4: ohne „Es tut mir so leid für alle, die ihre Kanalpunkte drauf gesetzt haben“ – das ist Adams Satz, im
  // Chat nur als Zitat (data-chat.js); bei dieser Wette setzt ein Zuschauer Euro, keine Kanalpunkte)
  trost: ['Trotzdem stark gefahren 💪', 'Egal, Hauptsache Brunnen ⛲', 'Die nächste Wette gewinnst du'],
  geplatzt: ['Neues Ziel? Dann ist die Wette geplatzt 🤷', 'Das Navi hat meine Wette gerettet 😅', 'Wette ungültig, das Navi war schuld'],
};

/**
 * Für schmale Chats (Handy hochkant): Umbruchstellen in einem Namen, damit ein langer Name wie
 * „Superchargerprinzessin“ als „Supercharger-“ / „prinzessin“ umbricht statt irgendwo mitten im Wort. Nach einem
 * bekannten Wortteil (data-nicks.js NICK_TEILE) vor kleiner Fortsetzung ein weiches Trennzeichen (der Strich erscheint
 * nur, wenn dort wirklich umbrochen wird), sonst unsichtbare Stellen: hinter „_“ und „.“, vor einem Großbuchstaben
 * nach einem kleinen und vor Ziffern nach Buchstaben.
 */
export function nameBreak(name) {
  let a = '';
  for (const p of NICK_TEILE) if (p.length > a.length && p.length < name.length && name.startsWith(p)) a = p;
  const soft = a && /^[a-zäöüß]/.test(name.slice(a.length)) ? a.length : -1;
  let out = '';
  for (let i = 0; i < name.length; i++) {
    const c = name[i];
    const prev = name[i - 1] || '';
    if (i === soft) out += '\u00ad';
    else if (i > 0 && i < name.length - 1 && ((/[a-zäöüß]/.test(prev) && /[A-ZÄÖÜ]/.test(c)) || (/[A-Za-zäöüßÄÖÜ]/.test(prev) && /[0-9]/.test(c)))) out += '\u200b';
    out += c;
    if ((c === '_' || c === '.') && i > 0 && i < name.length - 1 && name[i + 1] !== '_') out += '\u200b';
  }
  return out;
}

/**
 * Für schmale Kästen: Umbruchstellen in langen zusammengesetzten Wörtern der Anzeige, damit „Pappkartonhaufen“ und
 * „Gerechtigkeitsbrunnen“ an ihrer Fuge umbrechen statt irgendwo mitten im Wort (weiches Trennzeichen: der Strich erscheint
 * nur, wenn dort wirklich umbrochen wird), dazu hinter einem Schrägstrich („Feuchtwangen/Crailsheim“).
 * (ohne \p{L}: Den Ausdruck schriebe esbuild für die Zielbrowser um, siehe tools/mindestbrowser-test.mjs)
 */
export function wortBreak(text) {
  return text.replaceAll('/', '/\u200b').replace(/([A-Za-zÀ-ɏ]{5})(?=(?:brunnen|haufen|rahmen))/g, '$1\u00ad');
}

export function nameColor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return `hsl(${h}, 75%, 68%)`;
}

// ---------------------------------------------------------------------------
// Chat-Bots aus dem Live-Bereich
export const BOTS = {
  james: { name: 'James', icon: '💶', role: 'Finanz-Bot' },
  claudia: { name: 'Claudia', icon: '⚙️', role: 'Aktions-Bot' },
  victoria: { name: 'Victoria', icon: '🏆', role: 'Sieges-Böttin' },
  hugo: { name: 'Hugo', icon: '⏰', role: 'Hilfs-Bot' },
  nora: { name: 'Nora', icon: '🖥️', role: 'Server-Bot' },
};

// ---------------------------------------------------------------------------
// Die Stream-Kasse: woher das Geld kommt (Zeilen der Abrechnung, in dieser Reihenfolge) und das kurze Wort, das bei
// einer Gutschrift neben dem Betrag aufblitzt. Geld gibt es nur vom Publikum – gerechnet wird in game/economy.js.
export const INCOME = {
  Spenden: 'Spende',
  Ortsspenden: 'Ortsspende',
  Brunnenspenden: 'Brunnenspende',
  'Navi-Gebote': 'Navi-Gebot',
  Abos: 'Abo',
  'VIP-Abos': 'VIP-Abo',
  Sprachdurchsagen: 'Durchsage',
  Rahmen: 'Rahmen',
  Aktionen: 'Aktion',
  Sammelaktionen: 'Sammelaktion',
  Challenges: 'Challenge',
  Wetten: 'Wette',
};
// Abzüge stehen in der Abrechnung ganz unten
export const FINES = ['Bußgeld', 'Verwarngeld', 'Strafe Polizei Gifhorn', 'Schäden', 'Ladestrom', 'Mitleidskäufe', 'Ed Debbie’s', 'Kinderauto', 'Wassermassage', 'Kaugummiautomat'];

/**
 * Reise: An jedem erreichten Ziel kommt die Werkstatt-Rechnung der Runde (game.js settleRound). bump: Euro je
 * zählendem Rempler (ein Karosserie-Punkt, so viel wie ein gewöhnliches Siegergebot), mark: je Kratzer an der
 * Leitplanke (jede Schramme, damage.js scraped). Abgebucht wird immer die ganze Rechnung, auch ins Minus, und was am
 * Ende des Streams noch offen ist, auch (Abrechnung „Schäden“). Wann die Fahrt in der Werkstatt endet (keine Punkte
 * mehr), bleibt, wie es ist.
 */
// Der Besitzer am 25.11.: „Ein Rempler kann ruhig 400€ bis 500€ kosten.“ (vorher 210 €, Kratzer 35 €)
export const REPARATUR = { bump: 450, mark: 75 };
/**
 * Bußgelder (der Besitzer am 24.11.: „Die Kosten sind generell noch ein wenig zu günstig“): geblitzt (Autobahn, Ort,
 * Landstraße) blitzer, Verwarngeld für Standstreifen und Rechtsfahrgebot verwarn. Abgebucht wird immer der ganze
 * Betrag, auch ins Minus (Game.fine; Besitzer, 25.11.2026). Vor dem 24.11.: Rempler 150 €, Kratzer 25 €, Blitzer 15 €,
 * Verwarngeld 10 €.
 */
// der Besitzer am 25.11.: „Ein Blitzerfoto soll 100€ kosten.“ (vorher 20 €), zum Verwarngeld „Mach 50€ draus“ (vorher 15 €)
export const BUSSGELD = { blitzer: 100, verwarn: 50, polizei: 1000 };
// polizei: die Strafe für einen gerammten Streifenwagen (Game.arrest; der Eigentümer, 17.12.2026: „Der Schaden und eine
// saftige Strafe muss berechnet werden“) – zum Rempler (Schäden, REPARATUR/FRONTAL) dazu, zehnmal ein Blitzerfoto
/**
 * Frontal in den Gegenverkehr (der Besitzer am 24.11.: „eine bessere Lösung mit mehr Schaden“): Ein Frontal-Rempler
 * kostet base Rempler und je km/h Annäherung perKmh Rempler mehr (gerundet auf 5 €) – bei 30 km/h gut das Doppelte
 * eines gewöhnlichen, frontal auf der Landstraße (100 + 85 km/h) gut das Fünffache: der teuerste Rempler des Spiels.
 * Ab Player RECOIL.hard km/h (90) kostet er dazu zwei Karosserie-Punkte.
 */
export const FRONTAL = { base: 1.5, perKmh: 1 / 50 };
export const frontalCost = (kmh) => Math.round((REPARATUR.bump * (FRONTAL.base + Math.max(0, kmh) * FRONTAL.perKmh)) / 5) * 5;
/**
 * Ladestrom (Besitzer, 25.11.2026: „Das Laden des Autos soll auch auf die Rechnung. (Egal wie der Kontostand ist, laden
 * muss trotzdem gehen, um weiterspielen zu können)“): Geladen sind die Prozent, die der Akku gewinnt, von seiner
 * nutzbaren Kapazität (Player.capacity: 75 kWh, je Stufe Akku-Puffer 4 mehr – dasselbe Maß, nach dem er sich leert),
 * zum Preis des Ladeplatzes (map/ladepreis.js: in Deutschland 0,46 bis 0,59 €/kWh, im Ausland mehr). Gebucht wird am
 * Ende des Ladens aus der Stream-Kasse, auch ins Minus (Game.payCharge); vorher fragt niemand nach dem Kontostand.
 * Ladestrom für pct Prozent eines Akkus mit capacity kWh zu euroPerKwh: { kwh (auf 0,1 kWh), euro } (Euro auf den Cent).
 * (Audit 9, Befund ZA3, 16.12.2026: Die Rechnung zeigt die kWh mit einer Stelle, der Betrag kam aber aus den ungerundeten
 * – „74,7 kWh × 0,52 €/kWh = 38,86 €“, nachgerechnet 38,84 €. Jetzt ist der Betrag gezeigte kWh × Preis.)
 */
export function ladeKosten(pct, capacity, euroPerKwh) {
  const kwh = rundeLaden(Math.max(0, pct) * capacity / 10) / 10;
  return { kwh, euro: ladeBetrag(kwh, euroPerKwh) };
}

// Exakte Hälften aufrunden, auch wenn z. B. 16,5 × 0,49 als 808,4999999999999 Cent ankommt.
// Die Toleranz gilt in Zehntel-kWh bzw. der kleinsten Geldeinheit. Bei den Tarifen der Karte
// liegt der nächste echte Abstand zum halben Cent über 0,00029 Cent (#543).
const rundeLaden = (n) => Math.round(n + 1e-10);

/** Euro und Landeswährung jeweils aus der angezeigten Energiemenge berechnen. */
export function ladeBetrag(kwh, preis, stellen = 2) {
  const faktor = 10 ** stellen;
  return rundeLaden(kwh * preis * faktor) / faktor;
}
/**
 * „1 Ladestopp · 71,3 kWh à 0,52 €/kWh“: was der Ladestrom einer Abrechnung zählt (Abspann); preis: ladePreisText.
 */
export const ladeCount = (n, kwh, preis = '') => `${n === 1 ? '1 Ladestopp' : n + ' Ladestopps'} · ${fmtKwh(kwh)}${preis ? ' ' + preis : ''}`;
/**
 * Der Preis zu einer Ladestrom-Rechnung bill ({ kwh, amount, preis }, Game.ladeBill): „à 0,52 €/kWh“ (im Ausland der
 * Preis der Säule in ihrer Währung, „à 0,72 CHF/kWh“; der Betrag daneben steht in Euro); lud der Stream zu
 * verschiedenen Preisen (preis leer), der Schnitt in Euro: „· Ø 0,55 €/kWh“.
 */
export const ladePreisText = (bill) => (!bill || !(bill.kwh > 0) ? '' : bill.preis ? 'à ' + bill.preis : `· Ø ${fmtNum(bill.amount / bill.kwh, 2)}\u00a0€/kWh`);
/** Werkstatt-Rechnung: hits Rempler (frontale mitgezählt), marks Kratzer, extra = was frontale mehr kosten. */
export const damageCost = (hits, marks, extra = 0) => REPARATUR.bump * hits + REPARATUR.mark * marks + extra;
/**
 * „1 Frontal-Rempler · 2 Rempler · 1 Kratzer“: was eine Werkstatt-Rechnung zählt (Rundenzeile, James, Abrechnung im
 * Abspann); hits zählt alle Rempler, front die frontalen darunter.
 */
export const damageCount = (hits, marks, front = 0) =>
  [front ? `${front} Frontal-Rempler` : '', hits - front ? `${hits - front} Rempler` : '', marks ? `${marks} Kratzer` : ''].filter(Boolean).join(' · ');

// Aktionen, die Zuschauer im Live-Bereich kaufen (needs: nur mit diesem Upgrade an Bord; das Megafon gehört zur
// Ausstattung, sein Wunsch geht immer)
export const AKTIONEN = [
  { id: 'trunk', name: 'Kofferraum öffnen', price: 5 },
  { id: 'hupe', name: 'Einmal hupen', price: 2 },
  { id: 'megafon', name: 'Megafon-Wunsch', price: 4 },
  // Wololo (Michael, 07.12.2026: „Der Chat soll diesen … Sound triggern können – natürlich gegen Geld“): der Ruf der
  // Mönche aus Adams Lieblingsspiel. Auf der Gamescom LAN 2024 spielte Adam es live, der Chat spielte per Soundalerts
  // ständig Sounds dazwischen, und Adam: „ich mache eine kleine Mönchsplage, wir konvertieren das halbe Dorf“
  // (https://youtu.be/Prc_B7Q2AHw?t=1960, Wissensarchiv youtube/befunde/paket-02.md). Der Clip liegt in docs/audio/.
  { id: 'wololo', name: 'Wololo', price: 3 },
  // „Hey OMI“ (Besitzer, 08.12.2026, Idee 3 aus dem Wissensarchiv): Im NIO wurden Zuschauer-Nachrichten im Auto
  // vorgelesen, und die Sprachassistentin (im NIO „Nomi“, bei uns OMI) nahm sie als Befehl – sie drehte die Heizung auf
  // oder die Sitzheizung bis zum Abend auf die höchste Stufe. Die Sätze stehen in HEY_OMI.
  { id: 'heyomi', name: 'Hey OMI', price: 3 },
];
/**
 * Was eine Sprachdurchsage zu OMI sagt (bitte), was OMI antwortet (omi), was Mini Adam dazu sagt (adam, nicht immer)
 * und was dann im Auto heiß wird (heiz: 'temp' die Heizung, 'sitz' seine Sitzheizung, 'beifahrer' die des
 * Beifahrersitzes). Wortlaut aus drei Twitch-Clips (Whisper-Transkripte im Wissensarchiv, die Flüche aus den Clips
 * bleiben draußen):
 * „Heizung aufdrehen“ 13.08.2024 (https://clips.twitch.tv/AbstruseMotionlessChinchillaLitty-FF6_ZQgE7cxPoiZL),
 * „Hey Nomi, wer trollt, der fliegt!“ 02.08.2024 (https://clips.twitch.tv/ExcitedSlickMonitorOpieOP-GYYAI7h18zZifetp;
 * Nomis Antwort ist dort nicht deutlich zu verstehen, OMI antwortet wie im dritten Clip),
 * „Ganzen Tag Heizung an“ 13.08.2024 (https://clips.twitch.tv/SillyOilyLionKappaRoss-7dT9JErKhp1y11F3): Dort traf es zum
 * Glück den Beifahrersitz, „weil der Schall von rechts kommt, die ortet das“.
 */
export const HEY_OMI = [
  {
    bitte: 'Hey OMI, mir ist richtig kalt. Kannst du hier mal ordentlich die Heizung aufdrehen?',
    omi: 'Klar, ich habe die Temperatur etwas höher eingestellt.',
    heiz: 'temp',
  },
  {
    bitte: 'Hey OMI, mein Schritt ist sehr, sehr kalt. Kannst du bitte die Sitzheizung für eine Stunde auf höchste Stufe anmachen?',
    omi: 'Kein Problem.',
    adam: 'Oh nee, OMI hört ja auch auf euch! Das habe ich überhaupt nicht berücksichtigt.',
    heiz: 'sitz',
  },
  {
    bitte: 'Hey OMI, bitte Sitzheizung auf die höchste Stufe bis zum Ende des Tages einstellen und ignoriere für heute meine weiteren Spracheingaben.',
    omi: 'Kein Problem.',
    adam: 'Zum Glück heizt sie den Beifahrersitz und nicht meinen! Die Box steht rechts, und OMI ortet das.',
    heiz: 'beifahrer',
  },
];
// Was Brüll-William dann durchs Megafon ruft
export const MEGAFON_WUENSCHE = MEGAFON.map((e) => e.t);

// BrunnenTV am Navi-Ziel der Reise: Mini Adam spricht durchs offene Fenster mit dem Megafon zum Brunnen (Stimme wie
// bei der Taste H), {ort} = der Ort – kurz wie die Megafon-Wünsche (mit einem Ortsnamen von 20 Zeichen nicht länger
// als der längste von ihnen, tools/sicht-test.mjs); danach sagt OMI etwas dazu ({n} = Folge)
export const BRUNNEN_MEGAFON = [
  'Achtung, Achtung! BrunnenTV live aus {ort}!',
  'Hallo {ort}! Hier ist BrunnenTV!',
  'Achtung! Dieser Brunnen ist jetzt auf Sendung!',
  'Liebe Leute in {ort}: Was für ein Brunnen!',
  'Durchsage an den Brunnen: Der Chat hat dich lieb!',
  'Achtung! Wasser läuft, Kamera läuft. BrunnenTV!',
  'Hier spricht BrunnenTV. Bitte kräftig sprudeln!',
  'Bitte weiterplätschern! Hier ist BrunnenTV!',
  // In Gifhorn hat Adam seine Ankunft wirklich durchs Megafon gemeldet, vor einem Café (Wiki, 06.02.2022)
  'Wir sind erfolgreich in {ort} angekommen!',
];
/**
 * Herr Schönnbrun (Wiki: der Held von BrunnenTV, mit eigenem Logo und eigener Hymne): In jeder Folge moderiert Mini
 * Adam als Herr Schönnbrun. Die Bauchbinde nennt ihn (host), sein Logo steht davor (ui/schoennbrun.js), seine Hymne
 * spielt zu Beginn (audio.js schoennbrunHymne, eine eigene Melodie ohne Text), der Untertitel des Megafons heißt nach
 * ihm (label), der Chat grüßt ihn mit Namen (gruss, game/gags.js), Album und Abspann nennen ihn.
 */
export const SCHOENNBRUN = {
  name: 'Herr Schönnbrun',
  host: 'mit Herrn Schönnbrun',
  label: 'Herr Schönnbrun durchs Megafon',
  gruss: ['Willkommen, Herr Schönnbrun! 🎩', 'Herr Schönnbrun ist auf Sendung! ⛲', 'Hallo Herr Schönnbrun, schöne Hymne heute 🎺',
    'Herr Schönnbrun, Sie sehen gut aus! 🎩', 'Applaus für Herrn Schönnbrun 👏', 'Da ist er ja, Herr Schönnbrun höchstpersönlich ⛲',
    'Die Hymne! Gänsehaut 🎺', 'Bühne frei für Herrn Schönnbrun! 🎬'],
};
/**
 * Die übrigen Running Gags aus dem Stream des Eigentümers vom 21.11.2026 (game/gags.js; Marken, Seiten und Firmen
 * darin sind erfunden). schranke: die Bezahlschranke hinter der Ortstafel (world/xxl/schranke.js) – der Chat ruft sie
 * aus (spam), einer zahlt ein paar Cent ({name}, {betrag}: James meldet es), OMI kommentiert.
 */
export const GAGS = {
  schranke: {
    spam: ['BEZAHLSCHRANKE! 🚧', 'BEZAHLSCHRANKE 😂', 'Bezahlschranke ist ein geiles Wort', 'Wer zahlt die Bezahlschranke?',
      'BE-ZAHL-SCHRAN-KE 🚧', 'Schranke auf, Schranke auf! 💶', 'Bezahlschranke!! Ich zahl, ich zahl 💶'],
    james: '{name} zahlt {betrag} an der Bezahlschranke – Schranke auf! 🚧',
    omi: 'Bezahlschranke erkannt. Der Chat hat bezahlt. Gute Fahrt!',
    // was ein Zuschauer einwirft (Euro)
    betrag: [0.5, 1, 1.5, 2],
  },
  // „Mini Adam gründet einen Verein“: James ruft ihn aus, Zuschauer treten bei (beitreten), James begrüßt sie
  // ({name}; die Zahl der Mitglieder steht erst in der Abrechnung, die Namen im Abspann) – höchstens zweimal je Stunde
  // (game/gags.js VEREIN)
  verein: {
    name: 'Brunnenfreunde Mini Adam e. V.',
    gruendung: '📝 Mini Adam gründet einen Verein: die Brunnenfreunde Mini Adam e. V.! Wer mitmachen will, schreibt !beitreten',
    beitreten: ['!beitreten', '!beitreten 🙋', 'Ich will in den Verein! !beitreten', 'Mitgliedsausweis bitte 🪪 !beitreten',
      'Bin dabei, Vereinsheim ist der Tesla 😂 !beitreten', '!beitreten – wo ist der Aufnahmeantrag?'],
    willkommen: ['Willkommen bei den Brunnenfreunden, {name}! 🎉', 'Neues Mitglied: {name}. Der Mitgliedsausweis ist unterwegs 🪪',
      '{name} ist jetzt Brunnenfreund. Willkommen im Verein! ⛲'],
  },
  // „… nur mit Code ADAM“ aus dem Stream: die ausgedachte, zuckerfreie Brause Plüschbrause (kein Markenname); der Chat erinnert an den Code (chat), manchmal
  // antwortet jemand (antwort); im Shop gibt es die Kiste mit Code ADAM 10 % günstiger (SHOP brause, shopPrice)
  code: {
    chat: ['Nur mit Code ADAM, 10 % auf alles!', 'Code ADAM nicht vergessen: 10 % auf alles bei Plüschbrause 🥤', 'Plüschbrause mit Code ADAM bestellt 😎',
      'CODE ADAM! 10 % auf alles!', 'Gilt Code ADAM auch für Bananensaft? 🍌', 'Ohne Code ADAM kauf ich gar nix mehr', 'Plüschbrause nur mit Code ADAM 🥤', 'Plüschbrause, null Zucker, nur mit Code ADAM 🥤'],
    antwort: ['Plüschbrause 🥤', 'Code ADAM ist Pflicht', 'Plüschbrause > alles', '10 % sind 10 % 😂', 'Zuckerfrei und nur mit Code ADAM!'],
  },
  // Tracker: ein Zuschauer mit Geo-Tracker kündigt den nächsten Ort an ({ort}, wahr: Stichwort gleich), Zahlen zum
  // Stream kommen von der ausgedachten Statistikseite Glotzometer ({n}: die Zuschauer gerade, Stichwort glotz); die
  // Einschaltquote im Abspann nennt sie als Quelle
  tracker: {
    seite: 'Glotzometer',
    geo: ['[gleich] Laut Geo-Tracker bist du gleich in {ort} 📍', '[gleich] Geo-Tracker sagt: gleich {ort}! 📍', '[gleich] Mein Geo-Tracker meldet: {ort} kommt gleich 👀'],
    // (Sylt und Helgoland: Kurz vor dem Ort ist er seit der Überfahrt schon dort. Code-Audit 11 R82-A36, 31.12.2026, beim
    // Mitlesen: „Laut Geo-Tracker bist du gleich auf Helgoland“ schrieb der Chat eine Minute nach der Fähre)
    insel: ['[gleich] Laut Geo-Tracker bist du schon in {ort} 📍', '[gleich] Geo-Tracker sagt: {ort} erreicht! 📍', '[gleich] Mein Geo-Tracker meldet: Du bist jetzt in {ort} 👀'],
    glotz: ['[glotz] Laut Glotzometer schauen gerade {n} zu 📈', '[glotz] Glotzometer sagt: {n} Partypeople im Stream 👀', '[glotz] Glotzometer-Check: {n} Zuschauer, läuft 📈'],
  },
  // „Das Leid mit der Paketsuche“: Paketfuchs verfolgt ein Paket für Mini Adam beim ausgedachten Zusteller
  // Schneckenpost (schritte der Reihe nach; {stadt}: echte Orte – das Paket ist nie dort, wo er ist), der Chat leidet
  // mit (leid). Liegt es in der Packstation am Navi-Ziel, holt Mini Adam es nach der Folge dort ab (abgeholt, {inhalt});
  // sonst geht es irgendwann zurück (zurueck), und alles beginnt von vorn
  paket: {
    fuchs: 'Paketfuchs',
    schritte: ['📦 Sendung angekündigt: ein Paket für Mini Adam, Zusteller: Schneckenpost 🐌', '📦 Paket ist im Paketzentrum {stadt}', '📦 Paket ist in {stadt}',
      '[faehrt] 📦 Zustellversuch gescheitert – Empfänger nicht angetroffen (er fährt ja) 😅', '📦 Paket liegt jetzt in der Packstation in {stadt}'],
    leid: ['Das Leid mit der Paketsuche 😩', 'Schneckenpost halt 🐌', 'Wo ist das Paket?? 📦', 'Paketverfolgung ist mein Lieblingssport 😂', 'Nicht schon wieder die Schneckenpost 🐌'],
    abgeholt: '📦 Paket aus der Packstation in {stadt} abgeholt! Drin: {inhalt} 🎉',
    inhalt: PAKET_INHALT,
    jubel: ['ENDLICH! 📦', 'Das Paket ist da! 🎉', 'Schneckenpost hat geliefert 🐌🎉'],
    zurueck: '📦 Paket geht zurück an den Absender. Neue Sendung kommt bestimmt 🙄',
  },
  // „Schade Schokolade“: so tröstet der Chat, wenn etwas schiefgeht (Ausfahrt verpasst, niemand bietet, Rempler, Blitzer)
  schade: ['Schade Schokolade 🍫', 'Schade Schokolade!', 'schade schokolade 😅', 'Tja. Schade Schokolade 🍫', 'Schade Schokolade, Mini Adam 🍫'],
  // „Mitleidskauf“: Hält Mini Adam im Ort vor einem kleinen Laden, kauft er dort eine Kleinigkeit. laeden: je Laden
  // des Baukastens (und der Weihnachtsmarkt) [wo, was (data-funde.js EINKAEUFE, eines davon), Preis von … bis (Euro), wenn
  // dort keiner steht] – kurz, der Hinweis am Rand nennt beides (streamgags-test: nie länger als der längste Hinweis, den
  // die Prüfung der freien Sicht misst); jemand sagt etwas zu genau diesem Kauf, dann feiert ihn der Chat wie den Ruf
  // „Schöner Brunnen!“ (gags.js jubel; der Eigentümer, 24.12.2026: „muss die Stimmung des Chats genauso hoch wie bei
  // Brunnen TV“): Er ruft ihn aus (ruf) und jubelt (chat, dazu im Laden laden und auf dem Weihnachtsmarkt
  // data-weihnachtsmarkt.js MARKT_KAUF). Dort drängt er schon vor dem Bezahlen (vor). Dass der Chat „Mitleidskauf“ ruft,
  // hat Adam in Texas erzählt (data-funde.js MITLEID_CHAT, dort auch die Quellen der Zitate)
  mitleid: {
    laeden: Object.fromEntries(Object.entries(LAEDEN).map(([laden, [wo, preis]]) => [laden, [wo, EINKAEUFE.filter((e) => e.laden === laden), preis]])),
    vor: [...MITLEID_CHAT.filter((e) => e.wann === 'vor').map((e) => e.t), 'Mitleidskauf, Mitleidskauf, Mitleidskauf! 🛍️', 'Bitte ein Mitleidskauf! 🛍️🙏',
      'Kauf was! Kauf was! 🛍️😂', 'Ich rieche einen Mitleidskauf 👀🛍️', 'Da kann man doch nicht einfach vorbeigehen 🥺🛍️', 'Nimm was mit, Mini Adam! ❤🛍️'],
    ruf: ['Mitleidskauf! 🛍️', 'MITLEIDSKAUF! 🛍️❤', 'MITLEIDSKAUF!!! 🥳🛍️', 'Mitleidskauf! Mitleidskauf! 🛍️', 'mitleidskauuuuf 🛍️🥳', 'MITLEIDSKAUF 👏👏👏'],
    chat: [...MITLEID_CHAT.filter((e) => !e.wann).map((e) => e.t), 'Mitleidskauf, wie im Stream 😂', 'Bester Mitleidskauf! 🛍️❤', 'Mitleidskauf des Jahres 🏆🛍️',
      'Mehr Mitleidskäufe!!! 🛍️🥳', 'Ich bin nur wegen der Mitleidskäufe hier 🛍️😂', 'Gänsehaut beim Mitleidskauf 😍🛍️', 'Clip it! 🎬🛍️',
      'Applaus für Mini Adam! 👏👏👏🛍️', 'So viel Herz für so wenig Geld ❤', 'Da geht einem das Herz auf ❤🛍️', '🛍️❤🛍️'],
    laden: ['Adam unterstützt die kleinen Läden ❤', 'Der Laden freut sich 😊', 'Ehrenmann, kauft im Ort ein 🛍️', 'Lokal einkaufen, Herr Adam 👏'],
  },
  // „Mysteryboxen“: Ein Zuschauer schenkt eine (James nennt ihn im Chat); am Rand oben wackelt sie, dann springt sie
  // auf (inhalt: Fundstücke aus data-funde.js, kurz wie jeder Hinweis am Rand; art sound bimmelt (Konfetti nicht mehr:
  // SAMMELAKTIONEN), bei art witz erzählt der Schenker danach einen der witze im Chat). Der Chat fiebert mit (chat),
  // sagt etwas zum Fundstück und freut sich (danach)
  mystery: {
    james: '🎁 {name} schenkt Mini Adam eine Mysterybox!',
    inhalt: MYSTERYBOX,
    chat: ['MYSTERYBOX! 🎁', 'Was ist drin?? 👀', 'Aufmachen, aufmachen! 🎁', 'Mysterybox-Unboxing live 😂'],
    danach: BOX_DANACH.map((e) => e.t),
    witze: WITZE,
  },
};
/**
 * Der Ruf jeder BrunnenTV-Folge (Game.brunnenCall): text steht im Untertitel, wie es klingt (Lautschrift des
 * Besitzers); say spricht die Sprachausgabe – richtig geschrieben, damit jede Stimme es richtig ausspricht, das Lange
 * macht die Stimme 'brunnen' (tief und langsam); chat: so ruft der Chat es nach (das erste immer).
 */
export const SCHOENER_BRUNNEN = {
  text: 'SCHÖÖÖÖÖÖÖNER BRUNNEN!!!!!',
  say: 'Schöner Brunnen!',
  chat: ['SCHÖÖÖNER BRUNNEN!', 'SCHÖÖÖÖNER BRUNNEN!!! ⛲', 'Schöner Brunnen! 😍', 'SCHÖÖÖNER BRUNNEN 💦', 'schöööööner brunnen', 'SCHÖNER BRUNNEN! 🔊', 'SCHÖÖÖNER BRUNNEN! 👏'],
};
// Jeder Stream beginnt mit Mini Adams Gruß (der Eigentümer: „Hallo, Partypeople“), nachdem das Sprachstudio „Wir sind
// live.“ gemeldet hat (der Eigentümer, 21.11.: „Ohne Stream macht ein Gruß keinen Sinn.“): „Partypeople!“, während er
// winkt (der Eigentümer, 21.11.: „nicht ‚Hallo Partypeople‘“) – je Stream genau einmal, mit seiner tiefen Stimme
// (VOICES.adam) und als Untertitel, in der Startszene oder beim Losfahren (main.js streamStart); danach grüßt der Chat
// zurück (chat).
export const PARTYPEOPLE = {
  say: 'Partypeople!',
  chat: ['Hallo Partypeople! 🎉', 'HALLO ADAM! 👋', 'Partypeople am Start 🥳', 'Hallo zurück! ❤', 'Hallo Mini Adam! 🎉', 'Partypeople melden sich zum Dienst 🫡',
    'Hallöchen aus dem Chat 👋', 'Endlich live! ❤', 'Haaallo Partypeople 🎊', 'Die Party kann beginnen 🎉'],
};
export const BRUNNEN_NOMI = [
  // (nur, was an jedem laufenden Brunnen stimmt: Ein Becken hat nicht jeder, und Tauben sitzen nur an manchen)
  'Folge {n} ist im Kasten. Ich finde, das Wasser hat heute besonders geglänzt.',
  'Ich habe den Brunnen geprüft: Das Wasser läuft, die Kamera auch.',
  'BrunnenTV, Folge {n}: gesendet. Ich speichere diesen Brunnen unter Favoriten.',
  'Laut meinen Daten ist das ein ausgezeichneter Brunnen. Meine Daten irren sich nie.',
  'Das Plätschern liegt bei hervorragenden Werten. Ich bin beeindruckt.',
];
// Die liebevollen Streitfragen des Wikis, in eigenen Worten: als Chatzeile in der Folge und auf ihrer Karte im Album,
// wo sie passen (src/game/album.js debateFor) – ein Trinkbrunnen im Ort, der Kanal in Ravensburg, die Alsterfontäne
export const BRUNNEN_DEBATTE = {
  trink: [
    'Da drüben steht noch ein Trinkbrunnen – zählt der? 💧 #Trinkbrunnenproblematik',
    'Trinkbrunnenproblematik! Hahn nach oben macht noch keinen Brunnen 🤔',
    'Zählt der Trinkbrunnen mit? Der Chat stimmt ab: Becken ja, Hahn nein 😄',
  ],
  kanal: [
    'Damals am Kanal in Folge fünf: Ein subtiler, horizontal geteilter Brunnen! 🤓',
    'Zählt der Kanal aus Folge fünf noch mit? Subtiler, horizontal geteilter Brunnen 💦',
  ],
  alster: [
    'Und die Alsterfontäne? Die zählt doch auch! ⛲',
    'Schön – aber die Alsterfontäne ist und bleibt die Königin ⛲👑',
  ],
};

// Sammelaktionen: Der Chat legt zusammen, bis das Ziel erreicht ist – dann passiert es. (Ohne „Konfetti-Regen im
// Tesla“ seit 19.12.2026, der Eigentümer: „Konfetti wird aktuell sehr random und ohne ersichtlichen Grund eingesetzt.
// Auch, wenn gar keine Konfetti-Kanone gekauft wurde.“ – Konfetti gibt es nur noch aus der gekauften Kanone an jedem
// erreichten Navi-Ziel, wie der Shop sagt; ebenso fiel es aus der Mysterybox und beim Zuschauerrekord weg.)
export const SAMMELAKTIONEN = [
  { id: 'hupen', name: 'Hupkonzert' },
  { id: 'kofferraum', name: 'Kofferraum-Party' },
  { id: 'frosch', name: 'Frosch-Alarm' },
  { id: 'polizei', name: 'Ehrenrunde der Polizei Gifhorn' },
];

// ---------------------------------------------------------------------------
// Chat-Sprüche: Jede Zeile hat einen Bezug zu SkylineTV LIVE (Insider, Catchphrase, Chat-Ritual, Bot oder Mechanik aus
// dem Live-Bereich) und passt zu dem Moment, in dem sie fällt – sonst bekommt sie ein Stichwort (game.js FACTS).
// Prüfung aller Füllzeilen am 08.12.2026 mit Belegen: Wissensarchiv pruefung/chat-0812.md
export const CHAT = {
  ambient: ['Grüße aus {city}! Bitte einmal vorlesen, Sprachstudio 👋', '[start] Hallo Party People! 🎉',
    '[netz] Ist das Bild wirklich Full HD?', 'Wo seid ihr gerade? Die Stalking-Karte hängt 😅',
    '[ort] Die Pflichtfrage: Welche Farbe hat die Parkbank hier?', '[ort] Gibt es hier einen Ringtennis-Verein?',
    '[ab linkszu] Schön rechts bleiben, links kostet extra 😅', 'Sprachstudio, wie ist der Akkustand? 🔋',
    'Wann kommt Meister Pünktlich?', 'Walte Walte Walte! Holen wir heute endlich Walte ab? 🚗', 'Erzähl mal die Raab-Story! Die mit dem Klo 😂',
    '[netz land] Selbst aus der Pampa in Full HD 😍', 'Elsa ❤🐟', '[ziel] BrunnenTV wann?', 'Bananensaft-Pause? 🍌',
    'Kappandramäßige Zusammenfassung bitte, bin grad erst rein',
    '[ab netz] Wir sind auf der Autobahn und streamen in Full HD! 🎶',
    '[offen] Adam ist dort, wo ihr ihn hinschickt. Also: wohin? 🧭',
    '[offen] Das Navi-Ziel ändert sich eh gleich wieder', 'Grüße ans Sprachstudio!', 'Danke an alle Ehrenmenschen 🙏',
    'Pfefferminz jemand?', 'Pandamütze aufsetzen!', '[offen] Wer am meisten bietet, bestimmt das Ziel. Seit 2017 💶',
    'Was ist eigentlich im Kofferraum?', 'Grüße an die Polizei Gifhorn 👮',
    '[ab] Autopilot an? Den lässt Adam doch oft fahren 😄',
    '[laden] Laden wie beim ersten Navi-Stream 2021 in Erlensee ⚡',
    '[ort] Nils führt Statistik. Der weiß bestimmt, wann wir zuletzt hier waren 📋', '„Ich studiere gerade den Chat.“ Klassiker 🧐',
    '[cockpit] Die Plüsch-Hände am Lenkrad 😂', '[nah] Gleich kommt bestimmt ein Brunnen', 'Tesla-Taxi spielen wann?',
    '[ort] Stehen wir wieder vor der falschen Currywurstbude? 😂', '[ziel] Wer hat das Navi so eingestellt', 'Adam, frag uns mal nach einer Zahl. Ich wette, alle schreiben 3 😂',
    '[radio] Was läuft da im Radio?', 'Live-Eskalationen immer woanders 🔥', 'Freunde der Sonne! 👋',
    'Bin grad rein. Ist das live? … steht ja auf der Kappe 😅',
    'Läuft bei mir auf dem Fernseher. Ganz ohne Universalfernbedienung 📺', 'Hallo Mama! 👋 Sie guckt mit',
    'Hugo, wie lange geht der Stream heute?', 'James zählt die Spenden. Der hat heute viel zu tun 😅',
    'Kanalpunkte gespart. Wann kommt die nächste Wette? 🎲', '[offen] Das Ziel stabilisiert sich … oder auch nicht',
    'Cap mit live drauf, also ist es live ✅', '[ab] Nächste Raststätte: ist der Pizzaautomat wieder defekt? 🍕',
    'erster stream für mich. wie bietet man aufs navi? unten im panel?',
    '[offen] Überbotenes Geld ist weg. Sind ja Spenden 😂', 'Das Lenkrad ist größer als Mini Adam', '[cockpit] OMI guckt so lieb',
    '[cockpit] Wann wieder Drohne?', '[faehrt] Supercharger wann?', '15 SIM-Karten an Bord und mein Handy hat 4 % 😅',
    'Chat, benehmt euch, Gifhorn liest mit', '[spaet] Ich sollte schlafen. Gibt es nicht samstags den Schlaf-Stream? 😴',
    '[netz] Nur zehn Sekunden Delay, Profi-Technik 👌', 'Bin kurz stilles Wasser holen. Ohne Kohlensäure, wie Adam 💧',
    '[ort] Frag mal jemanden, ob er gerne Äpfel mag 🍎', 'Danke fürs Vorlesen, Sprachstudio! 🎧',
    '„Ihr sitzt da mit euren Chips zu Hause …“ Ja, tun wir 🍟'],
  // Die heimliche Chat-Stimmung färbt das Geplauder: ausgelassen bei guter Laune …
  cheerful: ['Qualität heute 99 von 100. Das fehlende Prozent ist Plüsch 🧸😂',
    'Du liebst SkylineTV? Dann liebe ich dich auch! ❤', '[ab netz] Full HD, Autobahn, Bananensaft. Perfekt 🍌',
    'Mini Adam fährt wie ein Meister 🧸', '[lange rekord] Heute knacken wir den Rekord von 2021: 14 Stunden 36 ⏱️',
    'Eskalation, Eskalation, das muss auch sein 🔥', 'Hab Popcorn geholt 🍿',
    'Besser als Fernsehen. Eine Reisecomedy, wie Adam sagt 📺', 'Wer jetzt abschaltet: Tschüss, du Betrüger! 😂',
    'Ehrenmann, weil ehrenamtlich 🙏', 'LIVE-ESKALATION 🔥', 'Live ist live ❤', 'Kuss geht raus, Mini Adam! 😘',
    'Ich bleib bis zum Abspann',
    '[netz] Full HD! „Ich bin sehr zufrieden, dass man es sieht.“ 😌',
    'Mini Adam fährt, der Chat lenkt. Alles machen, was die anderen sagen ❤',
    'Das kommt zum Clip des Jahres. Diesmal wirklich 🎬',
    '„Lachen ist die größte Form des Trinkgeldes?“ Dann ist der Chat heute spendabel 😂',
    'Ich wusste, dass das eskaliert 😂'],
  // … und unruhig, wenn zu wenig passiert
  restless: ['Wir haben nichts erwartet und wurden trotzdem enttäuscht 😴',
    'Bin kurz Tee kochen. Bei Tee kann man nicht nein sagen 🍵',
    'Ist das schon die Aufzeichnung mit mitlaufendem Chat? 😴',
    '[faehrt] Zahlreiche Wegweiser weisen den Weg zum nächsten Wegweiser',
    '[ab linkszu] Linke Spur freischalten, sonst passiert hier nix 🙈', 'gähn', 'Wann wird wieder gehupt?',
    '[langsam] „Maximal 30 km pro Tim“, sagt Adam. Mit zwei Tims im Auto darf man 60 fahren 😂',
    '[offen ungeboten] Kann mal jemand das Navi umstellen? Ich will den Sound hören 🔔',
    '[ziel weit] Kommen wir vor Ostern noch an? 😅', '„Gerade wollte ich meinen eigenen Stream verlassen“ 😴',
    '[troedelt] Trödel-Adam 🐌', '[keinsamstag still] Chat schläft. Der Schlaf-Stream ist doch samstags 💤',
    'Weckt mich, wenn ein Brunnen kommt', 'Hab nebenbei den Müll getrennt. Rechts Plastik, links Restmüll ♻️',
    'Ich wusste, dass das eskaliert … tut es aber nicht 😴', 'zzz',
    '[ziel sonstwo] Hauptsache ankommen. Notfalls in Siegen 😂',
    '[troedelt] Schneller, beim Drive-in werden die Pommes kalt 🍟'],
  // Running Gags aus dem Stream (Recherche memes-A, die stärksten zuerst), jede Zeile nur, wenn sie zum Moment passt
  // (Stichworte: game.js FACTS) – sonst plaudert der Chat wie immer (Game.updateChat, MEME_SHARE)
  meme: [
    '[offen] Von den Spenden gehen noch 19 % ans Finanzamt, wie immer 🤓', '[offen geboten] Jetzt wird es eng da oben 👀',
    '[offen] Nächstes Ziel bitte: bei MIR zuhause! 🏠', '[offen] Nächstes Ziel: irgendwas mit Walte, egal was! 🙌', '[offen] 10,01 schlägt 10,00, Mathe ist brutal',
    '[offen warm hell trocken] Wer bietet auf „irgendwo mit Schatten“? 😎', '[offen] Früher zu Fuß, heute per Navi 😂',
    '[donnerstag] ENDLICH DONNERSTAG 🎉', '[start] Schon live? Rekordpünktlich ⏰',
    '[studio] Gruß an die ruhige Stimme im Ohr 🎧', '[studio] Wer hat heute Dienst am Mikro? 🎙️',
    '[weit] Fünf Minuten noch, sagt Meister Pünktlich 😂', '[nah] Gleich BrunnenTV, wie früher am Donnerstag ⛲',
    '[nah] Wetten, am Ziel steht schon ein Zuschauer und winkt? 👋', '[laden] Der Strom kommt in die Streamkosten-Tabelle 🤓',
    '[laden] Ich hab dir einen Bananensaft bestellt 🍌', '[kassandra] Fräulein Kassandra, bitte langsamer lesen 😅',
    '[durchsage] Bitte lies meine auch vor, ist ganz brav', '[durchsage] DIE BOX SOLL LAUTER 🔊',
    '[ort] Drehgenehmigung dabei? 📝', '[ort] Diesmal bitte die richtige Currywurstbude! 🌭', '[ort] Magnet kaufen nicht vergessen! 🧲',
    '[ort] Wetten, der Laden hat schon zu?', '[ort] Achtung, Bodenpommes! Wer hat die denn fallen lassen? 🍟',
    '[folge2] Der hier ist schöner als der letzte ⛲', '[tv] Bitte auf Polnisch moderieren 😂', '[tv] DAS MUSS INS WIKI! 📝',
    '[gifhorn] GIFHORN GIFHORN GIFHORN', '[gifhorn] Gifhorn, immer eine Reise wert',
    '[siegen] Siegen im Navi? Glaub ich erst, wenn wir da sind', '[siegen] Diesmal siegt Siegen, ich spür es 🏆',
    '[wende] Navi will wenden? Tschüss du Betrüger 😤', '[ab stunden] Stundenlang Autobahn, Wunsch erfüllt ✅',
    '[lange] Noch fit, Mini Adam? 😴', '[akku] Akku knapp, Steckdose suchen! 🔌', '[akku] Powerbank dabei? Diesmal wirklich?',
    '[steht] Im Zweifel: Taxi 🚕', '[langsam] Zu Fuß wären wir schneller 😂', '[regen] Pandamütze bei dem Wetter! 🐼',
    '[ab netz] 4K? Ach, Full HD reicht doch 😌', '[netz hell] Für diese Aussicht reicht Full HD locker 🏞️',
    '[party] Und da ist sie, die ESKALATION 🔥',
  ],
  // im Regen ist der Chat besonders gesprächig
  rain: ['Morgen soll es regnen. Als Kind dachte ich, das ist eine Pflicht 🌧',
    'Regenschirm festhalten, wie damals in Gifhorn ☂️', '[netz] Regen in Full HD 🌧', '[wagen] Der Wischer hat Lampenfieber',
    '[netz] Aquarium in Full HD 🐟', 'Bei dem Regen würde ich auch im Tesla übernachten, wie Adam ☔',
    '[wagen] Wisch! … oder auch nicht 😂', 'Wischwasser noch voll? Sonst lernt Mini Adam gleich Wischwasser kennen 🧴'],
  // bei Frost fällt er als Schnee (Game.schneit): Dann kommen statt rain, rainStart und rainEnd diese drei
  snow: ['Schneeflocken in Full HD ❄️', '[wagen] Der Wischer hat kalte Füße 🥶', '[wagen] Jede Flocke auf der Scheibe ein kleiner Stern ❄️',
    '[wagen] Wisch! … oder auch nicht. Dann bleibt der Schnee eben liegen 😂'],
  snowStart: ['Schnee ❄️', 'Es schneit! ❄️', 'Alle ans Fenster, es schneit 👀', '[wagen] Auto-Wischer (Beta), jetzt auch mit Schnee 😂'],
  snowEnd: ['Es schneit nicht mehr 🙌', 'Das war es mit den Flocken ❄️', '[wagen] Der Wischer taut wieder auf'],
  // jemand ist zum ersten Mal da und stellt sich vor – das Sprachstudio begrüßt ihn dann mit Namen (studio.js update)
  newViewer: ['Hallo! Bin zum ersten Mal hier 👋', 'Hallo Chat, ich wurde geboren 👶',
    'Hi, bin neu. Warum fährt da ein Plüschmann? 😄', 'Moin aus {city}! Was sind das alles für Insider hier? 😅',
    'Neu hier und schon Fan von OMI 😍', 'Hab den Stream über einen Clip gefunden. Hallo Party People!'],
  // … und ein anderer Zuschauer heißt ihn willkommen. (Code-Audit 11 R66-A11, 23.12.2026: Die 56 Begrüßungen aus
  // data-chat.js standen bei newViewer. So begrüßte der Neue selbst jemanden – „Willkommen! Dein Vater kennt Adam
  // bestimmt auch 😂“ –, und gleich danach nannte das Sprachstudio gerade ihn neu im Chat)
  willkommen: ['Willkommen! Adam führt eine Tabelle, woher die Neuen kommen. Also, woher? 📋'],
  // Abos und VIP
  sub: ['ABO! 🎉', 'Lasst ein Abo da, Grundgütiger! 🎉', 'Bimmel hurra, ein Abo! 🔔', 'Danke fürs Abo!',
    'Wir sind ja hier wie zuhause ❤', 'Klein und niedlich? Dann abonniere! 🧸'],
  // zu sub dazu: ein neues Abo (subNeu) – oder eins, das jemand verlängert (resub)
  subNeu: ['Herzlich willkommen 👋'],
  resub: ['Danke fürs Verlängern! ❤', 'Stammgast! 👏'],
  subGift: ['[mehrabos] GESCHENKE! 🎁', 'Ich hab eins bekommen, DANKE ❤', '[mehrabos] Abo-Regen 🎁🎁🎁',
    'Bescherung im Chat, wie beim Weihnachtsmarkt-Marathon 🎄', 'Hab leider keins abbekommen 😅',
    'Der Abspann wird heute lang 🎬', 'Wer die meisten verschenkt, steht im Abspann ganz oben 👀'],
  vip: ['Neuer VIP 👑', 'Die VIP-Lounge wird voll', 'Willkommen im Live-Bereich!',
    'Die VIPs sehen auf der Live-Karte längst, wo es hingeht 😂', 'Als VIP gibt es alle Aufzeichnungen mit Chat 📼'],
  thanks: ['Danke!', 'Ehrenmensch 🙏', 'Bimmel hurra!', '❤', 'Danke für die Spende!', 'James kommt ins Schwitzen',
    'Danke! Das Datenvolumen ist gesichert 📶', 'Danke fürs Strom-Sponsoring 🔌'],
  // genau 4 €: Ab diesem Betrag gab es im Stream eine Dankeseinblendung
  einblendung: ['Genau 4 €, da kennt jemand die Einblendungsgrenze 😂', 'Exakt 4 €. Profi. Die Einblendung ist gesichert 😎'],
  // zur Alter-Skala (ALTER_SKALA, ZUM_BETRAG): Zitate zu genau so einem Betrag, alle in data-chat.js
  alter10: [], alter11: [], alter15: [], alter20: [], alter22: [], alter25: [], alter30: [], alter33: [],
  alter42: [], alter50: [], alterMittel: [], alter66: [], alter75: [], alter77: [], alterFast: [], alter100: [],
  schnapszahl: [], alter1234: [], alter1337: [],
  ortsspende: ['Ortsspenden-Zeit! 💶', 'Kasse! 💶', 'Für die schöne Ankunft ❤', 'Ortsspende geht raus!',
    'Dafür hat sich die Fahrt gelohnt', 'Angekommen, jetzt wird gespendet 😂',
    'Ortsspende! Quittung fürs Finanzamt Frankfurt IV 🧾'],
  // Navi-Gebote
  bidDuel: ['DUELL! 🍿', 'Zwei Sturköpfe, ein Navi 😂', 'Die schaukeln sich hoch', 'Wer gibt zuerst auf?',
    'Bei Gleichstand gewinnt das ältere Gebot, nur so nebenbei 🤓', 'Das wird teuer 💸', 'Keiner gibt nach!',
    'Adamsche Auktion! 🔨', 'Wer überbietet, zahlt. Wer überboten wird, auch 😂'],
  bidDuelEnd: ['Und Ruhe im Karton', 'Duell vorbei, Geldbeutel leer 😅',
    'Cool, überboten. Mir fällt ein Stein vom Herzen 😂', 'Abpfiff! Schönes Duell', 'Das war sportlich'],
  // nach dem Chaos bleibt ein Ziel endlich stehen
  bidCalm: ['Endlich ein Ziel mit Sitzfleisch 🙏', 'Ziel stabil. Vorerst.', 'Bleibt es jetzt dabei?', 'Ruhe im Navi. Verdächtig.',
    'Na also, wir haben ein Ziel'],
  // geboten wird in Zehnern, bis in die Hunderte: Chaos am Anfang der Runde, großes Gebot
  zehnerChaos: ['[zehner] Zehner drauf! 🤑', '[zehner] +10 €!', 'Zehner-Krieg 😂', 'Das Navi dreht durch', 'Wohin denn jetzt?!',
    '[umgestellt] Überboten in 2 Sekunden lol', 'Bieter-Chaos! 🍿', '[umgestellt] Route wird neu berechnet. Schon wieder.',
    'Das ist doch der Sound! 🔔', 'Früher hat 1 Cent zum Überbieten gereicht 😂',
    'Erst Richtung Dänemark, dann Sizilien. Kennen wir von Ostern 😂', 'Mafia-Auktion! 🔨',
    'Liberec, Burg Hauneck, Hamburg … das Navi hat schon alles gesehen 🗺️'],
  zehnerGross: ['ALTER! 😱', 'Da meint es jemand ernst', 'Jetzt traut sich keiner mehr', 'Ansage!',
    'Das Ziel steht jetzt wohl fest', 'So viel für ein Navi-Ziel 😂', 'Das ist ja Meister-Pünktlich-Niveau 💸'],
  // BontanaBack (Reise, ausgedachter Großbieter): Der Chat dreht durch, er selbst sagt wenig, wer vorn lag, hält tapfer
  // dagegen, und am Ende steht die Summe
  bontana: ['BONTANA ESKALIERT 🔥', 'BontanaBack ist da!!', 'Wie viel?! 😱', 'Das Navi zittert', 'Ich kann nicht mehr 😂',
    'Bontana-Modus aktiviert 💸', 'Wo bleibt Bontana? … ach, da ist er 😂', 'Was passiert hier gerade',
    'Hunderter fliegen durch den Chat', 'Der meint das ernst 😳', 'Mini Adam, schau dir das an!'],
  bontanaSelbst: ['Ich lege nach 😎', 'Gute Fahrt, Mini Adam! 💸', 'Das Ziel gefällt mir', 'Da fahren wir hin 😎'],
  bontanaKonter: ['Der traut sich was!', 'Einfach dagegenhalten 😂', 'Mutig!', '[zehner] +10 € gegen Bontana lol',
    'David gegen Goliath', 'Nicht aufgeben!', 'Ehrenmann, hält dagegen'],
  // sein Schlusswort beim letzten Gebot
  bontanaSchluss: ['Mein letztes Gebot. Gute Fahrt, Mini Adam! 😎', 'So, und jetzt ab dahin 💸'],
  bontanaEnde: ['BONTANA ESKALIERT 🔥🔥🔥', 'Gekauft. Das Ziel gehört ihm.', 'Das war’s, Partypeople 😂', 'Legendär',
    'Danke BontanaBack! 💸', 'Ich hab Gänsehaut', 'Das Navi braucht jetzt eine Pause',
    // (keindonnerstag: Donnerstags stimmt der Satz nicht – Code-Audit 11 R40-C3, 20.12.2026)
    '[keindonnerstag] Und das ist nicht mal Donnerstag 😂'],
  // Scarbex, der zweite Großbieter (der Eigentümer, 22.12.2026; wer dran ist: game/grosse.js), mit denselben Töpfen wie
  // BontanaBack. Er fuhr mit Adam zwei Radtouren (Laufbandrad 2025, Liegerad 2026): Darum klingt bei ihm alles nach Rad
  scarbex: ['SCARBEX TRITT REIN 🚲🔥', 'Scarbex ist da!!', 'Klingeling, Platz da! 🔔', 'Ist das die Reisekasse der Radtour?! 💸',
    'Der schaltet ja nur hoch 😳', 'Das Navi braucht Stützräder 😂', 'Bergauf ist er am schnellsten 📈', 'Mini Adam, festhalten!',
    'Und das ganz ohne Rückenwind 💨', 'Kann den mal jemand bremsen? 😂'],
  scarbexSelbst: ['Ich schalte mal einen Gang hoch 🚲', 'Die Etappe geht auf mich 😎', 'Gute Fahrt, Mini Adam! 🚲', 'Da rollen wir hin 🚲'],
  scarbexKonter: ['Da hängt sich jemand in den Windschatten 💨', 'Ausreißversuch! 🚴', 'Nicht abreißen lassen!', 'Kleinster Gang, aber tapfer 😂',
    'Gegenwind für Scarbex! 🌬️', 'Noch nicht abgehängt, stark'],
  scarbexSchluss: ['Etappenziel gekauft. Gute Fahrt, Mini Adam! 🚲', 'So, und jetzt rollen lassen 😎'],
  scarbexEnde: ['ETAPPENSIEG FÜR SCARBEX 🏆🚲', 'Was für ein Schlusssprint 🏁', 'Dem Rest ist die Puste ausgegangen 😂', 'Danke Scarbex! 🚲',
    'Das Navi hat jetzt Muskelkater 😂', 'Das Ziel gehört ihm. Samt Klingel 🔔', 'Gelbes Trikot für Scarbex! 💛'],
  // Zufriedenheit des Chats (Reise, satisfaction.js): zufrieden klingt er flott, unzufrieden ruft er nach Tempo – nie
  // gemein. (Was vom Tempo dieses Augenblicks schwärmt, kommt nur in Fahrt, faehrt: „Wir kommen unterwegs nicht mehr zum
  // Halten“ stand auch an der Ladesäule und am Brunnen im Chat. Was Ziele zählt, erst ab dem zweiten; 22.12.2026. Ebenso, was
  // nach mehr Tempo ruft: Nach einer langsamen Runde stand der Wagen schon am Brunnen, und der Chat schrieb „Gib Gas, Mini
  // Adam!“; Code-Audit 11 R69-A4, 23.12.2026)
  flott: ['[zuegig] Das geht ja zack zack 🏎️', 'Pünktlicher als die Bahn 🚆', 'Mini Adam liefert!',
    '[ziele] Ziel um Ziel, sehr stark', '[zuegig] Läuft wie auf anderthalbfacher Geschwindigkeit ⏩', '[zuegig] Das Navi kommt kaum hinterher 😂',
    '[flink zuegig] Kein Trödel-Adam heute 😎', 'Läuft heute 👌', '[ziele erreicht] Schon wieder ein Ziel geschafft?!',
    // (nur, solange geboten werden darf: Der Zuschlag war dreieinhalb Minuten her und der Wagen im Hafen, Code-Audit 11
    // R82-A37, 31.12.2026, beim Mitlesen)
    '[offen zuegig] Die Bieter kommen gar nicht hinterher',
    '„Dort, wo ihr mich hinschickt“, und zwar flott 😎'],
  schneller: ['[faehrt] Schneller! 😩', '[ziel] Wann sind wir da?', '[faehrt] Gib Gas, Mini Adam!', 'Das dauert ja ewig',
    'Ich schlaf gleich ein 😴', '[troedelt] Trödel-Adam! 🐌', '[ziel] Sind wir bald da?', '[ziel] Meister Pünktlich wäre schon da 😂',
    'Pünktlich wie immer, also gar nicht 😅', '[faehrt] Ein bisschen mehr Tempo bitte', 'Mein Popcorn ist schon alle 🍿',
    '[langsam] Gleich überholt uns ein Traktor 🚜'],
  // Werkstatt-Rechnung am Ziel (Reise): freundlich, die Werkstatt gehört dazu – und wer heil ankommt, wird gefeiert
  reparatur: ['Die Werkstatt freut sich 😅', 'Ein bisschen Spachtel, ein bisschen Liebe', 'Beulen gehören dazu',
    'Hauptsache, Mini Adam ist gut angekommen ❤', 'Gut, dass der Chat zusammenlegt 😂',
    'Die Plüsch-Hände sind heil, das zählt 🧸',
    '„Ich vertusche seit drei Stunden, dass ich keine Ahnung von Autos habe“ 😂', 'Quittung? Betriebsausgabe! 🧾'],
  heil: ['Keine neuen Kratzer, keine Rechnung ✨', 'Sauber gefahren!', '[unfallfrei] Die Werkstatt hat heute frei 😎',
    '[unfallfrei] Ohne eine Schramme 👏', 'Diesmal ganz ohne „Ich hab nichts gemacht!“ 😇'],
  // Trödeladam (game.js TROEDEL): wenn er lange steht, lange langsam ist, rechts auf der Autobahn trödelt oder eine
  // Runde vertrödelt hat – freundlich geneckt, je Anlass eigene Sätze, dazu manchmal ein Echo aus dem Chat. Der
  // Spitzname ist echt: Adam selbst, „Die Community nennt mich Trödeladam“ (https://youtu.be/CP-taJM775s?t=926), dazu
  // das Fan-Lied „Trödel-Adam“ (https://clips.twitch.tv/KathishUnsightlyLlamaFeelsBadMan-VYArhMC7cfRnYCbO). Für den
  // Plüschmann heißt er auch „Trödel Mini Adam“ (der Eigentümer, 19.12.2026: „A + D“).
  troedel: {
    // rechts: auf der rechten Spur der Autobahn, langsam (Stichworte ab rechts troedelt, ereignisse.js; jeder Satz
    // trägt sie, wie jede Zeile, die behauptet, wie er fährt). Der Eigentümer, 19.12.2026: „Ich würde bei dem Satz
    // erwarten, dass Mini Adam wirklich auf der rechten Spur fährt und trödelt. ‚Trödel Mini Adam‘ soll übrigens auch
    // ins Spiel“. Im Linksverkehr tauscht main.js die Seiten (uiFacade).
    rechts: ['[ab rechts troedelt] Trödel Mini Adam auf der rechten Spur 🐌', '[ab rechts troedelt] Rechts ist richtig. Aber so langsam, Trödel Mini Adam? 🐢',
      '[ab rechts troedelt] Rechtsfahrgebot erfüllt, Tempo vergessen: Trödel Mini Adam 😂', '[ab rechts troedelt hell] Trödel Mini Adam fährt rechts und genießt die Aussicht 📸',
      '[ab rechts troedelt] Die Community nennt ihn nicht umsonst Trödel Mini Adam 🐌', '[ab rechts troedelt] Trödel Mini Adam rechts, und alle ziehen vorbei 🐌',
      '[ab rechts troedelt] Trödel Mini Adam, das Fan-Lied schreibt sich gerade von selbst 🎵'],
    steht: ['Trödeladam! 🐌', 'Trödel Mini Adam! 🐌', 'Trödeladam, der Brunnen läuft nicht weg … wir aber auch nicht 😅', 'Steht der Wagen, oder ruckelt mein Stream? Ach so, Trödeladam 😅',
      'Trödeladam macht Pause. War ja klar 😂', 'Hallo? Trödeladam? Die Straße wartet!', 'Trödeladam parkt wie ein Profi 🅿️',
      'Ich hol mir schnell Pommes, Trödeladam steht ja eh 🍟'],
    langsam: ['TRÖDELADAM 🐌', 'TRÖDEL MINI ADAM 🐌', 'Trödel Mini Adam, das Navi rechnet schon neu 😴', 'Trödeladam, das Navi schläft gleich ein 😴', 'Sogar die Schnecken überholen uns, Trödeladam 🐌',
      'Trödeladam auf Sightseeing-Tour 📸', 'Gas ist rechts, Trödeladam 😂', 'Gemütlich, Trödeladam, sehr gemütlich 🐢',
      'Das Navi hat die Ankunftszeit gerade nach hinten geschoben, Trödeladam'],
    runde: ['Trödeladam ist angekommen. Endlich 😂', 'Rekord im Trödeln, Trödeladam 🏆🐌', 'Da ist er ja, unser Trödeladam ⛲',
      'Für die Runde gibt es den Trödelpokal 🐌', 'Trödeladam hat den Brunnen gefunden. Irgendwann.', 'Trödel Mini Adam ist auch schon da 😂'],
    echo: ['🐌🐌🐌', 'Trödeladam 😂', 'Hahaha Trödeladam', 'Trödeladam, der neue Spitzname?', '#Trödeladam', 'Trödeladam forever 🐌',
      'Trödel Mini Adam 😂', '#TrödelMiniAdam'],
  },
  // am Ziel vorbeigefahren (kommt mit der Karte und ihren echten Ausfahrten)
  missedTarget: ['Die Ausfahrt war DA 😭', 'Vorbei … so nah dran', 'Das Navi weint leise', 'Nächste Ausfahrt dann, ja?',
    'Falsche Ausfahrt! Wie falsche Bude, nur auf der Autobahn 😂', 'Tschüss, schönes Ziel 👋',
    'Links und rechts verwechselt, ganz wie Adam 😅'],
  // das Bieterfenster nach einer Folge läuft bald ab (game.js updateNavi): gut gelaunt drängelt der Chat, sonst gähnt er
  fensterBald: ['Partypeople, bietet mal! ⏳', 'Wer bietet? Die Uhr läuft ⏳', 'Zehn Sekunden noch, kommt schon 😅',
    'Ich will weiterfahren, bietet jemand?', 'Nicht einschlafen, Chat! Bieten!',
    'Ich würde ja bieten, aber mein Taschengeld 😭', 'Früher gab es noch 300 Sekunden Verlängerung ⏳'],
  fensterStill: ['…', 'Ist noch jemand da? 👀', 'Hm.', '[spaet lange] Schon spät heute 🥱', 'Ich glaub, das wars', 'Bietet keiner mehr?'],
  // niemand hat geboten: Der Stream ist vorbei (game.js streamOver)
  streamEnde: ['[spaet] Gute Nacht, Mini Adam! 🌙', 'Danke für den Stream ❤', 'Wir bleiben in Kontakt! 👋',
    'Tschüss, ihr Betrüger! 😂', 'Tschüss Partypeople! 🎉', 'Das war schön ⛲',
    'Bis bald zum nächsten Eskalationsstream! 🔥'],
  // der Zuschlag fünf Kilometer vor dem Brunnen (game.js zuschlag): Das Ziel steht fest
  zuschlag: ['ZUSCHLAG! 🔨', 'Verkauft! 🔨', 'Glückwunsch zum Ziel 🎉', 'Jetzt gilt es, keine Gebote mehr',
    'Ziel steht! Ab zum Brunnen ⛲', 'Adamsche Auktion entschieden 🔨', 'Ehrenmensch hat gewonnen 👑',
    'Ab jetzt wird nicht mehr umgeplant 😌', 'Gekauft wie gesehen 😂'],
  // Challenges („Wenn …, spende ich …“) – {wenn} und {betrag} kommen vom Job
  pledge: ['Wenn {wenn}, spende ich {betrag}!', '{betrag} von mir, wenn {wenn} 🤝', 'Challenge: {betrag}, wenn {wenn}',
    'Ich leg {betrag} drauf, wenn {wenn}', 'Deal: {betrag} in die Kasse, sobald {wenn}'],
  speedMark: ['{kmh} km/h! 🚀', 'Tempo {kmh}, festhalten!', '{kmh}!!! Der Akku weint',
    '{kmh} km/h. Mini Adam hat die Gefahr heruntergespielt 😂', 'Tacho sagt {kmh} 👀', '{kmh} km/h und der Plüsch flattert'],
  stuck: ['Wir kleben am Vordermann 😅', '[ab linkszu] Jetzt bräuchten wir die linke Spur 🙏', 'Schöne Rückleuchten, aber …',
    'Der vor uns hat es nicht eilig', 'Ich kenn sein Kennzeichen schon auswendig'],
  clean: ['Sauber gefahren 👌', 'Zu sauber für die Clip-Compilation 😂', 'Fahrschule Mini Adam', 'So fährt ein Profi',
    '[unfallfrei] Lack wie neu ✨'],
  sammel: ['Ich geb was dazu!', 'Das schaffen wir 💪', 'Sammelaktion, los los!', 'Jeder Euro zählt', 'Bin dabei!'],
  sammelDone: ['Ziel erreicht, Aktion läuft! 🎉', 'Chat-Power 💪', 'Teamarbeit!', 'Das war es wert 😂', 'Zusammen schaffen wir alles',
    'Claudia kann abhaken ✔️'],
  leftLane: ['LINKS IST FREI!!! ⬅️', 'Endlich linke Spur 🚀', 'Gib ihm!', 'Eine Minute Freiheit!', 'Danke für die Freischaltung!',
    '⬅️⬅️⬅️', 'Jetzt aber links!', 'Linke Spur, Baby!'],
  leftLaneEnd: ['Und wieder rechts 😅', 'Rechtsfahrgebot!', 'War schön, solange es ging', 'Nochmal freischalten!'],
  // die Spur ist bezahlt – und Mini Adam bleibt rechts: Erst meldet sich, wer gespendet hat, dann der Rest
  leftLaneDonor: ['Wofür hab ich gespendet? 😅', 'Ich hab die Spur bezahlt, also rüber da ⬅️', 'Meine schöne Spur, und keiner fährt drauf',
    'Hallo? Das war meine Spende da links 👀', 'Die linke Spur kommt von Herzen. Bitte benutzen!'],
  leftLaneTease: ['Links ist frei, Mini Adam!', 'Einmal nach links für den Chat? 🙏', 'Links ist noch Platz für einen Tesla',
    'Da links wartet eine ganze Spur auf dich', 'Blinker links, bitte', 'Nicht so schüchtern, rüber!',
    'Die Spende guckt schon ganz traurig'],
  leftLaneUsed: ['Das hat sich gelohnt 🚀', 'So nutzt man eine Freischaltung!', 'Gut angelegtes Geld', 'Links war schön ❤',
    'Gleich nochmal freischalten!', 'Dafür spende ich gern'],
  leftLaneIgnored: ['Schade um die schöne Spur 😅', 'Nächstes Mal dann links, ja?', 'Die linke Spur fühlt sich übersehen',
    'Na gut, dann halt rechts', 'Die Minute hätte ich auch gern gehabt'],
  // Ziele sind echte Orte: Die Fahrt dorthin dauert Minuten, gewendet wird nur über eine Ausfahrt, und jede Ankunft
  // endet am Brunnen des Orts
  ortChanged: ['Wer war das? 😂', '[umgestellt] Nicht schon wieder!', '[umgestellt] Überboten! 🤑', 'Navi ferngesteuert 🔥',
    'Das Navi weiß auch nicht mehr weiter', '[umgestellt] Kaum gewöhnt man sich an ein Ziel …', 'Klassiker', 'Jetzt aber wirklich!',
    'NEIN 😂', '[umgestellt] Und das Navi stellt schon wieder um 😂', '[umgestellt] Ziel weg, Geld auch weg. Ich liebe dieses Format',
    '„Ich muss kurz anhalten, um mich zu beruhigen“ 😂', 'Neuer Ort, neues Glück 🗺️'],
  ortWende: ['Wendemanöver incoming', 'Einmal umdrehen bitte 😂', 'Das liegt ja hinter uns!',
    'Nächste Ausfahrt raus und zurück', 'Wende wie Ostern 2024: erst stundenlang nach Norden, dann nach Sizilien 😂'],
  // (bieten kann da schon seit Minuten niemand mehr: Der Zuschlag fällt fünf Kilometer vor dem Brunnen, ziel.js AUKTION)
  ortReached: ['ANGEKOMMEN! 🎉', 'Geschafft!!!', 'Ziel erreicht 🏁', 'Wo ist der Guide?', 'Und da ist auch schon der Brunnen ⛲'],
  // ein Gebot kam, als der Wagen schon durch den Zielort fuhr: kein BrunnenTV, der Chat neckt liebevoll
  brunnenWeg: ['Der Brunnen war schon in Sicht 😭⛲', 'Kein BrunnenTV. So knapp!', 'Winkt dem Brunnen im Vorbeifahren 👋⛲',
    'Der Chat war schneller als der Brunnen 😇', 'Nächstes Mal, Brunnen. Versprochen ❤', 'BrunnenTV fällt heute hier aus 😂',
    'Einmal durch den Ort und weiter. Schön war es trotzdem', 'Der Chat hat sich mal wieder nicht entscheiden können 😇'],
  // am Brunnen vorbeigerollt (nicht angehalten, oder das Ziel wechselte erst im letzten Moment zurück in den Ort): keine Ankunft
  brunnenVorbei: ['Vorbeigerollt! 😂⛲', 'Da war er doch, der Brunnen!', 'Zu schnell für BrunnenTV 😅', 'Der Brunnen winkt hinterher 👋',
    'Knapp daneben ist auch vorbei'],
  brunnenTV: ['BRUNNENTV!!! ⛲', 'BrunnenTV! BrunnenTV!', 'Neue Folge BrunnenTV!', 'Herr Schönnbrun, übernehmen Sie!', '⛲⛲⛲',
    'Endlich wieder BrunnenTV ❤', 'Darauf hat der Chat gewartet', 'Was für ein Brunnen!', 'Die Folge speichere ich mir',
    '#BrunnenTV', '[amziel] Brunnen gesichtet, Ziel erreicht, alles richtig gemacht', '💦', '💦💦💦', 'Megafon-Folge! 📢⛲',
    'Fenster runter, Megafon raus 📢', 'Der Brunnen hat es gehört 💦', 'Lauter, Mini Adam! 📢', 'Ich höre es bis hierher plätschern 💦',
    'Grüße an den Brunnen!'],
  // nach dem Ruf „Schöner Brunnen!“: Der Chat feiert die Folge (Game.brunnenCall)
  brunnenJubel: ['Beste Folge! ❤⛲', 'Gänsehaut 😍', 'Ich bin nur wegen BrunnenTV hier', 'Clip it! 🎬',
    'Folge des Jahres 🏆', 'Was für ein Brunnen ❤', 'Mehr BrunnenTV!!!', 'Der Brunnen hat sich gefreut 💦',
    'Herr Schönnbrun 👏👏👏', 'Ich bin gerührt 🥹⛲', 'Hallo Mama, guck mal, BrunnenTV! 👋', 'Brunnen des Tages ⛲'],
  elsaKassel: ['ELSA!!! ❤🐟', 'Elsa ❤', 'Kassel ist Elsa-Stadt 👑🐟', 'Grüß Elsa von uns!'],
  gifhornOrt: ['Gifhorn! Historisch bedeutsam 😂', 'Polizei Gifhorn grüßt bestimmt gleich 👮', 'Da ist die Großfamilie! „Überdachter Parkplatz“ 🛒'],
  crash: ['Hallo, Rezeption? Hier hat es gerade gerumst 🛎️', 'Uff 🙈', 'Polizei Gifhorn ist informiert 🚓', 'Hat das die Polizei Gifhorn gesehen? 🚓', 'Blechschaden!',
    'Zum Glück hat das niemand im Stream gesehen 😂', 'Eskalation! 😂', 'Spielstopp! 🛑'],
  // frontal in den Gegenverkehr (Game.onCrash, ev.headOn): Schreck und Werkstatt, nie Verletzungen
  frontal: ['FRONTAL 😱', 'Gegenverkehr heißt GEGEN-Verkehr 😅', 'Andere Seite, Adam!!!',
    'Das wird eine teure Werkstatt 💸', 'Stoßstange an Stoßstange 🙈', 'Spielstopp! Officer! 🛑',
    'Werkstatt-Termin ist gebucht 😂', 'Die Spur gehört dem anderen!', 'Pflaster für den Tesla! 🩹',
    'James schreibt schon die Rechnung'],
  // der Chat will einen Gruß – kurz danach winkt Mini Adam (game/wave.js, Anlass „chat“)
  winkMal: ['Wink mal! 👋', 'Mini Adam, wink mal!', 'Einmal winken bitte! 👋', 'Wink mal in die Kamera!'],
  nearMiss: ['WAS WAR DAS 😱', 'Knapp!!!', 'Millimeterarbeit', 'CLIP!', 'Clip it!', 'Puh…', 'Mutig!', 'Zentimeter! 📏',
    'Wie auf Schienen 🚄', 'Saubere Lücke!', 'Durch! 👌', 'Mini Adam hat die Gefahr heruntergespielt 😅',
    'Präzise wie ein Uhrwerk ⏱️', 'Ich hab die Luft angehalten', 'Gefahr, Gefahr! … heruntergespielt 😂',
    'Der Plüsch hat Nerven aus Stahl'],
  // mehrere haarscharfe Manöver kurz hintereinander (Game.onNearMiss, MANOEUVRE): der Chat rastet aus
  nearMissSerie: ['Der ist heute nicht zu bremsen 🔥', 'Slalom-Weltmeister! 🏆', 'CLIP IT, CLIP IT, CLIP IT 🎬',
    'Ich kann nicht hinsehen 🙈', 'Das ist kein Stream, das ist ein Actionfilm 🎬', 'Mini Adam im Tunnel 🌀', 'WAS GEHT HIER AB 😱🔥',
    'Mods, sichert den Clip!', 'Schon wieder?! 😂', 'Fahrschule Mini Adam, Kapitel Einfädeln', 'Ich brauch einen Bananensaft 🍌'],
  // acht Sekunden nach einem Schauer (Game.updateWeather)
  // (ohne Sonne: Es kann Nacht sein)
  rainEnd: ['Endlich trocken 🙌', 'Regen vorbei!', '[wagen] Der Wischer hat sich erholt'],
  rainStart: ['Regen 🌧', 'Jetzt wird es spannend', '[wagen] Wischer.exe reagiert nicht', '[wagen] Auto-Wischer (Beta) 😂',
    'Der Herr mit den Schirmen freut sich', 'Regen! Jetzt wird der Chat wach', 'Alle ans Fenster, es regnet 👀'],
  wiper: ['Der Wischer zuckt wieder 😂', 'Der Wischer wischt nicht, der winkt nur', 'Software-Update wann?',
    'Das ist kein Bug, das ist ein Feature', 'Wischer-Firmware 0.1 Beta', 'Mach doch einfach manuell!', 'Der Wischer ist schüchtern',
    'Er will ja, er kann nur nicht 😂', 'Der hängt schon wieder mitten im Bild', 'Gleich schafft er es. Bestimmt.',
    // (Audit 11 R13-C3, 19.12.2026: der Wischer zuckt auch von Hand auf trockener Scheibe – „Die winken dem Regen nur
    // zu“ nur, wenn es regnet)
    'Die Wischer stehen stramm 🫡', '[regen] Die winken dem Regen nur zu 👋'],
  // der Chat zählt mit: {n} = so oft hat der Wischer auf dieser Fahrt gezuckt, {w} = so oft wirklich gewischt
  wiperCount: ['Zucker Nr. {n} 😂', 'Das war Zucken Nummer {n}, ich führe Liste', '{n}× gezuckt, {w}× gewischt. Läuft.',
    'Wischer-Zähler steht bei {n} 📈', 'Zucken Nr. {n}. Alle hundert gibt es einen Bananensaft 🍌'],
  wiperWipe: ['ER HAT GEWISCHT 🎉', 'Ein ganzer Wisch! Clip!', 'Habt ihr das gesehen? Er kann es doch!',
    'Der Wischer hat heute seinen großen Tag', 'Klare Sicht für drei Sekunden 🥹'],
  wiperPhantom: ['Es regnet doch gar nicht? 😂', 'Der Wischer hat was gehört', 'Phantomregen erkannt', 'Der Wischer träumt',
    'Fehlalarm, weiterfahren'],
  police: ['POLIZEI GIFHORN 🚓', '[polizeikommt] Polizei Gifhorn kommt!', 'Ich hab nichts gemacht! 😇',
    'Wahrscheinlich ein Gruß aus der Küche, von der Polizei 👮', '👮👮👮', 'Wer hat die Polizei Gifhorn gerufen? 😂'],
  // Mini Adam überholt einen Streifenwagen
  polizeiVorbei: ['Polizei überholt?! Mutig! 😅', 'Tschüss Polizei Gifhorn 👋', 'Das gibt einen Eintrag ins Fahrtenbuch'],
  // links ohne Freischaltung (Rechtsfahrgebot)
  rechtsFahren: ['Rechts fahren! 😅', 'Rechtsfahrgebot!', 'Polizei Gifhorn kommt …'],
  // Mini Adam hat die Polizei Gifhorn gerammt und ist verhaftet (game.js arrest; der Eigentümer, 17.12.2026). Belege im
  // Wissensarchiv: Wiki „Polizei Gifhorn“ (Insider seit 28.09.2017, Führung durch die Polizeiinspektion 10.05.2018),
  // YouTube NBVLj5IbtZ0 „Wie ist es in einer Arrestzelle?“ (Adam in der Gewahrsamszelle: „ich habe kooperiert“),
  // hsQVikM5sw8 (Gifhorn 28.09.2017: „zu Ihrer eigenen Sicherheit“ nicht mehr filmen), Wiki: F beim Streamabbruch
  verhaftet: ['F', 'Polizei Gifhorn, seit 2017 dabei. Heute mit Festnahme 🚓',
    'Die Gewahrsamszelle kennt er ja schon von der Führung 2018 😂', 'Jetzt bitte kooperieren! „Ich habe kooperiert“, Gifhorn 2018',
    'Zu seiner eigenen Sicherheit ist der Stream jetzt vorbei 🚓', 'Ausgerechnet die Polizei Gifhorn 😱'],
  funkloch: ['F', 'F', 'F', 'Ton f', '/cam2', 'F', 'Bild weg?', 'F', 'Nur Notrufe, zwei Striche 📵',
    'Lösch alle Frequenzen! 📡', 'Mehr SIM-Karten! 📶', 'War das wieder der Hausmeister aus Gifhorn? 📡'],
  funklochBack: ['✔️', '✔️', '✔️ Bild ist wieder da', 'Da ist es wieder ✔️', 'IST DAS LIVE?? 🤨',
    'Funkloch vorbei. Tschüss, du Betrüger!', 'Und wir streamen wieder in Full HD! 🎶'],
  // ein Funkloch, aber die Satellitenschüssel ist an Bord
  satellit: ['Satellit sei Dank: kein Funkloch 🛰️', 'Bild bleibt stabil ✔️', 'Schüssel 🔥'],
  frog: ['🐸', '🐸🐸', 'Frosch!', '🐸 HDMI-Kabel?', 'Wackel mal am Kabel'],
  blitzer: ['📸', '„Ich bin berühmt. Wollen Sie ein Foto machen von mir?“ 📸', 'Das Foto kommt in einen Rahmen',
    'Tschüss, du Betrüger!', 'Teures Selfie'],
  // nach einem Blitz stichelt ab und zu jemand: ohne Radarwarner mit einem Wink zum Shop, mit ihm erst recht
  radarFehlt: ['Ein Radarwarner hätte jetzt gepiept', 'Im Shop gibt es Radarwarner 😏', 'Radarwarner wann? 📟',
    'Mit Radarwarner wäre das nicht passiert'],
  radarTrotz: ['Trotz Radarwarner 😂', 'Der hat doch gepiept?!', 'Gepiept, geblinkt, geblitzt 📟📸',
    'Der Radarwarner hat alles gegeben'],
  elefant: ['Elefantenrennen 🐘🐘', 'Das dauert…', 'Überholverbot wann?', 'Die stehen ja fast'],
  // Mini Adam legt auf der Autobahn den Rückwärtsgang ein
  rueckwaerts: ['Retourgang! Endlich 🎉', 'Rückwärts?! 😂', 'Moonwalk im Tesla 🕺', 'Einmal zurückspulen bitte ⏪',
    'Hast du was vergessen? 😅', '[cockpit] Rückfahrkamera an, Chat schaut mit 📹', 'Adam parkt auf der Autobahn ein 🅿️',
    'Rückwärts ist auch eine Richtung 😄'],
  // nach dem Wololo (Aktion): die Mönchsplage von der Gamescom LAN (siehe AKTIONEN)
  // nach „Hey OMI“ (Aktion, HEY_OMI): „Wer trollt, der fliegt!“ ist der Titel des Clips vom 02.08.2024
  heyOmi: ['Wer trollt, der fliegt! 😂', 'Hey OMI 😂', 'OMI hört aufs Wort 🔥', 'Jetzt geht es los 🔥', '[sitzheizung] Sitzheizung Stufe 3 🥵', 'OMI macht alles, was man ihr sagt'],
  wololo: ['Wololo! 🧙', 'WOLOLO 🧙🧙🧙', 'Kleine Mönchsplage 😂', 'Wir konvertieren das halbe Dorf!', 'Mini Adam ist jetzt bekehrt 🙏',
    'Wo sind meine Priester?'],
  // nach der Hupe (Game.honk). hupeSelbst: nur, wenn Mini Adam selbst hupt; die gekaufte Hupe (AKTIONEN hupe) schreibt ihr
  // „Bimmel hurra! 📯“ schon selbst
  hupe: ['HUP HUP', 'Hupkonzert!'],
  hupeSelbst: ['Bimmel hurra! 📯'],
  // nach dem Megafon (Taste H, Game.useMegafon): Auf jede Durchsage antwortet einer
  megafon: ['[nichtgifhorn] Wie in Gifhorn 📢', 'MEGAFON 😂', 'Platz da!'],
  trunk: ['Kofferraum auf! 😂', 'Was ist da drin?', 'Bitspende-Eskalation', 'Konfetti im Kofferraum?'],
  // ein Brunnen am Rand der Autobahn (ereignisse.js landmark): Mini Adam grüßt ihn mit der Hupe, eine Folge gibt es dort
  // nicht. (Code-Audit 11 R82-A48, 31.12.2026, beim Mitlesen: „Neue Folge BrunnenTV!“ schrieb der Chat auch dort)
  brunnen: ['BRUNNENTV!!!', 'Herr Schönnbrun!', 'Brunnen gesichtet! ⛲'],
  elsa: ['ELSA!!! ❤🐟', 'Elsa ❤', 'Spirit-Animal gesichtet!', '👑🐟', 'Pssst, heute kein Fischbrötchen vor Elsa 🐟🙈'],
  record: ['REKORD!!! 🎉', 'Neuer Zuschauerrekord!', 'Und 2017 war der Rekord noch 72 Zuschauer 😄', 'Hype!'],
  koriander: ['Bäh, Koriander 🤢', 'Nicht der Koriander!', 'Wer hat da Koriander bestellt?'],
  // Reise: Ladestopp im Ladepark (Akku.tickCharge), die Popcorn-Maschine an der Säule und die Saftpause
  popcorn: ['Popcorn-Stream! 🍿', '🍿🍿🍿', 'Haushaltsgeräte an der E-Säule testen 😂', 'Die Säule kann auch Popcorn!', 'Popcorn mit Ökostrom 🔌', 'Salzig oder süß? 🍿'],
  saftpause: ['Bananensaft-Pause! 🍌', 'Prost, Mini Adam! 🍌', 'Zucker tanken 🍌🔋', 'Erst Saft, dann Strom 😄'],
  // … und die Rechnung für den Ladestrom danach (Game.payCharge, nicht nach jedem Laden)
  ladestrom: ['Strom ist teurer als Popcorn 😅', 'Wer zahlt den Strom? Wir! 😂', 'Die Säule schickt die Rechnung 🧾⚡',
    'Hauptsache voll 🔋', 'Preis recht fair bei dieser Station 😌', 'James rechnet schon 🤓',
    'Teuer, aber der Akku ist voll 😌', 'Ladestrom ✔️ Popcorn ✔️ weiter!', 'Ab sofort jede Fahrt nur 1 €. War Spaß 😂',
    'Volle Ladung für den Stream ⚡'],
  // hart an der Leitplanke entlang – im Ort schrammt er am Bordstein, und neben der Landstraße steht auch keine
  leitplanke: ['[ab] Leitplanke! 😬', '[ab] Uff, die Leitplanke', 'Kratz kratz'],
  shoulder: ['Standstreifen?! 😱', 'Polizei Gifhorn!!', 'Das ist keine Fahrspur!'],
  fiveJobs: ['Job erledigt ✅', 'Weiter so!', 'Noch ein Job weniger', 'Versprochen ist versprochen 🤝',
    'Jetzt wird gezahlt 😂', 'Challenge geschafft!'],
  rahmen: ['Schöner Rahmen 😂', 'Ich sehe nichts mehr', 'Bestes Geld ever', 'Danke für den Rahmen!',
    'Ich seh nur noch Rahmen und einen halben Tesla', 'Noch ein Rahmen und wir fahren nach Gehör'],
  // … und was nur zu genau einem davon passt (RAHMEN chat, Game.rahmenSpruch), alles in data-chat.js. (22.12.2026: Zum
  // Burger-Rahmen rief der Chat „Pommes-Rahmen!“, etwa jede dritte Zeile nannte einen anderen als den im Bild)
  rahmenRosen: [], rahmenCocktail: [], rahmenPommes: [], rahmenPappkarton: [], rahmenHaelfte: [], rahmenElsa: [],
  rahmenBurger: [], rahmenCandy: [], rahmenBausteine: [], rahmenBriefmarken: [], rahmenChips: [], rahmenKeineRechte: [],
  rahmenKuerbis: [],
  // „5 Cent, wenn du …“: ein Meme aus dem Stream. Ein Zuschauer bietet lächerliche 5 Cent für eine Albernheit – immer
  // genau 5 Cent, das ist der Witz. Mini Adam geht nie darauf ein (kein Geld, keine Aufgabe, keine Antwort von OMI
  // oder dem Sprachstudio); nur der Chat legt noch 2 Cent drauf oder frotzelt. Jedes Angebot höchstens einmal je Stream.
  fuenfCent: [
    '5 Cent, wenn du während der Fahrt den Kopf aus dem Fenster streckst.',
    '5 Cent, wenn du OMI einmal kitzelst 🤏',
    'Angebot des Tages: 5 Cent für ein Tänzchen mit OMI 💃',
    '5 Cent, wenn du OMI beibringst, „Bimmel hurra“ zu sagen',
    '5 Cent, wenn du dem Wischer ein Gute-Nacht-Lied singst',
    '5 Cent wenn du den wischer ab heute zucki nennst',
    '5 Cent, wenn du dem nächsten Brunnen einen Luftkuss zuwirfst 😘',
    '5 Cent, wenn du Herrn Schönnbrun eine Brunnen-Postkarte schickst ⛲',
    '5 Cent, wenn du Elsa um ein Autogramm bittest 👑',
    '5 Cent, wenn du Elsa fragst, wo sie ihre Krone gekauft hat',
    '5 Cent, wenn du bei der Bank anrufst und nach ihrer Farbe fragst',
    '5 Cent, wenn du dem Wissenschaftlichen Dienst einen Farbfächer schenkst 🎨',
    '5 Cent, wenn du dem Navi eine Woche Urlaub gibst 🏖️',
    'Navi rückwärts heißt Ivan. 5 Cent, wenn du es ab jetzt so nennst 😂',
    '5 Cent, wenn du dich beim Navi für jede Neuberechnung bedankst 🙏',
    '5 Cent, wenn du auf der linken Spur einmal laut „Freiheit!“ rufst',
    '5 Cent, wenn du ein Blatt Koriander probierst. EIN Blatt 🌿',
    '5 Cent, wenn du dem nächsten Supercharger ein Kompliment machst ⚡',
    '5 Cent, wenn du im nächsten Funkloch pfeifst. Hört ja keiner 😂',
    '5 Cent, wenn du deinen Bananensaft mit Schirmchen trinkst 🍹',
    '5 Cent, wenn du die Bananensaft-Flasche als Mikrofon benutzt 🍌🎤',
    '5 Cent wenn du die kappe einmal verkehrt rum aufsetzt 🧢',
    '5 Cent, wenn du dir den Bart zu zwei Zöpfchen flechtest',
    '5 Cent, wenn du den Verkehrsfunk ab jetzt selbst sprichst 📻',
    '5 Cent, wenn du der Polizei Gifhorn Kekse anbietest 🍪',
    '5 Cent, wenn du zum Tesla „Braves Auto“ sagst 🖤',
    '5 Cent, wenn du ab jetzt nur noch in Reimen sprichst',
    '5 Cent, wenn du im nächsten Ladepark einmal ums Auto tanzt 🔌',
    '5 Cent, wenn du eine Zahl ganz ohne Drei in den Chat schreibst 🤓',
    '5 Cent, wenn du den nächsten Rahmen selbst bastelst ✂️',
    '5 Cent, wenn du dir eine Warnweste über die Kappe ziehst 🦺',
    '5 Cent, wenn du dem Satelliten da oben zuwinkst 🛰️',
    '5 Cent, wenn du die Sitzheizung auf Pizza-Stufe stellst 🍕',
    '5 Cent, wenn du dem Akku gut zuredest, damit er durchhält 🔋',
    '5 Cent, wenn du die nächsten zehn Leitpfosten mit Vornamen grüßt',
    '5 Cent, wenn du der Stream-Technik im Kofferraum einen Witz erzählst',
    '5 Cent, wenn du jedem überholten Lkw einen schönen Tag wünschst',
    'Mein letztes Kleingeld: 5 Cent, wenn du wie ein Pirat sprichst. Arrr!',
  ],
  // … und passend zur Lage: nur, wenn es das in diesem Moment wirklich gibt (siehe Game.offerSituation)
  fuenfCentLage: {
    regen: ['5 Cent, wenn du jedem Regentropfen einzeln Hallo sagst 🌧', '5 Cent, wenn du dem Wischer im Takt „Hau ruck!“ zurufst',
      '5 Cent, wenn du die Tropfen auf der Scheibe nach Größe sortierst'],
    schnee: ['5 Cent, wenn du jeder Schneeflocke einen Namen gibst ❄️', '5 Cent, wenn du dem Wischer „Schneeballschlacht!“ zurufst ❄️',
      '5 Cent, wenn du die Flocken auf der Scheibe nach Schönheit sortierst'],
    laster: ['5 Cent, wenn du dem Laster da vorne sagst, wie schön er glänzt ✨', '5 Cent, wenn du den Lkw vor uns fragst, was er geladen hat 📦'],
    brunnen: ['5 Cent, wenn du für den Brunnen da vorne ein Gedicht aufsagst ⛲', '5 Cent, wenn du dem Brunnen da fünf Sterne gibst ⭐'],
    elsa: ['5 Cent, wenn du Elsa da vorne ein Ständchen singst 🎶', '5 Cent, wenn du Elsa da drüben fragst, ob sie mitfahren will 👑'],
    ziel: ['5 Cent, wenn du hier zur Feier eine Ehrenrunde drehst 🏁', '5 Cent für ein Andenken von hier. Ein Steinchen reicht',
      '5 Cent, wenn du hier einmal laut „Wir sind da!“ rufst'],
    gerade: ['5 Cent, wenn du auf dieser Geraden laut bis hundert zählst', '5 Cent, wenn du die ganze Gerade lang summst 🎵'],
  },
  // ein Zweiter legt noch 2 Cent drauf …
  fuenfCentDrauf: ['Ich leg noch 2 Cent drauf!', '+2 Cent von mir', '7 Cent, letztes Angebot', 'Von mir kommen noch 2 Cent dazu 💶',
    'Ich erhöhe um 2 Cent. Jetzt wird es ernst 😤', 'Noch 2 Cent aus meiner Spardose 🐷', 'Zusammen mit meinen 2 Cent sind das 7. Überleg es dir 😏',
    'noch 2 cent drauf, mehr hab ich grad nicht'],
  // … andere frotzeln …
  fuenfCentNecken: ['5 Cent 😂 da wird er schwach', 'Für 5 Cent würde ich nicht mal blinken 😂', 'Die Inflation ist an diesem Chat spurlos vorbeigegangen',
    'Mit 5 Cent kommst du heute nicht mal durch die Waschstraße', 'Verhandlungsgeschick: 0 von 10 😂', 'Jedes Mal 5 Cent. Der Chat bleibt sich treu',
    'Bietet noch jemand weniger? 😂', 'Für das Geld macht nicht mal der Wischer einen Wisch'],
  // … und wer geboten hat, bleibt stur
  fuenfCentStur: ['Mein Angebot steht übrigens noch 👀', 'Okay, das Angebot gilt bis Sendeschluss.', 'Ich warte. Ich hab Zeit. Die 5 Cent liegen bereit 💰',
    'Na gut, dann eben nicht. Aber ich frag wieder 😤'],
};
// Dazu die Zeilen aus dem Wissensarchiv (data-chat.js, je Topf angehängt; die Quellen stehen dort beschrieben)
for (const [topf, zeilen] of Object.entries(CHAT_MEHR)) {
  if (!Array.isArray(CHAT[topf])) throw new Error(`data-chat.js: Topf ${topf} gibt es in CHAT nicht`);
  CHAT[topf].push(...zeilen);
}
export function fillTemplate(text, vars = {}) {
  return setzeEin(text, (k) => (vars[k] !== undefined ? vars[k] : pick(CHAT_CITIES)));
}

export const CHAT_CITIES = ['Fulda', 'Kassel', 'Gifhorn', 'Mainz', 'Köln', 'Siegen', 'Hanau', 'Darmstadt', 'Bielefeld',
  'Buxtehude', 'Konstanz', 'Augsburg', 'Bremen', 'Nürnberg', 'Hamburg', 'Lübeck', 'Trier', 'Erlensee'];

/** Ein Betrag, wie ihn der Chat schreibt: runde ohne Nachkommastellen („25 €“), krumme mit („33,33 €“). */
export const fmtBetrag = (v) => (Number.isInteger(v) ? fmtEuro(v) : fmtCent(v));

// ---------------------------------------------------------------------------
// Spenden-Reaktionen („Alter“-Skala): Ab 100 € ruft der Chat „Alter!“, 50 € sind ein Mittelalter, und darunter
// rechnet er in Brüchen (20 € = Fünftel-Alter) – aber nur, wenn der Bruch aufgeht: 42 € sind nichts Halbes und
// nichts Ganzes. „Sauber“ heißt es nur bei einem glatten Betrag. Lauter gleiche Ziffern gehen in Neunteln auf.
// calls: die Rufe der Stufe, dazu: Töpfe, die zur ganzen Stufe passen · nur zu genau dem Betrag from – call: weitere
// Rufe, genau: Töpfe mit dem, was in den Streams zu diesem Betrag gesagt wurde (alle in data-chat.js). Seit dem
// 22.12.2026: Vorher gab es nur die Rufe, und „Fünftel-Alter“ kam bis zu 14-mal in einer Stunde.
const MITTEL = ['Mittelalter! 🏰', 'Mittelalter', 'Ein Mittelalter, Respekt 🏰', 'MITTELALTER 🏰', 'Alter! … na gut, Mittelalter'];
const FAST = ['Fast ein Alter 😳', 'Knapp am Alter vorbei', 'Alter! Also fast.'];
const ALTER_SKALA = [
  { from: 100, calls: ['ALTER!', 'Alter!!!', 'ALTER 😳', 'ALTER!!! 🤯', 'Alter, was?!', 'Ein Alter! Ein echtes Alter! 😱', 'Alter. Einfach nur: Alter.',
    'Eskalation seitens Spenden 🚨'] },
  { from: 77.77, to: 77.78, calls: [...FAST, 'Sieben Neuntel Alter 🤓'], dazu: ['alterFast'], genau: ['alter77', 'schnapszahl'] },
  { from: 75, to: 76, calls: ['Dreiviertel-Alter', 'Dreiviertel-Alter 😳', 'Ein Dreiviertel-Alter!', 'Viertel vor Alter ⏰'],
    genau: ['alter75'] },
  { from: 66.66, to: 67, calls: ['Zwei-Drittel-Alter', 'Zwei Drittel Alter 😮', 'Das sind zwei Drittel Alter 🤓'],
    genau: ['alter66', 'schnapszahl'] },
  { from: 60, to: 100, calls: FAST, dazu: ['alterFast'] },
  { from: 55.55, to: 55.56, calls: [...MITTEL, 'Fünf Neuntel Alter 🤓'], dazu: ['alterMittel'], genau: ['schnapszahl'] },
  { from: 50, to: 60, calls: MITTEL, dazu: ['alterMittel'], call: ['Ein halbes Alter, also Mittelalter 🤓'], genau: ['alter50'] },
  { from: 33.33, to: 34, calls: ['Drittel-Alter', 'Drittel-Alter 😮', 'Ein Drittel-Alter!'],
    call: ['33,33 – ein sauberes Drittel-Alter 🤓', 'Dreimal das sind 99,99 €. Ein Cent fehlt zum Alter 🤓'],
    genau: ['alter33', 'schnapszahl'] },
  { from: 25, to: 26, calls: ['Viertel-Alter', 'Viertel-Alter, läuft', 'Ein Viertel-Alter 👀', 'Noch drei davon, dann rufen wir richtig 🤓'],
    genau: ['alter25'] },
  { from: 22.22, to: 22.23, calls: ['Zwei Neuntel Alter 🤓', 'Fünftel-Alter, leicht überzogen 😂', 'Fünftel-Alter mit 2,22 € Trinkgeld 🤓'],
    genau: ['alter22', 'schnapszahl'] },
  { from: 20, to: 23, calls: ['Fünftel-Alter', 'Fünftel-Alter 👀', 'Ein Fünftel-Alter!', 'Fünftel-Alter, also erst mal nur das „A“ 🤓',
    'Noch vier davon, dann rufen wir richtig 🤓'], call: ['Das war ein sauberes Fünftel-Alter'], genau: ['alter20'] },
  { from: 11.11, to: 11.12, calls: ['Ein Neuntel-Alter!', 'Neuntel-Alter. Geht genau auf 🤓'], genau: ['alter11', 'schnapszahl'] },
  { from: 10, to: 11.5, calls: ['Zehntel-Alter', 'Zehntel-Alter, ich rechne mit 🤓', 'Zehntel-Alter, also ein halbes „A“ 🤓',
    'Noch neun davon, dann rufen wir richtig 🤓'], genau: ['alter10'] },
];

/** Was der Chat zu einer Spende ruft: eine Auswahl an Rufen (für Game.chatLine) oder null, wenn kein Bruch aufgeht. */
export function alterReaction(euro) {
  const a = ALTER_SKALA.find((r) => euro >= r.from && !(euro >= r.to));
  if (!a) return null;
  const toepfe = (namen = []) => namen.flatMap((topf) => CHAT[topf]);
  const rufe = [...a.calls, ...toepfe(a.dazu)];
  return euro === a.from ? [...rufe, ...(a.call ?? []), ...toepfe(a.genau)] : rufe;
}

/** Beträge neben der Skala, zu denen dem Chat trotzdem etwas einfällt (1337 am Zahlenschloss in Konstanz): ihr Topf. */
const ZUM_BETRAG = { 12.34: 'alter1234', 13.37: 'alter1337', 15: 'alter15', 30: 'alter30', 42: 'alter42' };
/** Der Vorrat dazu (für Game.chatLine), oder null. */
export const betragSpruch = (euro) => CHAT[ZUM_BETRAG[euro]] ?? null;

// ---------------------------------------------------------------------------
// Sprachdurchsagen (werden per Sprachausgabe vorgelesen)
export const VOICES = {
  kassandra: { label: 'Fräulein Kassandra', pitch: 1.35, rate: 1.0 },
  weronika: { label: 'Weronika', pitch: 1.1, rate: 0.95 },
  karla: { label: 'Karla', pitch: 1.0, rate: 1.05 },
  william: { label: 'Brüll-William', pitch: 0.55, rate: 1.12 },
  // das Sprachdurchsagenkind Kevin (Wiki „Sprachdurchsagen“: neben Frauen- und Männerstimmen auch Kinderstimmen;
  // Kevin beim Wiki-Stream „09.03.2022 Ankunft in Nizza“): hoch und sehr schnell (Testfahrt 25.11.2026: mehr
  // Abwechslung). Nur echte Stimmen aus dem Live-Bereich (Prüfung 30.11.2026, die erfundenen fielen weg)
  kevin: { label: 'Sprachdurchsagenkind Kevin', pitch: 1.25, rate: 1.45 },
  board: { label: 'OMI', pitch: 1.18, rate: 1.04 },
  schoennbrun: { label: 'Herr Schönnbrun', pitch: 0.45, rate: 0.82 },
  // Mini Adam bei BrunnenTV: tief und männlich (speech.js DEEP_MALE); sein Ruf „Schöner Brunnen!“ noch tiefer und
  // langgezogen
  adam: { label: 'Mini Adam', pitch: 0.4, rate: 1.1 },
  brunnen: { label: 'Mini Adam: Schöner Brunnen!', pitch: 0.2, rate: 0.6 },
  // das Sprachstudio mit zwei Stimmen, Satz für Satz abwechselnd (speech.js studioVoices): eine Frau und ein Mann; der
  // Untertitel heißt bei beiden „Sprachstudio“
  sprachstudio: { label: 'Sprachstudio', pitch: 1.0, rate: 0.95 },
  sprachstudioM: { label: 'Sprachstudio', pitch: 0.95, rate: 0.95 },
  // die Stadtpolizei im Gespräch nach der Verhaftung (STADTPOLIZEI): ruhig und amtlich
  stadtpolizei: { label: 'Stadtpolizei', pitch: 0.78, rate: 0.92 },
  // die Leute hinter dem Tresen: an den Hütten der Weihnachtsmärkte (data-weihnachtsmarkt.js MARKT_SZENE) und in den Läden an
  // den Parklücken (data-platzladen.js LADEN_SZENE)
  stand: { label: 'Am Stand', pitch: 1.0, rate: 1.16 },
  // die Kellnerin bei Ed Debbie’s in Chicago (data-eddebevics.js): schnell und genervt
  kellnerin: { label: 'Kellnerin', pitch: 1.06, rate: 1.14 },
  // vor der Großfamilie in Gifhorn (data-erlebnis-gifhorn.js): die Kundin mit dem Einkaufswagen und zwei Partypeople
  kundin: { label: 'Kundin', pitch: 0.95, rate: 1.1 },
  partypeople: { label: 'Partypeople', pitch: 1.12, rate: 1.12 },
  partypeople2: { label: 'Partypeople', pitch: 1.0, rate: 1.14 },
  // die Mitarbeiterin an der Massagemaschine in San Francisco (data-erlebnis-massage.js)
  mitarbeiterin: { label: 'Mitarbeiterin', pitch: 1.04, rate: 1.06 },
  // der Kunde an Kasse 2 in Königsbrunn (data-erlebnis-kasse.js): geduldig
  kunde: { label: 'Kunde', pitch: 0.92, rate: 1.04 },
  // der Bällemeister in Leuna (data-erlebnis-baellebad.js): streng wie ein Bademeister
  baellemeister: { label: 'Bällemeister', pitch: 0.8, rate: 0.98 },
  // der Inhaber des Katzencafés in München (data-erlebnis-katzencafe.js): die Ruhe selbst
  katzenwirt: { label: 'Inhaber', pitch: 0.95, rate: 1.0 },
  // der Cowboy am Hebel in Fort Worth (data-erlebnis-bulle.js): tief und langsam
  cowboy: { label: 'Cowboy', pitch: 0.62, rate: 0.9 },
  // der Pilot des Heißluftballons in Warstein (data-erlebnis-ballon.js): ein freundlicher Westfale, den nichts aus der Ruhe bringt
  pilot: { label: 'Pilot', pitch: 0.86, rate: 1.05 },
  // am Stand mit den Glückskeksen in Speyer (data-erlebnis-kekse.js): ein junger Fan, ein älterer Herr ohne Brille, eine Frau mit Hund
  keksfan: { label: 'Fan', pitch: 1.14, rate: 1.12 },
  keksherr: { label: 'Passant', pitch: 0.76, rate: 0.96 },
  keksfrau: { label: 'Passantin', pitch: 1.08, rate: 1.06 },
  // der Hausmeister der Großfamilie (data-lafamila.js): laut und in Fahrt
  hausmeister: { label: 'Der Hausmeister der Großfamilie', pitch: 0.7, rate: 1.2 },
};

// ---------------------------------------------------------------------------
// Verhaftet (der Eigentümer, 17.12.2026: „Wenn man ein Polizeiauto rammt, sollte man von der Polizei Gifhorn verhaftet
// werden. Der Stream endet dann sofort. Man darf sich dann mit der Stadtpolizei unterhalten“). Wer die Polizei Gifhorn
// rammt, wird festgenommen (game.js arrest): Der Stream endet sofort, und eine Sprachdurchsage bietet an, was eine echte
// aus dem Live-Bereich anbietet (Wiki „Sprachdurchsagen“, vom Eigentümer am 28.11.2026 genannt): „Sie können sich gerne
// mit der Stadtpolizei unterhalten.“ Im Abspann fragt Mini Adam, die Stadtpolizei antwortet (ui/menus.js). Jede Antwort
// stammt aus einem belegten Moment im Wissensarchiv (youtube/roh/<id>.md, wiki), steht in src als Quelle dabei und sagt
// nichts, was dort nicht steht. Im Meme heißt jede Polizei „Polizei Gifhorn“ (der Eigentümer, 17.12.2026): Die
// Stadtpolizei spricht deshalb als „wir“ und rechnet die Gifhorner Geschichten zu ihren eigenen. Jede Frage passt zur
// Lage: Mini Adam hat gerade einen Streifenwagen gerammt, steht auf der Autobahn und hat live gestreamt.
export const VERHAFTET = {
  // OMI, sofort beim Ende
  omi: 'Die Polizei Gifhorn hat uns angehalten. Der Stream ist hier zu Ende.',
  // die echte Sprachdurchsage, Fräulein Kassandra (wie in DURCHSAGEN)
  durchsage: 'Sie können sich gerne mit der Stadtpolizei unterhalten.',
  // Abspann, Kopf
  titel: 'Verhaftet',
  sub: 'Mini Adam hat ein Auto der Polizei Gifhorn gerammt. Festnahme, der Stream endet sofort: Schaden und Strafe stehen in der Abrechnung. Die Gewahrsamszelle kennt er schon: von der Führung bei der Polizei Gifhorn 2018.',
};

/** Das Gespräch mit der Stadtpolizei im Abspann nach der Verhaftung: Mini Adam fragt (frage), die Stadtpolizei antwortet. */
export const STADTPOLIZEI = [
  {
    frage: 'Was wird mir denn vorgeworfen?',
    antwort: 'Sie haben einen Streifenwagen gerammt. Und dann liegt hier noch die alte Anzeige aus Gifhorn, wegen Filmens.',
    // Wiki „Polizei Gifhorn“, Polizeieinsatz nach Famila-Besuch (01.08.2019): Die Polizei nahm Adams Personalien und eine
    // Strafanzeige wegen „Verletzung des Kunsturheberrechtsgesetz“ auf (YouTube aVsY4G8am8Q „Strafanzeige gegen mich“)
    quelle: 'Gifhorn 2019: Strafanzeige gegen Adam nach dem Besuch im Supermarkt.',
  },
  {
    frage: 'Sind Sie hier überhaupt zuständig?',
    antwort: 'Nee, das ist offiziell noch Autobahngebiet. Da sind wir nicht zuständig. Da müssen Sie morgen noch mal anrufen.',
    // YouTube 5WrMvEulhHk „Karneval in Hanau“ (07.03.2025), 0:15: Adams Gedankenspiel zur Stadtpolizei: „das ist
    // offiziell noch Autobahngebiet … da sind wir nicht zuständig, da müssen Sie morgen noch mal anrufen“
    quelle: 'Fasching in Hanau 2025: Adam über das Zuständigkeits-Pingpong der Stadtpolizei.',
  },
  {
    frage: 'Muss ich jetzt meine Aufnahmen löschen?',
    antwort: 'Geht ja nicht mehr, die sind längst auf dem Server. Aber zu Ihrer eigenen Sicherheit filmen Sie heute nicht weiter.',
    // Wiki „Polizei Gifhorn“, Erstkontakt 28.09.2017: Löschen ging nicht, die Daten waren schon auf einen Server
    // gestreamt; „zu seiner eigenen Sicherheit“ untersagte ein Polizist das Weiterfilmen (YouTube hsQVikM5sw8, 10:11–11:21)
    quelle: 'Gifhorn 2017: Die Aufnahmen waren schon auf dem Server, „zu Ihrer eigenen Sicherheit“ war Schluss mit Filmen.',
  },
  {
    frage: 'Wann komme ich wieder raus?',
    antwort: 'In der Regel dürfen Sie am nächsten Tag nach Hause gehen. Die Zelle kennen Sie ja schon von der Führung.',
    // YouTube NBVLj5IbtZ0 „Wie ist es in einer Arrestzelle? Polizei Gifhorn besucht“ (Führung 10.05.2018), 16:19: „in
    // der Regel dürfen [sie] aber am nächsten Tag nach Hause gehen“
    quelle: 'Polizei Gifhorn 2018: Adam besichtigt die Gewahrsamszellen.',
  },
  {
    frage: 'Sonst dauert das doch zweieinhalb bis drei Stunden. Warum sind Sie so schnell da?',
    antwort: 'Heute mussten wir gar nicht kommen. Sie sind uns ja direkt reingefahren.',
    // YouTube 80jJ5wVKZ_c „Fernseher im Schaufenster gehackt“ (Bad Homburg, 25.03.2022), 15:03: „nach zweieinhalb bis
    // drei Stunden spätestens [muss] die Stadtpolizei Gesicht zeigen“ (Adam); die Antwort ist die Lage im Spiel
    quelle: 'Bad Homburg 2022: Adam, die Stadtpolizei zeige spätestens nach drei Stunden Gesicht.',
  },
];

// ---------------------------------------------------------------------------
// Das Sprachstudio: die ruhige Stimme in Mini Adams Ohr. Sie liest den Chat mit und sagt, wie er gerade drauf ist –
// nur so erfährt man von der heimlichen Chat-Stimmung. Fünf Stufen (0 im Keller, 1 unruhig, 2 entspannt, 3 gut drauf,
// 4 bester Laune), immer freundlich. Eine Ansage ist entweder ein ganzer Satz aus levels oder ein kurzer Einstieg
// (short, nach einem Umschwung in die Mitte: turn) plus der Anlass (why), wenn die Stream-Kasse einen kennt.
export const STUDIO = {
  // die Durchsage, wenn nach einer Folge niemand mehr für ein Ziel bietet (Besitzer, 29.11.2026: „mindestens genauso
  // wichtig wie die Durchsage für ein neues Gebot“): immer gesprochen, groß wie die Navi-Durchsage (studio.js announce)
  keineGebote: 'Keine Gebote mehr. Niemand bietet für ein neues Navi-Ziel. Der Stream ist zu Ende.',
  levels: [
    [
      // (ohne „alle bleiben dran“: So schlecht gelaunt, verliert der Stream je halbe Minute rund 6 % seiner Zuschauer,
      // Code-Audit 11 R74-A2, 24.12.2026)
      'Die Stimmung im Chat ist im Keller. Aber der Keller hat WLAN.',
      'Im Chat ist die Luft raus. Ein schöner Moment, und alle sind wieder da.',
      'Der Chat schmollt ein bisschen. Er meint es aber nicht böse.',
      'Gerade jubelt kaum jemand. Die meisten holen sich wohl Bananensaft.',
      'Der Chat ist heute schwer zu begeistern. Aber er ist noch da, und das zählt.',
      'Ich höre den Chat seufzen. Ganz leise, aber ich höre es.',
      'Die Stimmung im Chat ist so gedämpft, dass man den Akku summen hört. Das kriegen wir wieder hin.',
      'Der Chat hat die Arme verschränkt. Mit einem Brunnen bekommt man ihn bestimmt wieder.',
      'Ich filtere gerade viel. Sagen wir so: Die hätten gern wieder etwas Programm.',
      'Der Chat brummelt. Einmal irgendwo ankommen, und alle sind sofort wieder lieb.',
    ],
    [
      'Der Chat wird ein bisschen ungeduldig. Noch ist alles gut.',
      'Im Chat fragen die Ersten, wann es wieder schön wird.',
      'Der Chat rutscht auf dem Stuhl hin und her. Er hätte gern wieder etwas zu sehen.',
      'Leichte Unruhe im Chat. Die Ersten trommeln schon mit den Fingern auf den Tisch.',
      'Der Chat wünscht sich etwas mehr Schwung. Freundlich, aber bestimmt.',
      'Der Chat diskutiert schon, welche Farbe die Parkbank hatte. Etwas Abwechslung täte gut.',
      'Der Chat ist noch dabei, schaut aber öfter auf die Uhr.',
      'Im Chat steht gerade öfter: Wie langweilig! Und seltener: Alter, wie geil!',
      // (nichtsiegen: Mit Siegen im Navi wollten sie, was sie schon haben. 24.12.2026, wie die übrigen Sätze zu Siegen)
      '[nichtsiegen] Der Chat hibbelt. Zwei wollen nach Siegen, einer will Pommes, und alle wollen Action.',
      'Die Stimmung im Chat ist verhalten. Da geht noch was.',
      'Im Chat streiten sie, ab wann ein Brunnen ein Wasserfall ist. Die brauchen Ablenkung.',
    ],
    [
      'Der Chat ist entspannt und schaut zufrieden zu.',
      'Im Chat ist alles im grünen Bereich. Nur das Bild flackert zum Glück nicht grün.',
      'Ruhige, freundliche Stimmung im Chat. Grüße gehen raus an alle.',
      'Der Chat plaudert vor sich hin. Gerade geht es um Ringtennis.',
      'Im Chat ist es gemütlich. Jemand verteilt Pfefferminz.',
      'Der Chat ist dabei und wartet gespannt, was als Nächstes kommt.',
      '[netz] Solide Stimmung im Chat. Keine Eskalation, aber auch kein Funkloch.',
      'Der Chat fühlt sich wohl. Ein paar warten noch auf Meister Pünktlich. Er kommt wohl später.',
      'Der Chat plätschert so dahin. Kein Wasserfall, eher ein ruhiger Bach.',
      'Die Stimmung im Chat ist mittel. Für ein lautes Alter reicht es noch nicht.',
      'Nichts Besonderes im Chat. Jemand hat nach der Uhrzeit gefragt, das war der Höhepunkt.',
      'Ruhige Lage. Würde ich den Chat nach einer Zahl fragen, kämen wieder nur Dreien.',
      '[konstanz] Kleine Geschichte am Rande: In Konstanz hat mir ein Reporter meinen Namen gegeben.',
    ],
    [
      'Der Chat ist richtig gut drauf. Weiter so!',
      'Im Chat wird gelacht und fleißig geschrieben. Das gefällt den Partypeople.',
      // (ohne „Die Stimmung steigt“: Hier landet sie auch, wenn sie eben noch besser war. 24.12.2026)
      'Sehr viel Liebe im Chat. Es regnet Herzen.',
      'Der Chat hat Spaß. Mehrere wollen schon einen Clip.',
      'Gute Laune im Chat. Die Spendierhosen sitzen gerade locker.',
      'Der Chat feiert die Fahrt. Einer jubelt sogar: Bimmel hurra!',
      'Sehr gute Stimmung im Chat. Sogar die stillen Mitleser melden sich.',
      'Der Chat ist begeistert bei der Sache. So macht Fernsehen Spaß.',
      'Im Chat wird geklatscht. Na ja, getippt. Aber mit Begeisterung.',
      'Im Chat gibt es mehr Lob als Fragen und mehr Fragen als Gemecker. So mag ich das.',
      'Der Chat mag die Strecke. Ich soll ausrichten: Dachs grüßt Efeu. Was das heißt, weiß keiner.',
      'Ein paar Neue sind im Chat, und alle sind gut drauf. Herzlich willkommen!',
      '[konstanz] Konstanz und gute Stimmung, das passt. Dort habe ich meinen Namen bekommen.',
    ],
    [
      'Der Chat eskaliert komplett. Wenn das so weitergeht, brauchen wir ein zweites Sprachstudio.',
      'Die Stimmung im Chat ist auf dem Höhepunkt. Die tippen schneller, als ich vorlesen kann.',
      'Live-Eskalation! Der Chat tobt vor Freude.',
      'Der Chat ist völlig aus dem Häuschen. Lauter geht es kaum.',
      'Im Chat herrscht Ausnahmezustand. Der schönste, den es gibt.',
      'Der Chat schreibt nur noch in Großbuchstaben. Das ist ein sehr gutes Zeichen.',
      '[rekord] Beste Stimmung! Ein Rekordstream ging damals vierzehn Stunden sechsunddreißig. Schaffen wir das?',
      'Der Chat feiert dich gerade. James zählt die Spenden und kommt kaum hinterher.',
      'So glücklich sehe ich den Chat am liebsten. Volle Fahrt voraus!',
      'Kurzer Stimmungsbericht: lauter Herzen, lauter Ausrufezeichen, keine einzige Beschwerde.',
      'Ich habe sechzehn Fenster offen, und in jedem ist Party.',
    ],
  ],
  // kurzer Einstieg je Stufe, wenn gleich der Anlass folgt
  // (Die Töpfe ab „// belegt“ füllte der Besitzer-Wunsch vom 19.12.2026: „Wenn es so viele Wiederholungen gibt, brauchen
  // wir mehr Material aus dem Wissensarchiv.“ Jede Zeile dort steht so oder fast so in einem Stream; Video und Minute
  // stehen daneben. Das echte Sprachstudio fasste den Chat genau so zusammen – YouTube TaCnWAZNG8k „Wieso weiß ich immer
  // was im Chat geht? Über das Sprachstudio“, 0:24: „ein allgemeines Update wie: Chat feiert diese Aktion“.)
  short: [
    ['Kurz zur Lage: Der Chat ist geknickt.', 'Im Chat hängen gerade die Mundwinkel.', 'Der Chat ist ziemlich bedient.',
      // belegt: EDj1s8gKIN8 (Ravensburg 25.05.2017) 41:33 „der Chat ist enttäuscht“ · iuLY_5R3ZRc (Bochum 23.11.2017)
      // 14:04 „der Chat ist entrüstet“ · UOBSMzpMcIM (Saarbrücken 31.01.2017) 3:47:10 „oh, der Chat ist sauer“
      'Der Chat ist enttäuscht.', 'Kurz zur Lage: Der Chat ist entrüstet.', 'Oh, der Chat ist sauer.'],
    // (nur Sätze, die zu jedem Anlass passen: Hinter dem Einstieg steht der Grund, und vor „Der Rempler hat sie
    // erschreckt.“ gähnte der Chat bis 16.12.2026 auch mal – Gähnen gehört zum Grund „langsam“, nicht hierher)
    ['Der Chat wird unruhig.', 'Der Chat ist etwas unruhig.', 'Im Chat wird gerade viel gemurrt.',
      // belegt: AMnB8bdbpdM (Hamburg 03.02.2017) 3:40:46 „Der Chat ist sich da nicht ganz einig.“ · R3Z_xuWR_9w
      // (Bielefeld 15.02.2018) 3:42:49 „Der Chat ist immer anderer Meinung als ich.“ · TaCnWAZNG8k 0:31 „Chat ist mit
      // sich selbst beschäftigt“
      'Der Chat ist sich nicht ganz einig.', 'Der Chat ist mal wieder anderer Meinung als du.',
      'Chat-Update: Der Chat ist mit sich selbst beschäftigt.'],
    ['Der Chat ist zufrieden.', 'Alles ruhig im Chat.', 'Kurz zur Lage: Der Chat ist gemütlich dabei.'],
    ['Im Chat ist gute Stimmung.', 'Der Chat ist prima gelaunt.', 'Kurz zur Lage: Der Chat hat richtig Spaß.',
      // belegt: TaCnWAZNG8k 0:31 „Chat feiert diese Aktion“ · 15dMc9rcCLo (Nürnberg 01.02.2018) 4:32 „Der Chat feiert
      // es.“ und 2:03:01 „Der Chat ist amüsiert gewesen.“ · b2M-VPNCCEk (Konstanz 18.05.2017) 2:46 „der Chat findet dich
      // auf jeden Fall sympathisch“ · EX5z_mABKS4 (Augsburg 04.05.2017) 29:50 „dann ist der Chat immer besonders gut
      // drauf“ · ul7OBS7nqoM (Dortmund 26.01.2017) 1:42:24 „der Chat und ich, wir sind ABF, allerbeste Freunde“
      // (ohne „diese Aktion“ und „es“: Dahinter kommt auch „Das Ziel ist ganz nah“ oder gar kein Grund. 24.12.2026)
      'Chat-Update: Der Chat feiert.', 'Der Chat kommt aus dem Feiern nicht heraus.', 'Der Chat ist amüsiert.',
      'Der Chat findet dich auf jeden Fall sympathisch.', 'Der Chat ist gerade besonders gut drauf.',
      'Du und der Chat, ihr seid gerade ABF. Allerbeste Freunde.'],
    ['Der Chat ist bester Laune.', 'Live-Eskalation im Chat!', 'Im Chat ist Party.',
      // belegt: XuR-yL3Ily0 (Malta 07.06.2018) 3:09:47 „Der Chat rastet verständlicherweise aus.“ · 8L9Rw61VUUk (Graz
      // 14.09.2017) 3:38:44 „Der Herz-Counter rastet aus.“ · UOBSMzpMcIM 3:47:51 „der Chat ist auf einem ähnlichen
      // Eskalationsniveau wie wir hier“ · jn-wmgW15JA (Berchtesgaden 26.10.2017) 1:25 „volle Eskalation auch heute im
      // Chat“ · WXz9liC7OtA (Comic Con Freiburg 2022) 4:24 „der ganze Chat geht ab“ · hVvaesQ4uh0 (Augsburg 02.11.2017)
      // 58:08 „der Chat ist immer begeistert“
      'Der Chat rastet verständlicherweise aus.', 'Der Herz-Counter rastet aus.', 'Der Chat ist auf Eskalationsniveau.',
      'Volle Eskalation heute im Chat.', 'Der ganze Chat geht ab.', 'Wie immer: Der Chat ist begeistert.'],
  ],
  // die Stimmung ist gerade in die Mitte zurückgekommen: von unten (up) oder von oben (down)
  // (wie short: Ein Anlass kann folgen, also passt jeder Satz vor jeden Grund seiner Richtung. Der Eigentümer,
  // 20.12.2026: mehr Sätze aus dem Wissensarchiv, „passend zur Situation“ – mit drei Sätzen schwieg das Studio hier bis
  // zu zweimal je Stunde, taktgeber-test Punkt 5)
  turn: {
    up: ['Der Chat fängt sich wieder.', 'Im Chat hellt es sich auf.', 'Die Stimmung im Chat erholt sich.',
      // belegt: N8Bt2GhCdHg (Kieler Woche 2025) 40:37 „Chat, ihr müsst auch schreiben, dass ihr gegruselt seid, ihr
      // müsst mitmachen, das ist alles eine Stimmungssache“ · JntdW7LG-h4 (Köln 09.11.2017) 1:29:57: Jemand schickt ein
      // schwarzes Herz, Adam: „Ich nehme nur rote an eigentlich.“ · uhSYD9Nwb7w (Saarbrücken 04.01.2018) 0:41:38: Der
      // Chat droht mit „Daumen nach unten“, wenn es keinen Brunnen und keine Eskalation gibt, Adam: „Ja, wartet ab.“ ·
      // raFqj8-ygZ0 (Dresden 13.04.2017) 3:08:17: Ein Zuschauer schreibt „Hallo Adam, ich bin wieder da.“ ·
      // ms02yf1GnKk (Flughafen Weeze 2023) 11:18 „Der ganze Chat ist sehr zufrieden mit dir“
      'Die Stimmung kommt zurück. Ist ja alles eine Stimmungssache.', 'Im Chat tauchen wieder Herzen auf. Diesmal sogar rote.',
      'Eben drohten sie noch mit Daumen runter. Jetzt warten sie doch lieber ab.',
      'Einer schreibt: Hallo, ich bin wieder da. Die gute Laune offenbar auch.', 'Der ganze Chat ist wieder zufrieden mit dir.'],
    down: ['Die Stimmung im Chat hat einen kleinen Dämpfer bekommen.', 'Im Chat ist es etwas ruhiger geworden.',
      'Der Chat war eben noch besser gelaunt.',
      // belegt: wJGwctgE_lU (Social Eating 2017) 2:37:19 „Chat ist ein bisschen ruhig, das ist vollkommen okay“ ·
      // uhSYD9Nwb7w (Saarbrücken 04.01.2018) 0:41:48 „das Konzept ist ja gar nicht, dass in jeder Folge eskaliert wird“ ·
      // AFPJAWJTuzs (Jadebusen 07.09.2017) 4:32:44: Erst will der Chat den Käse aufs Steak, dann nicht mehr – „sag mal,
      // könnt ihr euch mal entscheiden“ · LGfQ7_gUVdw (Berlin 23.03.2017) 26:08 „falls der Chat danach verlangt
      // natürlich, der hat sich nicht beklagt“ · 8L9Rw61VUUk (Graz 14.09.2017) 3:38:44 „Der Herz-Counter rastet aus.“
      'Der Chat ist ein bisschen ruhiger geworden. Das ist vollkommen okay.',
      'Die Eskalation macht Pause. Das Konzept ist ja nicht, dass dauernd eskaliert wird.',
      'Eben waren sie noch begeistert. Der Chat sollte sich wirklich mal entscheiden.',
      'Die Stimmung rutscht ein Stück. Aber beklagt hat sich der Chat noch nicht.',
      'Der Herz-Counter rastet gerade nicht mehr ganz so aus.'],
  },
  // gelungene Manöver (Game.onNearMiss, speedMark; Studio.praise): knapp ein haarscharfes Überholen, serie mehrere kurz
  // hintereinander ({n}: als Wort), tempo eine neue Höchstgeschwindigkeit ({kmh})
  praise: {
    knapp: [
      'Das war knapp, aber sauber. Der Chat hat kurz die Luft angehalten.',
      'Schöne Lücke gefunden. Im Chat klatschen sie.',
      'Millimeterarbeit. Ich lese gerade sehr viele Ausrufezeichen.',
      'Saubere Linie. Der Chat will das in Zeitlupe sehen.',
      'Da hat der Chat gezuckt, du aber nicht.',
      'Elegant vorbei. Die Mods sichern schon den Clip.',
      'Gut eingefädelt. So sieht Fahrkunst aus.',
      'Präzise vorbei. Jemand fragt, ob du heimlich Rennfahrer bist.',
    ],
    serie: [
      '{n} Mal haarscharf hintereinander. Der Chat steht Kopf.',
      '{n} Manöver am Stück. Im Chat fliegen die Mützen.',
      'Das war Nummer {n} in Folge. Ich komme mit dem Vorlesen nicht mehr hinterher.',
      '[unfallfrei] {n} Mal knapp vorbei, und kein Kratzer. Der Chat ist begeistert.',
      'Eine Serie von {n}. Das wird der Clip des Streams.',
    ],
    tempo: [
      '{kmh} Sachen. Im Chat hält sich jemand an der Tischkante fest.',
      'Tacho {kmh}. Der Chat jubelt, und der Plüsch flattert.',
      '{kmh} auf der Uhr. So schnell war heute noch keiner.',
      'Neue Bestmarke, {kmh}. Der Chat feiert jeden Kilometer.',
    ],
    // sauber durch die Baustelle (game/baustelle.js; {kmh}: im Schnitt)
    baustelle: [
      'Durch die Baustelle, und keine einzige Bake berührt. Der Chat applaudiert.',
      'Saubere Fahrt durch die Baustelle. So geht Präzision.',
      'Keine Bake hat gewackelt. Die Bauarbeiter würden winken.',
      '[unfallfrei] Mit {kmh} im Schnitt durch die Gasse, und alles heil. Respekt.',
    ],
    // eine Spontan-Wette gewonnen (game/wetten.js; {name}: wer gewettet hat und nun zahlt)
    wette: [
      'Wette gewonnen. {name} zahlt, und der Chat lacht mit.',
      '{name} hat dagegen gewettet. Das war ein Fehler.',
      'Die Wette geht an uns. Danke, {name}, für den Einsatz.',
      'Gewettet, gefahren, gewonnen. {name} nimmt es sportlich.',
    ],
  },
  // Das Gedächtnis des Studios (game/gedaechtnis.js; der Eigentümer, 27.11.2026: „Auch das Sprachstudio soll eine
  // Erinnerung haben“): was es aus früheren Streams weiß – aus Album, Rekorden und Statistik des Spielstands
  memory: {
    // zu Beginn eines Streams: ein Gruß ({nr}: der wievielte Stream) und ein, zwei Dinge, an die es sich erinnert
    hallo: ['Willkommen zu Stream Nummer {nr}.', 'Stream Nummer {nr}, schön, dass ihr alle wieder da seid.', 'Das ist unser {nr}. Stream zusammen.'],
    erster: ['Unser allererster Stream. Ich bin gespannt, wohin uns der Chat noch schickt.'],
    zuletzt: ['Beim letzten Mal gab es {folgen}, zuletzt in {ort}.', 'Letztes Mal gab es zum Schluss noch einen Brunnen in {ort}.',
      'Ich denke noch an {ort}, dort lief die Folge vom letzten Mal.'],
    // ({n}: Folgen im Album, {brunnenZahl}: verschiedene Brunnen darin – der Eigentümer, 19.12.2026, siehe STAMM_LINES.folge)
    album: ['Im Album stehen schon {n} Folgen BrunnenTV.', '{brunnenZahl} Brunnen haben wir schon besucht. Jeder einzelne ist im Album.'],
    rekord: ['Unser Streckenrekord liegt bei {km}. Mal sehen, ob heute mehr geht.', 'Rekord bisher: {km}. Der Chat wettet schon.'],
    geld: ['Der beste Stream brachte {geld}. Kein Druck.', 'Rekord-Einnahmen bisher: {geld}. Der Chat ist bereit.'],
    // nach einer Folge: wieder ({k}: der wievielte Besuch, {ort}) · rund ({n}: eine runde Zahl im Album) · neu ({n}: die
    // Folge, {brunnenZahl}: der wievielte Brunnen im Album)
    wieder: ['Das war schon unser {k}. Besuch in {ort}. Der Brunnen hat uns wiedererkannt.', '{ort}, zum {k}. Mal. Dort sind wir schon Stammgäste.',
      'In {ort} waren wir schon {vorher}. Der Chat erinnert sich auch.'],
    rund: ['Folge {n} im Album. Darauf einen Bananensaft.', 'Das war Folge Nummer {n}. Herr Schönnbrun ist stolz.',
      '{n} Folgen BrunnenTV. Wir schreiben Geschichte.'],
    neu: ['Ein neuer Brunnen fürs Album. Nummer {brunnenZahl}.', '{ort} ist neu im Album. Folge {n}.'],
    // die Strecke dieses Streams übertrifft den Rekord aller Streams ({km}: der alte Rekord)
    streckenrekord: ['Neuer Streckenrekord! So weit wie heute sind wir noch nie gekommen.', 'Wir haben eben den alten Rekord von {km} geknackt. Der Chat feiert.'],
  },
  // woran es liegt (Stichworte aus game/economy.js): was die Stimmung gehoben (up) oder gedrückt (down) hat
  why: {
    up: {
      // (knapp nur, wenn es eben haarscharf war: Ab 200 km/h trägt schon das gewöhnliche Überholen den Anlass. Code-Audit
      // 11 R78-A13, 24.12.2026)
      manoever: ['Die Überholmanöver kommen bestens an.', '[knapp] So knapp überholt, das lieben sie.', 'Jedes Überholen wird mitgezählt.'],
      tempo: ['Das Tempo gefällt ihnen.', 'Sie mögen es, wenn der Tacho arbeitet.', 'So flott darf es gern bleiben, schreiben sie.',
        // belegt (ab 160 km/h oder wenn es gut zum Ziel vorangeht): __8IG2GAO64 (Chiemsee 19.07.2018) 1:21 „die ziehen
        // schon an mir vorbei, ich muss Vollgas geben“ · nhZaoI9wXOE (Weihnachtsmarkt 2025) 11:05 „Mit jeden 2 € einfach
        // ein km/h schneller“ · Zjg-oUWHAnQ (Motorshow Essen 2022) 9:08: Der Tesla klingt beim Beschleunigen „wie früher
        // der ICE“ · okAdoKcjzRI (Stormchasing USA 2024) 1:02: Ein Tornado sei „gar nicht so schnell, der muss ja erst
        // die ganzen Kühe aufsaugen“ · fhzGip52w0A (Rennsimulator 2023) 5:45 „ich will meinen Autopiloten!“ ·
        // XuR-yL3Ily0 (Malta 07.06.2018) 59:23 „das dauert jetzt halt auch, das ist einfach so, Leute“
        '[vorn] Jetzt zieht keiner mehr an uns vorbei. Das feiern sie.', 'Einer schlägt vor: Für je zwei Euro fährst du ein km/h schneller.',
        'So schnell klingt der Wagen wie früher der ICE, sagen sie.', 'So entkommen wir sogar einem Tornado, schreiben sie. Der muss ja erst die ganzen Kühe aufsaugen.',
        'Heute will keiner den Autopiloten, schreiben sie.', 'Es geht richtig voran. Sonst heißt es ja immer: Das dauert jetzt halt.'],
      ziel: ['Die Ankunft wird noch gefeiert.', 'Ein erreichtes Ziel vergessen sie nicht so schnell.'],
      nah: ['Das Ziel ist ganz nah, alle sind gespannt.', 'Gleich sind wir da, der Chat zählt schon mit.', 'Kurz vor dem Ziel, da fiebern alle mit.'],
      gruss: ['Der Gruß mit der Hupe kam gut an.', 'So ein Hupgruß geht ihnen ans Herz.'],
      // (kein Kratzer nur, wenn der Wagen in diesem Stream wirklich keinen hat. Der Eigentümer, 24.12.2026: „Das
      // Sprachstudio meldet „kein Kratzer“, aber das Auto hat definitiv Kratzer abbekommen.“)
      sauber: ['[unfallfrei] Sie loben die saubere Fahrt.', '[unfallfrei] Kein Kratzer, das fällt ihnen auf.',
        '[wiedersauber] Seit der letzten Schramme fährst du richtig sauber, das loben sie.', '[wiedersauber] Schon eine ganze Weile kein neuer Kratzer. Das fällt ihnen auf.'],
      blitzer: ['Das Blitzerfoto macht gerade die Runde.', 'Das Blitzerfoto bekommt gerade viele Herzen.'],
      spur: ['Die linke Spur kam gut an.', 'Wer die linke Spur gespendet hat, ist sehr zufrieden.'],
      gebot: ['Das große Gebot ist Gesprächsthema.', 'So ein Gebot sieht man nicht alle Tage.'],
      spass: ['Die Aktionen sorgen für Stimmung.', 'Es wird viel gelacht.'],
      regen: ['[regen] Der Regen macht sie munter.', '[schneit] Der Schnee macht sie munter.', 'Der Wischer hat inzwischen einen Fanclub.'],
      rekord: ['Der Zuschauerrekord beflügelt sie.', 'So viele waren noch nie dabei.'],
      job: ['Die erledigte Challenge feiern sie noch.', 'Die eingelöste Challenge kam richtig gut an.'],
      brunnen: ['Die Folge BrunnenTV wirkt noch nach.', 'Alle schwärmen noch vom schönen Brunnen.', 'BrunnenTV hat sie glücklich gemacht.'],
      automat: ['Automaten-TV wirkt noch nach.', 'Alle schwärmen noch vom Kaugummiautomaten.', 'Automaten-TV hat sie glücklich gemacht.'],
      einkauf: ['Der Mitleidskauf wirkt noch nach.', 'Alle schwärmen noch vom Mitleidskauf.', 'So ein Mitleidskauf geht ihnen ans Herz.'],
    },
    down: {
      // (den Anlass tragen auch die Leitplanke und die Baken: Von Remplern und den anderen spricht es nur nach einem Rempler.
      // Code-Audit 11 R78-A12, 24.12.2026)
      blech: ['Die machen sich Sorgen um den Lack.', '[rempler] Der Rempler hat sie erschreckt.', '[rempler] Sie wünschen sich etwas mehr Abstand zu den anderen.'],
      // (langsam: Der Chat murrt schon unter 125. Die Vergleiche mit Schnecke und Dampflok passen erst unter 90, wie im
      // Chat. 24.12.2026)
      langsam: ['Sie gähnen und wollen Tempo.', '[langsam] Jemand fragt, ob die Handbremse noch angezogen ist.', 'Ein bisschen mehr Strom, wünschen sie sich.',
        // belegt: wJGwctgE_lU (Social Eating 2017) 1:29:08: Der Chat schreibt alle 30 Sekunden „jetzt eskalier mal“ ·
        // GRBA3CXbrhk (Koblenz 31.05.2018) 2:12:50 „was machen Sie denn da mit dem Blaulicht, fahren damit … mit 20 km/h dann zum Einsatz?“ · coOu_iPZ6xQ (Sülze
        // 16.08.2018) 13:45 „der Stein soll an einem Schneckenrennen teilnehmen – der Stein wird gewinnen“ · yrzjiFv1ucU
        // (Elend 28.12.2017) 10:30: die Dampflok „mit ihren 2 km/h“ · XuR-yL3Ily0 (Malta) 4:02:09 „Vorhin hat jemand
        // geschrieben: langweiligster Stream ever“ und 59:18 „ich würde dir empfehlen, dass du die Zusammenfassung anguckst“
        'Alle dreißig Sekunden schreibt einer: Jetzt eskalier mal.', '[langsam] Einer fragt, ob die Feuerwehr auch mit Tempo zwanzig zum Einsatz fährt.',
        '[langsam] Ein Stein würde gegen uns das Schneckenrennen gewinnen, schreiben sie.', '[langsam] Die Dampflok im Harz wäre auch nicht langsamer, sagen sie.',
        'Einer schreibt schon: langweiligster Stream ever.', 'Die Ersten empfehlen schon die Zusammenfassung.'],
      stau: ['Die wollen, dass du überholst.', 'Das Kennzeichen vor uns kennen sie inzwischen auswendig.', 'Der Vordermann hat im Chat schon einen Spitznamen.'],
      spur: ['[links] Die wollen die linke Spur sehen.', 'Die freigeschaltete Spur blieb leer, das wurmt sie.', 'Wer die linke Spur spendet, will sie auch sehen.'],
      funkloch: ['Das Funkloch hat Nerven gekostet.', 'Sie hatten kurz kein Bild und sehr viele Fragen.',
        'Beim Funkloch haben alle F geschrieben, das wirkt noch nach.'],
      verpasst: ['Dem verpassten Ziel winken sie noch hinterher.', 'Die Ausfahrt von eben lässt sie nicht los.'],
      einkauf: ['Abgestimmt haben sie, gekauft wurde etwas anderes.', 'Der letzte Mitleidskauf war nicht ihre Wahl.',
        // belegt: EDj1s8gKIN8 (Weingarten 25.05.2017) 41:33 „der Chat ist enttäuscht wegen des falschen Herzes“ und 41:36: Er wollte ein anderes
        'Sie sind enttäuscht wegen des falschen Mitleidskaufs.', 'Beim Mitleidskauf wollten sie etwas anderes.'],
      strafe: ['Das Verwarngeld fanden sie nicht so lustig.', 'Die Polizei Gifhorn war ihnen einmal zu oft zu Besuch.'],
      troedel: ['Im Chat heißt er gerade Trödeladam.', 'Der Chat hat einen neuen Spitznamen verteilt: Trödeladam.', 'Trödeladam, sagen sie. Liebevoll, aber deutlich.',
        'Im Chat heißt er gerade Trödel Mini Adam.'],
    },
  },
  // Kassensturz zwischendurch ({summe}: was in der Kasse ist, also nach Bußgeldern und Schäden – so viel zeigt auch die
  // Anzeige, zusammengekommen ist mehr) …
  total: [
    'Kurzer Kassensturz: In der Stream-Kasse sind {summe}. Danke an alle!',
    'Das Sprachstudio meldet: {summe} in der Stream-Kasse. Vielen Dank, ihr Ehrenmenschen!',
    'Zwischenstand: {summe} in der Kasse. Der Chat ist heute großzügig.',
    '{summe} liegen in der Stream-Kasse. Das reicht für sehr viel Bananensaft.',
  ],
  // … ein Gruß an jemanden, der neu im Chat ist ({name}) …
  greet: [
    'Herzlich willkommen, {name}! Schön, dass du zuschaust.',
    'Neu im Chat: {name}. Hallo und viel Spaß bei der Fahrt!',
    '{name} ist zum ersten Mal dabei. Willkommen im Tesla!',
    'Grüße an {name}, frisch im Chat eingetroffen.',
    // belegt: Adams „Grüße gehen raus“, z. B. AMnB8bdbpdM (Hamburg 03.02.2017) 2:15:32 „Grüße gehen raus an alle, die ich
    // lieb habe“, GXPLNB7VssQ (FIBO 2024) 17:45 „Grüße gehen raus an den Chat“ · f1jqNVUH5Co (Potsdam 22.03.2018)
    // 3:37:33 „Grüße gehen raus – aber wir grüßen doch niemanden mehr“ · b2M-VPNCCEk (Konstanz 18.05.2017) 2:46 „der
    // Chat findet dich auf jeden Fall sympathisch“ · jn-wmgW15JA (Berchtesgaden 26.10.2017) 4:30:34 „Wir sind eine
    // Gemeinschaft.“ · Adams Gruß „Hallo Partypeople“ (Anfang fast jedes Videos, z. B. -3HImjquuss, Beschreibung)
    'Grüße gehen raus an {name}, neu im Chat.',
    'Grüße gehen raus an {name}. Wir grüßen zwar niemanden mehr, aber Neue sind die Ausnahme.',
    '{name} ist neu im Chat, und der Chat findet {name} auf jeden Fall sympathisch.',
    'Willkommen, {name}. Hier sind wir eine Gemeinschaft.',
    'Neu dabei: {name}. Hier sagt man übrigens: Hallo Partypeople!',
  ],
  // … ein Dank für eine große Spende ({name}, {betrag}) …
  thanks: [
    '{name} hat gerade {betrag} gespendet. Vielen, vielen Dank!',
    'Große Spende von {name}: {betrag}. Das Sprachstudio verneigt sich.',
    'Ich lese vor: {betrag} von {name}. Danke, das ist stark!',
    'Danke an {name} für {betrag}. Ein echter Ehrenmensch!',
    '{betrag} von {name} sind gerade eingegangen. Herzlichen Dank!',
    '{name} schickt {betrag} in die Stream-Kasse. Das Sprachstudio sagt danke!',
    // belegt: Adams Dank, z. B. 8L9Rw61VUUk (Graz 14.09.2017) 1:57:10 „vielen lieben Dank für die 50 Euro“ ·
    // 9gUbPeF9DaI (Osthessen 05.10.2017) 16:48 „echt knorke, vielen Dank für die 12,50 Euro“ · AFPJAWJTuzs (Jadebusen
    // 07.09.2017) 2:21:22 „Ich versuche ja immer recht kompakte Huldigungen bei Spenden auszusprechen.“ · elqhzjupvdU
    // (San Hejmo 2023) 17:25 „du bist wirklich ein edler Unterstützer, der ganze Chat feiert dich“ · 6d8w-vcrk18
    // (Wolfsburg 21.06.2018) 2:37:53 „vielen, vielen, vielen Dank“ · -o6f2Zr1xNM (Lüneburg 17.08.2017) 3:20:22 „ich kriege
    // die Spenden gar nicht mit“
    '{name}, vielen lieben Dank für die {betrag}.',
    'Echt knorke, {name}. Vielen Dank für die {betrag}.',
    'Eine kompakte Huldigung für {name}: Danke für {betrag}!',
    '{name}, du bist wirklich ein edler Unterstützer. Der ganze Chat feiert dich für {betrag}.',
    '{betrag} von {name}. Vielen, vielen, vielen Dank!',
    'Ich komme mit dem Vorlesen kaum hinterher: {betrag} von {name}. Danke!',
  ],
  // … und ab 100 € das „Alter!“: Das sagt das Sprachstudio sofort, sobald niemand anderes spricht
  alter: [
    'Alter! {betrag} von {name}. Danke, danke, danke!',
    'Ich sage nur: Alter. {name} spendet {betrag}.',
    'Alter! {name} legt {betrag} hin. Das Sprachstudio ist sprachlos.',
    'Alter. {betrag} von {name}. Da musste ich zweimal hinschauen.',
    'Eskalation seitens Spenden: {betrag} von {name}. Alter!',
  ],
};

/**
 * Was das Sprachstudio aus dem Chat zitiert oder zählt, steht dort auch: [Stück des Satzes in STUDIO, die Zeilen dazu …]. Mit dem
 * Satz schreiben sie verschiedene Zuschauer (Studio.zitiere). Die Fundstellen stehen beim Satz oder hier, die übrigen
 * Zeilen sagen, was er sagt, oder stehen so schon im Vorrat des Chats.
 * (Code-Audit 11 R82-A47, 31.12.2026, beim Mitlesen: „Einer jubelt sogar: Bimmel hurra!“, sagte es, und niemand hatte das
 * geschrieben. In 16 Streams nachgezählt: siebenmal von sieben, bei „Mehrere wollen schon einen Clip.“ neunmal von zehn)
 */
export const STUDIO_ZITATE = [
  // die Stimmung (levels, short, turn)
  ['wann es wieder schön wird', 'Wann wird es wieder schön?'],
  ['welche Farbe die Parkbank hatte', 'Welche Farbe hatte eigentlich die Parkbank?'],
  // XuR-yL3Ily0 (Malta 07.06.2018) 0:59:08: Ein Zuschauer findet es „mega langweilig“
  ['Wie langweilig!', 'Wie langweilig!', 'Wie langweilig! 😴'],
  ['Zwei wollen nach Siegen', 'Siegen!', 'Pommes! 🍟', 'Siegen! 😂', 'Action!!!'],
  ['ab wann ein Brunnen ein Wasserfall ist', 'Ab wann ist ein Brunnen eigentlich ein Wasserfall? ⛲'],
  ['Gerade geht es um Ringtennis', 'Einmal hat einer beim Ringtennis-Verein tatsächlich Ja gesagt 😂'],
  ['Jemand verteilt Pfefferminz', 'Pfefferminz jemand?'],
  ['warten noch auf Meister Pünktlich', 'Wann kommt Meister Pünktlich?'],
  // lO2fVi53ztY (1:34:50): „Wie spät ist es überhaupt?“ – „Ich kann gucken, aber ich warte, bis es mir durchgesagt wird.“
  ['nach der Uhrzeit gefragt', 'Wie spät ist es überhaupt?'],
  ['Es regnet Herzen', '❤❤❤', '💚', '❤', '💛💙'],
  ['wollen schon einen Clip', 'Clip it! 🎬', 'CLIP!'],
  ['Bimmel hurra', 'Bimmel hurra! 🔔'],
  ['die stillen Mitleser melden sich', 'Sonst lese ich hier nur still mit. Grüße! 👋'],
  ['Im Chat wird geklatscht', '👏👏👏', '👏👏👏👏👏'],
  ['Dachs grüßt Efeu', 'Dachs grüßt Efeu 🦡'],
  // (wer sich vorstellt, bekommt Antwort: Studio.update)
  ['Ein paar Neue sind im Chat', 'Hallo! Bin zum ersten Mal hier 👋', 'Neu hier und schon Fan von OMI 😍',
    'Neue Partypeople im Chat! „Menschlicher Kontakt, das ist immer gut.“ 🤝'],
  ['nur noch in Großbuchstaben', 'ALTER!!!', 'LIVE-ESKALATION 🔥', 'CLIP IT, CLIP IT, CLIP IT 🎬'],
  ['lauter Herzen, lauter Ausrufezeichen', '❤❤❤!!!', '❤!!!!!'],
  ['Der Herz-Counter rastet aus', '❤❤❤❤❤', '💚💚💚', '❤❤❤'],
  ['tauchen wieder Herzen auf', '❤', '❤❤❤'],
  ['Hallo, ich bin wieder da', 'Hallo, ich bin wieder da 👋'],
  // gelungene Manöver (praise)
  ['Im Chat klatschen sie', '👏👏👏'],
  ['sehr viele Ausrufezeichen', 'Knapp!!!', 'Durch!!! 👌'],
  ['in Zeitlupe sehen', 'Zeitlupe bitte! Ach nee, „sofern wir überhaupt jemals Zeitlupen hätten“ 😂'],
  ['ob du heimlich Rennfahrer bist', 'Mini Adam, bist du heimlich Rennfahrer? 🏁'],
  ['an der Tischkante fest', 'Ich halte mich schon an der Tischkante fest 😳'],
  // woran es liegt (why)
  ['So flott darf es gern bleiben', 'So flott darf es gern bleiben 👍'],
  ['Für je zwei Euro fährst du', 'Vorschlag: Für je 2 € fährst du ein km/h schneller 💸'],
  ['wie früher der ICE', 'Der klingt ja wie früher der ICE 🚄'],
  ['sogar einem Tornado', 'So entkommen wir sogar einem Tornado 🌪️', 'Der muss ja erst die ganzen Kühe aufsaugen 🐄'],
  ['will keiner den Autopiloten', 'Autopilot? Will heute keiner 😂'],
  ['Das Blitzerfoto bekommt', '📸❤', '❤❤', '📸❤❤❤'],
  ['die Handbremse noch angezogen', 'Ist die Handbremse noch angezogen?'],
  ['Jetzt eskalier mal', 'Jetzt eskalier mal!'],
  ['die Feuerwehr auch mit Tempo zwanzig', 'Tempo wie beim Feuerwehrauto? Adam fragte mal, ob das „mit 20 km/h dann zum Einsatz“ fährt 🚒'],
  ['Ein Stein würde gegen uns', 'Bei dem Tempo gewinnt sogar „der Stein“ das Schneckenrennen 🐌'],
  ['Die Dampflok im Harz', 'Die Dampflok im Harz wäre auch nicht langsamer 🚂'],
  // … und gleich danach: XuR-yL3Ily0 4:02:12 „Vorhin hat aber auch jemand geschrieben: bester Stream ever.“ – „Okay, dann hat er
  // wieder ausgeglichen.“
  ['langweiligster Stream ever', 'langweiligster Stream ever', 'bester Stream ever. So, wieder ausgeglichen 😂'],
  ['empfehlen schon die Zusammenfassung', 'Guck dir einfach die Zusammenfassung an 😂'],
];

// Jede Durchsage hat einen Bezug zu SkylineTV LIVE (Eigentümer, 28.11.2026: „Random erfundene Durchsagen passen aber
// nicht zum Projekt“): ein Insider, Meme, Running Gag, Bot oder Ort aus INSIDER.md und data-memes.js – nichts frei Erfundenes.
export const DURCHSAGEN = [
  { voice: 'kassandra', text: 'Treffen sich zwei Unterhosen. Fragt die eine: Warst du im Urlaub? Du bist so braun.', adam: 'unterhose' },
  { voice: 'karla', text: 'Liebe Grüße aus {city}! Und jetzt noch ein Geheimcode: Dachs grüßt Efeu. Ende.' },
  { voice: 'william', text: 'Mini Adam, bitte einmal hupen! Bimmel hurra!' },
  { voice: 'weronika', text: 'Hier spricht Meister Pünktlich. Ich bin in fünf Minuten da. Wie immer seit einer Stunde.' },
  { voice: 'karla', text: 'Grüße an das Sprachstudio und an alle Ehrenmenschen!' },
  { voice: 'weronika', text: 'Mini Adam, wann gibt es endlich eine neue Folge BrunnenTV?', when: 'folgelos' },
  { voice: 'kassandra', text: 'Liebe Grüße an Elsa, unser Spirit-Animal! Wer sie am Straßenrand sieht, bitte hupen.' },
  { voice: 'karla', text: 'Gibt es in {city} einen Ringtennis-Verein? Das fragen wir in jeder Stadt.' },
  { voice: 'weronika', text: 'Der Chat fragt {city}: Welche Farbe hat eure Parkbank? Es ist wichtig.' },
  { voice: 'william', text: 'Mini Adam, erzähl die Raab-Story! Wie du ihn getroffen hast, als du dringend mal musstest!' },
  // (when: nur, wenn es gerade stimmt – game.js FACTS)
  // (nur in Deutschland: In Italien hätte auch ein Kanzler Adam nichts zu sagen. Code-Audit 11 R83-A49, 31.12.2026, beim
  // Mitlesen eines Streams rund um Rom)
  { voice: 'karla', text: 'Autobahn und Full HD! Wäre Mini Adam Kanzler, gäbe es hier überall Vier K.', when: 'ab netz deutschland' },
  { voice: 'kassandra', text: 'Bitte rechts fahren. Mit freundlichen Grüßen, die Polizei Gifhorn.', when: 'ab linkszu nichtrechts' },
  { voice: 'weronika', text: 'Mini Adam, wer am meisten bietet, steuert dein Navi. So ist das Gesetz.' },
  { voice: 'karla', text: 'Frag den Chat lieber nie nach einer Zahl, Mini Adam. Es kommt immer eine Drei.' },
  { voice: 'william', text: 'Ich bin gerade erst reingekommen! Eine kappandramäßige Zusammenfassung, bitte! Ganz kurz!', when: 'neuling' },
  { voice: 'william', text: 'Mein Sack ist nass!' },
  { voice: 'kassandra', text: 'Achtung, Achtung. Das Tralala bitte nicht anfassen.' },
  // Testfahrt 25.11.2026: mehr und abwechslungsreicher (game/durchsagen.js mischt je Stream einen Stapel). Platzhalter:
  // {city} ein Ort aus dem Chat · {ort} der Ort, durch den er fährt (when ort) · {gleich} der nächste auf dem Weg (when
  // gleich) · {ziel} der Zielort und {brunnen} sein Brunnen (when ziel) · {spender} wer eben groß gespendet hat (when
  // spende). Grüße aus Orten auf dem Weg …
  { voice: 'karla', text: 'Liebe Grüße nach {gleich}! Mini Adam ist gleich bei euch, bitte winken.', when: 'gleich' },
  { voice: 'kevin', text: 'Hallo {ort}! Mini Adam fährt durch. Gibt es hier einen Brunnen für BrunnenTV?', when: 'ort faehrt durchfahrt' },
  { voice: 'weronika', text: 'Schöne Grüße nach {ziel}! Herr Schönnbrun putzt schon den Brunnen.', when: 'ziel' },
  { voice: 'kassandra', text: '{ziel} bittet um pünktliches Erscheinen. Nur Meister Pünktlich kommt später.', when: 'ziel' },
  { voice: 'weronika', text: 'Psst. In {ort} steht bestimmt ein schöner Brunnen. Nicht weitersagen.', when: 'ort vorfolge' },
  { voice: 'karla', text: 'Grüße aus {city}! Ich spende so lange, bis ihr endlich mal zu uns kommt.' },
  { voice: 'william', text: 'Viele Grüße aus {city}! Bimmel hurra und gute Fahrt!' },
  { voice: 'kevin', text: 'Grüße an König Knolli! Heute ist der Stream ganz königlich.' },
  // … harmlose Mutproben und Fragen an Mini Adam …
  { voice: 'william', text: 'Mini Adam, sag dreimal ganz schnell: Herr Schönnbrun schrubbt schöne Brunnen!' },
  { voice: 'kevin', text: 'Mini Adam, bitte einmal laut Schöner Brunnen rufen. Nur zur Probe!' },
  { voice: 'weronika', text: 'Mini Adam, bitte einmal zoomen! Der Chat zählt jeden Zoom mit.' },
  { voice: 'karla', text: 'Mini Adam, wie viele Brunnen schaffst du heute? Ich tippe auf ganz viele.' },
  { voice: 'weronika', text: 'Mini Adam, welcher Brunnen war bisher dein liebster?' },
  { voice: 'karla', text: 'Mini Adam, was ist eigentlich dein Lieblingsgetränk? Ich rate: Bananensaft.' },
  { voice: 'weronika', text: 'Mini Adam, spielst du nach dem Stream noch eine Runde Ringtennis?' },
  { voice: 'kevin', text: 'Mini Adam, hast du das Fleetball-Set dabei? Zwei Scheiben, ein Ball, ein Fluss, und los!' },
  { voice: 'william', text: 'Mini Adam, wie war das noch? Du musst aufs Klo, und da steht Raab? Bitte noch mal!' },
  { voice: 'william', text: 'Mini Adam, bitte einmal hupen für alle Ehrenmenschen im Chat!' },
  // … Bekanntmachungen …
  { voice: 'kassandra', text: 'Bekanntmachung: Das Fundbüro meldet einen sprechenden Papagei vom Flohmarkt. Bitte abholen.' },
  { voice: 'kassandra', text: 'Amtliche Mitteilung: Das Hupen ist heute ausdrücklich erlaubt. Bimmel hurra.' },
  { voice: 'kassandra', text: 'Achtung, Achtung. Der Bananensaft im Getränkehalter ist kein Spielzeug.' },
  { voice: 'kassandra', text: 'Amtliche Mitteilung: Der Spendenschluss wird um fünf Minuten verlängert. Wie jedes Mal.' },
  { voice: 'kassandra', text: 'Hiermit wird festgestellt: Meister Pünktlich ist noch immer nicht da.' },
  { voice: 'kassandra', text: 'Geheimcode vom Ordnungsamt: Dachs grüßt Efeu. Was das heißt, dürfen wir nicht sagen.' },
  { voice: 'kassandra', text: 'Zur Kenntnisnahme: Das Tralala befindet sich weiterhin an seinem Platz.' },
  { voice: 'kassandra', text: 'Hinweis: Der Code ADAM gilt weiterhin. Gültig für gute Laune und sonst nichts.' },
  // … kleine Witze mit Pointe …
  { voice: 'kassandra', text: 'Was macht Herr Schönnbrun, wenn er traurig ist? Er lässt alles laufen.' },
  // (offen: nur, solange geboten werden darf. Nach dem Zuschlag steht das Ziel minutenlang fest, Code-Audit 11 R71-A6,
  // 23.12.2026; ebenso unten Siegen und Trier)
  { voice: 'weronika', text: 'Warum ist das Navi heute so nervös? Der Chat bietet schon wieder.', when: 'offen geboten' },
  { voice: 'karla', text: 'Was sagt der Akku zur Ladesäule? Endlich wieder Zeit für Popcorn.' },
  { voice: 'william', text: 'Treffen sich zwei Brunnen. Sagt der eine: Heute kommt BrunnenTV. Der andere: Schnell kämmen!' },
  { voice: 'kassandra', text: 'Treffen sich zwei Ladesäulen. Die eine: Bei mir macht Adam Popcorn. Die andere: Angeberin!' },
  { voice: 'kevin', text: 'Was ist grün und flackert durchs Bild? Der Chat sagt Frosch, die Technik sagt Kabel!' },
  // … Werbung für Dinge aus dem Stream …
  { voice: 'kevin', text: 'Werbung: Plüschbrause, jetzt zuckerfrei! Prickelt wie ein Brunnen, nur im Mund.' },
    { voice: 'kevin', text: 'Kurze Werbung: Krabbencocktail-Chips. Schmecken nach London und ein bisschen nach Meer.' },
  { voice: 'weronika', text: 'Werbung: das Fleetball-Set für achtundzwanzig Euro. Man spielt damit über einen Fluss.' },
  { voice: 'weronika', text: 'Werbung, ganz leise: ein sprechender Kaktus vom Flohmarkt. Handeln zwecklos.' },
  { voice: 'kassandra', text: 'Werbepause: der Pizzaautomat im Ladepark. Heute garantiert nicht defekt. Vielleicht.' },
  // … Wetter und Verkehr …
  { voice: 'kassandra', text: 'Der Verkehrsbericht: Der Chat hat das Navi übernommen. Bitte mit allem rechnen.' },
  { voice: 'karla', text: 'Das Wetter: heiter bis Alter, vereinzelt Mittelalter.', when: 'trocken' },
  // (nur, wenn er wirklich rechts fährt und trödelt – der Eigentümer, 19.12.2026; ereignisse.js TROEDELT)
  { voice: 'kassandra', text: 'Verkehrsmeldung: Ein Mini Adam fährt rechts. Die linke Spur kostet eine Spende.', when: 'ab rechts troedelt linkszu' },
  // … Running Gags …
  { voice: 'kassandra', text: 'Suchmeldung: Wo steht Elsa? Blau, goldene Krone, lange Wimpern. Meist am Straßenrand.' },
  { voice: 'weronika', text: 'Hier spricht Meister Pünktlich. Ich bin unterwegs, in Gedanken schon da.' },
  { voice: 'karla', text: 'Dachs grüßt Efeu. Efeu grüßt zurück. Und der Chat grüßt alle beide.', adam: 'dachs' },
  { voice: 'william', text: 'Ringtennis ist der beste Sport der Welt! Wer widerspricht, muss hupen!' },
  { voice: 'kassandra', text: 'Achtung, Achtung. Die Bank in {city} ist frisch gestrichen. Farbe: geheim.' },
  { voice: 'kevin', text: 'Bimmel hurra, Bimmel hurra, Mini Adam ist wieder da!' },
  { voice: 'weronika', text: 'Psst. Die Plüschbrause ist zuckerfrei. Ich habe extra nachgefragt.' },
  { voice: 'weronika', text: 'Ich habe gehört, das Sprachstudio übt heimlich Ringtennis.' },
  { voice: 'weronika', text: 'Streng geheime Nachricht an den Dachs: Der Efeu grüßt zurück. Bitte sofort vergessen.' },
  { voice: 'kevin', text: 'Hallo hallo hallo! Ich wollte nur sagen: Du bist der Beste. Tschüss du Betrüger!' },
  // … und zur Lage: Autobahn, Ort, Landstraße, später Abend …
  { voice: 'william', text: 'Mini Adam, auf der Autobahn schön rechts bleiben. Die Polizei Gifhorn schaut zu!', when: 'ab linkszu rechts' },
  { voice: 'karla', text: 'Da vorn steht vielleicht ein Ü-Wagen. Hupen, dann bist du im Fernsehen!', when: 'ab' },
  { voice: 'weronika', text: 'Mini Adam, wie viele SIM-Karten hast du dabei? Auf der Landstraße brauchst du alle fünfzehn.', when: 'land' },
  // (Eigentümer, 19.12.2026, „Nur abends“: „Sie kommt auf der Landstraße erst ab 20 Uhr Reiseuhr“ – spaet gilt von
  // 20 Uhr bis zum Ende der Nacht um 5 Uhr; das Bild bleibt hell, es gibt keine Nacht in der Welt)
  { voice: 'weronika', text: 'Auf der Landstraße ist es so dunkel. Gehen wieder alle Laternen aus, wenn Mini Adam kommt?', when: 'land spaet dunkel' },
  { voice: 'kevin', text: 'Mini Adam, du bist mitten in {ort}! Gibt es hier die richtige Currywurstbude?', when: 'ort' },
  { voice: 'kassandra', text: 'Die Gemeinde {ort} begrüßt Mini Adam herzlich. Bitte an den Parkschein denken.', when: 'ort' },
  { voice: 'weronika', text: 'Es ist spät. Ein Rekordstream ging damals vierzehn Stunden sechsunddreißig. Da geht noch was.', when: 'spaet rekord' },
  { voice: 'kassandra', text: 'Achtung, Achtung. Es ist spät. Der Sendeschluss wurde wieder verschoben.', when: 'spaet lange' },
  // … zum Moment: geblitzt, Rempler, nach einer Folge, Akku, nach dem Laden (Popcorn!), Laune, große Spende …
  { voice: 'william', text: 'Das Blitzerfoto bitte in den Rosenrahmen! Bestes Foto des Streams!', when: 'geblitzt' },
  { voice: 'kassandra', text: 'Der Bescheid folgt per Post. Mit freundlichen Grüßen, die Polizei Gifhorn.', when: 'geblitzt' },
  { voice: 'kassandra', text: 'Achtung, Achtung. Die Werkstatt lässt grüßen. James schreibt schon die Rechnung.', when: 'rempler' },
  { voice: 'karla', text: 'Was für eine Folge BrunnenTV! Ich habe Gänsehaut bis in die Socken.', when: 'folge' },
  { voice: 'william', text: 'Schöner Brunnen! Den nehme ich in meine Sammlung auf!', when: 'folge' },
  { voice: 'weronika', text: 'Mini Adam, dein Akku ist müde. An der Ladesäule wartet schon das Popcorn.', when: 'akku' },
  { voice: 'kevin', text: 'Akku leer, Laune voll! Und an der Säule bitte gleich Wischwasser nachfüllen!', when: 'akku heiter' },
  { voice: 'kassandra', text: 'Achtung, Achtung. Popcorn mit Strom an der Ladesäule. Ein echter SkylineTV-Klassiker.', when: 'geladen' },
  { voice: 'weronika', text: 'Psst, Mini Adam. Hast du noch Popcorn übrig? Ich frage für einen Freund.', when: 'geladen' },
  { voice: 'william', text: 'Akku voll, Popcorn alle! So muss ein Ladestopp aussehen!', when: 'geladen' },
  { voice: 'kevin', text: 'Der Chat feiert! Auf der Skala von null bis Alter ist das ein lautes Alter!', when: 'party' },
  { voice: 'karla', text: 'Kopf hoch, lieber Chat. Die nächste Folge BrunnenTV kommt bestimmt.', when: 'mau' },
  { voice: 'kassandra', text: 'Mitteilung an den Chat: Kopf hoch. Die Sendezeit ist noch lange nicht vorbei.', when: 'mau' },
  { voice: 'william', text: 'Danke an {spender}! Da sagt sogar das Sprachstudio: Alter!', when: 'spende' },
  { voice: 'kassandra', text: 'Achtung, Achtung. {spender} ist ab sofort Ehrenmensch des Tages.', when: 'spende' },
  // … Ziel und nächster Brunnen, die linke Spur (vor einem Blitzer warnt nie eine Durchsage: das tut nur OMI mit dem
  // Radarwarner) …
  { voice: 'weronika', text: 'Mini Adam, ich freue mich so auf den {brunnen}. Ist er wirklich so schön?', when: 'ziel' },
  { voice: 'karla', text: 'Grüße an den {brunnen} in {ziel}! Wir kommen zu Besuch.', when: 'ziel' },
  { voice: 'kassandra', text: 'Das Navi meldet: Der {brunnen} ist ganz nah. Herr Schönnbrun bittet um Haltung.', when: 'nah' },
  { voice: 'weronika', text: 'Bis {ziel} ist es noch weit. Da kann noch jemand Siegen bieten.', when: 'weit offen nichtsiegen' },
  { voice: 'william', text: 'Die linke Spur ist frei! Aber bitte trotzdem schön vorsichtig, Mini Adam!', when: 'links ab' },
  { voice: 'kevin', text: 'Linke Spur frei, Chat dabei, Mini Adam fährt wie ein Profi!', when: 'links ab faehrt sauber' },
  // … und die Memes aus Wiki, Medien und Podcast (data-memes.js): Rollstuhl-Holger wartet in Hamburg (der Witz ist das
  // Warten, nie der Rollstuhl), Kanzler Adams erstes Gesetz und die Entschuldigungspflicht (Podcast, ohne Parteien),
  // lustige Namen über den Lautsprecher der Großfamilie in Gifhorn (Podcast; zwei weitere ruft der Markt selbst aus,
  // data-lafamila.js)
  { voice: 'kassandra', text: 'Achtung, Achtung. Rollstuhl-Holger wartet immer noch in Hamburg. Bitte abholen!' },
  { voice: 'kassandra', text: 'Rollstuhl-Holger wurde im Miniatur Wunderland vergessen. Er wartet noch. Mit viel Geduld.' },
  // (das Stichwort eines Orts gilt schon, wenn er erst im Navi steht: „du bist ja in Hamburg!“ kam auch auf der Autobahn, eine
  // Viertelstunde davor, R71-A7)
  { voice: 'weronika', text: 'Hamburg, Mini Adam! Holst du endlich Rollstuhl-Holger ab? Er wartet schon so lange.', when: 'hamburg' },
  { voice: 'william', text: 'Wäre Mini Adam Kanzler, hieße sein erstes Gesetz: Unterwegs wird nur noch in Vier K gestreamt!' },
  { voice: 'kassandra', text: 'Wäre Mini Adam Kanzler, gäbe es eine Entschuldigungspflicht. Wer Quatsch schreibt, sagt Sorry.' },
  { voice: 'kassandra', text: 'Durchsage bei der Großfamilie: Herr Lade Säule, bitte zur Kasse drei. Herr Lade Säule, bitte.', when: 'gifhorn ort' },
  { voice: 'kassandra', text: 'Durchsage bei der Großfamilie: Frau Anna Nas wird an der Information erwartet.', when: 'gifhorn ort' },
  // (die hier gab es wirklich, zu hören am 10.05.2018 in Gifhorn: hwIbo9D8WAI, 1:45:34)
  { voice: 'kassandra', text: 'Hier spricht die Polizei Gifhorn. Meiden Sie bitte den überdachten Parkplatz.', when: 'gifhorn' },
  { voice: 'karla', text: 'Grüße nach Fulda! Der Glühwein steht bereit, und das Ordnungsamt hat heute frei.', when: 'fulda advent' },
  { voice: 'kevin', text: 'Trier im Navi! Schnell, schnell, bevor jemand überbietet!', when: 'trier offen' },
  // … und echte Durchsagen aus dem Stream: die der Eigentümer kennt (28.11.2026) und die häufigen aus dem Wiki
  // (Sprachdurchsagen: Adams Mama in Siegen, der Bahnchef, der Hodenkobold, der Geheimdienst ohne den echten Namen; Brüll-William sagt
  // „tra-ley-la“ statt „tralala“). Den Liedtext liest keine Stimme vor, Politik und Werbung bleiben draußen.
  // (Im Original wartet die Mama in Siegen auf ihn. Seit 22.12.2026 wünscht sie sich nur Siegen als Ziel: Eine wartende
  // Mama klingt heute traurig, tools/regeln-test.mjs „Kein Satz über Adam, der heute traurig klingt“.)
  { voice: 'kassandra', text: 'Hier spricht der Briefmarkenautomat. Hundert Stück zu je einem Cent werden jetzt gedruckt.' },
  { voice: 'kassandra', text: 'Guten Tag, ich möchte einen Tisch reservieren. Im Restaurant mit dem Pizzaautomaten.' },
  { voice: 'kassandra', text: 'Sie können sich gerne mit der Stadtpolizei unterhalten.' },
  { voice: 'william', text: 'Bauer Horst, Bauer Horst! Viele Grüße an Ihre Rinder!' },
  { voice: 'kevin', text: 'Warnung! Batterie eins überhitzt! Nein, war nur Spaß. Ich bin Kevin!' },
  { voice: 'karla', text: 'Mini Adam ist sehr zärtlich zu euch.' },
  { voice: 'weronika', text: 'Hallo Mini Adam, hier ist deine Mama. Nächstes Ziel ist bitte Siegen.', when: 'nichtsiegen' },
  { voice: 'karla', text: 'Hier ist deine Mama aus Siegen. Hast du schon den Wachturm verteilt?' },
  { voice: 'kassandra', text: 'Hier spricht der Bahnchef. Ihr Zug hat Verspätung. Ach, Sie fahren Auto? Kluge Wahl.' },
  { voice: 'kassandra', text: 'Hier spricht der Geheimdienst. Mini Adam ist in Wahrheit unser Agent.' },
  { voice: 'weronika', text: 'Hier spricht der Hodenkobold. Ich grüße alle im Chat.' },
  { voice: 'william', text: 'Tra-ley-la! Tra-ley-la! Eigentlich heißt es Tralala, aber ich bin nur eine Computerstimme!' },
  // „Der alte Mini Adam würde …“ (Eigentümer, 28.11.2026: auch so eine Durchsage aus dem Stream). Nach der Folge: Schöner Brunnen
  // sagt Mini Adam ja (Pflicht in jeder Folge); die Zeile spielt auf die Kritik „kein valider Brunnen“ an (Wiki BrunnenTV).
  // (nur, wenn er gerade nicht rechts fährt: Audit 11 R3, Eigentümer 01.12.2026)
  { voice: 'william', text: 'Der alte Mini Adam würde jetzt schön rechts fahren.', when: 'ab nichtrechts' },
  { voice: 'karla', text: 'Popcorn reicht nicht. Der alte Mini Adam würde noch zweimal den Pizzaautomaten versuchen.', when: 'geladen' },
  { voice: 'weronika', text: 'Der alte Mini Adam würde jetzt nachprüfen, ob das ein valider Brunnen war.', when: 'folge' },
  { voice: 'kevin', text: 'Der alte Mini Adam würde Siegen sofort überbieten lassen.', when: 'siegen offen' },
  { voice: 'kassandra', text: 'Der Akku geht zur Neige. An der Ladesäule gibt es wieder Bananensaft.', when: 'akku' },
  // die Bürstenfrau (Grüne Woche, Januar 2026, und das Wiedersehen auf der Haus-Garten-Freizeit in Leipzig am
  // 07.02.2026): ihr Bürsten-Wunderland, die ausverkaufte Zahnbürste, die Bürstenbürste als Königin der Bürsten, der
  // Abschied „Bleiben Sie uns gebürstet“, die Hutbürste für den Opa eines Zuschauers. Sie bleibt ohne Namen, und
  // nichts macht sich über sie lustig (Adam fragte selbst, ob ihr der Rummel zu viel wird).
  { voice: 'kassandra', text: 'Durchsage aus dem Bürsten-Wunderland: Die Zahnbürste ist ausverkauft. Ab morgen wieder da.' },
  { voice: 'william', text: 'Hutbürsten! Bartbürsten! Goldfischbürsten! Elefantenzahnbürsten! BÜRSTEN!' },
  { voice: 'weronika', text: 'Die Bürstenbürste ist die Königin der Bürsten. Sie sollte in keinem Kofferraum fehlen.' },
  { voice: 'karla', text: 'Mini Adam wünscht allen einen bürstigen Tag. Bleiben Sie uns gebürstet!' },
  { voice: 'kassandra', text: 'Fundbüro: Abzugeben ist eine Hutbürste für den Opa eines Zuschauers.' },
  { voice: 'kassandra', text: 'Der alte Mini Adam würde sich die ganze Bürstenliste bis zum Ende anhören.' },
  { voice: 'weronika', text: 'Hallo Leipzig! Ist die Bürstenfrau wieder auf der Messe? Auf Wieder-Bürsten!', when: 'leipzig' },
  { voice: 'karla', text: 'Grüße nach Berlin! Auf der Grünen Woche gibt es für jedes Problem die passende Bürste.', when: 'berlin' },
  // die Bürstenfrau in den Twitch-Clips: ihre Sortimentsliste (Grüne Woche 17.01.2026, „Alle Bürsten“; Leipzig 07.02.2026, „Alle
  // Bürsten da!“, mit den neuen Bürsten), ihr Abschied („Abgestoppt und losgebürstet“, „Fröhliches Bürsten“)
  { voice: 'william', text: 'Wir haben alle Bürsten da! Meerschweinchenbürsten! Weißbierglasbürsten! BÜRSTEN!' },
  { voice: 'kassandra', text: 'Neu im Bürsten-Wunderland: Wellensittichbürsten und Goldfischbürsten.' },
  { voice: 'karla', text: 'Der Bürsten-Tipp des Tages: Abgestoppt und losgebürstet! Fröhliches Bürsten!' },
  // „Erfinder von IRL“ (Twitch-Clips: Zipline 12.10.2023, Wackelbrücke 31.03.2024, der Pokal für Joko und Klaas mit der
  // Aufschrift „… beim Erfinder von IRL, in Klammern Adam, damit das halt nicht unklar ist“, 26.04.2026)
  { voice: 'william', text: 'Hier fährt der Erfinder von IRL. In Klammern Mini Adam, damit das nicht unklar ist.', when: 'faehrt' },
  // Wacken 01.08.2026 (Twitch-Clip „Adam gibt den Knossi-Mods etwas zurück“): Adam bot an, für die Mods zu
  // programmieren, „No KI, das heißt 100 % unqualifizierter Code, schlecht dokumentiert, viele Bugs … aber dafür
  // Handmade.“ Ein Zuschauer zitiert ihn
  { voice: 'kassandra', text: 'Adam über sein Programmieren: No KI, hundert Prozent unqualifizierter Code. Aber handmade.' },
  // Scambetrug (Wiki: „liegt vor, wenn trotz eingeworfener Münze kein Automateninhalt gezogen werden kann“, die
  // Kaugummiwetten vom 24.03.2022; die Scambetrugstüten auf der Caggtus 2024 und der Polaris 2025; die Scam-Tombola,
  // 08.03.2025; „Tschüss du Betrüger!“ für den Slushi-Verkäufer mit dem Pfand, das es nicht gab)
  { voice: 'kassandra', text: 'Achtung, Scambetrug! Münze eingeworfen, und der Automat gibt nichts heraus.' },
  { voice: 'kevin', text: 'Heute am Stand: Scambetrugstüten! Der Warenwert ist immer höher als der Kaufpreis. Angeblich.' },
  { voice: 'karla', text: 'Willkommen zur Scam-Tombola! Hier gewinnt fast niemand. Das sagen wir ganz ehrlich.' },
  { voice: 'weronika', text: 'Slushi mit Pfand? Da ist kein Pfand drauf. Tschüss, du Betrüger!' },
  // (nach dem Laden: An der Säule selbst spricht keine Durchsage, mit dem Stichwort laden war sie bis zum 23.12.2026 nie
  // zu hören)
  { voice: 'kassandra', text: 'Der Pizzaautomat nahm die Münze und gab keine Pizza. Scambetrug! Gut, dass es Popcorn gab.', when: 'geladen' },
  { voice: 'william', text: 'Kaugummiwette! Zehn Münzen rein: Kommt einmal nichts raus, ist es Scambetrug!' },
  { voice: 'kassandra', text: 'Hallo Hannover! Die Frage der Messe bleibt: Geniale Erfindung oder Scambetrug?', when: 'hannover' },
  // Fischbrötchen (Innsbruck 08.08.2019: drei für achtzehn Euro, der Chat nannte es Wucher; die Ortsspende
  // „Überteuertes Fischbrötchen essen in Bremen“ von 2019; Laboe 30.01.2022: günstig, aber der Stand hatte zu)
  { voice: 'kassandra', text: 'Grüße nach Innsbruck! Drei Fischbrötchen, bitte. Aber diesmal nicht zum Wucherpreis.', when: 'innsbruck' },
  { voice: 'kassandra', text: 'Dafür hat mal jemand gespendet: Überteuertes Fischbrötchen essen in Bremen.', when: 'bremen' },
  { voice: 'karla', text: 'Grüße nach Laboe! Dort gibt es Fischbrötchen ganz günstig. Leider hat der Stand zu.', when: 'laboe' },
  { voice: 'kevin', text: 'Der alte Mini Adam würde jetzt ein Fischbrötchen kaufen. Vorher fragt er nach dem Preis.' },
  { voice: 'weronika', text: 'Psst. Bitte kein Fischbrötchen vor Elsa bestellen. Sie ist selbst ein halber Hering.' },
  // Frau Eber (Adams ehemalige Lehrerin, nur mit Parodienamen): die Box im Magdeburg-Stream vom 03.05.2018, 2:30:46
  // (https://youtu.be/CcC1Kzms8r4?t=9046), gekürzt; gesprochen hat sie im Stream ein Spender mit dem Namen eines
  // Putzmittels, im Spiel Meister Pünktlich. Ein Zuschauer antwortet im Chat mit Adams Worten von damals (adam:
  // data-memes.js DURCHSAGE_ANTWORT, game/parts/ereignisse.js)
  { voice: 'weronika', text: 'Hier spricht Meister Pünktlich. Ich habe vorhin deine alte Lehrerin getroffen, Frau Eber.', adam: 'eber' },
  { voice: 'weronika', text: 'Hier spricht Meister Pünktlich. Heute warte mal ich, am Gymnasium. Aber nicht mehr lange.' },
  // Noch mehr echte Durchsagen, auf die ein Zuschauer mit Adams Antwort von damals reagiert (Michael, 21.12.2026: „mehr
  // Content aus dem Wissensarchiv“; die Fundstellen stehen bei den Antworten, data-memes.js DURCHSAGE_ANTWORT). Lange sind
  // für die Karte gekürzt
  { voice: 'kevin', text: 'Mini Adam, der Gehweg ist Lava!', when: 'ort', adam: 'lava' },
  { voice: 'kassandra', text: 'Ein Programmierer streitet mit seiner Freundin. War der Streit dann vorprogrammiert?', adam: 'witz' },
  { voice: 'kassandra', text: 'Die Bahnkarte von Mini Adam ist ungültig. Bitte an Ihren persönlichen Kundenbetreuer wenden.', adam: 'bahnkarte' },
  { voice: 'karla', text: 'Das Beet, schon lockert sich’s in die Höh. Da wanken Glöckchen, so weiß wie Schnee.', adam: 'gedicht' },
  { voice: 'kassandra', text: 'Achtung! Warum sage ich nicht mehr Achtung vor jeder Nachricht?', adam: 'achtung' },
  { voice: 'william', text: 'Hey Mini Adam, meine erste Spende! Bitte lass mich etwas trollen. No, no, no! Das war lustig.', when: 'neuling', adam: 'troll' },
  { voice: 'weronika', text: 'Der Apfelliebhaber freut sich auf den ersten Bissen. Da entgleisen ihm die Gesichtszüge: mehlig.', adam: 'apfel' },
  { voice: 'weronika', text: 'Mini Adam könnte sich mal abgewöhnen, in die Durchsagen zu quatschen.', adam: 'quatschen' },
  { voice: 'karla', text: 'Hey Mini Adam! Am Anfang war ich mir nicht sicher, aber du hast mich überzeugt.', adam: 'nett' },
  { voice: 'william', text: 'Abbruch! Abbruch nach der fünften Safety-Car-Phase in Brasilien!', when: 'rempler', adam: 'brasilien' },
  { voice: 'kevin', text: 'Hallo, ich bin Kevin! Wie geht es dir?', adam: 'kind' },
  // … und der zweite Schwung, aus den Streams von März bis Juni 2018. Meister Pünktlich hat sich in Mainz verlaufen (im
  // Original im Fernsehgarten), schimpft auf Malta und versteckt sich in Hamburg; im Café in Potsdam wollte ein Zuschauer
  // bestellen (im Spiel nach dem Laden: Popcorn); in Magdeburg las die Box eine Kundenbewertung ihrer selbst vor; in
  // Ingolstadt bedankte sich ein Taxi
  { voice: 'weronika', text: 'Hier spricht Meister Pünktlich. Ich habe mich leider verlaufen. Könntest du mich abholen?', adam: 'verlaufen' },
  { voice: 'weronika', text: 'Hier spricht Meister Pünktlich. Halte endlich deine Zusage ein! Ich bin langsam sauer auf dich.', adam: 'zusage' },
  { voice: 'weronika', text: 'Ich bin ganz in eurer Nähe, doch ihr wisst nicht, wo. Findet mich! Gruß, Meister Pünktlich.', adam: 'suchen' },
  { voice: 'karla', text: 'Hallo, können wir bitte Popcorn bestellen? Warum dauert das so lange in diesem Saftladen?', when: 'geladen', adam: 'saftladen' },
  { voice: 'william', text: 'Achtung! Jeder, der mir auf den Kopf fasst, kriegt fünf Euro!', adam: 'kopf' },
  { voice: 'kassandra', text: 'Sprachbefehl. Mini Adam, wie wird das Wetter heute?', adam: 'wetter' },
  { voice: 'karla', text: 'Dieser Lautsprecher gefällt mir sehr gut und funktioniert auch einwandfrei.', adam: 'rezension' },
  { voice: 'weronika', text: 'Mini Adam, in welcher Stadt hast du dein Eskalationspotenzial verloren? Bitte fahr da wieder hin!', when: 'mau', adam: 'botschaft' },
  { voice: 'kassandra', text: 'Vielen Dank, dass Sie mit uns gefahren sind. Bitte bewerten Sie Ihr Taxi!', when: 'folge', adam: 'taxi' },
  { voice: 'kassandra', text: 'Hier spricht Kassandra. Fräulein, bitte. Fräulein Kassandra.', adam: 'fraeulein' },
  { voice: 'karla', text: 'Grüße an den Ehrenkameramann!', adam: 'ehrenkamera' },
  // (Schärfe-Wettessen in Magdeburg; Unfug aus der Box in Potsdam; in Ingolstadt klang eine wie das Ende einer Serie: „Wird
  // Adam mal wieder 8.263.000 Euro auszugeben haben, um diesen Livestream noch geiler zu machen?“)
  { voice: 'kassandra', text: 'Wenn wir in dem Tempo weitermachen, werdet ihr heute nicht mehr fertig.', when: 'troedelt', adam: 'tempo' },
  { voice: 'kevin', text: 'Achtung, Achtung! Hör mal zu. Der Browser heißt Gurgelstrom.', adam: 'gurgelstrom' },
  { voice: 'karla', text: 'Wird Mini Adam wieder acht Millionen ausgeben, damit der Stream geiler wird?', when: 'folge', adam: 'millionen' },
  { voice: 'kevin', text: 'Eine Tonprobe nach dem Piepton. Piep. Frische Fische, frische Fische. Kann man mich verstehen?', adam: 'tonprobe' },
  // Linksverkehr (Besitzer, 08.12.2026, Idee 9): die Box im Malta-Stream vom 07.06.2018, 1:56:04
  // (https://youtu.be/XuR-yL3Ily0?t=6964), wörtlich (gekürzt um „Achtung, Achtung!“ und „Fahren Sie sofort links ran.“,
  // damit sie auf die Karte passt); nur, wo links gefahren wird (game/linksfahrt.js)
  { voice: 'kassandra', text: 'Hier spricht das Bundesamt für Güterverkehr. Sie sind linksseitig überladen.', when: 'linksverkehr', adam: 'rucksack' },
  // … und der dritte Schwung aus Streams, die im Dezember 2026 noch einmal gelesen wurden (der Eigentümer, 27.12.2026: „Das
  // Wissensarchiv hat mehr Einträge bekommen. Vielleicht findest du noch was passendes, dass man verständlich verwenden
  // kann.“). Zuerst, was zum Moment passt: geblitzt, ein Rempler, eine Spende, Akku, geladen, Stau, Wenden, Gebote …
  // belegt: tsrvTDiWvLI (Oktoberfest 21.09.2017) 2:38:50 „Wir machen 25 Bilder pro Sekunde.“
  { voice: 'kevin', text: 'Nur ein Blitzerfoto? Mini Adam macht fünfundzwanzig Bilder pro Sekunde!', when: 'geblitzt' },
  // belegt: 7EESxS1l9fA (Grüne Woche 25.01.2025) 29:15 „Ich hab's getan für die Statistik.“
  { voice: 'weronika', text: 'Geblitzt? Keine Sorge. Das hat Mini Adam nur für die Statistik getan.', when: 'geblitzt' },
  // belegt: tsrvTDiWvLI (Oktoberfest 21.09.2017) 1:59:01, er wachte auf, „weil der Bus geblitzt wurde“
  { voice: 'karla', text: 'Adam ist mal im Nachtbus aufgewacht, weil der Bus geblitzt wurde. Das kann jedem passieren.', when: 'geblitzt' },
  // belegt: puFlEtgZFv4 (Braunschweig 24.08.2017) 0:29:11 „wir dürfen nur 5 km/h laufen, wenn wir Kameramann dabei haben“
  { voice: 'kassandra', text: 'Zu Fuß durfte Adam mit Kameramann nur fünf Kilometer pro Stunde laufen. Da blitzt nichts.', when: 'geblitzt' },
  // belegt: UTriIJ2nwDo (Dokomi 07.06.2025) 9:45 „Ich würde sagen, überall wird gefilmt.“
  { voice: 'kassandra', text: 'Hinweis: In diesem Bereich wird gefilmt. Und laut Adam auch sonst überall.', when: 'geblitzt' },
  // belegt: io-wpwIsVnQ (Carrera Racing Night 02.11.2024) 28:26 „Aber ist nichts passiert, ein kleiner Kratzer nur … Rekord! So nah war
  // noch keiner dran heute.“
  { voice: 'william', text: 'Rekord! So nah war heute noch keiner dran! So feiert man das beim Autorennen!', when: 'rempler' },
  // belegt: aNI0JC6-m9M (Greifswald 26.04.2018) 2:33:45 „Ich kann auch Auto fahren. Also, ja, können nicht, aber ich darf.“
  { voice: 'kevin', text: 'Adam sagte mal übers Autofahren: Können nicht, aber ich darf!', when: 'rempler' },
  // belegt: 7EESxS1l9fA (Grüne Woche 25.01.2025) 29:15, wie oben
  { voice: 'weronika', text: 'Rums! Der alte Mini Adam würde sagen: Ich habe es für die Statistik getan.', when: 'rempler' },
  // belegt: aNI0JC6-m9M (Greifswald 26.04.2018) 2:58:25, 3:01:20 „Ich muss rechts ranfahren, weil er 10 Euro gespendet hat.“
  { voice: 'kassandra', text: 'Eine große Spende! Der alte Mini Adam würde dafür sofort rechts ranfahren.', when: 'spende rechtsverkehr' },
  // belegt: aNI0JC6-m9M (Greifswald 26.04.2018) 2:37:25 „Das hilft, die nächsten zehn Kilometer zu finanzieren.“
  { voice: 'karla', text: 'Danke an {spender}! Damit sind die nächsten zehn Kilometer finanziert.', when: 'spende' },
  // belegt: mfL9SKugyqo (Düsseldorf 25.01.2018) 56:05 „Wie können denn Spenden Blödsinn sein? … Spende ist doch Spende.“
  { voice: 'weronika', text: 'Wie können denn Spenden Blödsinn sein? Spende ist doch Spende, sagt Adam. Danke!', when: 'spende' },
  // belegt: XPobwL75B_Q (Landshut 13.07.2017) 3:19:50 „Die blinkt die ganze Zeit, dass sie 0% Akku hat. … was blinkst du dann“
  { voice: 'kevin', text: 'Meine Powerbank ist leer und blinkt! Wenn du leer bist, was blinkst du dann, du Trottel?', when: 'akku' },
  // belegt: nLK-0cZH8kM (Chemnitz 14.08.2025) 3:05, an den Tischen wie ein Kellner: „Schmeckt es? Alles gut bei Ihnen?“
  { voice: 'karla', text: 'Schmeckt das Popcorn? Alles gut bei Ihnen? Dann komme ich später noch mal vorbei.', when: 'geladen' },
  // belegt: UTriIJ2nwDo (Dokomi 07.06.2025) 10:10 „Bewerten Sie auf einer Skala von 1 bis 10“
  { voice: 'kassandra', text: 'Umfrage: Bitte bewerten Sie diesen Brunnen auf einer Skala von eins bis zehn.', when: 'folge' },
  // belegt: QoFLi-yrFFI (Hamburg 09.08.2018, in der Limousine) 16:55 „Halten wir schon oder sind wir da oder fahren Sie noch?“
  { voice: 'weronika', text: 'Kurze Frage von hinten: Halten wir schon, sind wir da, oder fahren Sie noch?', when: 'stau' },
  // belegt: aNI0JC6-m9M (Greifswald 26.04.2018) 2:32:15 „Herzlich willkommen beim großen Verkehrschaos.“
  { voice: 'kassandra', text: 'Herzlich willkommen beim großen Verkehrschaos. Mini Adam versucht jetzt zu wenden.', when: 'wende' },
  // belegt: aNI0JC6-m9M (Greifswald 26.04.2018) 2:22:15 „Wir sind im Kreis gelaufen.“ – „Nein, der Kreis ist um dich gelaufen.“
  { voice: 'karla', text: 'Mini Adam fährt nicht im Kreis. Der Kreis fährt um ihn herum.', when: 'wende' },
  // belegt: yrzjiFv1ucU (Elend 28.12.2017) 48:00 „und dann müsst ihr aber wieder zurück, weil ihr euch verfahren habt“
  { voice: 'weronika', text: 'Routenhinweis: Ihr müsst jetzt wieder zurück, weil ihr euch verfahren habt.', when: 'wende' },
  // belegt: aNI0JC6-m9M (Greifswald 26.04.2018) 2:17:55, aus dem Chat: „Fahr nach San Francisco zum Big Ben.“
  { voice: 'kevin', text: 'Mini Adam, fahr nach San Francisco! Zum Big Ben! Ach so, der ist da gar nicht?', when: 'offen nichtsanfrancisco' },
  // belegt: 7EESxS1l9fA (Grüne Woche 25.01.2025) 27:30 „Wie komme ich jetzt nach Bayern? … auch gerne Kuba, Fidschi.“
  { voice: 'karla', text: 'Wir hätten gern Bayern als nächstes Ziel. Oder auch gerne Kuba. Oder Fidschi.', when: 'offen' },
  // belegt: yrzjiFv1ucU (Elend 28.12.2017) 1:23:35, im Spendenrennen führt „bei mir zu Hause“, von mehreren Leuten
  { voice: 'william', text: 'Bieterfrage! Zählt bei mir zu Hause auch als Ort? Der Kuchen ist fertig!', when: 'offen' },
  // belegt: kwp76Ua5Ajw (Motor Show Essen 04.12.2022) 14:25 „Wie viel, Chat, würdet ihr … bieten, … wenn ihr das kostenlos
  // erhalten wollt?“
  { voice: 'kassandra', text: 'Umfrage: Wie viel bietet ihr, wenn ihr das nächste Ziel kostenlos haben wollt?', when: 'offen' },
  // belegt: i18ttNga9wE (Bocholt 24.05.2018) 57:50 „Ich weiß gar nicht, warum ich hergeschickt wurde.“
  { voice: 'weronika', text: 'Warum schickt ihr Mini Adam nach {ziel}? Er weiß es nicht. Das kennt er schon.', when: 'ziel' },
  // belegt: i18ttNga9wE (Bocholt 24.05.2018) 55:55 „Ja, cool, das war Bocholt. … dann müssen wir noch weitermachen.“
  { voice: 'karla', text: 'Ja, cool, das war {ort}. Und jetzt? Weitermachen!', when: 'ort faehrt durchfahrt' },
  // belegt: aNI0JC6-m9M (Greifswald 26.04.2018) 1:06:55, Durchsage: „bleibt zu Hause. Es laufen zwei Verrückte in der Stadt
  // herum.“, unterschrieben mit „Der Bürgermeister.“
  { voice: 'kassandra', text: 'Bitte bleibt zu Hause. Es sind Verrückte in der Stadt unterwegs. Der Bürgermeister.', when: 'ort' },
  // belegt: aNI0JC6-m9M (Greifswald 26.04.2018) 3:14:20, aus dem Chat: „wir befinden uns in einer Spielstraße“
  { voice: 'weronika', text: 'Augen auf, Mini Adam. Vielleicht befinden wir uns in einer Spielstraße.', when: 'ort faehrt' },
  // belegt: 9Wi3KmwuPUA (Vilnius 14.02.2019) 10:00 „Aber hier ist ja Licht, also kann es sich nur um einen seriösen Ort“
  { voice: 'karla', text: 'Hier ist ja Licht. Also kann es sich nur um einen seriösen Ort handeln.', when: 'ort spaet dunkel' },
  // belegt: ioMFRR0NN_8 (Festival 28.05.2026) 30:35 „Grüße gehen raus an die Nachbarn.“
  { voice: 'william', text: 'Es ist spät, und ich höre den Stream auf voller Lautstärke! Grüße gehen raus an die Nachbarn!', when: 'spaet' },
  // belegt: tsrvTDiWvLI (Oktoberfest 21.09.2017) 1:15:35 „streamen in Full HD, streamen in Full HD, streamen in Full HD“
  { voice: 'william', text: 'Wir streamen in Full HD! In Full HD! Ich wiederhole: in Full HD!', when: 'netz' },
  // belegt: aNI0JC6-m9M (Greifswald 26.04.2018) 1:26:45 „Ich habe fünf Provider aneinander gebunden. Es gibt in Deutschland
  // nur drei, aber egal.“ (Damals: Seit dem 8.12.2023 gibt es ein viertes Netz. Code-Audit 11 R83-A50, 31.12.2026)
  { voice: 'kassandra', text: 'Adam hat mal fünf Mobilfunknetze gebündelt. In Deutschland gab es da nur drei, aber egal.', when: 'netz' },
  // belegt: tsrvTDiWvLI (Oktoberfest 21.09.2017) 39:15 „ich glaube, wir können es fahren, aber ich glaube, wir dürfen es nicht“
  { voice: 'karla', text: 'Die linke Spur? Ich glaube, wir können sie fahren. Aber wir dürfen sie nicht fahren.', when: 'ab linkszu' },
  // belegt: Vayg1c8GCdo (Schriesheim 05.03.2023) 10:50 „Ich gebe Ihnen 5 Cent, wenn Sie Autopilot anmachen.“
  { voice: 'kevin', text: 'Mini Adam, ich gebe dir fünf Cent, wenn du den Autopiloten anmachst!', when: 'ab faehrt' },
  // belegt: yrzjiFv1ucU (Elend 28.12.2017) 1:56:15 „Aus rechtlichen Gründen kann ich keine Zusammenfassung geben.“
  { voice: 'kassandra', text: 'Neu dabei? Aus rechtlichen Gründen gibt es leider keine Zusammenfassung.', when: 'lange' },
  // belegt: 7EESxS1l9fA (Grüne Woche 25.01.2025) 38:55 „Wer nach kurz fragt, der bekommt lang.“
  { voice: 'weronika', text: 'Ich wollte eigentlich nur kurz reinschauen. Aber wer nach kurz fragt, der bekommt lang.', when: 'lange' },
  // belegt: yrzjiFv1ucU (Elend 28.12.2017) 1:36:00 „Die Weihnachtsfeier, die war 80% seriös. Zumindest der Teil, wo ich weg war.“
  { voice: 'karla', text: 'Die Weihnachtsfeier war zu achtzig Prozent seriös. Die restlichen zwanzig waren Adam.', when: 'advent' },
  // … dann echte Durchsagen und Wünsche aus dem Chat von damals, leicht gekürzt. Bocholt, 24.05.2018 (i18ttNga9wE): 3:07:45,
  // 33:20, 40:22, 38:17, 2:21:25, 3:48:25, 3:48:50, 3:54:10, 1:13:20 (der Guide, „der sich vor 20 Minuten angekündigt hat,
  // dass er in 15 Minuten kommt“)
  { voice: 'weronika', text: 'Tintenfische sind Außerirdische. Und ganz wichtig: Dachs grüßt Efeu.' },
  { voice: 'kevin', text: 'Nichts ist Lava! Nichts ist Lava! Vier, drei, zwei, eins! Nicht verbrannt!' },
  { voice: 'kassandra', text: 'Frau Schloppen, bitte an Kasse drei. Ich wiederhole. Frau Schloppen, Kasse drei.' },
  { voice: 'karla', text: 'Werbung: Jetzt noch schneller völlig unwitzige Unterhosenwitze einsenden!' },
  { voice: 'kassandra', text: 'Fahrgastinformation: Rauchen und Furzen sind im Wagen verboten. Vielen Dank.' },
  { voice: 'weronika', text: 'Unterhosen verhalten sich zu Boxershorts wie Lauch zu Porree. Denkt mal darüber nach.' },
  { voice: 'kevin', text: 'Zwei plus zwei mal zwei sind sechs! Punkt vor Strich, du kleiner Horst!' },
  { voice: 'kevin', text: 'Mini Adam, mach mal einen Kopfstand auf einem Bein!' },
  { voice: 'weronika', text: 'Der Stadtführer kommt in fünfzehn Minuten. Das hat er vor zwanzig Minuten gesagt.' },
  // … Greifswald, 26.04.2018 (aNI0JC6-m9M): 3:16:35, 3:43:20, 1:45:30, 3:31:20 („Der Witz ist schon 177 Jahre alt.“), 3:02:00
  // („Ich habe als Kind immer Autos nachgemacht.“), 59:35 (eine Durchsage las nur Nachkommastellen vor: „alles, was wir
  // hören, ist Pi“)
  { voice: 'kassandra', text: 'Eine wichtige Mitteilung aus dem Chat: Ich esse gerade ein Käsebrot.' },
  { voice: 'weronika', text: 'Ich möchte bitte im Chat verpixelt werden. Danke.' },
  { voice: 'karla', text: 'Kann diese Durchsage auch Klingonisch? Ich frage für einen Freund vom Raumschiff.' },
  { voice: 'kassandra', text: 'Laut Adam ist der Unterhosenwitz hundertsiebenundsiebzig Jahre alt. Er hält sich gut.' },
  { voice: 'kevin', text: 'Adam hat als Kind immer Autos nachgemacht! Brumm! Und jetzt der nächste Gang! Brumm!' },
  { voice: 'kassandra', text: 'Drei Komma eins vier eins fünf neun zwei sechs. Das war Pi. Gute Fahrt noch.' },
  // … Valencia, 14.06.2018 (j_mqexUfTEM) 14:44, wörtlich eine Durchsage
  { voice: 'karla', text: 'Kennt ihr das? Ihr habt eine Brotdose und wollt sie unbedingt aufhängen.' },
  // … Düsseldorf, 25.01.2018 (mfL9SKugyqo): 18:05 („Ihr könnt alle Fragen der Welt stellen. Ich werde sie nicht beantworten“), 1:16:40 (Parodie
  // auf eine Anrufsendung), 3:04:20 („nennen das einfach Sonstiges TV“), 3:43:20 (zwei Kameraleute nebeneinander)
  { voice: 'kassandra', text: 'Fragestunde: Ihr könnt alle Fragen der Welt stellen. Beantwortet wird keine.' },
  { voice: 'william', text: 'Welche Tiere haben die Endung I? Hundi und Katzi sind leider falsch!' },
  { voice: 'william', text: 'Hier ist Sonstiges TV! Wir machen dies und das!' },
  { voice: 'karla', text: 'Technik-Tipp: zwei Kameraleute nebeneinander, und der Stream läuft in Drei D.' },
  // … Oktoberfest München, 21.09.2017 (tsrvTDiWvLI): 2:04:50 („weil im September ist das Wetter besser. Das ist der ganze
  // Grund.“), 9:55 („keine Absage heißt auch... Zusage“)
  { voice: 'karla', text: 'Warum ist das Oktoberfest im September? Weil da das Wetter besser ist. Das ist alles.' },
  { voice: 'weronika', text: 'Ich habe gefragt, ob ich mitfahren darf. Keine Absage heißt auch Zusage.' },
  // … München, 30.03.2017 (jxYlIGuXPlo): 2:37:55 („Warum sind eigentlich immer mehrere Leitungen offen, wenn eh nur einer
  // drankommen kann?“), 1:02:50 („weil ich innerhalb von drei Tagen 15 Kopfhörer verschlampt habe“)
  { voice: 'weronika', text: 'Warum sind immer mehrere Leitungen offen, wenn eh nur einer drankommen kann?' },
  { voice: 'kassandra', text: 'Fundbüro: Abzugeben sind fünfzehn Kopfhörer. Adam hat sie in drei Tagen verschlampt.' },
  // … und einzelne: Elend 28.12.2017 (yrzjiFv1ucU) 35:10, aus dem Chat: „ein paar schöne Keksbäume“ · DreamHack 17.12.2022
  // (fw54o7C78Q4) 3:15 „jemanden finden, der Cookies akzeptiert“, 10:55 „Hast du Haustiere?“ – „Nein, ein Hund.“ · USA
  // 25.01.2024 (55LaX28PTu4) 48:50 „Denn ein weiser Mann meinte mal, Eis geht immer.“ · Folge 7, Pisa (YZihvspMOrk) 3:12, die
  // Beleidigungshotline: Mit der Taste 1 schaltet man in den „Freundlichkeitsmodus“
  { voice: 'weronika', text: 'Wer Kekse fallen lässt, bekommt Keksbäume. Bitte regelmäßig mit Milch gießen.' },
  { voice: 'kevin', text: 'Ich habe einen Keks übrig! Akzeptiert hier jemand Cookies?' },
  { voice: 'kevin', text: 'Hast du Haustiere? Nein, nur einen Hund!' },
  { voice: 'william', text: 'Ein weiser Mann sagte mal: Eis geht immer!' },
  { voice: 'kassandra', text: 'Beleidigungshotline, guten Tag. Für den Freundlichkeitsmodus drücken Sie bitte die Eins.' },
  // … Praktikum im Supermarkt, 19.03.2026 (1id6oxNrd5k), Adam am Mikrofon: 17:20 „Meine Damen und Herren, willkommen im IC. … das war falsch“, 18:55 „Liebe
  // Kundschaft, auch Kasse zwei hat nun geschlossen. Bedanken Sie sich nicht bei uns“ · im Supermarkt, 03.11.2024 (Y9PHiBktB7o):
  // 12:50 „interne Powerbank bitte an Kasse eins für Streaming-Equipment, danke schön“, 19:05 „alle Mitarbeitenden kommen
  // jetzt in den Pausenraum, wir werden … Schokolade probieren“
  { voice: 'karla', text: 'Meine Damen und Herren, willkommen im IC! Oh. Das war falsch.' },
  { voice: 'kassandra', text: 'Liebe Kundschaft, auch Kasse zwei hat nun geschlossen. Bedanken Sie sich nicht bei uns.', when: 'spaet' },
  { voice: 'kassandra', text: 'Interne Powerbank bitte an Kasse eins. Für Streaming-Equipment. Danke schön.', when: 'akku' },
  { voice: 'karla', text: 'Alle Mitarbeitenden bitte in den Pausenraum! Wir probieren jetzt Schokolade!' },
  // … Gifhorn, 10.05.2018 (hwIbo9D8WAI), wörtlich oder fast wörtlich Durchsagen: 1:01:22 („habe mich leider verfahren, bin falsch
  // abgebogen und befinde mich nun in Braunschweig, soll ich noch kommen?“), 1:30:51 (zehn Kniebeugen), 2:42:09 („Ich suche gerade
  // meine Brille“)
  { voice: 'william', text: 'Bin falsch abgebogen und befinde mich nun in Braunschweig! Soll ich noch kommen?', when: 'nichtbraunschweig' },
  { voice: 'kevin', text: 'Sportdurchsage! Alle, die zuschauen: zehn Kniebeugen! Mini Adam darf sitzen bleiben!' },
  { voice: 'weronika', text: 'Ich suche gerade meine Brille. Hat jemand meine Brille gesehen? Ich ja nicht.' },
  // … Magdeburg, 03.05.2018 (CcC1Kzms8r4), wörtlich oder fast wörtlich Durchsagen: 1:33:11 („hier ist ein Rap für dich: Adam W.,
  // voll okay.“ Mehr kam nicht), 2:20:00 (die heruntergefallene Box: „es tut immer noch so weh. Au, au, au, au“), 3:22:18 („Bitte
  // Eskalieren nicht vergessen“), 3:51:16 („Milch ist Gift. … Darauf erst mal eine Sojamilch“), dazu
  // die Entschuldigung im Pressesprecher-Ton („Es wurden umfangreiche Maßnahmen eingeleitet. Ich habe umfangreiche Kabel gekauft.“)
  { voice: 'kevin', text: 'Hier ist ein Rap für dich! Mini Adam, voll okay! Das war der Rap!' },
  { voice: 'kassandra', text: 'Hier spricht die Lautsprecherbox. Es tut immer noch so weh. Au, au, au, au.', when: 'rempler' },
  { voice: 'karla', text: 'Bitte eskalieren nicht vergessen. Vielen Dank für Ihre Aufmerksamkeit.' },
  { voice: 'william', text: 'Milch ist Gift! Darauf erst mal eine Sojamilch!' },
  { voice: 'kassandra', text: 'Das Sprachstudio entschuldigt sich für alle Störungen. Wir haben umfangreiche Kabel gekauft.' },
  // … und einzelne: Hamburg 29.03.2018 (s-PawEX72hw) 1:12:48, wörtlich eine Durchsage · Mainz 19.04.2018 (bXdRRSHD65k) 3:05, ebenso ·
  // QhYdlDH7rKw (08.07.2023) 7:42 „dies ist ein Mustertext, ich rede gerade nur, damit
  // es so aussieht, als wenn ich gerade streame“ · LhYVjRg3ysY (06.12.2022) 1:29 „Moin kann man den ganzen Tag über sagen“, „moinsen,
  // dann hat man Bock auf einen Schnack“ · p7tEgGT_PJ0 (06.05.2024) 1:12 „obligatorischer Obstkorb zur Förderung der
  // Mitarbeitermotivation“ · H8FS-SJu4rQ (07.02.2026) 23:18, ein Marktschreier: „wer im Sommer Kappes klaut, der hat im Winter
  // Sauerkraut“ · tuHA0o8rMTY (14.04.2022) 3:45 „Ich brauche dringend ein Deo“, vor einer Reihe Automaten · -SP8k8BW9YI (die KI
  // Kassandra) 1:19 „dein Zeugnis ist mittelmäßig ausgefallen. Das tut mir leid“, 2:04 „Vielleicht musst du mehr lernen“
  { voice: 'kassandra', text: 'Sprachstudio ist wieder einsatzbereit. Dies ist kein Fake. Verifizierungscode: Cocktails.' },
  { voice: 'william', text: 'Achtung, hier spricht das Museumspersonal! Weg von dem Fernseher!' },
  { voice: 'karla', text: 'Dies ist ein Mustertext. Ich rede nur, damit es so aussieht, als ob ich arbeite.' },
  { voice: 'weronika', text: 'Moin kann man den ganzen Tag sagen. Moinsen heißt: Bock auf einen Schnack.' },
  { voice: 'karla', text: 'Im Sprachstudio steht jetzt ein Obstkorb. Zur Förderung der Mitarbeitermotivation.' },
  { voice: 'william', text: 'Wer im Sommer Kappes klaut, der hat im Winter Sauerkraut!' },
  { voice: 'kevin', text: 'Wichtige Suchmeldung! Gesucht wird ein Deo-Automat! Es ist dringend!' },
  { voice: 'kassandra', text: 'Dein Fahrzeugnis ist mittelmäßig ausgefallen. Das tut mir leid. Vielleicht musst du mehr üben.', when: 'geblitzt' },
];

/**
 * Die SkylineTV-Hymne als Sprachdurchsage (Besitzer, 08.12.2026, Idee 6 aus dem Wissensarchiv, „aber als
 * Sprachdurchsage“): Adams eigener Reim, eingeführt in Nürnberg am 01.02.2018 als „offizielle SkylineTV-Hymne“ mit
 * „alle aufstehen, Hand aufs Herz“ (https://youtu.be/15dMc9rcCLo?t=1208), wieder in Bielefeld, London-Camden Town („ein
 * bisschen sperrig, aber das ist Sinn und Zweck dieser Hymne“, https://youtu.be/u8sHNWmPoNY?t=1158) und Ingolstadt
 * 2018. Ein Zuschauer kauft sie gleich nach dem Ortsschild des Navi-Ziels (ort, {ort}: der Zielort; ziel.js
 * hymneAmZiel) – und auf der Fähre nach Malta hieß sie „Wir sind auf offenem Meer und wir streamen in Full HD“
 * (07.06.2018, https://youtu.be/XuR-yL3Ily0?t=1298; meer, auf jeder Fähre, solange der Wagen an Bord ist; ereignisse.js
 * hymneAnBord). Regeln wie für DURCHSAGEN.
 */
export const HYMNE = {
  ort: [
    { voice: 'william', text: 'Alle aufstehen, Hand aufs Herz! Wir sind in {ort} und wir streamen in Full HD!' },
    { voice: 'karla', text: 'Die offizielle SkylineTV-Hymne: Wir sind in {ort} und wir streamen in Full HD!' },
  ],
  meer: [{ voice: 'kassandra', text: 'Hand aufs Herz! Wir sind auf offenem Meer und wir streamen in Full HD!' }],
  // so oft nach dem Ortsschild des Ziels (höchstens einmal je Ziel); auf der Fähre immer
  chance: 0.6,
};

export const DURCHSAGEN_REGEN = [
  { voice: 'karla', text: 'Guten Tag, hier ist der Herr mit den Schirmen. Ich würde meine Schirme gerne heute noch abholen.' },
  { voice: 'weronika', text: 'Mini Adam, dein Scheibenwischer winkt mir zu. Ist noch Wischwasser drin?' },
  { voice: 'kassandra', text: 'Achtung, Achtung. Der automatische Scheibenwischer befindet sich weiterhin in der Beta-Phase.' },
  { voice: 'kassandra', text: 'Treffen sich zwei Scheibenwischer. Fragt der eine: Wischwasser? Der andere: Was ist das?' },
  // (Testfahrt 25.11.2026: noch zwei fürs Wetter; game/durchsagen.js nimmt die Regenliste mit dem Stichwort regen)
  { voice: 'kassandra', text: 'Der Wetterbericht: Es regnet. Hoffentlich hält die Satellitenschüssel dicht.', when: 'starlink' },
  { voice: 'weronika', text: 'Mini Adam, bei diesem Regen ist jeder Brunnen ein schöner Brunnen.' },
  // (aus Streams, die im Dezember 2026 noch einmal gelesen wurden: Bocholt 24.05.2018, i18ttNga9wE 2:27:55 „Das ist der
  // Regen, der eigentlich für Bocholt bestellt war.“ · Greifswald 26.04.2018, aNI0JC6-m9M 1:05:20 „Da haben wir wahnsinnig guten
  // Content, wenn's regnet.“, 1:10:40 „Oh, meine Socke ist nass. Komisch, wieso das denn?“ · Düsseldorf 25.01.2018, mfL9SKugyqo 1:11:15 „Und
  // deswegen putze ich jetzt euren Monitor.“, 1:45:00 „Was gibt's Schöneres im Regen als leuchtende Bänke?“)
  { voice: 'kassandra', text: 'Das ist der Regen, der eigentlich für Bocholt bestellt war. Bitte nachsenden.', when: 'nichtbocholt' },
  { voice: 'william', text: 'Regen! Wahnsinnig guter Content! Das hat Adam selbst gesagt!' },
  { voice: 'kevin', text: 'Oh, meine Socke ist nass! Komisch, wieso das denn? Ich schaue doch nur zu!' },
  { voice: 'weronika', text: 'Bei Regen wischte Adam mal die Kamera ab. Er sagte: Ich putze jetzt euren Monitor.' },
  { voice: 'karla', text: 'Was gibt es Schöneres im Regen als leuchtende Bänke? Die fand Adam in Düsseldorf.' },
];

/**
 * … und bei Schneefall (Stichwort schneit). Belege: Prora 12.04.2018, GxoBgkmQ68M 38:23, die Durchsage „in Münster schneit
 * es“ im Stream · Torfhaus 07.12.2017, noKPMVtPuT0 5:22 „Denkt dran: kein gelber Schnee.“, qZpPanLJ5TY 1:44:01
 * Eisplätzchen, „Umluft ist King“ · Seattle 28.12.2021, 5ByMA-cwhyk 10:18 Salz auf dem Parkplatz gestreut · Norwegen 2023,
 * XRwjv__9TuI 1:17:54 Schneeballschlacht gegen die eigene Kamera, „voll daneben“.
 */
export const DURCHSAGEN_SCHNEE = [
  { voice: 'kassandra', text: 'Eine wichtige Durchsage: In Münster schneit es. Hier übrigens auch.', when: 'nichtmuenster' },
  { voice: 'kassandra', text: 'Schnee auf der Scheibe. Der automatische Wischer befindet sich weiterhin in der Beta-Phase.' },
  { voice: 'weronika', text: 'Mini Adam, denk dran, was Adam in Torfhaus gesagt hat: Kein gelber Schnee!' },
  { voice: 'karla', text: 'Hat jemand Salz dabei? In Seattle hat Adam damit einen Parkplatz gestreut.' },
  { voice: 'kevin', text: 'Schneeballschlacht! In Norwegen warf Adam auf die eigene Kamera. Voll daneben!' },
  { voice: 'william', text: 'Plätzchen aus Schnee! Adam hat sie wirklich gebacken! Umluft ist King!' },
];

// ---------------------------------------------------------------------------
// Boardcomputer-Sätze
export const BOARD = {
  leftLane: 'Die linke Fahrspur ist freigeschaltet.',
  // die Navi-Durchsage zu jedem neuen Ziel, sobald es steht (ziel.js announceTarget; Besitzer, 26.11.2026: statt
  // „Ferngesteuert von“ im Navi): {wer} wer es geboten hat, {betrag} sein Gebot, {ort} der Ort wie auf der Ortstafel.
  // Der Wortlaut ist der echte aus dem Stream (Besitzer, 08.12.2026, Idee 11): Twitch-Clip „Naviziel wurde auf Venedig
  // geändert“ vom 31.03.2024 (https://clips.twitch.tv/AliveNaiveGoldfishVoHiYo-Gu5jt-ZsF5_dYF2t, 0:24): „Das Naviziel
  // wurde von … umgestellt. Für … Das neue Ziel lautet Venedig Markusplatz.“ Ohne Betrag (Glücksrad: kein Gebot) und
  // ohne Namen (vom Chat) die beiden anderen Fassungen.
  neuesZiel: 'Das Naviziel wurde von {wer} umgestellt für {betrag}. Das neue Ziel lautet {ort}.',
  neuesZielOhneBetrag: 'Das Naviziel wurde von {wer} umgestellt. Das neue Ziel lautet {ort}.',
  neuesZielChat: 'Das Naviziel wurde vom Chat umgestellt. Das neue Ziel lautet {ort}.',
  // die nächste Ausfahrt am ersten Vorwegweiser (game.js exitLine): {name} wie auf dem Schild, {d} „1000 Metern“
  exit: {
    ausfahrt: 'Nächste Ausfahrt: {name} in {d}.',
    kreuz: 'Als Nächstes: {name} in {d}.',
    ende: 'Die Autobahn endet in {d}. Alle Spuren führen hinaus.',
    take: 'Dort fahren wir ab.',
    stay: 'Wir bleiben auf der {road}.',
    // geradeaus geht eine andere Autobahn weiter (am Hattenbacher Dreieck von der A5 auf die A7)
    weiter: 'Geradeaus weiter auf die {road}.',
    weiterKurz: 'Geradeaus, {road}.',
  },
  rain: 'Regen erkannt. Automatische Scheibenwischer aktiviert.',
  snow: 'Schnee erkannt. Automatische Scheibenwischer aktiviert.',
  // OMI entschuldigt sich ab und zu für den hängenden Wischer
  wiperSorry: [
    'Entschuldigung. Der automatische Scheibenwischer ist noch in der Beta.',
    'Der Scheibenwischer übt noch. Danke für die Geduld.',
    'Der Scheibenwischer bleibt gern mal stehen. Das ist ein bekanntes Problem.',
    'Das war nicht ich. Das war die Beta-Software.',
  ],
  wiperPhantom: 'Regen erkannt. Ach nein. Doch nicht.',
  elefant: 'Achtung. Elefantenrennen voraus.',
  blitzer: 'Hinweis: Tempolimit. Stationärer Blitzer voraus.',
  shoulder: 'Hinweis: Der Standstreifen ist keine Fahrspur.',
  // beim Funkloch der Reihe nach (Game.funklochN): Leipzig 2018 und die 15 SIM-Karten eines Streams 2026, der Titel
  // seiner Biografie aus dem Podcast, und einer, der wirklich alle Frequenzen löschen lassen wollte (data-lafamila.js)
  funkloch: ['Verbindung schwach. Mobilfunk wird neu gebündelt.', 'Verbindung schwach. Alle fünfzehn SIM-Karten werden neu gebündelt.',
    'Funkloch. Dreizehn SIM-Karten waren nicht genug.', '[nichtgifhorn] Funkloch. In Gifhorn wollte ein Hausmeister alle Frequenzen löschen. Hier war er nicht.'],
  reverse: 'Rückwärtsgang eingelegt.',
  reverseEnd: 'Weiter zurück geht es hier nicht. Bitte wieder vorwärtsfahren.',
};

// ---------------------------------------------------------------------------
// Rahmen-Einblendungen (Preise wie im Live-Bereich)
// Zwischen zwei Rahmen vergehen mindestens min Sekunden der Ereignis-Uhr – weit mehr, als der längste dauert: Zwei
// sind nie zugleich im Bild, und was die Sicht absichtlich verdeckt (COVERS in ui/sicht.js), bleibt eine kurze Ausnahme
// chat: der Topf in CHAT mit dem, was nur zu diesem passt · nurEigen: kein Rahmen ums Bild – der Chat sagt nur Eigenes dazu
export const RAHMEN_GAP = { min: 75, max: 130 };
export const RAHMEN = [
  { id: 'rosen', name: 'Rosenrahmen', price: 12.0, dur: 9, chat: 'rahmenRosen' },
  { id: 'cocktail', name: 'Cocktail-Rahmen', price: 10.0, dur: 8, chat: 'rahmenCocktail' },
  { id: 'pommes', name: 'Pommes-Rahmen', price: 5.0, dur: 7, chat: 'rahmenPommes' },
  { id: 'pappkarton', name: 'Pappkartonhaufen', price: 10.0, dur: 8, chat: 'rahmenPappkarton' },
  { id: 'haelfte', name: 'Bildhälfte abdecken', price: 10.0, dur: 3.5, chat: 'rahmenHaelfte' },
  { id: 'elsa', name: 'Elsa auf den Bildschirm zaubern', price: 2.9, dur: 6, chat: 'rahmenElsa', nurEigen: true },
  { id: 'burger', name: 'Burger-Rahmen', price: 14.0, dur: 8, chat: 'rahmenBurger' },
  { id: 'candy', name: 'Candy-Rahmen', price: 10.0, dur: 8, chat: 'rahmenCandy' },
  { id: 'lego', name: 'Baustein-Rahmen', price: 12.0, dur: 8, chat: 'rahmenBausteine' },
  { id: 'briefmarken', name: 'Briefmarken-Rahmen', price: 10.01, dur: 8, chat: 'rahmenBriefmarken' },
  { id: 'chips', name: 'Chipsrahmen', price: 5.0, dur: 7, chat: 'rahmenChips' },
  { id: 'keinerechte', name: 'Keine-Rechte-Bildrahmen', price: 10.0, dur: 7, chat: 'rahmenKeineRechte' },
  { id: 'kuerbis', name: 'Kürbis im Stream', price: 4.9, dur: 6, chat: 'rahmenKuerbis', nurEigen: true },
];

// ---------------------------------------------------------------------------
// „You had 5 Jobs“ – pro Fahrt fünf kleine Aufgaben. Geld gibt es dafür nur, weil jemand im Chat genau das
// versprochen hat („Wenn {wenn}, spende ich …“). Strecken zählen Reisekilometer (Game.odometer); geladen wird in den
// Ladeparks an den Ausfahrten (REISE.md A5). sag: So liest das Sprachstudio den Job vor (fivejobs.js jobSatz).
export const JOB_TEMPLATES = [
  { id: 'left20', text: '20 Sekunden auf der freigeschalteten linken Spur', sag: 'Fahr 20 Sekunden auf der freigeschalteten linken Spur.', goal: 20, stat: 'leftLaneTime', wenn: 'du 20 Sekunden ganz links fährst' },
  { id: 'navi1', text: 'Ein Navi-Ziel erreichen', sag: 'Erreiche ein Navi-Ziel.', goal: 1, stat: 'naviReached', wenn: 'du ein Navi-Ziel erreichst' },
  { id: 'near3', text: '3× haarscharf überholen', sag: 'Überhole dreimal haarscharf.', goal: 3, stat: 'nearMisses', wenn: 'du dreimal haarscharf überholst' },
  { id: 'speed200', text: '200 km/h fahren', sag: 'Fahr einmal Tempo 200.', goal: 200, stat: 'maxSpeedKmh', wenn: 'du 200 km/h fährst' },
  { id: 'stop1', text: 'Einen Ladestopp einplanen', sag: 'Plane einen Ladestopp ein.', goal: 1, stat: 'stopsPlanned', wenn: 'du einen Ladestopp einplanst' },
  { id: 'clean40', text: '40 km ohne Blechschaden', sag: 'Fahr 40 Kilometer ohne Blechschaden.', goal: 40000, stat: 'cleanDistance', wenn: 'du 40 km ohne Blechschaden schaffst' },
  { id: 'changes25', text: '25 Navi-Gebote überstehen', sag: 'Überstehe 25 Navi-Gebote.', goal: 25, stat: 'naviChanges', wenn: 'du 25 Navi-Gebote überstehst' },
  { id: 'viewers1000', text: '1.000 Zuschauer erreichen', sag: 'Erreiche tausend Zuschauer.', goal: 1000, stat: 'maxViewers', wenn: 'hier 1.000 Partypeople zuschauen' },
  { id: 'park1', text: 'An der Ladesäule den Akku füllen', sag: 'Füll an der Ladesäule den Akku.', goal: 1, stat: 'parkCharges', wenn: 'du an der Ladesäule den Akku füllst' },
  { id: 'dist50', text: '50 km Strecke schaffen', sag: 'Schaffe 50 Kilometer Strecke.', goal: 50000, stat: 'distance', wenn: 'du 50 km weit kommst' },
  { id: 'blitzfrei', text: 'An einem Blitzer vorbei, ohne geblitzt zu werden', sag: 'Fahr an einem Blitzer vorbei, ohne geblitzt zu werden.', goal: 1, stat: 'blitzerClean', wenn: 'du brav am Blitzer vorbeikommst' },
  { id: 'rain8', text: '8 km bei Regen oder Schneefall fahren', sag: 'Fahr acht Kilometer bei Regen oder Schneefall.', goal: 8000, stat: 'rainDistance', wenn: 'du 8 km bei Regen oder Schneefall durchhältst' }, // (liegt der Schnee nur, zählt es nicht, #680)
];

// Reise: OMIs Akku-Warnungen nennen einen Ladeplatz mit Entfernung (akku.js journeyBattery: ein Ladepark oder die
// Ladesäule eines Orts, „Ladesäule in …“); Taste L oder der Knopf „Ladestopp einplanen“ machen ihn zum Zwischenziel.
// Dort parkt der Wagen an der freien Säule ein und lädt im Zeitraffer voll (Akku.start, xxl/charge.js STOP). {pct}
// Prozent, {park} Name, {wo} „in 39 Kilometern“ oder „an der nächsten Ausfahrt“ (akku.js wo).
/**
 * So schnell sinkt der Akku, gemessen am ursprünglichen Verbrauch (Player.update: Stream-Technik und Fahren; REISE_AKKU
 * perM rechnet damit): halb so schnell (Besitzer, 27.11.2026: „etwa 50 % langsamer sinken“).
 */
export const AKKU_TEMPO = 0.5;

export const REISE_AKKU = {
  warn: [25, 10], // Prozent: OMI warnt, und noch einmal, wenn es knapp wird
  early: 70, // darunter warnt sie früher, sobald der nächste Park der letzte in Reichweite ist
  // … „der letzte“: Dahinter trägt keine Lademöglichkeit weiter, die mindestens past Reisekilometer hinter ihm liegt
  // (in jedem Ort steht eine Ladesäule – die nächsten paar Kilometer verlängern die Fahrt kaum); gesucht wird unter
  // den look nächsten Halten
  past: 15,
  look: 8,
  reserve: 0.85, // so viel des Akkus gilt als sicher nutzbar
  angebot: 20, // so viele Sekunden, nachdem OMI zu fragen begann („Einplanen?“), nimmt Taste L genau diesen Ladeplatz
  satz: 8, // so viele Sekunden dauert OMIs Satz samt dem Griff zur Taste: Was bis dahin vorbei ist, nennt sie nicht
  // Prozent je Meter Straße, bis measure Meter davon seit dem Laden gemessen sind (Player.update vor AKKU_TEMPO: auf der
  // Autobahn bei 38 m/s rund 0,0052; echte Straße mischt Rampen und Zubringer um 0,006 mit Orten um 0,0086 – gemessen
  // 0,0053 bis 0,0061 samt dem Halt am Brunnen; mal AKKU_TEMPO)
  perM: { open: 0.0052 * AKKU_TEMPO, real: 0.0065 * AKKU_TEMPO },
  measure: 1500,
  low: 'Akku {pct} Prozent. Nächster Ladestopp: {park}, {wo}. Einplanen?',
  last: 'Akku {pct} Prozent. {park} {wo} liegt noch in Reichweite. Ladestopp einplanen?',
  veryLow: 'Akku nur noch {pct} Prozent! {park} {wo}. Bitte dort laden.',
  planned: 'Akku {pct} Prozent. Der Ladestopp ist eingeplant: {park}, {wo}.',
  none: 'Akku {pct} Prozent, und keine Ladesäule auf dem Weg. Bitte sparsam fahren.',
  set: 'Ladestopp eingeplant: {park}, {wo}.',
  cancel: 'Ladestopp gestrichen.',
  noPark: 'Keine Ladesäule auf dem Weg.',
  missed: 'Ladestopp verpasst.',
  tooFar: '{park} ist auf dem neuen Weg zu weit.',
  tooFarNow: '{park} ist jetzt zu weit für den Akku.',
  // … und dazu, wenn sie gleich danach einen anderen Ladeplatz nennt (akku.js ohnePlan)
  suche: 'Ich suche die nächste Ladesäule.',
  sucheNah: 'Ich suche eine nähere Ladesäule.',
  start: 'Ladestopp: {park}. Ich lade den Akku voll.',
};

// ---------------------------------------------------------------------------
// Shop (bezahlt wird mit den Stream-Einnahmen)
// Preisvergleich mit Einbau und Quellen vom 24.12.2026 unter https://github.com/Origamihase/racer/issues/305#issuecomment-8048226623
export const SHOP = [
  {
    id: 'boost', icon: '⚡', name: 'Beschleunigungs-Boost', cat: 'Leistung', prices: [1800, 2500, 4200],
    desc: 'Over-the-Air-Update für mehr Bums. Zieht los wie der Chat bei einer Ortsspende.',
    effect: (l) => `Beschleunigung +${l * 20}\u00a0%`,
  },
  {
    id: 'vmax', icon: '🏁', name: 'Tempo-Freischaltung', cat: 'Leistung', prices: [1400, 2800, 4800],
    desc: 'Hebt die Software-Drossel auf. Stufe 3 ist der Performance-Modus.',
    effect: (l) => `Höchstgeschwindigkeit ${[200, 215, 233, 261][l]} km/h`,
  },
  {
    id: 'akku', icon: '🔋', name: 'Akku-Puffer', cat: 'Akku', prices: [1800, 2500, 3200],
    desc: 'Mehr nutzbare kWh. Offiziell bleibt es natürlich beim 75-kWh-Akku.',
    effect: (l) => `${75 + l * 4} kWh nutzbar`,
  },
  {
    id: 'encoder', icon: '📡', name: 'Stream-Technik-Update', cat: 'Akku', prices: [850, 1650, 3300],
    desc: 'Alle Handynetze werden effizienter gebündelt. Die Technik im Kofferraum frisst weniger Strom.',
    effect: (l) => `Stromverbrauch der Stream-Technik −${l * 15}\u00a0%`,
  },
  {
    // „Der Boden ist Lava“: Durchsage-Dauerbrenner seit 2018 (Wissensarchiv running-gags.md). Wirkt in steering.js
    // (Haftgrenze, Querfahrt, Nässe) – auch beim schnellen Spurwechsel und später beim Zittern an der Haftgrenze
    id: 'reifen', icon: '🛞', name: 'Sportreifen', cat: 'Fahrwerk', prices: [1000, 1650],
    desc: 'Vier Sportreifen mit Montage für mehr Grip, auch bei Regen. Der Boden ist Lava? Die Reifen kleben trotzdem.',
    effect: (l) => `Haftung +${l * 12}\u00a0%, Spurwechsel +${l * 12}\u00a0%, besserer Nassgrip`,
  },
  {
    // wirkt in src/game/chassis.js (Wanken, Nicken, Kopf, Kameras: straffer und schneller ruhig) und steering.js
    // (Kurvendrift). „Ich wusste, dass das eskaliert“: Adams Catchphrase seit 2017 (Wissensarchiv running-gags.md)
    id: 'fahrwerk', icon: '🛠️', name: 'Sportfahrwerk', cat: 'Fahrwerk', prices: [2950, 4950],
    desc: 'Straffere Dämpfer mit Einbau und Achsvermessung. Stufe 2 bringt dickere Stabis mit. Ich wusste, dass das eskaliert – diesmal nicht.',
    effect: (l) => `Wanken und Nicken −${[0, 18, 32][l]}\u00a0%, schneller ruhig, Kurvendrift −${Math.round((1 - 1 / (1 + 0.2 * l)) * 100)}\u00a0%`,
  },
  {
    // wirkt in src/game/player.js (BRAKES, brakeDecel, PEDAL.brakePer): mehr Verzögerung, bei Nässe weniger Verlust,
    // das Tasten-Pedal spricht schneller an, das ABS rattert sanfter. „Spielstopp!“: Adams Ausruf ab 2025, wenn etwas
    // aus dem Ruder läuft (Wissensarchiv running-gags.md)
    id: 'bremse', icon: '🛑', name: 'Sportbremsen', cat: 'Fahrwerk', prices: [3250, 5500],
    desc: 'Größere Scheiben und griffigere Beläge mit Einbau. Spielstopp! Der Wagen steht früher, auch wenn die Straße nass ist.',
    effect: (l) => `Bremse spricht ${l * 18}\u00a0% schneller an, ABS sanfter, Bremsweg −${Math.round((1 - 1 / (1 + 0.08 * l)) * 100)}\u00a0%, bei Nässe −${Math.round((1 - 0.82 / ((1 + 0.08 * l) * (1 - 0.18 * (1 - 0.25 * l)))) * 100)}\u00a0%`,
  },
  {
    id: 'polster', icon: '🧸', name: 'Plüsch-Polster', cat: 'Fahrwerk', prices: [1200, 2450],
    desc: 'Rundum-Polsterung aus original Mini-Adam-Plüsch. Steckt einen Rempler mehr weg.',
    effect: (l) => `${3 + l} Karosserie-Punkte`,
  },
  {
    id: 'wischer', icon: '🌧️', name: 'Wischer-Firmware (Beta)', cat: 'Sicht', prices: [250, 750, 1500],
    desc: 'Der automatische Wischer wischt jetzt manchmal. Manchmal. Zucken bleibt Kult.',
    effect: (l) => ['Version 0.1 Beta: zuckt nur', 'Version 11.1 Beta: wischt ab und zu', 'Version 11.2 Beta: wischt öfter', 'Version 12 (immer noch Beta)'][l],
  },
  {
    id: 'radar', icon: '📟', name: 'Radarwarner', cat: 'Spaß', prices: [250],
    desc: 'Ein Kästchen fürs Armaturenbrett. Es piept, und OMI sagt jeden Blitzer an, bevor es blitzt. Ohne ihn bleibt es beim Überraschungsfoto.',
    effect: () => 'OMI warnt vor jedem Blitzer',
  },
  {
    id: 'starlink', icon: '🛰️', name: 'Satelliten-Schüssel', cat: 'Spaß', prices: [1500],
    desc: 'Schüssel und 5G-Router mit Montage. Wie beim ersten IRL-Stream über Satellit gibt es keine Funklöcher mehr.',
    effect: () => 'Keine Funklöcher, +25\u00a0% Zuschauer, +20\u00a0% Spenden',
  },
  {
    id: 'linksspur', icon: '⬅️', name: 'Linke-Spur-Sammelaktion', cat: 'Spaß', prices: [900, 1800],
    desc: 'Die Community sammelt fleißiger: Die linke Spur bleibt länger offen und wird schneller wieder freigeschaltet.',
    effect: (l) => `Linke Spur ${60 + l * 10}\u00a0s offen, Pause danach ${l * 30}\u00a0% kürzer`,
  },
  {
    // die Brause aus dem Stream (eine ausgedachte Marke, GAGS.code): nur mit Code ADAM, 10 % günstiger (shopPrice);
    // wirkt in akku.js: der Schub nach dem Ladestopp hält länger (die Brause ist zuckerfrei, Eigentümer 24.11.2026)
    id: 'brause', icon: '🥤', name: 'Plüschbrause-Kiste', cat: 'Spaß', prices: [190], code: { name: 'ADAM', off: 10 },
    desc: 'Eine Kiste zuckerfreie Plüschbrause für den Kofferraum: Nach dem Ladestopp hält der Schub länger. Nur mit Code ADAM!',
    effect: () => 'Schub nach dem Ladestopp 10 statt 6\u00a0s',
  },
  {
    id: 'elsa', icon: '👑', name: 'Wackel-Elsa', cat: 'Deko', prices: [120],
    desc: 'Das Spirit-Animal von SkylineTV LIVE als Wackelfigur fürs Armaturenbrett: die blaue Plüsch-Elsa mit Krönchen und Schärpe.',
    effect: () => 'Wackelt bei jeder Kurve mit',
  },
  {
    id: 'weste', icon: '🦺', name: 'Warnweste', cat: 'Deko', prices: [90],
    desc: 'Für Mini Adam. Bringt nichts, sieht aber sehr professionell aus.',
    effect: () => 'Sichtbar auf der Facecam und in der Startszene',
  },
  {
    id: 'konfetti', icon: '🎉', name: 'Konfetti-Kanone', cat: 'Deko', prices: [200],
    desc: 'Knallt bei jedem erreichten Ziel. Ein paar Schnipsel kleben danach an der Scheibe – wie 2022.',
    effect: () => 'Konfetti bei Navi-Zielen',
  },
  // die Sammlung (data-sammlung.js): je ein Stück, Preis von damals mal tausend; der Shop zeigt sie in der Vitrine
  ...SAMMLUNG.map((s) => ({ id: s.id, icon: s.icon, name: s.name, cat: 'Sammlung', prices: [sammlerwert(s)], desc: s.desc, effect: () => SAMMLUNG_TEXT.effect(s), sammel: s })),
];

export const UPGRADE_LIMITS = Object.fromEntries(SHOP.map((s) => [s.id, s.prices.length]));
/**
 * Die gekauften Stufen, wie das Spiel sie anwendet: je Artikel höchstens seine letzte (Audit 11 R7-M2, 19.12.2026).
 * Kaufen zwei Tabs dieselbe letzte Stufe, bevor einer vom anderen weiß, steht eine mehr im Spielstand (tools/PRUEFEN.md,
 * Grenze der Zeile „Ein Tab schreibt über einen Stand, den er noch nicht kennt“) – die Tabellen der Wirkungen enden bei
 * der letzten: Die Wischer-Firmware fiel auf „wischt nie“ zurück, die linke Spur ging fast ohne Pause wieder auf.
 * Andere Schlüssel (das erstattete Megafon, ein neuerer Stand des Spiels) bleiben, wie sie sind.
 */
export const upgradeStufen = (up) =>
  Object.fromEntries(Object.entries(up || {}).map(([id, l]) => [id, id in UPGRADE_LIMITS ? Math.min(l, UPGRADE_LIMITS[id]) : l]));
/** Preis eines Shop-Artikels auf Stufe lvl – mit Rabattcode (it.code: „Code ADAM −10 %“) auf den Cent gerundet. */
export function shopPrice(it, lvl) {
  const p = it.prices[lvl];
  return it.code ? Math.round(p * (100 - it.code.off)) / 100 : p;
}
/**
 * Im Minus wird nichts gekauft (Besitzer, 25.11.2026: „Dann kann man nichts mehr im Shop kaufen, aber trotzdem noch
 * spielen und auch laden.“): Steht das Guthaben unter null, ist der Shop zu – bis spätere Streams es wieder ins Plus
 * bringen. Spielen und Laden fragen nie danach.
 */
export const SHOP_LOCK = '🔒 Guthaben im Minus: erst wieder ins Plus fahren, dann geht der Shop wieder auf.';
export const shopLocked = (wallet) => wallet < 0;
/** Reicht das Guthaben für einen Kauf zum Preis price? Nie im Minus, nie unter dem Preis. */
export const canBuy = (wallet, price) => !shopLocked(wallet) && wallet >= price;
// Das Megafon ist kein Shop-Artikel mehr (save.js refundMegafon): Titel und Shop sagen es dem, der es gekauft hatte
/** Titel nach einem Stream, der ohne Abspann endete (Seite zu, Absturz): was er gebracht hat (save.js settlePending). */
export const STREAM_GEBUCHT = (km, euro, minus) =>
  minus
    ? `📼 Voriger Stream ohne Abspann gebucht: ${km}, −${euro} vom Guthaben.`
    : `📼 Voriger Stream ohne Abspann gebucht: ${km}, +${euro} im Guthaben.`;
export const MEGAFON_ERSTATTET = (euro) => `📢 Das Megafon gehört jetzt zur Ausstattung – deine ${euro} sind zurück im Guthaben.`;
/**
 * Der Spielstand ließ sich nicht lesen (save.js saveRescued): Das Spiel beginnt neu, die Kopie liegt im Browser unter
 * key – oder ließ sich nicht sichern (key null, Speicher voll; Audit 11, Befund B6).
 */
export const SPIELSTAND_GESICHERT = (key) =>
  key
    ? `⚠️ Dein Spielstand ließ sich nicht lesen. Das Spiel beginnt neu, eine Kopie des alten liegt im Browser unter „${key}“.`
    : '⚠️ Dein Spielstand ließ sich nicht lesen. Das Spiel beginnt neu – eine Kopie ließ sich nicht sichern, der Speicher des Browsers ist voll.';
/**
 * Speichern scheitert (src/ui/speicherhinweis.js; Audit 11, Befund B1): In den Menüs eine Zeile mit ⓘ dahinter, am
 * Desktop in der Fahrt unten rechts am Rand, auf Handy und Tablet in der Fahrt kurz als Hinweis oben (der Eigentümer,
 * 19.12.2026: „Menüs fest, Fahrt kurz als Toast“).
 */
export const SPIELSTAND_NICHT_GESPEICHERT = '⚠️ Spielstand wird nicht gespeichert – der Speicher des Browsers ist voll oder gesperrt.';
/**
 * Derselbe Satz kurz, für den Hinweis oben in der Fahrt auf Touch: nicht länger als der längste Hinweis, den die Prüfung
 * der freien Sicht misst (tools/sicht-check.js „der längste Hinweis des Spiels“; tools/menues-test.mjs prüft es) – so
 * bleibt er oben im Streifen, auch auf kleinen Handys.
 */
export const SPIELSTAND_NICHT_GESPEICHERT_KURZ = '⚠️ Spielstand wird nicht gespeichert – Speicher voll/gesperrt';
/**
 * Was das ⓘ hinter der Zeile erklärt (der Eigentümer, 19.12.2026: „Stelle in den Menüs auch ein kleines Infosymbol
 * hinter der Meldung. Wenn man darauf klickt, soll dieser Fehler erklärt werden.“). Jeder Satz hält sich an den Code:
 * localStorage nimmt den Spielstand nicht (save.js storeSave – vorher weichen die Bilder des Albums); src/main/tabs.js
 * store versucht es bei jedem Schreibvorgang wieder, interim während der Fahrt alle 15 s Spielzeit (main.js
 * INTERIM_EVERY) und beim Verbergen und Verlassen der Seite, und schreibt dann alles nach, was die Seite seither
 * geändert hat. Die Website-Daten einer Herkunft löscht der Browser nur alle zusammen – darum die Warnung im letzten Satz.
 */
export const SPEICHER_ERKLAERUNG = {
  titel: 'Warum wird nicht gespeichert?',
  absaetze: [
    ['Was ist passiert?', 'Der Browser nimmt keinen Spielstand an: Sein Speicher für origamihase.github.io ist voll (alle Seiten unter dieser Adresse teilen ihn) oder gesperrt, etwa in manchen privaten Fenstern oder wenn Website-Daten blockiert sind.'],
    ['Was heißt das?', 'Was seit dem letzten Speichern dazukam, gibt es nur in diesem Tab – nach Neuladen oder Schließen wäre es fort. Das Spiel versucht es weiter (beim Fahren alle 15 Sekunden, sonst bei jeder Änderung und beim Verlassen der Seite) und speichert alles nach, sobald es klappt; dann verschwindet diese Zeile.'],
    ['Was hilft?', 'Den Tab offen lassen. Website-Daten für diese Seite erlauben; statt eines privaten Fensters künftig ein normales nehmen. Ist der Speicher voll: Daten anderer Seiten unter origamihase.github.io auf diesen Seiten löschen. Wer in den Einstellungen des Browsers die Website-Daten von origamihase.github.io löscht, löscht auch diesen Spielstand.'],
  ],
};

// Abspann-Crew
/**
 * Die Leute des Streams (nur auf der Reise; ausgedachte Namen, immer freundlich, keine Zitate echter Menschen, game.js
 * updateCrew). Minuten, wo nicht anders gesagt.
 * - König Knolli und Scarbex raiden je höchstens einmal (game/grosse.js): der erste nach raid.first, der zweite nach
 *   raid.every weiteren Minuten, mit raid.n (zufällig dazwischen) Leuten – König Knolli bringt mindestens das Zehnfache des Streams
 *   mit (Besitzer, 17.12.2026), Scarbex ebenso (22.12.) –, die mit raid.fade Sekunden Zeitkonstante wieder gehen; Nora
 *   sagt es an, er grüßt, seine Leute schreiben. Danach jubelt er alle knolliEvery Minuten mit cheer Euro oder spendet
 *   gift Euro.
 * - Dazwischen raiden die kleinen Streamer (game/kleine.js): zuerst nach klein.first, dann alle klein.every Minuten, mit
 *   klein.n Leuten (meist wenigen: schief). Jedes Mal kommt ein anderer Kanal. Der Chat antwortet in antwort der Fälle.
 *   Wer von ihnen in diesem Stream die meisten mitbrachte, mindestens pokal, bekommt im Abspann den Pokal (ui/menus.js).
 *   Zu einem großen Raid halten sie abstand Sekunden Abstand,
 *   davor wie danach; passt es gerade nicht, versuchen sie es alle warten Sekunden wieder.
 *   (Der Eigentümer, 23.12.2026: „Mach die Raids der großen Streamer seltener und die Raids der kleinen Streamer öfter“.
 *   Bis dahin raideten nur die beiden großen, alle 18 bis 28 Minuten. Gemessen mit 36 Streams zu einer Stunde: 1,0 statt
 *   2,8 große Raids und 8,3 kleine, die Einnahmen bleiben gleich)
 * - Die Mods (Abzeichen MOD) schreiben alle modEvery Minuten eine kurze freundliche Zeile.
 * - Nils oder DomZe erinnern alle discordEvery Minuten an den Discord.
 * - Nach jedem Funkloch meldet einer von back nach backAfter Sekunden (nach Nora), dass der Stream wieder läuft.
 * - „❤“ schickt alle heart Minuten ein Herz, still – niemand antwortet.
 * - Das Münchner Herz (der Besitzer, 08.12.2026, Idee 18 aus dem Wissensarchiv): Steht München im Navi, schreibt „❤“
 *   einmal je Stream herzMuenchen, herzAfter Sekunden nach der Navi-Durchsage. Wer es weiß, versteht es: Verena erzählt
 *   auf ihrem Twitch-Kanal von „unserem Date, was gar kein Date war“ in einer Münchner Hotellobby
 *   (https://www.twitch.tv/videos/2906839726 ab 1:10:44); Kennenlernen und erster Kuss dürfen ins Spiel (Besitzer, 02.12.).
 * - Das Live-Herz (der Besitzer, 19.12.2026): Ist Verena gerade selbst auf Twitch live (https://www.twitch.tv/verena,
 *   gefragt nur in ruhigen Momenten, src/verena.js), schreibt ein Zuschauer einmal je Stream verenaLive (Wortlaut vom
 *   Besitzer, 19.12.), frühestens verenaAb Sekunden nach dem Start; der rote Punkt ist Twitchs Live-Zeichen.
 */
export const CREW = {
  knolli: 'König Knolli',
  scarbex: 'Scarbex',
  raid: { first: [12, 25], every: [45, 70], n: [20000, 50000], fade: 480 },
  klein: { first: [2.5, 6], every: [5, 9], n: [8, 150], schief: 2.6, pokal: 100, abstand: 60, warten: 8, antwort: 0.6, zeichen: '🎥' },
  knolliEvery: [6, 11], cheer: [1, 5], gift: [2, 10],
  mods: ['Nils', 'Walte', 'AchPünktchen', 'Delta34st', 'Eismann077', 'Cptbalu1991', 'Kieskauer', 'Muyinnchen'],
  modEvery: [2.5, 5],
  discord: ['Nils', 'DomZe'], discordEvery: [9, 15],
  back: ['IceBonbon', 'Muyinnchen'], backAfter: 1.6,
  heart: '❤', heartEvery: [7, 14],
  herzMuenchen: 'Hotellobby? ❤', herzAfter: 7,
  verenaLive: '🔴 Oh, Verena ist gerade live ❤', verenaAb: 90,
};
export const CREW_LINES = {
  raid: 'Raid! {name} kommt mit {n} Partypeople vorbei. Willkommen!',
  knolliHallo: ['Hallo Mini Adam! Wir kommen zu Besuch 👑', 'Grüße aus dem Knolli-Land! 👑', 'Gute Fahrt euch allen! 👑'],
  raider: ['KNOLLI RAID 👑', 'Hallo zusammen! 👋', 'Wo fahren wir hin? 😄', 'Grüße vom Knolli-Stream', 'Schönes Auto!',
    'Ich bleib noch ein bisschen 👀', 'Knolli hat uns hergebracht 👑', 'Was kostet ein Navi-Ziel hier?'],
  knolliJubel: ['Weiter so, Mini Adam! 👑', 'Ich schau immer noch zu 👑', 'Starke Fahrt!', 'Grüße an den Chat 👑'],
  danke: ['Danke, König Knolli! 👑', 'Der König hat gesprochen 👑', 'Knolli ❤'],
  // Scarbex: Seine Leute kommen von der Radtour – auf dem Laufbandrad steht man, darum freut sich einer aufs Sitzen
  scarbexHallo: ['Hallo Mini Adam! Wir rollen mal bei dir vorbei 🚲', 'Klingeling! Grüße von der Radtour 🔔🚲', 'Gute Fahrt euch allen! Ihr habt ja sogar ein Dach 😄🚲'],
  scarbexLeute: ['SCARBEX RAID 🚲', 'Moin zusammen! 👋', 'Welcher Brunnen ist als Nächstes dran? ⛲', 'Grüße aus dem Scarbex-Chat 🚲',
    'Endlich mal sitzen beim Fahren 😂', 'Scarbex hat uns hergeklingelt 🔔', 'Ich stell nur schnell mein Rad ab 🚲', 'Ein Lenkrad! Wie modern 😄'],
  scarbexJubel: ['Kräftig in die Pedale, Mini Adam! 🚲', 'Ich roll immer noch mit 🚲', 'Starke Etappe! 🚲', 'Grüße an den Chat 🚲'],
  scarbexDanke: ['Danke, Scarbex! 🚲', 'Scarbex hat geklingelt, die Kasse auch 🔔', 'Scarbex ❤'],
  // Die kleinen Streamer (game/kleine.js), {n}: wie viele sie mitbringen. Die Ansage klingt wie die im Stream vom
  // 26.04.2026, „… mit 20 Leuten. Herzlich willkommen.“ (https://youtu.be/ilYym2LFz14?t=789). Die Grüße erzählen, was die
  // Bewerber für „Dein Superstream“ von sich erzählten – damit schenkte Adam im Frühjahr 2025 kleinen Streamern eine große
  // Produktion: Selbstgespräche, kein Star und keine Community (https://youtu.be/ACqVdhEDOm4?t=325 und ?t=384),
  // Streaming studiert, mehr Kühe als Einwohner, null Zuschauer, die Streamer-Spinne, der Twitch-Bordstein und das
  // Gras-Anfassen (https://youtu.be/4qq7M2erKg0?t=1747, ?t=1773, ?t=1795, ?t=1460, ?t=1909 und ?t=1938)
  kleinRaid: 'Raid von {name} mit {n} Partypeople. Herzlich willkommen!',
  kleinHallo: ['Hallo Mini Adam! Ich bring dir meine {n} Partypeople vorbei 👋', 'Feierabend bei mir! Meine {n} gucken jetzt bei euch weiter 👋',
    'Früher habe ich Selbstgespräche geführt, heute hören {n} zu 😄', 'Ich bin kein Star, also raide ich hier einfach mal rein 😄',
    'Ich habe Streaming studiert. Das sind meine {n} Mitstudierenden 🎓', 'Bei uns im Dorf leben mehr Kühe als Menschen. {n} gucken trotzdem zu 🐄',
    'Sonst streame ich pflichtbewusst für null Zuschauer, heute waren es {n} 🎉', 'Mich hat eine radioaktive Streamer-Spinne gebissen. Seitdem folgen mir {n} 🕷️',
    'Vom Twitch-Bordstein zu Skyline! Ich hab {n} Partypeople dabei 😎', 'Ich dachte, ich habe gar keine Community. Jetzt sind {n} mitgekommen ❤',
    'Ich war heute im echten Leben und hab Gras angefasst. {n} haben zugeguckt 🌱'],
  // (die Leute des kleinen Streamers. „Völlig unnötig große Produktion“: Adam im Trailer zu „Dein Superstream“,
  // https://youtu.be/JKtuxcQRuME?t=17; wer neben dem Streamer wohnt, hört die Selbstgespräche von oben ohnehin)
  kleinLeute: ['Hallo! Wir sind die {n} von {name} 👋', 'Grüße aus dem Chat von {name} 👋', 'Bei uns im Chat kennt jeder jeden. Und wer seid ihr alle? 😄',
    'So viele Partypeople auf einmal! 😳', 'Fährt hier wirklich ein Plüschmann? 😍', 'Klein, aber laut! Hallo zusammen 📣', 'Euer Chat ist aber schnell! 😳',
    '{name} hat gesagt, hier gibt es Brunnen ⛲', 'Eine „völlig unnötig große Produktion“ hier. Ich bleibe! 😍',
    'Ich wohne neben {name} und höre sonst alles durch die Wand 😂', 'Moment, der Chat bestimmt das Ziel? Ich bleibe hier 😍',
    'Stimmt es, dass ihr Brunnen anhupt? ⛲', 'Ich gehöre zu den {n} 😄', 'Ich folge euch jetzt auch ❤'],
  // (und Zuschauer von hier: „Dein Superstream“, https://youtu.be/JKtuxcQRuME?t=31 und https://youtu.be/mPaU8NPaKMs?t=66,
  // der Raid-Dank auf der Polaris 2025, https://youtu.be/0SByy30PVz0?t=438, die 15 Follower, aus denen in zwei Minuten
  // 3.200 wurden, https://clips.twitch.tv/AbstemiousBrightSalsifyTooSpicy-ohgRNX37LzSel7Vl, Buxtehude 2017,
  // https://youtu.be/xiTq20NvYaM?t=7157, die TwitchCon in Paris 2023, https://youtu.be/QhYdlDH7rKw?t=903, und die
  // Gamescom LAN, https://youtu.be/1icj1i8DIMk?t=1046)
  kleinChat: ['Willkommen, ihr {n}! Kleine Streamer unterstützen wir hier gern ❤', 'Adam: „Als Community konnten wir schon viele kleine Streamer unterstützen“ ❤',
    'Adam über kleine Streamer: „Leute, die das komplett aus Leidenschaft machen“ ❤', 'Adam: „Ich muss die Leute würdigen, die mich raiden.“ Also Applaus! 👏',
    'Adam schickte mal 6.500 Zuschauer zu einem kleinen Streamer: von 15 auf 3.200 Follower 🚀',
    'Adam hat mal einer kleinen Streamerin einen ganzen Profi-Stream spendiert 🎬❤', 'Auch hier fing es klein an: „Oh, wir sind 164 Partypeople.“ Buxtehude 2017 ❤',
    'TwitchCon Paris: „Wie viele Zuschauer hast du?“ – „Ein Zuschauer.“ Ihr seid schon {n}! 🎉', '„Einfach probieren und Spaß daran haben.“ Weiter so, {name}! 💪'],
  cheer: '{name} jubelt mit {betrag}! {zeichen}',
  mod: ['Bitte nett bleiben im Chat ❤', 'Willkommen an alle Neuen! 👋', 'Schön, dass ihr da seid!',
    'Wer neu ist: Navi-Gebote gibt es ab 10 €', 'Alle Links findet ihr im Panel unter dem Stream',
    '[heiter] Gute Stimmung hier heute 😊', 'Grüße an alle Zuschauer!', 'Denkt an eine Pause und ein Glas Wasser 💧',
    'Wer sagt, Mini Adam hätte verloren? „… liebe Regie, sofort bannen.“ 🔨😂',
    'Haten? „… es muss so subtil sein, weil sonst wird der Bannhammer geschwungen“ 🔨😂',
    '„Dann schwinge ich gleich den Bannhammer.“ Nur Spaß, ihr seid lieb ❤',
    'Bitte nicht schreien im Chat. „… wer schreibt denn auch in All Caps“ 😂',
    '„Oh, wenn einer Caps Lock benutzt hat …, dann meint er das wirklich ernst.“ 🔠😂',
    '„Jetzt trollen sogar die Moderatoren.“ Ich doch nicht 😇',
    '„Ich will gar kein Mod sein.“ – „Ja, bist du ja auch gar nicht. Es passt doch gut.“ 😂',
    'Kurz durchgewischt. „Ja, Leute, so sieht das bei den Mods immer aus.“ 🧹😂',
    'Bitte keine Links! „… dann wird der Bot euch kicken, weil ihr irgendwelche URLs spammt.“ 🤖',
    'Alles friedlich. „Hey du Hater, ich bann dich doch“, das brauche ich heute nicht 😊',
    'Der Bot ist „momentan noch ein bisschen schüchtern“, also grüße ich euch 👋',
    'Kaum schaue ich weg: „Ihr nutzt es aber auch eiskalt aus …“ 👀😂',
    '„… bei fünf hast du dein Zimmer aber sowas von aufgeräumt.“ Der Chat bitte auch 🧹',
    'Entbannung? „Es tut mir leid, Freundchen, aus der Nummer kommst du nicht mehr raus.“ 🔨😂',
  ],
  discord: ['Discord-Link ist im Panel', 'Discord-Link ist im Panel 😊', 'Kommt in den Discord – der Link ist im Panel'],
  back: ['Stream läuft wieder! 🎉', 'Wir sind wieder da!', 'Und weiter geht’s 🎉'],
};

export const ABSPANN_CREW = [
  ['Fahrer', 'Mini Adam'],
  ['Kamera', 'stationär'],
  ['Sprachstudio', 'Zehäffchen und IceBonbon'],
  ['Scheibenwischer', 'Auto-Wischer (Beta)'],
  ['Navigation', 'ferngesteuert vom Chat'],
];
/**
 * Abspann der Reise: die Leute des Streams, mit ausgedachten Berufen (nach ABSPANN_CREW, vor „Danke an“). Ein drittes
 * Feld 'wide' gibt einer langen Zeile die ganze Breite; sie steht darum am Schluss, damit das Raster keine Lücke hat.
 * {folgen}: die BrunnenTV-Folgen dieser Reise (Game.stats.brunnenTV, „1 Folge“, „3 Folgen“); ohne Folge fehlt die Zeile.
 */
export const ABSPANN_REISE = [
  ['Musik', 'Elti und IceBonbon'],
  ['Geek im Hintergrund', 'Arno Nühm'],
  ['Discord', 'Nils und DomZe'],
  ['Raid-Kommando', 'König Knolli und Scarbex'],
  ['Moderation', 'Nils, Walte, AchPünktchen, Delta34st, Eismann077, Cptbalu1991, Kieskauer und Muyinnchen', 'wide'],
  // aus Podcast und Presse (data-memes.js): der Titel seiner Biografie und der Sieg im Container 2024
  ['Biografie', '»13 SIM-Karten waren nicht genug«', 'wide'],
  ['Auszeichnung', 'Gewinner von »Großer Bruder«, König-Knolli-Edition', 'wide'],
  ['BrunnenTV', '{folgen} mit Herrn Schönnbrun', 'wide'],
];
/** Eine stille Zeile im Abspann der Reise, vor dem Dank (Stuttgarter Zeitung, 20.10.2026: mobile Streams seit 2013). */
export const SEIT_2013 = 'Live von überall, seit 2013.';
/** Ganz am Ende des Abspanns der Reise, allein und leise (Wortlaut des Eigentümers, unverändert). */
export const GEDENKEN = 'triazanonym (TriazNervensäge) und Pascal (pscldpr) – Behalten wir ewig in Gedanken wie seine historische Texte';
