import { istHell, istNacht, istSpaet, istPrimetime, wirdDunkel } from '../tageszeit.js';
// Teil der Regie einer Fahrt (Game, game.js): Ereignisse unterwegs: Blitzer, Polizei Gifhorn, Durchsagen, Rahmen, Elsa,
// Funkloch, Elefantenrennen.
// Die Methoden stehen hier, gehören aber zu Game – game.js hängt sie an (attachParts); this ist das Spiel.
import { CHAT, BOARD, RAHMEN, RAHMEN_GAP, VOICES, CREW, CREW_LINES, AKTIONEN, HEY_OMI, HYMNE, MEGAFON_WUENSCHE, SAMMELAKTIONEN, BUSSGELD, SCHOENNBRUN, viewerName, fillTemplate } from '../../data.js';
import { clamp, rand, chance, pick, fmtEuro, fmtClock } from '../../util.js';
import { Vector3 } from 'three';
import { elephantPair } from '../../world/traffic.js';
import { EYE } from '../../cockpit/cockpit.js';
import { ELSA_STATUE } from '../../world/scenery.js';
import { TERM } from '../../world/kit/terminalplan.js';
import { curvePoint } from '../../curve.js';
import { camerasAlong, triggerKmh } from '../../world/xxl/blitzer.js';
import { tempoArt, tempoZahl } from '../../world/tempo-land.js';
import { DS, STAPEL, kern } from '../durchsagen.js';
import { Erzaehlt, nichtsNeues } from '../erzaehlt.js';
import { istZeitAm } from '../festzeit.js';
import { FRIST } from '../frist.js';
import { jahreszeit } from '../../world/jahreszeit.js';
import { SOMMER_TEMP, TROCKEN, WARM_AB } from '../zustand.js';
import { places } from '../../map/graph.js';
import { secLinks, seiten } from '../../map/linksverkehr.js';
import { ORT_CHAT, LAND_CHAT } from '../../data-orte-chat.js';
import { MARKT_ORTE, MARKT_CHAT_ALLE, marktChat, marktzeit } from '../../data-weihnachtsmarkt.js';
import { BAUWERK_CHAT } from '../../data-bauwerke-chat.js';
import { fundstueckHier, untag } from './stream.js';
import { SYNC_CODE } from '../synccode.js';
import { estimateSpeech, FOLGE_HALTEN } from '../../speech.js';
import { PACE } from '../economy.js';

/**
 * Beginnt in weniger als so vielen Sekunden eine Folge BrunnenTV (Game.folgeIn), kauft niemand die Hymne: Bis sie nach
 * DS.speak spräche und zu Ende wäre, hätte die Folge begonnen, und sie verfiele bezahlt und ungehört.
 */
export const HYMNE_VOR_FOLGE = 30;
/**
 * Die Hymne auf der Fähre (hymneAnBord), in Sekunden: Gekauft am Anfang des Zubringers, hat sie höchstens wait Sekunden
 * (vom Zubringer bis zum Bug sind es im vorgeschriebenen Tempo 37). So lange (hold) schweigen dafür Studio und Stapel –
 * wer trödelt oder am Kai hält, hört danach das Studio wieder. quiet: Nach der letzten Stimme genügt eine kurze Pause.
 */
export const AN_BORD = { wait: 90, hold: 45, quiet: 1 };
/**
 * Funklöcher: das erste nach first Sekunden, danach je gap Sekunden (mit Starlink bleibt das Bild stabil, der Takt ist
 * derselbe). Der Eigentümer, 19.12.2026: „Funklöcher soll es maximal 3x pro Stunde geben.“ (bis dahin alle 2 bis 3,7
 * Minuten, gemessen etwa 21 je Stunde). Nach jedem ruft Mini Adam den Sync-Code aus (synccode.js). nach: So viele
 * Sekunden, nachdem das Bild wieder da ist, darf OMIs „Verbindung schwach“ noch beginnen (dann meldet Nora schon: „Weiter
 * geht’s!“).
 */
export const FUNKLOCH = { first: [420, 900], gap: [1200, 1500], nach: 1 };

/** Wer bei „Hey OMI“ die Bitte vorliest: die erwachsenen Stimmen der Sprachdurchsagen (VOICES). */
const HEY_OMI_STIMMEN = ['kassandra', 'weronika', 'karla', 'william'];

/** So viele Sekunden nach einer Folge BrunnenTV fragt niemand, wann „endlich“ die nächste kommt (FACTS folgelos). */
const FOLGELOS = 300;
/** So viele Sekunden nach dem Ende eines Orts redet der Chat noch über sein durchgestrichenes Schild (FACTS ortsende). */
const ORTSENDE = 15;

/** Der Schlüssel des Orts i der Karte ('' ohne Ort). */
const placeKey = (i) => (i >= 0 && places[i] ? places[i].key : '');
/** Der Ort, durch den der Wagen gerade fährt (Index in places, −1 außerhalb). */
function townHere(g) {
  const tr = g.world.trip ? g.world.trip() : null;
  const sec = tr && tr.section;
  return sec && sec.kind === 'stadt' ? sec.place : -1;
}
/**
 * Am Weihnachtsmarkt: von so vielen Metern vor der Mitte des Brunnenplatzes, wo vom Fahrersitz aus Lichterketten, Schild
 * und Hütten ins Bild kommen, bis so viele dahinter.
 */
export const MARKT_NAH = { vor: 110, nach: 40 };
/** Am Bauwerk des Orts (data-bauwerke-chat.js): Stuhl, Turm und Boje ragen über die Häuser, man sieht sie früher als einen Markt. */
export const BAUWERK_NAH = { vor: 150, nach: 40 };
/** Der Ort, dessen Brunnenplatz der Wagen gerade so nah ist (MARKT_NAH, BAUWERK_NAH): sein Schlüssel, '' ohne. */
function amPlatz(g, nah) {
  const tr = g.world.trip ? g.world.trip() : null;
  const sec = tr && tr.section;
  if (!sec || sec.kind !== 'stadt' || sec.spotS === undefined) return '';
  const weg = sec.spotS - tr.s;
  return weg < nah.vor && weg > -nah.nach ? placeKey(sec.place) : '';
}
// Ohne gestellten Tag verwenden die Prüfstände wie bisher den Tag des Streams.
const saison = (g) => jahreszeit(g.weltT ?? g.streamT ?? Date.now(), g.world?.trip?.()?.position?.()?.lat);
/** Die Außentemperatur im Cockpit. Eine Bühne ohne eigenes Thermometer hat Sommer. */
const grad = (g) => g.aussenHier?.() ?? SOMMER_TEMP;

/** Der Weihnachtsmarkt (data-weihnachtsmarkt.js), an dem der Wagen gerade vorbeikommt: Schlüssel des Orts, '' ohne. */
function marktHier(g) {
  const key = marktzeit(g.streamT, g.jahreszeit) ? amPlatz(g, MARKT_NAH) : '';
  return MARKT_ORTE[key] ? key : '';
}
/** Das Bauwerk, zu dem der Chat etwas weiß (data-bauwerke-chat.js) und das gerade im Bild ist: Schlüssel des Orts, '' ohne. */
function bauwerkHier(g) {
  const key = amPlatz(g, BAUWERK_NAH);
  return BAUWERK_CHAT[key] ? key : '';
}
/** Ist der Ort key das Navi-Ziel, oder fährt der Wagen gerade durch ihn? (die Orts-Stichworte der Memes) */
const hier = (g, key) => (!!g.navi.target && placeKey(g.navi.target.place) === key) || placeKey(townHere(g)) === key;
/** … und das Gegenteil, für Sätze, die von einem Ort reden wie von weit weg oder „hier“ mit ihm vergleichen. */
const woanders = (key) => (g) => !hier(g, key);
/** Liegt das Navi-Ziel im Land cc, oder fährt der Wagen gerade dort? */
function imLand(g, cc) {
  const t = g.navi.target;
  if (t && places[t.place] && places[t.place].cc === cc) return true;
  const tr = g.world.trip ? g.world.trip() : null;
  return !!tr && tr.country === cc;
}
/** Die Länder der Karte außerhalb Europas (FACTS europa). */
export const UEBERSEE = new Set(['US', 'CA', 'MX', 'DO', 'CV', 'ZA', 'JO', 'AM', 'JP']);

/**
 * Der Rekord vom 06.02.2021, „Tesla-Navi ferngesteuert“: 14 Stunden 36 Minuten Sendezeit, in Sekunden (Hugo, FACTS). Wer ihn
 * nennt, sagt dazu, dass er von damals ist: Der XXL-Stream vom 03.07.2025 lief 24 Stunden 23 Minuten, und auch das erzählt
 * der Chat (data-chat.js; Code-Audit 11 R70-A3, 23.12.2026).
 */
export const REKORD_AIR = 14.6 * 3600;

// (FREQUENZEN LÖSCHEN: der Hausmeister der Großfamilie in Gifhorn, data-lafamila.js)
const POLICE_TEXTS = ['POLIZEI GIFHORN', 'GUTE FAHRT, ADAM!', 'GIFHORN GRÜSST', 'BITTE LÄCHELN', 'FREQUENZEN LÖSCHEN!'];
/** Zu einem Rahmen schreibt der Chat mit diesem Anteil etwas, das nur zu genau diesem passt (rahmenSpruch). */
const RAHMEN_EIGEN = 0.6;
// Rechts oben deckt der Innenspiegel aus Mini Adams Sicht ab etwa 17,8° rechts der Blickrichtung ab
// (auf dem Handy hochkant endet dort fast schon das Bild): bis 16° steht Elsa frei in der Scheibe.
const ELSA_VIEW = (16 * Math.PI) / 180;
/** Halbe Spurbreite der Autobahn (trip.js AB_LANES, 3,75 m): so weit links der rechten Spur gilt nichtrechts. */
const SPUR_HALB = 1.875;
/**
 * Wann Mini Adam trödelt (Stichwort troedelt; der Eigentümer, 19.12.2026, zur Verkehrsmeldung „Ein Mini Adam fährt
 * rechts. Die linke Spur kostet eine Spende.“: „Ich würde bei dem Satz erwarten, dass Mini Adam wirklich auf der rechten
 * Spur fährt und trödelt.“): Er rollt (ab min km/h – darunter steht oder kriecht er, das ist Stau, nicht Trödeln) und
 * fährt langsamer als kmh und als anteil des Limits, das hier gilt (Game.limitHier). 100 km/h liegt klar unter dem, was
 * Autos auf der rechten Spur einer Autobahn fahren (110 bis 130; die Lkw fahren 80 bis 90, und der Chat murrt schon
 * unter 125, economy.js PACE.slowBelow); wo ein Limit das Tempo drückt (Baustelle 80, Blitzer-Zone 120, 70 mph in
 * Großbritannien), trödelt nur, wer deutlich darunter bleibt (Baustelle: unter 64 km/h). Und das seit dauer Sekunden:
 * Wer eben vom Vordermann freikommt, anfährt oder aus der Rampe beschleunigt, fährt auch kurz so langsam (Code-Audit 11
 * R69-A9, 23.12.2026: Der Wagen vor ihm machte Platz, und eine Sekunde später schrieb der Chat „Trödel-Adam 🐌“).
 */
export const TROEDELT = { min: 30, kmh: 100, anteil: 0.8, dauer: 8 };
/** So lange (s) zog niemand mehr an Mini Adam vorbei, und so weit hinter ihm (m) holt niemand auf (FACTS vorn). */
const VORN = { ruhe: 40, weit: 150 };
const elsaTmp = new Vector3();
/**
 * Elefantenrennen (zwei Lkw nebeneinander): bestellt wird es frühestens first, dann alle every Meter Straße (bei Tempo
 * 130 gut vier bis sechs Minuten), nur mit room Metern Autobahn ohne Ausfahrt voraus; OMI sagt es höchstens alle
 * cool Sekunden an, und nur, wenn es wirklich vor dem Wagen fährt (traffic.js elephantPair). Fährt an seinem Platz
 * gerade ein anderes Muster (traffic.js clearAt), kommt es retry Meter später.
 */
/** Blitzer: Zonenende so weit hinter der Bestellung. */
const BLITZER_END = 1300;
/**
 * Was am Autobahnrand bestellt wird, braucht bis after Meter hinter sich keine Ausfahrt; ist eine näher, wird es retry
 * Meter später noch einmal versucht.
 */
export const ROADSIDE = { after: 100, retry: 400 };
export const ELEFANT = { first: [6000, 9000], every: [9000, 14000], room: 1500, cool: 240, retry: 500 };
/** Die rechteste befahrbare Spur unserer Richtung (Mitte, m), ohne Ein- und Ausfädelstreifen. */
function rechteSpur(p) {
  let r = -Infinity;
  for (const x of p.lanes) if (x !== p.limits.extraLane && x > r) r = x;
  return r;
}
/** Eine Sprachdurchsage dieser Stimme lief eben (FACTS kassandra, karla, weronika, william). */
const eben = (voice) => (g) => g.t - g.said.t < 20 && g.said.voice === voice;
/**
 * Was ein Satz über den Moment behauptet, muss stimmen (der Eigentümer: „Wir sind auf der Autobahn und streamen in
 * Full HD“ kam mitten im Ort). Ein Satz in data.js kann mit Stichworten beginnen, „[ab] Wir sind …“, eine Durchsage
 * hat when: Er kommt nur, wenn jedes gerade gilt (Game.fits). ab auf der Autobahn · ort in einem Ort · regen es
 * regnet · langsam in Fahrt, aber unter 90 km/h · offen ein Gebot ändert das Ziel noch (vor dem Zuschlag) · ziel ein
 * Ziel steht im Navi · stau hinter jemandem festgehangen · netz das Bild ist stabil: seit einer Minute weder Funkloch
 * noch Frosch-Flackern. (Code-Audit 11 R73-A7, 24.12.2026: Zwei Sekunden nach „Voll professionell. Ruckel, leicht
 * ruckel.“ schrieb der Chat „Bild so stabil, man zweifelt fast“)
 */
