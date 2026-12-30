// Sekunden je Prüfstand, aufgerundet aus GitHub-Job 159249609499. Der Katalog bestimmt nur
// die geschätzte Last. Die vollständige Liste liefert weiterhin das Verzeichnis tools/.
const kosten = [
  // Lauf 57 (#535, #536): neu dabei oder deutlich länger geworden, gemessen im Vorlauf
  'platzladen-orte 312 festtage 150 andenken 100 erlebnisse 100 landessprache 65 platzsicht 65 dorf 62',
  // gehende seit dem 30.12.2026 in drei Teilen (vorher 353 s, zuletzt um die Hälfte länger)
  'gehende 180 gehende2 175 gehende3 165',
  'startorte 346 journey 326 verkehrski 319 zielwahl 316 citykit-orte3 302',
  'citykit-orte1 292 citykit-orte2 291 citykit-orte4 289 memeslive 244 vorbau 228 kronen 218 steine 184',
  // #635: die bisherigen 356 s im Verhältnis der beiden Messungen (431 s und 275 s) aufteilen.
  'ortsbau-stuecke 245 ortsbau 139',
  'ansagen 184 map 165 schilderjagd 68 auftakt 154 baustellenschilder 285 dauerlauf 140 zwischenstopp 136',
  'autobau 135 fassaden 242 gluecksrad 125 menschen 123 stopp 123 geld 114 citykit 112',
  'streamgags 106 mitverkehr 100 standwagen 100 nahansicht 98 stadttiefe 94 xxl 93 spielspass 89',
  'koplanar 88 leine 83 lichtkarte 81 wiederholung 83 scheiben 73 schilder 73 brunnenhalt 73',
  'weihnachtsmarkt 72 vorderseiten 72 sprache 70 fernziel 69 laden2 67 brunnen 67 taktgeber 63',
  'brunnensicht 62 brunnenblick 60 fernverkehr 60 nachtlicht 59 reihen 59 tafelplatz 58 bausteine 54 raten 54',
  'wasser 53 flusskarte 53 ortsraten 52 schirm 52 burgen 52 grossstadt 52 lava 51',
  'testlauf5 50 heyomi 49 marktkauf 49 rubriken 48 wiper 48 durchsicht 47 wahrzeichenblick 46',
  'ortsbilder 43 ortschat 42 verkehr 42 leben 41 geaendert 40 prost 39 sperrflaechen 39',
  'gras 38 abspannzahlen 38 testlauf3 36 sternhimmel 35 fivejobs 35 ortsdurchsagen 35 stream-leck 35',
  'rasen 35 kleine 34 hymne 33 course 33 dach 33 fangboden 31 laden 31',
  'testlauf4 31 sendezeit 31 tempolimit 30 tesla 30 oberflaechen 29 twitchfunde 29 schattenflimmern 28',
  'hinweise 28 testlauf6 28 ereignis 27 modellbahn 26 winken2 25 serverfarm 25 ueberfahrten 24',
  'wertung 23 fernfahrt 23 alter 23 hintergrund 23 spielstand-ersetzt 23 chatstimmung 22 blumen 22',
  'taktleiter 21 fluss 21 linksverkehr 21 lafamila 20 radar 20 tafelsicht 20 automatenrede 19',
  'laub 19 veraltet 19 xxl-freigabe 18 fluesse 18 himmel 17 tabs 17 spezialfolgen 17',
  'rueckrufe 17 trip 17 wololo 17 grosse 16 modellstadt 16 menues 15 discordfans 15',
  'terminal 14 sicht 14 frau-eber 14 sammler 14 rueckwaerts 13 schoennbrun 13 album 12',
  'verena 12 bruecken 12 ladepreis 11 weiterfahrt 11 minus 11 zwischenstand 11 haeuser 11',
  'anschluss 10 shadermuster 10 sammlung 10 einzelne 10 kamera 10 mindestbrowser 10 steer 9',
  'musik 9 aufschriften 9 modellstadtchat 8 antworten 8 regeln 8 huegel 7 verhaftung 7',
  'brunnenzier 7 standstreifen 7 fehlerkasten 6 szenerie 6 zufall 6 tiere 6 kaugummi 6',
].join(' ').split(' ');
const zeiten = new Map();
for (let i = 0; i < kosten.length; i += 2) zeiten.set(kosten[i], Number(kosten[i + 1]));

export const sekunden = (name) => zeiten.get(name) ?? 5;

// Längste zuerst. Der nächste Prüfstand geht zum bisher am wenigsten beschäftigten Rechner.
// Alle Teile sehen dieselbe sortierte Eingabe, auch wenn ein neuer Prüfstand hinzugekommen ist.
export function aufteilen(liste, teil) {
  const match = /^([1-3])\/([23])$/.exec(teil);
  if (!match || match[1] > match[2]) throw new Error('Unbekannter Teil der Prüfstände: ' + teil);
  const gruppen = Array.from({ length: Number(match[2]) }, () => ({ namen: [], last: 0 }));
  for (const name of [...liste].sort((a, b) => sekunden(b) - sekunden(a))) {
    const frei = gruppen.reduce((a, b) => a.last <= b.last ? a : b);
    frei.namen.push(name);
    frei.last += sekunden(name);
  }
  return gruppen[Number(match[1]) - 1].namen;
}
