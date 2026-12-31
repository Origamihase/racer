// Jede Stadt hat eigene Sprachdurchsagen und eigene Chatzeilen (Besitzer, 22.12.2026: „Verwende das Wissensarchiv und
// schreibe neue Texte für den Chat und Sprachdurchsagen. Jede Stadt soll weitere eigene individuelle Nachrichten im Chat
// und Sprachdurchsagen bekommen. Die Nachrichten sollen einen Bezug zu Skyline TV Live haben, Sinn ergeben und witzig
// sein.“; data-orte-durchsagen.js, data-orte-chat.js, game/durchsagen.js eigene, game/parts/ereignisse.js dsFits). Geprüft:
// - der Vorrat: jeder Ort der Karte hat mindestens zwei eigene Durchsagen von zwei Stimmen und zwei eigene Chatzeilen,
//   keine steht doppelt, eine davon passt bei der Ankunft und eine schon auf dem Weg; „hier“ sagt nur, was nur im Ort
//   kommt (drin); im Linksverkehr nennt keine eine Seite (seiten tauscht sie);
// - die Wahl: am Ort zuerst eine eigene, ein Moment (geblitzt …) geht vor, auf dem Weg bleibt eine für die Ankunft übrig,
//   die dort an jedem Tag und bei jedem Wetter passt, keine kommt zweimal, auch nicht im zweiten Durchgang der
//   allgemeinen, keine kann nie kommen, und keine erzählt, was dort eine andere schon erzählt hat (kern,
//   gleicheGeschichte);
// - im Spiel: eine eigene passt nur im Ort, auf dem Weg dorthin oder gleich hinter dem Ortsende; im Stream ebenso, die
//   meisten Orte, durch die Mini Adam fährt, bekommen ihre, und der Chat erzählt keine davon nach.
// Was für alle Durchsagen gilt (Länge, Stimmen, Verbotenes, Stichworte), prüfen testlauf6-test und ansagen-test.
//   node tools/ortsdurchsagen-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { ORT_CHAT } from '../src/data-orte-chat.js';
import { ORT_DURCHSAGEN } from '../src/data-orte-durchsagen.js';
import { Durchsagen, DS, ALL, STAPEL, FERN, kern, gleicheGeschichte } from '../src/game/durchsagen.js';
import { untag } from '../src/game/parts/stream.js';
import { places } from '../src/map/graph.js';
import { LINKS, seitenTausch } from '../src/map/linksverkehr.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const tagsOf = (d) => (d.when ? d.when.split(' ') : []);
const keyOf = (i) => (i >= 0 && places[i] ? places[i].key : '');
const EIGENE = STAPEL.slice(ALL.length);

