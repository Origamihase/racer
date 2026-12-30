// Sekunden je Prüfstand, gerundet. Der Katalog bestimmt nur die geschätzte Last. Die vollständige Liste liefert
// weiterhin das Verzeichnis tools/. Ausgeglichen aus allen neun Jobs von Lauf 52767097951 (30.12.2026): Die Rechner von
// GitHub sind verschieden schnell (0,8- bis 1,7-fach), deshalb zählt das Verhältnis der Prüfstände zueinander, nicht die Zeit eines Jobs.
const kosten = [
  'startorte 423 citykit-orte1 417 citykit-orte2 410 citykit-orte3 399 citykit-orte4 393 platzladen-orte 349 ortsbau-stuecke 318 zielwahl 301 vorbau 300',
  'journey 293 citykit 275 andenken 272 fassaden 268 leine 255 ortsbau 248 festtage 247 memeslive 242 koplanar 240 gehende2 238 brunnen 236 gehende 236',
  'gehende3 232 verkehrski 232 platzsicht 226 erlebnisse 216 erlebnisfluss 210 kronen 201 stadttiefe 182 baustellenschilder 171 tafelplatz 171',
  'brunnenhalt 169 ansagen 164 laden2 160 ortsbilder 160 standwagen 153 auftakt 147 map 144 haeuser 143 steine 142 scheiben 136 grossstadt 126',
  'wahrzeichenblick 126 zwischenstopp 120 weihnachtsschmuck 114 dauerlauf 113 wiederholung 113 durchsicht 110 schilder 110 stopp 105 geld 103',
  'schilderjagd 102 mitverkehr 97 bausteine 94 ladeviertel 93 streamgags 90 nachtlicht 89 marktkauf 86 xxl 86 raten 81 jahreszeit 80 lichtkarte 80',
  'autobau 77 nahansicht 77 spielspass 76 landessprache 74 weihnachtsmarkt 74 gluecksrad 73 brunnensicht 72 fernziel 72 menschen 72 vorderseiten 67',
  'sprache 62 taktgeber 60 rasen 59 vorstadt 59 dorf 56 reihen 56 schirm 56 wasser 56 ortsraten 54 lava 51 testlauf5 51 gegenverkehr 50 platzladen 50',
  'hymne 49 fernverkehr 47 rubriken 47 flusskarte 46 heyomi 46 laub 46 belag 45 stadtufer 45 steckbrief 45 chatstimmung 42 bausteinspeicher 40 gras 40',
  'platzseite 40 bergschnee 39 burgen 39 abspannzahlen 38 flur 38 wiper 38 tafelsicht 37 testlauf3 37 leben 36 sendezeit 34 sperrflaechen 34 geaendert 33',
  'platzrand 112 hausteile 40 ortsfarben 32 schneefall 10 brunnenankunft 9 terrassen 7',
  'fivejobs 32 sauf 32 spezialfolgen 32 verkehr 32 course 31 dach 31 weide 31 kleine 30 ortschat 30 prost 30 buendig 29 ortsdurchsagen 29 sternhimmel 29',
  'stream-leck 29 brunnengleich 28 tempolimit 28 hinweise 27 testlauf6 27 fangboden 26 tesla 26 dorfvoraus 25 ereignis 25 oberflaechen 25',
  'schattenflimmern 25 schoennbrun 25 twitchfunde 25 ansagelage 24 laden 24 modellstadt 24 schildleinwand 24 testlauf4 24 fernfahrt 23 sammler 23',
  'wertung 23 winken2 23 baumarten 22 platzzeit 22 automatenrede 21 durchsagenruhe 21 fernwechsel 21 serverfarm 21 ueberfahrten 20 hintergrund 19',
  'blumen 18 gegenden 18 oha 18 xxl-freigabe 18 himmel 17 modellbahn 17 radar 17 spielstand-ersetzt 17 alter 16 brunnenlauf 16 eddebevics 16',
  'taktleiter 16 discordfans 15 fluesse 15 fluss 15 lafamila 15 linksverkehr 15 rueckrufe 15 umland 15 freund 14 grosse 14 lautschrift 13 menues 13',
  'tabs 13 veraltet 13 wololo 13 zwischenstand 13 aussencafe 12 chatgedaechtnis 12 fanschirm 12 frau-eber 12 trip 12 gebotsbild 11 minus 11 orbit 11',
  'album 10 brunnenrohr 10 kamera 10 mindestbrowser 10 shadermuster 10 sicht 10 terminal 10 bruecken 9 ladepreis 9 rueckwaerts 9 wandflaechen 9',
  'berliner-sofa 8 formen 8 grazer-schirme 8 platzkatze 8 steer 8 verena 8 winterblumen 8 anschluss 7 aufschriften 7 brunnentexte 7 einzelne 7',
  'fehlerkasten 7 herbstwald 7 modellstadtchat 7 musik 7 sammlung 7 weiterfahrt 7 antworten 6 brunnenzier 6 huegel 6 kaugummi 6 regeln 6 wiesenflor 6',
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
