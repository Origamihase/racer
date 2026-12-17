// Die feste Eröffnung von BrunnenTV (der Besitzer am 05.12.2026: „Bitte einbauen“): Auf dem Kanal BrunnenTV beginnt
// Adam 66 von 94 Folgen mit „Willkommen bei BrunnenTV“, in seinen Varianten („Ja, willkommen bei BrunnenTV“, „Herzlich
// willkommen bei BrunnenTV“, „Willkommen wieder bei BrunnenTV“, „Willkommen auf BrunnenTV“, „Na ja, willkommen bei
// BrunnenTV“), und ab August 2017 oft mit der Frage, auf die er selbst antwortet: „Was ist das für ein Brunnen? – Schöner
// Brunnen ist das“ (Mülheim, Gummersbach, Graz). Dazu „Was haben wir denn da?“ (St. Wendel 2021) und „Was haben wir
// hier?“ (Rattenberg 2022, sechsmal hintereinander). Quelle: wissensarchiv/brunnentv/befunde.md.
//
// So läuft es im Spiel (Game.brunnenMegafon): Mini Adam spricht durchs Megafon zuerst die Eröffnung, dann einen zweiten
// Satz – oft die Frage, sonst seinen Gruß an diesen Brunnen (brunnentexte.js), die Zeile einer Rubrik oder den Gag im
// Ausland. Sein Ruf „Schöner Brunnen!“ ist dann die Antwort, und der Chat ergänzt „Schöner Brunnen ist das!“.
// Eine Spezialfolge oder Sprachversion darf die Eröffnung ersetzen (tv.eroeffnung, z. B. „Willkommen auf FountainTV!“).
// Reine Daten (läuft unter Node).

/** Die Eröffnung, wie Adam sie sagte (die erste ist die häufigste und kommt am öftesten). */
export const EROEFFNUNG = [
  'Willkommen bei BrunnenTV!',
  'Willkommen bei BrunnenTV!',
  'Ja, willkommen bei BrunnenTV!',
  'Herzlich willkommen bei BrunnenTV!',
  'Willkommen wieder bei BrunnenTV!',
  'Willkommen auf BrunnenTV!',
  'Na ja, willkommen bei BrunnenTV.',
];

/**
 * Sein Ruf „Schöner Brunnen!“ kommt am Schluss der Folge (der Besitzer am 08.12.2026: „‚Schöner Brunnen‘ soll nicht
 * gleich am Anfang von BrunnenTV zu hören sein, sondern eher am Ende.“). Was Mini Adam vorher durchs Megafon sagt –
 * Eröffnung, zweiter Satz, Fazit –, nimmt ihn nicht vorweg: Sätze, auf die das passt, bleiben dort weg.
 */
export const RUF_FRUEH = /sch(ö|oe?)+ner\s+brunnen/i;

/** Die Frage nach dem Brunnen (der Ruf „Schöner Brunnen!“ beantwortet sie). */
export const FRAGE = ['Was ist das für ein Brunnen?', 'Was ist das für ein Brunnen?', 'Was haben wir denn da?', 'Was haben wir hier?'];

/** Wie oft der zweite Satz die Frage ist (sonst der Gruß an den Brunnen, wenn einer passt). */
export const FRAGE_ANTEIL = 0.5;

/** Was der Chat nach dem Ruf antwortet, wenn Mini Adam gefragt hat („Schöner Brunnen ist das“, Mülheim 2017). */
export const ANTWORT_CHAT = ['Schöner Brunnen ist das! ⛲', 'Schöner Brunnen ist das!', 'Was das für ein Brunnen ist? Ein schöner! 💦'];

/**
 * Die Kamera gehört nur auf den Brunnen (der Besitzer am 06.12.2026: „Das müssen wir im Spiel berücksichtigen“): So
 * erklärte Adam das Format am 16.11.2017 in Danzig dem polnischen Kameramann, auf gebrochenem Polnisch, bevor er am
 * Neptunbrunnen „BrunnenTV Polska“ machte – die Kamera bleibt die ganze Zeit auf dem Brunnen, Adam redet dazu
 * (wissensarchiv/youtube/befunde/paket-56.md, 3:13:00 und 3:15:35).
 * Im Spiel: Die Kamera am Fenster zeigt Mini Adam nur kurz, während er die Eröffnung spricht (höchstens kurz Sekunden
 * davon); danach schneidet sie auf den Brunnen (tv.schnitt, brunnentv.js schneide). Manchmal bleibt sie zu lange bei ihm: Dann ist sein zweiter Satz die
 * Regel (mega), und erst dann geht sie zum Brunnen; der Chat ruft sie mit (chat). In Polen ist das immer so
 * (spezialfolgen.js „BrunnenTV Polska“).
 */
export const KAMERA = {
  /** wie oft die Kamera zu lange bei Mini Adam bleibt (Folgen ohne Rubrik, Spezialfolge oder Zustand; der Besitzer am 06.12.2026: „Bitte nicht zu oft. Das war nicht Standard.“ – insgesamt etwa jede 40. Folge) */
  anteil: 0.05,
  mega: ['Nicht auf mich! Die Kamera gehört auf den Brunnen!', 'Die Kamera gehört nur auf den Brunnen!', 'Kamera auf den Brunnen, bitte!'],
  chat: ['KAMERA AUF DEN BRUNNEN 📷⛲', 'Die Kamera gehört auf den Brunnen! 📷', 'Nur auf den Brunnen! 😂', 'Der Kameramann lernt noch 😂'],
  /** so lange nach dem Beginn des Satzes schneidet die Kamera auf den Brunnen (nach „Die Kamera gehört …“) */
  nach: 1.2,
  /** so lange zeigt die Kamera ohne den Gag höchstens, wie er die Eröffnung spricht, dann den Brunnen (17.12.2026) */
  kurz: 1.4,
};