// --- der Vorrat --------------------------------------------------------------------------------------------------------
{
  const keys = new Set(places.map((p) => p.key));
  for (const k of Object.keys(ORT_DURCHSAGEN)) ok(keys.has(k), `ORT_DURCHSAGEN: Ort ${k} gibt es nicht auf der Karte`);
  for (const p of places) {
    const ds = ORT_DURCHSAGEN[p.key] || [];
    const chat = ORT_CHAT[p.key] || [];
    ok(ds.length >= 2, `${p.name}: nur ${ds.length} eigene Durchsagen`);
    ok(new Set(ds.map((d) => d.voice)).size >= 2, `${p.name}: alle eigenen Durchsagen von derselben Stimme`);
    ok(chat.length >= 2, `${p.name}: nur ${chat.length} eigene Chatzeilen`);
    ok(ds.some((d) => tagsOf(d).every((k) => k === 'drin')), `${p.name}: keine Durchsage, die bei der Ankunft immer passt (ohne Stichwort oder nur drin)`);
    ok(ds.some((d) => !tagsOf(d).includes('drin')), `${p.name}: keine Durchsage auf dem Weg dorthin`);
  }
  const norm = (t) => t.toLowerCase().replace(/[^a-zäöüß0-9 ]/g, '').replace(/ +/g, ' ').trim();
  const texte = new Map();
  for (const d of [...ALL, ...EIGENE]) texte.set(norm(d.text), (texte.get(norm(d.text)) || 0) + 1);
  const doppelt = [...texte].filter(([, n]) => n > 1).map(([t]) => t);
  ok(!doppelt.length, `Durchsagen doppelt: ${doppelt.slice(0, 5).join(' · ')}`);
  // („hier“ stimmt nur im Ort – außer in einer Ansage der Sprecherin: „Hier spricht der Lautsprecher vom Zoo.“)
  const hierOhneDrin = (d) => /\bhier\b/i.test(d.text.replace(/„[^“]*“/g, '').replace(/\bhier (spricht|meldet|ist (der|die|das|dein|deine))\b/gi, '')) && !tagsOf(d).includes('drin');
  for (const d of EIGENE) {
    ok(!/[{}]/.test(d.text) && /[.!?]$/.test(d.text), `Platzhalter oder kein Satzende (${d.ort}): „${d.text}“`);
    ok(!hierOhneDrin(d), `„hier“ kommt auch auf dem Weg dorthin (${d.ort}, ohne drin): „${d.text}“`);
    ok(!(tagsOf(d).includes('drin') && tagsOf(d).includes('unterwegs')), `drin und unterwegs zugleich (${d.ort}): „${d.text}“`);
  }
  ok(hierOhneDrin({ text: 'Achtung, hier ist es schön.' }) && !hierOhneDrin({ text: 'Hier spricht der Lautsprecher vom Zoo.' }), 'Gegenprobe: „hier“ ohne drin fällt nicht auf (oder die Sprecherin schon)');
  // Ohne passendes Stichwort behauptet eine Durchsage nichts über den Weg, das Wetter und die Uhrzeit dieses Streams: Was
  // damals so war, steht in der Vergangenheit. (Code-Audit 11 R61-I3, 22.12.2026: Auf der Fahrt
  // nach Dublin hieß es „Dublin wird verlassen. Der Chat möchte nach Reihen bei Sinsheim.“, bei Sonne „Elmshorn! Sturm!“,
  // mittags „Wo kann man um diese Zeit noch Margarine kaufen?“) Und nichts über den Zustand des Brunnens und die Leute
  // auf der Straße: Ob der Brunnen läuft, aus oder leer ist, würfelt jede Durchfahrt (game/zustand.js), und die
  // Passanten gehen immer. (R61-I4: „Störungsmeldung aus Solingen: Der Brunnen ist ausgelaufen.“, und eine Minute später
  // lief er)
  // (R71-A1, 23.12.2026: „Hallo Kuopio! Heute bringen euch die Weihnachtselfen durch den Tag.“ käme auch im Juli)
  // (24.12.2026, der Besitzer: „Weihnachtsdeko zu Weihnachten“. In Bay Lake hing auch im Juli „eine Gurke am
  // Weihnachtsbaum“, und in Celle flogen sie. Eine Erinnerung oder was dort im Januar üblich ist, darf jeder Zeit kommen)
  const BAUM = /\bWeihnachtsb(?:aum|äume)\b|\bder Baum kommt\b|\bgeht Weihnachten\b/;
  // Eine Runde von „Ihr steuert mein Navi“ mit ihrer Zahl steht nie ohne „damals“ (im Chat: ohne das Jahr oder den Namen
  // der Reihe) da, denn das Spiel zählt selbst Runden. (Audit 11 R67-A1, 23.12.2026: Mini Adam fuhr in seiner ersten
  // Runde nach Friedrichsdorf, und Fräulein Kassandra sagte: „Zwischenstand: Friedrichsdorf war das Ziel der dritten Runde.“)
  const RUNDE = /\b(?:erste|zweite|dritte|vierte|fünfte)[nr]? (?:Navi-)?Runde\b|\bRunde (?:eins|zwei|drei|vier|fünf|\d)\b/i;
  const NAVISTREAM = /\b20\d\d\b|„Ihr steuert mein Navi“|\bNavi ferngesteuert\b/;
  const DAMALS = /\b(?:damals|war|waren|mal)\b/i;
  // (R71-A16, 23.12.2026: Gleich nach der Folge BrunnenTV in Salzburg kam „Jetzt fehlt nur der Brunnen“. R78-A9, 24.12.2026: In
  // Aschaffenburg waren die Ortsspenden längst da, und beim Wegfahren hieß es „Für Aschaffenburg liegen vier Euro Ortsspende bereit“)
  const VORFREUDE = /\b(?:erst|fehlt nur) der Brunnen\b|\bsucht den Brunnen\b|\bDen will ich sehen\b|\bwarten (?:sicher )?auf BrunnenTV\b|\bWillkommen beim BrunnenTV\b|\bBrunnen kurz anhalten\b|\bOrtsspende bereit\b|\bMini Adam kommt zum\b|\bist noch unterwegs\b/;
  // (Code-Audit 11 R77-A3, 24.12.2026: In Genf war der Brunnen leer, und 14 Sekunden nach der Folge hieß es
  // „Hundertvierzig Meter Wasserstrahl in Genf! BrunnenTV bittet alle, einen Schritt zurückzugehen!“)
  const LAEUFT = /\bWasserstrahl in\b|\b[Ee]s sprudelt\b|\bnass ist er\b|\bNase läuft\b|\bläuft wieder\b|\bFontänen singen\b|\bspritzt\b/;
  // (24.12.2026, beim Mitlesen ganzer Streams: „Willkommen in Süüüd! Ach nein, Danzig!“ kam schon, wenn Danzig nur im Navi
  // stand. An der Lage selbst gemessen: ansagelage-test)
  // („Bilbao! Der Brunnen-Fanclub ist da!“ hieß es 460 km vor Bilbao: Code-Audit 11 R83-A56, 31.12.2026)
  const SCHON_DA = /\bWillkommen in \p{Lu}|\bDa sind wir\b|\bbegegnen uns gleich\b|\bFanclub ist da\b/u;
  // (R83-A56, beim Mitlesen eines Juliabends in Spanien: Nach einem Rempler sagte Kassandra bei 27 °C „In Davos kommt ein Fahrrad
  // auf Skiern.“ Was nur bei Kälte oder nur bei Wärme stimmt, trägt ein Stichwort dafür. Ein Fest, das es ein Wochenende im
  // Jahr gibt, ist nie „gerade“: „In Dießen ist Keramik-Fest“ hieß es auch im Januar)
  const FROST = /\bGlatteis\b|\bSchneeballschlacht\b|\b(?:kommt|fährt|ist|steht)\b.*\bauf Skiern\b|\bIch habe Skier\b|\bSkischule\b.*\babgeholt\b|\bkalte Füße\b|\bdicken Pulli\b|\bAber kalt\b|\bkann man rutschen\b/;
  const HITZE = /\brein in den Rhein\b|\bSonnencreme (?:nicht vergessen|bereithalten)\b/;
  const FEST = /\bist (?:heute |gerade |wieder )?(?:\S*(?:fest|Fest|markt|Markt|rennen|parade)|Kirmes|Karneval|Fasching)\b|\bRock am Ring\. |\bFest in \S+! Wo sind\b|\bKirschkerne fliegen\b/;
  const behauptet = (d) => {
    const t = d.text;
    const w = tagsOf(d);
    if (/\b(?:Ab|Von) [A-ZÄÖÜ][\wäöüß-]*(?: [A-ZÄÖÜ][\wäöüß-]*)* geht es\b|\bwird verlassen\b|\bist das Ziel\b|\bmöchte nach\b|\b(?:sind|ist) nur auf der Durchreise\b|\bAdam kommt aus\b/.test(t)) return 'den Weg';
    if (/\b(?:Sturm|Orkan|Gewitter)\b|\b[Gg]utes Wetter\b|\bEs ist (?:[a-zäöüß]+ )*(?:kalt|warm|heiß)\b/.test(t) && !DAMALS.test(t) && !w.includes('regen')) return 'das Wetter';
    if (/\bum diese Zeit\b|(?<!\b(?:bis|nach|um) )\bMitternacht\b/.test(t) && !w.includes('spaet')) return 'die Uhrzeit';
    if (/\bheute\b/i.test(t) && /Weihnacht|Advent|Nikolaus|Silvester/.test(t) && !w.includes('advent')) return 'die Jahreszeit';
    if (BAUM.test(t) && !/\b(?:hatte|war|waren|damals)\b|\b[Ii]m Januar\b/.test(t) && !w.includes('advent')) return 'die Jahreszeit';
    if (/\b(?:Heute ist|heute ist) \S+tag\b|(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag), live\b/.test(t) && !w.includes('donnerstag')) return 'den Wochentag';
    if (/\b(?:Brunnen|Loch) (?:läuft|(?:ist|sind)(?: (?:auch|heute|gerade|leider|noch))* (?:aus|leer|kaputt|trocken|ausgelaufen|zugefroren|abgestellt|außer Betrieb))[.,!]/.test(t)) return 'den Zustand des Brunnens';
    if (/\b[Aa]ber aus!/.test(t) && !DAMALS.test(t)) return 'den Zustand des Brunnens';
    if (LAEUFT.test(t) && !DAMALS.test(t) && !w.includes('laeuft')) return 'dass der Brunnen läuft';
    if (RUNDE.test(t) && !/\bdamals\b/i.test(t)) return 'die Runde';
    if (VORFREUDE.test(t) && !w.includes('vorfolge')) return 'dass die Folge dort erst noch kommt';
    if (SCHON_DA.test(t) && !w.includes('drin')) return 'dass er schon dort ist';
    if (FROST.test(t) && !['winter', 'schnee', 'schneit', 'kalt'].some((k) => w.includes(k))) return 'dass es dort kalt ist';
    if (HITZE.test(t) && !['sommer', 'warm'].some((k) => w.includes(k))) return 'dass es dort warm ist';
    if (FEST.test(t)) return 'dass dort gerade gefeiert wird';
    return '';
  };
  for (const d of EIGENE) ok(!behauptet(d), `${d.ort}: die Durchsage behauptet ${behauptet(d)}, das kann in diesem Stream falsch sein: „${d.text}“`);
  for (const [ort, zeilen] of Object.entries(ORT_CHAT)) for (const t of zeilen) ok(!RUNDE.test(t) || NAVISTREAM.test(t), `${ort}: die Chatzeile nennt eine Runde ohne Jahr, das Spiel zählt selbst Runden: „${t}“`);
  for (const [ort, zeilen] of Object.entries(ORT_CHAT)) for (const t of zeilen) ok(!/\b(?:Heute|Diesmal) geht[’']s (?:zum|zur|nach)\b/.test(t) || /^\[[^\]]*\b(?:vorfolge|unterwegs)\b/.test(t), `${ort}: die Chatzeile kündigt den Brunnen auch nach der Folge dort noch an (ohne vorfolge): „${t}“`);
  // (im Chat: außerhalb der Zitate und ohne Jahr, sonst ist es eine Erinnerung)
  for (const [ort, zeilen] of Object.entries(ORT_CHAT)) for (const t of zeilen) ok(!LAEUFT.test(t.replace(/„[^“]*“/g, '')) || /\b20\d\d\b/.test(t) || /^\[[^\]]*\blaeuft\b/.test(t), `${ort}: die Chatzeile lebt davon, dass der Brunnen läuft (ohne laeuft): „${t}“`);
  for (const [text, was, when] of [['Zwischenstand: Friedrichsdorf war das Ziel der dritten Runde. Aussteigen gilt nicht.', 'die Runde'], ['Zur Erinnerung: Beverungen war damals die Endstation von Navi-Runde fünf.', ''],
    ['Kurze Durchsage: Dublin wird verlassen. Der Chat möchte nach Reihen bei Sinsheim.', 'den Weg'], ['Zwischenstand: Ab Bruchsal geht es nach Hause.', 'den Weg'],
    ['Elmshorn! Sturm! Holt die Preisschilder rein! Sofort!', 'das Wetter'], ['Entschuldigung, Dortmund. Wo kann man um diese Zeit noch Margarine kaufen?', 'die Uhrzeit'],
    ['Hallo Kuopio! Heute bringen euch die Weihnachtselfen durch den Tag.', 'die Jahreszeit'], ['Hallo Kuopio! Heute bringen euch die Weihnachtselfen durch den Tag.', '', 'advent'],
    ['Hinweis: In Bay Lake hängt eine Gurke am Weihnachtsbaum. Das ist Absicht.', 'die Jahreszeit'], ['Celle! Achtung, der Baum kommt! Alle Mann in Deckung!', 'die Jahreszeit'], ['Celle! Achtung, der Baum kommt! Alle Mann in Deckung!', '', 'advent'],
    ['Hallo Nürburg! Euer Festival hatte im Juni schon einen Weihnachtsbaum. Sehr gut geplant.', ''], ['Spielregel aus Waldbreitbach: Wer im Januar Weihnachtsbäume wirft, nimmt vorher die Kugeln ab.', ''],
    ['Hallo Walldorf! Park am Flughafen, Donnerstag, live.', 'den Wochentag'], ['Bekanntmachung: Heute ist Donnerstag.', '', 'donnerstag'],
    ['Störungsmeldung aus Solingen: Der Brunnen ist ausgelaufen. Das Loch ist auch ausgelaufen.', 'den Zustand des Brunnens'], ['Schöner Brunnen! Aber aus! Aus! Aus! Grüße nach Wilhelmshaven!', 'den Zustand des Brunnens'],
    ['Arona! Kein Mensch auf der Straße, aber der Brunnen läuft! Das ist Urlaub!', 'den Zustand des Brunnens'], ['Der Schlossparkbrunnen in Ismaning läuft wieder. Er hatte nur eine sehr lange Werbepause.', 'dass der Brunnen läuft'], ['Der Schlossparkbrunnen in Ismaning läuft wieder. Er hatte nur eine sehr lange Werbepause.', '', 'laeuft'], ['Hundertvierzig Meter Wasserstrahl in Genf!', 'dass der Brunnen läuft'], ['Der Brunnen in Pfungstadt ist lang und schmal.', ''], ['Das war kalt! Grüße zum Timmendorfer Strand!', ''],
    ['Servus Salzburg! Adam hatte schon Festung und Festungsbahn. Jetzt fehlt nur der Brunnen.', 'dass die Folge dort erst noch kommt'], ['Servus Salzburg! Jetzt fehlt nur der Brunnen.', '', 'vorfolge'], ['Willkommen in Süüüd! Ach nein, Danzig! Das ist oben!', 'dass er schon dort ist'], ['Ey Party People! Da sind wir Wieda!', '', 'drin'], ['Für Aschaffenburg liegen vier Euro Ortsspende bereit.', 'dass die Folge dort erst noch kommt'], ['Von Altdorf ging es mal nach Hause. Diesmal erst nach dem Brunnen.', ''], ['Ab Bruchsal ging es damals nach Hause.', ''],
    ['Achtung, Achtung. In Davos kommt ein Fahrrad auf Skiern. Es kann nicht bremsen.', 'dass es dort kalt ist'], ['Achtung, Achtung. In Davos fuhr Adam ein Fahrrad auf Skiern. Es konnte nicht bremsen.', ''],
    ['Clausthal-Zellerfeld! Bei Glatteis gegenseitig festhalten! Auch die Kamera!', 'dass es dort kalt ist'], ['Clausthal-Zellerfeld! Bei Glatteis gegenseitig festhalten! Auch die Kamera!', '', 'kalt'],
    ['Grüezi Basel! Tasche in den Schwimmsack, rein in den Rhein, und ab nach Hause!', 'dass es dort warm ist'], ['Grüezi Basel! Tasche in den Schwimmsack, rein in den Rhein, und ab nach Hause!', '', 'warm'],
    ['Sicherheitshinweis: In Dießen ist Keramik-Fest. Der kleine Adam bleibt bitte an der Hand.', 'dass dort gerade gefeiert wird'], ['Sicherheitshinweis: Beim Keramik-Fest in Dießen bleibt der kleine Adam bitte an der Hand.', ''],
    ['Bilbao! Der Brunnen-Fanclub ist da! Erste Liga!', 'dass er schon dort ist'], ['Achtung, Achtung. Lügde. Das ist kein Dorffest. Bitte auf rollende Räder achten.', '']]) ok(behauptet({ text, when }) === was, `Gegenprobe „${text}“: behauptet „${behauptet({ text, when })}“ statt „${was}“`);
  // Im Linksverkehr tauscht main.js links und rechts in jedem Text (linksverkehr.js seiten): „In Mellieha fährt man
  // links!“ hieße dort „rechts“
  for (const p of places.filter((q) => LINKS.has(q.cc))) {
    for (const t of [...(ORT_DURCHSAGEN[p.key] || []).map((d) => d.text), ...(ORT_CHAT[p.key] || []).map(untag)]) ok(seitenTausch(t) === t, `${p.name} (Linksverkehr): das Spiel tauscht die Seite in „${t}“`);
  }
  const chat = Object.values(ORT_CHAT).flat().length;
  console.log(`  Vorrat: ${EIGENE.length} eigene Durchsagen und ${chat} Chatzeilen zu ${places.length} Orten`);
}

// --- Stichwort laeuft: im Ort und gleich hinter dem Ortsende nur, wenn sein Brunnen Wasser hat, unterwegs immer --------
{
  const { game: g } = makeStream({ driver: DRIVERS.mittel, seed: 5 });
  const satz = '[laeuft] Hundertvierzig Meter Wasserstrahl in Genf!';
  const { ZUSTAENDE } = await import('../src/game/zustand.js');
  const trip = g.world.trip();
  const stadt = { kind: 'stadt', place: 7 };
  const weg = { kind: 'ab' };
  const gilt = { 'auf dem Weg dorthin': [], 'im Ort': [], 'gleich hinter dem Ortsende': [], danach: [] };
  g.ds.ortT = -1e9;
  for (const z of ZUSTAENDE) {
    g.world.zustand = (s) => (s === stadt ? z : 'falscher Abschnitt');
    for (const [wo, sec, warten] of [['auf dem Weg dorthin', weg, 0], ['im Ort', stadt, 0], ['gleich hinter dem Ortsende', weg, DS.moment - 1], ['danach', weg, 2]]) {
      g.t += warten;
      g.world.trip = () => Object.create(trip, { section: { value: sec } });
      g.updateDurchsagen();
      if (g.fits(satz)) gilt[wo].push(z);
    }
  }
  for (const [wo, bei] of Object.entries(gilt)) {
    const soll = wo === 'im Ort' || wo === 'gleich hinter dem Ortsende' ? 'an,zaun' : ZUSTAENDE.join();
    ok(bei.join() === soll, `Stichwort laeuft (${wo}): gilt, wenn der Brunnen dort ${bei.join(', ') || 'gar nicht'} ist, es soll gelten bei ${soll}`);
  }
}

// --- dieselbe Geschichte? (durchsagen.js kern, gleicheGeschichte) ----------------------------------------------------
const gleich = (ort, a, b) => gleicheGeschichte(kern(a, ort), kern(b, ort));
{
  const G = 'Grindelwald';
  ok(gleich(G, 'In Grindelwald steht eine Trinksäule. Da tankt die Crew.', 'Grindelwald hat eine Trinksäule. Endlich ein Brunnen, der nachschenkt 🚰'), 'zweimal die Trinksäule in Grindelwald gilt nicht als dieselbe Geschichte');
  ok(!gleich(G, 'In Grindelwald steht eine Trinksäule. Da tankt die Crew.', 'Grindelwald liegt sehr hoch. Das Sprachstudio hat Druck auf den Ohren.'), 'zwei verschiedene Geschichten aus Grindelwald gelten als eine');
  ok(gleich('Trondheim', 'Der Fahrradlift ist nicht in Betrieb.', 'Trondheim hat einen Lift für Fahrräder.'), 'Mehrzahl mit Umlaut: Fahrradlift und Fahrräder gelten nicht als dieselbe Geschichte');
  ok(gleich('Kiel', 'Der Bus in Kiel kommt gleich.', 'Aufstiegsfeier in Kiel: Der Bus steht im Stau.'), 'ein kurzes Hauptwort (Bus) zählt nicht');
  // (der Name des Orts, auch in „Bremer“, und Allerweltswörter verbinden nichts)
  ok(!gleich('Bremen', 'Das Bremer Loch nimmt Kleingeld.', 'Bremer Panzerglas, sagt Adam im Stream.'), 'der Name des Orts zählt als Geschichte');
  ok(!gleich('Bremen', 'Schöner Brunnen, sagt Mini Adam heute.', 'Heute sucht Mini Adam den Brunnen.'), 'Allerweltswörter zählen als Geschichte');
}

// --- die Wahl (durchsagen.js draw, eigene) ---------------------------------------------------------------------------
{
  const g = { t: 1000, world: { trip: () => null }, gags: { nextTown: () => null }, navi: { target: null } };
  // voll: fünf oder mehr Durchsagen, jede mit einer eigenen Geschichte · zwei: zwei verschiedene · eine: alle erzählen dieselbe
  const paare = (k) => ORT_DURCHSAGEN[k].flatMap((a, i, l) => l.slice(i + 1).map((b) => gleich(k, a.text, b.text)));
  const ohneWort = Object.keys(ORT_DURCHSAGEN).filter((k) => ORT_DURCHSAGEN[k].every((d) => !d.when));
  const voll = ohneWort.find((k) => ORT_DURCHSAGEN[k].length >= 5 && paare(k).every((x) => !x));
  const zwei = ohneWort.find((k) => ORT_DURCHSAGEN[k].length === 2 && paare(k).every((x) => !x));
  const eine = ohneWort.find((k) => ORT_DURCHSAGEN[k].length >= 3 && paare(k).every((x) => x));
  ok(voll && zwei && eine, `kein Ort mehr für die Prüfung der Wahl: ${voll}, ${zwei}, ${eine}`);
  // (ohne Moment und Lage passen nur Durchsagen ohne Stichwort; ein Ort wie dsFits: seine eigenen, sonst keine)
  const passt = (...orte) => (d) => !d.when && (!d.ort || orte.includes(d.ort));
  let amOrt = 0;
  let aufWeg = 0;
  const N = 400;
  for (let seed = 1; seed <= N; seed++) {
    const D = new Durchsagen(g);
    D.reset(seed);
    const a = STAPEL[D.draw(passt(voll), voll)];
    if (a.ort) amOrt++;
    ok(!a.ort || a.ort === voll, `am Ort ${voll} kam eine Durchsage von ${a.ort}`);
    const Z = new Durchsagen(g);
    Z.reset(seed);
    if (STAPEL[Z.draw(passt(zwei), '', zwei)].ort === zwei) aufWeg++;
  }
  ok(Math.abs(amOrt / N - DS.ort.hier) < 0.08, `am Ort nur in ${amOrt} von ${N} Fällen eine eigene (soll ${DS.ort.hier})`);
  ok(Math.abs(aufWeg / N - DS.ort.ziel) < 0.1, `zum Ziel in ${aufWeg} von ${N} Fällen eine eigene (soll ${DS.ort.ziel})`);

  // auf dem Weg: eine bleibt für die Ankunft übrig; dort kommt sie
  for (const ort of [voll, zwei]) {
    const D = new Durchsagen(g);
    D.reset(3);
    const weg = [];
    for (let k = 0; k < 60; k++) weg.push(STAPEL[D.draw(passt(ort), '', ort)]);
    const n = weg.filter((d) => d.ort === ort).length;
    ok(n === ORT_DURCHSAGEN[ort].length - 1, `${ort}: auf dem Weg ${n} von ${ORT_DURCHSAGEN[ort].length} eigenen, eine soll übrig bleiben`);
    const da = [];
    for (let k = 0; k < 20; k++) da.push(STAPEL[D.draw(passt(ort), ort, ort)]);
    ok(da.filter((d) => d.ort === ort).length === 1, `${ort}: bei der Ankunft kam die letzte eigene nicht genau einmal`);
    // … und im zweiten Durchgang der allgemeinen kommt keine eigene noch einmal
    let nochmal = 0;
    for (let k = 0; k < 2 * ALL.length; k++) if (STAPEL[D.draw(passt(ort), ort, ort)].ort === ort) nochmal++;
    ok(!nochmal, `${ort}: ${nochmal} eigene Durchsagen ein zweites Mal`);
  }

  // erzählen alle eigenen dieselbe Geschichte, kommt nur eine davon, und die erst bei der Ankunft
  for (let seed = 1; seed <= 20; seed++) {
    const D = new Durchsagen(g);
    D.reset(seed);
    const zieh = (hier, n) => Array.from({ length: n }, () => STAPEL[D.draw(passt(eine), hier, eine)]).filter((d) => d.ort === eine).length;
    const [weg, da] = [zieh('', 30), zieh(eine, 30)];
    ok(weg === 0 && da === 1, `${eine}: ${weg} auf dem Weg und ${da} am Ort, obwohl alle dieselbe Geschichte erzählen (soll 0 und 1)`);
  }

  // ein Moment geht vor; nur die Folge BrunnenTV teilt sich den Platz mit dem Ort, in dem sie lief
  const mit = (moment) => {
    let eigene = 0;
    for (let seed = 1; seed <= N; seed++) {
      const D = new Durchsagen(g);
      D.reset(seed);
      const d = STAPEL[D.draw((x) => (x.ort ? x.ort === voll && !x.when : !x.when || x.when === moment), voll)];
      ok(d.ort || d.when === moment, `nach dem Moment ${moment} kam „${d.text}“`);
      if (d.ort) eigene++;
    }
    return eigene / N;
  };
  ok(mit('geblitzt') === 0, 'gleich nach dem Blitzer kam eine Durchsage zum Ort statt zum Foto');
  const folge = mit('folge');
  ok(Math.abs(folge - DS.ort.folge) < 0.08, `nach der Folge in ${(folge * 100).toFixed(0)} % eine eigene (soll ${DS.ort.folge * 100} %)`);

  // hat ein Ort keine mehr, ist das Navi-Ziel dran
  const D = new Durchsagen(g);
  D.reset(5);
  STAPEL.forEach((d, i) => d.ort === zwei && D.used.add(i));
  const danach = [];
  for (let k = 0; k < 60; k++) danach.push(STAPEL[D.draw(passt(zwei, voll), zwei, voll)]);
  ok(danach.some((d) => d.ort === voll) && !danach.some((d) => d.ort === zwei), `${zwei} hat alle gesagt: das Ziel ${voll} kam nicht dran`);
}

// --- im Spiel: wann eine eigene passt (ereignisse.js dsFits, dsHier) -----------------------------------------------------
{
  const { game: g, trip } = makeStream({ driver: DRIVERS.mittel, seed: 2, endless: true });
  const da = places.findIndex((p) => p.key === 'Bielefeld');
  const dort = places.findIndex((p) => p.key === 'Aachen');
  const drin = EIGENE.find((d) => d.ort === 'Bielefeld' && d.when === 'drin');
  const weg = EIGENE.find((d) => d.ort === 'Bielefeld' && d.when === 'unterwegs');
  const ohne = EIGENE.find((d) => d.ort === 'Bielefeld' && !d.when);
  ok(drin && weg && ohne, 'Bielefeld hat nicht mehr je eine Durchsage mit drin, mit unterwegs und ohne Stichwort: anderen Ort nehmen');
  const echt = g.world.trip;
  const lage = (ort, ziel) => {
    const section = ort >= 0 ? { kind: 'stadt', place: ort } : { kind: 'ab' };
    g.world.trip = () => Object.defineProperty(Object.create(trip), 'section', { value: section });
    g.navi.target = ziel >= 0 ? { place: ziel, name: places[ziel].name } : null;
    return [drin, weg, ohne].map((d) => g.dsFits(d)).join();
  };
  g.ds.ort = '';
  ok(lage(da, -1) === 'true,false,true', `im Ort passen drin/unterwegs/ohne: ${lage(da, -1)}`);
  ok(lage(da, da) === 'true,false,true', `am Navi-Ziel angekommen passen drin/unterwegs/ohne: ${lage(da, da)}`);
  ok(lage(-1, da) === 'false,true,true', `auf dem Weg dorthin passen drin/unterwegs/ohne: ${lage(-1, da)}`);
  ok(lage(dort, -1) === 'false,false,false' && lage(-1, dort) === 'false,false,false' && lage(-1, -1) === 'false,false,false', 'anderswo passt eine Durchsage von Bielefeld');
  // „Mini Adam fährt durch. Gibt es hier einen Brunnen für BrunnenTV?“: nur auf der Durchfahrt, und nach einer Folge
  // unterwegs auch dort nicht mehr (Code-Audit 11 R71-A16)
  const durch = ALL.find((d) => /Mini Adam fährt durch/.test(d.text));
  const vorher = { ort: 'Bielefeld', text: 'Jetzt fehlt nur der Brunnen.', when: 'vorfolge' };
  const passt = (ort, ziel) => lage(ort, ziel) && [durch, vorher].map((d) => g.dsFits(d)).join();
  const tempo = g.player.speed;
  g.player.speed = 14;
  ok(passt(da, dort) === 'true,true', `auf der Durchfahrt passen „fährt durch“/„fehlt nur der Brunnen“: ${passt(da, dort)}`);
  ok(passt(da, da) === 'false,true', `am Navi-Ziel passen „fährt durch“/„fehlt nur der Brunnen“: ${passt(da, da)}`);
  g.folgenOrte.add('Bielefeld');
  ok(passt(da, dort) === 'false,false' && passt(da, da) === 'false,false', `nach der Folge dort passen „fährt durch“/„fehlt nur der Brunnen“ noch: ${passt(da, dort)}`);
  g.folgenOrte.delete('Bielefeld');
  g.player.speed = tempo;
  // gleich hinter dem Ortsende: DS.moment Sekunden lang nur, was weder drin noch unterwegs verlangt
  g.ds.ort = 'Bielefeld';
  g.ds.ortT = g.t - DS.moment + 1;
  ok(lage(-1, dort) === 'false,false,true' && g.dsHier() === 'Bielefeld', `gleich hinter dem Ortsende passen drin/unterwegs/ohne: ${lage(-1, dort)}`);
  // … und das durchgestrichene Schild (FACTS ortsende) kennt der Chat nur die ersten Sekunden danach, nicht im Ort selbst
  // und nicht nach einer Überfahrt (Code-Audit 11 R78-A15)
  const schild = [];
  for (const [wo, ort, seit, key] of [['im Ort', da, 0, 'Bielefeld'], ['gleich dahinter', -1, 1, 'Bielefeld'], ['später', -1, 30, 'Bielefeld'], ['im nächsten Ort', dort, 1, 'Bielefeld'], ['drüben', -1, 1, '']]) {
    lage(ort, -1);
    g.ds.ort = key;
    g.ds.ortT = g.t - seit;
    if (g.fits('[ortsende] Ortsschild')) schild.push(wo);
  }
  ok(schild.join() === 'gleich dahinter', `am durchgestrichenen Ortsschild vorbei: ${schild.join(', ') || 'nie'}`);
  g.ds.ort = 'Bielefeld';
  g.ds.ortT = g.t - DS.moment + 1;
  ok(lage(dort, -1) === 'false,false,false' && g.dsHier() === 'Aachen', 'im nächsten Ort passt noch die Durchsage des letzten');
  g.ds.ortT = g.t - DS.moment - 1;
  ok(lage(-1, dort) === 'false,false,false' && g.dsHier() === '', 'eine Minute hinter dem Ortsende passt sie immer noch');
  // nach einer Überfahrt liegt der Ort nicht mehr gleich hinter dem Wagen
  for (const kind of ['faehre', 'zug', 'flug']) {
    g.ds.ort = 'Bielefeld';
    g.ds.ortT = g.t - 1;
    g.onTrip({ type: 'transit', kind });
    ok(lage(-1, dort) === 'false,false,false' && g.dsHier() === '', `nach der Überfahrt (${kind}) passt die Durchsage des Orts davor noch`);
  }
  ok(g.ortCtx === null, 'dsFits lässt den Zusammenhang fürs Ortsgedächtnis stehen');
  g.world.trip = echt;
}

// --- kurz nach der Folge: Niemand hofft mehr auf den Brunnen, an dem Mini Adam eben stand -----------------------------------
// (Code-Audit 11 R71-A16, 23.12.2026, Simulator Keim 7402: 33 Sekunden nach der Folge in Düsseldorf hieß es „Hallo Düsseldorf!
// Mini Adam fährt durch. Gibt es hier einen Brunnen für BrunnenTV?“, und drei Minuten nach anderen Folgen „wann gibt es
// endlich eine neue Folge BrunnenTV?“. An seinem Ziel fährt er auch vorher nicht nur durch.)
{
  const { step, game: g } = makeStream({ driver: DRIVERS.zuegig, seed: 7402, endless: true });
  const zeile = (re) => ALL.find((d) => re.test(d.text));
  const durch = zeile(/Mini Adam fährt durch/);
  const psst = zeile(/steht bestimmt ein schöner Brunnen/);
  const wann = zeile(/wann gibt es endlich eine neue Folge/);
  ok(durch && psst && wann, 'die Durchsagen zur Prüfung nach der Folge gibt es nicht mehr');
  const eigene = (key) => ({ ort: key, text: 'Jetzt fehlt nur der Brunnen.', when: 'vorfolge' });
  const orte = { davor: 0, danach: 0, hinten: 0 };
  let folge = null; // die letzte Folge: ihr Ort und wann sie vorbei war
  let frei = 0;
  for (let i = 0; i < 2 * 3600; i++) {
    step(0.5);
    const sec = g.world.trip().section;
    const ort = sec && sec.kind === 'stadt' ? sec.place : -1;
    const ziel = g.navi.target ? g.navi.target.place : -1;
    if (g.tv) folge = { ort: g.tv.place, t: g.t };
    const fits = (d) => g.dsFits(d);
    if (folge && !g.tv && ort === folge.ort) {
      orte.danach++;
      ok(!fits(durch) && !fits(psst) && !fits(eigene(places[ort].key)), `${places[ort].name}, ${Math.round(g.t - folge.t)} s nach der Folge: Der Chat hofft noch auf den Brunnen`);
    } else if (folge && !g.tv && ort < 0 && g.dsHier() === places[folge.ort].key) {
      orte.hinten++;
      ok(!fits(eigene(places[folge.ort].key)), `kurz hinter ${places[folge.ort].name}: Der Chat hofft noch auf den Brunnen dort`);
    } else if (ort >= 0 && !g.tv && !g.folgenOrte.has(places[ort].key) && ort !== g.world.trip().home) {
      const da = ort === ziel || !!g.navi.stopping;
      orte.davor++;
      ok(fits(psst) && fits(eigene(places[ort].key)), `${places[ort].name}: Vor der Folge dort passt „${psst.text}“ nicht`);
      ok(fits(durch) === (!da && g.player.kmh >= 3), `${places[ort].name} (${da ? 'Ziel' : 'Durchfahrt'}, ${Math.round(g.player.kmh)} km/h): „Mini Adam fährt durch“ passt ${fits(durch) ? 'doch' : 'nicht'}`);
    }
    if (folge && !g.tv) {
      // (auf eine Sekunde genau: Die Folge endet zwischen zwei Schritten dieses Abschnitts)
      const her = g.t - folge.t;
      if (Math.abs(her - 300) > 1) ok(fits(wann) === (her > 300), `${Math.round(her)} s nach der Folge: „${wann.text}“ passt ${fits(wann) ? 'schon' : 'nicht'}`);
      if (fits(wann)) frei++;
    }
  }
  ok(orte.davor > 20 && orte.danach > 20 && orte.hinten > 20 && frei > 100, `zu wenig gesehen: ${JSON.stringify(orte)}, „wann endlich“ ${frei}×`);
  console.log(`  nach der Folge: ${JSON.stringify(orte)} halbe Sekunden geprüft`);
}

// --- im Stream über eine Überfahrt: drüben grüßt niemand mehr den Ort davor -----------------------------------------------
// (Code-Audit 11 R61-I7, 22.12.2026: Mit 100 km/h auf dem Zubringer ist der Wagen 34 s nach dem Ortsende drüben, die
// Durchsage zum alten Ort galt 45 s: „Moin Sylt!“ in Niebüll, „Grüße nach Kapstadt“ am Frankfurter Flughafen)
{
  const ueber = {};
  for (const [name, ziel] of [['Sylt', 'Hamburg'], ['Kapstadt', 'Frankfurt am Main'], ['Funchal', 'Frankfurt am Main']]) {
    const von = places.find((p) => p.name === name);
    const nach = places.findIndex((p) => p.name === ziel);
    ueber[name] = 0;
    for (let seed = 701; seed <= 704; seed++) {
      const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true, start: von.node, place: von.i });
      const g = sim.game;
      // der Chat bietet nur auf das Ziel drüben
      const biete = g.navi.overbid;
      g.navi.overbid = function (s, wer, inc, t) {
        return biete.call(this, s, wer, inc, this.targets[nach] || t);
      };
      let da = -1;
      for (let i = 0; i < 400 && (da < 0 || g.t < da + DS.moment); i++) {
        sim.step(0.5);
        const sec = g.world.trip().section;
        if (sec.kind === 'zub' || sec.kind === 'term') g.player.speed = Math.max(g.player.speed, 100 / 3.6);
        if (da < 0 && sec.kind === 'term' && sec.arrival) da = g.t;
      }
      if (da < 0) continue;
      ueber[name]++;
      const spaet = sim.log.speak.find((s) => s.t > da && EIGENE.some((d) => d.ort === von.key && d.text === s.text));
      ok(!spaet, `${name} (Keim ${seed}): ${(spaet?.t - da).toFixed(0)} s nach der Überfahrt kam noch „${spaet?.text}“`);
    }
    ok(ueber[name] >= 3, `${name}: nur ${ueber[name]} von 4 Streams kamen über die Überfahrt`);
  }
  console.log(`  Überfahrten: ${Object.entries(ueber).map(([k, n]) => `${k} ${n}×`).join(', ')}, danach keine Durchsage zum Ort davor`);
}

