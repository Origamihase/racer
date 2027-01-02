// Freie Sicht: „Die Bildschirmmitte ist kein guter Ort für Einblendungen.“ Solange der Wagen gefahren werden kann,
// liegt nichts, was aufploppt, über der Bildmitte – dort sind die Straße, der Verkehr, die Schilder und in der
// Drohnenansicht der eigene Wagen. Dieses Modul gibt der Regel einen Körper, ganz ohne DOM: freeView() sagt für eine
// Fenstergröße und eine Ansicht, welches Rechteck frei bleibt; alles, was das HUD einblendet, wohnt an einem Rand
// darum herum (HOMES). ui.js und style.css bauen danach, tools/sicht-test.mjs prüft die Geometrie mit „npm test“,
// tools/sicht-check.js misst im Browser jede Einblendung gegen dasselbe Rechteck.

/**
 * Was der Chat kauft, um im Weg zu sein – die einzigen Einblendungen, die während der Fahrt in die freie Sicht dürfen
 * (RAHMEN in data.js, jede höchstens so lange wie dort ihr dur): „Bildhälfte abdecken“, Elsa, die durchs Bild fliegt,
 * und der Pappkartonhaufen (Besitzer 09.12.2026: beide bleiben). Nichts sonst beruft sich auf diese Ausnahme, auch
 * nicht, solange eine von ihnen im Bild ist. Keine Einblendungen, sondern das Bild selbst sind die übrigen Ausnahmen
 * vom 09.12.2026: die Bildstörung im Funkloch, der Scheibenwischer und der Regen. BrunnenTV läuft im Stand.
 */
export const COVERS = ['haelfte', 'elsa', 'pappkarton'];

/** Wo jede Einblendung wohnt (für die Tabelle der Browser-Prüfung und als Inhaltsverzeichnis des Layouts). */
export const HOMES = {
  navi: 'Streifen oben: Zeile mit Ziel, Entfernung, Gebot und Bieter (neues Ziel und Ankunft sind ihr Zustand)',
  ansage: 'Streifen oben, zweite Reihe: Navi-Ansage der Ansichten ohne Mittelbildschirm',
  spur: 'Streifen oben, zweite Reihe: Balken der freigeschalteten linken Spur (Handy: weicht einem Hinweis)',
  akku: 'Streifen oben, zweite Reihe, nur wo der Mittelbildschirm aus dem Bild ragt: Akku-Karte als kleine Kopie (statt des Spur-Balkens, auf kleinen Formaten auch der Navi-Ansage)',
  hinweis: 'Streifen oben, letzte Reihe: ein Hinweis nach dem anderen',
  untertitel: 'Streifen unten: wer spricht (OMI, Sprachstudio, Sprachdurchsage, Megafon-Wunsch), einer nach dem anderen',
  brunnentv: 'Streifen unten: Bauchbinde der Sendung, in der Folge über dem Untertitel (hochkant darunter)',
  wertung: 'nur in der Folge: rechter Rand unter dem Chat; niedrige und schmale Fenster quer: Ecke unten rechts, der Streifen unten links daneben; hochkant: im Streifen unten über dem Untertitel',
  automatentafel: 'nur am Kaugummiautomaten, wo der Wagen steht: rechter Rand unter dem Chat; niedrige und schmale Fenster quer: Ecke unten rechts, der Streifen unten links daneben; hochkant: am unteren Rand, der Streifen darüber',
  kauftafel: 'nur beim Einparken zum Mitleidskauf und danach, bis Mini Adam am Tresen steht, und bei einem Erlebnis (Ed Debbie’s, Gifhorn), solange der Spieler aussucht, was er tut: an derselben Stelle wie die Tafel am Kaugummiautomaten',
  kamera: 'Streifen unten: Schildchen der Kamera, solange dort niemand spricht',
  funkloch: 'im Chat-Feld (ohne Chat: als Hinweis im Streifen oben)',
  gluecksrad: 'linker Rand zwischen Info-Feld und Facecam; ist dort kein Platz, im Chat-Feld, und der Chat ist so lange weg',
  steuerung: 'Ecke unten links, wo sonst die Facecam steht (Touch und hochkant: auf dem Chat-Feld, der Streifen oben rückt darunter)',
  foto: 'Unten rechts unter dem Mittelbildschirm. Auf Touch und in niedrigen oder schmalen Fenstern im Chat-Feld.',
  rahmen: 'Rand unten rechts: wer den Rahmen gekauft hat',
  tacho: 'nur Drohnenansicht, rechte Spalte unter dem Chat (hochkant: über dem Chat): Tacho des Mittelbildschirms',
  karte: 'nur Drohnenansicht, neben oder unter dem Tacho: Navi-Karte des Mittelbildschirms (Route, Ausfahrt, Ziel)',
  bildrate: 'F8, Messwerte der Probefahrt: im Rand über dem Info-Feld, wo kein Teil des HUD beginnt',
};