export const FACTS = {
  ab: (g) => !g.offAutobahn && g.roadKind() === 'ab',
  ort: (g) => g.roadKind() === 'stadt',
  // ortsende: Eben ging es aus einem Ort hinaus, an seinem durchgestrichenen Schild vorbei (signplan.js: 6 m vor dem Ende).
  // (Code-Audit 11 R78-A15, 24.12.2026, beim Mitlesen: „Ortsschild durchgestrichen“ schrieb der Chat mitten in Dublin)
  ortsende: (g) => townHere(g) < 0 && !!g.ds.ort && g.t - g.ds.ortT < ORTSENDE,
  // (regen: Es fallen Tropfen · schneit: Es ist Schnee, bei Frost. schnee heißt, dass er liegt)
  regen: (g) => g.weather.level > 0.3 && !g.schneit,
  schneit: (g) => g.weather.level > 0.3 && !!g.schneit,
  // wiederregen: In diesem Stream hat schon ein Regen aufgehört (Schnee zählt nicht). (Code-Audit 11 R82-A46, 31.12.2026,
  // beim Mitlesen: „Regen an, Regen aus. Der ist echt verbuggt“ schrieb der Chat im ersten Regen, 14 Sekunden nachdem er
  // angefangen hatte)
  wiederregen: (g) => g.weather.endT !== undefined,
  langsam: (g) => g.player.kmh >= 3 && g.player.kmh < 90,
  offen: (g) => g.auction.phase === 'offen' && !!g.navi.target,
  // geboten: In der letzten Minute hat jemand geboten · ungeboten: in der letzten Minute nicht. offen heißt nur, dass
  // geboten werden darf, und das bleibt es fast die ganze Runde. (Code-Audit 11 R76-A6, 24.12.2026, beim Mitlesen: „Warum
  // ist das Navi heute so nervös? Der Chat bietet schon wieder.“ kam in 9 von 14 Streams erst zweieinhalb bis elf Minuten
  // nach dem letzten Gebot)
  geboten: (g) => g.t - g.gebotT < 60,
  ungeboten: (g) => !FACTS.geboten(g),
  ziel: (g) => !!g.navi.target,
  stau: (g) => !!g.stuck,
  netz: (g) => g.funkloch <= 0 && g.t - Math.max(g.funklochT, g.froschT) > 60,
  // … und für die Running Gags (CHAT.meme): start die ersten 150 s · lange nach einer Stunde Sendezeit · rekord vor
  // dem Rekord von 2021 · weit das Ziel mehr als zehn Minuten entfernt · nah weniger als eine · steht ohne Szene · laden
  // an der Säule · tv in der Folge · folge2 ab der zweiten · wende das Navi will wenden · siegen/gifhorn das Ziel · akku
  // unter 25 % · party beste Laune · studio das Sprachstudio sprach eben · durchsage eine Durchsage lief eben
  // (kassandra, karla, weronika, william: ihre) · donnerstag Streamtag · winter Dezember bis Februar · advent vom ersten
  // Advent bis zum 6. Januar, so lange wie der Weihnachtsschmuck · trocken weder Regen noch Schneefall · unfallfrei in diesem Stream kein
  // Rempler und kein Kratzer · wiedersauber mit Kratzern, aber seit drei Minuten Fahrt ohne neue · sauber seit einer Minute
  // Fahrt weder Rempler noch Kratzer · umgestellt das letzte Gebot löste ein anderes Ziel ab
  start: (g) => g.t < 150,
  // (Audit 9, Befund ZA1, 16.12.2026: lange zählte Spielsekunden; die Sendezeit, die Pause und Abspann nennen, ist die
  // Reiseuhr – airtime –, auf der Autobahn rund zehnmal so schnell. rekord: der Rekord von 2021, 14 Stunden 36
  // Minuten Sendezeit ist noch nicht erreicht – was „heute knacken wir ihn“ sagt, stimmt nur so lange.)
  lange: (g) => g.airtime > 3600,
  // stunden: nach mehr als drei Stunden Sendezeit – für „stundenlang“ und „seit drei Stunden“. (Code-Audit 11 R70-A8,
  // 23.12.2026: „Schon so spät? Vier Stunden Stream verquatscht“ schrieb der Chat nach einer Stunde, um elf Uhr vormittags)
  stunden: (g) => g.airtime > 3 * 3600,
  rekord: (g) => g.airtime < REKORD_AIR,
  weit: (g) => !!g.navi.target && g.navi.driveSecs() > 600,
  nah: (g) => !!g.navi.target && g.navi.driveSecs() < 60,
  steht: (g) => g.player.kmh < 3 && !g.tv && !g.charging && !g.automat,
  laden: (g) => !!g.charging,
  tv: (g) => !!g.tv,
  // wagen: Das Bild zeigt den Wagen, und Mini Adam sitzt darin. In einer Folge BrunnenTV steht der Brunnen im Bild, am
  // Kaugummiautomaten und am Weihnachtsmarkt steht er selbst draußen auf der Kiste. (Code-Audit 11 R73-A8, 24.12.2026:
  // „Gut, dass Mini Adam im Auto sitzt 😎“ schrieb der Chat auch, während er dort im Regen stand)
  wagen: (g) => g.scheibeImBild(),
  // cockpit: Das Bild zeigt das Cockpit, also auch OMI und den Mittelbildschirm – nicht den Wagen von der Drohne aus oder
  // an der Ladesäule. (Code-Audit 11 R74-A3, 24.12.2026: „Wann wieder Drohne?“ schrieb der Chat auch, während sie flog)
  cockpit: (g) => FACTS.wagen(g) && !g.charging && !g.drohne,
  // radio: Im Tesla läuft gerade ein Sender oder ein Lied (main.js radioSpielt). (Code-Audit 11 R76-A2, 24.12.2026: „Was
  // läuft da im Radio?“ fragte der Chat auch, wenn es aus war – und jede Fahrt beginnt mit ihm aus)
  radio: (g) => !!g.radioSpielt?.() && !g.radioStumm,
  // amziel: die Folge läuft am erreichten Navi-Ziel – nicht unterwegs (Taste B) und nicht am Brunnen des Zwischenstopps
  // (beide way: Die Runde läuft weiter, das Ziel steht noch im Navi). (Code-Audit 11 R38-D1, 20.12.2026: „Brunnen
  // gesichtet, Ziel erreicht, alles richtig gemacht“ kam in rund jeder fünften Folge unterwegs.)
  amziel: (g) => !!g.tv && !g.tv.way,
  // amweg: das Gegenteil, eine Folge mehr als die am Ziel. („Bonusbrunnen! „Gleich noch ein Brunnen für euch““ kam auch am
  // Brunnen des Ziels, Code-Audit 11 R70-A5, 23.12.2026)
  amweg: (g) => !!g.tv && g.tv.way,
  folge2: (g) => !!g.tv && g.tv.n >= 2,
  // (wende: vom Stand jetzt, nicht vom Gebot – nach der Wende will das Navi nicht mehr wenden; Code-Audit 11 R55-X1)
  wende: (g) => g.navi.wendetNoch(),
  siegen: (g) => !!g.navi.target && g.navi.target.special === 'siegen',
  // (nichtsiegen: Siegen steht nicht im Navi – „Da kann noch jemand Siegen bieten“ hieße sonst mit Siegen als Ziel „Bis
  // Siegen ist es noch weit. Da kann noch jemand Siegen bieten.“, Code-Audit 11 R53-T1, 20.12.2026)
  // (… und Siegen ist noch zu haben: nicht der Startort und nicht schon erreicht – auf beide bietet in diesem Stream
  // niemand mehr, navi.js candidates. Code-Audit 11 R54-Z1, 20.12.2026: Ab Siegen gestartet hieß es „Bis Erlangen ist
  // es noch weit. Da kann noch jemand Siegen bieten.“, Simulator Keim 5)
  nichtsiegen: (g) => {
    const nv = g.navi;
    if (nv.target && nv.target.special === 'siegen') return false;
    const s = nv.targets && nv.targets.find((t) => t.special === 'siegen');
    if (!s) return true;
    const tr = g.world && g.world.trip ? g.world.trip() : null;
    return !(nv.been && nv.been.has(s.place)) && !(tr && tr.home === s.place);
  },
  // (sonstwo: Siegen steht nicht als Navi-Ziel im Navi – „Hauptsache ankommen. Notfalls in Siegen 😂“ wäre mit Siegen als
  // Ziel kein Ausweichziel mehr. Code-Audit 11 R54-T2, 20.12.2026)
  sonstwo: (g) => !(g.navi.target && g.navi.target.special === 'siegen'),
  gifhorn: (g) => !!g.navi.target && g.navi.target.special === 'gifhorn',
  // (trier: Alle Zeilen dazu reden vom Ziel – „Trier im Navi!“ hieß es sonst auch auf der Durchfahrt nach Luxemburg,
  // Code-Audit 11 R71-A7, 23.12.2026)
  trier: (g) => !!g.navi.target && g.navi.target.special === 'trier',
  akku: (g) => g.player.battery < 25,
  party: (g) => g.eco.level >= 4,
  studio: (g) => g.t - g.studio.last < 20,
  durchsage: (g) => g.t - g.said.t < 20,
  // (wer eine Stimme beim Namen nennt, meint die, die eben sprach. Code-Audit 11 R67-A2, 23.12.2026: Nach einer Durchsage
  // von Brüll-William schrieb der Chat „Karla spricht!“, nach einer von Fräulein Kassandra „Das war bestimmt Brüll-William“)
  kassandra: eben('kassandra'),
  karla: eben('karla'),
  weronika: eben('weronika'),
  william: eben('william'),
  donnerstag: (g) => new Date(g.streamT ?? Date.now()).getDay() === 4,
  // (keindonnerstag: an jedem anderen Tag – „Und das ist nicht mal Donnerstag“, Code-Audit 11 R40-C3)
  keindonnerstag: (g) => new Date(g.streamT ?? Date.now()).getDay() !== 4,
  // (keinsamstag: „Der Schlaf-Stream ist doch samstags“ passt an jedem anderen Tag. Code-Audit 11 R67-A3, 23.12.2026)
  keinsamstag: (g) => new Date(g.streamT ?? Date.now()).getDay() !== 6,
  winter: (g) => saison(g) === 'winter',
  fruehling: (g) => saison(g) === 'fruehling',
  sommer: (g) => saison(g) === 'sommer',
  herbst: (g) => saison(g) === 'herbst',
  schnee: (g) => !!g.schneeHier?.(),
  // (plusgrade, warm, kalt: was das Thermometer im Cockpit gerade zeigt. Code-Audit 11 R80-A2, 30.12.2026, beim Mitlesen dreier
  // Streams: „Wir sind gerade im Plus … ich meine nur die Temperaturen“ schrieb der Chat bei −2 °C, „Wer bietet auf „irgendwo
  // mit Schatten“?“ bei −6 und „Kalte Füße?“ bei 19)
  plusgrade: (g) => grad(g) > 0,
  warm: (g) => grad(g) >= WARM_AB,
  kalt: (g) => grad(g) <= 5,
  // (der Besitzer, 24.12.2026: „Weihnachtsdeko zu Weihnachten“. Mit winter flogen in Celle noch im Februar Weihnachtsbäume)
  advent: (g) => istZeitAm('advent', g.streamT, g.jahreszeit),
  trocken: (g) => g.weather.level <= 0.3,
  // (unfallfrei: Der Chat lobt jede volle Minute ohne Rempler, CHAT.clean – „Lack wie neu ✨“ und „Heute geht alles
  // reibungslos“ schrieb er auch mit Beule. Nach der Reparatur klebt ein Pflaster. Code-Audit 11 R67-A7, 23.12.2026)
  unfallfrei: (g) => g.player.damage.pristine,
  // (wiedersauber: Der Wagen hat etwas abbekommen, seitdem fährt er aber schon drei volle Minuten sauber. Dann loben sie
  // das Fahren, nicht den Lack. Der Eigentümer, 24.12.2026: „Das Sprachstudio meldet „kein Kratzer“, aber das Auto hat
  // definitiv Kratzer abbekommen.“ Der Anlass sauber zählt nur, was die Laune zuletzt hob, nicht, wie der Wagen aussieht)
  wiedersauber: (g) => !g.player.damage.pristine && g.eco.cleanN >= 3,
  // (sauber: Wer ihn fürs Fahren lobt, tut es nicht gleich nach einem Rempler. Beim Mitlesen, 24.12.2026: „Mini Adam
  // fährt wie ein Profi!“ kam als Durchsage auch wenige Sekunden danach)
  sauber: (g) => g.eco.cleanN >= 1,
  // (umgestellt: Das erste Gebot einer Runde überbietet niemanden. Code-Audit 11 R67-A9, 23.12.2026: „Überboten! 🤑“ und
  // „Ziel getauscht?“ schrieb der Chat auch, wenn das Navi vorher gar kein Ziel hatte)
  umgestellt: (g) => g.navi.umgestellt,
  // (zehner: Der Letzte hat genau zehn Euro draufgelegt · dreistellig: So hoch steht das Gebot. Code-Audit 11 R82-A38,
  // 31.12.2026, beim Mitlesen: „+10 € gegen Bontana lol“ schrieb der Chat, da waren es fünfzig)
  zehner: (g) => g.navi.mehr === 10,
  dreistellig: (g) => g.navi.bid >= 100 && g.navi.bid < 1000,
  // (mehrabos, abos5: Eben hat jemand mehrere Abos verschenkt, oder genau fünf. Oft ist es nur eins. Code-Audit 11
  // R81-A19, 30.12.2026, beim Mitlesen: „einfach_erwin verschenkt ein Abo an den Chat!“, und der Chat rief „Ach du grüne
  // Neune. Sub-Bombe!“. In 20 Streams kamen auf 68 einzelne Abos 40 solche Zeilen, vom „Abo-Regen“ bis zu „fünf Subs“)
  mehrabos: (g) => g.geschenkt > 1,
  abos5: (g) => g.geschenkt === 5,
  // (grosszuegig: Der Letzte gab mindestens zwanzig Euro · nachgezogen: genauso viel wie ein anderer eben vor ihm. Code-Audit 11
  // R83-A54, 31.12.2026, beim Mitlesen: „So großzügig?“ hieß es auch zu 1,50 €, und „Er hat gesehen, wie viel du gegeben hast,
  // und gab einfach genauso viel“ nach einer Spende wie jeder anderen)
  grosszuegig: (g) => g.spende.betrag >= 20,
  nachgezogen: (g) => g.spende.nachgezogen,
  // (polizeiwieder, polizei3: Die Polizei Gifhorn kommt in diesem Stream nicht zum ersten Mal, oder genau zum dritten.
  // R81-A20, 30.12.2026: „Das ist schon die dritte Polizei“ schrieb der Chat auch zum ersten Streifenwagen)
  polizeiwieder: (g) => g.polizeiN > 1,
  polizei3: (g) => g.polizeiN === 3,
  polizeikommt: (g) => !!g.policeCar && g.policeCar.s <= g.player.s + (g.policeCar.len + g.player.len) / 2,
  // (sitzheizung: OMI hat auf „Hey OMI“ hin einen Sitz geheizt. Code-Audit 11 R84-A128, 31.12.2026: „Sitzheizung Stufe 3 🥵“
  // und „Hoffentlich nur der Beifahrersitz 😅“ schrieb der Chat auch nach der ersten Bitte, und die dreht nur die Heizung auf)
  sitzheizung: (g) => g.heizung.sitz || g.heizung.beifahrer,
  // … und für die Running Gags (gags.js): gleich ein Ort liegt kurz voraus auf dem Weg (der Geo-Tracker nennt ihn) ·
  // glotz die Zuschauerzahl steht (kein Funkloch; das Glotzometer nennt sie) · faehrt der Wagen ist in Fahrt (die
  // Paketsuche; am Brunnen und an der Säule rollt er nur noch aus)
  gleich: (g) => !!g.gags.nextTown(),
  // … linksverkehr: der Wagen fährt in einem Land mit Linksverkehr (map/linksverkehr.js; die Box des Bundesamts)
  linksverkehr: (g) => !!g.world.trip && secLinks(g.world.trip()?.section),
  // … rechtsverkehr: überall sonst – für Sätze, deren Zitat eine Seite nennt. Im Linksverkehr tauscht der Chat links und
  // rechts, aber nicht in „…“ (map/linksverkehr.js): In London hieß es „Rechte Spur zu. „… Sie müssen nach rechts
  // gehen.““ (gefunden beim Schreiben, 22.12.2026)
  rechtsverkehr: (g) => !FACTS.linksverkehr(g),
  glotz: (g) => g.viewers > 0 && g.funkloch <= 0,
  // … stabil: die Zuschauerzahl steht und bewegt sich seit einer halben Minute kaum (Game.zuschauerStabil). (Code-Audit 11
  // R74-A1, 24.12.2026, beim Mitlesen: „Zuschauerzahl steht“ und „Alle bleiben dran!“ trugen nur glotz und kamen auch,
  // während sie um ein Fünftel stieg oder um ein Achtel fiel)
  stabil: (g) => FACTS.glotz(g) && g.zuschauerStabil(),
  faehrt: (g) => g.player.kmh >= 3 && !g.tv && !g.charging,
  // … und für die Sprachdurchsagen (game/durchsagen.js): land auf der Landstraße · spaet ab acht Uhr abends (die Uhr des
  // Streams) · mau schlechte Laune im Chat · nichtrechts nicht auf der rechten Spur · links die linke Spur ist frei (kein Stichwort für den Radarwarner: mit und
  // ohne ihn verläuft der Stream gleich, radar-test) · zum Moment, DS.moment Sekunden lang: geblitzt, rempler
  // (gerempelt), folge (eine Folge BrunnenTV ist eben vorbei), geladen (eben geladen, mit Popcorn), spende (eine große
  // Spende) · rechts, troedelt (siehe unten)
  // (Audit 9, Befund DA1, 16.12.2026: Das Stichwort fragte nach 'conn', der Verbindungsfahrbahn am Autobahnkreuz –
  // die [land]-Zeilen und Landstraßen-Durchsagen kamen dort und auf keiner Landstraße. Die Landstraße heißt in trip.js
  // 'land'.)
  land: (g) => g.roadKind() === 'land',
  spaet: (g) => istSpaet(g.clock),
  // dunkel: Draußen ist es Nacht. (Code-Audit 11 R80-A6, 30.12.2026: Seit die Sonne nach dem Datum untergeht, wird es im Juli erst
  // nach zehn dunkel. „Alles dunkel draußen“ schrieb der Chat trotzdem ab acht)
  dunkel: (g) => istNacht(g.clock),
  // hell: Draußen ist es Tag. Einen Regenbogen gibt es nur in der Sonne, und eine schöne Aussicht sieht man nachts nicht.
  // (Code-Audit 11 R71-A8, 23.12.2026: „Hoffentlich kommt ein Regenbogen“ schrieb der Chat um halb drei Uhr nachts)
  hell: (g) => istHell(g.clock),
  // dunkelt: Es wird gerade dunkel · primetime: die beste Sendezeit, 20 bis 23 Uhr. (Code-Audit 11 R70-A7, 23.12.2026: „Es
  // wird echt schnell dunkel, wir müssen uns beeilen“ und „Primetime!“ trugen spaet und kamen auch um halb vier Uhr nachts)
  dunkelt: (g) => wirdDunkel(g.clock),
  primetime: (g) => istPrimetime(g.clock),
  mau: (g) => g.eco.level <= 1,
  // heiter: Der Chat ist gut drauf oder besser (die Stufen, in denen er aus CHAT.cheerful plaudert, stream.js updateChat).
  // (Code-Audit 11 R69-A8, 23.12.2026: Die Mods schrieben „Gute Stimmung hier heute 😊“, während das Sprachstudio meldete
  // „Der Chat schmollt.“)
  heiter: (g) => g.eco.level >= 3,
  // still: Im Chat schreibt gerade kaum jemand (stream.js STILL). Nur für Chatzeilen: Mit diesem Stichwort hinge die Wahl
  // einer Ansage an jeder einzelnen Chatzeile, und der Chat hat seinen eigenen Zufall (ortschat-test). (Code-Audit 11
  // R70-A12, 23.12.2026: „Chat wie leergefegt“ stand im Chat, während zwanzig Zeilen in zehn Sekunden durchliefen, und das
  // Sprachstudio sagte dazu „so still, dass man den Akku summen hört“)
  still: (g) => !!g.chatStill?.(),
  links: (g) => !!g.left && g.left.open,
  // linkszu: Die linke Spur ist nicht freigeschaltet, und der Wagen fährt auch nicht auf ihr. („Jetzt bräuchten wir die
  // linke Spur“ rief der Chat auch, wenn er auf ihr hinter jemandem klebte: Hinweis von Codex, 22.12.2026) Nicht in einer
  // Baustelle: Dort sind die linken Spuren gesperrt, und freischalten kann sie niemand (updateLeftLane). (Code-Audit 11
  // R81-A26, 30.12.2026, beim Mitlesen: „Spendet mal die linke Spur 😏“, mitten in der Gasse)
  linkszu: (g) => !g.left?.open && !g.player.inLeftLane && !g.bau?.active,
  // nichtrechts: der Wagen fährt nicht auf der rechten Spur (mehr als eine halbe Spur links von der rechtesten
  // befahrbaren Spur unserer Richtung, ohne Ein- und Ausfädelstreifen). Audit 11 R3: „Der alte Mini Adam würde jetzt
  // schön rechts fahren.“ kam auch, wenn er brav rechts fuhr – „Der alte Mini Adam würde …“ darf nie behaupten, dass er
  // etwas nicht tut, was er gerade tut (Eigentümer, 01.12.2026).
  nichtrechts: (g) => g.player.x < rechteSpur(g.player) - SPUR_HALB,
  // rechts: der Wagen fährt auf der rechten Spur (nicht mehr als eine halbe Spur neben der rechtesten befahrbaren Spur
  // unserer Richtung; auf dem Ein- oder Ausfädelstreifen nicht) · troedelt: er rollt langsam (TROEDELT). Im Linksverkehr
  // rechnet die Simulation seitenverkehrt: Ihre rechte Spur ist die linke im Bild, und der Satz sagt dort „links“
  // (linksverkehr.js seiten) – das Stichwort gilt in beiden Ländern unverändert. (Der Eigentümer, 19.12.2026, siehe
  // TROEDELT: „Verkehrsmeldung: Ein Mini Adam fährt rechts …“ kam auch, wenn er links fuhr.) Hinter jemandem festgehangen
  // trödelt er nicht (Hinweis von Codex, 23.12.2026: Im Stau rief ihn der Chat „Trödel-Adam 🐌“; Game.rolltLangsam) ·
  // flink: In diesem Stream hat ihn der Chat noch nicht Trödeladam genannt
  rechts: (g) => Math.abs(g.player.x - rechteSpur(g.player)) <= SPUR_HALB,
  troedelt: (g) => g.rolltLangsam() && g.troedel.seit >= TROEDELT.dauer,
  flink: (g) => !g.troedel?.gerufen,
  // zuegig: Er fährt gerade so flott, wie es hier geht (Autobahn ab PACE.slowBelow, sonst fast das Limit: Unter 125 murrt
  // der Chat schon über das Tempo, bei 109 schwärmte er trotzdem davon, 24.12.2026) – für alles, was vom
  // Tempo schwärmt. (Code-Audit 11 R70-A17, 23.12.2026: Die Laune einer schnellen Runde hält noch gut zwei Minuten vor.
  // „Flott! Höchsttempo!“ stand darum auch bei 73 km/h auf der Autobahn im Chat, einmal gleich hinter „Trödel-Adam 🐌“)
  // Und erst, wenn er seit 20 s hinter niemandem mehr festhängt: Der Abstand kommt und geht. (R76-A3, 24.12.2026: „Heute
  // im Expresstempo 🚀“ stand fünf Sekunden hinter „Jetzt sind wir auch vollwertiges Mitglied dieser Schlange“)
  zuegig: (g) => FACTS.faehrt(g) && g.t - g.stauT > 20 && (g.player.kmh >= PACE.slowBelow || g.haeltLimit()),
  // vorn: Seit VORN.ruhe Sekunden ist niemand an ihm vorbeigezogen, und hinter ihm holt gerade niemand auf. (Code-Audit 11
  // R77-A1, 24.12.2026: „Jetzt zieht keiner mehr an uns vorbei. Das feiern sie.“ sagte das Sprachstudio ab 100 km/h. Bei
  // 130 ziehen aber gut zwei Wagen in der Minute vorbei.) Abseits der Autobahn zählt nur, wer an ihrem Ende mit ihm
  // hinausfuhr (world/traffic.js weg), der übrige Verkehr fährt woanders. (R78-A25, 24.12.2026, Hinweis von Codex)
  vorn: (g) => g.t - g.vorbeiT > VORN.ruhe && !g.traffic.cars.some((c) => (!g.offAutobahn || c.weg) && c.s <= g.player.s && c.s > g.player.s - VORN.weit && c.speed > g.player.speed + 1),
  // knapp: Eben hat er jemanden haarscharf überholt (Game.onNearMiss), so lange wie die Momente darunter
  knapp: (g) => g.t - (g.manoeuvres.at(-1) ?? -Infinity) < DS.moment,
  geblitzt: (g) => g.ds.just('geblitzt'),
  rempler: (g) => g.ds.just('rempler'),
  folge: (g) => g.ds.just('folge'),
  geladen: (g) => g.ds.just('geladen'),
  spende: (g) => g.ds.just('spende'),
  // … und für die Memes aus Wiki, Medien und Podcast (data-memes.js, game/memes.js): der Ort ist das Navi-Ziel oder
  // der Wagen fährt gerade durch ihn · polen/frankreich ebenso fürs Land · raid jemand raidet seit höchstens anderthalb
  // Minuten, knolli/scarbex: König Knolli oder Scarbex (grosse.js) · uewagen ein Übertragungswagen steht gerade voraus
  // am Rand
  hamburg: (g) => hier(g, 'Hamburg'),
  // Frau Eber (data-memes.js): in Mdina erzählte Adam ihre Unfug-Geschichte
  mdina: (g) => hier(g, 'Mdina'),
  fulda: (g) => hier(g, 'Fulda'),
  bonn: (g) => hier(g, 'Bonn'),
  dortmund: (g) => hier(g, 'Dortmund'),
  modellstadt: (g) => hier(g, 'SkylineTV-LIVE-Stadt'),
  koeln: (g) => hier(g, 'Köln'),
  konstanz: (g) => hier(g, 'Konstanz'),
  luebeck: (g) => hier(g, 'Lübeck'),
  // Fischbrötchen, Scambetrug und die Bürstenfrau (data-memes.js)
  innsbruck: (g) => hier(g, 'Innsbruck'),
  bremen: (g) => hier(g, 'Bremen'),
  laboe: (g) => hier(g, 'Laboe'),
  leipzig: (g) => hier(g, 'Leipzig'),
  berlin: (g) => hier(g, 'Berlin'),
  hannover: (g) => hier(g, 'Hannover'),
  // nicht…: weder in diesem Ort noch auf dem Weg dorthin. (Code-Audit 11 R80-A10, 30.12.2026: Beim Funkloch in Gifhorn sagte OMI „In
  // Gifhorn wollte ein Hausmeister alle Frequenzen löschen. Hier war er nicht.“, und in Innsbruck hoffte der Chat auf „keine
  // 6 € wie in Innsbruck“)
  nichtbocholt: woanders('Bocholt'),
  nichtbraunschweig: woanders('Braunschweig'),
  nichtgifhorn: woanders('Gifhorn'),
  nichtinnsbruck: woanders('Innsbruck'),
  nichtmuenster: woanders('Münster'),
  nichtnuernberg: woanders('Nürnberg'),
  nichtsanfrancisco: woanders('San Francisco'),
  polen: (g) => imLand(g, 'PL'),
  frankreich: (g) => imLand(g, 'FR'),
  // (deutschland: Der Wagen ist gerade dort, egal wohin er fährt. Code-Audit 11 R81-A23, 30.12.2026: „Das ist normal in
  // Deutschland“ schrieb der Chat auch, wenn der Wagen in Italien stand)
  deutschland: (g) => g.world.trip?.()?.country === 'DE',
  // europa: der Wagen fährt in Europa. (Über vier Wohnmobile schrieb der Chat auch in Japan und Südafrika „Die fahren
  // bestimmt alle an die Nordsee“, Code-Audit 11 R70-A5, 23.12.2026)
  europa: (g) => !UEBERSEE.has(g.world.trip?.()?.country),
  raid: (g) => g.t - g.raidT < 90,
  knolli: (g) => FACTS.raid(g) && g.grosse?.raidVon?.id === 'knolli',
  scarbex: (g) => FACTS.raid(g) && g.grosse?.raidVon?.id === 'scarbex',
  uewagen: (g) => !!(g.memes && g.memes.wagen && g.memes.wagen.seen),
  // … und fürs Ortsgedächtnis des Chats (data-orte-chat.js, EreignissePart.ortChat): drin der Wagen ist in dem Ort,
  // an den der Chat sich erinnert · unterwegs der Ort ist erst das Navi-Ziel
  drin: (g) => !!g.ortCtx && g.ortCtx.drin,
  unterwegs: (g) => !!g.ortCtx && !g.ortCtx.drin,
  // laeuft: Der Brunnen des Orts, durch den der Wagen gerade fährt oder aus dem er eben kommt (dsHier), hat Wasser.
  // (Unterwegs weiß das noch niemand. Code-Audit 11 R77-A3, 24.12.2026: Der Brunnen in Genf war leer, Herr Schönnbrun rief
  // „Hier ist kein Wasser drin!“, und 14 Sekunden nach der Folge warnte Brüll-William: „Hundertvierzig Meter Wasserstrahl
  // in Genf! BrunnenTV bittet alle, einen Schritt zurückzugehen!“)
  laeuft: (g) => {
    const zustand = townHere(g) >= 0 ? g.world.zustand?.(g.world.trip().section) : g.t - g.ds.ortT < DS.moment ? g.ds.brunnen : 'an';
    return !TROCKEN.has(zustand);
  },
  // … und für alles, was auf einen Brunnen erst hofft: vorfolge – aus dem Ort, von dem die Rede ist (ortCtx, sonst der,
  // durch den der Wagen fährt), kam in diesem Stream noch keine Folge, und der Startort ist es nicht (dort hält er nicht) ·
  // durchfahrt – das gilt, und der Wagen fährt nur durch: Das Navi-Ziel ist ein anderer Ort, und er bremst auch nicht schon
  // zum Halt am Brunnen (stopping) · folgelos – die letzte Folge ist mehr als FOLGELOS Sekunden her oder steht noch aus. (Code-Audit 11 R71-A16, 23.12.2026: Eine halbe Minute nach der Folge am Brunnen von
  // Düsseldorf hieß es „Hallo Düsseldorf! Mini Adam fährt durch. Gibt es hier einen Brunnen für BrunnenTV?“, drei Minuten
  // nach einer anderen „wann gibt es endlich eine neue Folge BrunnenTV?“)
  vorfolge: (g) => {
    const key = g.ortCtx ? g.ortCtx.key : placeKey(townHere(g));
    const tr = g.world.trip ? g.world.trip() : null;
    return !!key && !g.folgenOrte?.has(key) && !(tr && placeKey(tr.home) === key);
  },
  durchfahrt: (g) => {
    const i = townHere(g);
    return i >= 0 && FACTS.vorfolge(g) && !g.navi.stopping && !(g.navi.target && g.navi.target.place === i);
  },
  folgelos: (g) => !g.tv && g.t - (g.ds.moments.folge ?? -1e9) > FOLGELOS,
  // … und für „meine erste Spende“ und „ich bin gerade erst reingekommen“ in einer Durchsage: Von ihrem Käufer kam in
  // diesem Stream vorher noch nichts (Game.bekannte). Vor dem Kauf steht er nicht fest, dsKaeufer sucht dann so jemanden
  neuling: (g) => !g.ds.pending || g.ds.pending.neu,
  // … und für Sätze, die ein gekauftes Teil aus dem Shop voraussetzen (Michael, 16.12.2026: „Die Ansage, dass die
  // Sattelitenschüssel hoffentlich dicht hält macht nur Sinn, wenn die Sattelitenschüssel schon gekauft wurde.“)
  starlink: (g) => !!g.up?.starlink,
  konfetti: (g) => !!g.up?.konfetti,
  // … und für den Chat der Zwischenstopp-Abstimmung (zwischenstopp.js ZWISCHEN_TEXT.chat): uneinig – im Chat hat schon
  // für mindestens zwei Brunnen jemand gestimmt (Code-Audit 11 R40-C2)
  uneinig: (g) => !!g.zwVote && g.zwVote.stimmen.filter((k) => k > 0).length >= 2,
  // … und für den Jubel über den Zuschauerrekord (CHAT.record), der die Zahl von heute mit einer früheren vergleicht:
  // „Heute mehr!“ als 6.500 nur darüber, „Knacken wir das?“ (16.174, Gamescom) und „Da geht noch was“ (30.995, Rastatt)
  // nur darunter. (Code-Audit 11 R41-D1, 20.12.2026: Der erste Rekord kommt bei 600 bis 1.000 Zuschauern, jeder spätere
  // erst über der Spitze eines Raids, rund 50.000 – beide Male stimmte eine der Zeilen nicht)
  // Ebenso im Geplauder: „Da geht noch was“ zu den 7.000 von Ostern 2024 nur darunter, „sind es wieder nur 3.000“ nur
  // darüber (R74-A1)
  ueber6500: (g) => g.viewers > 6500,
  ueber3000: (g) => g.viewers > 3000,
  unter7000: (g) => g.viewers < 7000,
  // … und für den Chat zum Zuschlag (CHAT.zuschlag): wieder – am Ziel der Runde (auch hinter einem Zwischenstopp, haupt)
  // steht schon eine Folge im Album, Mini Adam war also schon dort. (Code-Audit 11 R46-G1, 20.12.2026: „Schon wieder
  // derselbe Ort?“ und „Da war Adam doch schon!“ kamen bei etwa jedem zwölften Zuschlag, auch an Orten, an denen er nie war;
  // in diesem Stream besuchte Orte bietet niemand, ETAPPEN)
  wieder: (g) => {
    const t = g.navi.haupt || g.navi.target;
    return !!t && g.navi.albumOrte.has(placeKey(t.place));
  },
  // … und fürs Lob auf flotte Runden (CHAT.flott): ziele – in diesem Stream sind mindestens zwei Ziele geschafft ·
  // erreicht – das letzte eben, ein neues gibt es noch nicht (22.12.2026: „Schon wieder ein Ziel geschafft?!“ kam auch
  // mitten in der ersten Runde)
  ziele: (g) => g.stats.naviReached >= 2,
  erreicht: (g) => !!g.navi.reached,
  unter16174: (g) => g.viewers < 16174,
  unter30995: (g) => g.viewers < 30995,
};
/**
 * Das Ortsgedächtnis des Chats (EreignissePart.ortChat): Ist der Chat gerade dran, erinnert er sich mit dem Anteil
 * share an den Ort oder das Land; danach frühestens wieder nach drin Sekunden (im Ort) oder ziel Sekunden (das Navi-Ziel,
 * ein Land). Auf dem Weg zum Ziel nimmt er höchstens den Anteil zielAnteil seiner Zeilen, der Rest bleibt für die Ankunft.
 * (Seit dem 22.12.2026 hat jeder Ort mehr eigene Zeilen, im Schnitt sechs; der Eigentümer: „Jede Stadt soll weitere eigene
 * individuelle Nachrichten im Chat … bekommen.“ Mit den Werten von vorher – share 0.45, drin [9, 16], ziel [45, 90],
 * zielAnteil 0.5 – kam davon an einem Ziel nur gut die Hälfte, gemessen in vier Streams zu 40 Minuten.)
 * Was eine Durchsage über den Ort erzählt, erzählt der Chat danach nicht noch einmal – und echo Sekunden, bevor die
 * nächste gekauft wird, auch nicht vorweg (Durchsagen.erzaehlt). Ebenso die Geschichte des Fundstücks am Straßenrand
 * (fundstueckHier): Zwei gemeinsame Wörter, und die Zeile bleibt in diesem Ort weg; eins, und sie kommt nach allen anderen.
 * (Code-Audit 11 R80-A12, 30.12.2026: „Ich sehe aus wie so eine Schildkröte“ stand in Volente zweimal in einer Minute im
 * Chat. Eins genügt hier nicht: In Binz handelt alles von Prora, dort bliebe der Chat stumm)
 * Und von zwei Zeilen über dasselbe kommt in einem Stream nur eine, wenn die andere danach nichts Neues bringt (erzaehlt.js).
 */
