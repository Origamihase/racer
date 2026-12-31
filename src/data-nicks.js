// Zuschauernamen (frei erfunden). Früher gab es nur ein Muster, Wort + Endung aus 35 × 24 Teilen („Plüschfan“,
// „Akku_HD“), und im Abspann standen dieselben Wörter immer wieder (Besitzer, 01.12.2026: „nicht sehr einfallsreich“).
// Jetzt baut nickAus() die Namen nach vielen Mustern, so wie sich ein echter Chat liest: Wort + Endung, Vorname mit
// Jahrgang, Spitzname mit Ding, Titel vor einem Wort, kleingeschriebene Sätze, Herkunft, Tiere, Berufe, Essen,
// Gamer-Schnörkel. Lauter Allerweltsteile: keine echten Nutzer, keine Marken, keine Leute aus dem Umfeld des Streams
// (Mods, Crew und Gäste haben im Spiel eigene Parodienamen, data.js CREW), keine Politik, nichts über Gesundheit.
import { mulberry32 } from './util.js';

// Wörter aus dem Stream und der Fahrt (wie bisher) und aus dem Alltag
const THEMA = ['Ebbelwoi', 'Handkäs', 'Brunnen', 'Schnitzel', 'Navi', 'Plüsch', 'Kürbis', 'Elsa', 'Kaffeekassen',
  'Blinker', 'Wischer', 'Rasthof', 'Akku', 'Supercharger', 'Dampfcola', 'Bananensaft', 'Kanalpunkte', 'Pommes',
  'Funkloch', 'Drohnen', 'Spurwechsel', 'Autobahn', 'Leitplanken', 'Ortsspenden', 'FullHD', 'Konfetti', 'Megafon',
  'Ringtennis', 'Pandamützen', 'Popcorn', 'Ladesäulen', 'Kofferraum', 'Standstreifen', 'Tempomat', 'Rückspiegel',
  'Fischbrötchen', 'Kaugummi', 'Bürsten', 'Wackeldackel', 'Duftbaum', 'Thermoskannen', 'Gartenzwerg', 'Sofakissen',
  'Fernbedienungs', 'Kuchen', 'Streusel', 'Zimtschnecken', 'Brezel', 'Glühwein', 'Wetterfrosch', 'Regenschirm',
  'Sonnenbrillen', 'Kompass', 'Wanderschuh', 'Fahrrad', 'Bahnhofs', 'Sternschnuppen', 'Mondschein', 'Nebel',
  'Gewitter', 'Schneeflocken', 'Kreisverkehr', 'Umleitungs', 'Parkhaus', 'Tankdeckel', 'Hupen', 'Raststätten',
  'Abfahrts', 'Landstraßen', 'Kopfsteinpflaster', 'Marktplatz', 'Kirchturm', 'Fachwerk', 'Wasserspeier'];
const ENDUNG = ['_FFM', '77', '_HD', '3000', '333', '_Fan', 'fahrer', 'freund', 'hesse', '_LIVE', '42', '_93', 'könig',
  'prinzessin', 'opa', 'tante', 'kumpel', '_VIP', '2017', 'liebe', 'meister', '_on_tour', '1337', 'xd', 'held', 'profi',
  'junkie', 'experte', 'beauftragter', 'sammler', 'gucker', '_ultra', '_ok', '_nrw', '_bw', '_hh', '24', '_88', 'kind',
  'zauberer', 'flüsterer', 'detektiv', 'pirat', 'oma', 'bande'];

const VORNAME = ['Sabine', 'Jürgen', 'Kevin', 'Petra', 'Thorsten', 'Melanie', 'Dennis', 'Anja', 'Stefan', 'Jessica',
  'Uwe', 'Nicole', 'Marcel', 'Heike', 'Sven', 'Tanja', 'Dirk', 'Yvonne', 'Rainer', 'Manuela', 'Frank',
  'Simone', 'Patrick', 'Katrin', 'Sandra', 'Björn', 'Daniela', 'Torsten', 'Lea', 'Finn', 'Lukas', 'Emma',
  'Jonas', 'Mia', 'Leon', 'Hannah', 'Ben', 'Lina', 'Paul', 'Marie', 'Tim', 'Laura', 'Max', 'Sophie', 'Felix', 
  'Gisela', 'Werner', 'Ingrid', 'Helmut', 'Renate', 'Klaus', 'Ute', 'Dieter', 'Brigitte', 'Günther', 'Monika', 'Bernd',
  'Ralf', 'Silke', 'Olaf', 'Doris', 'Jens', 'Birgit', 'Kai', 'Conny', 'Detlef', 'Elke', 'Gerd', 'Hilde', 'Ole',
  'Svenja', 'Timo', 'Vera', 'Wolfgang', 'Ines', 'Achim', 'Bärbel', 'Carsten', 'Dörte', 'Erwin', 'Frieda', 'Gregor',
  'Hanne', 'Ilse', 'Karl', 'Lotte', 'Mats', 'Nele', 'Otto', 'Pia', 'Rolf', 'Susi', 'Tilo', 'Wiebke', 'Zoe'];