// Maße des HUD, wie style.css sie setzt (ändert sich dort eines, ändert es sich hier – die Browser-Prüfung merkt es)
const PAD = 14;
// Info-Feld: mit Jobliste höchstens 276 px breit, ohne (niedrige Fenster, schmale hochkant) 220 px; bis 760 px
// Fensterbreite und bis NIEDRIG_H Höhe auf 85 % verkleinert
const INFO = { jobs: 276, plain: 220, small: 0.85 };
/**
 * Bis zu dieser Höhe ist ein Fenster sehr niedrig, wie auf Handys quer im Browser mit seiner Leiste (iPhones 325 bis 352 px,
 * Android um 308 bis 356 px): Knöpfe, Pedale und Info-Feld sind dort kleiner (style.css, dieselbe Grenze; Code-Audit 11
 * R64-A7).
 */
export const NIEDRIG_H = 359;
const infoKlein = (W, H) => W <= 760 || H <= NIEDRIG_H;
/**
 * Quer mit Touch: Hier stehen Knöpfe und Pedale klein, damit dazwischen Platz bleibt (style.css, dieselben Grenzen). In der
 * Breite nur fast quadratische Fenster, wie im geteilten Bildschirm.
 */
const engQuer = (W, H) => H <= 500 || (W <= 640 && H <= 560);
/**
 * Die kleinsten Fenster mit Touch, für die Anzeigen, Knöpfe und Menüs gezeichnet sind: quer so hoch wie das kleinste iPhone
 * im Vollbild, hochkant so breit wie dieses und so hoch wie ein iPhone SE in Safari. Einem Handy bleibt manchmal weniger:
 * Quer sind es im Browser mit seiner Leiste 308 px (Pixel 9 und 10), auf einem iPhone SE mit vergrößerter Anzeige 270, und
 * mit 225 bis 275 px rechnet ein Browser, der jede Seite auf 150 Prozent stellt. Dort lagen Kamera, Pause und Megafon auf
 * der untersten Zeile des Info-Felds, Herrn Schönnbruns Wertung auf dem Chat, und ein langer Untertitel deckte das Navi zu
 * (Code-Audit 11 R84-A222). Hochkant sind es dort 260 px Breite, auf dem iPhone SE mit vergrößerter Anzeige 454 px Höhe, und
 * in der halben Höhe eines geteilten Bildschirms ist das Fenster fast quadratisch: Dort lag die Wertung auch auf Navi-Zeile,
 * Hinweis und Info-Feld, „nein“ stand in drei Zeilen darin, und ein Untertitel lief als Säule aus Buchstaben durchs ganze
 * Bild (R84-A223).
 */
export const KLEINSTE = { quer: [558, 320], hoch: [320, 553] };
/**
 * So stark verkleinert der Browser eines Handys die ganze Seite, damit ein Fenster W × H wenigstens so groß ausgelegt wird
 * wie KLEINSTE (initial-scale, seitenmass.js); 1: gar nicht.
 */