export const ORTSGEDAECHTNIS = { share: 0.6, drin: [8, 14], ziel: [28, 55], zielAnteil: 0.6, echo: 20 };
// Radarwarner (Shop): so viele Meter vor dem Tempo-120-Schild eines Blitzers schlägt er an (ahead); erst piept das
// Kästchen (audio.js RADAR_BEEP, gut 0,6 s), lead Sekunden später – wenn es fertig ist – folgen OMIs Gong und ihre Ansage
// stale: so viele Sekunden darf OMIs Warnung warten (ein laufender Satz redet aus), danach ist der Blitzer vorbei
export const RADAR = { ahead: 180, lead: 0.7, stale: 3 };

export class EreignissePart {
  /** Das Ortsgedächtnis vergisst (neuer Stream): keine Zeile ist schon gelaufen, und nichts ist erzählt (erzaehlt.js). */
  ortReset() {
    this.erzaehlt = new Erzaehlt();
    this.ortUsed = new Set();
    this.ortKern = new Map(); // worum es in den Zeilen eines Ortes schon ging (kern), je Schlüssel eine Liste
    this.ortN = new Map();
    this.ortChatT = 0;
    this.ortCtx = null;
    this.platzGesagt = ''; // wozu der Chat am Brunnenplatz zuletzt etwas geschrieben hat: „Markt <Ort>“ oder der Ort des Bauwerks
  }