// --- keine Durchsage bleibt für immer liegen, und bei der Ankunft ist immer noch eine da (durchsagen.js eigene) -----------
// (gefunden von Codex, Durchsicht vom 22.12.2026: „Nächster Halt: Gelnhausen …“ konnte nie kommen, weil die einzige andere
// dort dieselbe Geschichte erzählte; und in Erlangen, Buxtehude und Sankt Tönis blieb für die Ankunft manchmal nur eine
// für Donnerstag, für den späten Abend oder für die Autobahn übrig, und am Ort kam dann keine)
{
  const { game: g, trip } = makeStream({ driver: DRIVERS.mittel, seed: 2, endless: true });
  const D = g.ds;
  D.rnd = () => 0; // der Ort kommt immer zum Zug (DS.ort)
  let section = { kind: 'ab' };
  g.world.trip = () => Object.defineProperties(Object.create(trip), { section: { get: () => section }, position: { value: () => ({ lat: 50, lon: 10, heading: 0 }) } });
  // alles: jedes Stichwort gilt, das im Winter gelten kann · sommer: ein heißer Tag · nichts: keins davon, ein milder Tag im
  // Oktober (bis 31.12.2026 stand hier der 22. Dezember, und da gilt advent)
  const lagen = {
    alles: { tag: '2026-12-24T12:00:00', clock: 22 * 60, regen: 1, grad: -3, schnee: true },
    sommer: { tag: '2027-07-20T12:00:00', clock: 12 * 60, regen: 0, grad: 30, schnee: false },
    nichts: { tag: '2026-10-20T12:00:00', clock: 12 * 60, regen: 0, grad: 12, schnee: false },
  };
  const LAGEN = Object.keys(lagen);
  const bietet = (key, da, lage) => {
    const place = places.findIndex((p) => p.key === key);
    section = da ? { kind: 'stadt', place } : { kind: 'ab' };
    g.navi.target = { place, name: places[place].name };
    g.weltT = g.streamT = new Date(lagen[lage].tag).getTime();
    g.clock = lagen[lage].clock;
    g.weather.level = lagen[lage].regen;
    // (der Abschnitt ist nur ein Platzhalter: Wie kalt es dort ist und ob Schnee liegt, sagt die Lage)
    g.aussenHier = () => lagen[lage].grad;
    g.schneeHier = () => lagen[lage].schnee;
    D.ort = '';
    return D.eigene((d) => g.dsFits(d), g.dsHier(), key, []);
  };
  const nie = [];
  const leer = [];
  let wege = 0;
  for (const { key, name } of places) {
    // noch nichts gesagt: Auf dem Weg oder im Ort ist jede einmal unter denen, die drankommen können
    D.used = new Set();
    const kann = new Set([false, true].flatMap((da) => LAGEN.flatMap((lage) => bietet(key, da, lage))));
    STAPEL.forEach((d, i) => d.ort === key && !kann.has(i) && nie.push(`${name}: „${d.text}“`));
    // was auf dem Weg auch kommt und in welcher Reihenfolge: Im Ort ist noch eine da, an jedem Tag und bei jedem Wetter
    const schon = new Set();
    const weiter = (gesagt) => {
      const k = [...gesagt].sort((a, b) => a - b).join();
      if (schon.has(k)) return;
      schon.add(k);
      wege++;
      D.used = new Set(gesagt);
      if (LAGEN.some((lage) => !bietet(key, true, lage).length)) leer.push(`${name} nach ${gesagt.map((i) => `„${STAPEL[i].text}“`).join(' und ') || 'keiner einzigen'}`);
      const weg = new Set(LAGEN.flatMap((lage) => bietet(key, false, lage)));
      for (const i of weg) weiter([...gesagt, i]);
    };
    weiter([]);
  }
  ok(!nie.length, `${nie.length} eigene Durchsagen können nie kommen: ${nie.slice(0, 5).join(' · ')}`);
  ok(!leer.length, `bei der Ankunft ist ${leer.length}-mal keine mehr übrig: ${leer.slice(0, 5).join(' · ')}`);
  ok(wege > 1000, `nur ${wege} Wege durchgespielt`);
  console.log(`  Auf dem Weg: ${wege} Fälle in ${places.length} Orten durchgespielt, ${nie.length} Durchsagen kommen nie, ${leer.length}-mal ist bei der Ankunft keine mehr übrig`);
}

