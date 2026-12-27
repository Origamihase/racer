// Läden an den Parklücken (der Besitzer am 24.12.2026: „Die Parkplätze in den Orten können bleiben. Zu Weihnachten für
// Weihnachtsmärkte, Das ganze Jahr über für Geschäfte (aus dem Wissensarchiv). Dort können Mitleidskäufe gemacht werden.“
// Und: „An fast jedem Ort sollte ein Mitleidskauf möglich sein“). Rechts hinter dem Brunnen liegt in jedem Ort eine
// Parklücke (world/xxl/plan.js buchtOf). In den 33 Orten mit Weihnachtsmarkt stehen dort von November bis 6. Januar die
// Hütten (data-weihnachtsmarkt.js), sonst und überall sonst ein Laden. Hier steht, welcher es wo ist, was dort gesprochen
// wird und was das Sprachstudio dazu sagt; was es zu kaufen gibt, steht in data-funde.js (EINKAEUFE). Den Laden baut
// world/kit/platzladen.js, in den Ort stellt ihn world/kit/platzladen-plan.js, die Szene führt game/marktkauf.js.
// Prüfstand: tools/platzladen-test.mjs.
import { EINKAEUFE } from './data-funde.js';
import { GESCHAEFT, SCHLIMMER } from './data-weihnachtsmarkt.js';

/**
 * Die Arten (Schlüssel wie in data-funde.js LAEDEN): ein – so nennt ihn das Sprachstudio, name – so steht er am Rand,
 * teil – so oft steht er dort, wo es keinen Grund für einen bestimmten gibt, im Verhältnis zu den anderen (0: nie).
 * kueste: nur in Orten am Meer. lettern: Seine Schrift ist aus Buchstaben gebaut, in Ländern mit Linksverkehr stünde sie
 * verkehrt herum da.
 */
export const LADEN_ARTEN = {
  laFamila: { ein: 'La Famila', name: 'La Famila', teil: 0 },
  diner: { ein: 'das freche Diner', name: 'Zum Unfreundlichen', teil: 0, lettern: true },
  shopBakery: { ein: 'eine Bäckerei', name: 'Bäckerei', teil: 3 },
  shopIce: { ein: 'eine Eisdiele', name: 'Eisdiele', teil: 2 },
  shopCafe: { ein: 'ein Café', name: 'Café', teil: 2 },
  shopKiosk: { ein: 'ein Kiosk', name: 'Kiosk', teil: 3 },
  shopBooks: { ein: 'ein Buchladen', name: 'Buchladen', teil: 2 },
  shopFlowers: { ein: 'ein Blumenladen', name: 'Blumenladen', teil: 2 },
  shopToys: { ein: 'ein Spielzeugladen', name: 'Spielzeugladen', teil: 3 },
  shopVeg: { ein: 'ein Gemüseladen', name: 'Gemüseladen', teil: 2 },
  shopDoner: { ein: 'ein Imbiss', name: 'Imbiss', teil: 2 },
  shopPizza: { ein: 'eine Pizzeria', name: 'Pizzeria', teil: 2 },
  shopElectro: { ein: 'ein Elektroladen', name: 'Elektroladen', teil: 2 },
  andenken: { ein: 'ein Andenkenstand', name: 'Andenken', teil: 3, kueste: true, lettern: true },
  scambetrug: { ein: 'ein Scambetrugsstand', name: 'Scambetrugstüten', teil: 3, lettern: true },
};

/**
 * Wo Adam selbst etwas gekauft oder bestellt hat (Schlüssel: places[].key): laden – der Laden dazu, t – diese Erinnerungen stehen
 * dort zur Wahl (EINKAEUFE). Überall sonst wählt world/kit/ladenwahl.js den Laden so, dass Nachbarorte
 * verschiedene haben. Belege: data-funde.js und die Quellen in LADEN_SZENE.
 */