  /**
   * Das Ortsgedächtnis des Chats (data-orte-chat.js; Michael, 08.12.: „ungefähr 5000“ Zeilen, aus dem Wissensarchiv):
   * Fährt der Wagen durch einen Ort, in dem SkylineTV LIVE schon war, erinnert sich der Chat an ihn – sonst ans
   * Navi-Ziel, ans Land, in dem der Wagen gerade fährt (außer Deutschland), und ans Land des Ziels. Jede Zeile kommt
   * höchstens einmal je Stream. Ob ein Satz nur im Ort oder nur auf dem Weg dorthin passt, sagen die Stichworte
   * drin/unterwegs (FACTS). Ergebnis: die Zeile ohne Stichworte, '' wenn gerade keine dran ist. Gewürfelt wird mit dem
   * Zufall des Chats (chatRnd), das übrige Spiel merkt davon nichts.
   *
   * Kommt der Wagen an einem Weihnachtsmarkt oder an dem Bauwerk vorbei, für das der Ort bekannt ist, geht das vor, und die
   * erste Zeile wartet auf keine Pause: Nach einer Viertelminute liegt es hinter ihm.
   */
  ortChat() {
    // (bei einem Erlebnis, etwa bei Ed Debbie’s, geschieht gerade, woran sich der Chat sonst erinnert: erlebnis.js)
    if (this.markt.run?.besuch) return '';
    const O = ORTSGEDAECHTNIS;
    const markt = marktHier(this);
    const bau = bauwerkHier(this);
    const blick = markt ? 'Markt ' + markt : bau; // was gerade ins Bild kommt
    if ((!blick || blick === this.platzGesagt) && (this.t < this.ortChatT || this.chatRnd() >= O.share)) return '';
    const here = townHere(this);
    const t = this.navi.target;
    const tgt = t && places[t.place] ? t.place : -1;
    const tr = this.world.trip ? this.world.trip() : null;
    const land = tr && tr.country && tr.country !== 'DE' ? tr.country : '';
    const zielLand = tgt >= 0 && places[tgt].cc !== 'DE' ? places[tgt].cc : '';
    // [Zeilen, im Ort?, Pause danach, Schlüssel fürs Zählen]
    const wahl = [
      [markt && marktChat(markt), true, O.drin, markt],
      [markt && MARKT_CHAT_ALLE, true, O.drin, markt],
      [bau && BAUWERK_CHAT[bau], true, O.drin, bau],
      [here >= 0 && ORT_CHAT[placeKey(here)], true, O.drin, placeKey(here)],
      [tgt >= 0 && tgt !== here && ORT_CHAT[placeKey(tgt)], false, O.ziel, placeKey(tgt)],
      [land && LAND_CHAT[land], true, O.ziel, land],
      [zielLand && zielLand !== land && LAND_CHAT[zielLand], false, O.ziel, zielLand],
    ];
    for (const [zeilen, drin, gap, key] of wahl) {
      if (!zeilen) continue;
      const n = this.ortN.get(key) || 0;
      if (!drin && n >= Math.ceil(zeilen.length * O.zielAnteil)) continue;
      this.ortCtx = { drin, key };
      const bald = this.T.durchsage < O.echo;
      const fund = kern((drin && fundstueckHier(this)?.satz) || '', key);
      const davor = this.ortKern.get(key) || [];
      const topf = [[], []]; // ohne ein Wort aus dem Satz zum Fundstück, mit einem
      for (const l of zeilen) {
        if (this.ortUsed.has(l) || !this.fits(l) || this.erzaehlt.schon(untag(l), this.chatNr)) continue;
        const worum = kern(untag(l), key);
        if (davor.some((k) => nichtsNeues(worum, k)) || this.ds.erzaehlt(key, worum, bald)) continue;
        topf[[...worum].filter((w) => fund.has(w)).length]?.push(l);
      }
      const frei = topf[0].length ? topf[0] : topf[1];
      this.ortCtx = null;
      if (!frei.length) continue;
      const line = frei[Math.floor(this.chatRnd() * frei.length)];
      this.ortUsed.add(line);
      this.ortKern.set(key, [...davor, kern(untag(line), key)]);
      this.ortN.set(key, n + 1);
      this.ortChatT = this.t + gap[0] + this.chatRnd() * (gap[1] - gap[0]);
      this.platzGesagt = blick || this.platzGesagt;
      return untag(line);
    }
    return '';
  }

  /**
   * Am Blitzer vorbei (Autobahn, Ort, Landstraße) mit dem Tempolimit limit. over: zu schnell – Blitz (flash(on)
   * schaltet die Blitzlinse der Welt), Bußgeld, Foto (mit dem Limit in der Datenzeile), Chat; sonst ein Lob. Ein
   * Blitzer kündigt sich nie an: das tut nur der Radarwarner.
   */
  passCamera(over, flash, limit) {
    const p = this.player;
    if (over) {
      this.fx.flash(1);
      this.audio.flash();
      this.onMood('startled', 1);
      this.oha?.merke('blitz');
      flash(true);
      this.later(0.15, () => flash(false));
      this.stats.photos++;
      this.gags.fail('blitzer');
      this.dsMoment('blitz');
      // Tempo und Uhrzeit im Moment des Blitzes festhalten (danach wird meist gebremst)
      const kmh = Math.round(p.kmh);
      const clock = fmtClock(this.clock);
      // (das Bußgeld steht mit dem Blitz fest: Endet der Stream in den 0,6 s – aus der Pause, mit dem letzten Rempler –,
      // bucht end() es noch, und der Zwischenstand zählt es mit, Game.laterGeld; Code-Audit 11 R37-G1)
      this.laterGeld(0.6, -BUSSGELD.blitzer, () => {
        this.fine(BUSSGELD.blitzer, 'Bußgeld');
        this.ui.photo(kmh, clock, limit);
      });
      this.burst(CHAT.blitzer, 3, 2);
      // ab und zu stichelt danach jemand: ohne Radarwarner mit einem Wink zum Shop, mit ihm erst recht
      if (chance(0.5)) this.later(rand(2.4, 3.6), () => this.chat(this.chatLine(this.hasRadar ? CHAT.radarTrotz : CHAT.radarFehlt)));
      this.cockpit.nomi.setMood('surprised', 2);
      // teuer für Mini Adam, aber der Chat liebt das Foto
      this.eco.cheer('blitzerFlash');
    } else {
      this.stats.blitzerClean++;
      this.thrill('blitzerClean', 'vorbildliches Fahren');
      this.ui.toast('📸 Nicht geblitzt – vorbildlich!', 'good');
    }
  }

