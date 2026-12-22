// Erlogene Berufsbezeichnungen für den Abspann: Wen Adam unterwegs traf, dem erzählte er gern etwas anderes, was er
// beruflich mache. Das Wiki führt eine Liste darüber, dazu kommen Stellen aus den Aufzeichnungen auf YouTube.
//
// job: so steht es im Abspann hinter „Mini Adam, “ · src: Tag und Ort des Streams, steht darunter · q: der Beleg, in
// derselben Schreibweise wie in src/data-aufschriften.js; ohne q steht er in der Liste des Wikis (WIKI_LISTE).
// Es fehlen mit Absicht: Marken, Kliniken und Gefängnis. Prüfstand: tools/spendentexte-test.mjs, Liste mit Links:
// plan/SPENDENTEXTE.md.
export const WIKI_LISTE = 'wiki:Liste_der_erlogenen_Berufsbezeichnungen_in_Streams';

export const BERUFE = [
  { job: 'Brownietester', src: '19.03.2020, Ersatzstream im Homeoffice' },
  { job: 'Briefmarkenautomatenbefüller', src: '26.03.2020, Ersatzstream im Homeoffice' },
  { job: 'Plumpsklo-Ingenieur', src: '20.09.2018, Münster' },
  { job: 'baut künstliche Maulwurfstunnel', src: '02.01.2020, Cuxhaven' },
  { job: 'macht die Gurken auf die Burger', src: '12.10.2017, Wüstenrot' },
  { job: 'Bildumdreher im Frankfurter Kunstmuseum', src: '05.03.2020, Werne' },
  // „Ich bin nämlich Hundeflüsterer von Beruf.“ Der Hund glaubte es nicht: „So ein bisschen ist ihm das noch suspekt, ne?“
  { job: 'Hundeflüsterer', src: '06.07.2017, Mittelfranken', q: 'YKOWUZebxEw?t=8766' },
  { job: 'Krokodilwächter im Frankfurter Zoo', src: '26.05.2019, Fulda' },
  { job: 'Münzentwerter auf dem Jahrmarkt', src: '23.01.2020, Mittelfranken' },
  // „Ich möchte diese blauen Handschuhe käuflich erwerben. Ich bin Handschuhvertreter und sehe eine Absatzmöglichkeit.“
  { job: 'Handschuhvertreter', src: '23.01.2017, Coburg', q: '9W-j7EIyuj4?t=3926' },
  { job: 'Qualitätssicherung für Schilder (prüft die Druckauflösung)', src: '30.03.2017, München' },
  { job: 'coacht in der Oper die Schauspieler, wie sie richtig weinen', src: '30.01.2020, Amman' },
  { job: 'wartet Schornsteine in Wolkenkratzern', src: '13.12.2019, Salzburg' },
  { job: 'teilt im Louvre die Sicherheitsschichten ein', src: '29.11.2018, Gifhorn' },
  // „Ich habe in meinem Business schon viele Teekocher gesehen, ich bin ja nur Teekochervertreiber, aber der sieht noch ganz gut aus.“
  { job: 'Teekochervertreiber', src: '30.11.2017, Lahnstein', q: 'Z273llf3ERk?t=1843' },
  { job: 'richtet WLAN in Flugzeugen ein', src: '25.07.2019, Karlsruhe' },
  { job: 'leert Mülleimer in Freibädern', src: '16.01.2020, Köln' },
  { job: 'schreibt die Algorithmen für die roten und orangenen Stau-Bereiche auf Navi-Karten', src: '23.05.2019, Freising' },
  { job: 'Blumenzüchter', src: '06.02.2020, Sylt' },
  // Zwei Wochen später, am 16.01.2020 in Köln, erzählte er, er habe gekündigt
  { job: 'baut alte Telefonzellen ab (zwei Wochen später gekündigt)', src: '02.01.2020, Cuxhaven' },
  // Wo jemand die Blumen der Gemeinde mit der Gießkanne goss: „Ich bin eigentlich Vertreter, und ich verkaufe Wassersprenganlagen“, zum Vorzugspreis von 899 Euro
  { job: 'Vertreter für Wassersprenganlagen', src: '06.07.2017, Mittelfranken', q: 'YKOWUZebxEw?t=4294' },
  { job: 'Teilchenbeschleuniger', src: '06.02.2021, Tesla-Navi ferngesteuert' },
  { job: 'Designer von Fäkaltanks für Züge', src: '20.12.2018, Timmendorfer Strand' },
  { job: 'macht statistische Modelle für die Endzeit der Benzintankstellen', src: '07.10.2022, Golfen im Park' },
  // „Bim Bam hat gesagt, wir sind die neuen Praktikanten für drei Wochen.“
  { job: 'der neue Praktikant, für drei Wochen', src: '09.11.2017, Köln', q: 'JntdW7LG-h4?t=12961' },
  { job: 'Synchronsprecher bei einer Arztserie', src: '08.11.2018, Siegen' },
  { job: 'Kabelwechsler auf Teneriffa', src: '27.02.2020, Rumia' },
  // Aus dem Podcast und diesmal fast wahr: mit 15 aufs Gewerbeamt, dann Homepages für einen alten Architekten
  { job: 'jüngster Homepage-Unternehmer Schleswig-Holsteins', src: '21.02.2025, Henke’s Corner #72', q: 'spiel' },
  // „Ich arbeite ja bei der Bundesbank, was viele nicht wissen“, und dann wollte er mit einer neuen Banknote zahlen
  { job: 'arbeitet bei der Bundesbank, was viele nicht wissen', src: '25.01.2018, Düsseldorf', q: 'mfL9SKugyqo?t=8414' },
  { job: 'Erfinder', src: '18.05.2017, Konstanz' },
  { job: 'arbeitet in einem Bamboleum, in dem Bambus hergestellt wird', src: '18.04.2020, Twitch-Quatsch-Runde' },
  { job: 'Graffiti-Entferner', src: '19.12.2019, Mannheim' },
  // zu jemandem, der ein riesiges Instrument durch die Stadt trug: So einen Dienstleister wolle er in Konstanz aufbauen
  { job: 'Dienstleister für große Instrumente', src: '18.05.2017, Konstanz', q: 'Kj4ybwL1-0Y?t=4981' },
  { job: 'konserviert Mikrobenproben im Bioreservoir der Nordsee', src: '15.02.2020, Zugstream 2' },
  { job: 'Filialleiter beim Discounter in Siegen, für Nord und für Süd', src: '16.11.2017, Danzig' },
  { job: 'Radiomoderator', src: '20.02.2020, Konstanz' },
  // am Telefon, wegen Gesangsunterricht: „Ich bin eigentlich Rapper, mein Name ist MC Adam, also, es ist mein Pseudonym.“
  { job: 'Rapper, Künstlername MC Adam', src: '21.01.2017, Berlin', q: 'sczCF5oOubM?t=8825' },
  { job: 'arbeitet in einer Goldfabrik', src: '09.01.2020, Frankfurt am Main' },
  { job: 'Hoteltester', src: '05.12.2019, Kiel' },
  // „Immobilien muss auf jeden Fall im Namen sein, weil, ich vertreibe Immobilien … Es muss dann ein Dach sein, denn ein Dach ist charakteristisch für ein Haus.“
  { job: 'vertreibt Immobilien, natürlich mit einem Dach im Logo', src: '15.02.2018, Bielefeld', q: 'R3Z_xuWR_9w?t=2777' },
  { job: 'repariert Kabeltrommeln in Frankfurt', src: '27.12.2019, Schnittstream' },
  { job: 'Goldschmied in Travemünde', src: '21.02.2025, Henke’s Corner #72', q: 'spiel' },
  { job: 'Deponie-Arbeiter', src: '11.04.2019, Hamburg' },
  { job: 'arbeitet in einer Saunalandschaft', src: '05.01.2020, Schnittstream' },
  { job: 'Datenbankersteller', src: '28.05.2020, Arche Warder' },
  { job: 'arbeitet in einem Wasserwerk', src: '11.01.2020, Schnittstream' },
  { job: 'Fischer', src: '03.04.2021, Ihr steuert mein Navi' },
];

/** So viele Reisekilometer weiter ist es ein anderer Beruf; nach dem letzten geht es von vorn los. */
export const BERUF_KM = 1.5;

/** Die erlogene Berufsbezeichnung des Tages nach km Reisekilometern. */
export const berufFor = (km) => BERUFE[Math.floor(Math.max(0, km || 0) / BERUF_KM) % BERUFE.length];