export const LADEN_ORTE = {
  'Sinsheim - Reihen': { laden: 'shopBakery', t: ['einen Tortenboden'] },
  'Bay Lake': { laden: 'shopBakery', t: ['eine Riesenbrezel'] },
  Bludenz: { laden: 'shopBakery', t: ['eine Tüte Kekse'] },
  Weingarten: { laden: 'shopBakery', t: ['ein Lebkuchenherz'] },
  Darmstadt: { laden: 'shopIce', t: ['einmal Himmelblau'] },
  // Der erste Eintrag ist der Kauf von damals, den das Studio nennt. Die Karte kennt der Chat aus New York.
  Gifhorn: { laden: 'laFamila', ersetzt: 'shopIce', t: ['einen kostenfreien Einkaufswagen', 'eine Guthabenkarte'] },
  Augsburg: { laden: 'shopIce', t: ['eine Zuckerwatte'] },
  // (dort kaufte er auch Verkehrsschilder, Seifenblasen und ein Pizza-Eis, aber Bananensaft ist Bananensaft)
  Buxtehude: { laden: 'shopCafe', t: ['eine Menge Bananensaft'] },
  'Newport Beach': { laden: 'shopCafe', t: ['einen Kakao'] },
  Miami: { laden: 'shopCafe', t: ['ein Baumgetränk'] },
  Dortmund: { laden: 'shopKiosk', t: ['eine gemischte Tüte'] },
  Dettenheim: { laden: 'shopKiosk', t: ['ein warmes Trinkpäckchen'] },
  'München': { laden: 'shopKiosk', t: ['indische Kekse'] },
  'Frankfurt am Main': { laden: 'shopBooks', t: ['einen lustigen Krimi'] },
  Ravensburg: { laden: 'shopFlowers', t: ['eine Blume ohne Topf'] },
  Bern: { laden: 'shopToys', t: ['zwei Sammelkarten', 'eine Okarina'] },
  'Zürich': { laden: 'shopKiosk', t: ['eine teure Schokolade'] },
  'Saarbrücken': { laden: 'shopCafe', t: ['einen Crêpe mit Marzipan'] },
  'Freiburg im Breisgau': { laden: 'shopCafe', t: ['ein Stück Käsekuchen'] },
  'Bad Godesberg': { laden: 'shopIce', t: ['zwei leere Waffeln'] },
  Montpellier: { laden: 'shopBooks', t: ['ein kleines Wörterbuch'] },
  Hannover: { laden: 'shopToys', t: ['den 100er-Würfel'] },
  Essen: { laden: 'shopVeg', t: ['drei Bananen'] },
  Berlin: { laden: 'shopVeg', t: ['eine Berliner Birne'] },
  'Köln': { laden: 'shopDoner', t: ['zwei leere Dönerfladen'] },
  Dresden: { laden: 'shopDoner', t: ['Currywurst, Stufe 2'] },
  Fulda: { laden: 'shopDoner', t: ['eine Currywurst'] },
  Osaka: { laden: 'shopDoner', t: ['genau 15 Pommes'] },
  // Chicago, 17.07.2024 (MZrSvK8ITH8). Vorher wurde der Laden hier unter allen Arten ausgewählt.
  Chicago: { laden: 'diner', ersetzt: null, t: ['einen Riesen-Brownie', 'einen Unmöglich-Burger', 'den kleinsten Eisbecher der Welt'],
    ansage: 'Im Diner ist die Bedienung mit Absicht unfreundlich. Rechts am Brunnen ist noch eine Parklücke frei.' },
  'New York City': { laden: 'shopPizza', t: ['eine 99-Cent-Pizza'] },
  Wiesbaden: { laden: 'shopPizza', t: ['eine Pizza Funghi'] },
  Ingolstadt: { laden: 'shopElectro', t: ['eine Fernbedienung'] },
  London: { laden: 'shopElectro', t: ['HDMI-Kabel Nummer 6'] },
  'VVG der Stadt Riedlingen': { laden: 'shopElectro', t: ['Megafon-Batterien'] },
  Basel: { laden: 'andenken', t: ['einen Magneten'] },
  'Timmendorfer Strand': { laden: 'andenken', t: ['einen Magneten'] },
  Funchal: { laden: 'andenken', t: ['eine Madeira-Mütze'] },
  Bremen: { laden: 'andenken', t: ['einen Roland'] },
  // seine eigenen Stände: CAGGTUS 2024 in Leipzig, Polaris 2025 in Hamburg; die Retourentüten gab es 2026 in Leipzig
  Leipzig: { laden: 'scambetrug', t: ['eine Scambetrugstüte'] },
  Hamburg: { laden: 'scambetrug', t: ['eine Scambetrugstüte'] },
  // (die Stadt aus seiner Idee: Dort war er nie, also sagt das Studio auch nicht „hier ging es schon mal um …“)
  'SkylineTV-LIVE-Stadt': { laden: 'scambetrug', t: ['eine Scambetrugstüte'], erdacht: true },
};

// Sätze, die Adam zu Mitleidskäufen gesagt hat und die in jeden Laden passen (GESCHAEFT, SCHLIMMER: data-weihnachtsmarkt.js)
const SCHREIEN = 'Hier schreien einige Sachen wirklich nach ein paar Mitleidskäufen.'; // qB0bojQho3Y 10:31
const UEBERLEGT = 'Ja, ich habe auch gerade überlegt, ob wir einen Mitleidskauf machen.'; // hhPOoKabqu0 24:54
const GEFUEHLT = 'Ich glaube, ich habe so einen Mitleidskauf noch nie so sehr gefühlt.'; // XRwjv__9TuI 1:22:41
const STAND = '… ich kann nie von so einem Stand weggehen, ohne was zu kaufen.'; // scseaZ5VoeQ 4:54
const GEWISSEN = '… irgendwas muss ich doch jetzt kaufen. Mein Gewissen.'; // scseaZ5VoeQ 5:05