export function seitenMass(W, H) {
  const [w, h] = portrait(W, H) ? KLEINSTE.hoch : KLEINSTE.quer;
  // (je zwei Pixel Spiel: Ein Fenster, dem nur einer fehlt, bleibt, wie es ist, und damit die Regeln für die kleinsten
  // Fenster gelten, darf die verkleinerte Seite nach dem Runden nicht knapp unter ihnen liegen)
  const anteil = (ist, soll) => (ist > soll - 2 ? 1 : ist / (soll + 2));
  const mass = Math.min(anteil(W, w), anteil(H, h));
  return mass < 1 ? Math.max(0.5, Math.floor(mass * 1000) / 1000) : 1;
}
// Höhe des oberen Streifens mit allen Reihen (Navi-Zeile, Ansage und Spur-Balken, ein Hinweis) samt Abstand zum
// Rand. wide: Zwischen den Feldern ist Platz für einzeilige Reihen (ab WIDE_MID); normal: Ansage und Hinweis brechen
// dort in zwei Zeilen um; compact: Ansage und Spur-Balken stehen untereinander, und einem Hinweis weicht der Balken;
// small: kleine Handys quer (bis SMALL_W breit), dort braucht die Ansage zwei und ein langer Hinweis drei Zeilen;
// narrow: wie compact, aber unter den Feldern und ab dort gemessen
const STRIP = { wide: 116, normal: 150, compact: 128, small: 142, narrow: 114 };
const WIDE_MID = 560;
const SMALL_W = 700;
// Höhe des unteren Streifens: ein Untertitel mit drei Zeilen samt Abstand zum Rand; auf kleinen Handys quer (small)
// ist zwischen den Knopfgruppen so wenig Platz, dass die längsten Sprachdurchsagen vier Zeilen brauchen (fast
// quadratische Fenster sind dort noch schmaler, aber höher: square); hochkant steht er über den Touch-Knöpfen (lift: so
// weit rückt er an sie heran)
const BAR = { normal: 86, compact: 73, small: 83, square: 98, portrait: 66, lift: 4 };

/** Kompakte Maße: niedrige Fenster (Handy quer) und schmale (Handy hochkant) – wie die Media-Queries in style.css. */
export const isCompact = (W, H) => H <= 560 || W <= 480;

/** Hochformat wie in style.css (orientation: portrait): auch ein quadratisches Fenster. */
export const portrait = (W, H) => H >= W;

/** Breite des Chat-Felds (style.css .chat). */
export const chatWidth = (W, H) => (W <= 760 && portrait(W, H) ? 0.42 * W : Math.min(310, 0.3 * W));

/** Unterkante des Chat-Felds bei voller Höhe (style.css .chat: max-height). */
export const chatBottom = (H) => Math.max(98, 0.23 * H);

/**
 * Hochkant bis zu dieser Breite (Handys und Tablets wie 768 × 1024 oder 820 × 1180) steht der Streifen unter den
 * Feldern, und die Jobs stehen im Pausenmenü statt im Info-Feld (style.css): Zwischen Info-Feld und Chat bliebe dort
 * nur eine schmale Säule, in der Navi-Zeile und Akku-Kopie abgeschnitten würden und die Navi-Ansage hoch in die Mitte
 * wüchse.
 */
export const PORTRAIT_W = 900;
export const portraitNarrow = (W, H) => portrait(W, H) && W <= PORTRAIT_W;

/** Breite des Info-Felds, wie es höchstens wird. */
export function infoWidth(W, H) {
  const jobs = H > 560 && !portraitNarrow(W, H);
  return (jobs ? INFO.jobs : INFO.plain) * (infoKlein(W, H) ? INFO.small : 1);
}

// Höhe des Info-Felds (im Browser gemessen): mit Jobliste 241 px (nur bis 760 px Breite unter die Felder gerückt, dort
// verkleinert), ohne 179 px, verkleinert 136 px
const INFO_H = { jobs: 241, plain: 179, small: 136 };

/**
 * Unterkante des Info-Felds. Rückt der obere Streifen unter die Felder, beginnt er unter dem tieferen von Info-Feld und
 * Chat (ui.js layout) – in niedrigen, schmalen Fenstern ist das das Info-Feld (Code-Audit 11, R8-E2: In 481 × 481
 * reichte der Streifen 7 px in die freie Sicht, in 640 × 600 mit Jobliste 100 px, dazu das Info-Feld selbst).
 */
