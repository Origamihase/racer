// Die Großfamilie und ihr Hausmeister: was Lautsprecher, Hausmeister, OMI und der Chat dazu sagen. Wann: src/game/lafamila.js,
// der Markt: src/world/kit/lafamila.js, der Hausmeister und das Schild an der Straße: src/world/xxl/lafamila.js.
//
// Michael, 22.12.2026: „La Famila darf ich Spiel auch nicht fehlen. Check wieder das Wissensarchiv für weitere Infos.“ und
// „(Der Hausmeister von famila muss auch ins Spiel)“. Zum ersten Stream aus Gifhorn am 28.09.2017 wollte der Chat unbedingt
// in dieses Warenhaus („ihr wollt …, ihr kriegt …“), seitdem fragt Adam überall, ob es dort auch eins gibt: in Potsdam, in
// Wolfsburg, für Kapstadt, und in New York wollte er mit der Guthabenkarte bezahlen. Der Hausmeister kam heraus, nachdem
// Adam im Markt „lustigen Namen“ hatte ausrufen lassen, und verlangte etwas technisch Anspruchsvolles.
//
// Er ist eine Privatperson: Er hat hier keinen Namen, alles bleibt freundlich, und nichts erzählt, was danach kam. Wie
// der echte Markt heißt, steht in keinem Spieltext, auch nicht in einem Zitat. „La Famila“ war dem Eigentümer noch zu nah dran,
// seit dem 28.12.2026 heißt er „Die Großfamilie“ („Die Großfamilie ist besser :)“). Außerhalb von Gifhorn steht „Supermarkt“ dabei,
// sonst denkt man an Verwandte, und wo die Polizei spricht oder jemand eskaliert, heißt es „der überdachte Parkplatz“.
//
// t: die Zeile, z: ein Gespräch, jede Zeile von jemand anderem · q: der Beleg, in derselben Schreibweise wie in
// src/data-aufschriften.js · {ort}, {km}: der Ort, in dem der Wagen gerade ist, und wie weit es bis Gifhorn ist (Luftlinie) ·
// {name}, {betrag}, {taste}: wer wie viel spendet, die Hupe. In „…“ steht nur, was Adam wirklich gesagt hat, oder der eine
// Satz des Hausmeisters, wie Adam ihn erzählt.
// Prüfstand: tools/lafamila-test.mjs.

/** So heißen die Sprecher über ihren Untertiteln. */
export const SPRECHER = { ausruf: 'Lautsprecher der Großfamilie', mann: 'Der Hausmeister der Großfamilie' };