// --- im Stream: am rechten Ort, jede einmal, und die Orte kommen dran ----------------------------------------------------
{
  const wer = new Map(EIGENE.map((d) => [d.text, d]));
  const chatOrt = new Map(Object.entries(ORT_CHAT).flatMap(([ort, l]) => l.map((x) => [untag(x), ort])));
  const sum = { ds: 0, eigene: 0, chat: 0, orte: 0, gegruesst: 0 };
  for (const [drv, seed] of [['mittel', 21], ['zuegig', 8], ['gemuetlich', 5]]) {
    const sim = makeStream({ driver: DRIVERS[drv], seed, endless: true });
    const g = sim.game;
    // wo der Wagen war (Ort, von, bis) und was gerade Ziel war, zu jeder Durchsage
    const besuche = [];
    const echt = g.ui.durchsage;
    const rec = [];
    const hier = () => (sim.trip.section.kind === 'stadt' ? keyOf(sim.trip.section.place) : '');
    g.ui.durchsage = (label, text, dur, name) => {
      rec.push({ t: g.t, text, hier: hier(), ziel: g.navi.target ? keyOf(g.navi.target.place) : '' });
      return echt(label, text, dur, name);
    };
    for (let k = 0; k < 4 * 60 * 40; k++) {
      sim.step(0.25);
      const h = hier();
      const b = besuche[besuche.length - 1];
      if (h && b && b.ort === h && g.t - b.bis < 1) b.bis = g.t;
      else if (h) besuche.push({ ort: h, von: g.t, bis: g.t });
    }
    const eigene = rec.filter((r) => wer.has(r.text));
    for (const r of eigene) {
      const d = wer.get(r.text);
      const eben = besuche.some((b) => b.ort === d.ort && b.bis <= r.t && r.t - b.bis < DS.moment + 1);
      const tg = tagsOf(d);
      if (tg.includes('drin')) ok(r.hier === d.ort, `${drv} ${seed}: [drin] ${d.ort} außerhalb (in ${r.hier || '–'}): „${r.text}“`);
      else if (tg.includes('unterwegs')) ok(r.ziel === d.ort && r.hier !== d.ort, `${drv} ${seed}: [unterwegs] ${d.ort} nicht auf dem Weg: „${r.text}“`);
      // (aus der Ferne, wenn es zur Lage passt: durchsagen.js FERN, Prüfstand durchsagenruhe-test)
      else ok(r.hier === d.ort || r.ziel === d.ort || eben || FERN.includes(STAPEL.indexOf(d)), `${drv} ${seed}: ${d.ort} weder hier noch Ziel noch eben verlassen (hier ${r.hier || '–'}, Ziel ${r.ziel || '–'}): „${r.text}“`);
    }
    ok(new Set(eigene.map((r) => r.text)).size === eigene.length, `${drv} ${seed}: eine eigene Durchsage kam zweimal`);
    // was eine Durchsage über den Ort erzählt hat, erzählt danach keine zweite und auch der Chat nicht
    const chat = sim.log.chat.filter((c) => chatOrt.has(c.text));
    for (const r of eigene) {
      const { ort } = wer.get(r.text);
      const zweite = eigene.find((x) => x !== r && wer.get(x.text).ort === ort && gleich(ort, x.text, r.text));
      ok(!zweite, `${drv} ${seed}: zwei Durchsagen erzählen dasselbe (${ort}): „${r.text}“ und „${zweite?.text}“`);
      const nach = chat.find((c) => c.t > r.t && chatOrt.get(c.text) === ort && gleich(ort, c.text, r.text));
      ok(!nach, `${drv} ${seed}: der Chat erzählt die Durchsage nach (${ort}): „${r.text}“ und „${nach?.text}“`);
    }
    sum.chat += chat.length;
    const lang = besuche.filter((b) => b.bis - b.von >= 30 && b.bis < g.t - DS.moment);
    sum.ds += rec.length;
    sum.eigene += eigene.length;
    sum.orte += lang.length;
    sum.gegruesst += lang.filter((b) => eigene.some((r) => wer.get(r.text).ort === b.ort)).length;
  }
  const anteil = sum.eigene / sum.ds;
  // (gemessen am 22.12.2026 in 24 Streams zu 40 Minuten: 8 bis 22 je Stream, im Schnitt 16 % der Durchsagen; vorher kam
  // in diesem Takt keine einzige)
  ok(anteil >= 0.06 && anteil <= 0.45, `${sum.eigene} von ${sum.ds} Durchsagen sind eigene der Orte (${(anteil * 100).toFixed(0)} %)`);
  ok(sum.orte >= 6 && sum.gegruesst >= 0.6 * sum.orte, `nur ${sum.gegruesst} von ${sum.orte} durchfahrenen Orten bekamen eine eigene Durchsage`);
  // (gemessen in denselben 24 Streams: 17 bis 50 je Stream, im Schnitt 31)
  ok(sum.chat >= 40, `nur ${sum.chat} eigene Chatzeilen der Orte in drei Streams`);
  console.log(`  Drei Streams zu 40 min: ${sum.eigene} von ${sum.ds} Durchsagen sind eigene der Orte, dazu ${sum.chat} Chatzeilen; ${sum.gegruesst} von ${sum.orte} Orten, in denen Mini Adam mindestens 30 s war, bekamen eine`);
}

console.log(`ortsdurchsagen-test: ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