// Bewusst nicht in der Liste: Adams Name, die Namen aus seinem Umfeld, die das Spiel ausklammert oder nur als
// Parodie kennt, die Namen der Bots und die der Insider-Figuren (data.js CREW, BOTS, GEDENKEN; tools/regeln-test.mjs)

// zum Spitznamen: ein Ding vor dem Vornamen, möglichst mit demselben Anfangsbuchstaben („KrümelKarl“, „SockenSusi“)
const DING = ['Krümel', 'Socken', 'Brezel', 'Kaffee', 'Kekse', 'Pudding', 'Waffel', 'Gummibär', 'Hupen', 'Turbo',
  'Blinker', 'Schnecken', 'Kuchen', 'Tee', 'Pfannkuchen', 'Dosen', 'Garten', 'Wolken', 'Nudel', 'Möhren', 'Rhabarber',
  'Zwiebel', 'Senf', 'Lakritz', 'Marmeladen', 'Honig', 'Sahne', 'Ofen', 'Igel', 'Dackel', 'Lama', 'Pinguin',
  'Hummel', 'Fuchs', 'Biber', 'Elch', 'Bratwurst', 'Grill', 'Strick', 'Wander', 'Disco', 'Funk', 'Ventil', 'Radler',
  'Schlager', 'Pils', 'Apfel', 'Birnen', 'Kirsch', 'Zitronen', 'Vanille', 'Mohn', 'Quark', 'Spätzle', 'Rosinen'];

// Wörter, die allein stehen können (ohne Fugen-s wie „Abfahrts“): hinter einem Titel und in den Schnörkeln
const WORT = ['Blinker', 'Wischer', 'Rasthof', 'Akku', 'Navi', 'Pommes', 'Konfetti', 'Megafon', 'Kürbis', 'Popcorn',
  'Tempomat', 'Rückspiegel', 'Kaugummi', 'Duftbaum', 'Gartenzwerg', 'Wetterfrosch', 'Kompass', 'Brezel', 'Streusel',
  'Glühwein', 'Funkloch', 'Handkäs', 'Ebbelwoi', 'Kofferraum', 'Kreisel', 'Nebel', 'Krümel', 'Pudding', 'Igel',
  'Dackel', 'Lama', 'Senf', 'Quark', 'Hupe', 'Spätzle', 'Fachwerk', 'Kirchturm', 'Schnitzel', 'Plüsch', 'Kuchen',
  'Wackeldackel', 'Standstreifen', 'Marktplatz', 'Fischbrötchen', 'Zimtschnecke', 'Sofakissen', 'Leitplanke'];

const TITEL = ['Herr_', 'Frau_', 'Onkel', 'Tante', 'DerEchte', 'Kapitän', 'Dr_', 'Graf_', 'Baron_von_',
  'Lady_', 'Sir_', 'Kommissar_', 'Professor_', 'Meister_', 'Prinz_', 'Kaiser_', 'Oberst_', 'Doktor', 'Käpt_n_'];

// kleingeschriebene Sätze und Halbsätze, wie Leute sie als Namen nehmen
const SATZ = ['nurmalgucken', 'binnurkurzhier', 'eigentlichimbett', 'chef_guckt_nicht', 'heimlich_im_buero',
  'wargradeaufklo', 'schonwiederfreitag', 'lurkermodus', 'pause_vorbei', 'hab_hunger', 'noch5minuten',
  'kaffeeistalle', 'montagsmuede', 'feierabendjetzt', 'sofa_statt_sport', 'leisemitleser', 'immerdabei_seit_2017',
  'wo_ist_der_brunnen', 'fahr_mal_links', 'schoenerbrunnen_fan', 'nochnichtgefruehstueckt', 'ichwillauchmal',
  'zufaelligvorbei', 'einfachnurda', 'wiederverschlafen', 'kurz_afk', 'gleichwiederda', 'nurzumspass',
  'machmalhalblang', 'jetztaberwirklich', 'wann_kommt_elsa', 'ichschaueaufarbeit', 'zugfaelltaus',
  'stauaufder_a7', 'regenmachtnix', 'bitte_mehr_brunnen', 'nachtschicht_guckt', 'aufdercouch',
  'ohne_kaffee_nix', 'hab_abonniert', 'neuhierhallo', 'werbungweg', 'wer_bin_ich', 'name_vergessen'];