/**
 * Der Einkauf als Szene, gebaut wie am Weihnachtsmarkt (data-weihnachtsmarkt.js MARKT_SZENE, dort steht, was rede, dazu,
 * 'chat' und ding sind): je Einkauf (EINKAEUFE t) wer was sagt. Jeder Satz ist wirklich so gefallen, meist genau bei diesem
 * Einkauf; q nennt die Stellen. adam sagt nur, was Adam gesagt hat, stand nur, was die anderen sagten. c: die Zeile
 * danach im Chat, wenn die aus EINKAEUFE einen der Sätze wiederholen würde. auspacken: Danach macht er auf, was er gekauft
 * hat (SCAMTUETE).
 */
export const LADEN_SZENE = {
  'einen kostenfreien Einkaufswagen': {
    ding: 'einkaufswagen', rede: [['adam', 'Ich würde wahnsinnig gerne jemandem einen Einkaufswagen abkaufen …', 'chat'], ['adam', 'Hallo, ich kaufe Ihnen den ab.']],
    dazu: 'Ich habe jetzt noch einen Euro übrig.', q: 'XsAC2aZgJEk?t=3669 hsQVikM5sw8?t=304 hsQVikM5sw8?t=275 XsAC2aZgJEk?t=3593',
  },
  'eine Guthabenkarte': {
    ding: 'guthabenkarte', rede: [['adam', 'Kann ich mit … Guthabenkarte bezahlen?'], ['adam', 'Ich nehme die Kreditkarte.']],
    dazu: 'Also alles, was man braucht, um irgendwas zu kaufen.', q: 'kXXd296H_pE?t=275 XsAC2aZgJEk?t=2881',
  },
  // Chicago, 17.07.2024 (MZrSvK8ITH8, Pakete 04 und 88). Die Frechheiten sind dort Teil der Vorstellung.
  'einen Riesen-Brownie': {
    ding: 'brownie', rede: [['stand', 'USA! USA! Alles ist groß hier!'], ['adam', 'Sie werden langsam ganz schön freundlich, das gefällt mir nicht.']],
    dazu: 'Die hat gelächelt, die gehört nicht in den Laden hier.', q: 'MZrSvK8ITH8?t=669 MZrSvK8ITH8?t=677 MZrSvK8ITH8?t=853',
  },
  'einen Unmöglich-Burger': {
    ding: 'burger', rede: [['stand', 'Hier ist Ihr Unmöglich-Burger. Genauso unmöglich wie Sie sind.']],
    dazu: 'Mit solchen Leuten kann ich im Stream arbeiten.', q: 'MZrSvK8ITH8?t=176 MZrSvK8ITH8?t=154',
  },
  'den kleinsten Eisbecher der Welt': {
    ding: 'sundae', rede: [['adam', 'Gebe ich mehr Trinkgeld, wenn Sie unfreundlich sind?'], ['stand', 'Unfreundlich.']],
    dazu: '… ich freue mich darauf, die Pommes in das Eis zu dippen.', q: 'MZrSvK8ITH8?t=130 MZrSvK8ITH8?t=575',
  },
  // --- Bäckerei
  'einen Tortenboden': {
    ding: 'tortenboden', rede: [['adam', '… ich soll den Tortenboden ganz links nehmen. Was kostet der?'], ['stand', 'Vier fünfzig.']], dazu: 'Kann man den so pur essen?',
    c: '„… ist Biskuit, kann man pur essen, ist kein Problem“ 🎂', q: 'DpMZB71JMDM?t=515',
  },
  'eine Riesenbrezel': { ding: 'brezel', rede: [['adam', 'Das ist schon eine große Brezel und so.', 'chat']], dazu: 'Aber man müsste die beschmieren.', q: '0yXq7OvClrE?t=1656' },
  'einen Erdbeerkuchen': {
    ding: 'erdbeerkuchen', rede: [['adam', GESCHAEFT]], dazu: 'Ich fange mal mit dem Erdbeerkuchen an.', c: 'Den hat sich der Chat auch schon von Adam gewünscht, da war er sich „weitgehend einig“ 🍓', q: 'DpMZB71JMDM?t=525 y5eaT0EBdb0?t=139',
  },
  'ein Herz mit der Kröte': { ding: 'kroetenherz', rede: [['adam', 'Ich nehme das mit der Kröte.']], dazu: '6 Euro für so ein kleines Teil, das ist ziemlich viel Kohle.', q: 'tsrvTDiWvLI?t=7848 tsrvTDiWvLI?t=7841' },
  'eine Tüte Kekse': { ding: 'kekse', rede: [['adam', 'Oh, dann würde ich sie vielleicht käuflich erwerben.'], ['adam', 'Ist die Packung groß?']], dazu: 'Jetzt muss ich erst mal kurz klarkommen.', q: 'ynuKJTaPL-g?t=62' },
  'ein Lebkuchenherz': {
    ding: 'herz', rede: [['adam', 'Dieses hier, ich bin eigentlich blond, würde ich gerne kaufen.']], dazu: 'Ja, das ist doch mal cool, oder, lieber Chat?',
    c: 'Auf dem Herz steht, dass er eigentlich blond ist: „… weil damit kann keiner was anfangen“ ❤️😂', q: '-G9wmvZePkU?t=389 -G9wmvZePkU?t=379 -G9wmvZePkU?t=513',
  },
  // --- Eisdiele
  'einmal Himmelblau': {
    ding: 'himmelblau', rede: [['adam', 'Hallo, ich brauche dringend ein Eis.'], ['stand', 'Becher oder Waffel?']], dazu: 'Habe ich Himmelblau bestellt?',
    c: 'Himmelblauer geht es nicht! Im Stream hieß es trotzdem: „Du kannst es ja reklamieren“ 😂🍨', q: 'Sjnbu_zuts4?t=1916 Sjnbu_zuts4?t=2140',
  },
  // (der Satz danach fiel an einem Stand mit Zuckerwatte in der Schweiz)
  'eine Zuckerwatte': {
    ding: 'zuckerwatte', rede: [['adam', 'Ich brauche dringend eine kleine Zuckerwatte.'], ['stand', 'Die wird frisch gemacht.']], dazu: SCHLIMMER,
    c: 'Seine Zuckerwatte in der Schweiz hat 4 Franken gekostet, „das entspricht 3,96 Euro“ 😋😂', q: 'EX5z_mABKS4?t=14071 3-VHUGBulVs?t=165',
  },
  'zwei Kugeln Eis': {
    ding: 'zweikugeln', rede: [['adam', '… und vielleicht haben Sie irgendwas voll Ekliges.'], ['stand', 'Ich mag keinen Kaffee als Eis.']], dazu: '… das ist gut, weil ich mag selbst keinen Kaffee.', q: 'RfkZOFol_3Q?t=1108',
  },
  'zwei leere Waffeln': {
    ding: 'leerewaffeln', rede: [['adam', 'Ich hätte gerne zwei leere Waffeln. Also die kann man ja kaufen, oder?'], ['stand', 'Nein, im Moment …']], dazu: 'Ich würde auch 20 Cent dafür bezahlen, oder so.', c: 'In Bad Godesberg nahm er dazu noch „zwei richtige Eis“ 🍦😂', q: 'DzLLyDbcqIA?t=5980 DzLLyDbcqIA?t=5997 DzLLyDbcqIA?t=5956',
  },
  // --- Café
  'eine Menge Bananensaft': {
    ding: 'bananensaft', rede: [['adam', 'Haben Sie Bananensaft?'], ['stand', 'Eine Menge.'], ['adam', 'Dann würde ich gerne eine Menge bekommen.']], dazu: 'Prost, lieber Chat.',
    c: 'Trinkt er den nur als Gag? Antwort im Stream: „Nee, ich denke, der schmeckt dir wirklich“ 🍌', q: 'xiTq20NvYaM?t=11060 xiTq20NvYaM?t=11319 xiTq20NvYaM?t=11354',
  },
  'einen Kakao': {
    ding: 'kakao', rede: [['adam', 'Kaffee trinke ich halt nicht. Hast du Tee oder Kakao oder sowas?'], ['stand', 'Kakao.']], dazu: GEFUEHLT, c: 'Kaffee trinkt er nicht mal aus Mitleid ☕😂', q: '8JEVx0MEb7U?t=2 XRwjv__9TuI?t=4953',
  },
  'ein Baumgetränk': { ding: 'baumgetraenk', rede: [['adam', 'Ich bin auch sehr gespannt.']], dazu: 'Ich trinke jetzt ja einen Baum.', q: 'ci4FQHyDId4?t=1115' },
  'einen Crêpe mit Marzipan': {
    ding: 'crepemarzipan', rede: [['adam', 'Dann würde ich den Crêpe mit Marzipan nehmen.']], dazu: '… ich bin hier nur hergefahren wegen dem Crêpe.',
    c: 'Adam: „Die Leute haben nämlich noch nie einen Crêpe gesehen“, jedenfalls keinen so günstigen 🥞😂', q: 'UOBSMzpMcIM?t=9006 UOBSMzpMcIM?t=9307 UOBSMzpMcIM?t=9026',
  },
  'ein Stück Käsekuchen': { ding: 'kaesekuchen', rede: [['adam', 'Wir müssen gleich den Kuchen probieren.', 'chat']], dazu: '… es schmeckt einfach nach frischem Käsekuchen.', q: 'tuHA0o8rMTY?t=623 tuHA0o8rMTY?t=636' },
  // --- Kiosk
  'sieben Gummipilze': { ding: 'gummipilze', rede: [['adam', '… von diesen Pilzen nehme ich ungefähr sieben Stück.']], dazu: SCHLIMMER, q: 'Sjnbu_zuts4?t=10664 3-VHUGBulVs?t=165' },
  'eine gemischte Tüte': {
    ding: 'gemischtetuete', rede: [['adam', '… ich brauche zwei weiße Mäuse, ein Pfirsich und ein Frosch.'], ['stand', 'Zwei Mäuse?']], dazu: 'Hoffentlich hat irgendjemand am Livestream mitgerechnet.', q: 'ul7OBS7nqoM?t=7330 ul7OBS7nqoM?t=7401',
  },
  // (die zweite Lesung am 24.12.2026: Gemeint war ein Trinkpäckchen, der Markenname fehlt hier)
  'ein warmes Trinkpäckchen': {
    ding: 'trinkpaeckchen', rede: [['adam', 'Würdest du mir einen Euro leihen …?'], ['stand', 'Oh, da habe ich leider keine mehr da.'], ['adam', 'Also wenn Sie die warme loswerden wollen, nehme ich die auch.']],
    dazu: 'Ich koche ja innerlich sowieso.', c: 'Kalt war keins mehr da: „Nein, nein, das ist so warm, das kocht da schon“ 🥵😂', q: 'JSuTsiSuUBg?t=1645',
  },
  'indische Kekse': {
    ding: 'indischekekse', rede: [['adam', 'Ich wollte nicht rausgehen, ohne etwas zu kaufen.']], dazu: '… indische Kekse, teils aus Britannien, keine Ahnung.', c: 'Eigentlich suchte er einen Kiosk mit Lotto. Jetzt hat er halt Kekse 😂🍪', q: 'tsrvTDiWvLI?t=2801',
  },
  'ein Los ohne Nieten': { ding: 'los', rede: [['adam', '… ich sehe den sogenannten Mitleidskauf bei uns: Lose ohne Nieten.', 'chat']], dazu: '… mit euch so als Chat fühle ich mich manchmal wie so ein Daddy …', q: 'wRWwTjtKUaw?t=33' },
  'eine teure Schokolade': { ding: 'schokolade', rede: [['adam', GESCHAEFT]], dazu: 'Das ist, glaube ich, die teuerste Schokolade, die ich je gekauft habe.', q: 'O5l2BqdxN4k?t=498 y5eaT0EBdb0?t=139' },
  // --- Buchladen
  'ein Buch, innen leer': { ding: 'leeresbuch', rede: [['adam', 'Ich möchte Flexbücher kaufen, also Bücher, die im Regal gut aussehen.']], dazu: 'Und dann steht es nur im Schrank rum.', q: 'm6b4QakM_kM?t=630 m6b4QakM_kM?t=614' },
  'eine Frosch-Postkarte': { ding: 'froschkarte', rede: [['adam', 'Ja, ich kaufe immer lieber bei kleinen Händlern.']], dazu: 'Eine Postkarte mit einem Frosch drauf.', q: 'm6b4QakM_kM?t=1482 m6b4QakM_kM?t=797' },
  'einen lustigen Krimi': {
    ding: 'krimi', rede: [['adam', '… wenn das so weitergeht, dann ist ja irre lustig.'], ['stand', 'Ein lustiger Krimi.'], ['adam', 'Ich kauf das.']], dazu: 'Ich fühle mich intellektuell … Guckt doch her, ich lese, ich lese.', q: 'er_-avMUSic?t=923 er_-avMUSic?t=940',
  },
  'ein kleines Wörterbuch': { ding: 'woerterbuch', rede: [['adam', '… weil ich mich orientieren wollte.', 'chat']], dazu: 'Mein Französisch ist halt ein bisschen eingerostet.', q: '5LuiPJK5fo4?t=1388' },
  // --- Blumenladen
  'eine Rose': {
    ding: 'rose', rede: [['adam', 'Oh, eine Rose. Ist diese Rose kostenpflichtig?'], ['stand', 'Geschenkt für dich.'], ['adam', 'Warte, hier sind zwei Euro.']],
    dazu: 'Ich frage mich, ob … die wirklich nach gar nichts riecht.', q: '_kStNUwezjY?t=368 _kStNUwezjY?t=403',
  },
  'eine Blume ohne Topf': { ding: 'blume', rede: [['adam', 'Kann ich die Blume haben? Die hier?'], ['stand', 'Ja, fünf Euro für die eine Blume hier.'], ['stand', 'Aber ohne Topf.']], dazu: 'Ohne Topf, okay.', q: '-G9wmvZePkU?t=785' },
  'einen Blumentopf': {
    ding: 'blumentopf', rede: [['adam', GESCHAEFT], ['stand', 'Ist das ein Blumentopf oder ist das ein Aschenbecher?']], dazu: 'Ja, das weiß ich gar nicht, ehrlich gesagt.',
    c: 'Das Original kommt aus Heide: „Das war ein Mitleidskauf“ 🌱❤️', q: 'jKAoJwmRK3o?t=433 y5eaT0EBdb0?t=139',
  },
  'einen Plapperkaktus': {
    ding: 'plapperkaktus', rede: [['adam', 'Mach mich billiger, ich koste acht Euro!']], dazu: SCHLIMMER, c: 'Der Kaktus plappert alles nach. Nur das wollte er dem Verkäufer nicht sagen 🌵😂', q: 'wiki:20.02.2022_Auf_dem_Flohmarkt 3-VHUGBulVs?t=165',
  },
  // --- Spielzeugladen
  Verkehrsschilder: { ding: 'verkehrsschilder', rede: [['adam', 'Ja, ich nehme die Verkehrsschilder aus Holz. Die finde ich gut.']], dazu: 'Und diese Verkehrsschilder lasse ich nicht mehr los.', q: 'xiTq20NvYaM?t=1035 xiTq20NvYaM?t=935' },
  Seifenblasen: {
    ding: 'seifenblasen', rede: [['adam', 'Ja, nehme ich Rot und Gelb.']], dazu: 'Ich weiß auch nicht, wie ich jetzt auf einmal auf so viel Geld komme.', c: 'In Buxtehude waren es am Ende 95,22 €. Für Spielzeug! 🧾😂', q: 'xiTq20NvYaM?t=1162 xiTq20NvYaM?t=1336',
  },
  'zwei Sammelkarten': { ding: 'sammelkarten', rede: [['adam', 'Ich nehme einfach die beiden.'], ['stand', 'Kein Problem.']], dazu: 'Ich verstehe jetzt ein bisschen den Hype hinter diesem Sammeln.', q: 'kGGewwvJBLs?t=736' },
  'den Riesenflummi': { ding: 'flummi', rede: [['adam', SCHREIEN, 'chat']], dazu: 'Dann habe ich für euch einen sehr großen Flummi-Ball …', q: 'qprz8VpPekI?t=472 qB0bojQho3Y?t=631' },
  'den 100er-Würfel': {
    ding: 'wuerfel', rede: [['adam', 'Sicherlich gibt’s bald auch Würfel mit 100 Seiten, oder?'], ['adam', 'Gekauft.']], dazu: 'Der kann natürlich richtig rollen, weil der ist wie ein Golfball oder so.', q: 'gZIZq9Ia09I?t=1140 gZIZq9Ia09I?t=1169',
  },
  'eine Okarina': { ding: 'okarina', rede: [['adam', 'Wie geil ist das denn?']], dazu: 'Partypeople, meine erste Okarina.', q: 'jrDdSK-KP8A?t=511 jrDdSK-KP8A?t=536' },
  // --- Gemüseladen
  'drei Bananen': { ding: 'bananen', rede: [['adam', 'Drei Bananen und eine Tomate. Eine, und nur so eine ganz kleine.'], ['stand', 'Ich guck noch mal im Lager.']], dazu: STAND, q: 'IiaUppeq5as?t=582 scseaZ5VoeQ?t=294' },
  'eine Pfeffergurke': { ding: 'gurke', rede: [['stand', 'Sehr gepfeffert, ja?'], ['adam', 'Aber was ist, wenn ich das nicht schaffe?']], dazu: 'Das ist ja voll ein geiler Snack für zwei Euro.', q: 'pgo5rmDcsbI?t=1776' },
  'einen Apfel': { ding: 'apfel', rede: [['adam', '… fällt der Apfel wirklich nicht weit weg vom Stamm?'], ['stand', 'Das weiß ich nicht.']], dazu: STAND, q: '7EESxS1l9fA?t=875 scseaZ5VoeQ?t=294' },
  'eine Berliner Birne': { ding: 'birne', rede: [['adam', 'Hey, ich brauch schnell eine Birne. Das ist dringend.']], dazu: 'Schöne Berliner Birne, die auch keiner angetatscht hat.', q: 'sczCF5oOubM?t=1180 sczCF5oOubM?t=1127' },
  'eine Ananas': { ding: 'ananas', rede: [['adam', 'Ich bin ein unsicherer Mensch, deswegen dauert das ein bisschen …']], dazu: STAND, q: 'sczCF5oOubM?t=1113 scseaZ5VoeQ?t=294' },
  'eine Melone': { ding: 'melone', rede: [['adam', 'Habt ihr Melonen?']], dazu: '… ich kann jetzt nicht anfangen, mit einer Melone durch die Gegend zu rennen.', q: 'sczCF5oOubM?t=1073 sczCF5oOubM?t=1079' },
  // --- Imbiss
  'zwei leere Dönerfladen': {
    ding: 'fladen', rede: [['adam', 'Wir würden nur zwei Brötchen kaufen.'], ['stand', 'Und Fleisch. Und alles.'], ['adam', 'Einfach nur das Brot.']], dazu: 'Also quasi das Dönerbrot zum Aufklappen.', q: 'JntdW7LG-h4?t=10722',
  },
  'Currywurst, Stufe 2': {
    ding: 'currywurst2', rede: [['adam', 'Können wir einfach heimlich so tun, als hätten wir eine Stufe 4 bestellt?'], ['stand', 'Ja, ist aber die falsche Stufe hier, ne?']],
    dazu: 'In Wirklichkeit ist es eine weitere Stufe 2, und es würde keiner mitbekommen.', q: 'raFqj8-ygZ0?t=3874',
  },
  'eine Currywurst': { ding: 'currywurst', rede: [['stand', 'Würdest du uns vielleicht auch eine Currywurst ausgeben?'], ['adam', 'Wie viele wollt ihr haben?']], dazu: 'Ach ja, die Currywurst. Sorry.', q: 'SCftwqZKT1U?t=825 SCftwqZKT1U?t=879' },
  'genau 15 Pommes': { ding: 'pommes', rede: [['adam', UEBERLEGT, 'chat']], dazu: 'Ich habe gedacht, ich kriege gerade den Rest.', q: 'KnjQ5gSVLlI?t=38 hhPOoKabqu0?t=1494' },
  'eine große Pommes': { ding: 'grossepommes', rede: [['adam', '… ich nehme jetzt auch noch eine Pommes, und dann ist auch mal Schluss hier.']], dazu: 'Ich hatte wirklich noch kein Abendbrot.', q: 'ul7OBS7nqoM?t=4311 ul7OBS7nqoM?t=4324' },
  // --- Pizzeria
  'eine Pizza Funghi': {
    ding: 'pizza', rede: [['adam', 'Okay, ich würde Funghi nehmen. Auf der Funghi ist ein bisschen Salami, oder?'], ['stand', 'Nee.']], dazu: 'Ah, cool, dann würde ich die nehmen.',
    c: 'Am Stand hieß es zu Adam: „Du machst doch Werbung für uns, eigentlich müsste ich dich bezahlen“ 🍕😂', q: '3B4N3bsBl7s?t=985 3B4N3bsBl7s?t=1032',
  },
  'eine 99-Cent-Pizza': {
    ding: 'pizzastueck', rede: [['adam', 'Das muss seriös sein.', 'chat'], ['adam', 'Okay, ich gebe die eins fünfzig. Okay, kein Problem.']], dazu: 'Hier sind auch keine Preise mit 99 Cent.', c: '99 Cent stand dran, 1,50 hat er bezahlt 🍕😂', q: 'kXc8jkQ2MP0?t=189 kXc8jkQ2MP0?t=219',
  },
  'ein Pizza-Eis': {
    ding: 'pizzaeis', rede: [['stand', 'Ich hab Pizza-Eis.'], ['adam', 'Pizza-Eis?'], ['stand', 'Das ist gemacht wie Eis, aber es ist aus Eis.']], dazu: 'Ja, Eis ist ja auch ein interessantes Abendessen.',
    c: 'Adam: „Ich dachte vielleicht Pizza, aber wenn es jetzt keine Pizza mehr gibt, dann …“ 😂', q: 'xiTq20NvYaM?t=11986',
  },
  'Pizza-Popcorn': {
    ding: 'pizzapopcorn', rede: [['adam', 'Nach welcher Pizza schmeckt es, fragt jemand im Chat.', 'chat']], dazu: 'Das ist ein Traumpopcorn. Da kannst du alles reindeuten.',
    c: 'Pizza-Popcorn: „also sehr anders als normaler Popcorn“ 🍿😂', q: 'NB2QUngc59o?t=1170 NB2QUngc59o?t=1155',
  },
  // --- Elektroladen
  'eine Fernbedienung': { ding: 'fernbedienung', rede: [['adam', 'Steuert bis zu vier Geräte. Das ist bestimmt ohne alles.', 'chat']], dazu: 'Ich will meine Idee verwirklichen. Das ist eine neue Business-Idee.', q: 'iFPh4Q1aXaY?t=9728' },
  // (flackerte das Bild grün, hieß das im Stream „Frosch“)
  'HDMI-Kabel Nummer 6': { ding: 'hdmi', rede: [['adam', SCHREIEN, 'chat']], dazu: 'Weil das sechste Kabel, das ich gekauft habe, ein richtig gutes ist.', c: 'Das Kabel davor hat grün geflackert. Das hieß dann „Frosch“ 🐸📺😂', q: 'u8sHNWmPoNY?t=3647 qB0bojQho3Y?t=631' },
  'Megafon-Batterien': { ding: 'batterien', rede: [['adam', GEWISSEN, 'chat']], dazu: '… ich habe genau das gleiche Megafon im Auto, aber ohne Batterien.', c: 'Endlich hört man das Megafon auch wieder 📣😂', q: 'ioMFRR0NN_8?t=430 scseaZ5VoeQ?t=305' },
  'USB-Kabel Nummer 10': {
    ding: 'usbkabel', rede: [['adam', 'Ich kaufe ein USB-Kabel, weil ich das zum zehnten Mal irgendwie verranzt habe …']], dazu: '… um dann nach Hause zu kommen, wo neun andere Kabel warten.', c: 'Dann sind es jetzt zehn. Und wo liegen die? 🔌😂', q: 'dEbgyKT-xbo?t=14436',
  },
  'Internet auf CD-ROM': {
    ding: 'cdrom', rede: [['adam', GESCHAEFT]], dazu: 'Irgendjemand muss den Müll ja kaufen!', c: 'Die Zugangssoftware für Modems, vom Flohmarkt 2022 💿😂', q: 'wiki:13.03.2022_Auf_dem_Flohmarkt y5eaT0EBdb0?t=139',
  },
  // --- Andenken
  'einen Magneten': {
    ding: 'magnet', rede: [['adam', 'Ich habe sehr lange Magnete gesammelt.'], ['stand', 'Kühlschrankmagnete?'], ['adam', 'Genau.']], dazu: 'Das Problem bei mir ist, die haben zu viel Platz benötigt.',
    c: 'Und jetzt? „Dann habe ich sie in eine Kiste gepackt.“ Da passt noch einer rein 🧲📦😂', q: 'lbItN-BYlKE?t=231 lbItN-BYlKE?t=249',
  },
  'eine Madeira-Mütze': { ding: 'madeiramuetze', rede: [['stand', 'Das hier sind diese typischen Madeira-Mützen.']], dazu: GEFUEHLT, q: 'Sj7YzOXpNjc?t=470 XRwjv__9TuI?t=4953' },
  'bunte Socken': {
    ding: 'socken', rede: [['adam', '… muss man ein bisschen auch Socken mit Zitrone und Kirschen haben.']], dazu: '… eins der praktischsten Sachen, die ich jemals in dem Stream gekauft habe.', c: 'Die braucht man „als junger Mann“, sagt Adam 🧦😂', q: 'ynuKJTaPL-g?t=303 ynuKJTaPL-g?t=299',
  },
  'einen Roland': { ding: 'roland', rede: [['adam', GESCHAEFT], ['stand', 'Soll ich es einpacken?']], dazu: '… dann sieht’s so aus, als wenn mir jemand was geschenkt hat.', q: 'ooln78a8Hw0?t=1901 y5eaT0EBdb0?t=139' },
  // --- Scambetrugstüte: Das Gespräch fiel 2026 in Leipzig, an einem Stand mit Retourentüten
  'eine Scambetrugstüte': {
    ding: 'scamtuete', rede: [['stand', 'Wichtig ist, der Warenwert ist immer höher als wie der Kaufpreis.'], ['adam', 'Das ist super.']], dazu: 'Ach so, das öffnen wir hier direkt zusammen.', auspacken: true, q: 'H8FS-SJu4rQ?t=15 H8FS-SJu4rQ?t=31',
  },
};