  /**
   * Blitzer im Ort und auf der Landstraße (world/xxl/blitzer.js camerasOf, dieselben, die die Welt aufstellt): Wer an
   * einem vorbeifährt (vorwärts), wird an seinem Tempolimit gemessen. Mit dem Radarwarner piept es RADAR.ahead Meter
   * vorher, dann sagt OMI es an, und sein Lämpchen blinkt bis zum Blitzer (roadAlarm); ohne ihn kommt nichts vorher.
   */
  roadCameras(p) {
    const trip = this.world.trip();
    const s = p.s;
    const prev = this.cam.prev ?? s;
    this.cam.prev = s;
    this.cam.alarm = null;
    if (!trip || !trip.cur || s < prev) return;
    for (const c of camerasAlong(trip.cur.sections, prev - 1, s + RADAR.ahead)) {
      if (this.cam.seen.has(c.key)) continue;
      if (prev < c.s && s >= c.s) {
        this.cam.seen.add(c.key);
        this.passCamera(p.kmh > triggerKmh(c.limit), (on) => this.world.flashCamera?.(on), c.limit);
        continue;
      }
      if (!this.hasRadar || c.s <= s) continue;
      if (!this.cam.warned.has(c.key)) {
        this.cam.warned.add(c.key);
        this.audio.radar();
        this.later(RADAR.lead, () => this.say(BOARD.blitzer, 'wink', { priority: false, vorn: true, stale: RADAR.stale }));
      }
      this.cam.alarm = c;
    }
  }

  // --- Sprachdurchsagen ---------------------------------------------------------------
  /**
   * Ein Moment, zu dem die Zuschauer gern etwas sagen (durchsagen.js MOMENTS: blitz, rempler, folge, laden, spende,
   * links, dazu schild, das Ortsschild; who: wer groß gespendet hat): Die nächste Durchsage wird bald gekauft (DS.after)
   * und passt dann zum Moment – aber nie früher als DS.soon nach der letzten (Momente machen die Durchsagen passender,
   * kaum häufiger).
   */
  dsMoment(kind, who) {
    this.ds.moment(kind, who);
    // (große Spenden kommen bei bester Laune im Minutentakt: Sie machen die nächste passender, aber nicht früher)
    if (kind === 'spende' || !this.T) return;
    const wait = Math.max(this.ds.rand(DS.after[0], DS.after[1]), DS.soon - (this.t - this.ds.boughtT));
    this.T.durchsage = Math.min(this.T.durchsage, wait);
  }

  /**
   * Darf eine gekaufte Sprachdurchsage jetzt sprechen? Nur in einer ruhigen Lücke: keine Szene (Folge, Ladestopp, Halt am
   * Brunnen) und nicht kurz vor dem Brunnen (DS.goal: gleich beginnt die Folge), kein Funkloch, in der Sprachausgabe
   * spricht und wartet niemand, seit DS.quiet Sekunden keine Stimme (OMI, Studio, Megafon: voiceUntil; quietFrom, bis wann
   * die anderen sprachen), die letzte Durchsage mindestens DS.min her, und das Sprachstudio ist nicht gleich dran (es hat
   * Vorrang). goal false: auch kurz vor dem Brunnen (die Hymne am Ortsschild, hymne); studio false: Das Studio wartet
   * ohnehin (eine Durchsage, die sich die Lücke länger freihält, extraDurchsage hold).
   */
  dsQuiet(quietFrom, goal = true, studio = true, gap = DS.quiet) {
    if (this.tv || this.charging || this.automat || this.halt || this.navi.stopping || this.funkloch > 0) return false;
    if (goal && this.navi.target && this.navi.driveSecs() < DS.goal) return false;
    if (this.speech.busy || this.speech.queue.length) return false;
    if (this.t - this.said.t < DS.min) return false;
    const studioFrei = !studio || !this.studio.soon(DS.studio);
    return studioFrei && this.t >= quietFrom + gap && this.t >= this.studio.until + gap;
  }

  /**
   * Der Ort, den die Zuschauer jetzt grüßen (places[].key, '' ohne): durch den der Wagen fährt, oder aus dem er vor
   * weniger als DS.moment Sekunden hinausfuhr. (Vom Ende der Folge BrunnenTV bis zum Ortsende sind es nur 15 bis 25 s,
   * und meist spricht erst das Studio: Ohne den Nachsatz bliebe in jedem zweiten Zielort die eigene Durchsage aus.) Eine
   * Überfahrt beendet das (onTrip 'transit' leert ds.ort): Wer schnell zum Terminal fuhr, war 30 s nach dem Ortsende in
   * Frankfurt gelandet und hörte dort „Grüße nach Kapstadt“ (Code-Audit 11 R61-I7).
   */
  dsHier() {
    return placeKey(townHere(this)) || (this.t - this.ds.ortT < DS.moment ? this.ds.ort : '');
  }

  /**
   * Stimmt jedes Stichwort der Durchsage d (when, FACTS) gerade? Die eigene Durchsage eines Orts (d.ort,
   * data-orte-durchsagen.js) passt nur, wenn der Wagen durch ihn fährt (drin) oder er das Navi-Ziel ist (unterwegs) – wie
   * das Ortsgedächtnis des Chats (ortChat). Hinter dem Ortsende passt eine Weile noch, was keins von beiden verlangt
   * (dsHier).
   */
  dsFits(d) {
    const keys = d.when ? d.when.split(' ') : [];
    const stimmt = () => keys.every((k) => FACTS[k](this));
    if (!d.ort) return stimmt();
    if (!hier(this, d.ort) && (this.dsHier() !== d.ort || keys.includes('drin') || keys.includes('unterwegs'))) return false;
    this.ortCtx = { drin: placeKey(townHere(this)) === d.ort, key: d.ort };
    const ok = stimmt();
    this.ortCtx = null;
    return ok;
  }

  /**
   * Wer die Durchsage d kauft: ein Name aus der festen Folge (durchsagen.js buyer). „Meine erste Spende“ und „Ich bin
   * gerade erst reingekommen“ (Stichwort neuling) lässt nur sagen, von wem in diesem Stream noch nichts kam (neuerName).
   * (Code-Audit 11 R71-A19, 23.12.2026: Nach einer Stunde hatten 263 der 900 Namen schon gespendet)
   */
  dsKaeufer(d) {
    const name = this.ds.buyer();
    return d.when?.split(' ').includes('neuling') ? this.neuerName(name) : name;
  }

  /** Die nächste Durchsage vom Stapel, die jetzt passt (durchsagen.js draw: Platz in STAPEL oder −1). */
  dsDraw() {
    const t = this.navi.target;
    return this.ds.draw((d) => this.dsFits(d), this.dsHier(), t ? placeKey(t.place) : '');
  }