const HERKUNFT = ['Nordlicht', 'Ostfriese', 'Pfälzer', 'Schwabe', 'Kölsche', 'Sauerländer', 'Westerwälder',
  'Allgäuer', 'Spessart', 'Vogelsberger', 'Odenwälder', 'Eifeler', 'Harzer', 'Rhöner', 'Taunus', 'Franken',
  'Saarländer', 'Badener', 'Emsländer', 'Ruhrpott', 'Hunsrücker', 'Lipper', 'Wetterauer', 'Erzgebirgs',
  'Bodensee', 'Heide', 'Börde', 'Altmark', 'Uckermark', 'Mosel', 'Lahntal', 'Kinzigtal', 'Fichtelgebirgs'];
const HERKUNFT_TYP = ['_Jung', 'Mädel', 'Bub', '_Deern', '_unterwegs', 'ImExil', '_Original', 'Kind', '_Familie',
  'Oma', '_on_Tour', 'Express', '_grüßt', 'Rakete', '_Crew'];

const TIER = ['Waschbär', 'Dachs', 'Igel', 'Eichhörnchen', 'Maulwurf', 'Otter', 'Uhu', 'Spatz', 'Möwe', 'Schnecke',
  'Faultier', 'Erdmännchen', 'Alpaka', 'Wombat', 'Pinguin', 'Waschbärin', 'Hamster', 'Meerschwein', 'Ente', 'Gans',
  'Huhn', 'Kater', 'Katze', 'Dackel', 'Mops', 'Pudel', 'Esel', 'Schaf', 'Ziege', 'Hase', 'Fuchs', 'Biber', 'Frosch',
  'Kröte', 'Marienkäfer', 'Hummel', 'Glühwürmchen', 'Seehund', 'Krabbe', 'Qualle'];
const TIER_MIT = ['MitHut', '_im_Tesla', 'ImPyjama', '_turbo', 'AusDemWald', '_mit_Brille', 'OnTour', '_sagt_hallo',
  'MitMütze', '_imStau', 'AufReisen', '_schläft', '_mampft', 'Deluxe', '_hupt', '_von_nebenan', '_im_Regen',
  'MitSchal', '_auf_Rädern', 'ImGlück'];

const BERUF = ['Hobbygärtner', 'Nachtschicht', 'Lokführer', 'Brummifahrer', 'Pendlerin', 'TaxiTante', 'Bäckermeister',
  'Kleingärtner', 'Briefträgerin', 'Hausmeister', 'Rentner', 'Azubi', 'Strickoma', 'Grillmeister', 'Pilzsammler',
  'Camper', 'Modellbahner', 'Fernfahrer', 'Schichtarbeiter', 'Busfahrerin', 'Krankenpfleger', 'Erzieherin',
  'Schornsteinfeger', 'Gärtnerin', 'Imker', 'Angler', 'Förster', 'Konditorin', 'Fliesenleger', 'Tischler',
  'Studentin', 'Lehrer', 'Bauarbeiter', 'Lagerist', 'Paketbote', 'Zahnarzthelferin', 'Kellnerin', 'Dachdecker'];
const BERUF_MIT = ['_im_Dienst', '_a_D', 'InRente', '_aus_Leidenschaft', '1965', '_NRW', '84', 'Life', '_privat',
  '_hat_frei', '_in_der_Pause', '_mit_Herz', '_Sachsen', '_SH', '71', '_nachts', 'ImUrlaub', '_99'];