export function infoBottom(W, H) {
  const jobs = H > 560 && !portraitNarrow(W, H);
  return PAD + (jobs ? INFO_H.jobs : infoKlein(W, H) ? INFO_H.small : INFO_H.plain);
}

/** Unter dieser Breite der Mitte rückt der Streifen unter die Felder. */
export const NARROW_MID = 200;

/** Schmaler als diese Breite gibt es keine Facecam (ui.js facecamTarget). */
export const FC_MIN_W = 168;

/**
 * Breite der Facecam unten links, wie ui.js facecamTarget sie höchstens stellt (0: keine). Keine auf kleinen Formaten
 * (schmaler als FC_MIN_W), auf Touch hochkant und quer bis 500 px Höhe, hochkant bis PORTRAIT_W auch mit Tastatur nicht
 * (wie auf Touch hochkant: Dort reicht die freie Sicht bis an die Ränder, und der Streifen unten ist so breit wie das
 * Fenster – Code-Audit 11, R6-L2). Niedrige, breite Fenster mit Tastatur (1280 × 540) haben sie: Dort rechnete die
 * freie Sicht ohne sie und begann 36 px links von ihrem rechten Rand (Code-Audit 11, R7-O2).
 */
export function facecamWidth(W, H, touch = false) {
  if (portraitNarrow(W, H) || (touch && (portrait(W, H) || engQuer(W, H)))) return 0;
  const w = Math.min(0.22 * W, 0.5 * H, 440);
  return w < FC_MIN_W ? 0 : w;
}

/** Platz zwischen Info-Feld und Chat für den oberen Streifen (mit den Höchstmaßen der Felder). */
export const stripWidth = (W, H) => W - 4 * PAD - infoWidth(W, H) - chatWidth(W, H);

/**
 * Passt der obere Streifen nicht zwischen Info-Feld und Chat (Handy und Tablet hochkant, sehr schmale Fenster), steht
 * er unter den beiden Feldern. ui.js misst das an den echten Feldern nach (layout); dies ist dieselbe Rechnung mit den
 * Höchstmaßen.
 */
export const isNarrow = (W, H) => stripWidth(W, H) < NARROW_MID || portraitNarrow(W, H);

/**
 * Bis zu dieser Fensterhöhe reicht die Karte der Wertung unter dem Chat (gut 300 px hoch) bis an den Streifen unten. In
 * schmalen Fenstern früher: Unter 400 px Streifenbreite (56vw − 56px) braucht die Bauchbinde mehr Zeilen.
 * Seitlich frei bleibt die Karte erst ab 286 px Platz (22vw + 28px) für ihre 272 px und den Rand.
 */
const wertungH = (W) => (W < 815 ? 750 : W < 1173 ? 660 : 570);

/**
 * Wo Herrn Schönnbruns Wertung in der Folge BrunnenTV steht (ui.js layout, style.css .wertung): 'chat' am rechten Rand
 * unter dem Chat, in großen Fenstern · 'ecke' unten rechts, der Streifen unten links daneben: quer, wo sie unter dem Chat
 * bis an den Streifen reichte oder die Navi-Zeile dort unter den Feldern steht · 'streifen' hochkant: im Streifen unten über
 * dem Untertitel, breit und flach.
 */
export function wertungPlatz(W, H, narrow = isNarrow(W, H)) {
  if (portrait(W, H)) return narrow ? 'streifen' : 'chat';
  return narrow || H <= wertungH(W) ? 'ecke' : 'chat';
}

/**
 * Wo die Tafel am Kaugummiautomaten steht (ui/automatentafel.js; ui.js layout, style.css .kg-tafel), in derselben Ordnung
 * wie die Wertung: 'chat' rechts unter dem Chat, alles untereinander: So wird das Fenster am größten · 'ecke' unten rechts,
 * flach, die Schale unter der Frage: quer, wo unter dem Chat dafür kein Platz ist · 'streifen' hochkant, am
 * unteren Rand über die ganze Breite.
 */