/** Was es im Laden dieser Art im Ort key zu kaufen gibt (EINKAEUFE): örtliche Stücke und allgemeine mit einer Szene. */
export function ladenDinge(laden, key) {
  const hier = LADEN_ORTE[key]?.laden === laden ? LADEN_ORTE[key].t : null;
  return EINKAEUFE.filter((e) => {
    if (e.laden !== laden || !LADEN_SZENE[e.t]) return false;
    return !e.ort || !!hier?.includes(e.t);
  });
}

/**
 * Was das Sprachstudio zum Laden sagt (game/marktkauf.js ansage). vorn: auf dem Weg dorthin, {ein} ist der Laden
 * (LADEN_ARTEN); hier: in den Orten aus LADEN_ORTE, {t} ist, was es dort gibt. Wie man einparkt, sagt es wie am
 * Weihnachtsmarkt (MARKT_STUDIO rein, steht, ruhig).
 */
export const LADEN_STUDIO = {
  vorn: [
    'Zeit für einen Mitleidskauf! Rechts am Brunnen ist {ein}, davor ist eine Parklücke frei.',
    'Rechts am Brunnen ist {ein}. Da ist noch eine Parklücke frei.',
    'Ich sehe den sogenannten Mitleidskauf! Rechts am Brunnen ist {ein}, davor ist eine Parklücke frei.', // wRWwTjtKUaw 0:33
    'Hier schreien einige Sachen nach einem Mitleidskauf! Rechts am Brunnen, eine Parklücke ist noch frei.', // qB0bojQho3Y 10:31
  ],
  hier: [
    'Hier ging es schon mal um {t}! Rechts am Brunnen ist {ein}, davor ist eine Parklücke frei.',
    'Mitleidskauf! Hier ging es schon mal um {t}. Rechts hinter dem Brunnen ist eine Parklücke frei.',
  ],
};