const ESSEN = ['Currywurst_mit_Pommes', 'KaffeeUndKuchen', 'Brezel_ohne_Salz', 'Schnitzel_mit_Soße',
  'Apfelstrudel_warm', 'Spätzle_mit_Soß', 'Bratkartoffelfan', 'Frikadellenfreund', 'Leberwurstbrot', 'Kartoffelsalat',
  'Zwiebelkuchen', 'Grüne_Soße', 'Rührei_um_drei', 'Kakao_mit_Sahne', 'Toast_Hawaii', 'Mettbrötchen',
  'Erdbeerkuchen', 'Pflaumenmus', 'Milchreis_mit_Zimt', 'Bienenstich', 'Käsespätzle', 'Pfannkuchenturm',
  'Pellkartoffel', 'Linseneintopf', 'Kirschmichel', 'Quarkbällchen', 'Grießbrei', 'Rotkohl_und_Klöße'];

const ZIER = [(w) => `xX_${w}_Xx`, (w) => `x${w}x`, (w) => `TheReal${w}`, (w) => `OG_${w}`, (w) => `${w}_offiziell`,
  (w) => `iam${w.toLowerCase()}`, (w) => `${w}_Original`, (w) => `not${w}`, (w) => `__${w}__`];

/** Alle Wortteile, an denen nameBreak einen Namen trennen darf (Wort + kleingeschriebene Endung). */
export const NICK_TEILE = [...new Set([...THEMA, ...WORT, ...DING, ...HERKUNFT, ...TIER, ...BERUF])];

/**
 * Namen, die ihre Wörter klein aneinanderschreiben, mit einer Naht dazwischen, so wie eine Stimme sie lesen soll
 * (lautschrift.js): „Handkäsoma“ → „Handkäs-Oma“ (sonst buchstabiert sie es), „dachsmithut“ → „DachsMitHut“, „iamigel“ →
 * „Ei ämm Igel“. Mit einem großen Buchstaben an der Naht („KrümelKarl“) findet lautschrift sie selbst.
 */
export const NICK_NAHT = new Map([
  ...THEMA.flatMap((t) => ENDUNG.filter((e) => /^[a-zäöüß]{3}/.test(e)).map((e) => [t + e, `${t}-${e[0].toUpperCase()}${e.slice(1)}`])),
  ...TIER.flatMap((t) => TIER_MIT.filter((m) => m[0] !== '_').map((m) => [(t + m).toLowerCase(), t + m])),
  ...[...WORT, ...TIER].map((w) => [`iam${w.toLowerCase()}`, `Ei ämm ${w}`]),
]);

const jahr = (r) => 1955 + Math.floor(r() * 55); // 1955–2009
const p = (r, arr) => arr[Math.floor(r() * arr.length)];
const vorname = (r) => p(r, VORNAME);
const klein = (s) => s.toLowerCase();
/**
 * Schreibt sich dieser Name klein? In anteil der Fälle, und immer gleich: Das hängt am Namen, nicht am Wurf. (Code-Audit 11
 * R82-A43, 31.12.2026: Rund zwanzig Zuschauer je Stream standen in zwei Schreibweisen im Chat, „Mettbrötchen“ und zwölf
 * Sekunden später „mettbrötchen“. Bei Twitch ist das derselbe Mensch)
 */
const immerKlein = (name, anteil) => {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return mulberry32(h >>> 0)() < anteil;
};
/** Ein Spitzname, [Ding, Vorname], gern mit gleichem Anfang: „Krümel“ und „Karl“ */
const spitzname = (r) => {
  const v = vorname(r);
  const gleich = DING.filter((d) => d[0] === v[0]);
  return [gleich.length && r() < 0.7 ? p(r, gleich) : p(r, DING), v];
};