export function tafelPlatz(W, H, narrow = isNarrow(W, H)) {
  if (portrait(W, H)) return narrow ? 'streifen' : 'chat';
  return narrow || H < 600 || W < 820 ? 'ecke' : 'chat';
}

/**
 * Maße der Tafel am Kaugummiautomaten (CSS-Pixel): { platz, left, top, width, height }. ui.js layout stellt sie danach. Unter
 * dem Chat so breit wie er, in großen Fenstern breiter; in der Ecke knapp die halbe Breite; hochkant gut ein Drittel der Höhe.
 */
export function tafelMasse(W, H, narrow = isNarrow(W, H)) {
  const platz = tafelPlatz(W, H, narrow);
  const zwischen = (x, a, b) => Math.round(Math.min(b, Math.max(a, x)));
  const rand = platz === 'chat' ? PAD : 8;
  const oben = Math.ceil(chatBottom(H) + 10);
  const width = platz === 'streifen' ? W - 2 * rand : platz === 'ecke' ? zwischen(0.45 * W, 292, 440) : zwischen(0.21 * W, 310, 400);
  const height = platz === 'streifen' ? zwischen(0.38 * H, 216, 380) : Math.min(platz === 'ecke' ? 300 : 620, H - oben - rand);
  return { platz, left: W - rand - width, top: platz === 'chat' ? oben : H - rand - height, width, height };
}

/** Der Streifen zwischen Info-Feld (links oben) und Chat (rechts oben): { left, right }. Hochkant ist es die ganze Breite. */
export const zwischenFeldern = (W, H) => (portrait(W, H) ? { left: 0, right: W } : { left: 2 * PAD + infoWidth(W, H), right: W - 2 * PAD - chatWidth(W, H) });

/**
 * Was vom Bild neben der Tafel frei bleibt, zwischen ihr, Info-Feld, Hinweis oben und Untertitel (eine Zeile oben, zwei
 * unten): Dorthin rückt die Kamera der Szene Mini Adam (scenes/kaugummi.js), so liegt nichts auf seinen Augen. Hochkant ist
 * das der Streifen über ihr, quer die Säule rechts vom Info-Feld – auf den kleinsten Handys die Fläche unter ihm, sie ist
 * dort größer.
 */
export function tafelFrei(W, H, narrow = isNarrow(W, H)) {
  const T = tafelMasse(W, H, narrow);
  const unter = Math.max(chatBottom(H), infoBottom(W, H)) + 36;
  if (T.platz === 'streifen') return { left: 0, right: W, top: unter, bottom: T.top - 54 };
  const saeule = { left: 2 * PAD + infoWidth(W, H), right: T.left - PAD, top: 44, bottom: H - 56 };
  const flaeche = { left: 0, right: T.left, top: unter, bottom: H - 56 };
  const eng = (F) => Math.min(F.right - F.left, F.bottom - F.top);
  return narrow && eng(flaeche) > eng(saeule) ? flaeche : saeule;
}

/** Höhe der Touch-Knöpfe über dem unteren Rand samt Abstand (style.css --touch-top). */
export function touchTop(W, H) {
  const breit = W / H > 2.08;
  if (W > H && H <= NIEDRIG_H) return breit ? 134 : 138;
  if (W > H && engQuer(W, H)) return breit ? 170 : 152;
  if (W <= 480) return Math.min(84, 0.19 * W) * 1.14 + 96;
  return 202;
}