export const LAFAMILA_TEXT = {
  /**
   * Der Lautsprecher auf dem Dach, kurz bevor der Wagen da ist, und was der Chat zu diesem Namen sagt. Der erste kommt
   * zuerst: Er heißt wie das, was gleich gelöscht wird.
   */
  ausruf: [
    // „ich war vorher halt im Supermarkt, hab da noch ein bisschen rumgetrollt, hab da halt lustigen Namen … ausrufen lassen“
    { t: 'Herr Fred Quenz, bitte zur Information. Herr Fred Quenz, bitte.', chat: ['Fred Quenz 😂😂😂', 'HERR FRED QUENZ BITTE 📢'], q: 'ptA5QyqOMfQ?t=7648' },
    // am 06.02.2022 stand der Kaugummiautomat gleich neben dem Parkplatz
    { t: 'Herr Ingo Wer, Ihre Kaugummis warten an der Kasse.', chat: ['Ingo Wer 😂😂😂', 'Kaugummis! Der Automat steht doch gleich hier 🍬'], q: 'ptA5QyqOMfQ?t=7648 wiki:06.02.2022_Tesla-Navi_ferngesteuert' },
  ],
  /** … und ein zweiter ahnt, wer dahintersteckt. */
  wer: [
    { t: 'Wer lässt denn da Namen ausrufen? 😇', q: 'ptA5QyqOMfQ?t=7648' },
    { t: 'Das war bestimmt wieder Mini Adam 😂', q: 'ptA5QyqOMfQ?t=7648' },
  ],

  /** Der Hausmeister: „der legendäre Satz“, wie Adam ihn im Podcast erzählt. */
  ruf: { t: 'Sofort die Kamera aus! Sie löschen jetzt alle Frequenzen!', q: 'ptA5QyqOMfQ?t=7648' },
  /** Einer erkennt ihn sofort. */
  da: [
    { t: 'DER HAUSMEISTER! 😱', q: 'ptA5QyqOMfQ?t=7648' },
    { t: 'Da ist er! Der Hausmeister! 📡😂', q: 'ptA5QyqOMfQ?t=7648' },
  ],
  /** Das steht so lange im Chat-Feld. */
  anzeige: 'Der Hausmeister löscht gerade alle Frequenzen …',
  /** OMI, wenn alles wieder da ist. */
  omi: [
    // „Kompromiss: Deaktivieren wir bestimmte Frequenzbänder“
    { t: 'Kompromiss mit dem Hausmeister: Wir löschen nur bestimmte Frequenzbänder.', q: 'ptA5QyqOMfQ?t=7699' },
    // „Dem Frieden zuliebe die komplette Speicherkarte formatiert“
    { t: 'Dem Frieden zuliebe habe ich eine Speicherkarte formatiert. Der Stream läuft wieder.', q: 'aVsY4G8am8Q?t=388' },
    // „ich war wirklich kurz davor, das komplette UKW-Radio“ auszubauen
    { t: 'Alle Frequenzen gelöscht, sogar das UKW-Radio. Ich hole sie jetzt zurück.', q: 'aVsY4G8am8Q?t=372' },
  ],
  /** Und der Chat. */
  danach: [
    // „er hat wirklich Frequenz gebrüllt“
    { t: 'Er hat wirklich FREQUENZEN gebrüllt 😂', q: 'aVsY4G8am8Q?t=364' },
    { t: '„Sie löschen jetzt alle Frequenzen!“ Der legendäre Satz 📡😂', q: 'ptA5QyqOMfQ?t=7648' },
    // „Was ich natürlich jetzt als Informatiker erstmal als interessante Herausforderung ansah“
    { t: 'Als Informatiker eine „interessante Herausforderung“ 🤓', q: 'ptA5QyqOMfQ?t=7648' },
    { t: 'Kurz war sogar das UKW-Radio weg 📻', q: 'aVsY4G8am8Q?t=372' },
    // sein Gegenüber im Podcast: „Löschen Sie die Schwerkraft – ungefähr so in die Richtung, ne?“
    { t: 'Und als Nächstes löscht er die Schwerkraft 🪐', q: 'ptA5QyqOMfQ?t=7708' },
    { t: 'F. Wie Frequenz 📡', q: 'ptA5QyqOMfQ?t=7648' },
    { t: '„Dem Frieden zuliebe“ einmal alles gelöscht ✔️', q: 'aVsY4G8am8Q?t=388' },
  ],
  /** Danach winkt er, auch wenn der Wagen bald noch einmal vorbeikommt. */
  winkt: [
    { t: 'Guck mal, der Hausmeister winkt 👋', q: 'aVsY4G8am8Q?t=643' },
    { t: 'Frequenzen heute schon gelöscht, alles gut 👋', q: 'aVsY4G8am8Q?t=643' },
  ],

  /** Wer ihm hupt, gibt ihm fünf Sterne: So eine Bewertung blieb nach dem Stream vom 01.08.2019 stehen. */
  tipp: '⭐ Fünf Sterne für den Hausmeister: hupen ({taste})!',
  sterne: [
    { t: 'Der Hausmeister ist sehr nett ⭐⭐⭐⭐⭐', q: 'aVsY4G8am8Q?t=643' },
    { t: 'Fünf Sterne! Und die Bewertung bleibt stehen 😄', q: 'aVsY4G8am8Q?t=643' },
    { t: 'Sehr netter Hausmeister, gerne wieder ⭐⭐⭐⭐⭐', q: 'aVsY4G8am8Q?t=643' },
  ],
  zweck: 'Fünf Sterne für den Hausmeister',
  james: { t: '{name} gibt dem Hausmeister der Großfamilie fünf Sterne: {betrag}! ⭐⭐⭐⭐⭐', q: 'aVsY4G8am8Q?t=643' },

  /** Das Selfie (main/selfie.js): „Warte mal, ich muss ein Selfie machen, das geht nicht anders.“ */
  selfie: {
    titel: 'Selfie vor der Großfamilie', zeile: '„Das geht nicht anders.“', q: 'XsAC2aZgJEk?t=3163',
    chat: [
      { t: '„Warte mal, ich muss ein Selfie machen“ 🤳', q: 'XsAC2aZgJEk?t=3163' },
      { t: 'Selfie mit Hausmeister! 🤳😂', q: 'XsAC2aZgJEk?t=3163' },
      { t: 'Und im Hintergrund winkt er 😂👋', q: 'XsAC2aZgJEk?t=3163' },
    ],
  },

  /**
   * Unterwegs: der Lkw des Markts und der Transporter des Hausmeisters (Firmen in src/data-aufschriften.js). Fährt einer davon
   * vor Mini Adam, erkennt ihn der Chat. Beim Hausmeister heißt es: bloß nicht hupen.
   */
  wagen: {
    'Die Großfamilie': [
      { z: ['Da fährt die Großfamilie! 🛒', '„Krass, oder?“ 😂'], q: 'XsAC2aZgJEk?t=2870' },
      { z: ['Ein Lkw der Großfamilie! 🛒', '„Eigentlich müssen wir rein, aus Prinzip“ 😂'], q: 'XsAC2aZgJEk?t=411' },
      { z: ['Vor uns fährt die Großfamilie! 🛒', 'Hinterher! Wo der hinfährt, gibt es einen überdachten Parkplatz 😂'], q: 'XsAC2aZgJEk?t=2870' },
      // Wolfsburg, 2018, beim Kicken: „FC Bayern“ hatte Adam als FC dieses Warenhauses verstanden. „Schöne Mannschaft, gesponsert von …“
      { z: ['Da fährt der Sponsor vom FC Großfamilie! ⚽🛒', '„Schöne Mannschaft“ 😂'], q: '6d8w-vcrk18?t=13738' },
    ],
    'Der Hausmeister': [
      { z: ['Das ist der Hausmeister! 😱', 'Nicht hupen, sonst löscht er alle Frequenzen! 📡😂'], q: 'ptA5QyqOMfQ?t=7648' },
      { z: ['Achtung, vor uns fährt der Hausmeister! 📡', 'Leise! Wer hupt, ist schuld an den Frequenzen 😂'], q: 'ptA5QyqOMfQ?t=7648' },
      { z: ['Da vorne fährt der Hausmeister! 📡', 'Jetzt bloß nicht hupen, sonst löscht er uns das UKW-Radio 📻😂'], q: 'aVsY4G8am8Q?t=372' },
    ],
  },
  /** Dasselbe am Rand, damit jeder weiß, was er gerade nicht drücken soll. */
  warnung: '📡 Der Hausmeister der Großfamilie! Bloß nicht hupen ({taste})!',
  /**
   * Hupt es trotzdem, ruft er seinen Satz (ruf) auch von dort. wer: nur, wenn Mini Adam selbst gehupt hat ('adam') oder einer
   * aus dem Chat per Fernsteuerung ('chat').
   */
  gehupt: [
    { t: 'Du hast wirklich gehupt 😂📯', wer: 'adam', q: 'ptA5QyqOMfQ?t=7648' },
    { t: 'Das war der Chat! 😂📯', wer: 'chat', q: 'ptA5QyqOMfQ?t=7648' },
    { t: 'NICHT hupen, haben wir gesagt! 😂📡', q: 'ptA5QyqOMfQ?t=7648' },
    // auf Malta im Kreisverkehr: „Ja, ich überlege noch. Nicht hupen, ich überlege noch.“
    { t: '„Nicht hupen, ich überlege noch“ 😂📯', q: 'XuR-yL3Ily0?t=6096' },
  ],
  /** Hupt niemand, ist der Chat erleichtert, sobald der Transporter weg ist. */
  gerettet: [
    { t: 'Keiner hat gehupt. Alle Frequenzen sind noch da 📡😅', q: 'ptA5QyqOMfQ?t=7648' },
    { t: 'Nicht gehupt, UKW-Radio gerettet 📻😅', q: 'aVsY4G8am8Q?t=372' },
  ],

  /**
   * In anderen Orten fragt ab und zu einer nach der Großfamilie. ausser, nur: Ort (places[].key; ausser: wo der Chat ohnehin davon
   * erzählt, data-orte-chat.js) · bis: nur bis zu dieser Uhrzeit (Minuten ab Mitternacht), ab 8 Uhr.
   */
  frage: [
    // Potsdam, 2018: Adam fragt nach dem Markt, und sein Gegenüber versteht etwas anderes („Family meinst du, oder?“)
    { z: ['Habt ihr hier eine Großfamilie? 🛒', 'Meinst du Verwandte? 🤔', 'Nee, den Supermarkt! 😂'], ausser: 'Potsdam', q: 'f1jqNVUH5Co?t=3395' },
    // Wolfsburg, 2018, ein Passant: „Nö, in Gifhorn.“ Darauf Adam zu ihm:
    { z: ['Gibt es hier den Supermarkt Großfamilie? 🛒', 'Nö, in Gifhorn. Warum wollen da eigentlich alle hin?', '„Das ist eine lange Geschichte“ 😅'], ausser: 'Wolfsburg', q: '6d8w-vcrk18?t=4859' },
    // „was halt Kapstadt dringend braucht“
    { z: ['Was {ort} dringend braucht, ist der Supermarkt Großfamilie 🛒', 'Das hat Adam über Kapstadt auch schon gesagt 😂'], ausser: 'Kapstadt', q: 'UpscqyLN138?t=2375' },
    // New York, 2024, an der Kasse
    { z: ['Kann man hier mit der Guthabenkarte vom Supermarkt Großfamilie bezahlen? 💳', 'Hat Adam in New York auch gefragt. Dann nahm er die Kreditkarte 😂'], ausser: 'New York City', q: 'kXXd296H_pE?t=275' },
    // Gifhorn, 2017, ein Zuschauer: „lieber weiter und in … eskalieren“
    { z: ['Bis zum Supermarkt Großfamilie sind es nur {km} km Luftlinie 📏', 'Lieber weiter und auf dem Parkplatz eskalieren! 🛒'], q: 'XsAC2aZgJEk?t=1956' },
    // Gifhorn, 2017, Adam: „… hat bis 21 Uhr auf. Sehr gut“
    { z: ['Hat der Supermarkt Großfamilie eigentlich noch auf? 🕘', 'Bis 21 Uhr, steht groß dran 🛒'], bis: 1230, q: 'XsAC2aZgJEk?t=1959' },
    // „Ich habe mal aus Spaß … gepostet: Lass mal Usertreffen machen“, und es meldeten sich erstaunlich viele
    { z: ['Lass mal Usertreffen machen! Vor dem Supermarkt Großfamilie in Gifhorn 🛒', 'Ich wäre dabei! 🙋', 'Nee, lieber in NRW 😂'], q: '9gUbPeF9DaI?t=4363' },
    // Wolfsburg, 2018: „In Süddeutschland zum Beispiel, in Frankfurt“ kenne er keins
    { z: ['Gibt es in Frankfurt den Supermarkt Großfamilie?', 'Adam kennt hier keinen 😔', 'Dann ab nach Gifhorn! 🛒'], nur: 'Frankfurt am Main', q: '6d8w-vcrk18?t=4877' },
  ],
};