// die Muster mit ihrem Gewicht (wie oft sie im Chat vorkommen)
const MUSTER = [
  // das alte Muster bleibt dabei, nur seltener: „Wischerfreund“, „Akku_HD“
  [16, (r) => {
    const t = p(r, THEMA);
    // Wörter mit Fugen-s („Abfahrts“) nur vor einem Wort („Abfahrtsgucker“), nicht vor „_hh“ oder „333“
    const nurWort = /(ts|gs|fs|kassen|spenden)$/.test(t);
    let e = p(r, ENDUNG);
    for (let i = 0; i < 6 && nurWort && !/^[a-zäöüß]{3}/.test(e); i++) e = p(r, ENDUNG);
    return t + (nurWort && !/^[a-zäöüß]{3}/.test(e) ? 'freund' : e);
  }],
  // Vorname mit Jahrgang, Zahl oder Buchstabe: „Sabine1979“, „jens_84“, „MarcelK“
  [14, (r) => {
    const v = vorname(r);
    const k = Math.floor(r() * 6);
    if (k === 0) return v + jahr(r);
    if (k === 1) return klein(v) + '_' + String(jahr(r) % 100).padStart(2, '0');
    if (k === 2) return v + String.fromCharCode(65 + Math.floor(r() * 26));
    if (k === 3) return klein(v) + '.' + klein(String.fromCharCode(97 + Math.floor(r() * 26)));
    if (k === 4) return v + Math.floor(10 + r() * 990);
    return 'einfach_' + klein(v);
  }],
  // Spitzname: Ding + Vorname: „KrümelKarl“, „socken_susi“
  [12, (r) => {
    const [d, v] = spitzname(r);
    return immerKlein(d + v, 0.25) ? klein(d) + '_' + klein(v) : d + v;
  }],
  // Titel vor einem Wort: „Herr_Rasthof“, „OnkelPommes“, „Baron_von_Ebbelwoi“
  [9, (r) => p(r, TITEL) + p(r, WORT)],
  // kleingeschriebene Sätze, manchmal mit Zahl (nicht hinter einer: „immerdabei_seit_201783“, R82-A43)
  [11, (r) => {
    const s = p(r, SATZ);
    return s + (r() < 0.25 && !/\d$/.test(s) ? String(Math.floor(r() * 100)) : '');
  }],
  // Herkunft: „Nordlicht_Deern“, „PfälzerBub“
  [9, (r) => p(r, HERKUNFT) + p(r, HERKUNFT_TYP)],
  // Tiere: „DachsMitHut“, „igel_turbo“
  [9, (r) => {
    const t = p(r, TIER) + p(r, TIER_MIT);
    return immerKlein(t, 0.3) ? klein(t) : t;
  }],
  // Berufe und Hobbys: „Kleingärtner_a_D“, „Nachtschicht84“
  [8, (r) => p(r, BERUF) + p(r, BERUF_MIT)],
  // Essen
  [5, (r) => {
    const e = p(r, ESSEN);
    return immerKlein(e, 0.3) ? klein(e) : e;
  }],
  // Gamer-Schnörkel um ein Wort: „xX_Wischer_Xx“, „TheRealKürbis“
  [7, (r) => p(r, ZIER)(p(r, r() < 0.5 ? WORT : TIER))],
];
const SUMME = MUSTER.reduce((a, m) => a + m[0], 0);

/** Ein Name aus dem Zufall r (eine Funktion wie Math.random). Twitch erlaubt 25 Zeichen: längere werden neu gezogen. */
export function nickAus(r) {
  for (let versuch = 0; versuch < 8; versuch++) {
    let x = r() * SUMME;
    let f = MUSTER[MUSTER.length - 1][1];
    for (const [w, fn] of MUSTER) {
      x -= w;
      if (x < 0) {
        f = fn;
        break;
      }
    }
    const n = f(r);
    if (n.length <= 22) return n;
  }
  return p(r, THEMA) + p(r, ENDUNG);
}

/** Der Name zu einer Zahl: immer derselbe (eigener Zufall aus der Zahl, zieht nichts aus Math.random). */
export function nickZu(n) {
  return nickAus(mulberry32(((n >>> 0) * 2654435761 + 0x9e3779b9) >>> 0));
}

// die Kanäle kleiner Streamer (game/kleine.js): oft ein Spitzname, sonst ein Titel oder ein Tier, dahinter eine Endung
const TIER_KANAL = TIER_MIT.filter((t) => !t.startsWith('_'));
const KANAL = [
  (r) => spitzname(r).join(''),
  (r) => spitzname(r).join(''),
  (r) => p(r, TITEL) + p(r, WORT),
  (r) => p(r, TIER) + p(r, TIER_KANAL),
];
const KANAL_ENDE = ['TV', 'TV', 'TV', '_live', '_streamt'];

/**
 * Ein Kanal aus dem Zufall r: „KrümelKarlTV“, „OnkelPommes_live“, „OtterImPyjamaTV“. Vor der Endung stehen immer
 * mindestens zwei Wörter, denn mit einem allein („PopcornTV“) heißt schon jemand so. Höchstens 22 Zeichen, wie bei nickAus.
 */
export function kanalAus(r) {
  for (let versuch = 0; versuch < 8; versuch++) {
    const n = p(r, KANAL)(r) + p(r, KANAL_ENDE);
    if (n.length <= 22) return n;
  }
  return p(r, DING) + 'KarlTV';
}