/**
 * Das Rechteck, das frei bleibt (CSS-Pixel), für Cockpit und Drohnenansicht. touch: Gerät mit Touch-Knöpfen ·
 * narrow: der obere Streifen steht unter den Feldern (Vorgabe: isNarrow).
 *
 * Seiten: links endet die Spalte von Info-Feld und Facecam, rechts beginnt die des Chats; im schmalen Format (Felder
 * oben, das Bild darunter) reicht die freie Sicht bis an die Rahmen-Streifen der Ränder. Oben und unten gehören feste
 * Streifen den Einblendungen (STRIP, BAR): auf 1280 × 720 die obersten 16 % und die untersten 12 % – im Cockpit
 * liegen unten Lenkrad und Armaturenbrett, in der Drohnenansicht die Straße hinter dem Wagen. Die Streifen wachsen
 * nicht mit dem Fenster, die freie Sicht schon. Hochkant steht der untere Streifen über den Touch-Knöpfen.
 * Beide Ansichten bekommen dasselbe Rechteck: Was im Cockpit die Straße bis zur Haube frei lässt, lässt in der
 * Drohnenansicht den Wagen frei (droneCar; auf Handys reicht dessen unterster Rand in den Streifen unten).
 */
export function freeView(W, H, { touch = false, narrow = isNarrow(W, H) } = {}) {
  const compact = isCompact(W, H);
  const edge = Math.ceil(0.075 * H) + 4;
  const left = narrow ? edge : PAD + Math.max(infoWidth(W, H), facecamWidth(W, H, touch)) + PAD;
  const right = narrow ? W - edge : W - PAD - chatWidth(W, H) - PAD;
  const strip = compact ? (W <= SMALL_W ? STRIP.small : STRIP.compact) : stripWidth(W, H) >= WIDE_MID ? STRIP.wide : STRIP.normal;
  // (oben und unten nie über den Rahmen-Streifen der Ränder: Sie wachsen mit der Höhe, die Streifen der Einblendungen
  // nicht – in 900 × 1200 und 1920 × 1200 ist der Rahmen unten 90 px hoch, in 2560 × 1440 108 px, der Streifen der
  // Untertitel 86 px; Code-Audit 11, R6-L2 und R6-L4)
  const top = Math.max(narrow ? Math.max(chatBottom(H), infoBottom(W, H)) + 10 + STRIP.narrow : strip, edge);
  const bar = !compact ? BAR.normal : touch && W <= SMALL_W ? (H > 430 ? BAR.square : BAR.small) : BAR.compact;
  const bottom = touch && portrait(W, H) ? H - touchTop(W, H) + BAR.lift - BAR.portrait : H - Math.max(bar, edge);
  // auf ganze Pixel nach innen gerundet: Was an einem Streifen endet, berührt das Rechteck nicht
  return { left: Math.ceil(left), top: Math.ceil(top), right: Math.floor(right), bottom: Math.floor(bottom) };
}

const DEG = Math.PI / 180;
/**
 * Bildpunkte je Tangens-Einheit der Hauptkamera bei gewünschtem senkrechtem Bildwinkel – wie setFov() in main.js:
 * waagerecht mindestens 86°, senkrecht zwischen 50° und 78°. Damit lässt sich ausrechnen, wo feste Teile des Bildes
 * (Innenspiegel, Mittelbildschirm, das eigene Auto) auf dem Schirm liegen, ohne die 3D-Szene zu kennen.
 */
function camScale(W, H, vfov) {
  const v = Math.min(78 * DEG, Math.max(50 * DEG, vfov * DEG, 2 * Math.atan(Math.tan(43 * DEG) / (W / H))));
  return H / 2 / Math.tan(v / 2);
}
const tanRect = (W, H, S, r) => ({ left: W / 2 + r.left * S, right: W / 2 + r.right * S, top: H / 2 + r.top * S, bottom: H / 2 + r.bottom * S });
// Cockpit (setFov(58), Modell aus src/cockpit/cockpit.js): Innenspiegel und Mittelbildschirm samt Rahmen als
// Tangens-Abstände von der Bildmitte (an einem Bild 1280 × 720 nachgemessen; das Kopfwackeln verschiebt sie um wenige
// Bildpunkte). Beides sind Instrumente: Auch sie deckt keine Einblendung zu, wo es einen anderen Platz gibt.
const MIRROR = { left: 0.318, right: 0.915, top: -0.275, bottom: -0.11 };
const SCREEN = { left: 0.253, right: 0.725, top: -0.045, bottom: 0.255 };
// Drohne (setFov(50)): das eigene Auto unter der Bildmitte, vom Dach bis zu den Rädern (auf vier Formaten nachgemessen)
const CAR = { left: -0.166, right: 0.166, top: 0.089, bottom: 0.39 };

