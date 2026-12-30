// Läden an den Parklücken (der Besitzer am 24.12.2026: „Die Parkplätze in den Orten können bleiben. Zu Weihnachten für
// Weihnachtsmärkte, Das ganze Jahr über für Geschäfte (aus dem Wissensarchiv). Dort können Mitleidskäufe gemacht werden.“
// Und: „An fast jedem Ort sollte ein Mitleidskauf möglich sein“). Rechts hinter dem Brunnen liegt in jedem Ort eine
// Parklücke (world/xxl/plan.js buchtOf). In den 33 Orten mit Weihnachtsmarkt stehen dort von November bis 6. Januar die
// Hütten (data-weihnachtsmarkt.js), sonst und überall sonst ein Laden. Hier steht, welcher es wo ist, was dort gesprochen
// wird und was das Sprachstudio dazu sagt; was es zu kaufen gibt, steht in data-funde.js (EINKAEUFE). Den Laden baut
// world/kit/platzladen.js, in den Ort stellt ihn world/kit/platzladen-plan.js, die Szene führt game/marktkauf.js.
// Prüfstand: tools/platzladen-test.mjs.
import { EINKAEUFE } from './data-funde.js';
import { GESCHAEFT, SCHLIMMER, STAND } from './data-weihnachtsmarkt.js';

/**
 * Die Arten (Schlüssel wie in data-funde.js LAEDEN): ein – so nennt ihn das Sprachstudio, name – so steht er am Rand,
 * teil – so oft steht er dort, wo es keinen Grund für einen bestimmten gibt, im Verhältnis zu den anderen (0: nie).
 * kueste: nur in Orten am Meer. lettern: Seine Schrift ist aus Buchstaben gebaut, in Ländern mit Linksverkehr stünde sie
 * verkehrt herum da.
 */