  /**
   * Je Bild: Ist die Uhr abgelaufen und läuft keine Szene, kauft ein Zuschauer die nächste Durchsage vom Stapel (Spende
   * sofort, wie bisher unabhängig davon, wer gerade spricht – so verläuft der Stream mit und ohne Radarwarner gleich).
   * Sie spricht frühestens DS.speak Sekunden später, in der ersten ruhigen Lücke (dsQuiet; nach einer Szene auch), und
   * stimmt ihr Stichwort dann nicht mehr, kommt eine andere vom Stapel. Beginnt ein Ladestopp, endet eine laufende
   * Durchsage (eine Folge BrunnenTV beendet sie selbst: speech.js episode).
   */
  updateDurchsagen() {
    const D = this.ds;
    const T = this.T;
    // Szenen: ihr Ende ist ein Moment für die Zuschauer (Folge vorbei, frisch geladen); ebenso das Ortsschild
    const ort = placeKey(townHere(this));
    if (this.charging && !D.wasCharging && !this.speech.current?.opts.bezahlt && this.speech.current?.opts.ds) this.speech.cancelCurrent(true);
    if (!this.charging && D.wasCharging) this.dsMoment('laden');
    if (!this.tv && D.wasTv) this.dsMoment('folge');
    if (ort && D.wasOrt !== null && ort !== D.wasOrt) this.dsMoment('schild');
    // (der Zustand des Brunnens, einmal am Ortsschild: FACTS laeuft)
    if (ort && ort !== D.wasOrt) D.brunnen = this.world.zustand?.(this.world.trip().section) || 'an';
    D.wasCharging = !!this.charging;
    D.wasTv = !!this.tv;
    D.wasOrt = ort;
    if (ort) {
      D.ort = ort;
      D.orte.add(ort);
      D.ortT = this.t;
    }
    // (hält eine Durchsage außer der Reihe die Lücke frei, dsHold – der Boden ist Lava –, wartet der Stapel; ebenso,
    // solange eine andere außer der Reihe gekauft ist und noch nicht sprach, D.extra: Bis 08.12.2026 kaufte der Stapel
    // dann seine nächste, die in jeder Lücke schneller war, und eine schon bezahlte Hymne verfiel nach einer Minute
    // ungehört; gefunden von der Gegenprobe der CI-Prüfung, Befund 1)
    if (T.durchsage <= 0 && !D.pending && !D.extra && this.t >= this.studio.until && this.t >= this.dsHold && !this.tv && !this.charging && !this.automat) {
      T.durchsage = D.gap();
      const i = this.dsDraw();
      if (i >= 0) {
        const name = this.dsKaeufer(STAPEL[i]);
        // (kam von ihm noch nichts? Für den Fall, dass eine andere einspringt: FACTS neuling)
        const neu = this.einmalig(name, this.bekannte()) === name;
        this.donate(name, this.eco.durchsagePrice(), 'Sprachdurchsage', { label: 'Sprachdurchsagen' });
        D.boughtT = this.t;
        // bis sie spricht, hält sie die Lücke frei (das Studio wartet auf voiceUntil); wer sich dennoch dazwischen meldet
        // (OMI, Megafon), schiebt voiceUntil über hold hinaus, und sie wartet, bis er DS.quiet Sekunden fertig ist
        const before = this.voiceUntil;
        this.voiceUntil = Math.max(this.voiceUntil, this.t + DS.speak);
        D.pending = { i, fern: D.fern, name, neu, at: this.t + DS.speak, hold: this.voiceUntil, before };
      }
    }
    const P = D.pending;
    if (!P || this.t < P.at || !this.dsQuiet(this.voiceUntil > P.hold ? this.voiceUntil : P.before)) return;
    let d = STAPEL[P.i];
    // (eine aus der Ferne, durchsagen.js passtFern, kommt auch dann nicht mitten in einem Ort, wenn der Wagen erst nach dem
    // Kauf hineinfuhr, und nicht mehr, wenn ihr Ort inzwischen das Ziel ist: gefunden von Codex, 27.12.2026)
    const vorbei = !(P.fern ? D.passtFern(d, (x) => this.dsFits(x), this.dsHier(), placeKey(this.navi.target?.place ?? -1)) : this.dsFits(d));
    if (vorbei) {
      D.putBack(P.i);
      P.i = this.dsDraw();
      P.fern = D.fern;
      d = STAPEL[P.i];
    }
    D.pending = null;
    if (!d) return;
    const text = fillTemplate(d.text, D.vars());
    // (gleich beginnt eine Folge BrunnenTV und die Durchsage käme nicht mehr zu Ende: Sie wartet bis nach der Folge –
    // bezahlt ist sie, verfallen darf sie nicht, und hineinsprechen auch nicht; speech.js FOLGE_HALTEN)
    if (this.folgeIn() < estimateSpeech(text, VOICES[d.voice]?.rate) + FOLGE_HALTEN.vorlauf) {
      D.pending = P;
      return;
    }
    const name = P.name;
    // die Karte nur zu einer Durchsage, die auch zu hören ist: Sie kommt, wenn sie spricht, und geht, wenn OMI oder eine
    // Folge BrunnenTV sie abbricht
    let line = null;
    const dur = this.speech.say(text, d.voice, {
      ds: true,
      onStart: (dd) => (line = this.ui.durchsage(VOICES[d.voice].label, text, dd + 1, name)),
      onDrop: () => line && (line.t = 0),
    });
    if (!dur) return;
    D.merke(P.i);
    this.gefallen(text);
    this.said = { t: this.t, voice: d.voice, end: this.t + dur };
    this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + DS.quiet);
    // (eine Durchsage, auf die der Chat mit Adams Antwort von damals reagiert: Meister Pünktlich hat Frau Eber getroffen)
    if (d.adam) this.memes?.durchsageAntwort?.(d.adam, dur);
    // (marionm-g aus dem Discord findet eine Durchsage genial, einmal je Stream: discordfans.js)
    else this.discord?.moment('durchsage', dur);
  }

  /**
   * Eine Sprachdurchsage außer der Reihe (Hey OMI, die Hymne): Sie zählt in den Takt der Durchsagen (die nächste vom
   * Stapel kommt erst nach dem üblichen Abstand, DS.gap), hält sich die Lücke frei wie eine gekaufte (voiceUntil) und
   * spricht in der ersten ruhigen (dsQuiet; goal false: auch kurz vor dem Brunnen). still(): gilt sie noch (sonst
   * entfällt sie), ready(): ist ihr Moment da (sonst wartet sie), wait: so lange wartet sie höchstens, hold: so lange
   * hält sie sich die Lücke vor dem Sprachstudio frei (dsHold; der Stapel wartet ohnehin auf den Takt; gesprochen oder entfallen, gibt sie sie wieder her). Ergebnis über done(dur, item): gesprochen, mit Dauer; item.dropped
   * wird wahr, wenn die Sprachausgabe sie verdrängt, item.ended, sobald sie verklungen ist; item.danach (setzt done) läuft
   * dann sofort, bevor der Nächste in der Warteschlange spricht (heyOmi). dauer: so lange spricht sie,
   * wenn die Schätzung nach ihrer Länge nicht stimmt (ein Countdown). bezahlt: Das Geld ist schon gebucht. Dann wartet sie
   * auch hinter einer Szene und ohne Frist, statt zu entfallen.
   */
  extraDurchsage(text, voice, name, { goal = true, bezahlt = false, wait = bezahlt ? Infinity : 40, hold = DS.speak, still = () => true, ready = () => true, done = null, quiet = DS.quiet, dauer } = {}) {
    const D = this.ds;
    D.boughtT = this.t;
    const before = this.voiceUntil;
    this.voiceUntil = Math.max(this.voiceUntil, this.t + DS.speak);
    const H = this.voiceUntil;
    const until = this.t + wait;
    // (eine längere Lücke hält sie nur vor dem Sprachstudio frei, dsHold – OMI und die Navi-Ansagen sprechen weiter,
    // und sie wartet dann, bis sie DS.quiet Sekunden fertig sind)
    const held = hold > DS.speak ? this.t + hold : 0;
    if (held) this.dsHold = Math.max(this.dsHold || 0, held);
    // (bis sie spricht oder entfällt, kauft der Stapel keine neue: D.extra, updateDurchsagen)
    D.extra++;
    let offen = true;
    // (hält sie die Lücke noch selbst frei, gibt sie sie wieder her: Sie spricht jetzt, oder sie entfällt)
    const release = () => {
      if (this.voiceUntil === H) this.voiceUntil = Math.max(before, this.t);
      if (held && this.dsHold === held) this.dsHold = 0;
      if (offen) D.extra = Math.max(0, D.extra - 1);
      offen = false;
    };
    const go = () => {
      const szene = this.tv || this.charging || this.automat;
      if (this.t > until || (szene && !bezahlt) || !still()) return void release();
      if (szene) return void this.later(1, go);
      // (gleich beginnt eine Folge, und sie käme nicht mehr zu Ende: Sie wartet, statt hineinzusprechen; speech.js
      // FOLGE_HALTEN – in der Warteschlange verfiele sie bezahlt)
      if (this.folgeIn() < (dauer ?? estimateSpeech(text, VOICES[voice]?.rate)) + FOLGE_HALTEN.vorlauf) return void this.later(0.5, go);
      // (hält eine andere die Lücke frei, etwa Lava für ihre Brücke, wartet sie dahinter)
      const fremd = this.t < (this.dsHold || 0) && this.dsHold !== held;
      if (fremd || !ready() || !this.dsQuiet(this.voiceUntil > H ? this.voiceUntil : before, goal, !held, quiet)) return void this.later(0.5, go);
      const item = { dropped: false, ended: false, line: null };
      release();
      // (done erst, wenn sie wirklich spricht: Verfällt sie in der Warteschlange, beginnt nichts und niemand zahlt – Lava
      // bezahlt in done; bis 09.12.2026 kam done schon beim Einreihen. Spricht sie gleich beim Einreihen, kommt done
      // nach said und voiceUntil unten: sofort)
      let sofort = true;
      let jetzt = null;
      let started = false;
      const dur = this.speech.say(text, voice, {
        ds: true,
        bezahlt,
        stale: bezahlt ? Infinity : undefined,
        dauer,
        onStart: (d) => {
          item.line = this.ui.durchsage(VOICES[voice].label, text, d + 1, name);
          if (started) return;
          started = true;
          if (sofort) jetzt = d;
          else done?.(d, item);
        },
        onEnd: (ganz = true) => {
          item.ended = true;
          if (!ganz) item.abgebrochen = true;
          item.danach?.();
        },
        onDrop: () => {
          item.dropped = true;
          if (item.line) item.line.t = 0;
          // Dieselbe Bitte nach der Szene wieder aufnehmen. Nur der neue Versuch darf OMI antworten lassen.
          if (bezahlt && this.running && (this.tv || this.charging || this.automat)) {
            offen = true;
            D.extra++;
            this.later(0.5, go);
          }
        },
      });
      sofort = false;
      if (!dur) return;
      this.said = { t: this.t, voice, end: this.t + dur };
      this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + DS.quiet);
      // (der Takt läuft ab hier: Die nächste vom Stapel kommt im üblichen Abstand nach dieser)
      this.T.durchsage = Math.max(this.T.durchsage, D.gap());
      if (jetzt !== null) done?.(jetzt, item);
    };
    this.later(DS.speak, go);
  }

  /**
   * Darf ein Zuschauer jetzt „Hey OMI“ kaufen (AKTIONEN heyomi)? Die drei Bitten kommen je einmal im Stream, danach
   * bittet niemand mehr; keine, solange eine gekaufte Durchsage noch wartet (zwei bezahlte in derselben Lücke, und eine
   * verfällt ungehört) – und keine kurz vor einer Folge BrunnenTV: Die Bitte spricht wie jede Durchsage nicht kurz vor
   * dem Brunnen (dsQuiet, DS.goal) und nie in die Folge, beginnt die, wartet sie dahinter (extraDurchsage). Wie die Hymne
   * bekommt sie mindestens HYMNE_VOR_FOLGE Sekunden dafür. (Code-Audit 11 R42-S1, 20.12.2026: Zwölf Sekunden vor der
   * Folge gekauft, dankte James für »Hey OMI«, die Bitte des Streams war verbraucht – und sie war nie zu hören.)
   */
  heyOmiKaufbar() {
    if (this.heyOmiN >= HEY_OMI.length || this.ds.pending || this.ds.extra) return false;
    if (this.folgeIn() < HYMNE_VOR_FOLGE) return false;
    return !this.navi.target || this.navi.driveSecs() >= DS.goal + HYMNE_VOR_FOLGE;
  }

  /**
   * „Hey OMI“ (AKTIONEN heyomi, HEY_OMI; Besitzer, 08.12.2026): Eine Sprachdurchsage bittet OMI um Wärme, und OMI hört
   * aufs Wort wie Nomi im NIO 2024. Die Bitte ist eine Durchsage außer der Reihe (extraDurchsage), OMI antwortet, sobald
   * sie verklungen ist (nie mitten hinein; verdrängt, gar nicht), und danach ist es auf dem Mittelbildschirm warm
   * (screenState heizung) – bis zum Ende des Streams, „bis zum Ende des Tages“. Mini Adam merkt es (adam), der Chat
   * freut sich (CHAT.heyOmi). Die drei Bitten kommen der Reihe nach, jede einmal im Stream (updateEvents).
   *
   * Bitte, Antwort und Mini Adams Staunen sind ein Gespräch: Was hinter der Bitte wartet, kommt danach (speech.js gleich).
   * (Code-Audit 11 R81-A24, 30.12.2026, beim Mitlesen: „Hey OMI, mir ist richtig kalt. …“, und OMI sagte „Entschuldigung.
   * Der automatische Scheibenwischer ist noch in der Beta.“ Der Satz hatte hinter der Bitte gewartet, die Antwort stellte
   * sich erst 0,4 s nach ihr an und kam sieben Sekunden zu spät. Warm war es da schon, und der Chat hatte gejubelt.)
   */
  heyOmi(name) {
    const v = HEY_OMI[this.heyOmiN++ % HEY_OMI.length];
    const voice = pick(HEY_OMI_STIMMEN);
    const scene = () => this.tv || this.charging || this.automat;
    let staunt = !!v.adam;
    const staunen = () => {
      if (!staunt || scene()) return;
      staunt = false;
      let said = null;
      // (vor allem, was ohne Vorrang wartet; eine Ausfahrt ist eiliger)
      const d = this.speech.say(v.adam, 'adam', {
        priority: true,
        stale: 8,
        onStart: (dd) => (said = this.ui.adam(v.adam, dd + 0.8)),
        onDrop: () => said && (said.t = 0),
      });
      if (d) this.voiceUntil = Math.max(this.voiceUntil, this.t + d + 0.6);
    };
    // (OMI antwortet jetzt wirklich; bricht eine Folge sie ab, sagt sie es danach noch einmal, warm wird es nur einmal)
    let warm = false;
    const heizt = () => {
      if (warm) return;
      warm = true;
      this.heizung[v.heiz] = true;
      this.eco.cheer('funny');
      this.burst(CHAT.heyOmi, 3, 2.5);
      this.later(2.4, staunen);
    };
    // (bezahlt beim Kauf, liveAktion: Begann gleich danach ein Ladestopp oder kam 40 Sekunden lang keine Lücke, war sie
    // früher nie zu hören, etwa jede dreißigste. 30.12.2026)
    this.extraDurchsage(v.bitte, voice, name, {
      bezahlt: true,
      done: (dur, item) => {
        // (OMI braucht einen Moment länger: Bis sie fertig ist, spricht keiner dazwischen)
        this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + 3);
        let answered = false;
        const answer = () => {
          if (answered || item.dropped) return;
          // spricht die Bitte noch (die Sprachausgabe braucht länger als geschätzt), wartet OMI, bis sie fertig ist
          if (!item.ended && this.speech.current && this.speech.current.text === v.bitte) return void this.later(0.3, answer);
          // … und ebenso das Ende einer Szene, die gerade begonnen hat (30.12.2026: Heizung und OMI entfielen für immer)
          if (scene()) return void this.later(0.5, answer);
          answered = true;
          this.say(v.omi, 'happy', { gleich: true, stale: Infinity, onStart: heizt, nachSatz: staunen });
        };
        // (gleich am Ende der Bitte; meldet die Stimme es nicht, nach der geschätzten Dauer)
        item.danach = answer;
        this.later(dur + 0.4, answer);
      },
    });
  }

  /**
   * Darf jetzt jemand die SkylineTV-Hymne kaufen (hymne, hymneAnBord)? Nicht in einer Szene, nicht, solange schon eine
   * gekaufte Durchsage wartet, und nicht kurz vor einer Folge BrunnenTV: Bis sie spräche, hätte die Folge begonnen.
   * (Hält eine andere Durchsage die Lücke frei – Lava vor ihrer Brücke –, müsste sie warten; ebenso, solange eine andere
   * außer der Reihe gekauft ist, D.extra: Bis 08.12.2026 kaufte nach der Fähre jemand gleich am Ortsschild die zweite, die
   * zuerst sprach, und die erste verfiel bezahlt und ungehört – CI-Gegenprobe.)
   */
  hymneKaufbar() {
    const D = this.ds;
    if (D.pending || D.extra || this.tv || this.charging || this.automat || this.t < (this.dsHold || 0)) return false;
    return this.folgeIn() >= HYMNE_VOR_FOLGE;
  }

  /**
   * Die SkylineTV-Hymne als Sprachdurchsage (data.js HYMNE.ort) gleich nach dem Ortsschild des Navi-Ziels (ort: sein
   * Name). Ein Zuschauer kauft sie, und sie spricht als Durchsage außer der Reihe (extraDurchsage) – auch kurz vor dem
   * Brunnen: Der Zielort ist oft nur eine halbe Minute lang –, solange der Wagen dort und das Ziel dasselbe ist und das
   * letzte Funkloch eine Minute her (Stichwort netz, wie für jeden Satz über Full HD). Bezahlt wird sie wie die auf der
   * Fähre erst, wenn sie spricht.
   */
  hymne(ort) {
    if (!this.hymneKaufbar()) return;
    const D = this.ds;
    const d = HYMNE.ort[Math.floor(D.rnd() * HYMNE.ort.length)];
    const name = D.buyer();
    const target = this.navi.target;
    this.extraDurchsage(fillTemplate(d.text, { ort }), d.voice, name, {
      goal: false,
      wait: 40,
      still: () => this.roadKind() === 'stadt' && this.navi.target === target && FACTS.netz(this),
      done: () => this.donate(name, this.eco.durchsagePrice(), 'Sprachdurchsage', { label: 'Sprachdurchsagen' }),
    });
  }

  /**
   * „Wir sind auf offenem Meer und wir streamen in Full HD!“ (data.js HYMNE.meer), auf jeder Fähre. Auf dem Schiff ist
   * der Wagen nur gut zehn Sekunden (terminalplan.js TERM.ship: je eine Hälfte vor und hinter dem Übergang, term.s1).
   * Deshalb will sie jemand schon auf dem Weg dorthin (onTrip), und bis an Bord hält sie sich die Lücke vor Studio und
   * Stapel frei. Sie spricht nur auf dem Schiff, und bezahlt wird erst, wenn sie spricht – wie Lava. (Code-Audit 11
   * R78-A8, 24.12.2026: Gekauft wurde sie erst an Bord, und dann hatte sie eine Minute Zeit. Auf 5 von 15 Fähren sprach
   * sie erst drüben am Kai oder an Land, auf einer gar nicht.)
   */
  hymneAnBord() {
    const lage = () => this.world.trip();
    const term = lage().cur.sections.find((c) => c.kind === 'term' && !c.arrival && c.s1 > lage().s);
    if (!term || term.transit !== 'faehre' || !this.hymneKaufbar()) return;
    const D = this.ds;
    const d = HYMNE.meer[Math.floor(D.rnd() * HYMNE.meer.length)];
    const name = D.buyer();
    this.extraDurchsage(d.text, d.voice, name, {
      ...AN_BORD,
      goal: false,
      ready: () => lage().s >= term.s1 - TERM.ship.len,
      still: () => lage().s < term.s1 + TERM.ship.len && FACTS.netz(this),
      done: () => this.donate(name, this.eco.durchsagePrice(), 'Sprachdurchsage', { label: 'Sprachdurchsagen' }),
    });
  }

  /** Kauf und Ausführung gehören zusammen. Standstreifentante lässt die Hupe in Ruhe. */
  liveAktion(a, name) {
    if (a.id === 'hupe' && name === 'Standstreifentante') return;
    this.donate(name, a.price, a.name, { label: 'Aktionen' });
    this.eco.cheer('funny');
    if (a.id === 'trunk') {
      this.fx.trunk(7);
      this.burst(CHAT.trunk, 3, 2.5);
      // die Kofferraum-Kamera ist ein Zoom, und darin liegt das Fleetball-Set (memes.js)
      this.memes.trunk();
    } else if (a.id === 'hupe') {
      // (die Hupe ist Mini Adams eigene, ferngesteuert aus dem Chat: Der Rand sagt, wer gehupt hat – Testfahrt
      // 11.12.2026: „Es hupt – aber wer hupt?“)
      this.later(0.9, () => {
        this.ui.toast(`📯 ${name} hupt per Fernsteuerung`, 'info', 'hupe', null, FRIST.jetzt);
        this.honk(true);
      });
      this.later(1.4, () => this.chat('Bimmel hurra! 📯'));
    } else if (a.id === 'heyomi') {
      this.heyOmi(name);
    } else if (a.id === 'wololo') {
      // der Clip über die Effekte (Regler „Effekte“), danach bekehrt sich der Chat
      this.later(0.9, () => this.audio.wololo());
      this.later(2.4, () => this.burst(CHAT.wololo, 3, 2.5));
    } else {
      // (reihum, nicht blind gezogen: Mit sieben Wünschen rief Mini Adam sonst nach zwei Minuten Wort für Wort dasselbe,
      // Code-Audit 11 R65-A4)
      const text = this.tvFresh(MEGAFON_WUENSCHE, Math.random, (this.megafonSeen ??= []));
      this.voiceUntil = Math.max(this.voiceUntil, this.t + 3);
      // (nicht Stimme an Stimme mit einer Sprachdurchsage: Spricht eine, wartet der Wunsch, bis sie verklungen ist)
      const warte = () => this.later(Math.max(1, this.said.end + DS.quiet - this.t), () => {
        // hat inzwischen eine Szene begonnen (Folge, Ladestopp), wartet er, bis sie vorbei ist: Dort spricht nur die Szene,
        // und bezahlt ist er schon (bis 24.12.2026 entfiel er, Code-Audit 11 R78-A16)
        if (this.tv || this.charging || this.automat) return void warte();
        // Mini Adam ruft den Wunsch durchs Megafon – mit seiner Stimme
        let line = null;
        // (gekauft: Er wartet auch eine volle Schlange oder eine längere Szene ab. Das Megafon klingt mit dem Satz,
        // wenn er dran ist – opts.gong, wie OMIs Gong und der Zweiklang des Studios. Code-Audit 11 R43-D3, 20.12.2026:
        // Es klang beim Einreihen, mitten in einen Satz von OMI oder dem Studio, und kurz vor einer Folge gekauft gut
        // 25 s vor dem Wunsch, der hinter der Folge wartete – oder ganz ohne ihn, wenn er dort verfiel.)
        const gong = { sec: 0, ton: () => this.audio.megafon() };
        const dur = this.speech.say(text, 'adam', { stale: Infinity, gong, onStart: (dd) => (line = this.ui.megafon(text, dd + 1, name)), onDrop: () => line && (line.t = 0) });
        if (!dur) return void warte();
        this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + 0.6);
      });
      warte();
    }
  }

  // --- Ereignisse ------------------------------------------------------------------
  /**
   * Der Vorrat, aus dem der Chat zu einem Rahmen schreibt (RAHMEN): meist etwas zu genau diesem, sonst etwas zu Rahmen
   * überhaupt. Elsa und der Kürbis sind keine Rahmen (nurEigen), „Schöner Rahmen 😂“ passt zu ihnen nie.
   */
  rahmenSpruch(r) {
    return r.nurEigen || this.chatRnd() < RAHMEN_EIGEN ? CHAT[r.chat] : CHAT.rahmen;
  }

  /**
   * Das Bild ist sek Sekunden weg, wie in jedem Funkloch. text: was so lange im Chat-Feld steht (sonst das Übliche) · stumm:
   * Auch das Autoradio schweigt (radioStumm) · danach: was kommt, wenn es wieder da ist (sonst funklochVorbei).
   */
  bildWeg(sek, { text, stumm = false, danach = null } = {}) {
    this.funkloch = sek;
    this.funklochT = this.t;
    this.funklochStumm = stumm;
    this.funklochDanach = danach;
    this.fx.glitch(sek);
    this.ui.funkloch(true, text);
  }

  /** Frosch-Flackern: Das Bild flackert grün, und n aus dem Chat rufen das Codewort. */
  flackern(n) {
    this.froschT = this.t;
    this.fx.green(1.6);
    this.burst(CHAT.frog, n, 1.5);
  }

  /** Das Bild ist nach einem Funkloch wieder da. */
  funklochVorbei() {
    this.burst(CHAT.funklochBack, 3, 1.5);
    this.later(1.2, () => this.bot('nora', 'Verbindung zum Streaming-Server steht wieder. Weiter geht’s!'));
    // und aus dem Chat meldet sich jemand, den man kennt (CREW.back)
    const who = pick(CREW.back);
    this.later(1.2 + CREW.backAfter, () => this.chat(this.chatLine(CREW_LINES.back), who, this.crewBadge(who)));
    // und Mini Adam ruft den Sync-Code aus: Die Aufnahme muss wieder zum Chat passen (synccode.js)
    this.later(SYNC_CODE.nachFunkloch, () => this.syncRuf());
  }

  updateEvents(dt, camera) {
    const p = this.player;
    const T = this.T;
    for (const k in T) T[k] -= dt;
    // ein großes, gut gelauntes Publikum bucht öfter Durchsagen, Rahmen und Aktionen
    const eager = (clamp(this.eco.activity(), 0.6, 1.8) - 1) * dt;
    // (die Durchsagen nur in engeren Grenzen, DS.eager: Sie kommen ohnehin oft, und nie Schlag auf Schlag)
    T.durchsage -= (clamp(this.eco.activity(), DS.eager[0], DS.eager[1]) - 1) * dt;
    T.rahmen -= eager;
    T.trunk -= eager;

    // Sprachdurchsagen (game/durchsagen.js): etwa alle halbe Minute, nur in einer ruhigen Lücke (dsQuiet) – nie über
    // OMI, eine Folge BrunnenTV, den Ladestopp oder das Sprachstudio und nie Stimme an Stimme
    this.updateDurchsagen();

    // Rahmen
    if (T.rahmen <= 0 && p.s > 1000) {
      T.rahmen = rand(RAHMEN_GAP.min, RAHMEN_GAP.max);
      const r = pick(RAHMEN);
      const name = viewerName();
      this.donate(name, r.price, r.name, { label: 'Rahmen' });
      this.eco.cheer('funny');
      this.ui.rahmen(r, name);
      this.later(2, () => this.chat(this.chatLine(this.rahmenSpruch(r))));
    }

    // Funkloch (mit Starlink gibt es keins)
    if (this.funkloch > 0) {
      this.funkloch -= dt;
      if (this.funkloch <= 0) {
        this.ui.funkloch(false);
        const danach = this.funklochDanach;
        this.funklochDanach = null;
        if (danach) danach();
        else this.funklochVorbei();
      }
    }
    // (nie mitten in einer Szene – Folge, Ladestopp, Halt am Brunnen: Das Funkloch wartet, bis sie vorbei ist; höchstens
    // dreimal je Stunde, FUNKLOCH)
    if (T.funkloch <= 0 && p.s > 1500 && !this.tv && !this.charging && !this.automat && !this.halt && !this.navi.stopping) {
      T.funkloch = rand(FUNKLOCH.gap[0], FUNKLOCH.gap[1]);
      if (!this.up.starlink) {
        this.bildWeg(rand(2.2, 3.2));
        this.eco.cheer('funkloch');
        // Zuerst schreibt der Chat F, wie bei jedem Streamabbruch (Wiki). (Code-Audit 11 R73-A2, 24.12.2026: Neben rund
        // sechzig anderen Sätzen kam das F aus dem Vorrat fast nie, das Sprachstudio sagte aber: „Beim Funkloch haben alle F
        // geschrieben.“)
        this.burst(() => 'F', 4, 1.2);
        this.burst(CHAT.funkloch, 2, 1.6);
        const saetze = BOARD.funkloch.filter((l) => this.fits(l)).map(untag);
        const omi = saetze[this.funklochN++ % saetze.length];
        // (Code-Audit 11 R69-A12, 23.12.2026: Hinter einem langen Satz kam er bis zu acht Sekunden, nachdem das Bild
        // wieder da war)
        const bis = this.t + this.funkloch + FUNKLOCH.nach;
        if (chance(0.5)) this.later(0.5, () => this.say(omi, 'worried', { priority: false, wortlaut: () => (this.t < bis ? omi : null) }));
      } else if (chance(0.5)) {
        this.chat(this.chatLine(CHAT.satellit));
      }
    }

    // Frosch-Flackern
    // (Codewort „Frosch“, wenn das Bild grün flackert – ein schlechtes HDMI-Kabel: youtu.be/u8sHNWmPoNY?t=3637; seltener
    // seit der Testfahrt vom 11.12.2026, und beim ersten Mal sagt der Rand, was das Grün ist: „Es blinkt manchmal über das
    // ganze Bild grün – warum?“)
    if (T.frog <= 0) {
      T.frog = rand(300, 480);
      this.eco.cheer('funny');
      if (!this.frogSeen) this.ui.toast('🐸 Frosch! Grünes Flackern = das HDMI-Kabel wackelt', 'info', 'frosch', null, FRIST.jetzt);
      this.frogSeen = true;
      this.flackern(4);
    }

    // Aktion aus dem Live-Bereich: Kofferraum öffnen, hupen lassen, Wololo oder ein Wunsch fürs Megafon
    // (Aktionen warten, bis die Szene vorbei ist: Der Megafon-Wunsch soll nicht in die Folge platzen – auch nicht, während
    // der Wagen am Brunnen zum Halt bremst: Gleich beginnt die Folge, und Wololo spielte in sie hinein, gefunden mit Saat
    // 4242 des Wololo-Prüfstands, 19.12.2026)
    if (T.trunk <= 0 && p.s > 2000 && !this.sammelWartet()) {
      T.trunk = rand(140, 220);
      // („Hey OMI“ nur, wenn die Bitte noch sprechen kann: heyOmiKaufbar. Der Megafon-Wunsch ebenso nicht kurz vor einer
      // Folge – wie die Hymne mindestens HYMNE_VOR_FOLGE Sekunden davor: Er spricht nie in sie, wartet hinter ihr und
      // verfiel dort nach seiner Frist bezahlt und ungehört. Code-Audit 11 R43-D4, 20.12.2026)
      // (und den Kofferraum öffnet niemand, solange die Drohne fliegt: Seine Kamera zeigt der Mittelbildschirm. Code-Audit 11
      // R78-A16, 24.12.2026)
      const a = pick(AKTIONEN.filter((x) => (!x.needs || this.up[x.needs]) && (x.id !== 'heyomi' || this.heyOmiKaufbar()) && (x.id !== 'megafon' || this.folgeIn() >= HYMNE_VOR_FOLGE) && (x.id !== 'trunk' || !this.drohne)));
      this.liveAktion(a, viewerName());
    }

    // Sammelaktion: Aktions-Bot Claudia nennt das Ziel, der Chat legt zusammen (die Beiträge meldet die
    // Stream-Kasse, siehe onStream), und wenn es erreicht ist, passiert es
    if (T.sammel <= 0 && !this.sammel) {
      T.sammel = rand(170, 260);
      // (nicht dieselbe wie eben. Code-Audit 11 R66-A12, 23.12.2026: Es gibt vier, und in einem Stream von 40 Minuten kam
      // zweimal dieselbe gleich hintereinander. Die Kofferraum-Party nur, wo man sie sieht, und die Ehrenrunde der Polizei
      // Gifhorn nur auf der Autobahn: Zwischen Amman und Petra gibt es keine, dort käme sie nie. R78-A16, 24.12.2026)
      const geht = (a) => a !== this.sammelAlt && (a.id !== 'kofferraum' || !this.drohne) && (a.id !== 'polizei' || !this.offAutobahn);
      this.sammel = pick(SAMMELAKTIONEN.filter(geht));
      this.sammelAlt = this.sammel;
      const goal = this.eco.startSammel();
      this.bot('claudia', `Sammelaktion gestartet: »${this.sammel.name}« – Ziel: ${fmtEuro(goal)}. Jeder Beitrag zählt!`);
      this.burst(CHAT.sammel, 2, 3);
    }

    // Polizei Gifhorn einfach mal so (nicht vor einer bezahlten Ehrenrunde: finishSammel)
    if (T.police <= 0 && !this.ehrenrunde && p.s > 2500 && !this.offAutobahn && !this.bau.active) {
      T.police = rand(220, 340);
      this.eco.cheer('funny');
      this.callPolice(pick(POLICE_TEXTS));
    }

    // Was am Rand der Autobahn bestellt ist (Blitzer, Brunnen, Elsa), gilt nur, solange der Wagen auf ihr bleibt: Nach
    // der Ausfahrt oder dem Wechsel auf eine andere Autobahn steht es nicht mehr an seinem Weg (dropRoadside)
    if (this.offAutobahn && (this.blitzer || this.landmark)) this.dropRoadside();

    // Blitzer mit Tempo-120-Zone – nur, wo bis hinter ihr Ende keine Ausfahrt kommt, die der Wagen nehmen könnte
    if (!this.blitzer && p.s > this.S.blitzer && !this.offAutobahn && this.notBlocked('blitzer', BLITZER_END + ROADSIDE.after)) {
      const s = p.s;
      this.blitzer = { limitS: s + 520, camS: s + 1120, endS: s + BLITZER_END, announced: false, checked: false };
      // (die Schilder wie im Land der Autobahn, in dem sie stehen – die Grenze kann dazwischen liegen, trip.countryAt:
      // world/tempo-land.js; gemessen wird weiter in km/h)
      const tr = this.world.trip ? this.world.trip() : null;
      const art = (at) => tempoArt((tr && (tr.countryAt ? tr.countryAt(at) : tr.country)) || 'DE');
      const a0 = art(this.blitzer.limitS);
      this.blitzer.ids = [
        this.scenery.request('speed', this.blitzer.limitS, { limit: tempoZahl(120, a0), art: a0 }),
        this.scenery.request('blitzer', this.blitzer.camS),
        this.scenery.request('speed', this.blitzer.endS, { limit: 'ende', art: art(this.blitzer.endS) }),
      ];
    }
    // Kann die Welt ein Teil davon nicht aufstellen (es fiele auf eine Rampe oder hinter das Ende der Autobahn), gibt
    // es diesen Blitzer nicht – genauso Brunnen und Elsa (siehe unten)
    if (this.blitzer && !this.blitzer.checked && (this.blitzer.ids || []).some((id) => this.scenery.blocked(id))) this.dropRoadside('blitzer');
    // Den Blitzer und die 80 der Baustelle kennt der Tempomat nicht: Er hält nur das Tempo, das der Spieler mit Strom
    // erreicht hat (Code-Audit 7: vorher bremste er 250 m vor dem 120-Schild von selbst, auch ohne Radarwarner)
    if (this.blitzer) {
      const b = this.blitzer;
      // Einen Blitzer kündigt niemand an: Die Warnung vorher ist ein Artikel des Shops (hasRadar) – Blitz, Bußgeld
      // und Foto gibt es mit ihm und ohne ihn.
      if (this.hasRadar && !b.announced && p.s > b.limitS - RADAR.ahead) {
        b.announced = true;
        this.audio.radar();
        this.later(RADAR.lead, () => this.say(BOARD.blitzer, 'wink', { priority: false, vorn: true, stale: RADAR.stale }));
      }
      if (!b.checked && p.s > b.camS) {
        b.checked = true;
        this.passCamera(p.kmh > triggerKmh(120), (on) => this.scenery.flashBlitzer(on), 120);
      }
      if (p.s > b.endS + 50) {
        this.blitzer = null;
        this.S.blitzer = p.s + rand(2600, 4200);
      }
    }

    // Blitzer im Ort und auf der Landstraße (world/xxl/blitzer.js): fest an ihrem Ort, gemessen wie der an der Autobahn
    this.roadCameras(p);

    // Elefantenrennen: selten und nur auf der Autobahn mit Platz voraus (keine Ausfahrt in Sicht, die der Wagen nehmen
    // könnte). Angesagt wird es nur, wenn zwei Lkw wirklich nebeneinander vor dem Wagen fahren – ob bestellt oder von
    // selbst entstanden – und höchstens alle ELEFANT.cool Sekunden
    const nx = this.offAutobahn ? null : this.world.trip().nextExit();
    const ab = !this.offAutobahn && this.world.trip().section.kind === 'ab' && (!nx || nx.dist > ELEFANT.room);
    if (ab && p.s > this.S.elefant) {
      this.S.elefant = p.s + rand(ELEFANT.every[0], ELEFANT.every[1]);
      // (fährt dort gerade ein anderes Muster, kommen sie etwas später: traffic.js clearAt, Audit 11, R36-V1)
      if (!this.traffic.elefantenrennen(p.s)) this.S.elefant = p.s + ELEFANT.retry;
    }
    if (ab && this.t >= this.elefantT && elephantPair(this.traffic.cars, p.s)) {
      this.elefantT = this.t + ELEFANT.cool;
      this.say(BOARD.elefant, 'worried', { priority: false, wortlaut: () => (elephantPair(this.traffic.cars, this.player.s) ? BOARD.elefant : null) });
      this.later(3, () => this.burst(CHAT.elefant, 3, 3));
    }

    // Brunnen und Elsa am Straßenrand (Hupen freut den Chat – und manchmal spendet dann jemand)
    if (!this.landmark && p.s > this.S.landmark && !this.offAutobahn) {
      const type = chance(0.55) ? 'brunnen' : 'elsa';
      // hinten in einem Abschnitt ohne Lärmschutzwand und ohne Brücke davor
      const s = this.scenery.landmarkSpot(p.s + 1500);
      if (this.notBlocked('landmark', s - p.s + ROADSIDE.after)) this.landmark = { type, s, seen: false, greeted: false, id: this.scenery.request(type, s) };
    }
    if (this.landmark && !this.landmark.greeted && this.scenery.blocked(this.landmark.id)) this.dropRoadside('landmark');
    if (this.landmark) {
      const lm = this.landmark;
      const d = lm.s - p.s;
      const elsa = lm.type === 'elsa';
      const view = elsa && this.elsaView(lm, d, camera);
      if (!lm.seen && (elsa ? d < view.show : d < 260)) {
        lm.seen = true;
        lm.seenT = this.t;
        this.burst(lm.type === 'brunnen' ? CHAT.brunnen : CHAT.elsa, 3, 2);
        const key = this.hornKey();
        const t = this.ui.toast(lm.type === 'brunnen' ? `⛲ Ein Brunnen! Hupen zum Grüßen (${key})` : `👑 Elsa! Hupen zum Grüßen (${key})`, 'info', 'amRand', null, FRIST.jetzt);
        if (elsa) this.elsaToast(lm, t);
      }
      // (am Brunnen vorbei gilt die Hupe ihm nicht mehr: Der Hinweis geht mit)
      if (!elsa && d <= -40 && !lm.greeted && !lm.vorbei) {
        lm.vorbei = true;
        this.ui.dropKey('amRand');
      }
      // Elsas Hinweise stehen nur, solange sie zu sehen ist (mindestens kurz, damit sie nicht nur aufblitzen)
      if (lm.toast && !view.visible && this.t - lm.toastT > 1.2) this.elsaToast(lm, null);
      // (die Hupe zählt, sobald der Hinweis dazu steht. Code-Audit 11 R76-A9, 24.12.2026: Am Brunnen stand er ab 260 m, die
      // Hupe galt erst ab 220 – wer bei Tempo 94 binnen einer Sekunde hupte, bekam keine Antwort)
      if (!lm.greeted && lm.seen && d > -40 && this.t - this.lastHorn < 0.3) {
        lm.greeted = true;
        if (lm.type === 'brunnen') {
          this.audio.brunnenJingle();
          this.voiceUntil = Math.max(this.voiceUntil, this.t + 4);
          // (seine Zeile am Rand kommt mit dem Satz – wie bei seinen anderen Sätzen, R28-S2 –, nicht beim Einreihen;
          // entfällt der Satz, geht sie mit. Entscheidung des Eigentümers 19.12.2026 auf Code-Audit 11 R28, Frage 2,
          // R29-Antwort-n: Bis dahin sprach er ohne Zeile)
          this.later(0.5, () => {
            const text = 'Ein sehr schöner Brunnen.';
            let line = null;
            this.speech.say(text, 'schoennbrun', { onStart: (dur) => (line = this.ui.adam(text, dur + 0.8, SCHOENNBRUN.name)), onDrop: () => line && (line.t = 0) });
          });
          // (Antwort statt Hinweis: derselbe Schlüssel. Ein Gruß ist keine Folge: Code-Audit 11 R78-A7, 24.12.2026: Hier stand
          // „Neue Folge BrunnenTV!“ von der Zeit, als es Folgen nur am Straßenrand gab. Weder das Album noch der Abspann noch
          // der Job „Eine Folge BrunnenTV unterwegs“ zählten sie)
          this.ui.toast('⛲ Gruß an Herrn Schönnbrun! Der Chat freut sich', 'good', 'amRand', null, FRIST.antwort);
        } else {
          this.cockpit.nomi.setMood('love', 2.5);
          this.scenery.waveBack(lm.id);
          // Antwort statt Hinweis; ist sie schon hinter dem Spiegel oder vorbei, winkt sie hinterher
          this.elsaToast(lm, null);
          const reply = this.ui.toast(view.visible ? '👑 Elsa winkt zurück!' : '👑 Elsa winkt dir hinterher!', 'good', 'amRand', null, FRIST.antwort);
          if (view.visible) this.elsaToast(lm, reply);
        }
        this.thrill('greet', lm.type === 'brunnen' ? 'BrunnenTV' : 'einen Gruß an Elsa');
      }
      if (d < -80) {
        this.landmark = null;
        this.S.landmark = p.s + rand(2400, 3800);
      }
    }

    // Uhrzeit (Hugo)
    const hour = Math.floor(this.clock / 60) % 24;
    // (Audit 9, Befund ZA1, 16.12.2026: in Sendezeit wie Pause und Abspann, der Reiseuhr – mit Spielsekunden kam die
    // Rekord-Zeile am ersten Abend nie und am zweiten mit „fehlen nur noch 11 Stunden“ bei Sendezeit 26 h.)
    const air = this.airtime;
    if (hour !== this.lastHugo && this.t > 5 && air >= 3600) {
      this.lastHugo = hour;
      // (nur, solange geboten werden darf: Nach dem Zuschlag gibt es nichts zu verlängern. Code-Audit 11 R83-A52, 31.12.2026,
      // beim Mitlesen: „Jetzt gilt es, keine Gebote mehr“, und zehn Minuten später rief Hugo die Verlängerung aus)
      if (hour === 21 && (this.auction.phase === 'offen' || this.auction.phase === 'fenster')) this.bot('hugo', '21 Uhr: Ortsspenden-Schluss! … Verlängerung um 5 Minuten 😉');
      else if (hour === 22) this.bot('hugo', 'Eigentlich wäre jetzt Sendeschluss. Wir fahren einfach weiter!');
      else if (hour === 0) this.bot('hugo', 'Mitternacht! Der Stream läuft einfach weiter. 🌙');
      else if (hour < 6) this.bot('hugo', `Es ist ${hour} Uhr nachts. Sendezeit läuft immer noch.`);
      // (sonst zu jeder vollen Stunde, sobald eine Stunde gesendet ist, zu jeder zweiten mit dem Rekord von 2021, REKORD_AIR.
      // Code-Audit 11 R79-A1, 24.12.2026: Hier stand noch „ab 19 Uhr“, aus der Zeit, als jeder Stream um 18 Uhr begann. Seit
      // dem Start um 10 Uhr, 21.12.2026, schwieg Hugo damit neun Stunden lang, rund eine Stunde Spielzeit)
      else {
        const h = Math.ceil((REKORD_AIR - air) / 3600);
        const rekord = h > 0 && hour % 2 === 0;
        this.bot('hugo', `Es ist ${hour} Uhr. ` + (rekord ? `Bis zum Rekord von 2021 (14 Stunden 36 Minuten) fehlen nur noch ${h === 1 ? 'eine Stunde' : h + ' Stunden'} 🙂` : 'Sendezeit läuft.'));
      }
    }
  }

  /**
   * Elsa aus Mini Adams Sicht: frei zu sehen, solange sie weniger als ELSA_VIEW rechts der Blickrichtung steht
   * (danach verdeckt sie der Innenspiegel). show: ab diesem Abstand kommt der Hinweis – sobald die Figur
   * (4,3 m × Maßstab) 4 % der Bildhöhe hat, bei hohem Tempo etwas früher, damit er gut 1,5 s steht.
   */
  elsaView(lm, d, camera) {
    const p = this.player;
    const { x, scale } = this.scenery.placed(lm.id) || ELSA_STATUE;
    const side = x - (p.x + EYE.x);
    // Blickwinkel in der gebogenen Welt (in einer Linkskurve rückt sie weiter nach rechts)
    const seen = d > 0 ? curvePoint(elsaTmp.set(x, 0, -d)) : null;
    const visible = d > 0 && Math.atan2(seen.x - (p.x + EYE.x), -seen.z) - p.yaw < ELSA_VIEW;
    const fov = ((camera?.fov || 58) * Math.PI) / 180;
    const clear = (4.3 * scale) / (0.08 * Math.tan(fov / 2));
    const show = Math.min(175, Math.max(clear, side / Math.tan(ELSA_VIEW) + p.speed * 1.5));
    return { visible, show };
  }

  /** Wie man hupt – passend zum Gerät, mit dem gerade gespielt wird. */
  hornKey() {
    return this.device === 'touch' ? '📯' : this.device === 'gamepad' ? 'A' : 'Leertaste';
  }

  /** Hinweis, der mit Elsa verschwindet (null: den bisherigen wegnehmen). */
  /**
   * Ist auf den nächsten len Metern Autobahn Platz für etwas am Rand (keine Gabelung, an der der Wagen abfahren könnte,
   * kein Autobahnende)? Wenn nicht, fragt key (S.blitzer, S.landmark) erst ROADSIDE.retry Meter später wieder.
   */
  notBlocked(key, len) {
    // (abseits der Autobahn fragt niemand: offAutobahn hält dort alles zurück)
    const nx = this.world.trip().nextExit();
    if (!nx || nx.dist > len) return true;
    this.S[key] = this.player.s + ROADSIDE.retry;
    return false;
  }

  /**
   * Blitzer, Brunnen und Elsa vergessen (sie stehen nicht am Weg: Autobahn verlassen, oder die Welt konnte sie nicht
   * aufstellen) und neu einplanen. which: nur 'blitzer' oder 'landmark' (ohne Angabe: beide).
   */
  dropRoadside(which = null) {
    const s = this.player.s;
    if (this.blitzer && which !== 'landmark') {
      this.blitzer = null;
      this.S.blitzer = s + ROADSIDE.retry;
    }
    if (this.landmark && which !== 'blitzer') {
      this.elsaToast(this.landmark, null);
      this.landmark = null;
      this.S.landmark = s + ROADSIDE.retry;
    }
  }

  elsaToast(lm, t) {
    if (lm.toast && lm.toast !== t) lm.toast.drop?.();
    lm.toast = t;
    lm.toastT = this.t;
  }

  /** Die Polizei Gifhorn kommt mit text auf dem Dach von hinten. Wahr, wenn sie kommt. */
  callPolice(text, options) {
    if (this.policeCar) return false;
    // die Seiten so, wie man sie sieht (map/linksverkehr.js seiten), wie Toast und Chat: im Linksverkehr „BITTE LINKS
    // FAHREN“ (Audit 9, Befund RD4, 16.12.2026: Die Laufschrift nannte beim Rechtsfahrgebot die falsche Seite)
    this.policeCar = this.traffic.police(this.player.s, seiten(text), this.player.speed, options);
    if (!this.policeCar) return false; // (gleich hinter dem Beginn einer Autobahn hat sie keinen Platz)
    if (options?.nachholen) return true; // dieselbe Ehrenrunde, schon gezählt und im Chat angekündigt
    this.polizeiN++;
    this.burst(CHAT.police, 3, 2.5);
    this.later(1, () => this.cockpit.nomi.setMood('worried', 2.5));
    return true;
  }

  // --- Sammelsachen ---------------------------------------------------------------
  updatePickups(dt, camera) {
    const p = this.player;
    const S = this.S;
    const spawn = !this.offAutobahn;
    // der Akku lädt in den Ladeparks, Bananensaft gibt es dort auch (REISE.md A5): Auf der Straße liegt nur Koriander
    if (p.s > S.koriander && spawn) {
      S.koriander = p.s + rand(1300, 2300);
      this.pickups.spawnAhead(p.s, this.traffic);
    }
    for (let n = this.pickups.update(dt, this.t, p, camera, spawn).length; n > 0; n--) {
      this.stats.koriander++;
      p.wobble = 2.2;
      this.audio.bad();
      this.ui.toast('🌿 Koriander … bäh!', 'bad');
      this.cockpit.nomi.setMood('dizzy', 2.5);
      this.burst(CHAT.koriander, 2, 1.5);
    }
  }
}