/** Innenspiegel und Mittelbildschirm des Cockpits (CSS-Pixel). */
export function cockpitParts(W, H) {
  const S = camScale(W, H, 58);
  return { mirror: tanRect(W, H, S, MIRROR), screen: tanRect(W, H, S, SCREEN) };
}

/** Das eigene Auto der Drohnenansicht (CSS-Pixel). */
export function droneCar(W, H) {
  return tanRect(W, H, camScale(W, H, 50), CAR);
}

/**
 * Tacho und Navi-Karte der Drohnenansicht (ui/drone-hud.js, Besitzer 21.11.2026: „Tacho und Navi-Karte in die
 * Drohnenansicht.“) – ein Kärtchen in der Spalte des Chats, nie in der freien Sicht (CSS-Pixel):
 * breit (Desktop, Tablet quer): unter dem Chat, der Tacho über der Karte (side: false), höchstens bis floor – über dem
 * Blitzerfoto und dem Rahmen-Schildchen unten rechts bzw. über den Touch-Knöpfen;
 * kompakt (Handy quer): zwischen Chat und Touch-Knöpfen, der Tacho neben der Karte (side: true);
 * schmal (hochkant): oben in der Spalte des Chats, der Chat rückt darunter und wird so viel kürzer (chatTop).
 * Ergebnis: { left, top, width, height, side, chatTop, chatMax } (chatTop und die Höchsthöhe des Chats chatMax nur
 * hochkant, sonst null).
 */
export function droneHud(W, H, { touch = false, narrow = isNarrow(W, H) } = {}) {
  const cw = chatWidth(W, H);
  const left = Math.round(W - PAD - cw);
  if (narrow) {
    const height = Math.round(Math.min(0.5 * cw, 0.45 * (chatBottom(H) - PAD)));
    const chatTop = PAD + height + 8;
    return { left, top: PAD, width: Math.round(cw), height, side: true, chatTop, chatMax: Math.floor(chatBottom(H) - chatTop) };
  }
  const top = Math.ceil(chatBottom(H) + 10);
  const floor = touch ? H - touchTop(W, H) - 8 : photoTop(W, H) - 10;
  if (isCompact(W, H)) return { left, top, width: Math.round(cw), height: Math.max(0, Math.floor(Math.min(120, floor - top))), side: true, chatTop: null, chatMax: null };
  // Tacho 64 px hoch, darunter die Karte im Seitenverhältnis des Mittelbildschirms (652 × 532), samt Rand
  const height = Math.max(0, Math.floor(Math.min(64 + 6 + cw * (532 / 652) + 12, floor - top)));
  return { left, top, width: Math.round(cw), height, side: false, chatTop: null, chatMax: null };
}

/**
 * Oberkante des Blitzerfotos unten rechts ohne Touch (style.css .photo: Breite clamp(176px, 13vw, 240px), Bild 4:3 mit
 * Rand und zwei Zeilen, um 3° gedreht; 8 px über dem Rand) – das Kärtchen der Drohnenansicht endet darüber.
 */
export function photoTop(W, H) {
  const w = Math.min(240, Math.max(176, 0.13 * W));
  const h = 0.75 * (w - 16) + 56;
  return H - 8 - h / 2 - (h * Math.cos(3 * DEG) + w * Math.sin(3 * DEG)) / 2;
}

/**
 * Maße des Glücksrads (src/ui/gluecksrad.js) in CSS-Pixeln: Das Schild mit dem Ort steht unter dem Rad und ragt drauf
 * Pixel über seinen Rand; es ist schild Pixel hoch (zwei Zeilen) oder, in einer Fläche unter flach Pixeln Höhe, eins (nur
 * der Ort). In einer breiten, flachen Fläche (das Chat-Feld eines Handys quer) steht es neben dem Rad, luft Pixel
 * daneben und mindestens neben breit. Der Zeiger steht rechts um zeiger × Durchmesser über. Der Durchmesser ist
 * höchstens hoch × Fensterhöhe und max; unter links Pixeln (kleiner trüge es keine Namen) weicht das Rad vom linken Rand
 * ins Chat-Feld aus, unter min wartet es. wer: Ein schmaleres Schild neben dem Rad nennt nur den Ort, nicht den Spender.
 */