export const LADEN_ARTEN = {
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
  Augsburg: { laden: 'shopIce', t: ['eine Zuckerwatte'] },
  // (dort kaufte er auch Verkehrsschilder, Seifenblasen und ein Pizza-Eis, aber Bananensaft ist Bananensaft)
  Buxtehude: { laden: 'shopCafe', t: ['eine Menge Bananensaft'] },
  'Newport Beach': { laden: 'shopCafe', t: ['einen Kakao'] },
  Miami: { laden: 'shopCafe', t: ['ein Baumgetränk'] },
  Dortmund: { laden: 'shopKiosk', t: ['eine gemischte Tüte'] },
  Dettenheim: { laden: 'shopKiosk', t: ['ein warmes Trinkpäckchen'] },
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

// Sätze, die Adam zu Mitleidskäufen gesagt hat und die in jeden Laden passen (GESCHAEFT, SCHLIMMER, STAND: data-weihnachtsmarkt.js)
const SCHREIEN = 'Hier schreien einige Sachen wirklich nach ein paar Mitleidskäufen.'; // qB0bojQho3Y 10:31
const GEFUEHLT = 'Ich glaube, ich habe so einen Mitleidskauf noch nie so sehr gefühlt.'; // XRwjv__9TuI 1:22:41

/**
 * Der Einkauf als Szene, gebaut wie am Weihnachtsmarkt (data-weihnachtsmarkt.js MARKT_SZENE): Dort steht, was rede, dazu,
 * 'chat' und ding sind, woher die Sätze kommen und was nach der Wahl niemand mehr sagt. Je Einkauf (EINKAEUFE t) wer was
 * sagt, meist genau das Gespräch zu diesem Einkauf; q nennt die Stellen. c: die Zeile danach im Chat, wenn die aus EINKAEUFE
 * einen der Sätze wiederholen würde. auspacken: Danach macht er auf, was er gekauft hat (SCAMTUETE).
 * Der Stream beginnt meist am Vormittag: Kein Satz nennt eine Tageszeit („noch kein Abendbrot“, Code-Audit 11 R80-A5, 30.12.2026).
 */
export const LADEN_SZENE = {
  // --- Bäckerei
  'einen Tortenboden': {
    ding: 'tortenboden', rede: [['adam', 'Was kostet der Tortenboden?'], ['stand', 'Vier fünfzig.'], ['adam', 'Nehme ich. Sehen Sie ihn als gekauft an.']], dazu: 'Kann man den so pur essen?',
    c: '„… ist Biskuit, kann man pur essen, ist kein Problem“ 🎂', q: 'DpMZB71JMDM?t=515 WR8rOduG4tA?t=879',
  },
  // (gesalzen: das sagte jemand daneben)
  'eine Riesenbrezel': {
    ding: 'brezel', rede: [['adam', 'Das ist schon eine große Brezel.', 'chat'], ['stand', 'Die ist halt ein bisschen gesalzen.'], ['adam', 'Nehme ich.']], dazu: 'Man müsste die beschmieren.', q: '0yXq7OvClrE?t=1656 WR8rOduG4tA?t=879',
  },
  'einen Erdbeerkuchen': {
    ding: 'erdbeerkuchen', rede: [['adam', 'Ich fange mal mit dem Erdbeerkuchen an.'], ['stand', 'Möchten Sie ihn hier essen?'], ['adam', 'Kann man das denn hier essen?'], ['stand', 'Selbstverständlich.']], dazu: GEFUEHLT,
    c: 'Den hat sich der Chat auch schon von Adam gewünscht, da war er sich „weitgehend einig“ 🍓', q: 'DpMZB71JMDM?t=525 XRwjv__9TuI?t=4953',
  },
  'ein Herz mit der Kröte': { ding: 'kroetenherz', rede: [['adam', 'Ich nehme das mit der Kröte.'], ['stand', 'Einmal das hier? Sechs Euro.']], dazu: '6 Euro für so ein kleines Teil, das ist ziemlich viel Kohle.', q: 'tsrvTDiWvLI?t=7848 tsrvTDiWvLI?t=7859 tsrvTDiWvLI?t=7841' },
  'eine Tüte Kekse': { ding: 'kekse', rede: [['adam', 'Ist die Packung groß?'], ['stand', 'Es geht so.'], ['adam', 'Ja, perfekt. Nehme ich.']], dazu: 'Okay, es riecht einfach nach Lebkuchenteig.', q: 'ynuKJTaPL-g?t=64 WR8rOduG4tA?t=878 ynuKJTaPL-g?t=85' },
  // (auf seinem Herz stand „Ich bin eigentlich blond“, auf dem im Spiel steht nichts)
  'ein Lebkuchenherz': {
    ding: 'herz', rede: [['adam', 'Dieses hier würde ich gerne kaufen. Damit kann ja keiner was anfangen.'], ['stand', 'Ganz genau.']], dazu: 'Das ist doch mal cool, oder, lieber Chat?',
    c: 'Auf seinem Herz im Stream stand: „Ich bin eigentlich blond“ ❤️😂', q: '-G9wmvZePkU?t=389 -G9wmvZePkU?t=513 -G9wmvZePkU?t=379',
  },
  // --- Eisdiele
  'einmal Himmelblau': {
    ding: 'himmelblau', rede: [['adam', 'Hallo, ich brauche dringend ein Eis. Einmal Himmelblau.'], ['stand', 'Becher oder Waffel?'], ['adam', 'Waffel.']], dazu: 'Ich fände es einfach unangenehm, mit leeren Händen dazustehen.',
    c: 'Himmelblauer geht es nicht! Im Stream hieß es trotzdem: „Du kannst es ja reklamieren“ 😂🍨', q: 'Sjnbu_zuts4?t=1922 Sjnbu_zuts4?t=1929 Sjnbu_zuts4?t=2139',
  },
  // (der Satz danach fiel an einem Stand mit Zuckerwatte in der Schweiz)
  'eine Zuckerwatte': {
    ding: 'zuckerwatte', rede: [['adam', GESCHAEFT], ['stand', 'Die ist ganz frisch gemacht.'], ['adam', 'Ja, perfekt.']], dazu: SCHLIMMER,
    c: 'Seine Zuckerwatte in der Schweiz hat 4 Franken gekostet, „das entspricht 3,96 Euro“ 😋😂', q: 'EX5z_mABKS4?t=14078 3-VHUGBulVs?t=161 y5eaT0EBdb0?t=139',
  },
  'zwei Kugeln Eis': {
    ding: 'zweikugeln', rede: [['adam', 'Dann nehme ich zwei Kugeln: Carrot Cake und Kaffee.'], ['stand', 'Ich mag keinen Kaffee als Eis.'], ['adam', 'Das ist gut, ich mag selbst keinen Kaffee.']],
    dazu: SCHLIMMER, q: 'RfkZOFol_3Q?t=1122 RfkZOFol_3Q?t=1108 3-VHUGBulVs?t=165',
  },
  'zwei leere Waffeln': {
    ding: 'leerewaffeln', rede: [['adam', 'Ich hätte gerne zwei leere Waffeln.'], ['stand', 'Leere Waffeln?'], ['adam', 'Ich würde auch 20 Cent dafür bezahlen, oder so.']],
    dazu: 'Damit sieht das so aus, als wenn du ein Eis hättest.', c: 'In Bad Godesberg nahm er dazu noch „zwei richtige Eis“ 🍦😂', q: 'DzLLyDbcqIA?t=5980 Sjnbu_zuts4?t=1970 DzLLyDbcqIA?t=5997 Sjnbu_zuts4?t=1975 DzLLyDbcqIA?t=5956',
  },
  // --- Café
  'eine Menge Bananensaft': {
    ding: 'bananensaft', rede: [['adam', 'Ich würde gerne eine Menge Bananensaft bekommen.'], ['stand', 'Eine Menge?'], ['adam', 'Ja, ja. Wir machen keine Spaßbestellung.']], dazu: 'Prost, lieber Chat.',
    c: 'Trinkt er den nur als Gag? Antwort im Stream: „Nee, ich denke, der schmeckt dir wirklich“ 🍌', q: 'xiTq20NvYaM?t=11060 xiTq20NvYaM?t=11081 xiTq20NvYaM?t=11319 xiTq20NvYaM?t=11354',
  },
  'einen Kakao': {
    ding: 'kakao', rede: [['adam', 'Kaffee trinke ich halt nicht.'], ['stand', 'Dann einen Kakao?'], ['adam', 'Ja, perfekt.']], dazu: 'Immer wenn ich Kakao trinke, bin ich zwölf.', c: 'Kaffee trinkt er nicht mal aus Mitleid ☕😂', q: '8JEVx0MEb7U?t=2 8JEVx0MEb7U?t=6',
  },
  'ein Baumgetränk': {
    ding: 'baumgetraenk', rede: [['adam', 'Ich bin sehr gespannt.'], ['adam', 'Hast du auch eine Serviette? Ich bin eine Kleckermaus.'], ['stand', 'Kein Problem.']], dazu: 'Ich trinke jetzt ja einen Baum.', q: 'ci4FQHyDId4?t=1115 ci4FQHyDId4?t=1107',
  },
  'einen Crêpe mit Marzipan': {
    ding: 'crepemarzipan', rede: [['adam', 'Dann würde ich den Crêpe mit Marzipan nehmen.'], ['stand', 'Noch einen Wunsch?'], ['adam', 'Ne, das war es dann.']], dazu: 'Ich bin hier nur hergefahren wegen dem Crêpe.',
    c: 'Adam: „Die Leute haben nämlich noch nie einen Crêpe gesehen“, jedenfalls keinen so günstigen 🥞😂', q: 'UOBSMzpMcIM?t=9006 Hy8dqfKvJkU?t=14721 UOBSMzpMcIM?t=9307 UOBSMzpMcIM?t=9026',
  },
  'ein Stück Käsekuchen': { ding: 'kaesekuchen', rede: [['adam', 'Wir müssen gleich den Kuchen probieren.', 'chat'], ['adam', 'Dann würde ich das mal nehmen.']], dazu: 'Es schmeckt einfach nach frischem Käsekuchen.', q: 'tuHA0o8rMTY?t=623 WR8rOduG4tA?t=865 tuHA0o8rMTY?t=636' },
  // --- Kiosk
  'sieben Gummipilze': { ding: 'gummipilze', rede: [['adam', 'Von diesen Pilzen nehme ich ungefähr sieben Stück.'], ['stand', 'Ungefähr sieben?'], ['adam', 'Genau.']], dazu: SCHLIMMER, q: 'Sjnbu_zuts4?t=10664 3-VHUGBulVs?t=165' },
  'eine gemischte Tüte': {
    ding: 'gemischtetuete', rede: [['adam', 'Ich brauche zwei weiße Mäuse, einen Pfirsich und einen Frosch.'], ['stand', 'Zwei Mäuse?'], ['adam', 'Ja.']], dazu: 'Hoffentlich hat irgendjemand im Livestream mitgerechnet.', q: 'ul7OBS7nqoM?t=7330 ul7OBS7nqoM?t=7401',
  },
  // (die zweite Lesung am 24.12.2026: Gemeint war ein Trinkpäckchen, der Markenname fehlt hier)
  'ein warmes Trinkpäckchen': {
    ding: 'trinkpaeckchen', rede: [['adam', 'Wenn Sie das warme loswerden wollen, nehme ich das.'], ['stand', 'Das ist so warm, das kocht da schon.'], ['adam', 'Ich koche ja innerlich sowieso.']],
    dazu: SCHLIMMER, c: 'Kalt war keins mehr da. Adam nahm es warm: „Das wäre okay für mich“ 🥵😂', q: 'JSuTsiSuUBg?t=1645 3-VHUGBulVs?t=165',
  },
  'indische Kekse': {
    ding: 'indischekekse', rede: [['adam', 'Ich wollte nicht rausgehen, ohne etwas zu kaufen.'], ['stand', 'Das ist nett.']], dazu: 'Indische Kekse, teils aus Britannien, keine Ahnung.', c: 'Eigentlich suchte er einen Kiosk mit Lotto. Jetzt hat er halt Kekse 😂🍪', q: 'tsrvTDiWvLI?t=2801',
  },
  'ein Los ohne Nieten': { ding: 'los', rede: [['adam', 'Und ihr habt keine Nieten?'], ['stand', 'Keine, außer mir.']], dazu: STAND, q: 'm6b4QakM_kM?t=1447 wRWwTjtKUaw?t=33 scseaZ5VoeQ?t=294' },
  'eine teure Schokolade': { ding: 'schokolade', rede: [['adam', 'Was kostet die?'], ['stand', 'Neun Euro.'], ['adam', 'Okay, Deal.']], dazu: 'Das ist, glaube ich, die teuerste Schokolade, die ich je gekauft habe.', q: 'O5l2BqdxN4k?t=493 KFcfbK3_UnU?t=900 O5l2BqdxN4k?t=498' },
  // --- Buchladen
  'ein Buch, innen leer': {
    ding: 'leeresbuch', rede: [['adam', 'Ich möchte Bücher kaufen, die im Regal gut aussehen.'], ['stand', 'Das hier ist innen leer.'], ['adam', 'Nehme ich.']], dazu: 'Das steht dann nur im Schrank rum.', q: 'm6b4QakM_kM?t=630 WR8rOduG4tA?t=879 m6b4QakM_kM?t=614',
  },
  'eine Frosch-Postkarte': { ding: 'froschkarte', rede: [['adam', 'Ich kaufe immer lieber bei kleinen Händlern.'], ['adam', 'Da kommt man sofort dran, keine Schlange.']], dazu: 'Eine Postkarte mit einem Frosch drauf.', q: 'm6b4QakM_kM?t=1482 m6b4QakM_kM?t=797' },
  'einen lustigen Krimi': {
    ding: 'krimi', rede: [['stand', 'Das ist ein lustiger Krimi.'], ['adam', 'Ich kauf das.']], dazu: 'Ich fühle mich intellektuell. Guckt doch her, ich lese, ich lese.', q: 'er_-avMUSic?t=926 er_-avMUSic?t=940',
  },
  'ein kleines Wörterbuch': { ding: 'woerterbuch', rede: [['adam', 'Mein Französisch ist halt ein bisschen eingerostet.'], ['stand', 'Kein Problem.']], dazu: 'Ich habe ein kleines Wörterbuch gekauft, weil ich mich orientieren wollte.', q: '5LuiPJK5fo4?t=1388' },
  // --- Blumenladen
  'eine Rose': {
    ding: 'rose', rede: [['adam', 'Oh, eine Rose. Ist diese Rose kostenpflichtig?'], ['stand', 'Geschenkt für dich.'], ['adam', 'Wirklich geschenkt? Nein, warte, hier sind zwei Euro.']],
    dazu: 'Ich frage mich, ob die wirklich nach gar nichts riecht.', q: '_kStNUwezjY?t=368 _kStNUwezjY?t=403',
  },
  'eine Blume ohne Topf': {
    ding: 'blume', rede: [['adam', 'Kann ich die Blume haben? Die hier?'], ['stand', 'Ja, fünf Euro für die eine Blume hier. Aber ohne Topf.'], ['adam', 'Ohne Topf, okay.']], dazu: GEFUEHLT, q: '-G9wmvZePkU?t=785 XRwjv__9TuI?t=4953',
  },
  'einen Blumentopf': {
    ding: 'blumentopf', rede: [['adam', 'Das nehme ich mit.'], ['stand', 'Ist das ein Blumentopf oder ist das ein Aschenbecher?'], ['adam', 'Das weiß ich gar nicht, ehrlich gesagt.']], dazu: 'Das war ein Mitleidskauf.',
    c: 'Das Original hat Adam aus Heide. Ob es Topf oder Aschenbecher ist, blieb offen 🌱😂', q: 'xiTq20NvYaM?t=1089 jKAoJwmRK3o?t=433',
  },
  // (im Stream sollte der Kaktus das dem Verkäufer vorplappern)
  'einen Plapperkaktus': {
    ding: 'plapperkaktus', rede: [['adam', 'Der plappert alles nach: Mach mich billiger!', 'chat'], ['stand', 'Bitte?'], ['adam', 'Nehme ich.']], dazu: SCHLIMMER,
    c: 'Der Kaktus plappert alles nach. Nur das wollte er dem Verkäufer nicht sagen 🌵😂', q: 'wiki:20.02.2022_Auf_dem_Flohmarkt Hy8dqfKvJkU?t=14725 WR8rOduG4tA?t=879 3-VHUGBulVs?t=165',
  },
  // --- Spielzeugladen
  Verkehrsschilder: {
    ding: 'verkehrsschilder', rede: [['adam', 'Ich nehme die Verkehrsschilder aus Holz.'], ['adam', 'Und wenn das nächste Kind dringend Verkehrsschilder braucht?'], ['stand', 'Kein Thema.']],
    dazu: 'Diese Verkehrsschilder lasse ich nicht mehr los.', q: 'xiTq20NvYaM?t=1035 xiTq20NvYaM?t=1170 xiTq20NvYaM?t=935',
  },
  Seifenblasen: {
    ding: 'seifenblasen', rede: [['adam', 'Ist das dann auch die Farbe der Blasen?'], ['stand', 'Nein!'], ['adam', 'Dann nehme ich Rot und Gelb.']], dazu: 'Das sind super Farben.', c: 'In Buxtehude hat Adam an einem Tag 95,22 € im Spielzeugladen gelassen 🧾😂', q: 'xiTq20NvYaM?t=1154 xiTq20NvYaM?t=1162 xiTq20NvYaM?t=1336',
  },
  'zwei Sammelkarten': {
    ding: 'sammelkarten', rede: [['adam', 'Ich nehme einfach die beiden.'], ['adam', 'Ich wollte immer schon Geld für zwei wertlose Karten ausgeben.'], ['stand', 'Kein Problem.']],
    dazu: 'Ich verstehe jetzt ein bisschen den Hype hinter diesem Sammeln.', q: 'kGGewwvJBLs?t=736',
  },
  'den Riesenflummi': { ding: 'flummi', rede: [['adam', SCHREIEN, 'chat'], ['adam', 'Das nehme ich mit.']], dazu: 'Ich habe für euch einen sehr großen Flummi-Ball.', q: 'qB0bojQho3Y?t=631 xiTq20NvYaM?t=1089 qprz8VpPekI?t=472' },
  'den 100er-Würfel': {
    ding: 'wuerfel', rede: [['adam', 'Wie cool ist das denn? Entschuldigung für das Sabbern.'], ['stand', 'Der hat hundert Seiten.'], ['adam', 'Gekauft.']], dazu: 'Der kann natürlich richtig rollen, weil der ist wie ein Golfball oder so.', q: 'gZIZq9Ia09I?t=1143 gZIZq9Ia09I?t=1169 gZIZq9Ia09I?t=1148',
  },
  'eine Okarina': {
    ding: 'okarina', rede: [['adam', 'Wie geil ist das denn?'], ['stand', 'Wenn du alle Noten kannst, kannst du jede Melodie spielen.'], ['adam', 'Nehme ich.']], dazu: 'Partypeople, meine erste Okarina.', q: 'jrDdSK-KP8A?t=511 jrDdSK-KP8A?t=530 WR8rOduG4tA?t=879 jrDdSK-KP8A?t=536',
  },
  // --- Gemüseladen
  'drei Bananen': { ding: 'bananen', rede: [['adam', 'Ich brauche drei Bananen.'], ['adam', 'Ich mache Trinkgeld drauf, damit es sich für euch finanziell lohnt.'], ['stand', 'Das ist nett.']], dazu: STAND, q: 'IiaUppeq5as?t=579 IiaUppeq5as?t=584 scseaZ5VoeQ?t=294' },
  'eine Pfeffergurke': { ding: 'gurke', rede: [['stand', 'Sehr gepfeffert, ja?'], ['adam', 'Und was ist, wenn ich das nicht schaffe?']], dazu: 'Das ist ja voll ein geiler Snack für zwei Euro.', q: 'pgo5rmDcsbI?t=1776' },
  'einen Apfel': { ding: 'apfel', rede: [['adam', 'Fällt der Apfel wirklich nicht weit weg vom Stamm?'], ['stand', 'Das weiß ich nicht.']], dazu: STAND, q: '7EESxS1l9fA?t=875 scseaZ5VoeQ?t=294' },
  'eine Berliner Birne': {
    ding: 'birne', rede: [['adam', 'Hey, ich brauch schnell eine Birne. Das ist dringend.'], ['adam', 'Aber kann man eine Birne mit Schale essen?'], ['stand', 'Kann man.']], dazu: 'Schöne Berliner Birne, die auch keiner angetatscht hat.', q: 'sczCF5oOubM?t=1180 sczCF5oOubM?t=1127',
  },
  'eine Ananas': { ding: 'ananas', rede: [['adam', 'Die nehme ich bei dir, weil du bist mein Lieblingsverkäufer.'], ['stand', 'Das ist nett.']], dazu: STAND, q: 'sczCF5oOubM?t=1099 sczCF5oOubM?t=1117 scseaZ5VoeQ?t=294' },
  'eine Melone': { ding: 'melone', rede: [['adam', 'Die nehme ich.'], ['stand', 'Soll ich einpacken oder geht es so?'], ['adam', 'Es geht so.']], dazu: 'Ich kann jetzt nicht anfangen, mit einer Melone durch die Gegend zu rennen.', q: 'EDj1s8gKIN8?t=2375 sczCF5oOubM?t=1079' },
  // --- Imbiss
  'zwei leere Dönerfladen': {
    ding: 'fladen', rede: [['adam', 'Wir würden nur zwei Brötchen kaufen.'], ['stand', 'Und Fleisch? Und alles?'], ['adam', 'Einfach nur das Brot.']], dazu: 'Quasi das Dönerbrot zum Aufklappen.', q: 'JntdW7LG-h4?t=10722',
  },
  'Currywurst, Stufe 2': {
    ding: 'currywurst2', rede: [['adam', 'Können wir heimlich so tun, als hätten wir Schärfestufe 4 bestellt?'], ['stand', 'Das ist aber Stufe 2.']],
    dazu: 'Ich finde nicht, dass man falsche Schärfe bei Currywurst angeben soll.', c: 'Stufe 2 essen und dem Chat Stufe 4 erzählen? Darüber hat er kurz nachgedacht 🌶️😂', q: 'raFqj8-ygZ0?t=3874',
  },
  // (zwei Leute auf der Straße hatten ihn gefragt; teilen wollten sie sich die Wurst selbst)
  'eine Currywurst': {
    ding: 'currywurst', rede: [['adam', 'Zwei Leute haben mich so dreist gefragt, einfach nach einer Wurst.'], ['stand', 'Eine für zwei?'], ['adam', 'Die können sich auch eine teilen.']], dazu: 'Eine Wurst gebe ich immer gerne aus.', q: 'SCftwqZKT1U?t=859 SCftwqZKT1U?t=838 SCftwqZKT1U?t=831 SCftwqZKT1U?t=825',
  },
  'genau 15 Pommes': { ding: 'pommes', rede: [['adam', 'Ich habe gedacht, ich kriege gerade einen Rest.'], ['stand', 'Das ist eine Portion Pommes.'], ['adam', 'Ach so.']], dazu: 'Das sind einfach gezählt, glaube ich, 15 Stück oder so.', q: 'KnjQ5gSVLlI?t=38 KnjQ5gSVLlI?t=43' },
  'eine große Pommes': { ding: 'grossepommes', rede: [['adam', 'Ich nehme jetzt auch noch eine Pommes, und dann ist auch mal Schluss hier.'], ['stand', 'Kein Problem.']], dazu: 'Ich esse auch mal nichts vor Livestreams, und dann bekomme ich Hunger.', q: 'ul7OBS7nqoM?t=4311 ul7OBS7nqoM?t=4328' },
  // --- Pizzeria
  'eine Pizza Funghi': {
    ding: 'pizza', rede: [['adam', 'Auf der Funghi ist ein bisschen Salami, oder?'], ['stand', 'Nee.'], ['adam', 'Ah, cool, dann würde ich die nehmen.']], dazu: GEFUEHLT,
    c: 'Am Stand hieß es zu Adam: „Du machst doch Werbung für uns, eigentlich müsste ich dich bezahlen“ 🍕😂', q: '3B4N3bsBl7s?t=985 3B4N3bsBl7s?t=1032 XRwjv__9TuI?t=4953',
  },
  'eine 99-Cent-Pizza': {
    ding: 'pizzastueck', rede: [['adam', 'Jetzt steht hier nichts mehr von 99 Cent.'], ['stand', 'Eins fünfzig.'], ['adam', 'Okay, ich gebe die eins fünfzig.']],
    dazu: SCHLIMMER, c: '99 Cent stand dran, 1,50 hat er bezahlt 🍕😂', q: 'kXc8jkQ2MP0?t=190 kXc8jkQ2MP0?t=207 kXc8jkQ2MP0?t=219 3-VHUGBulVs?t=165',
  },
  // (im Mitschnitt „gemacht wie Eis“, gemeint war wohl die Pizza)
  'ein Pizza-Eis': {
    ding: 'pizzaeis', rede: [['adam', 'Pizza-Eis?'], ['stand', 'Das ist gemacht wie Pizza, aber es ist aus Eis.'], ['adam', 'Nehme ich.']], dazu: 'Wir müssen uns ja ordentlich gönnen.', q: 'xiTq20NvYaM?t=11986 WR8rOduG4tA?t=879 xiTq20NvYaM?t=12110',
  },
  'Pizza-Popcorn': {
    ding: 'pizzapopcorn', rede: [['adam', 'Nach welcher Pizza schmeckt es?'], ['stand', 'Das kann alles sein.'], ['adam', 'Nehme ich.']], dazu: 'Das ist ein Traumpopcorn. Da kannst du alles reindeuten.',
    c: 'Pizza-Popcorn: „also sehr anders als normaler Popcorn“ 🍿😂', q: 'NB2QUngc59o?t=1170 NB2QUngc59o?t=1166 WR8rOduG4tA?t=879 NB2QUngc59o?t=1155',
  },
  // --- Elektroladen
  'eine Fernbedienung': {
    ding: 'fernbedienung', rede: [['adam', 'Steuert bis zu vier Geräte.', 'chat'], ['stand', 'Hast du auch Batterien?'], ['adam', 'Das kriegen wir noch irgendwie hin.']], dazu: 'Ich will nicht so viel Werbung im Fernsehen haben.', q: 'iFPh4Q1aXaY?t=9728 iFPh4Q1aXaY?t=9708 iFPh4Q1aXaY?t=9701',
  },
  // (flackerte das Bild grün, hieß das im Stream „Frosch“)
  'HDMI-Kabel Nummer 6': {
    ding: 'hdmi', rede: [['adam', 'Das nehme ich mit.'], ['stand', 'Noch einen Wunsch?'], ['adam', 'Wir streamen in Full HD, soll ich noch sagen.'], ['stand', 'Bitte?']], dazu: 'Das sechste Kabel, das ich gekauft habe, ist ein richtig gutes.',
    c: 'Das Kabel davor hat grün geflackert. Das hieß dann „Frosch“ 🐸📺😂', q: 'xiTq20NvYaM?t=1089 Hy8dqfKvJkU?t=14721 u8sHNWmPoNY?t=3647',
  },
  'Megafon-Batterien': {
    ding: 'batterien', rede: [['adam', 'Ich habe ein Megafon im Auto, aber ohne Batterien.'], ['stand', 'Das ist aber schlecht.'], ['adam', 'Die nehme ich.']], dazu: GEFUEHLT, c: 'Endlich hört man das Megafon auch wieder 📣😂', q: 'ioMFRR0NN_8?t=423 ioMFRR0NN_8?t=431 XRwjv__9TuI?t=4953',
  },
  'USB-Kabel Nummer 10': {
    ding: 'usbkabel', rede: [['adam', 'Ich kaufe ein USB-Kabel, weil ich das zum zehnten Mal irgendwie verranzt habe.'], ['stand', 'Zum zehnten Mal?'], ['adam', 'Ja.']], dazu: 'Zu Hause warten neun andere Kabel.', c: 'Dann sind es jetzt zehn. Und wo liegen die? 🔌😂', q: 'dEbgyKT-xbo?t=14436',
  },
  'Internet auf CD-ROM': {
    ding: 'cdrom', rede: [['adam', 'Was kostet das?'], ['stand', 'Einen Euro. Brauchst du eine Tüte?'], ['adam', 'Ist die aus Papier?'], ['stand', 'Ja.']], dazu: 'Irgendjemand muss den Müll ja kaufen!',
    c: 'Die Zugangssoftware für Modems, vom Flohmarkt 2022 💿😂', q: 'wiki:13.03.2022_Auf_dem_Flohmarkt b2M-VPNCCEk?t=172',
  },
  // --- Andenken
  'einen Magneten': {
    ding: 'magnet', rede: [['adam', 'Ich habe sehr lange Magnete gesammelt.'], ['stand', 'Kühlschrankmagnete?'], ['adam', 'Genau. Sie sagen es.']], dazu: SCHLIMMER, q: 'lbItN-BYlKE?t=231 3-VHUGBulVs?t=165',
  },
  'eine Madeira-Mütze': {
    ding: 'madeiramuetze', rede: [['stand', 'Das hier sind diese typischen Madeira-Mützen.'], ['stand', 'Die werden heute einfach nur noch von Touris gekauft.'], ['adam', 'Nehme ich.']], dazu: GEFUEHLT, q: 'Sj7YzOXpNjc?t=470 f5Xm8FcgHcM?t=700 XRwjv__9TuI?t=4953',
  },
  'bunte Socken': {
    ding: 'socken', rede: [['adam', 'Man muss ein bisschen auch Socken mit Zitrone und Kirschen haben.'], ['stand', 'Geschmäcker sind verschieden.']], dazu: 'Eine der praktischsten Sachen, die ich jemals in dem Stream gekauft habe.', c: 'Die braucht man „als junger Mann“, sagt Adam 🧦😂', q: 'ynuKJTaPL-g?t=303 Ku4PjFMt8CM?t=626 ynuKJTaPL-g?t=299',
  },
  'einen Roland': {
    ding: 'roland', rede: [['adam', 'Den nehme ich.'], ['stand', 'Soll ich ihn einpacken?'], ['adam', 'Dann sieht es so aus, als wenn mir jemand was geschenkt hat.']], dazu: 'Ein richtig großer, schöner Roland.', c: 'Der Ritter vom Bremer Marktplatz, jetzt zum Mitnehmen 😂', q: 'ooln78a8Hw0?t=1901 ooln78a8Hw0?t=1918',
  },
  // --- Scambetrugstüte: Das Gespräch fiel 2026 in Leipzig, an einem Stand mit Retourentüten
  'eine Scambetrugstüte': {
    ding: 'scamtuete', rede: [['stand', 'Wichtig ist, der Warenwert ist immer höher als wie der Kaufpreis.'], ['adam', 'Das ist super.']], dazu: 'Das öffnen wir hier direkt zusammen.', auspacken: true, q: 'H8FS-SJu4rQ?t=15 H8FS-SJu4rQ?t=31',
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
    'Hier ging es mal um {t}! Rechts am Brunnen ist {ein}, davor ist eine Parklücke frei.',
    'Mitleidskauf! Hier ging es schon mal um {t}. Rechts hinter dem Brunnen ist eine Parklücke frei.',
  ],
};
