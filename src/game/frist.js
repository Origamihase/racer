// Was am Rand steht und nur jetzt gilt: Mit einer Frist geht ein Hinweis vor Gebote, Raids und Grüße, die warten können,
// und länger als seine Frist wartet er nicht (ui.js toast, letzter Wert). Dringendes (Art 'bad' und 'warn') braucht keine.
//
// (Code-Audit 11 R72-A1, 23.12.2026, gefunden vom Grafik-Thread an einer roten Klick-Probe: Alle stellten sich hinten an.
// Die Wette am Kaugummiautomaten gilt vier Sekunden; begann in dem Moment ein Bieter-Chaos, war sie vorbei, bevor sie am
// Rand stand. Über 54 Stunden simuliertes Spiel stand „Kaugummiautomat in 150 m rechts“ bis zu 7,6 Sekunden zu spät da,
// als es nur noch 46 m waren, und „Linke Spur freigeschaltet“ in 11 Fällen nie: Eine Spontan-Wette hielt den Platz zwölf
// Sekunden, und nach acht verfällt, was wartet.)

export const FRIST = {
  // die Antwort auf eine Taste oder die Hupe
  antwort: { frist: 3, sofort: true },
  // eine Entfernung („in 150 m“): Nach drei Sekunden sind es im Ort schon 40 m weniger
  weg: { frist: 3, sofort: true },
  // eine Taste oder die Hupe, die gerade etwas tut, und was erklärt, was gerade zu hören oder zu sehen ist
  jetzt: { frist: 6 },
  // was sich gerade geändert hat und eine Weile so bleibt: das Ziel steht fest, die linke Spur ist frei
  neu: { frist: 20 },
  // ein Angebot, das nach sek Sekunden verfällt: Es steht bis dahin da
  angebot: (sek) => ({ frist: sek, steht: true }),
};