const RAD_MASS = { schild: 46, eins: 27, drauf: 12, flach: 130, luft: 8, neben: 110, zeiger: 0.07, hoch: 0.3, max: 420, links: 120, min: 38, wer: 130 };

/**
 * Das Glücksrad in der Fläche f ({ left, top, right, bottom }), so groß es geht: { d (Durchmesser), seite (das Schild
 * steht rechts neben dem Rad), eins (nur der Ort, nicht der Spender), left, top, width, height } – ort 'links' steht am
 * linken Rand der Fläche, 'chat' am rechten. null: Dort passt keins.
 */
export function radForm(f, H, ort = 'links') {
  if (!f) return null;
  const M = RAD_MASS;
  const w = f.right - f.left;
  const h = f.bottom - f.top;
  const max = Math.min(M.hoch * H, M.max);
  const eins = h < M.flach;
  const schild = eins ? M.eins : M.schild;
  const unter = Math.min(w / (1 + M.zeiger), h - schild + M.drauf, max);
  const neben = Math.min(h, (w - M.neben - M.luft) / (1 + M.zeiger), max);
  // (daneben bleibt dem Schild wenig Breite: nur, wenn das Rad damit deutlich größer wird)
  const seite = neben > (eins ? 1.05 : 1.35) * unter;
  const d = Math.floor(seite ? neben : unter);
  if (d < M.min) return null;
  const breit = Math.ceil(d * (1 + M.zeiger));
  const width = Math.floor(Math.min(w, seite ? breit + M.luft + 190 : Math.max(breit, 260)));
  return { ort, d, seite, eins: seite ? width - breit - M.luft < M.wer : eins, left: Math.round(ort === 'chat' ? f.right - width : f.left), top: Math.round(f.top), width, height: seite ? d : d + schild - M.drauf };
}

/**
 * Die beiden Flächen für das Glücksrad (der Eigentümer am 22.12.2026: „Das Rad soll auf keinen Fall in die
 * Bildschirmmitte.“ – „Wenn du keinen Platz findest, blende den Chat aus, platziere dort das Rad“), beide außerhalb der
 * freien Sicht: links die Spalte unter dem Info-Feld (info: seine Unterkante) bis über die Facecam oder die Touch-Knöpfe
 * (unten: deren Oberkante; links: wie weit ein Rahmen-Streifen sie nach innen schiebt), nie bis in den Streifen der
 * Untertitel, die in schmalen Fenstern bis in die Spalte reichen – im schmalen Format gibt es sie nicht –, rechts das
 * Chat-Feld (chatTop: seine Oberkante, in der Drohnenansicht hochkant unter dem Kärtchen).
 */
export function radFlaechen(W, H, { touch = false, narrow = isNarrow(W, H), info = infoBottom(W, H), links = PAD, unten = H - PAD, chatTop = PAD } = {}) {
  const f = freeView(W, H, { touch, narrow });
  return {
    links: narrow ? null : { left: links, top: info + 12, right: f.left - PAD, bottom: Math.min(unten - 12, f.bottom) },
    chat: { left: W - PAD - chatWidth(W, H), top: chatTop, right: W - PAD, bottom: chatBottom(H) },
  };
}

/** Wo das Glücksrad dreht: links, wenn es dort groß genug wird, sonst im Chat-Feld (radForm); null: gerade nirgends. */
export function radPlatz({ links, chat }, H) {
  const l = radForm(links, H, 'links');
  if (l && l.d >= RAD_MASS.links) return l;
  return radForm(chat, H, 'chat') || l;
}

/** Überschneiden sich zwei Rechtecke (mit Abstand pad)? */
export const overlap = (a, b, pad = 0) => a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
