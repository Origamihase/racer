// Verkehr der Autobahn: Autos und Lkw in beiden Richtungen, dazu Elefantenrennen, Kolonne, Drängler, Schwertransport
// und die Polizei Gifhorn.
//
// Der Eigentümer, 16.12.2026: „Überarbeite die KI der NPCs“. Wie ein Fahrer Abstand hält und wann sich ein
// Spurwechsel lohnt, steht seitdem im Fahrermodell (fahrer.js); hier steht, was auf der Straße daraus wird:
//
// - Folgen: Jeder achtet auf den Nächsten voraus auf seiner Spur (beim Wechsel auf beiden), auf Mini Adam – und auf
//   den, der gerade zu ihm herüberblinkt: Für den nimmt er schon Gas weg, bevor der drüben ist (voraus, laengs).
// - Spurwahl (decide): Ein Wechsel muss passen (passt: Lücke vorn und hinten, niemand muss scharf bremsen) und sich
//   lohnen. Rechts zu fahren lohnt sich von selbst (Rechtsfahrgebot), rechts wird nicht überholt (nichtRechtsVorbei –
//   mit Geduld, die ausgehen kann), und wer einen Schnelleren aufhält, macht Platz – auch für Mini Adam.
// - Vor dem Blinken ein Blick, vor dem Hinüberziehen der Schulterblick und währenddessen der Blick zur Seite: Ist die
//   Lücke zu, bleibt der Fahrer oder zieht zurück (wechseln). Nur die Unachtsamen schauen nicht; sie bleiben die
//   Geschicklichkeitsprobe des Spiels, und ihr Anteil wächst wie bisher mit der Strecke.
// - Vor Engstellen (Ende der Autobahn, Baustelle) ordnen sich alle früh ein und lassen einander hinein
//   (einordnen, Reißverschluss); erst kurz davor nimmt einer auch die knappe Lücke.
// - Nachschub: Wer schneller fahren will als Mini Adam, kommt von hinten, alle anderen warten voraus (nachschub).
// - Endet die Autobahn, fährt jeder über die Rampe hinaus und auf unserer Straße weiter (weg, WEG): über Land, durch
//   die Orte und an der nächsten Auffahrt wieder auf die Autobahn. Wo sie entlangführt, weiß xxl/mitverkehr.js.
// - Die Gegenfahrbahn fährt mit demselben Kern (fahre) – dort folgte bis dahin niemand niemandem.
//
// Gemessen wird das alles ohne Grafik in tools/verkehr-mess.mjs, die Grenzen stehen in tools/verkehrski-test.mjs.
import * as THREE from 'three';
import { CAR_TYPES, planenZeichnen, Vehicle, randomKind, setVehicleLights } from '../models/vehicles.js';
import { ROAD } from '../textures.js';
import { fahrzeugKontakt, KONTAKT } from './xxl/gegenbogen.js';
import { brakeDecel, PEDAL } from '../game/player.js';
import { KINDS } from '../game/course.js';
import { ONCOMING } from './road.js';
import { curveAt } from '../curve.js';
import { parkGrenze, parkHalt } from './xxl/parkfahrt.js';
import { chargeOf, CREEP, dockHalt, ladeGrenze } from './xxl/charge.js';
import { clamp, lerp, rand, chance, smoothstep } from '../util.js';
import { BAU, BAU_LEN, bakenBetween, bauShift, bauShiftRate, bauLeftLogical } from './baustelle-plan.js';
import { zufall, mitZufall } from '../zufall.js';
import { KMH, FAHRER, fahrerFuer, vmaxVon, freieFahrt, beschleunigung, vorSpielerFrei, spielerBeschl, sichtweite } from './fahrer.js';

// Eigener Zufall (zufall.js, Bereich „verkehr“): Alles, was der Verkehr würfelt – Spur, Tempo, Fahrzeugart, Fahrer,
// Spurwechsel, Drängler –, zieht aus seiner eigenen Quelle. Ob ein Auto mehr oder weniger fährt, verschiebt so nicht
// mehr die Gebote, den Chat oder die Gags. Der Bau eines Fahrzeugs (Farbe, Kennzeichen, die three.js-Kennungen und
// die Würfe, die vehicles.js je nach Zwischenspeicher zieht) würfelt in „fahrzeugbau“: Ob ein Wagen neu gebaut oder
// aus dem Vorrat geholt wird, ändert so auch den Verkehr nicht – gleicher Keim, gleicher Verkehr.
const VERKEHR = zufall('verkehr');
const BAU_ZUFALL = zufall('fahrzeugbau');
const WURF = () => VERKEHR.random();

// Für beide Einparkhilfen: Wo ist die Fahrzeugfront nach einem Bild (15 Hz) und dem Bremsweg?
const bugBeiHalt = (c) => c.s + c.len / 2 + c.speed / 15 + c.speed ** 2 / (2 * FAHRER.sicher);

// Auch nach dem Megafon zählt beim Vorrollen die hinterste Ecke des schräg stehenden Wagens.
function heckBeiHalt(c) {
  const a = c.gier;
  return c.s - (a ? (c.len * Math.abs(Math.cos(a)) + c.w * Math.abs(Math.sin(a))) / 2 : c.len / 2);
}

// Wunschtempo je Spur (km/h, links → rechts): Damit wird gewürfelt, wer wo beginnt. Danach sucht sich jeder Fahrer
// seine Spur selbst – wer schneller will, überholt links, wer frei fahren kann, fährt rechts.
const LANE_SPEEDS = [
  [150, 205],
  [128, 160],
  [112, 138],
  [95, 120],
];
// Vor Kurven nimmt der Verkehr Gas weg, wo die Querbeschleunigung sonst über diesen Komfortwert stiege (m/s²),
// und bremst dafür sanft (m/s²). Lkw kriechen an langen Steigungen etwas (km/h weniger je Prozent über 2 %).
const CURVE = { car: { lat: 2.5, dec: 1.2 }, truck: { lat: 1.8, dec: 0.8 }, look: 250, climb: 4.5 };
/**
 * Regeln der Straße (was nicht am einzelnen Fahrer hängt, siehe fahrer.js FAHRER und TYPEN).
 * schraeg: Rechts wird nicht überholt – so viel seines Abstands (Anteil) hält ein Fahrer schräg hinter dem, an dem er
 *   rechts nicht vorbei darf · neben: dichter als so (m) fährt er schon neben ihm, dann gilt es nicht mehr · frei: so
 *   lange darf rechts vorbei, wem die Geduld ausging (s).
 * weich: so weit voraus achtet ein Fahrer auf den, der zu ihm herüberblinkt oder herüber möchte (m; wer schon
 *   herüberzieht, den sieht er, so weit er schaut: voraus) · luecke: für einen, der einfädeln
 *   muss oder festsitzt, macht er so viel seines Abstands vor sich auf (Anteil), dazu platz Meter (der andere braucht
 *   sie hinter sich) · fremd: Das alles gilt voll, solange er höchstens fremd[0] m/s schneller ist als der andere, und
 *   gar nicht mehr ab fremd[1] – wer mit 130 kommt, hält nicht an, um einen Stehenden hineinzulassen.
 * wunsch: Brächte ein Wechsel so viel (m/s²), passt aber nicht, und der Fahrer oder sein Vordermann kommt kaum voran
 *   (unter stockend seines Wunschtempos), blinkt er schon und wartet auf die Lücke · warten: so lange (s) hält einer
 *   im Stand die Lücke für ihn auf, dann fährt er selbst.
 * frueh, spaet: so viele Sekunden vor einer Engstelle beginnt das Einordnen – erst rücksichtsvoll, zuletzt knapp.
 * dringend: Müsste er auf seiner Spur stärker bremsen als so (m/s²), wechselt er auch kurz nach einem Wechsel wieder.
 * blau: so weit voraus macht man Blaulicht Platz (m) · blauGewinn: so sehr zieht es einen dann nach rechts (m/s²).
 * gedraengt: Bringt es dem Hintermann mehr als so (m/s², nach Rücksicht gewichtet), genügt rechts die halbe Weile
 *   (FAHRER.rueck) · drang: so weit hinter ihm zählt ein Hintermann noch (m).
 * vorbei, lkwVorbei: Überholt wird nur, wer mindestens so viel langsamer fährt, als man selbst möchte (m/s; Lkw).
 * blick: Nachsicht beim Schulterblick – Lücken und Bremsen dürfen dann um diesen Faktor knapper sein als beim Blick
 *   vor dem Blinken (sonst bräche jeder zweite Wechsel wegen eines Meters ab); so viel bremst auch, wem einer
 *   wirklich in die Spur zieht.
 * schleichAb: Die Spuren links davon (0 und 1) sind Überholspuren – von dort zieht es jeden nach rechts, auch den
 *   Mittelspur-Schleicher (FAHRER.linksWeg); ab dieser Spur, der neben der rechten, darf er bleiben.
 */
const REGEL = {
  schraeg: 0.5, neben: 2, frei: 15,
  weich: 80, luecke: 0.6, platz: 9, fremd: [6, 14],
  wunsch: 0.8, stockend: 0.5, warten: 8,
  frueh: 8, spaet: 4,
  dringend: 1.5,
  blau: 200, blauGewinn: 3,
  gedraengt: 0.25, drang: 300,
  vorbei: 1, lkwVorbei: 2,
  blick: 0.75,
  schleichAb: 2,
};
/**
 * Unachtsame Fahrer (anteil der Fahrer, mit dem Fortschritt der Fahrt – difficulty 0 … 1 – um anteilMehr mehr)
 * schauen nur schlampig (passt), blinken kurz und wechseln in Mini Adams Nähe (nah: von so vielen Metern hinter ihm
 * bis so viele vor ihm) manchmal einfach so: je Entscheidung mit Wahrscheinlichkeit wurf, mit dem Fortschritt um mehr
 * häufiger. Sie sind die Geschicklichkeitsprobe des Spiels. Weiter weg, wo es niemand sieht, lassen sie es (sonst
 * pendelte der ganze Verkehr). Nach so einem Wechsel zieht es sie eine Weile (bleibt, Sekunden) nicht nach den Regeln
 * zurück. Die nächste Laune darf es: Ihre Richtung ist gewürfelt, sie führt also oft gleich wieder zurück – das Labor
 * zählt das Pendeln deshalb für die Achtsamen eigens (tools/lib/verkehrslabor.mjs, pingpongAchtsam).
 * Woher wurf und mehr kommen: Bis zum 17.12.2026 galten 0,04 und 0,12, dazu wechselte aber jeder Fahrer zwei- bis
 * dreimal so oft die Spur wie heute, die Unachtsamen dabei mit kurzem Blinker. Mit 0,06 und 0,17 wechseln sie rund um
 * Mini Adam zusammen wieder so oft wie damals (Lenk-Bot, tools/steer-bot.mjs, Fahrweise „Zügig“, je 800 km: 310 bis 335
 * Wechsel Unachtsamer je 100 km in seiner Nähe, damals 330 bis 360; knapp vor ihm eingeschert 11 bis 14, damals 10 bis 14).
 */
export const UNACHTSAM = { anteil: 0.08, anteilMehr: 0.18, wurf: 0.06, mehr: 0.17, bleibt: [9, 15], nah: [25, 200] };
/**
 * Nachschub: Wer mindestens schneller (m/s) fahren will als Mini Adam gerade fährt, kommt hinten Meter hinter ihm
 * auf die Straße (außer Sicht: Die Fahrbahn reicht im Spiegel 140 m zurück), alle anderen vorn Meter voraus. sanft:
 * Anteil seiner bequemen Bremsung, mit dem ein Neuer hinter dem Nächsten voraus auskommen muss (einsetzTempo).
 */
const NACHSCHUB = { schneller: 4, hinten: [150, 190], vorn: [620, 950], sanft: 0.7 };
// Gegenfahrbahn: so viele Fahrzeuge zugleich, und so viel Platz (m) braucht ein neues auf seiner Spur
const GEGEN = { max: 11, frei: 50 };
/**
 * Warnblinker am Stauende. Der Eigentümer, 23.12.2026: „Wenn es auf der Autobahn wegen eines Staus zum absoluten
 * Stillstand kommt, sollte der letzte Wagen die Warnblinkanlage einschalten. Checke bitte die StVO“. Sie erlaubt das
 * Warnblinklicht (§ 16 Abs. 2), um andere vor Gefahren zu warnen, und nennt als Beispiel die Annäherung an einen Stau.
 * Ohne solchen Grund bleibt es aus: Mitten in der Schlange schaltet es niemand ein.
 * Eine Schlange reicht von einem zum Nächsten, solange zwischen ihnen weniger als nah Meter frei sind und der Nächste
 * langsamer als fliesst ist. Steht darin einer, warnt der Letzte (stauende). Wer von weiter weg auf den Stau zufährt,
 * warnt schon vorher: sobald er dafür mit stau (m/s²) bremst (naht), oder wenn er bei über v schärfer als acc bremst,
 * weil der Vordermann höchstens anteil seines Tempos fährt. Der Warnblinker bleibt danach noch dauer Sekunden an.
 * (Bis zum 23.12.2026 gab es nur die scharfe Bremsung: Bis einer stand, war sein Warnblinker längst wieder aus.)
 */
const WARN = { acc: -3.2, stau: -1.5, v: 70 * KMH, anteil: 0.5, dauer: 3, nah: 60, fliesst: 60 * KMH };
/**
 * Unterwegs auf unserer Straße (c.weg): Wer am Ende der Autobahn über die Rampe hinausfährt, fährt dort weiter, bis er
 * außer Sicht ist. Der Eigentümer, 24.12.2026: „Wenn die Autobahn endet und der Verkehr auf die Landstraße kommt,
 * verschwinden die anderen Autos vor einem plötzlich.“ (Warum: xxl/mitverkehr.js.)
 * eile: das Tempolimit mal so viel fährt der Gemütlichste und der Eiligste (wer auf der Autobahn jeTempo[0] bzw.
 *   jeTempo[1] km/h fahren möchte); kein Wagen schneller als auf der Autobahn, ein Lkw also auch hier mit gut 80.
 * hinten: Wer hinter Mini Adam fährt, folgt ihm wie auf der Autobahn – bis zum nächsten Ort: Von ab[0] Metern davor an
 *   lässt er sich zurückfallen, ab ab[1] Metern ganz, dann fährt er mit diesem Anteil von dessen Tempo (nie langsamer als
 *   mindestens, m/s). Am ersten Brunnen ist er damit außer Sicht, auch im Spiegel; sonst stünde er dort mitten in der
 *   Folge hinter ihm. Hält Mini Adam woanders, warten sie hinter ihm.
 * platz: Nach dem Megafon machen alle bis weit Meter voraus Platz (einen Spurwechsel gibt es hier nicht): Sie blinken
 *   rechts, fahren um quer weiter rechts, höchstens bis rand (x der rechten Seite, 15 cm vor dem Bordstein), und wo
 *   man überholen kann, dauer Sekunden lang nur mit dem eile-Fachen des Tempos.
 * schranke: so weit voraus sieht einer die geschlossene Bezahlschranke (m).
 * lenkt: Zur Seite kommt einer auf so vielen Metern (e-Faltung) – wer neben der Spurmitte ankommt oder Platz macht.
 */
export const WEG = { eile: [0.97, 1.1], jeTempo: [100, 200], hinten: 0.65, ab: [900, 700], mindestens: 30 * KMH, platz: { weit: 160, quer: 0.7, rand: 10.85, eile: 0.8, dauer: [10, 15] }, schranke: 150, lenkt: 25 };
/**
 * So lange dauert ein Spurwechsel zur Seite (s; Pkw und Lkw, jeder Wechsel irgendwo dazwischen: startChange). Der
 * kürzeste ist zugleich das Schärfste, was einer im Kriechen einlenkt (einlenken): 3,75 m zur Seite auf 7,2 m Weg
 * beim Pkw – etwa der volle Lenkeinschlag. Lange Fahrzeuge brauchen mehr Weg (AUS.laengen, kriechWeg).
 */
const DAUER = [
  [2.4, 3.6],
  [4, 5.5],
];
/**
 * So lange blinkt einer, bevor er hinüberzieht (s): der Achtsame gut eine Sekunde, der Unachtsame einen Augenblick.
 * Mit dem längsten Augenblick rechnet, wer als Unachtsamer eine Lücke nimmt (schlampigHinter) – darum blinkt auch
 * beim frühen Einordnen kein Unachtsamer länger (einordnen).
 */
const BLINKEN = { achtsam: [0.9, 1.6], unachtsam: [0.15, 0.5] };
/**
 * Ausscheren hinter einem Langsamen oder Stehenden: Ein Wagen kommt nur seitwärts, wenn er rollt – unter kriech (m/s)
 * so viel, wie er vorankommt (wie mit eingeschlagenem Lenkrad), darüber in der Zeit seines Wechsels. Für einen
 * ganzen Wechsel braucht er im Kriechen den Weg kriech · Dauer und mindestens laengen eigene Längen (kriechWeg): der
 * Pkw 7,2 bis 10,8 m, der Transporter mindestens 8,6 m, das Wohnmobil 10,2 m, der Sattelzug 23,9 m – steiler kann
 * keiner lenken (das Steilste auf seinem Weg: 38° der Pkw, 33° und 29° die beiden, 13° der Sattelzug).
 * Wer steht, kommt nicht zur Seite. Der Eigentümer, 17.12.2026: „Hier ist gerade ein LKW vom Stand aus nach rechts
 * geslided“ – „Das war beim Einfädeln vor einer Baustelle“. Bis dahin rangierte, wer länger als zwei Sekunden stand
 * und hinüber musste: Er schob sich mit einem Viertel des Tempos seines Wechsels seitwärts, ohne zu rollen (der
 * Sattelzug die ganze Spur in 16 bis 22 s), und auch im Kriechen galt für alle der Weg des Pkw – der Sattelzug kam
 * auf 12 m eine Spur weit, gezeichnet aber mit höchstens 8° und im Kriechen fast gerade: Er glitt. Seither bleibt,
 * wer keinen Platz zum Rollen hat, hinter seinem Vordermann, setzt ein Stück zurück, wenn hinter ihm frei ist
 * (ZURUECK), oder wartet; und jeder Wagen zeigt, wohin er rollt (gier).
 * Seitlich am Vordermann vorbei ist er nach etwa dem Anteil frei des Wechsels (genau: freiBei); luft (m) bleibt dann
 * zwischen beiden, rest (m) mindestens vor seinem Bug, solange er noch hinter ihm ist. Darum hält jeder hinter einem
 * Stehenden so viel Abstand, dass er noch herauskäme (dauer: Dauer eines Wechsels für diese Rechnung, Pkw und Lkw –
 * die Mitte von DAUER; hinter Mini Adam genau gerechnet und spiel Meter dazu, ausscherRaum), und lenkt beim Ausscheren
 * so scharf ein, wie der Platz es verlangt (einlenken).
 * stand: Nach so vielen Sekunden im Stand hinter einem Hindernis sitzt einer fest (decide). warten: Wer mitten im
 * Hinüberziehen so viele Sekunden auf einen neben sich wartet, zieht zurück; wer so lange nicht einmal begonnen hat,
 * lässt es. dreh: Je Meter, den er rollt, dreht sich ein Wagen höchstens um dreh durch seine Länge (rad) – im Stand
 * gar nicht.
 */
const AUS = { kriech: 3, laengen: 1.45, frei: 0.58, luft: 0.25, rest: 0.6, spiel: 1.3, dauer: [3, 4.75], stand: 2, warten: 5, dreh: 2.2 };
// langsamer als das (m/s) steht ein Wagen (dann läuft seine Uhr c.steht)
const STAND_V = 0.3;
/**
 * Zurücksetzen: Wer hinter einem Hindernis festsitzt und zum Ausscheren nicht genug Platz vor sich hat – Mini Adam
 * hat dicht vor ihm gehalten –, setzt so weit zurück, wie ihm fehlt: mit höchstens v (m/s; Schritttempo), sanft an
 * und aus (a, m/s²), höchstens weit Meter (mehr braucht auch der Sattelzug nicht, der Stoßstange an Stoßstange hinter
 * dem über zwei Spuren quer stehenden Mini Adam hält: 31,6 m für beide Schritte, ausscherBedarf, und mehr), und nur,
 * wenn hinter ihm frei ist: Zu einem, der dort steht, bleibt rest (m), einer, der dort noch rollt, muss frei Meter
 * weg sein, Mini Adam spieler Meter (in ihn setzt niemand zurück). Sonst wartet er, bis das Hindernis weiterfährt
 * oder hinter ihm Platz wird. mehr: so viel weiter, als ihm fehlt (m). geduld: Hinter Mini Adam setzt er gleich
 * zurück (der steht, solange er will), hinter einem anderen erst, wenn der schon so viele Sekunden steht – im Stau
 * setzt niemand zurück. Danach bleibt er, wo er ist, solange das Hindernis steht (platzFuer), statt wieder
 * aufzurücken. Wer mitten im Hinüberziehen stehen bleibt und nicht weiterkommt, setzt ebenso zurück – auf dem Weg,
 * den er gekommen ist (festImWechsel, wechselFehlt).
 * Steht hinter ihm einer zu dicht, zeigt er es mit dem Warnblinker (rueckWunsch), und die hinter ihm lassen ihm den
 * Weg: Wer heranrollt, hält um so viel früher, wer schon dort steht, setzt selbst so weit zurück oder will es
 * seinerseits (platzMachen) – die Schlange gibt von hinten her nach. In der ersten Fassung wartete er stumm: Im Labor
 * (Lage „quer“, Keim 18) hatte ein Sattelzug seinen Spurwechsel 13,8 m hinter dem quer stehenden Mini Adam beendet
 * und brauchte 30,4 m; der Sattelzug hinter ihm setzte für sich selbst zurück, auf 16,95 m – dem vorderen fehlten zum
 * Zurücksetzen 96 cm. Beide standen bis zum Ende des Laufs, 573 s, und drei weitere Sattelzüge hinter ihnen.
 */
const ZURUECK = { v: 1.2, a: 0.8, mehr: 0.3, weit: 32, rest: 1, frei: 25, spieler: 30, geduld: 20 };
/**
 * So viele Meter rollt c im Kriechen für einen ganzen Spurwechsel der Dauer dur: nie weniger als beim kürzesten
 * Wechsel (DAUER – das Megafon schickt die Wagen in 1,8 s zur Seite; im Kriechen lenkt auch dann keiner steiler) und
 * nie weniger als AUS.laengen eigene Längen (AUS).
 */
const kriechWeg = (c, dur) => Math.max(AUS.kriech * Math.max(dur, DAUER[c.truck ? 1 : 0][0]), AUS.laengen * c.len);
/**
 * Wie schnell der Spurwechsel von c beim Tempo v vorankommt (Anteil des Wegs zur Seite je Sekunde; negativ: Er zieht
 * zurück): seitwärts nur, so weit er rollt – in der Zeit seines Wechsels, im Kriechen auf dem Weg kriechWeg. Wer
 * zurückzieht, lenkt rascher (1,4-mal), aber nicht steiler; wer auf einen neben sich wartet, zieht gar nicht (wechseln).
 * v unter 0: Er setzt zurück (ZURUECK) – auf dem Weg, den er gekommen ist, also auch zur Seite wieder zurück.
 */
function querTempo(c, v) {
  const ch = c.change;
  if (ch.wartet && v >= 0) return 0;
  const jeMeter = v / kriechWeg(c, ch.dur);
  return ch.rueck ? -Math.min(1.4 / ch.dur, jeMeter) : Math.min(1 / ch.dur, jeMeter);
}
/** Wie schnell der Spurwechsel von c gerade vorankommt (querTempo bei seinem Tempo; beim Zurücksetzen rückwärts). */
const wechselTempo = (c) => querTempo(c, c.speed - c.vz);
/** Kriecht c bei seinem Spurwechsel (so langsam, dass der Weg zählt und nicht die Zeit: querTempo)? */
const kriecht = (c) => c.speed * c.change.dur < kriechWeg(c, c.change.dur);
/**
 * Wie weit der Spurwechsel von c in den nächsten tau Sekunden vorankommt (Anteil wie change.k), wenn er so weiterfährt
 * wie gerade – samt seiner Beschleunigung: Wer aus dem Stand hinausrollt, wird dabei schneller und kommt mit jedem
 * Meter rascher zur Seite (querTempo). In sechs Schritten gerechnet; genauer weiß es ohnehin niemand.
 */
function wechselWeg(c, tau) {
  const ch = c.change;
  if (ch.wartet || tau <= 0) return 0;
  const h = tau / 6;
  let weg = 0;
  for (let i = 0; i < 6; i++) weg += querTempo(c, Math.max(0, c.speed + c.acc * (i + 0.5) * h));
  return weg * h;
}
/**
 * Sekunden, bis ein Wagen mit Tempo v und Beschleunigung a (m/s², größer 0) weg Meter gerollt ist – schneller als
 * vMax wird er dabei nicht (wer im Kriechen hinauszieht, bleibt bis drüben im Kriechen: laengs).
 */
function zeitFuer(weg, v, a, vMax) {
  const w = Math.max(0, weg);
  if (v >= vMax) return w / v;
  const bisMax = (vMax * vMax - v * v) / (2 * a);
  return w <= bisMax ? (Math.sqrt(v * v + 2 * a * w) - v) / a : (vMax - v) / a + (w - bisMax) / vMax;
}
/** Um so viel (rad) dreht sich c höchstens, während er weg Meter rollt (AUS.dreh). */
const drehbar = (c, weg) => (Math.abs(weg) * AUS.dreh) / c.len;
/** Umkehrung der weichen Stufe: bei welchem k hat ein Wechsel den Anteil y des Wegs zur Seite hinter sich? */
const stufeInv = (y) => 0.5 - Math.sin(Math.asin(1 - 2 * y) / 3);
/**
 * Elefantenrennen, wie es auf der Straße zu sehen ist: zwei Lkw auf benachbarten Spuren unserer Richtung (nicht auf
 * dem Verzögerungsstreifen), höchstens side Meter gegeneinander versetzt, beide zwischen near und far Metern vor dem
 * Wagen und fast gleich schnell (höchstens dv m/s Unterschied, sie überholen sich also kaum).
 */
export const ELEPHANTS = { side: 14, near: 25, far: 320, dv: 2.5 };
/** Fahren gerade zwei Lkw nebeneinander vor dem Wagen (ELEPHANTS)? Liefert das Paar oder null. cars: {truck, lane, s, speed}. */
export function elephantPair(cars, sPlayer) {
  const E = ELEPHANTS;
  for (const a of cars) {
    const da = a.s - sPlayer;
    if (!a.truck || a.lane > 3 || da < E.near || da > E.far) continue;
    for (const b of cars) {
      if (b === a || !b.truck || b.lane !== a.lane + 1 || b.lane > 3) continue;
      const db = b.s - sPlayer;
      if (db >= E.near && db <= E.far && Math.abs(a.s - b.s) <= E.side && Math.abs(a.speed - b.speed) <= E.dv) return [a, b];
    }
  }
  return null;
}
/**
 * Bremslicht wie bei echten Fahrern: an, sobald der Wagen spürbar verzögert (on, m/s²), vor einer Kurve bremst oder
 * fast steht; aus erst, wenn er wieder rollt oder Gas gibt (über off) und das Licht mindestens hold Sekunden an war –
 * so flackert es nicht bei jedem kleinen Lupfen im Kolonnenverkehr.
 */
export const BRAKE = { on: -0.9, off: -0.3, hold: 0.6, stand: 3 };
/** Ein Schritt des Bremslichts (BRAKE): c.brakeT zählt die Haltezeit herunter. Liefert, ob es leuchtet. */
export function brakeLight(c, acc, dt, hard = false) {
  if (hard || acc < BRAKE.on || c.speed < BRAKE.stand) c.brakeT = BRAKE.hold;
  else if (acc > BRAKE.off) c.brakeT = Math.max(0, c.brakeT - dt);
  return c.brakeT > 0;
}
const _cf = { x: 0, z: 0, th: 0, y: 0, k: 0, dk: 0, xr: 0, g: 0 };

/** Abstand eines Fahrzeugs (Mitte seiner Länge) zum Auge bei (ex, ez), am Boden gemessen. */
export function augenAbstand(v, ex, ez) {
  const p = v.group.position;
  const dx = p.x - ex;
  const dz = p.z - ez;
  return Math.sqrt(dx * dx + dz * dz);
}

let nextId = 1;

// der Spieler, solange er nicht auf dieser Autobahn fährt (passive): weit hinter allen und neben der Fahrbahn
const AWAY = Object.freeze({ s: -1e9, x: -1e4, speed: 0, acc: 0, len: 0, w: 0, isPlayer: true });
/**
 * Wie lange ein neues Fahrzeug braucht, bis es ganz da ist (s): Es wächst aus der Straße, statt im Nebel oder ganz
 * deutlich aus dem Nichts aufzutauchen (beim Nachschub voraus, von hinten und auf der Gegenfahrbahn; der erste
 * Verkehr einer Autobahn, populate, steht gleich ganz da).
 */
export const APPEAR = 0.7;
/** Größe eines Fahrzeugs age Sekunden nach dem Auftauchen (0…1, weich). */
export const appearScale = (age) => {
  const k = Math.min(1, Math.max(0, age / APPEAR));
  return k * k * (3 - 2 * k);
};

/**
 * Gierwinkel beim Spurwechsel: Der Wagen zeigt, wohin er rollt (c.gier, fahre). Bis zum 17.12.2026 aus der Querfahrt
 * und mindestens 4 m/s gerechnet und bei 8° gedeckelt: Wer im Kriechen mit 38° hinauszog, stand dabei fast gerade.
 */
const querYaw = (c) => -c.gier;

/** Gierwinkel eines Fahrzeugs in unserer Richtung: Spurwechsel, dazu seine Straße (b: so viel zur Seite je Meter voran). */
const carYaw = (c, b) => querYaw(c) - Math.atan(b);

// Zwischenablagen (je Wagen und Bild gebraucht, nie über einen Aufruf hinaus gehalten)
const neuesUmfeld = () => ({ vor: null, hinter: null, gVor: Infinity, gHinter: Infinity });
const _u0 = neuesUmfeld();
const _u1 = neuesUmfeld();
const _u2 = neuesUmfeld();
const _u3 = neuesUmfeld();
const _uA = neuesUmfeld();
const _uH = neuesUmfeld();
const _uD = neuesUmfeld();
const _uW = neuesUmfeld();
const _ort = { x: 0, b: 0 };
const _vor = { lead: null, dLead: 0, alt: null, dAlt: 0, weich: null, dWeich: 0, kommt: null, dKommt: 0, links: null, dLinks: 0 };

/**
 * Ein Fahrzeug des Verkehrs (beide Richtungen). Was andere lesen: s, x, speed, lane, truck, len, w, kind, brake,
 * behavior, change { from, to } (wo es in ein paar Sekunden quer steht, sagt querIn), passed, close, free, id und das
 * Fahrzeug v.
 * Fürs Fahren: v0 Wunschtempo, vZiel das davon gerade erlaubte (Nässe, Kurve, Engstelle), acc Beschleunigung im
 * letzten Bild, f sein Fahrer (fahrer.js), T sein Abstand in Sekunden gerade jetzt (nach einem Wechsel kürzer als
 * f.T), vor der Vordermann des letzten Bilds, ruhe bis dahin kein freiwilliger Wechsel, launeAb ab dann wechselt ein
 * Unachtsamer wieder einfach so, megafonBis bis dahin bleibt, wen das Megafon zur Seite schickte, warte/frei Geduld
 * hinter einem, den er rechts nicht überholen darf, laesst/sturBis Geduld im Stand mit einem, den er hineinlassen
 * will, pflicht die Spur, auf die er sich einordnen muss, will die Spur, auf die er möchte, aber noch nicht kann
 * (beide sonst null), closed er hält vor einer Sperrung, steht seit so vielen Sekunden, zurueck so viele Meter setzt
 * er noch zurück (vz: gerade so schnell, m/s – sein Tempo speed bleibt dabei 0), platzFuer das Hindernis, hinter dem
 * er zurückgesetzt hat (solange es steht, rückt er nicht wieder auf), rueckWunsch so viele Meter möchte er
 * zurücksetzen und kann nicht, weil hinter ihm einer zu dicht steht (ZURUECK, platzMachen), vx Querfahrt, steig Meter
 * zur Seite je Meter voran auf seinem Weg, gier der Winkel, in dem er dazu steht (rad, nach rechts positiv), blink Stand
 * seiner Blinker (−1 links, 1 rechts, 2 beide), warn Warnblinker bis. Rollen (Kolonne, Drängler) merken sich in TSonst
 * den Abstand ihres Fahrers für danach.
 * Hinter dem Ende der Autobahn (WEG): weg er fährt auf unserer Straße – x liegt dann in ihrem Straßenprofil wie das von
 * Mini Adam, seine Spur heißt weiter 4 –, quer so weit neben ihrer Spurmitte (m), platzBis bis wann er nach dem Megafon
 * Platz macht; danach auf der nächsten Autobahn auf bis wohin (s) der Beschleunigungsstreifen reicht, auf dem er gerade
 * auffährt (sonst null).
 */
function neuerWagen(v, kind, truck, lane, s, speed, v0, f, behavior, careless, born) {
  return {
    id: nextId++, v, kind, truck, lane, x: ROAD.laneCenter(lane), vx: 0, steig: 0, gier: 0, s, weg: false, quer: 0, platzBis: 0, auf: null,
    speed, v0, vZiel: v0, acc: 0, accNeu: 0, len: v.length, w: v.width,
    change: null, decideIn: rand(0.5, 2.5), ruhe: 0, launeAb: 0, megafonBis: 0, pflicht: null, will: null, closed: false, steht: 0, zurueck: 0, vz: 0, platzFuer: null, rueckWunsch: 0,
    f, T: f.T, vor: null, warte: 0, frei: 0, laesst: 0, sturBis: 0,
    brake: false, brakeT: 0, kurve: false, blink: 0, zeigte: 0, zeigteAb: 0, warn: 0, stauBis: 0, ende: false, draengt: false,
    passed: false, behavior, sirens: behavior === 'polizei', careless, born,
  };
}

// Seitlicher Platz fürs ausschwenkende Heck. Mini Adam ist im aktuellen Bild schon vorgerollt,
// c bewegt sich erst nach dem Lenken. Hinter einer halben Diagonale kann keine Ecke Adam treffen.
// Beim Vorbeiziehen zählt Adams Heck, bis es an der Mitte von c vorbei ist.
function platzAmHeck(c, p, seite, weg) {
  const ab = (c.x - p.x) * seite;
  const d = c.s - p.s + weg;
  const breite = (c.w + p.w) / 2;
  const laenge = (c.len + p.len) / 2;
  // Direkt hinter dem Auflieger kann auch die andere Ecke Adam treffen.
  if (ab <= 0 && (d < laenge || ab < -breite)) return Infinity;
  // Beim ersten Lenken gut eine Sekunde aufs Aufschließen schauen.
  const hinten = d >= laenge && Math.abs(ab) <= breite;
  const naht = hinten && c.change.k <= 0 ? Math.max(0, p.speed - c.speed) * 1.2 : 0;
  if (d <= -p.len / 2 || d - naht > (Math.hypot(c.len, c.w) + p.len) / 2 + 0.05) return Infinity;
  // Schon unterwegs kann er auch mit wenig Platz hinter sich noch flach einlenken.
  // Die Ecke reicht höchstens um halbe Breite mal Tangens weiter nach hinten.
  if (hinten && c.change.k > 0) return (d - laenge) * 0.9 * (c.len + 2 * weg) / c.w;
  const luft = ab - breite;
  return Math.max(0, luft - Math.min(0.05, luft / 2));
}

// Wo der Wagen spätestens halten kann, mit 4 m/s², seiner halben Länge und dem
// Vorlauf aus einordnen. Das gilt auch für Autos, die schon vor der neuen Baustelle fahren.
function haltepunkt(c) {
  return c.s + (c.speed * c.speed) / 8 + c.len / 2 + 10 + c.speed * 1.2;
}

export class Traffic {
  constructor(scene, rain) {
    this.scene = scene;
    this.rain = rain;
    this.group = new THREE.Group();
    this.group.name = 'Traffic';
    scene.add(this.group);
    this.cars = [];
    this.oncoming = [];
    this.pool = new Map();
    this.difficulty = 0;
    this.leftOpen = false;
    this.grip = 1;
    this.t = 0;
    this.events = [];
    this.policeText = null;
    // XXL-Welt: Scherung {a, b} des Rahmens der Autobahn, auf der der Verkehr fährt (null = ungeschert), und ob der
    // Spieler gerade woanders fährt (passive: kein Nachschub, keine Begegnungen mit dem Spieler)
    this.shear = null;
    this.passive = false;
    // … außer auf der Rampe am Ende dieser Autobahn (rampe, main/fahrt.js): Über sie fährt ihr Verkehr hinter und vor
    // dem Spieler hinaus, wer noch auf der Autobahn ist, sieht ihn also dort (sonst bleibt sie passiv: kein Nachschub,
    // kein Gegenverkehr). Wer schon auf unserer Straße fährt (weg), sieht ihn immer
    this.rampe = false;
    // unsere Straße hinter dem Ende der Autobahn (xxl/mitverkehr.js UnsereStrasse, gesetzt von main/fahrt.js). null:
    // Niemand weiß, wohin die Rampe führt (Prüfstände ohne Fahrt) – dann ist jeder 160 m hinter der Ausfahrt weg
    this.strasse = null;
    // XXL (main/fahrt.js): (s) => Sprache des Lands an dieser Stelle, für die Aufschriften neuer Wagen; null: deutsch
    this.spracheBei = null;
    // gerade ist keine Autobahn zu sehen (main/fahrt.js): Es fährt nur, wer auf unserer Straße unterwegs ist
    this.verdeckt = false;
    this.growing = true; // neue Fahrzeuge wachsen aus der Straße (APPEAR), außer beim ersten Füllen (populate)
    // XXL-Welt: Ende dieser Autobahn ({fs: Gabelung, s1: Ende der Fahrbahn, openLeft(s): linke Kante des offenen
    // Teils}) bzw. ihr Anfang (s), sonst null
    this.end = null;
    this.begin = null;
    // die Baustelle (world/baustelle-plan.js), die das Spiel eingerichtet hat: { s0 } Beginn der Verengung, sonst null.
    // Gerechnet wird ohne ihre Verschwenkung (Spuren wie sonst); erst beim Zeichnen und gegenüber dem Spieler rückt
    // jedes Fahrzeug um bauShift zur Seite
    this.work = null;
    // Nässe (0 … 1, aus env.rain): Die Fahrer fahren langsamer und halten mehr Abstand (FAHRER.nass); Tn: Faktor
    this.nass = 0;
    this.bremsNass = 0;
    this.Tn = 1;
    // der Spieler, wie ihn die Fahrer sehen (spieler: Lage, Tempo und – geglättet – seine Beschleunigung)
    // (und wie einer von ihnen im Stau: seine Spur, und blink 2, solange sein Tesla warnt – stauende, main.js)
    this.P = { s: 0, x: 0, speed: 0, acc: 0, len: 0, w: 0, isPlayer: true, lane: 0, blink: 0, warn: 0, ende: false };
    this.pV = 0;
    this.pT = -Infinity;
    // die beiden Richtungen für den gemeinsamen Kern (fahre): cars, dir (+1 mit dem Spieler, −1 entgegen), ours
    // (unsere Richtung: mit Spieler, Ende der Autobahn und Baustelle), P (der Spieler oder AWAY)
    this.hin = { cars: this.cars, dir: 1, ours: true, P: AWAY };
    this.gegen = { cars: this.oncoming, dir: -1, ours: false, P: AWAY };
  }

  /** Seitlicher Versatz der Fahrbahn bei s durch die Verschwenkung der Baustelle (0 ohne). */
  shiftAt(s) {
    return this.work ? bauShift(s - this.work.s0) : 0;
  }

  /** Haben alle, die vor der neuen Baustelle nach rechts müssen, noch Platz zum Bremsen?
   * Auch wer gerade hinein- oder herauswechselt, kann auf der gesperrten Spur stehen bleiben. */
  platzVorBaustelle(s0) {
    for (const c of this.cars) {
      if (c.weg) continue;
      const links = c.lane < 2 || c.change?.from < 2 || c.change?.to < 2;
      if (links && haltepunkt(c) >= s0) return false;
    }
    return true;
  }

  /** Ist die Spur zwischen s und s + ahead von der Baustelle gesperrt (die linken beiden, samt Anlauf davor)? */
  workClosed(lane, s, ahead = 0) {
    const W = this.work;
    return !!W && lane < 2 && s + ahead > W.s0 - WORK.lead && s < W.s0 + BAU_LEN;
  }

  /** Ein Fahrzeug aus dem Vorrat, das bei s auf die Straße kommt. */
  acquire(kind, s) {
    const list = this.pool.get(kind) || [];
    this.pool.set(kind, list);
    let v = list.find((x) => !x.inUse);
    if (!v) {
      v = new Vehicle(kind);
      list.push(v);
      this.group.add(v.group);
    }
    v.inUse = true;
    v.group.visible = true;
    v.setBrake(false);
    v.setBlink(0);
    v.formNeu = true; // (Fernform: nimmt beim nächsten Bild die Form seiner Seite der Schwelle, Vehicle.formNach)
    v.neuBeschriften(this.spracheBei?.(s)); // (Plane, Tafel, Aufkleber, Kennzeichen; würfelt im eigenen Bereich)
    return v;
  }

  releaseVehicle(v) {
    v.inUse = false;
    v.group.visible = false;
  }

  reset({ gleicheFahrt = false } = {}) {
    // Die erste Autobahn füllt sich vor dem ersten update der neuen Fahrt. Beim Wechsel
    // innerhalb der Fahrt gelten Wetter, Bremsung und Schwierigkeit auch für die ersten Fahrer.
    if (!gleicheFahrt) {
      this.difficulty = 0;
      this.nass = 0;
      this.bremsNass = 0;
      this.Tn = 1;
      this.P.acc = 0;
      this.pV = 0;
      this.pT = -Infinity;
    }
    for (const c of this.cars) this.releaseVehicle(c.v);
    for (const c of this.oncoming) {
      this.releaseVehicle(c.v);
      c.v.group.rotation.y = 0;
    }
    this.cars = [];
    this.oncoming = [];
    this.events = [];
    this.leftOpen = false;
    this.work = null;
    Object.assign(this.P, { blink: 0, warn: 0, ende: false });
  }

  /**
   * Eine andere Autobahn, oder gerade keine (main/fahrt.js): Der Verkehr der alten ist fort, neuer beginnt mit populate.
   * Wer auf unserer Straße unterwegs ist, fährt dort weiter – bis zum 24.12.2026 verschwand auch er in diesem Bild.
   */
  wechsel() {
    const weiter = this.cars.filter((c) => c.weg);
    this.cars = this.cars.filter((c) => !c.weg);
    this.reset({ gleicheFahrt: true });
    this.cars = weiter;
  }

  /** Ist Platz zum Vorziehen und Zurücksetzen? Hinten zählen ein Bild und der Bremsweg.
   * Vorn muss der Weg bis zum Gangwechsel schon frei sein, mit einem halben Meter Luft
   * wie in netz. Auch ein anfahrender Vordermann kann gleich wieder stehen. */
  parkwegVersperrt(p, b) {
    return this.cars.some((c) => {
      if (!c.weg) return false;
      if (c.s >= p.s) return heckBeiHalt(c) < parkHalt(b, p.s, p.x) + p.len / 2 + 0.5;
      return bugBeiHalt(c) > parkGrenze(b, p, c.x + c.w / 2 - KONTAKT.quer) + KONTAKT.laengs;
    });
  }

  /** Beim Einparken kann das Heck schon am Hintermann vorbei sein, obwohl sich die
   * achsenparallelen Kästen noch schneiden. Im Parkbogen steht in yaw der Winkel der
   * Karosserie. Liegt einer der beiden Wagen vollständig vor einer Seite des anderen,
   * ist es kein Rempler. */
  beimParkenGetrennt(p, c) {
    if (!c.weg || c.s >= p.s || !this.strasse?.parkt(p)) return false;
    const x = c.x - p.x, s = c.s - p.s;
    const yaw = p.yaw || 0;
    const sin = Math.abs(Math.sin(c.gier - yaw)), cos = Math.abs(Math.cos(c.gier - yaw));
    const frei = (a, u, v) =>
      Math.abs(x * Math.cos(a) - s * Math.sin(a)) > (u.w + v.w * cos + v.len * sin) / 2 ||
      Math.abs(s * Math.cos(a) + x * Math.sin(a)) > (u.len + v.len * cos + v.w * sin) / 2;
    return frei(yaw, p, c) || frei(c.gier, c, p);
  }

  /** Ist jemand auf unserer Straße unterwegs (weg)? */
  unterwegs() {
    return this.cars.some((c) => c.weg);
  }

  /** Vor dem Start der Ladeszene die eigene Spur bis einen halben Meter vor der späteren Wagenfront prüfen. */
  vorlaufFrei(p, sec) {
    const halt = dockHalt(chargeOf(sec).u);
    // In Ortsmetern wie in stopPlan vergleichen. Sonst kann an der 60-cm-Grenze
    // der Wagen vorrollen, obwohl die Verkehrsprüfung keinen Vorrollweg sieht.
    if (p.s - sec.s0 >= halt - CREEP.min) return true;
    const bis = sec.s0 + halt + p.len / 2 + 0.5;
    return !this.cars.some((c) => c.weg && c.s > p.s && heckBeiHalt(c) < bis);
  }

  /** Wer steht beim Einlegen von R im Rückweg zur Säule? Bei schräg rollenden Wagen die ganze Breite freihalten. */
  imRueckweg(p, { sec, plan }) {
    const eng = this.cars.filter((c) => {
      if (!c.weg || c.s >= p.s) return false;
      if (c.gier !== 0 && c.speed === 0 && c.vz === 0) {
        const sin = Math.abs(Math.sin(c.gier));
        const cos = Math.abs(Math.cos(c.gier));
        const rechts = c.x + (c.w * cos + c.len * sin) / 2;
        const vorn = c.s + (c.len * cos + c.w * sin) / 2;
        return vorn > sec.s0 + ladeGrenze(plan.u, plan.links, p, rechts);
      }
      const rechts = c.gier === 0 ? c.x + c.w / 2 : null;
      return bugBeiHalt(c) > sec.s0 + ladeGrenze(plan.u, plan.links, p, rechts);
    });
    return eng.length ? eng : null;
  }

  /** Wer auf unserer Straße hinter sPlayer fährt und für den fort(c) gilt, ist weg: Dort läuft eine Szene (main/fahrt.js). */
  hinterFrei(sPlayer, fort) {
    this.cars = this.cars.filter((c) => {
      if (!c.weg || c.s >= sPlayer || !fort(c)) return true;
      this.releaseVehicle(c.v);
      return false;
    });
  }

  /** Wunschtempo eines neuen Fahrzeugs der Art kind auf Spur lane (m/s): das der Spur, höchstens was es kann. */
  laneSpeed(lane, truck, kind) {
    if (truck) return rand(lane === 2 ? 86 : 80, lane === 2 ? 92 : 89) * KMH;
    const [a, b] = LANE_SPEEDS[lane];
    const v = rand(a, b + this.difficulty * 15) * KMH;
    const kann = vmaxVon(kind);
    return kann < Infinity ? Math.min(v, kann * rand(0.93, 1)) : v;
  }

  /**
   * Ein gewöhnliches Fahrzeug würfeln: Spur, Art, Fahrer und Wunschtempo. Wer für seine Spur zu langsam ist (ein
   * Wohnmobil auf der Überholspur – bis zum 17.12.2026 fuhr es dort 200), beginnt weiter rechts; der
   * Mittelspur-Schleicher eine Spur weiter links, als sein Tempo hergibt.
   */
  wuerfeln() {
    let lane = pickLane();
    const kind = randomKind(lane >= 2, lane === 3 ? 0.3 : 0.22);
    const truck = kind === 'lkw';
    const careless = chance(UNACHTSAM.anteil + this.difficulty * UNACHTSAM.anteilMehr);
    const f = fahrerFuer(kind, WURF, careless);
    const v0 = this.laneSpeed(lane, truck, kind);
    if (!truck) {
      while (lane < 3 && v0 < (LANE_SPEEDS[lane][0] - 4) * KMH) lane++;
      if (f.art === 'schleicher' && lane >= 2) lane--;
    }
    return { lane, kind, v0, careless, f, speed: undefined };
  }

  /**
   * Neues Fahrzeug einsetzen. speed: Tempo am Anfang (ohne v0 auch sein Wunschtempo), v0: Wunschtempo, careless und
   * f: Unachtsamkeit und Fahrer (sonst gewürfelt; die besonderen Rollen – Polizei, Kolonne … – sind nie unachtsam).
   */
  spawn(s, lane, { kind, speed, behavior = 'normal', v0, careless, f } = {}) {
    const k = kind || randomKind(lane >= 2, lane === 3 ? 0.3 : 0.22);
    const truck = k === 'lkw' || k === 'schwer';
    if (truck && lane < 2) lane = 2 + Math.round(VERKEHR.random());
    const v = this.acquire(k, s);
    const wunsch = v0 ?? speed ?? this.laneSpeed(lane, truck, k);
    const los = careless ?? (behavior === 'normal' && chance(UNACHTSAM.anteil + this.difficulty * UNACHTSAM.anteilMehr));
    const car = neuerWagen(v, k, truck, lane, s, speed ?? wunsch, wunsch, f || fahrerFuer(k, WURF, los), behavior, los, this.growing ? this.t : -Infinity);
    if (behavior === 'polizei') v.setPoliceText?.(this.policeText);
    this.cars.push(car);
    // (das Warnlicht des Begleitfahrzeugs brennt vom ersten Bild an)
    this.blinker(car);
    // relativ zum Spieler (Stand des letzten update()), sonst stünde es bis dahin ein Bild lang auf dem Tesla
    this.place(car, this.sPlayer ?? s);
    return car;
  }

  spawnOncoming(sPlayer, ahead = true) {
    let lane = Math.floor(VERKEHR.random() * 4);
    const k = randomKind(lane >= 2, 0.2);
    const truck = k === 'lkw';
    if (truck) lane = 2 + Math.round(VERKEHR.random());
    const v0 = truck ? rand(80, 89) * KMH : Math.min(rand(LANE_SPEEDS[lane][0] - 15, LANE_SPEEDS[lane][1]) * KMH, vmaxVon(k) * rand(0.93, 1));
    const s = sPlayer + (ahead ? rand(700, 1300) : rand(100, 1200));
    // XXL: hinter dem Ende bzw. vor dem Anfang der Autobahn kommt niemand
    if ((this.end && s > this.end.s1 - 30) || (this.begin !== null && s < this.begin + 30)) return false;
    // und niemand dort, wo schon einer fährt (bis zum 17.12.2026 ohne diesen Blick und ohne Abstandsregler: Die Wagen
    // der Gegenfahrbahn fuhren ineinander und durcheinander hindurch, gemessen rund 200-mal je Stunde)
    for (const o of this.oncoming) {
      if (Math.abs(o.s - s) < GEGEN.frei + o.len && (laneOverlap(o, lane) || (o.change && o.change.to === lane))) return false;
    }
    const v = this.acquire(k, s);
    v.group.rotation.y = Math.PI;
    const f = fahrerFuer(k, WURF, false);
    // (so schnell, wie es hinter dem Nächsten voraus passt – wie der Nachschub unserer Richtung, einsetzTempo)
    const R = this.gegen;
    R.cars = this.oncoming;
    const los = this.einsetzTempo(R, f, v.length, lane, s, this.beiNaesse(v0, truck));
    const o = neuerWagen(v, k, truck, lane, s, los, v0, f, 'normal', false, this.growing ? this.t : -Infinity);
    // gleich an seinen Platz, sonst steht es ein Bild lang mitten auf dem eigenen Auto
    this.placeOncoming(o, sPlayer);
    this.oncoming.push(o);
    return true;
  }

  populate(sPlayer, playerSpeed) {
    this.wechsel();
    this.sPlayer = sPlayer;
    // der erste Verkehr steht gleich ganz da (die Autobahn beginnt neu, niemand sah zu)
    this.growing = false;
    for (let i = 0; i < 18; i++) {
      const w = this.wuerfeln();
      const s = sPlayer + 40 + i * 45 + rand(0, 30);
      // XXL: nur auf der Fahrbahn (nicht vor dem Anfang der Autobahn, nicht vor ihrem Ende)
      if (this.laneFree(w.lane, s, 30) && !(this.begin !== null && s < this.begin + 40) && !(this.end && s > this.end.fs - END_ROOM) && !this.workClosed(w.lane, s)) this.spawn(s, w.lane, w);
    }
    for (let i = 0; i < 10; i++) this.spawnOncoming(sPlayer, false);
    // jeder beginnt so schnell, wie es hinter seinem Vordermann passt (sonst bremste die halbe Autobahn im ersten Bild)
    const hin = this.hin;
    hin.cars = this.cars;
    hin.P = AWAY;
    this.beruhigen(hin);
    this.gegen.cars = this.oncoming;
    this.beruhigen(this.gegen);
    this.growing = true;
  }

  /** Tempo aller Fahrzeuge einer Autobahn an ihren Vordermann anpassen, von vorn nach hinten (einsetzTempo). */
  beruhigen(R) {
    const reihe = R.cars.filter((c) => !c.weg).sort((a, b) => R.dir * (b.s - a.s));
    for (const c of reihe) c.speed = this.einsetzTempo(R, c.f, c.len, c.lane, c.s, this.beiNaesse(c.v0, c.truck), c);
  }

  /** Wunschtempo bei Nässe, ohne weitere Angabe bei der aktuellen (Pkw nehmen mehr weg als Lkw). */
  beiNaesse(v0, truck, nass = this.nass) {
    const N = FAHRER.nass;
    return v0 * (1 - (truck ? N.lkw : N.tempo) * nass);
  }

  /**
   * Tempo, mit dem ein Fahrzeug (Fahrer f, Länge len) bei s auf Spur lane beginnen kann, ohne gleich scharf bremsen zu
   * müssen: höchstens v0 und so, dass sanftes Bremsen bis zu seinem Abstand hinter dem Nächsten voraus reicht – auch
   * hinter Mini Adam, wenn der dort fährt oder steht.
   */
  einsetzTempo(R, f, len, lane, s, v0, selbst = null) {
    let v = v0;
    const mass = (o) => {
      const d = R.dir * (o.s - s);
      if (d <= 0 || d > 600) return;
      const vl = Math.max(0, o.speed);
      const raum = Math.max(0, d - (o.len + len) / 2 - f.s0 - vl * f.T * this.Tn);
      v = Math.min(v, Math.sqrt(vl * vl + 2 * NACHSCHUB.sanft * f.b * raum));
    };
    for (const o of R.cars) if (o !== selbst && (laneOverlap(o, lane) || (o.change && o.change.to === lane))) mass(o);
    if (laneOverlap(R.P, lane)) mass(R.P);
    return v;
  }

  /**
   * Ist Spur lane bei s auf gap Meter frei – auch von denen, die gerade dorthin wechseln oder dorthin blinken
   * (change.to)? Zweite Durchsicht, 17.12.2026: Ohne sie setzte der Nachschub einen Wagen neben einen, der eben
   * herüberzog; der Neue bremste mit allem, was er hatte, und das Netz versetzte ihn – 150 m hinter Mini Adam, im
   * Spiegel zu sehen.
   */
  laneFree(lane, s, gap) {
    for (const c of this.cars) {
      if ((laneOverlap(c, lane) || (c.change && c.change.to === lane)) && Math.abs(c.s - s) < gap + c.len) return false;
    }
    return true;
  }

  /** Offene Fahrbahn auf dieser Spur bei s? XXL: nicht hinter der letzten Ausfahrt, nicht in der Sperrfläche davor. */
  laneOpen(lane, s) {
    const E = this.end;
    return !E || (s < E.fs && ROAD.laneCenter(lane) - LANE_CLEAR >= E.openLeft(s));
  }

  place(c, sPlayer) {
    const d = c.s - sPlayer;
    const g = c.v.group;
    let x;
    let b;
    if (c.weg && this.strasse) {
      g.visible = this.strasse.ort(c.s, c.x, d, _ort);
      if (!g.visible) return;
      ({ x, b } = _ort);
    } else {
      const sh = this.shear;
      g.visible = !this.verdeckt;
      x = c.x + this.shiftAt(c.s) + (sh ? sh.a + sh.b * d : 0);
      // Durch die Verschwenkung auch der Richtung der Gasse folgen. Sonst schiebt sich
      // ein langer Lkw quer über die Baken, obwohl seine Mitte genau auf der Spur ist.
      b = (sh ? sh.b : 0) + (this.work ? bauShiftRate(c.s - this.work.s0) : 0);
    }
    g.position.set(x, 0, -d);
    g.rotation.y = carYaw(c, b);
    g.scale.setScalar(appearScale(this.t - c.born));
  }

  /** Ein Fahrzeug der Gegenfahrbahn setzen: Seine Spur (o.x, gerechnet wie unsere) liegt gespiegelt jenseits der Mitte. */
  placeOncoming(o, sPlayer) {
    const d = o.s - sPlayer;
    const sh = this.shear;
    o.v.group.visible = !this.verdeckt;
    o.v.group.position.set(ONCOMING(o.x) + (sh ? sh.a + sh.b * d : 0), 0, -d);
    o.v.group.rotation.y = Math.PI + querYaw(o) - (sh ? Math.atan(sh.b) : 0);
    o.v.group.scale.setScalar(appearScale(this.t - o.born));
  }

  /** XXL: alle Fahrzeuge mit der aktuellen Scherung neu setzen (nach dem Abgleich der Welt in diesem Bild). */
  placeAll(sPlayer) {
    for (const c of this.cars) this.place(c, sPlayer);
    for (const o of this.oncoming) this.placeOncoming(o, sPlayer);
  }

  /**
   * Nah- oder Fernform jedes Fahrzeugs nach seinem Abstand zum Auge bei (ex, ez) wählen (models/vehicles.js FERN,
   * Vehicle.formNach); zoom: Faktor der Schwelle (fernZoom). Einmal je Bild vor dem Zeichnen (main/bild.js): Die Form
   * gilt dann für alle Durchgänge dieses Bilds. Mit ihrer Stelle auf der Straße rollen auch ihre Räder.
   */
  formen(ex, ez, zoom) {
    for (const c of this.cars) c.v.formNach(augenAbstand(c.v, ex, ez), zoom, c.s);
    for (const o of this.oncoming) o.v.formNach(augenAbstand(o.v, ex, ez), zoom, -o.s);
  }

  /** Lage und Tempo des Spielers für die Fahrer (ohne seine Beschleunigung: die schätzt spieler). */
  lage(player) {
    const P = this.P;
    P.s = player.s;
    P.x = player.x - this.shiftAt(player.s);
    // (rückwärts mit negativem Tempo: wer dahinter fährt, bremst entsprechend früher)
    P.speed = player.v ?? player.speed;
    P.len = player.len;
    P.w = player.w;
    return P;
  }

  /**
   * Der Spieler als Hindernis für die KI. Fährt er woanders (passive: schon auf der Ausfahrt), ist er für diese
   * Autobahn weg – sonst bremsten die Autos dahinter noch Hunderte Meter hinter der Gabelung vor einem Phantom auf der
   * rechten Spur und wichen ihm aus. Auf der Rampe am Ende der Autobahn (rampe) bleibt er da: Ihr Verkehr fährt über
   * dieselbe Rampe hinaus (Audit 9, Befund FP3, 16.12.2026: Hinter der Gabelung war er für ihn weg – Wagen von hinten
   * fuhren ungebremst durch ihn hindurch, er durch langsamere vor ihm, ohne Rempler). Seine Beschleunigung wird aus dem
   * Tempo zweier Bilder geschätzt und geglättet: Wer hinter ihm fährt, sieht daran, dass er bremst.
   */
  spieler(player, dt, t) {
    const seit = t - this.pT;
    this.pT = t;
    const v = player.v ?? player.speed;
    const roh = seit > 0 && seit < 0.3 ? clamp((v - this.pV) / seit, -10, 6) : 0;
    this.pV = v;
    const P = this.lage(player);
    P.acc += (roh - P.acc) * Math.min(1, dt * 6);
    return this.dabei() ? P : AWAY;
  }

  /** Fährt Mini Adam auf dieser Autobahn (oder noch auf der Rampe an ihrem Ende)? */
  dabei() {
    return !this.passive || this.rampe;
  }

  /** Mini Adam, wie c ihn sieht: Wer auf unserer Straße fährt (weg), hat ihn immer vor oder hinter sich, die anderen nur, solange er auf ihrer Autobahn ist (dabei). */
  spielerFuer(R, c) {
    return c.weg ? this.P : R.P;
  }

  /**
   * Auffahrschutz: Steckt der Wagen c von hinten in Mini Adam (ds < 0: seine Mitte liegt hinter dessen, die beiden
   * überdecken sich seitlich um latOverlap Meter) und ist er der Schnellere, wird er zurückgesetzt, statt dass es als
   * Rempler zählt – für einen Auffahrunfall, den die KI verursacht, soll niemand zahlen. Wer selbst rückwärts in
   * einen hineinfährt (player.v < 0), rempelt.
   */
  schont(c, player, ds, latOverlap) {
    return ds < 0 && latOverlap > 0.6 && c.speed > player.speed && !(player.v < 0);
  }

  /** Spieler-Infos: { s, x, speed, len, w } */
  update(dt, t, player, env) {
    planenZeichnen();
    this.t = t;
    const sPrev = this.sPlayer ?? player.s - (player.v ?? player.speed) * dt;
    this.sPlayer = player.s;
    this.events.length = 0;
    this.difficulty = env.difficulty;
    this.leftOpen = env.leftOpen;
    this.nass = clamp(env.rain || 0, 0, 1);
    this.bremsNass = clamp(env.rainTarget || 0, this.nass, 1);
    this.Tn = 1 + FAHRER.nass.abstand * this.nass;
    const rainy = env.rain > 0.3;
    setVehicleLights(Math.max(env.rain, env.dim || 0));

    const hin = this.hin;
    hin.cars = this.cars;
    hin.P = this.spieler(player, dt, t);
    if (!this.passive) this.nachschub(hin, player);
    this.fahre(hin, dt);
    const objs = this.cars;
    const E = this.end;

    // Spieler-Interaktion: Unfälle, knappe Überholmanöver, Auffahrschutz von hinten
    let geschont = false;
    for (const c of objs) {
      if (this.spielerFuer(hin, c) !== this.P) continue;
      const cx = c.x + (c.weg ? 0 : this.shiftAt(c.s));
      const dx = Math.abs(cx - player.x);
      const ds = c.s - player.s;
      // In der Baustelle dreht die Gasse den ganzen Wagen, auch ohne Spurwechsel.
      const drift = this.work && !c.weg ? bauShiftRate(c.s - this.work.s0) : 0;
      const kontakt = fahrzeugKontakt(player, c, cx - player.x, ds, c.sPrev - sPrev, true, -carYaw(c, drift));
      if (kontakt && !this.beimParkenGetrennt(player, c)) {
        if (this.schont(c, player, ds, kontakt.latOverlap)) {
          // KI würde auffahren: zurücksetzen statt Unfall (fair bleiben)
          c.s = player.s - (c.len + player.len) / 2 - 0.4;
          c.speed = Math.min(c.speed, player.speed * 0.95);
          geschont = true;
        } else {
          c.contactT = t; // wer gerade gestreift wurde, zählt beim Vorbeifahren nicht als „haarscharf“
          this.events.push({ type: 'crash', car: c, ds, dx: cx - player.x, ...kontakt });
        }
      }
      // Knapp vorbei
      if (!c.passed && ds < -(c.len + player.len) / 2) {
        c.passed = true;
        const clearance = dx - (c.w + player.w) / 2;
        const rel = player.speed - c.speed;
        const touched = t - (c.contactT ?? -1e9) < 2;
        if (clearance < 0.85 && clearance > -0.05 && rel > 6 && !touched) this.events.push({ type: 'nearMiss', car: c, clearance, rel });
        // (ohne Blaulicht, hinter dem Ende der Autobahn, ist sie ein Wagen wie jeder: hinaus)
        if (c.behavior === 'polizei' && c.sirens) this.events.push({ type: 'passPolice', car: c });
        if (c.behavior === 'schwer') this.events.push({ type: 'passSchwer', car: c });
      }
      if (ds > 0) c.passed = false;
    }

    // Der Auffahrschutz kann einen Wagen in seinen Hintermann geschoben haben. Noch vor dem Zeichnen trennen.
    if (geschont) this.netz(hin);

    // Aufräumen + Darstellung
    const keep = [];
    for (const c of objs) {
      const rel = c.s - player.s;
      // (Prüfstände ohne Fahrt: Wer am Ende der Autobahn über die Rampe hinaus ist, steht schon in ihrem Wald. Im Spiel
      // fährt er auf unserer Straße weiter, bis er wie jeder außer Sicht ist. Bis zum 24.12.2026 war auch dort jeder
      // 160 m hinter der Ausfahrt weg, wenn Mini Adam sie noch vor sich hatte, und spätestens der ganze Rest mit dem
      // Wechsel der Autobahn)
      const gone = c.weg && !this.strasse && E && c.s > E.fs + 160 && !this.passive;
      if (rel < -240 || rel > 1250 || gone) {
        this.releaseVehicle(c.v);
        continue;
      }
      keep.push(c);
      this.blinker(c);
      this.place(c, player.s);
      // (hat Mini Adam die Polizei gerammt, hält sie an, auch auf unserer Straße mit Blaulicht: game.js arrest)
      c.v.updateLights(t, c.sirens || !!c.halt);
      if (rainy && rel > -10 && rel < 140 && c.v.group.visible) {
        const z = -(rel) + c.len / 2;
        // (auf unserer Straße dort, wo er steht: Er fährt womöglich noch auf der Rampe, während Mini Adam sie vor sich hat)
        this.rain.emit(c.weg ? c.v.group.position.x : c.x + this.shiftAt(c.s), z, c.w, c.speed, c.truck ? 2.5 : 1, dt, c);
      }
    }
    this.cars = keep;

    // Gegenfahrbahn: derselbe Kern, ohne Spieler (der kommt dort nicht hin)
    const gegen = this.gegen;
    gegen.cars = this.oncoming;
    this.fahre(gegen, dt);
    const okeep = [];
    for (const o of this.oncoming) {
      const rel = o.s - player.s;
      if (rel < -200 || (this.begin !== null && o.s < this.begin + 2)) {
        this.releaseVehicle(o.v);
        o.v.group.rotation.y = 0;
        continue;
      }
      this.blinker(o);
      // (ihre Blinker schalten nur, solange einer blinkt: Sonst bleibt es bei den Lichtern des Fahrzeugs)
      if (o.blink) o.v.updateLights(t);
      this.placeOncoming(o, player.s);
      okeep.push(o);
    }
    this.oncoming = okeep;
    while (this.oncoming.length < GEGEN.max && !this.passive) if (!this.spawnOncoming(player.s, true)) break;
    return this.events;
  }

  /**
   * Nachschub: Fehlt ein Fahrzeug zur Dichte der Fahrt, kommt eines hinzu – wo, hängt an seinem Tempo. Wer schneller
   * fahren will als Mini Adam, kommt von hinten und überholt ihn (zählt nicht als „überholt“, bis er vorbei ist); alle
   * anderen warten weit voraus, bis er sie einholt. Bis zum 17.12.2026 begannen alle voraus (die Schnellen fuhren
   * ungesehen davon) und von hinten kam nur, wer links raste, solange Mini Adam unter 122 km/h blieb: Wer auf der
   * rechten Spur trödelte, hatte bald niemanden mehr um sich. R: unsere Richtung (hin).
   */
  nachschub(R, player) {
    const target = Math.round(lerp(15, 32, this.difficulty));
    if (this.cars.reduce((n, c) => n + (c.weg ? 0 : 1), 0) >= target) return;
    const E = this.end;
    const w = this.wuerfeln();
    // (gemessen am Tempo, das er bei diesem Wetter fahren will – und mit dem kommt er auch an: Bis zum 17.12.2026
    // begann ein Neuer im Regen mit seinem Tempo für trockene Straße und nahm erst danach das Gas weg)
    const wunsch = this.beiNaesse(w.v0, w.kind === 'lkw');
    if (this.wunschBei(wunsch, player.s) > player.speed + NACHSCHUB.schneller) {
      const s = player.s - rand(NACHSCHUB.hinten[0], NACHSCHUB.hinten[1]);
      // nicht vor dem Anfang der Autobahn, nicht mehr kurz vor ihrem Ende (so schnell käme er dort nicht mehr sanft
      // herunter, endSpeed) und nicht auf eine Spur, die gleich eine Baustelle sperrt
      if (!this.laneFree(w.lane, s, 40) || (this.begin !== null && s < this.begin + 40) || (E && s > E.fs - 2 * END_ROOM) || this.workClosed(w.lane, s, 600)) return;
      w.speed = this.einsetzTempo(R, w.f, 5, w.lane, s, this.wunschBei(wunsch, s));
      // startet hinter dem Spieler: zählt nicht als „überholt“
      this.spawn(s, w.lane, w).passed = true;
    } else {
      const s = player.s + rand(NACHSCHUB.vorn[0], NACHSCHUB.vorn[1]);
      if (!this.laneFree(w.lane, s, 60) || (E && s > E.fs - END_ROOM) || this.workClosed(w.lane, s)) return;
      w.speed = this.einsetzTempo(R, w.f, 5, w.lane, s, this.wunschBei(wunsch, s));
      this.spawn(s, w.lane, w);
    }
  }

  /**
   * Was einer, der wunsch fahren möchte, bei s fahren darf: vor und in einer Baustelle höchstens, was dort jeder
   * fährt (workSpeed). Danach richtet sich, woher ein Neuer kommt und wie schnell er beginnt (nachschub). Bis zum
   * 17.12.2026 zählte nur sein Wunsch: Fuhr Mini Adam mit 80 durch die Baustelle, kam von hinten, wer 105 bis 135
   * fahren wollte, mit diesem Tempo – mitten in der Gasse, 150 bis 190 m hinter ihm – und bremste dort erst herunter
   * (gefunden von der Rüttel-Probe in tools/spielspass-test.mjs, „Verkehr in der Baustelle“: 223 Bilder zu schnell).
   */
  wunschBei(wunsch, s) {
    return this.work ? Math.min(wunsch, workSpeed({ s }, this.work)) : wunsch;
  }

  /**
   * Ein Bild einer Richtung R (hin oder gegen): Jeder entscheidet über seine Spur, führt einen laufenden Wechsel fort
   * und bestimmt seine Beschleunigung aus dem Stand dieses Bilds; erst danach fahren alle (niemand reagiert auf einen,
   * der in diesem Bild schon weiter ist).
   */
  fahre(R, dt) {
    const cars = R.cars;
    const ours = R.ours;
    const dir = R.dir;
    const E = ours ? this.end : null;
    const W = ours ? this.work : null;
    for (const c of cars) {
      if (ours) {
        if (c.elefantUntil !== undefined && this.t >= c.elefantUntil) {
          c.behavior = 'normal';
          c.elefantUntil = undefined;
          c.v0 = c.cruise ?? c.v0;
          c.draengt = false;
          // (der Abstand der Rolle endet mit ihr – der Drängler klebte sonst für den Rest der Fahrt an jedem)
          if (c.TSonst !== undefined) {
            c.f.T = c.TSonst;
            c.TSonst = undefined;
          }
        }
        // der Drängler: klebt am Spieler und blinkt links, bis der Platz macht (dann zieht er vorbei)
        if (c.behavior === 'draengler') this.draengle(c, R.P);
      }
      c.decideIn -= dt;
      if (!c.change && c.decideIn <= 0 && !c.halt && c.zurueck <= 0) {
        c.decideIn = rand(0.6, 1.6);
        this.decide(R, c);
        if (this.warntHier(c) && this.naht(R, c)) c.stauBis = this.t + WARN.dauer;
      }
      if (c.zurueck > 0 || c.vz > 0) this.zuruecksetzen(R, c, dt);
      if (c.change) this.wechseln(R, c, dt);
      c.closed = false;
      if (c.change) c.change.fruehBremsen = false;
      c.pflicht = null;
      if (c.weg) this.unterwegsZu(c);
      else {
        if (E) this.towardsEnd(R, c);
        if (W) this.towardsWork(R, c);
        if (c.auf !== null) this.einfaedeln(R, c);
      }
      c.accNeu = this.laengs(R, c, dt);
    }
    for (const c of cars) {
      const acc = c.accNeu;
      c.speed = Math.max(0, c.speed + acc * dt);
      c.acc = c.speed > 0 || acc > 0 ? acc : 0;
      c.brake = brakeLight(c, acc, dt, c.kurve);
      c.v.setBrake(c.brake);
      c.sPrev = c.s;
      c.s += dir * (c.speed - c.vz) * dt;
      if (c.weg) this.lenken(c, (c.speed - c.vz) * dt);
      c.steht = c.speed < STAND_V ? c.steht + dt : 0;
      // er zeigt, wohin er rollt – und dreht sich nur, so weit er rollt (AUS.dreh): Wer schräg steht, bleibt schräg
      const dreh = drehbar(c, (c.speed - c.vz) * dt);
      c.gier += clamp(Math.atan(c.steig) - c.gier, -dreh, dreh);
      // Wer aus hohem Tempo scharf bremsen muss, weil vorn fast alles steht, warnt die hinter ihm (WARN)
      if (acc < WARN.acc && c.speed > WARN.v && c.vor && c.vor.speed < c.speed * WARN.anteil) this.warnt(c, WARN.dauer);
    }
    this.netz(R);
    this.stauende(R);
  }

  /**
   * Fährt c, der sich gerade umgesehen hat (decide), auf ein Stauende zu (WARN)? Vor ihm steht einer oder kriecht nur
   * noch, er bremst dafür – wer schon warnt, auch sanft –, und hinaus möchte er nicht, sonst blinkt er dorthin. Rollt
   * schon einer hinter ihm mit (reihe), ist er nicht der Letzte.
   */
  naht(R, c) {
    return !!c.vor && c.vor.speed < AUS.kriech && c.acc <= (this.t < c.warn || this.t < c.stauBis ? 0 : WARN.stau) && !c.change && c.will === null && !this.reihe(R, c, -1);
  }

  /**
   * Das Ende eines Staus (WARN): Steht in der Schlange einer, warnt ihr Letzter, auch wenn er selbst noch rollt. Er
   * bleibt dabei (c.ende), bis vor ihm alle wieder schneller rollen als AUS.kriech oder hinter ihm in der Schlange
   * einer steht oder warnend herankriecht. So ist das Stauende nie dunkel, und mitten in der Schlange
   * schaltet niemand den Warnblinker ein, auch nicht im Stop and go. Wer hinauszieht, ist nicht mehr der Letzte.
   * Mini Adam ist im Stau einer wie alle: Ist er der Letzte, warnt sein Tesla (P.blink, main.js).
   */
  stauende(R) {
    for (const c of R.cars) {
      c.ende = this.warntHier(c) && this.letzter(R, c);
      if (c.ende) c.stauBis = this.t + WARN.dauer;
    }
    if (!R.ours) return;
    const P = this.P;
    P.lane = Math.round((P.x - ROAD.laneCenter(0)) / ROAD.laneWidth);
    // Ragt der Tesla über die Markierung, zählt ihn auch die Schlange nebenan
    // als Hintermann (reihe). Sonst hört der vor ihm auf zu warnen und keiner übernimmt.
    P.ende = R.P === P && (this.letzter(R, P) ||
      (laneOverlap(P, P.lane - 1) && this.letzter(R, P, P.lane - 1)) ||
      (laneOverlap(P, P.lane + 1) && this.letzter(R, P, P.lane + 1)));
    if (P.ende) this.warnt(P, WARN.dauer);
    P.blink = this.t < P.warn ? 2 : 0;
  }

  /**
   * Warnt c vor einem Stau (WARN)? Auf der Autobahn und auf der Rampe an ihrem Ende, nicht über Land und im Ort: Wer dort
   * hinter Mini Adam oder vor der Bezahlschranke hält, hält wie jeder im Verkehr.
   */
  warntHier(c) {
    // Am Rampenende können Spieler und Lkw bereits auf verschiedenen Abschnitten sein.
    if (!c.weg) return true;
    const sec = this.strasse?.abschnitt?.(c.s);
    return sec ? sec.kind === 'ramp' : this.dabei();
  }

  /** Ist c gerade der Letzte eines Staus (stauende)? */
  letzter(R, c, lane = c.lane) {
    const stau = c.speed < WARN.fliesst && !(c.change && !c.change.rueck) && this.stauVor(R, c, c.ende ? AUS.kriech : STAND_V, lane);
    if (!stau) return false;
    // Ist hinter dem bisherigen Letzten schon jemand angekommen, kann der Wagen dazwischen
    // noch zur Lücke aufschließen. Das Ende ist auch dann schon weiter hinten.
    for (let h = this.reihe(R, c, -1, lane); h; h = this.reihe(R, h, -1, lane)) {
      // Wer noch rollen muss und die Richtung anzeigt, kann die Warnung noch nicht übernehmen.
      if (h !== R.P && h.pflicht !== null && h.speed >= STAND_V) continue;
      if (!c.ende || h.speed < STAND_V || (h.speed < AUS.kriech && h.blink === 2)) return false;
    }
    return true;
  }

  /** Ist in der Schlange vor c einer langsamer als v? */
  stauVor(R, c, v, lane = c.lane) {
    for (let o = this.reihe(R, c, 1, lane); o; o = this.reihe(R, o, 1, lane)) if (o.speed < v) return true;
    return false;
  }

  /**
   * Der Nächste in derselben Schlange vor (seite 1) oder hinter c (−1) auf Spur lane, auch Mini Adam – sonst null: Sie
   * reißt ab, wo mehr als WARN.nah Meter frei sind (von Stoßstange zu Stoßstange) oder der Nächste mit WARN.fliesst
   * fährt. Wer hinauszieht, zählt hinten noch auf keiner Spur. Wer abbricht, kann die Warnung nur auf seiner
   * aktuellen Spur übernehmen, selbst wenn er noch in die andere hineinragt.
   */
  reihe(R, c, seite, lane = c.lane) {
    let wer = null;
    let nah = Infinity;
    for (let i = -1; i < R.cars.length; i++) {
      const o = i < 0 ? R.P : R.cars[i];
      const d = R.dir * seite * (o.s - c.s);
      if (d <= 0 || d >= nah || !laneOverlap(o, lane) || (seite < 0 && o.change && (!o.change.rueck || o.lane !== lane))) continue;
      nah = d;
      wer = o;
    }
    return wer && wer.speed < WARN.fliesst && nah - (wer.len + c.len) / 2 < WARN.nah ? wer : null;
  }

  /**
   * Das Netz unter dem Seil: Kollisionen der KI untereinander auflösen (sanft). Der Abstandsregler hält die Wagen
   * auseinander; nur wer einem Unachtsamen zu nah kommt, landet noch hier – der Hintere wird hinter den Vorderen
   * gesetzt und fährt höchstens so schnell wie der.
   * Auch wer von hinten auf seinen Vordermann (vor) aufläuft, der erst in seine Spur hineinragt (beim Hinüberziehen:
   * weniger als AUS.luft zwischen beiden, voraus), bleibt hinter ihm (auffahren). Zweite Durchsicht, 17.12.2026: Bis
   * dahin griff das Netz erst bei 0,2 m Überdeckung zur Seite. Reichte dem Hinteren die Bremse nicht, rutschte er neben
   * das Heck des Hinausziehenden; der wartete auf ihn (nebenan), er auf den – und kam der Vordere weder vor noch zurück
   * (dicht hinter dem stehenden Mini Adam), standen beide ineinander verhakt, bis Mini Adam weiterfuhr.
   */
  netz(R, reihe = null) {
    const cars = reihe || R.cars;
    const dir = R.dir;
    for (let i = 0; i < cars.length; i++) {
      const front = cars[i];
      for (let j = i + 1; j < cars.length; j++) {
        const back = cars[j];
        const quer = Math.abs(front.x - back.x) - (front.w + back.w) / 2;
        if (quer >= AUS.luft) continue;
        const ds = dir * (front.s - back.s);
        const minD = (front.len + back.len) / 2 + 0.5;
        if ((reihe ? ds : Math.abs(ds)) >= minD) continue;
        // Erst bei einem engen Paar eine Kopie von vorn nach hinten ordnen. So erreicht eine Korrektur im
        // selben Bild auch den letzten Hintermann. Die Reihenfolge für die nächste Fahrentscheidung bleibt.
        if (!reihe) return this.netz(R, [...cars].sort((a, b) => dir * (b.s - a.s)));
        if (quer > -0.2 && !this.auffahren(back, front, minD - ds)) continue;
        back.s = front.s - dir * minD;
        back.speed = Math.min(back.speed, front.speed);
      }
    }
  }

  /**
   * Läuft back gerade von hinten auf seinen Vordermann front auf, der seine Spur erst zum Teil versperrt (netz)?
   * zuNah: so viel fehlt an dem halben Meter, der zwischen beiden bleiben soll. Nur im Augenblick des Auflaufens (bis
   * 1 m: bei 60 Bildern je Sekunde ist das ein Unterschied von 60 m/s) – wer schon der Länge nach neben einem ist, der
   * zu ihm herüberzieht, ist nicht aufgefahren; den lässt der andere vorbei oder zieht zurück (wechseln).
   */
  auffahren(back, front, zuNah) {
    return back.vor === front && zuNah < 1;
  }

  /** Zieht o schon zur Seite hinüber (das Blinken ist vorbei, und er zieht nicht zurück)? Dann kommt er auch. */
  kommtHerueber(o) {
    const ch = o.change;
    return !!ch && ch.t >= ch.delay && !ch.rueck;
  }

  /**
   * Sitzt o mitten im Hinüberziehen fest und will zurück (festImWechsel)? Der kommt nicht mehr herüber: An ihm fährt
   * vorbei, wer neben ihm Platz hat (voraus). Sonst hielte, wer schräg hinter ihm selbst hinauszieht, bis der andere
   * drüben ist, und der könnte nicht zurück, solange er da steht (gebaute Lage „Wer mitten im Wechsel festsitzt“).
   */
  willZurueck(o) {
    return !!o.change && o.rueckWunsch > 0;
  }

  /**
   * Wen c vor sich hat (Ergebnis in der Zwischenablage, gilt bis zum nächsten Aufruf):
   * - lead, dLead: der Nächste voraus auf seiner Spur, auch Mini Adam (d: Mitte zu Mitte, höchstens so weit, wie ein
   *   Fahrer bei seinem Tempo vorausschaut). Zieht er gerade hinüber, ist es der Nächste auf der neuen Spur;
   * - alt, dAlt: dann außerdem der Nächste auf der alten, solange er seitlich noch nicht an ihm vorbei ist (vorbei).
   *   Zieht er zurück, ist es umgekehrt: lead ist wieder der Nächste auf der alten Spur, alt der auf der neuen, an dem
   *   er seitlich noch nicht vorbei ist (nochImWeg);
   * - weich, dWeich: der Nächste voraus, der auf seine Spur herüberblinkt, dorthin muss (pflicht) oder möchte (will),
   *   aber noch nicht zieht (höchstens REGEL.weich voraus);
   * - kommt, dKommt: der Nächste voraus, der schon herüberzieht (kommtHerueber) und noch nicht sein Vordermann ist –
   *   so weit er schaut, und auch von der Spur, die er selbst gerade verlässt: Zieht der dorthin, wohin er zieht, ist
   *   er drüben sein Vordermann. (Kommt einer auf die Spur, die er gerade verlässt: bis REGEL.weich.) Zweite
   *   Durchsicht, 17.12.2026: Bis dahin gab es nur den einen Nächsten (weich, 80 m).
   *   Stand näher einer, der nur hinüber möchte – für den bremst kein Schneller –, verdeckte er den, der dahinter
   *   schon hinauszog; und wer selbst gerade wechselte, sah den Vordermann seiner alten Spur nicht kommen. Beide Male
   *   bremste der Hintere erst, als der andere ihm im Weg war, und das Netz musste sie trennen (im Dauerlauf hinter
   *   dem stehenden Mini Adam viermal in knapp zehn Stunden, einmal mit 50 km/h Unterschied);
   * - links, dLinks: der Nächste voraus auf der Spur links neben ihm (für „rechts wird nicht überholt“; nicht Mini Adam).
   */
  voraus(R, c) {
    const V = _vor;
    const ch = c.change;
    const quer = ch && ch.t >= ch.delay;
    const l0 = quer ? ch.from : c.lane;
    const l1 = quer ? ch.to : c.lane;
    const hinaus = quer && !ch.rueck;
    // (hin: die Spur, auf die er gerade fährt – beim Hinüberziehen die neue, beim Zurückziehen wieder die alte; weg: die
    // andere, die er dabei verlässt)
    const hin = hinaus ? l1 : l0;
    const weg = hinaus ? l0 : l1;
    const lL = !ch && c.lane >= 1 && c.lane <= 3 ? c.lane - 1 : -1;
    const sicht = sichtweite(c.speed);
    const dir = R.dir;
    V.lead = V.alt = V.weich = V.kommt = V.links = null;
    V.dLead = V.dAlt = V.dKommt = V.dLinks = sicht;
    V.dWeich = REGEL.weich;
    const sehen = (o, d) => {
      const h = halbeSpurbreite(o, c);
      if (laneOverlap(o, hin, h)) {
        // (wer dort noch neben ihm fährt, ist nicht sein Vordermann: Für den wartet er mit dem Hinüberziehen oder
        // zieht zurück, und beim Zurückziehen hält er seitlich Abstand von ihm, wechseln – erst wenn sich beide
        // seitlich überdecken, bremst er)
        if (quer && d < (o.len + c.len) / 2 + REGEL.neben && Math.abs(o.x - c.x) >= (o.w + c.w) / 2 && !laneOverlap(o, weg)) return true;
        // (und wer beim Wechseln erst in seine Spur hineinragt oder sie fast verlassen hat, ohne ihm im Weg zu sein,
        // auch nicht: An dem kommt er vorbei – sonst wartete er neben einem, der seinerseits auf ihn wartet)
        // Die zusätzliche Breite kann die Luft aufbrauchen. Sie noch einmal
        // aufzuschlagen hält auch den an, der vor dem Rückzug Platz machen muss.
        if (!quer && o.change && Math.abs(o.x - c.x) >= Math.max(o.w / 2 + AUS.luft, h) + c.w / 2) return false;
        if (d < V.dLead) {
          V.lead = o;
          V.dLead = d;
        }
        return true;
      }
      if (!quer || !laneOverlap(o, weg)) return false;
      if (d < V.dAlt && (hinaus ? Math.abs(o.x - c.x) < (o.w + c.w) / 2 + AUS.luft : this.nochImWeg(c, o, d))) {
        V.alt = o;
        V.dAlt = d;
      }
      return true;
    };
    for (const o of R.cars) {
      if (o === c) continue;
      const d = dir * (o.s - c.s);
      if (d <= 0 || d >= sicht) continue;
      const och = o.change;
      const zu = och ? och.to : (o.pflicht ?? o.will);
      const zuIhm = (zu === l0 || zu === l1) && !this.willZurueck(o);
      const kommt = zuIhm && this.kommtHerueber(o);
      // (zieht er selbst hinaus und der andere kommt auf die Spur, die er verlässt, zählt der nur von nah: Bis der
      // weiter vorn drüben ist, ist er selbst dort weg)
      if (kommt && d < V.dKommt && (!hinaus || zu === l1 || d < REGEL.weich)) {
        V.kommt = o;
        V.dKommt = d;
      }
      if (sehen(o, d)) continue;
      if (zuIhm && !kommt && d < V.dWeich) {
        V.weich = o;
        V.dWeich = d;
      }
      if (lL >= 0 && d < V.dLinks && laneOverlap(o, lL)) {
        V.links = o;
        V.dLinks = d;
      }
    }
    const P = this.spielerFuer(R, c);
    const d = dir * (P.s - c.s);
    if (d > 0 && d < sicht) sehen(P, d);
    return V;
  }

  /**
   * Was sich einer höchstens an Beschleunigung erlaubt, solange er beim Hinüberziehen auf einen neben sich wartet
   * (change.wartet; v: sein Tempo): Er hält an und bleibt stehen, bis neben ihm frei ist. Bis zum 17.12.2026 hielt
   * er nur, solange er noch neben dem Vordermann seiner alten Spur war, und rollte sonst weiter. Hinter einem
   * Hindernis quer über beiden Spuren rollte er so bis an Mini Adam heran, und der Platz für den Rest seines Wechsels
   * war weg – zur Seite kommt er ja nur, so weit er rollt. Und war vor ihm frei, wurde er beim Warten schneller als
   * im Kriechen: Der Unachtsame und wer nicht anders kann schaut dann nicht mehr zur Seite und zog in den hinein, auf
   * den er eben noch gewartet hatte (Zweite Durchsicht, 17.12.2026; damals behoben mit „wer wartet, schaut weiter“,
   * das es so nicht mehr braucht).
   */
  warteBremse(v) {
    return -0.5 - v / 0.4;
  }

  /**
   * Zieht c zurück: Ist ihm o, der vor ihm auf der Spur fährt, die er gerade wieder verlässt, noch im Weg (d: Mitte
   * zu Mitte)? Nur, solange er seitlich nicht an ihm vorbei ist – mit AUS.luft dazwischen wie beim Vorbeiziehen
   * (vorbei) –, und wer der Länge nach schon neben ihm fährt (bis REGEL.neben vor seinem Bug), erst, wenn sich beide
   * seitlich überdecken: Von dem zieht er ja gerade weg. Bis zum 17.12.2026 zählten beim Zurückziehen beide Spuren
   * wie eine, und sein Vordermann war der Nächste von beiden: Wer drüben an einem Zurückziehenden vorbeifuhr, war
   * das, sobald seine Mitte vor dessen Mitte lag – mit einem Abstand unter null. Der Zurückziehende bremste mit
   * aller Kraft (in der gebauten Lage ein Lkw aus 30 km/h bis zum Stand, für jeden einer Kette von neuem), und
   * solange drüben einer näher war, sah er den Langsamen auf seiner eigenen Spur nicht.
   */
  nochImWeg(c, o, d) {
    const quer = Math.abs(o.x - c.x) - (o.w + c.w) / 2;
    return quer < (d < (o.len + c.len) / 2 + REGEL.neben ? 0 : AUS.luft);
  }

  /**
   * Längs: die Beschleunigung von c in diesem Bild – Abstandsregler hinter dem Vordermann (fahrer.js), Rücksicht auf
   * den, der herüberblinkt, „rechts wird nicht überholt“, sanftes Bremsen vor Kurven und Halt vor einer Sperrung.
   */
  laengs(R, c, dt) {
    const f = c.f;
    const v = c.speed;
    const ours = R.ours;
    // Wunschtempo: bei Nässe weniger; vor Kurven, am Berg, vor dem Ende der Autobahn und in der Baustelle gedeckelt
    let vc = curveSpeed(c, c.s - this.sPlayer, R.dir);
    if (c.weg) vc = Math.min(vc, this.wegTempo(c));
    else {
      if (ours && this.end) vc = Math.min(vc, endSpeed(c, this.end));
      if (ours && this.work) vc = Math.min(vc, workSpeed(c, this.work));
    }
    // (und wer im Kriechen scharf eingelenkt hinauszieht, wird dabei nicht schneller, als er so lenken kann – erst
    // drüben gibt er Gas. So zählt bis dahin der Weg: Nach kriechWeg Metern ist er drüben, auch wenn vor ihm einer steht)
    const eng = c.change && c.change.eng ? kriechWeg(c, c.change.dur) / c.change.dur : Infinity;
    // Gibt er nach dem Ruf Gas, muss die bezahlte Runde noch aufholen können. Bei Regen
    // wird auch ihr Mehrtempo kleiner. Kurven, Sperren und die Abstände gelten weiter.
    let wunsch = this.beiNaesse(c.v0, c.truck);
    // Fährt Adam bei einem begonnenen Wechsel ganz dicht hinterher, fehlen bei
    // gleichem Tempo dauerhaft Zentimeter zum Lenken. Wenn vorn Platz ist,
    // sanft eine Lücke öffnen. Kurven, Sperren und die Abstände gelten weiter.
    if (ours && c.change?.k > 0 && v > AUS.kriech && Math.abs(v - R.P.speed) < KMH) {
      const luft = c.s + (v - c.vz) * dt - R.P.s - (c.len + R.P.len) / 2;
      if (luft >= 0 && luft < 0.15 && Math.abs(c.x - R.P.x) < (c.w + R.P.w) / 2) {
        wunsch = Math.min(wunsch + 0.5 * KMH, vmaxVon(c.kind));
      }
    }
    if (c.ehrenrunde && c.sirens) wunsch = Math.max(wunsch, R.P.speed + this.beiNaesse(POLICE_GAIN, false));
    const v0 = Math.min(wunsch, vc, eng, c.weg ? this.zurueckfallen(c) : Infinity);
    c.vZiel = v0;
    const Tn = this.Tn;
    const V = this.voraus(R, c);
    const lead = V.lead;
    let bNot = FAHRER.bNot;
    let acc;
    if (lead) {
      // (hinter einem, der steht oder kaum rollt, so viel mehr Abstand, dass er noch ausscheren könnte: AUS – außer
      // beim Hinüberziehen selbst: Da rollt er bis auf seinen Abstand im Stand heran, sonst käme er hinter einem
      // Stehenden nicht zur Seite)
      // (auf unserer Straße schert niemand aus)
      const raum = c.weg || (c.change && c.change.t >= c.change.delay) ? 0 : this.ausscherRaum(c, lead);
      const gap = V.dLead - (lead.len + c.len) / 2 - raum;
      // ein neuer Vordermann, näher als gewünscht (jemand scherte ein, oder er selbst wechselte): den Abstand erst
      // einmal hinnehmen und sich dann zurückfallen lassen, statt in die Bremse zu steigen (FAHRER.entspannen)
      if (lead !== c.vor) {
        const tJetzt = (gap - f.s0) / Math.max(v, 5);
        if (tJetzt < c.T) c.T = Math.max(FAHRER.knapp * f.T, tJetzt);
      }
      const draengt = c.behavior === 'draengler' && c.kind === 'sport' && lead.isPlayer && !c.free;
      // Die Sportbremse fällt nach 30 s weg. Um die Differenz der Anhaltezeiten vorher
      // lässt er sich auf einen üblichen Zeitabstand zurückfallen, ohne Adams Spur zu verlassen.
      const rolltAus = draengt && c.elefantUntil - this.t <= v * (1 / FAHRER.bNot - 1 / DRANG.bNot);
      // Ist Adam nach dem Platzmachen wieder vor ihm, fährt er mit der normalen Bremse.
      const zurueck = c.behavior === 'draengler' && c.free && lead.isPlayer;
      if ((rolltAus || zurueck) && c.TSonst !== undefined) c.T = Math.max(c.TSonst, 1.2);
      acc = beschleunigung(f, v, v0, gap, lead.speed, lead.acc || 0, c.T * Tn);
      // (und steht vor dem Stehenden Mini Adam, hält er auch zu ihm den Platz, den er selbst hinter ihm braucht:
      // hinterDemHindernis)
      // Auch ein noch fahrender Vordermann kann dem stark bremsenden Spieler ausweichen.
      const verdeckt = !c.weg && !c.change && R.P.s > lead.s && (R.P.acc < -FAHRER.sicher ||
        (R.P.speed < STAND_V && lead.change && R.P.s - c.s < (R.P.len + c.len) / 2 + f.s0 + v / 6 + v * v / (2 * FAHRER.bNot))) &&
        Math.abs(R.P.x - c.x) < (R.P.w + c.w) / 2;
      if (ours && (raum > 0 || verdeckt)) acc = Math.min(acc, this.hinterDemHindernis(R, c, V, v0));
      // (und will der Stehende vor ihm zurücksetzen, oder tut er es gerade, lässt er ihm den Weg dafür: Er hält um so
      // viel früher – rueckWunsch, ZURUECK. Dafür bremst er nie mehr als bequem; reicht das nicht, macht er im Stand
      // Platz, platzMachen)
      const zur = this.rueckRaum(lead);
      if (zur > 0) acc = Math.min(acc, Math.max(beschleunigung(f, v, v0, gap - zur, 0, 0, c.T * Tn), -f.b));
      if (zurueck && v > 0) {
        const platz = gap - f.s0 + bremswegAdam(lead.speed) - (v * v) / (2 * FAHRER.bNot);
        if (platz < 0) acc = Math.min(acc, DRANG.reserve * platz);
      }
      // Muss Adam kräftig bremsen, auch bei normaler Fahrt den Bremsweg sichern (#541).
      // spieler() glättet die gemessene Verzögerung über eine Sechstelsekunde.
      if (!draengt && lead.isPlayer && lead.acc < -f.b && v > 0) {
        const platz = Math.max(0.1, gap - f.s0 + bremswegAdam(lead.speed));
        const strecke = v * v / (2 * FAHRER.bNot);
        if (platz < strecke + v / 6) acc = Math.min(acc, Math.max(lead.acc, -v * v / (2 * platz)));
      }
      // Der Drängler will zehn Meter hinter Adam bleiben. Auch beim Anlauf muss er eine Vollbremsung
      // mitmachen können, sonst setzt ihn der Auffahrschutz im Spiegel sichtbar zurück (#541).
      if (draengt) {
        const zu = v - lead.speed;
        const rest = gap - DRANG.abstand;
        const drang = clamp(0.35 * rest - 1.25 * zu, -DRANG.b, 3);
        if (lead.acc < -1 || (zu > 0 && zu * zu > 2 * DRANG.b * (gap - f.s0))) {
          // Löst Adam die Bremse im Rollen, muss der Drängler den Tempounterschied noch vor dem
          // Standabstand abbauen können. Sonst braucht er die Notbremse weiter.
          bNot = DRANG.bNot;
          acc = Math.min(acc, drang);
        } else {
          // Von der Lücke bleibt nach dem Anhalten die Differenz der Bremswege abzuziehen.
          // Bremst er mit bNot * zu / v, verkürzt sich sein Bremsweg so schnell, wie er aufholt.
          const platz = rest + bremswegAdam(lead.speed) - (v * v) / (2 * DRANG.bNot);
          acc = Math.min(rolltAus ? Math.max(-f.b, acc) : Infinity, drang, Math.max(-DRANG.b, 0.35 * platz - (DRANG.bNot * zu) / Math.max(1, v)));
        }
      }
    } else acc = freieFahrt(f, v, v0);
    c.vor = lead;
    if (c.T < f.T) c.T = Math.min(f.T, c.T + (dt * f.T * (1 - FAHRER.knapp)) / FAHRER.entspannen);
    // Wer nach dem Drängeln mehr Abstand als gewöhnlich hält, holt ihn ebenso allmählich auf.
    else if (c.T > f.T && c.TSonst === undefined) c.T = Math.max(f.T, c.T - (dt * f.T * (1 - FAHRER.knapp)) / FAHRER.entspannen);
    // Wer hinter einem Stehenden steht und hinauswill – er blinkt dorthin und wartet auf seine Lücke –, rückt nicht
    // weiter auf: Den Platz vor sich braucht er zum Ausscheren. Und wer dafür zurücksetzt, gibt kein Gas.
    if (lead && v < STAND_V && lead.speed < STAND_V && (c.will !== null || (c.change && c.change.t < c.change.delay))) acc = Math.min(acc, 0);
    if (c.zurueck > 0 || c.vz > 0) acc = Math.min(acc, -2);
    // (und wer hinter einem Hindernis zurückgesetzt hat, bleibt dort, solange es steht – auch wenn er gerade nicht
    // blinkt, weil sein Vordermann jetzt selbst hinauswill und er ihm den Vortritt lässt: Sonst rückte er wieder auf
    // und begänne von vorn, haeltPlatz)
    if (c.platzFuer) {
      if (lead !== c.platzFuer || lead.speed >= STAND_V || c.change) c.platzFuer = null;
      else if (v < STAND_V && this.haeltPlatz(c, lead)) acc = Math.min(acc, 0);
    }
    // beim Hinüberziehen: am Vordermann der alten Spur seitlich vorbei sein, bevor er ihn erreicht (im Kriechen
    // dafür so scharf einlenken, wie der Platz es verlangt) – und stehen bleiben, solange er drüben jemanden
    // vorbeilassen muss (wechseln)
    const zieht = c.change && c.change.t >= c.change.delay;
    if (zieht) this.einlenken(c, V);
    if (zieht && c.change.wartet) acc = Math.min(acc, this.warteBremse(v));
    if (V.alt) {
      const o = V.alt;
      const gap = V.dAlt - (o.len + c.len) / 2;
      if (!c.change.rueck && !c.change.wartet) acc = Math.min(acc, this.vorbei(c, o, gap));
      // Beim Zurückziehen folgt er dem Wagen neben sich, bis er an ihm vorbei ist.
      // Bremst Adam auf der alten Spur, bremst er innerhalb seines Wunschabstands mit.
      // Bei mehr Platz reicht die Grenze aus vorbei, bis er seitlich an Adam vorbei ist.
      const folgen = c.change.rueck ? !c.change.wartet : o.isPlayer && o.acc < -1 && gap <= f.s0 + v * c.T * Tn;
      if (folgen) acc = Math.min(acc, beschleunigung(f, v, v0, gap, o.speed, o.acc || 0, c.T * Tn));
    }
    if (zieht) this.festImWechsel(R, c, V);

    // jemand blinkt herüber, muss einfädeln oder sitzt fest: Gas weg, bevor er da ist (nie mehr als bequem – noch ist
    // er nicht drüben); für den, der einfädeln muss oder festsitzt, eine Lücke aufmachen (Reißverschluss). Je schneller
    // er selbst gegenüber dem anderen ist, desto weniger (REGEL.fremd).
    // Unachtsame merken von alldem nichts, bis er vor ihnen ist.
    const w = V.weich;
    let wartet = false;
    // In einer kriechenden Kolonne passt der lange Auflieger erst zwischen zwei Autos,
    // wenn der hintere schon Platz lässt, solange der vordere noch daneben rollt.
    const anDerAuffahrt = w && w.auf !== null && w.pflicht === 3 && !w.change && w.truck && w.steht > REGEL.warten &&
      c.lane === 3 && !c.change && v < AUS.kriech && lead && !lead.change && V.dWeich - V.dLead < (w.len + lead.len) / 2 + REGEL.neben;
    if (w && (V.dWeich < V.dLead || anDerAuffahrt) && !c.careless) {
      const gap = V.dWeich - (w.len + c.len) / 2;
      const grenze = f.b * (1 - smoothstep(REGEL.fremd[0], REGEL.fremd[1], v - w.speed));
      const muss = (w.pflicht !== null || w.will !== null) && !w.change;
      // Im Stand kann niemand zurücksetzen: Steht er schon zu dicht hinter dem, der herüber will (der braucht hinter
      // sich FAHRER.luecke.stand), oder hat der die Lücke nach REGEL.warten Sekunden nicht genommen, fährt er weiter –
      // der Nächste lässt ihn hinein. Sonst warteten beide für immer aufeinander.
      const stehen = muss && v < 1 && w.speed < 1;
      if (gap > (stehen ? FAHRER.luecke.stand + 1 : REGEL.neben) && grenze > 0 && !(muss && this.t < c.sturBis)) {
        const a = muss
          ? beschleunigung(f, v, v0, Math.max(0.1, gap - REGEL.platz), w.speed, w.acc || 0, c.T * REGEL.luecke * Tn)
          : beschleunigung(f, v, v0, gap, w.speed, w.acc || 0, clamp((gap - f.s0) / Math.max(v, 5), FAHRER.knapp * f.T, c.T) * Tn);
        // (die Grenze deckelt nur, was er für den anderen tut – nie, was sein eigener Vordermann verlangt. Zweiter
        // Blick, 17.12.2026: Bis dahin ersetzte sie auch das; wer neben einem Blinkenden auf ein Stauende zufuhr,
        // bremste dafür zu spät und dann mit allem, was die Bremse hergab)
        const fuerIhn = Math.max(a, -grenze);
        if (fuerIhn < acc) {
          acc = fuerIhn;
          // (die Geduld läuft erst, wenn die Lücke da ist: Solange sein eigener Vordermann noch neben dem Wartenden
          // steht, kann der nicht hinein – bis zum Zweiten Blick am 17.12.2026 war sie dann oft gerade abgelaufen,
          // wenn der Platz frei wurde, und er rückte selbst auf)
          wartet = stehen && (!lead || V.dLead - V.dWeich > (lead.len + w.len) / 2 + FAHRER.luecke.stand);
        }
      }
    }
    if (wartet) {
      c.laesst += dt;
      if (c.laesst > REGEL.warten) {
        c.laesst = 0;
        c.sturBis = this.t + REGEL.warten;
      }
    } else if (c.laesst > 0) c.laesst = Math.max(0, c.laesst - dt);
    // Zieht einer schon herüber, kommt er auch: Hinter ihm bremst jeder Achtsame, so viel es braucht – bis zu dem,
    // womit der andere bei seinem Schulterblick gerechnet hat (FAHRER.sicher mit der Nachsicht REGEL.blick, passt; bis
    // zum Zweiten Blick am 17.12.2026 ohne die Nachsicht: Der eine rechnete mit 5,3 m/s², der andere bremste höchstens
    // mit 4, und das Netz musste sie trennen). Wer der Länge nach schon neben ihm ist, bremst nicht: Auf den wartet
    // der andere (wechseln).
    const k = V.kommt;
    if (k && V.dKommt < V.dLead && !c.careless) {
      const gap = V.dKommt - (k.len + c.len) / 2;
      if (gap > REGEL.neben) {
        const a = beschleunigung(f, v, v0, gap, k.speed, k.acc || 0, clamp((gap - f.s0) / Math.max(v, 5), FAHRER.knapp * f.T, c.T) * Tn);
        acc = Math.min(acc, Math.max(a, -FAHRER.sicher / REGEL.blick));
      }
    }

    // rechts wird nicht überholt: hinter dem bleiben, der links neben seiner Spur vor ihm fährt (schräg versetzt, mit
    // kürzerem Abstand) – bis die Geduld ausgeht (dann zieht er für eine Weile doch vorbei, wie auf jeder Autobahn)
    let gebunden = false;
    const li = V.links;
    if (li && this.regelGilt(R, c)) {
      const a = this.nichtRechtsVorbei(c, acc, li, V.dLinks - (li.len + c.len) / 2);
      if (a < acc) {
        gebunden = a < acc - 0.3 && v < v0 - 2;
        acc = a;
      }
    }
    if (gebunden) {
      c.warte += dt;
      if (c.warte > f.geduld) {
        c.warte = 0;
        c.frei = this.t + REGEL.frei;
      }
    } else if (c.warte > 0) c.warte = Math.max(0, c.warte - dt * 0.5);

    // vor einer Kurve (und vor dem Ende der Autobahn) sichtbar (mit Bremslicht), aber sanft abbremsen
    c.kurve = false;
    if (v > vc + 0.4) {
      const a = -Math.min(c.truck ? 1.4 : 2.2, 0.5 + (v - vc) * 0.5);
      if (a < acc) {
        acc = a;
        c.kurve = true;
      }
    }
    if (c.change?.fruehBremsen) acc = Math.min(acc, -1.2);
    if (c.closed) acc = Math.min(acc, -4);
    // vor der geschlossenen Bezahlschranke warten wie hinter einem Stehenden (wer schon darunter ist, fährt durch)
    if (c.weg && this.strasse) {
      const luft = this.strasse.schranke(c.s, WEG.schranke) - c.len / 2;
      if (luft > 0 && luft < Infinity) acc = Math.min(acc, beschleunigung(f, v, v0, luft, 0, 0, f.T * Tn));
      // Nicht mit vorziehen, wenn Mini Adam gleich rückwärts in die Lücke fährt. Wer schon
      // näher steht, wartet dort. Für den zusätzlichen Platz höchstens mit FAHRER.sicher bremsen.
      if (c.s < this.P.s) {
        const halt = this.strasse.rangierHalt(this.P);
        if (halt) {
          const frei = halt.s - c.s - c.len / 2;
          acc = Math.min(acc, Math.max(-FAHRER.sicher, beschleunigung(f, v, v0, frei, halt.speed, 0, f.T * Tn)));
        }
      }
    }
    // (angehalten von der Polizei: game.js arrest)
    if (c.halt) acc = Math.min(acc, -6);
    return clamp(acc, -bNot, Math.max(f.a, 3));
  }

  /**
   * Wer mitten im Hinüberziehen stehen geblieben ist und nicht weiterkommt – vor ihm hat einer gehalten, und auch mit
   * vollem Einschlag reicht der Platz nicht mehr –, setzt auf seinem Weg zurück, wenn hinter ihm frei ist (ZURUECK).
   * Wie weit: Auf dem schrägen Stück gibt er zur Seite wieder her, was er vor dem Bug gewinnt – Platz gewinnt er erst,
   * wenn er wieder gerade in seiner Spur steht. Also den ganzen Weg zurück und von dort noch so weit, wie ihm fehlt. (In
   * der ersten Fassung setzte er nur um das Fehlende zurück, stand danach vor demselben Mangel und begann von vorn: einen
   * Meter, Halt, noch einen – gebaute Lage „Niemand verhakt sich“.)
   * Steht hinter ihm einer zu dicht, zeigt er es wie jeder andere, und der macht ihm Platz (rueckWunsch, platzMachen).
   * Bis zum 22.12.2026 blieb er dann stumm schräg stehen, bis der vor ihm weiterfuhr. Der wartete womöglich auf ihn: Im
   * Labor (Lage „quer“, Verschiebung 5, Keim 4) brauchte ein Sattelzug hinter dem quer stehenden Mini Adam noch vier
   * Meter nach hinten, und dort hing ein Transporter schräg an seinem Heck. Beide standen bis zum Ende des Laufs, 365 s,
   * und drei weitere hinter ihnen; mit Keim 22 waren so nach vier Minuten alle vier Spuren zu.
   */
  festImWechsel(R, c, V) {
    c.rueckWunsch = 0;
    if (c.steht <= AUS.stand || c.zurueck > 0 || c.vz > 0 || c.change.wartet || c.change.rueck || c.halt) return;
    const fehlt = this.wechselFehlt(c, V);
    if (fehlt <= 0) {
      // Nur der Vordermann auf der Zielspur braucht mehr Platz. Für ihn zählt c schon als Hintermann
      // (umfeld), auch wenn er noch kaum hinübergezogen ist. Solange er nicht hilft, warten beide aufeinander.
      const o = V.lead;
      if (o?.rueckWunsch > 0) this.platzMachen(R, c, { vor: o, gVor: V.dLead - (o.len + c.len) / 2 });
      return;
    }
    const um = c.change.k * kriechWeg(c, c.change.dur) + fehlt + ZURUECK.mehr;
    if (this.zuruecksetzbar(R, c, um)) c.zurueck = um;
    else if (this.rueckweg(R, c, um)) c.rueckWunsch = um;
  }

  /**
   * Was sich c an Beschleunigung erlaubt, wenn der Vordermann den bremsenden oder stehenden Mini Adam verdeckt (V: voraus, v0: sein
   * Wunschtempo): Er hält auch zu Mini Adam den Platz, den er selbst hinter ihm zum Ausscheren braucht (ausscherRaum)
   * – der Vordermann fährt gleich um ihn herum, und dann ist Mini Adam sein Hindernis. Das trifft den Sattelzug hinter
   * einem Pkw: Hinter dem hält er mit 8,9 m, hinter dem quer stehenden Mini Adam braucht er 31,6 m, und der Pkw
   * dazwischen nimmt davon keine 20 weg. Bis zum 17.12.2026 hielt jeder nur hinter seinem Vordermann. Solange ein
   * Stehender im Stand zur Seite rangieren durfte, fiel das nicht auf; seit zur Seite nur kommt, wer rollt, stand so
   * ein Sattelzug nach dem Pkw zu dicht, musste zurücksetzen und konnte es nicht, weil hinter ihm der Nächste
   * aufgerückt war – im Labor (Lage „quer“) bis zu 213 s, bis sich die Schlange von hinten her gelöst hatte.
   */
  hinterDemHindernis(R, c, V, v0) {
    const P = R.P;
    const d = R.dir * (P.s - c.s);
    if (P === V.lead || d <= V.dLead || d >= sichtweite(c.speed) || !laneOverlap(P, c.lane)) return Infinity;
    return beschleunigung(c.f, c.speed, v0, d - (P.len + c.len) / 2 - this.ausscherRaum(c, P), P.speed, P.acc < -FAHRER.sicher ? P.acc : 0, c.T * this.Tn);
  }

  /**
   * So viel mehr Abstand als sonst (m) hält c hinter dem Vordermann o (auf Spur lane): hinter einem Stehenden genug, um
   * noch ausscheren zu können (AUS: der Anteil frei seines Wechsels im Kriechen und rest vor dem Bug) – der Pkw 5,8 m
   * von Stoßstange zu Stoßstange. Rollt der Vordermann mit AUS.kriech, nichts mehr.
   * Hinter Mini Adam so viel, wie c mit seiner Länge wirklich braucht (ausscherBedarf, zur günstigeren Seite, auf die
   * er darf), und AUS.spiel dazu – beim Anhalten kommt ein Sattelzug dem Vordermann bis zu einem Dreiviertelmeter
   * näher als geplant (gemessen im Labor, Lage „steht“): hinter Mini Adam mitten auf einer Spur der Sattelzug 16,4 m,
   * für den Pkw bleibt es bei 5,8 m; steht Mini Adam quer über zwei Spuren, auf der äußeren der Pkw 11,5 m und der
   * Sattelzug 31,6 m (zwei Schritte um ihn herum). Mini Adam ist der Einzige, der beliebig lange steht – hinter einem
   * Wagen des Verkehrs, der gleich weiterfährt, bleibt es für alle beim knappen Maß (der Sattelzug 8,9 m; herauskäme
   * er damit nicht, er wartet dort aber auch nicht lange).
   */
  ausscherRaum(c, o, lane = c.lane) {
    const vl = o.speed;
    if (vl >= AUS.kriech) return 0;
    const t = c.truck ? 1 : 0;
    let weg = AUS.frei * AUS.dauer[t] * AUS.kriech;
    if (o.isPlayer) {
      const min = this.linkesteUm(c, o);
      let bedarf = Infinity;
      for (let to = lane - 1; to <= lane + 1; to += 2) {
        if (to >= min && to <= 3 && !(this.work && this.workClosed(to, c.s, WORK.look))) bedarf = Math.min(bedarf, this.ausscherBedarf(c, o, lane, to));
      }
      if (bedarf < Infinity) weg = Math.max(weg, bedarf - AUS.rest + AUS.spiel);
    }
    return Math.max(0, weg + AUS.rest - c.f.s0) * (1 - Math.max(0, vl) / AUS.kriech);
  }

  /**
   * So viele Meter (Stoßstange zu Stoßstange) braucht c hinter dem stehenden o, um von Spur from auf die Spur to
   * hinauszurollen – zur Seite kommt nur, wer rollt (AUS): So scharf eingelenkt, wie er kann (kriechWeg beim kürzesten
   * Wechsel), muss er seitlich an o vorbei sein (freiBei), bevor er mit AUS.rest vor dem Bug bei ihm ist. Versperrt o
   * auch die Spur to (Mini Adam quer über beiden), bleibt c drüben hinter ihm: Dann braucht er den Weg eines ganzen
   * Wechsels und danach noch den Platz für den nächsten Schritt um ihn herum (mindestens seinen Abstand im Stand).
   */
  ausscherBedarf(c, o, from, to) {
    const scharf = kriechWeg(c, DAUER[c.truck ? 1 : 0][0]);
    if (!laneOverlap(o, to)) return this.freiBei(c, o, from, to) * scharf + AUS.rest;
    const weiter = 2 * to - from;
    // (AUS.rest mehr als sein Abstand im Stand: Bis auf den letzten Zentimeter rollt keiner heran)
    const steht = c.f.s0 + AUS.rest;
    return scharf + (weiter >= 0 && weiter <= 3 && !laneOverlap(o, weiter) ? Math.max(steht, this.freiBei(c, o, to, weiter) * scharf + AUS.rest) : steht);
  }

  /**
   * Wie viele Meter Platz fehlen c hinter seinem Vordermann (Umfeld hier), um auf die Spur to auszuscheren? 0: keiner.
   * Solange einer von beiden rollt, zählt die Zeit: Bis c seitlich an ihm vorbei ist (der Anteil AUS.frei seines
   * Wechsels), darf er ihn nicht erreicht haben – sonst Infinity (dann hilft nur Abwarten). Steht der Vordermann oder
   * kriecht er nur (unter AUS.kriech: Er kann jeden Augenblick halten), zählt außerdem der Weg, und zwar genau
   * (ausscherBedarf) – bis zum 17.12.2026 nur die Zeit: Ein Sattelzug zog hinter einem Kriechenden mit 8 m Platz hinaus,
   * der hielt, und er blieb schräg über zwei Spuren hängen.
   */
  ausscherFehlt(R, c, to, hier = this.umfeld(R, c, c.lane, _uH)) {
    hier = this.dortVorn(R, c, hier);
    const o = hier.vor;
    if (!o) return 0;
    if (c.speed >= STAND_V || o.speed >= STAND_V) {
      const dauer = AUS.dauer[c.truck ? 1 : 0];
      const vKriech = kriechWeg(c, dauer) / dauer;
      if (hier.gVor - AUS.rest < AUS.frei * dauer * Math.max(0, Math.max(vKriech, c.speed) - Math.max(0, o.speed))) return Infinity;
      if (o.speed >= AUS.kriech) return 0;
    }
    return Math.max(0, this.ausscherBedarf(c, o, c.lane, to) - hier.gVor);
  }

  /**
   * Das Umfeld von c auf seiner Spur (hier) mit dem, der wirklich vor ihm auf ihr ist: Wer erst herüber will und noch
   * daneben steht, zählt für alle, die ihm Platz lassen (umfeld) – aber hinter ihm schert niemand aus, und um ihn
   * herum muss keiner. Im Labor hing ein Pkw mit einem Achtel seines Wechsels neben einem Lkw, auf den er wartete;
   * der Lkw stand hinter dem quer stehenden Mini Adam, hielt aber den Pkw für sein Hindernis und durfte darum nicht
   * um Mini Adam herum (linkeste) – beide standen, bis Mini Adam weiterfuhr.
   */
  dortVorn(R, c, hier) {
    const o = hier.vor;
    return o && !o.isPlayer && !laneOverlap(o, c.lane) ? this.umfeld(R, c, c.lane, _uW, true) : hier;
  }

  /**
   * Käme c drüben auf der Spur to ganz hinüber (dort: das Umfeld dort, hier: das auf der eigenen Spur)? Steht dort
   * ein anderer als sein Vordermann vor ihm, muss er hinter dem den Weg eines ganzen Wechsels rollen können, so scharf
   * eingelenkt, wie er kann – sonst bliebe er schräg zwischen beiden hängen. (Rollt der andere, kommt er mit.)
   */
  druebenFrei(R, c, to, hier, dort = this.umfeld(R, c, to, _uD)) {
    const o = dort.vor;
    return !o || o === hier.vor || o.speed >= STAND_V || dort.gVor >= kriechWeg(c, DAUER[c.truck ? 1 : 0][0]) + c.f.s0 + AUS.rest;
  }

  /**
   * Hat c genug Platz, um auf die Spur to auszuscheren – hinter seinem Vordermann (ausscherFehlt) und drüben
   * (druebenFrei)? Wenn nicht, zieht er nicht hinaus. Bis zum 17.12.2026 rangierte, wer länger als zwei Sekunden
   * stand, auch ohne Platz hinaus: seitwärts, ohne zu rollen.
   */
  ausscherbar(R, c, to, hier = this.umfeld(R, c, c.lane, _uH), dort = undefined) {
    return this.ausscherFehlt(R, c, to, hier) <= 0 && this.druebenFrei(R, c, to, hier, dort);
  }

  /** Steht o so, dass sich Zurücksetzen lohnt (ZURUECK.geduld): Mini Adam, oder einer, der schon lange steht? */
  stehtFest(o) {
    return !!o && o.speed < STAND_V && (o.isPlayer || o.steht > ZURUECK.geduld);
  }

  /**
   * Kann c um Meter zurücksetzen (ZURUECK)? Höchstens ZURUECK.weit, nicht vor den Anfang der Autobahn, und
   * nur, wenn hinter ihm frei ist – auf seiner Spur und, steht er mitten im Wechsel schräg über zweien, auf beiden.
   */
  zuruecksetzbar(R, c, um) {
    if (!this.rueckweg(R, c, um)) return false;
    const ch = c.change;
    if (ch && ch.t >= ch.delay) {
      // Rückwärts rollt er auf die Ausgangsspur zurück. Dort schon vor dem Einschwenken nach hinten
      // sehen. Ist die Mitte eines Vorbeifahrenden gerade vorbei, kann sein Heck noch neben ihm sein.
      // Wie beim Zurücklenken zählt nur ein Hindernis auf der Seite, zu der er sich bewegt.
      const alt = this.umfeld(R, c, ch.from, _uH);
      if (!this.hintenFrei(alt, um)) return false;
      if (alt.gVor < 0) {
        // Beim Zurückrollen ist sein Bug nach -gVor Metern wieder frei. Bis dahin kommt er
        // höchstens um diesen Bruchteil seines Spurwechsels zurück (querTempo).
        const bis = this.zurueckBis(R, c, 0);
        if (bis > 0 && ch.k + alt.gVor / kriechWeg(c, ch.dur) <= bis) return false;
      }
      if (c.lane !== ch.to && !laneOverlap(c, ch.to)) return true;
      return this.hintenFrei(this.umfeld(R, c, ch.to, _uD), um);
    }
    return this.hintenFrei(this.umfeld(R, c, c.lane, _uH), um);
  }

  /** So viele Meter will der stehende Vordermann o zurücksetzen (rueckWunsch), oder er hat sie gerade noch vor sich (ZURUECK). */
  rueckRaum(o) {
    return o.isPlayer || o.speed >= STAND_V ? 0 : Math.max(o.zurueck, o.rueckWunsch);
  }

  /**
   * Hält c den Platz vor sich frei, den er sich hinter seinem stehenden Vordermann vor zurückgesetzt hat (platzFuer)?
   * Dann rückt er nicht wieder auf (laengs) und rechnet auch nicht damit, hier noch voranzukommen (decide).
   */
  haeltPlatz(c, vor) {
    return !!c.platzFuer && c.platzFuer === vor;
  }

  /** Darf c um Meter zurücksetzen, wäre hinter ihm frei (ZURUECK: höchstens weit, nicht vor den Anfang der Autobahn)? */
  rueckweg(R, c, um) {
    return um <= ZURUECK.weit && !(R.ours && this.begin !== null && c.s - um - c.len / 2 < this.begin + 2);
  }

  /** Ist hinter einem Wagen mit dem Umfeld U Platz, um Meter zurückzusetzen (ZURUECK)? */
  hintenFrei(U, um) {
    const h = U.hinter;
    if (!h) return true;
    const luft = U.gHinter - um;
    if (h.isPlayer) return luft >= ZURUECK.spieler;
    return luft >= (h.speed < STAND_V ? ZURUECK.rest : ZURUECK.frei);
  }

  /**
   * Ein Bild des Zurücksetzens (ZURUECK): weiter nur, solange c steht, hinter ihm frei bleibt und – setzt er vor dem
   * Ausscheren gerade zurück – das Hindernis vor ihm steht; sonst hält er an. Danach entscheidet er gleich neu (jetzt
   * reicht der Platz zum Ausscheren). Wer mitten im Wechsel zurücksetzt, rollt auf seinem Weg zurück (querTempo).
   */
  zuruecksetzen(R, c, dt) {
    let weiter = c.zurueck > 0 && !c.halt && c.speed < STAND_V && this.zuruecksetzbar(R, c, c.zurueck);
    if (weiter && !c.change) {
      const o = this.umfeld(R, c, c.lane, _uH).vor;
      weiter = !!o && o.speed < STAND_V;
    }
    if (!weiter) c.zurueck = 0;
    const ziel = Math.min(ZURUECK.v, Math.sqrt(2 * ZURUECK.a * c.zurueck));
    c.vz = ziel > c.vz ? Math.min(ziel, c.vz + ZURUECK.a * dt) : Math.max(ziel, c.vz - 3 * ZURUECK.a * dt);
    c.zurueck = Math.max(0, c.zurueck - c.vz * dt);
    if (c.zurueck < 0.005) {
      c.zurueck = 0;
      if (c.vz < 0.05) {
        c.vz = 0;
        c.decideIn = 0;
      }
    }
    if (weiter && !c.change) c.platzFuer = this.umfeld(R, c, c.lane, _uH).vor;
  }

  /**
   * Bei welchem Stand eines Spurwechsels von Spur from nach to (wie change.k) ist c seitlich an o vorbei – oder, zieht
   * er zurück, wieder neben ihm –, mit AUS.luft zwischen beiden? 0: schon am Anfang, 1: erst drüben.
   */
  freiBei(c, o, from, to) {
    const x0 = ROAD.laneCenter(from);
    const x1 = ROAD.laneCenter(to);
    const xFrei = o.x + Math.sign(x1 - x0) * ((c.w + o.w) / 2 + AUS.luft);
    return stufeInv(clamp((xFrei - x0) / (x1 - x0), 0, 1));
  }

  /** Dasselbe für den laufenden Spurwechsel von c (freiBei). */
  freiAb(c, o) {
    return this.freiBei(c, o, c.change.from, c.change.to);
  }

  /**
   * Ausscheren im Kriechen: Dann kommt c nur so weit zur Seite, wie er vorankommt (querTempo) – reicht der Platz
   * dafür nicht, lenkt er schärfer ein: Sein Wechsel wird so kurz, dass er mit AUS.rest vor dem Bug seitlich am
   * Vordermann seiner alten Spur vorbei ist (V.alt) und hinter einem, der drüben steht, noch ganz hinüberkommt
   * (V.lead: mit AUS.rest mehr als seinem Abstand im Stand) – höchstens so kurz wie der kürzeste (DAUER; lange
   * Fahrzeuge lenken ohnehin schon so scharf, wie sie können: kriechWeg). Reicht auch das nicht – der Vordermann hat
   * inzwischen gehalten –, bleibt er schräg hinter ihm stehen, bis der weiterfährt (vorbei), oder setzt zurück
   * (festImWechsel, wechselFehlt). Bis zum 17.12.2026 blieb es bei der Dauer, die er sich vorgenommen hatte: Hinter dem
   * stehenden Mini Adam blieben im Labor zwei von drei Lkw und jeder fünfte Pkw beim Ausscheren noch einmal schräg
   * stehen (30 von 46 und 7 von 37 in einer Stunde), weil ihnen ein halber Meter fehlte.
   */
  einlenken(c, V) {
    const ch = c.change;
    if (!kriecht(c) || ch.rueck) return;
    const min = Math.min(ch.dur, DAUER[c.truck ? 1 : 0][0]);
    let dur = ch.dur;
    // (der Weg zur Seite braucht Anteil · dur · kriech Meter; rollt der Vordermann selbst, bleibt mehr – das zählt nicht)
    const a = V.alt;
    if (a) {
      const quer = this.freiAb(c, a) - ch.k;
      const raum = V.dAlt - (a.len + c.len) / 2 - AUS.rest;
      if (quer > 0 && raum > 0) dur = Math.min(dur, raum / (quer * AUS.kriech));
    }
    const l = V.lead;
    if (l && l.speed < STAND_V && ch.k < 1) {
      const raum = V.dLead - (l.len + c.len) / 2 - c.f.s0 - AUS.rest;
      if (raum > 0) dur = Math.min(dur, raum / ((1 - ch.k) * AUS.kriech));
    }
    ch.dur = Math.max(min, dur);
  }

  /**
   * Wie viele Meter fehlen c vor dem Bug, um seinen Spurwechsel zu Ende zu rollen (V: wen er vor sich hat, voraus)?
   * So scharf eingelenkt, wie er kann: am stehenden Vordermann der alten Spur seitlich vorbei, bevor er mit AUS.rest
   * bei ihm ist, und hinter einem, der drüben steht, ganz hinüber (wie einlenken) – gerechnet nur gegen den, der
   * nicht gleich weiterfährt (stehtFest). 0: Es reicht, oder Abwarten hilft.
   */
  wechselFehlt(c, V) {
    const ch = c.change;
    const scharf = kriechWeg(c, Math.min(ch.dur, DAUER[c.truck ? 1 : 0][0]));
    let fehlt = 0;
    const a = V.alt;
    if (this.stehtFest(a)) fehlt = Math.max(fehlt, (this.freiAb(c, a) - ch.k) * scharf + AUS.rest - (V.dAlt - (a.len + c.len) / 2));
    const l = V.lead;
    if (this.stehtFest(l)) fehlt = Math.max(fehlt, (1 - ch.k) * scharf + c.f.s0 + AUS.rest - (V.dLead - (l.len + c.len) / 2));
    return fehlt;
  }

  /**
   * Beim Hinüberziehen: was c sich höchstens an Beschleunigung erlaubt, damit er seitlich am Vordermann o seiner alten
   * Spur vorbei ist (mit AUS.luft dazwischen), bevor er ihn erreicht – gap Meter liegen noch zwischen beiden. Er muss
   * ihm nicht mehr folgen wie einem Vordermann, er darf ihn nur nicht berühren.
   */
  vorbei(c, o, gap) {
    const ch = c.change;
    const tQuer = (this.freiAb(c, o) - ch.k) * ch.dur;
    if (tQuer <= 0) return Infinity;
    // so schnell darf er sein, damit die Zeit zur Seite reicht. Reicht der Platz nicht einmal im Kriechen (dann zählt
    // der Weg, nicht die Zeit: wechseln), rollt er so weit hinaus, wie es geht, und bleibt mit AUS.rest vor dem Bug
    // stehen, bis der andere weiterfährt.
    const raum = gap - AUS.rest;
    if (raum <= 0) return -0.5 - c.speed / 0.4;
    const v = Math.max(0, o.speed);
    const a = (v + raum / tQuer - c.speed) / 0.8;
    // Holt er Adam vor dem Ende der seitlichen Überdeckung ein, muss er im verbleibenden
    // Raum auch den Geschwindigkeitsunterschied abbauen können. Sonst bleibt der Lkw schräg stecken.
    const zu = c.speed - v;
    if (o.isPlayer && zu > 0 && zu * tQuer >= raum) return Math.min(a, -(zu * zu) / (2 * raum));
    return a;
  }

  /** Gilt für c gerade „rechts wird nicht überholt“? Nicht für Blaulicht und Drängler, nicht beim Einordnen vor einer Engstelle, und nicht, solange ihm die Geduld ausgegangen ist. */
  regelGilt(R, c) {
    if (this.t < c.frei || c.sirens || c.behavior === 'draengler' || c.pflicht !== null || c.lane > 3) return false;
    if (!R.ours) return true;
    const E = this.end;
    if (E && c.s > E.fs - END_ROOM) return false;
    const W = this.work;
    return !(W && c.s > W.s0 - WORK.ordnen && c.s < W.s0 + BAU.taper);
  }

  /**
   * Rechts wird nicht überholt (über FAHRER.vKrit; im zähen Verkehr darunter schon): a ist, was c auf einer Spur
   * hätte, li der Nächste voraus auf der Spur links daneben, gap die Lücke dorthin. Liefert, was c sich höchstens
   * erlaubt – er folgt li wie einem Vordermann, nur dichter (REGEL.schraeg) und nie mit mehr als bequemem Bremsen.
   * Mini Adam zählt nicht: An ihm fahren die anderen rechts vorbei, wenn er links bummelt.
   */
  nichtRechtsVorbei(c, a, li, gap) {
    if (!li || li.isPlayer || li.speed <= FAHRER.vKrit || gap <= REGEL.neben) return a;
    const f = c.f;
    const r = beschleunigung(f, c.speed, c.vZiel, gap, li.speed, li.acc || 0, f.T * REGEL.schraeg * this.Tn);
    return Math.min(a, Math.max(r, c.speed > li.speed ? -f.b : -1));
  }

  /**
   * Was auf Spur lane um c herum fährt – auch, wer gerade dorthin wechselt oder noch halb dort ist, und Mini Adam:
   * U.vor / U.hinter der Nächste vor bzw. hinter seiner Mitte, U.gVor / U.gHinter die Lücke dorthin von Stoßstange zu
   * Stoßstange (Infinity: niemand; negativ: Der andere fährt der Länge nach neben ihm). nurDort: nur, wer wirklich
   * auf der Spur ist – nicht, wer erst dorthin will (dortVorn).
   */
  umfeld(R, c, lane, U, nurDort = false) {
    const dir = R.dir;
    let vor = null;
    let hinter = null;
    let dV = Infinity;
    let dH = Infinity;
    for (const o of R.cars) {
      if (o === c || (!laneOverlap(o, lane) && (nurDort || !(o.change && o.change.to === lane)))) continue;
      const d = dir * (o.s - c.s);
      if (d > 0) {
        if (d < dV) {
          dV = d;
          vor = o;
        }
      } else if (-d < dH) {
        dH = -d;
        hinter = o;
      }
    }
    const P = R.P;
    if (laneOverlap(P, lane)) {
      const d = dir * (P.s - c.s);
      if (d > 0) {
        if (d < dV) {
          dV = d;
          vor = P;
        }
      } else if (-d < dH) {
        dH = -d;
        hinter = P;
      }
    }
    U.vor = vor;
    U.hinter = hinter;
    U.gVor = vor ? dV - (vor.len + c.len) / 2 : Infinity;
    U.gHinter = hinter ? dH - (hinter.len + c.len) / 2 : Infinity;
    return U;
  }

  /** Reicht die Lücke vor Adam auch mit der Bremstaste und ohne Sportbremsen?
   * Die symmetrische Pedalrampe kostet so viel Geschwindigkeit wie ein halbes
   * Hochlaufen mit der anfänglichen Differenz. Die rechnen wir von Anfang an
   * dazu, das stärkste Autobahngefälle wie in Player.longStep ab.
   */
  bremsraum(R, c, to, U) {
    const v = c.speed;
    // Ein schon aufziehender Schauer kostet Bremskraft und Wunschtempo.
    // Nur für die Lücke mit der stärksten angekündigten Nässe rechnen.
    const voll = brakeDecel(0, this.bremsNass);
    const b = voll - 9.81 * KINDS.ab.gmax * 0.55;
    const adam = U.hinter.speed + voll * (1 - PEDAL.brake0) * PEDAL.brakeT / 2;
    // Relativer Bremsweg (adam - sicher)² / (2b) <= Lücke. Wie schnell muss
    // der Einscherende mindestens bleiben, solange Adam ihn erreichen kann?
    const sicher = adam - Math.sqrt(2 * U.gHinter * b);
    if (sicher <= 0) return true;
    if (Math.min(v, c.vZiel, this.beiNaesse(c.v0, c.truck, this.bremsNass)) < sicher) return false;
    const zeit = adam / b;
    const weg = adam * zeit / 2 - U.gHinter;
    if (this.work && workSpeed(c, this.work, weg) < sicher) return false;
    if (this.end && endSpeed(c, this.end, weg) < sicher) return false;
    if (curveSpeed(c, c.s - this.sPlayer, R.dir, weg) < sicher) return false;
    const hier = this.umfeld(R, c, c.lane, _uH);
    const alt = hier.vor;
    if (alt && (alt.speed < v || alt.acc < 0)) {
      // Bis zum Ausscheren folgt er noch dem bisherigen Vordermann. Beim
      // Blinken kann er bremsen, danach muss er seitlich an ihm vorbei.
      const blink = BLINKEN.unachtsam[1];
      const quer = this.freiBei(c, alt, c.lane, to) * DAUER[c.truck ? 1 : 0][1];
      // Der Lkw vor ihm bremst womöglich selbst schon. Bis zur Freigabe
      // der Spur zählt nur noch sein Weg mit dieser Bremsung, längstens
      // bis zum Stillstand. Das bisherige Tempo wäre hier zu optimistisch.
      const bremsen = Math.max(0, -alt.acc);
      const zeitFrei = blink + quer;
      const rollt = bremsen ? Math.min(zeitFrei, alt.speed / bremsen) : zeitFrei;
      const wegVorn = (alt.speed - bremsen * rollt / 2) * rollt;
      const luecke = hier.gVor - AUS.rest;
      if (luecke + wegVorn < v * blink + sicher * quer) return false;
      const rest = luecke - (v - alt.speed) * blink;
      const a = this.folge(c, Math.max(0.1, rest), alt.speed, alt.acc);
      if (v + Math.max(-FAHRER.bNot, a) * blink < sicher) return false;
    }
    const vor = U.vor;
    if (!vor) return true;
    const tempo = Math.max(0, vor.speed + Math.min(0, vor.acc) * zeit);
    return tempo >= sicher || U.gVor >= c.f.s0 + v * c.f.T * this.Tn + (v - tempo) * zeit;
  }

  /**
   * Passt c jetzt auf Spur to (U: das Umfeld dort)? weise:
   * - 'normal': vorn und hinten bleibt ein Teil des Wunschabstands (FAHRER.luecke), und weder er noch der Hintermann
   *   muss danach stärker bremsen als FAHRER.sicher; vor Mini Adam nur, wenn dem sanftes Bremsen genügt (vorSpielerFrei);
   * - 'eng': dasselbe, vor Mini Adam knapper (die Eiligen);
   * - 'blick': der Schulterblick vor dem Hinüberziehen – dieselbe Rechnung mit etwas Nachsicht, damit nicht jeder
   *   Wechsel wegen eines Meters abgebrochen wird;
   * - 'schlampig': wie die Unachtsamen schauen und wie bis zum 17.12.2026 alle vor einer Engstelle – vorn 8 m oder
   *   0,3 s (und nichts, wovor er scharf bremsen müsste), hinten vor Mini Adam 6 m und 0,6 s je m/s Annäherung,
   *   mindestens aber Platz für eine sofortige Vollbremsung auf der aktuellen Fahrbahn.
   * (Hinter einem Hindernis quer über beiden Spuren – Mini Adam ist dann auch drüben der Vordermann – verlangt das
   * nach vorn nichts Zusätzliches: Zum Ausscheren braucht er dort ohnehin mehr Platz als diese Lücke, ausscherBedarf.
   * Die Ausnahme der Zweiten Durchsicht dafür, selberVor, ist seit dem 17.12.2026 gestrichen: Sie änderte in 160
   * Spielminuten des Labors keine einzige Entscheidung mehr.)
   */
  passt(R, c, to, weise, U = this.umfeld(R, c, to, _uA)) {
    const f = c.f;
    const v = c.speed;
    const h = U.hinter;
    const L = FAHRER.luecke;
    const vor = U.vor;
    if (weise === 'schlampig') {
      // (nach vorn schaut jeder: nicht dorthin, wo er gleich scharf bremsen müsste – bis zum 17.12.2026 zogen die
      // Unachtsamen auch mit 130 hinter einen Stehenden. Nach hinten bleibt es vor Mini Adam bei 6 m und 0,6 s je m/s,
      // die er schneller ist: Das ist die Geschicklichkeitsprobe; untereinander rechnen sie mit der Zeit, die der
      // Wechsel dauert, sonst führen sie ineinander)
      // (im Stand und im Kriechen genügen wenige Meter, FAHRER.luecke.stand: Sonst wartete im Stau einer vor der
      // Sperrung auf acht Meter Lücke, die ihm der Wartende neben ihm nicht mehr aufmachen kann)
      if (vor && (U.gVor < Math.max(Math.min(8, L.stand + v * 0.5), v * 0.3) || beschleunigung(f, v, c.vZiel, U.gVor, vor.speed, vor.acc || 0, FAHRER.knapp * f.T * this.Tn) < -FAHRER.sicher)) return false;
      if (!h) return true;
      if (h.isPlayer) {
        // Auch wer kaum schaut, lässt wenigstens Platz für eine sofortige Vollbremsung.
        const zu = Math.max(0, h.speed - v);
        return vorSpielerFrei(U.gHinter, zu, h.speed, 'schlampig') && this.bremsraum(R, c, to, U);
      }
      return U.gHinter >= Math.min(8, L.stand + h.speed * 0.5) + this.schlampigHinter(c, h);
    }
    const k = weise === 'blick' ? REGEL.blick : 1;
    const hart = -FAHRER.sicher / k;
    if (vor) {
      if (U.gVor < Math.max(Math.min(L.min, L.stand + v * 0.5), L.vor * f.T * v) * k) return false;
      const T = clamp((U.gVor - f.s0) / Math.max(v, 5), FAHRER.knapp * f.T, f.T);
      if (beschleunigung(f, v, c.vZiel, U.gVor, vor.speed, vor.acc || 0, T * this.Tn) < hart) return false;
    }
    if (!h) return true;
    if (h.isPlayer) return vorSpielerFrei(U.gHinter, h.speed - v, h.speed, weise === 'normal' ? 'normal' : 'eng');
    const fh = h.f;
    if (U.gHinter < Math.max(Math.min(L.min, L.stand + h.speed * 0.5), L.hinter * fh.T * h.speed) * k) return false;
    const T = clamp((U.gHinter - fh.s0) / Math.max(h.speed, 5), FAHRER.knapp * fh.T, fh.T);
    return beschleunigung(fh, h.speed, h.vZiel, U.gHinter, v, c.acc, T * this.Tn) >= hart;
  }

  /**
   * So viel Platz (m, über das Mindestmaß hinaus) lässt ein Unachtsamer c beim Einscheren einem anderen Wagen h, der
   * auf der neuen Spur von hinten kommt: den Weg, den der in der Zeit des Wechsels näher kommt (1,5 s) – und ist der
   * viel schneller, den Weg, den er zum Bremsen braucht. Ein Achtsamer bremst, sobald der Wechsel zu sehen ist (nach
   * dem Blinken, höchstens BLINKEN.unachtsam), mit dem, was jeder für einen Hinüberziehenden bremst (FAHRER.sicher mit der
   * Nachsicht REGEL.blick, laengs). So gerechnet wird bis REGEL.weich; für den, der weiter weg ist, und für jeden
   * Unachtsamen vorsichtiger: als merkte er es erst, wenn der andere ihm im Weg ist (weniger als AUS.luft zwischen
   * beiden, voraus: bei zwei Pkw nach 45 % des Wechsels, im Kriechen entsprechend später), und bremste dann mit allem.
   * (Der Achtsame sieht den Hinüberziehenden auch von weiter – voraus, kommt –; hier bleibt es bei der vorsichtigen
   * Rechnung.)
   * Zweite Durchsicht, 17.12.2026: Bis dahin zählten nur die 1,5 s. Ab etwa 40 km/h Unterschied reicht das nicht –
   * im Dauerlauf scherte ein Lkw mit 23 km/h 46 m vor einem Pkw mit 115 km/h aus (der hätte 73 m gebraucht) und ein
   * Unachtsamer 36 m vor einem Unachtsamen, der 70 km/h schneller war; beide Male musste das Netz sie trennen.
   */
  schlampigHinter(c, h) {
    const dv = Math.max(0, h.speed - c.speed);
    const zeit = dv * 1.5;
    const blinkt = BLINKEN.unachtsam[1];
    if (!h.careless) {
      const sieht = dv * blinkt + (dv * dv) / ((2 * FAHRER.sicher) / REGEL.blick);
      // (von Mitte zu Mitte, mit dem Mindestmaß von höchstens 8 m, das passt dazuzählt)
      if (sieht + 8 + (c.len + h.len) / 2 <= REGEL.weich) return Math.max(zeit, sieht);
    }
    const imWegAb = stufeInv(clamp(1 - ((c.w + h.w) / 2 + AUS.luft) / ROAD.laneWidth, 0, 1));
    // (zur Seite kommt er nur, wie er rollt – querTempo: Schnell genug, zählt die Zeit seines Wechsels, im Kriechen
    // und aus dem Stand die Zeit, bis er mit seiner Beschleunigung so weit gerollt ist)
    const dauer = DAUER[c.truck ? 1 : 0][1];
    const weg = kriechWeg(c, dauer);
    const bis = blinkt + Math.max(imWegAb * dauer, zeitFuer(imWegAb * weg, c.speed, c.f.a, weg / dauer));
    return Math.max(zeit, dv * bis + (dv * dv) / (2 * FAHRER.bNot));
  }

  /**
   * Was c auf der Spur lane mit dem Umfeld U an Beschleunigung hätte, mit seinem Wunschabstand gerechnet – und hinter
   * einem Stehenden mit dem Platz zum Ausscheren, den er dort ließe (wie laengs: Ohne ihn sah die Spur neben einem
   * Hindernis, das beide versperrt, besser aus als die eigene, und der Wagen blinkte dorthin, wo es nicht weitergeht).
   */
  wert(c, U, lane) {
    return U.vor ? beschleunigung(c.f, c.speed, c.vZiel, Math.max(0.1, U.gVor - this.ausscherRaum(c, U.vor, lane)), U.vor.speed, U.vor.acc || 0, c.f.T * this.Tn) : freieFahrt(c.f, c.speed, c.vZiel);
  }

  /**
   * Kommt der Festgefahrene c (hier: sein Umfeld auf der eigenen Spur) auch auf der Spur mit dem Umfeld U gerade nicht
   * an seinem Hindernis vorbei? Dort steht dann dasselbe Hindernis (Mini Adam quer über zwei Spuren), oder es steht
   * oder rollt einer neben ihm oder dicht vor ihm (die Schlange daneben, oder wer gerade an ihr entlang aufrückt).
   */
  auchZu(c, hier, U) {
    const o = U.vor;
    return !!o && (o === hier.vor || U.gVor < hier.gVor + hier.vor.len + c.len);
  }

  /**
   * Lohnt dem Festgefahrenen (hier: sein Umfeld auf der eigenen Spur) der Umweg über die Spur mit dem Umfeld U, um
   * von dort die übernächste zu erreichen? Versperrt dasselbe Hindernis auch sie (Mini Adam quer über zwei Spuren),
   * dann nur, wenn auf der anderen Seite keine Spur direkt an ihm vorbeiführt (gegenueber: das Umfeld dort, null,
   * wenn es die Spur nicht gibt, er sie nicht benutzen darf oder sie gesperrt ist). Zweite Durchsicht, 17.12.2026:
   * Stand Mini Adam quer über den beiden mittleren Spuren, sah der Wagen hinter ihm auf beiden Seiten einen Weg – den
   * direkten und den Umweg. Der Schritt auf die andere versperrte Spur passt immer (dort steht niemand), der direkte
   * erst, wenn einer eine Lücke lässt: Also zog er hin und her, fünf- und sechsmal, und kam erst nach 93 bis 107 s
   * vorbei statt mit einem Wechsel.
   */
  umweg(hier, U, gegenueber) {
    return U.vor !== hier.vor || !gegenueber || gegenueber.vor === hier.vor;
  }

  /** Beschleunigung des Hintermanns h hinter einem Vordermann (Tempo vl, Beschleunigung al) in gap Metern; Mini Adam, wie ihn die anderen einschätzen. */
  folge(h, gap, vl, al) {
    return h.isPlayer ? spielerBeschl(h.speed, gap, vl, al) : beschleunigung(h.f, h.speed, h.vZiel, gap, vl, al, h.f.T * this.Tn);
  }

  /**
   * Sekunden, bis c hinter dem Vordermann einer Spur (Umfeld U) Gas wegnehmen müsste, führe er dort so schnell, wie er
   * möchte: bis auf seinen Abstand samt dem Stück, das er zum Heranfahren braucht (wie fahrer.js es rechnet). Bis zum
   * ersten Laborlauf zählte nur der Abstand – wer mit 20 km/h Überschuss nach rechts zog, wollte nach fünf Sekunden
   * wieder heraus.
   */
  zeitBis(c, U) {
    if (!U.vor) return Infinity;
    const f = c.f;
    const v = Math.max(c.speed, c.vZiel * 0.97);
    const dv = v - U.vor.speed;
    if (dv <= 0.5) return Infinity;
    return (U.gVor - f.s0 - v * f.T * this.Tn - (v * dv) / (2 * Math.sqrt(f.a * f.b))) / dv;
  }

  /**
   * Die linkeste Spur, die c benutzen darf: Lkw bleiben auf den beiden rechten. Nur wenn Mini Adam vor einem Lkw quer
   * über beiden steht und der Lkw selbst steht (AUS.stand Sekunden), darf er über die Spur links daneben um ihn herum
   * – sonst stünden die Lkw hinter ihm für immer, und mit ihnen alle zwischen ihnen (Zweiter Blick, 17.12.2026).
   * hier: sein Umfeld auf der eigenen Spur.
   */
  linkeste(R, c, hier) {
    return c.truck && c.steht > AUS.stand && this.dortVorn(R, c, hier).vor === R.P ? this.linkesteUm(c, R.P) : c.truck ? 2 : 0;
  }

  /** Die linkeste Spur, über die c um das stehende Hindernis o herum darf (linkeste): der Lkw über Spur 1, wenn o beide Lkw-Spuren versperrt. */
  linkesteUm(c, o) {
    if (!c.truck) return 0;
    return laneOverlap(o, 2) && laneOverlap(o, 3) ? 1 : 2;
  }

  /**
   * Vortritt in der Schlange: Blinkt der Vordermann, hinter dem c steht oder kriecht (hier: sein Umfeld auf der
   * eigenen Spur), auf eine Spur oder zieht er gerade dorthin, kommt erst der – liefert diese Spur, sonst null. Wer
   * hinter ihm steht, drängt sich nicht an ihm vorbei in die Lücke, die für ihn aufgeht, und blinkt auch noch nicht
   * dorthin (für ihn hält noch niemand eine Lücke auf). Zweiter Blick, 17.12.2026: Bis dahin zog der Pkw hinter dem
   * vordersten Lkw gleichzeitig hinaus, rollte neben ihn, und der Lkw brach seinen Wechsel ab – wieder und wieder.
   * Die Unachtsamen kümmert es nicht.
   */
  vortritt(c, hier) {
    const o = hier.vor;
    if (c.careless || c.speed >= AUS.kriech || !o || o.isPlayer || hier.gVor >= 2 * REGEL.platz) return null;
    return o.change ? (o.change.rueck ? null : o.change.to) : o.will;
  }

  /**
   * Spurwahl (MOBIL mit den Regeln der Autobahn, siehe fahrer.js): Ein Wechsel muss passen und mehr bringen als die
   * Schwelle des Fahrers – gerechnet in Beschleunigung: was er drüben hätte, gegen das, was er hier hat.
   * - Nach rechts zieht es jeden ein wenig (f.rechts, Rechtsfahrgebot), wenn er dort eine Weile bleiben kann
   *   (FAHRER.rueck: sonst pendelte er); dazu zählt, was der Hintermann gewinnt, wenn er Platz macht (f.hoef).
   * - Nach links nur, um einen Langsameren zu überholen: Es muss das Rechtsfahrgebot aufwiegen, und was der neue
   *   Hintermann verliert, zählt dagegen.
   * - Auf jeder Spur gilt „rechts wird nicht überholt“: Was eine Spur bringt, deckelt der Vordermann links daneben.
   *   Ausgenommen sind Mini Adam und zäher Verkehr: An ihnen fährt rechts vorbei, wer drüben vorankommt (vorbei).
   * Lkw bleiben auf den beiden rechten Spuren (linkeste) und überholen nur deutlich Langsamere; Unachtsame schauen
   * nur schlampig und wechseln manchmal einfach so. Wer festsitzt, findet auch um ein Hindernis herum, das zwei
   * Spuren versperrt (durch).
   */
  decide(R, c) {
    const B = c.behavior;
    const f = c.f;
    const wollte = c.will;
    const wollteZurueck = c.rueckWunsch > 0;
    c.will = null;
    c.rueckWunsch = 0;
    if (c.lane === 4 || B === 'elefant' || B === 'kolonne' || B === 'schwer' || B === 'begleit') return;
    // der Drängler wechselt nur, um am Spieler vorbeizukommen, sobald der Platz gemacht hat (draengle)
    if (B === 'draengler' && !c.free) return;
    const E = R.ours ? this.end : null;
    if (E && c.s > E.fs - END_ROOM) return; // vor dem Ende der Autobahn nur noch nach rechts (towardsEnd)
    const W = R.ours ? this.work : null;
    if (W && c.lane < 2 && c.s > W.s0 - WORK.ordnen && c.s < W.s0 + BAU_LEN) return; // vor der Baustelle ebenso (towardsWork)
    // in der Gasse der Baustelle bleibt jeder auf seiner Spur (zwei schmale Spuren, in der Mitte verschwenkt)
    if (inBaugasse(W, c)) return;
    const L = c.lane;
    const k = f.a / 1.6; // (träge Fahrzeuge rechnen im Verhältnis ihrer Beschleunigung: Sonst wechselte ein Lkw nie)
    const hier = this.umfeld(R, c, L, _u0);
    const links = L >= 1 ? this.umfeld(R, c, L - 1, _u1) : null;
    const minLane = this.linkeste(R, c, hier);
    const regel = this.regelGilt(R, c);
    // festgefahren: Er steht hinter einem Hindernis. Kommt er auch auf der Spur daneben nicht daran vorbei (auchZu:
    // Mini Adam steht quer über zwei Spuren, daneben steht die nächste Schlange), führt sein Weg über die Spur
    // dahinter – die daneben ist nur der erste Schritt dorthin (durch). Dann blinkt er, und die Schlange daneben lässt
    // ihn hinein (laengs, Reißverschluss). Zweiter Blick, 17.12.2026: Bis dahin sah er daneben nichts zu gewinnen und
    // blieb stehen – für immer, solange neben ihm immer wieder einer aufrückte.
    const fest = c.steht > AUS.stand && !!hier.vor;
    // (auf der eigenen Spur mit dem Abstand, den er gerade hinnimmt, und hinter einem Stehenden mit dem Platz zum
    // Ausscheren, den er dort lässt – wie in laengs: Sonst glaubte er, hinter dem Hindernis noch voranzukommen)
    let aHier = hier.vor ? beschleunigung(f, c.speed, c.vZiel, Math.max(0.1, hier.gVor - this.ausscherRaum(c, hier.vor)), hier.vor.speed, hier.vor.acc || 0, c.T * this.Tn) : freieFahrt(f, c.speed, c.vZiel);
    if (regel && links) aHier = this.nichtRechtsVorbei(c, aHier, links.vor, links.gVor);
    // (und wer zurückgesetzt hat und den Platz vor sich zum Ausscheren hält, kommt hier nicht voran – platzFuer. In
    // der ersten Fassung rechnete er mit dem Platz, den er sich eben geschaffen hatte: Hier ginge es ja noch ein
    // Stück voran, also lohne der Wechsel nicht – und er blieb mit dem Blinker stehen, bis sein Hindernis wegfuhr)
    if (this.haeltPlatz(c, hier.vor)) aHier = Math.min(aHier, 0);
    const blau = !!hier.hinter && !!hier.hinter.sirens && hier.gHinter < REGEL.blau;
    // nach einem Wechsel bleibt er erst einmal, wo er ist – außer er müsste hier deutlich bremsen oder hinter ihm
    // kommt Blaulicht. Wen das Megafon von Mini Adams Spur geschickt hat, der bleibt auch dann (megafonBis): Er
    // bremst hinter seinem neuen Vordermann, statt gleich wieder vor Mini Adam zu ziehen
    const ruht = this.t < c.ruhe && !blau && (aHier > -REGEL.dringend || this.t < c.megafonBis);
    const weise = c.careless ? 'schlampig' : f.eng ? 'eng' : 'normal';
    // (hinter einem, an dem er nicht mehr vorbeikäme, zieht niemand hinaus – und wer steht und nicht hinauskäme,
    // blinkt auch nicht auf eine Lücke: Sonst hielte die Schlange nebenan sie für einen auf, der nicht kommen kann.
    // Steht ihm nur drüben einer im Weg, blinkt er: Rückt der weiter, ist die Lücke seine)
    const rollt = c.speed >= AUS.kriech;
    // lohnt ein Wechsel, passt aber nicht, und er kommt kaum voran – oder fährt auf einen zu, der kaum vorankommt
    // (ein Hindernis: Dann blinkt er, solange er noch rollt und die nebenan ihn leicht hineinlassen): blinken und auf
    // die Lücke warten (will)
    const stockt = c.speed < REGEL.stockend * c.vZiel || (!!hier.vor && hier.vor.speed < REGEL.stockend * c.vZiel);
    const vortritt = this.vortritt(c, hier);
    let best = -1;
    let bestG = 0;
    let will = null;
    let willG = REGEL.wunsch * k;
    // (und wem zum Ausscheren nur der Platz fehlt, der setzt dafür zurück: wohin, wie weit, für welchen Gewinn)
    let zurZu = null;
    let zurUm = 0;
    let zurG = 0;
    if (!ruht && L < 3 && vortritt !== L + 1) {
      const U = this.umfeld(R, c, L + 1, _u2);
      let aDort = this.wert(c, U, L + 1);
      // (auch weiter rechts bleibt er hinter dem, den er jetzt links neben sich nicht überholen darf: Sonst lohnte
      // sich die Flucht nach rechts, um zwei Spuren neben ihm vorbeizuziehen)
      if (regel) aDort = this.nichtRechtsVorbei(c, this.nichtRechtsVorbei(c, aDort, hier.vor, hier.gVor), links && links.vor, links ? links.gVor : 0);
      // (der Umweg über eine Spur, die dasselbe Hindernis versperrt, zählt nur, wenn auf der anderen Seite keine Spur
      // direkt daran vorbeiführt – umweg)
      if (fest && L + 2 <= 3 && this.auchZu(c, hier, U) && this.umweg(hier, U, L > minLane && !(W && this.workClosed(L - 1, c.s, WORK.look)) ? links : null)) aDort = Math.max(aDort, this.wert(c, this.umfeld(R, c, L + 2, _u3), L + 2));
      // vorbei: Im zähen Verkehr (unter FAHRER.vKrit) darf rechts vorbeigefahren werden, und an Mini Adam, wenn links
      // von ihm kein Weg ist – er bummelt auf der linkesten Spur, die der Fahrer benutzen darf. Kommt der drüben
      // besser voran als hier, ist das ein Überholen: Dann zählt, was die Spur ihm bringt, und nicht, wie lange er
      // dort bleiben könnte (zeitBis rechnet mit seinem Wunschtempo). Zweiter Blick, 17.12.2026: Bis dahin galt die
      // Weile auch hier; hinter einem Stehenden oder Bummler ganz links stand die Schlange bis zu 280 s und blinkte
      // nicht einmal.
      const linksZu = L <= minLane || (!!W && this.workClosed(L - 1, c.s, WORK.look));
      const vorbei = !!hier.vor && (hier.vor.speed <= FAHRER.vKrit || (hier.vor.isPlayer && linksZu)) && aDort - aHier > FAHRER.schwelle * k;
      // (von den Überholspuren zieht es jeden, auch den Mittelspur-Schleicher: FAHRER.linksWeg. Ohne das blieb ein
      // Schleicher, der einmal ganz links überholt hatte, für den Rest der Autobahn dort – in einem Lauf einer mit
      // 113 km/h sieben Minuten lang und vier weitere hinter ihm; wer schnell fahren wollte, kam dann im Mittel nur
      // noch auf 144 statt 163 km/h. Und galt es nur für die linkeste Spur, sammelten sie sich auf der daneben, der
      // schnellsten, die Mini Adam ohne Freischaltung hat: einer mit 103 km/h sechs Minuten lang; der Fahrer-Bot
      // rempelte dann auf 3.200 km 45-mal statt 34-mal, tools/steer-bot.mjs, Zügig mit 230 km/h.)
      // Nicht die Polizei im Einsatz: Die bleibt auf ihrer Spur (police). Zweite Durchsicht, 17.12.2026: Der Zug galt
      // auch ihr – sie zog von ganz links nach rechts und scherte 40 m vor Mini Adam auf dessen Spur ein.
      const zug = L < REGEL.schleichAb && !c.sirens ? Math.max(f.rechts, FAHRER.linksWeg) : f.rechts;
      let g = aDort - aHier + zug * k;
      // Rücksicht: Wer hinter ihm fährt und schneller will, kommt voran, wenn er Platz macht
      let drang = 0;
      const h = hier.hinter;
      if (h && f.hoef > 0 && hier.gHinter < REGEL.drang) {
        const vl = hier.vor ? hier.vor.speed : 0;
        const al = hier.vor ? hier.vor.acc || 0 : 0;
        const danach = this.folge(h, hier.vor ? hier.gHinter + c.len + hier.gVor : Infinity, vl, al);
        drang = Math.min(FAHRER.nachgeben, f.hoef * Math.max(0, danach - this.folge(h, hier.gHinter, c.speed, c.acc)));
        g += drang;
      }
      if (blau) g += REGEL.blauGewinn;
      const weile = drang > REGEL.gedraengt || blau ? FAHRER.rueck / 2 : FAHRER.rueck;
      if (g > FAHRER.schwelle * k && (vorbei || this.zeitBis(c, U) > weile)) {
        const fehlt = this.ausscherFehlt(R, c, L + 1, hier);
        if (fehlt <= 0 && this.druebenFrei(R, c, L + 1, hier, U) && this.passt(R, c, L + 1, weise, U)) {
          best = L + 1;
          bestG = g;
        } else if (stockt && (fehlt <= 0 || rollt) && g > willG) {
          will = L + 1;
          willG = g;
        }
        if (fest && fehlt > 0 && fehlt < Infinity && this.stehtFest(hier.vor)) {
          zurZu = L + 1;
          zurUm = fehlt;
          zurG = g;
        }
      }
    }
    // nach links nur, um einen Langsameren zu überholen – und nicht mehr, wenn der gerade selbst die Spur räumt
    const v = hier.vor;
    const lohnt = !!v && v.speed < c.vZiel - (c.truck ? REGEL.lkwVorbei : REGEL.vorbei) && !(v.change && v.change.to !== L && !v.change.rueck && v.change.t >= v.change.delay);
    if (!ruht && !blau && lohnt && links && L > minLane && vortritt !== L - 1 && !(W && this.workClosed(L - 1, c.s, WORK.look))) {
      const U = links;
      let aDort = this.wert(c, U, L - 1);
      const durch = fest && L - 2 >= minLane && !(W && this.workClosed(L - 2, c.s, WORK.look)) && this.auchZu(c, hier, U) && this.umweg(hier, U, L < 3 ? this.umfeld(R, c, L + 1, _u3) : null);
      if (L >= 2 && (regel || durch)) {
        const ganzLinks = this.umfeld(R, c, L - 2, _u2);
        if (regel) aDort = this.nichtRechtsVorbei(c, aDort, ganzLinks.vor, ganzLinks.gVor);
        if (durch) aDort = Math.max(aDort, this.wert(c, ganzLinks, L - 2));
      }
      let g = aDort - aHier - f.rechts * k;
      // Rücksicht: Wer links von hinten kommt, soll seinetwegen nicht bremsen müssen (wer dort neben ihm fährt oder
      // steht, zählt dabei nicht: An dem kommt er ohnehin erst vorbei, wenn der weg ist – passt. Bis zum Zweiten
      // Blick am 17.12.2026 rechnete er mit einer Lücke von null Metern, der Wunsch ging im Minus unter, und hinter
      // einem Hindernis blinkte nur, wer zufällig eine Handbreit weiter vorn stand als sein Nachbar)
      const h = U.hinter;
      if (h && f.hoef > 0 && U.gHinter > 0 && U.gHinter < REGEL.drang) {
        const vl = U.vor ? U.vor.speed : 0;
        const al = U.vor ? U.vor.acc || 0 : 0;
        const davor = this.folge(h, U.vor ? U.gHinter + c.len + U.gVor : Infinity, vl, al);
        g += f.hoef * Math.min(0, this.folge(h, U.gHinter, c.speed, c.acc) - davor);
      }
      if (g > FAHRER.schwelle * k) {
        const fehlt = this.ausscherFehlt(R, c, L - 1, hier);
        if (fehlt <= 0 && this.druebenFrei(R, c, L - 1, hier, U) && this.passt(R, c, L - 1, weise, U)) {
          if (g > bestG) best = L - 1;
        } else if (stockt && (fehlt <= 0 || rollt) && g > willG) will = L - 1;
        if (fest && fehlt > 0 && fehlt < Infinity && g > zurG && this.stehtFest(hier.vor)) {
          zurZu = L - 1;
          zurUm = fehlt;
        }
      }
    }
    // Unachtsame Fahrer wechseln in Mini Adams Nähe manchmal einfach so (schwieriger mit Fortschritt)
    const dP = c.s - R.P.s;
    if (best < 0 && c.careless && this.t >= c.launeAb && dP > -UNACHTSAM.nah[0] && dP < UNACHTSAM.nah[1] && chance(UNACHTSAM.wurf + this.difficulty * UNACHTSAM.mehr)) {
      const to = L + (chance(0.5) ? -1 : 1);
      if (to >= minLane && to <= 3 && !(W && this.workClosed(to, c.s, WORK.look)) && this.ausscherbar(R, c, to, hier) && this.passt(R, c, to, 'schlampig')) {
        best = to;
        // (danach bleibt er eine Weile, statt nach dem Rechtsfahrgebot gleich zurückzupendeln)
        c.ruhe = this.t + rand(UNACHTSAM.bleibt[0], UNACHTSAM.bleibt[1]);
      }
    }
    if (best >= 0) {
      this.startChange(c, best);
      return;
    }
    // festgefahren, und zum Ausscheren fehlt nur der Platz vor dem Bug: ein Stück zurücksetzen, wenn hinter ihm frei
    // ist (ZURUECK) – er blinkt schon dorthin, und danach rollt er hinaus
    if (will === null && zurZu !== null && this.zuruecksetzbar(R, c, zurUm + ZURUECK.mehr)) {
      c.zurueck = zurUm + ZURUECK.mehr;
      c.will = zurZu;
      return;
    }
    // Wer hinüber wollte, will es weiter, solange der Grund bleibt (wunschBleibt): Sein Blinker bleibt an, auch wenn
    // drüben gerade einer neben ihm vorbeizieht
    // (nach links nur, solange es dort noch etwas zu überholen gibt und kein Blaulicht kommt – wie beim ersten Wunsch)
    c.will = will ?? (wollte !== null && wollte !== vortritt && wollte >= minLane && wollte <= 3 && !(W && this.workClosed(wollte, c.s, WORK.look)) && (rollt || this.ausscherFehlt(R, c, wollte, hier) <= 0) && this.wunschBleibt(R, c, hier, wollte, fest, stockt && (wollte > L || (lohnt && !blau))) ? wollte : null);
    // Er müsste zurücksetzen, und hinter ihm steht einer zu dicht: Er zeigt es (rueckWunsch, Warnblinker), und der
    // hinter ihm macht Platz (platzMachen). Der Wunsch bleibt, solange ihm der Platz fehlt – auch wenn sich der
    // Wechsel in diesem Augenblick nicht lohnt, weil drüben gerade einer neben ihm vorbeizieht: Sonst rückte der
    // Hintermann in der Zwischenzeit wieder auf.
    if (will === null && fest && this.stehtFest(hier.vor)) {
      const um = zurZu !== null ? zurUm + ZURUECK.mehr : wollteZurueck ? this.rueckBedarf(R, c, hier, minLane) : 0;
      if (um > 0 && this.rueckweg(R, c, um)) c.rueckWunsch = um;
    }
    // Und will sein Vordermann zurücksetzen, macht er ihm Platz
    this.platzMachen(R, c, hier);
  }

  /**
   * So weit (m) müsste der Festgefahrene c zurücksetzen, um hinter seinem stehenden Vordermann (hier: sein Umfeld auf
   * der eigenen Spur) wieder hinauszukommen, auf die Spur, für die ihm am wenigsten fehlt (minLane: die linkeste, die
   * er benutzen darf). 0: Auf eine kommt er so hinaus, oder auf keine führt ein Weg.
   */
  rueckBedarf(R, c, hier, minLane) {
    const W = R.ours ? this.work : null;
    let fehlt = Infinity;
    for (let to = c.lane - 1; to <= c.lane + 1; to += 2) {
      if (to >= minLane && to <= 3 && !(W && this.workClosed(to, c.s, WORK.look))) fehlt = Math.min(fehlt, this.ausscherFehlt(R, c, to, hier));
    }
    return fehlt > 0 && fehlt < Infinity ? fehlt + ZURUECK.mehr : 0;
  }

  /**
   * Der Vordermann von c (hier: das Umfeld von c auf seiner Spur) will zurücksetzen und kann nicht (rueckWunsch): Steht
   * c ihm dafür zu dicht, setzt er selbst zurück – so weit, dass er danach wieder seinen Abstand zu ihm hat, und reicht
   * der Platz hinter ihm dafür nicht, wenigstens so weit, wie der andere braucht (knapp) –, oder will es seinerseits,
   * wenn auch hinter ihm einer zu dicht steht. So gibt die Schlange von hinten her nach (ZURUECK). Das gilt auch, wenn er
   * selbst noch weiter zurückwill: Bis zum 22.12.2026 half er dann nicht. Dem Transporter in festImWechsel fehlten so
   * 1,7 m, der Sattelzug hinter ihm hatte 5,4 m frei, wollte aber für sich 27.
   */
  platzMachen(R, c, hier) {
    const o = hier.vor;
    if (!o || o.isPlayer || !(o.rueckWunsch > 0) || o.speed >= STAND_V || c.speed >= STAND_V) return;
    // (der Vordermann kommt so schon zurück: hintenFrei)
    if (hier.gVor - o.rueckWunsch >= ZURUECK.rest) return;
    const um = Math.min(ZURUECK.weit, c.f.s0 + this.ausscherRaum(c, o) + o.rueckWunsch - hier.gVor);
    const knapp = o.rueckWunsch + ZURUECK.rest + ZURUECK.mehr - hier.gVor;
    if (this.zuruecksetzbar(R, c, um)) c.zurueck = um;
    else if (this.zuruecksetzbar(R, c, knapp)) c.zurueck = knapp;
    else if (this.rueckweg(R, c, um)) c.rueckWunsch = Math.max(c.rueckWunsch, um);
  }

  /**
   * Bleibt c bei seinem Wunsch, auf die Spur to zu wechseln (will), auch wenn die in diesem Augenblick nichts bringt?
   * Wer blinkt, um hinter einem Langsamen herauszukommen, nimmt den Blinker nicht jedes Mal heraus, wenn drüben einer
   * neben ihm vorbeizieht. Er will hinüber, solange er festsitzt (fest: bis er wieder rollt) – und solange er kaum
   * vorankommt (stockt) und es drüben schneller geht als bei seinem Vordermann: Der Nächste voraus auf der Spur (der
   * gerade neben ihm ist und ihm die Lücke nimmt) fährt um so viel schneller, wie sich Überholen lohnt (REGEL.vorbei,
   * lkwVorbei). Ist dort niemand voraus, entscheidet der Augenblick ohnehin richtig. hier: sein Umfeld auf der
   * eigenen Spur.
   * Zweite Durchsicht, 17.12.2026: Bis dahin blieb der Wunsch nur im Stand. Hinter Mini Adam mit 3 bis 40 km/h ging
   * der Blinker mit jedem Wagen der Kolonne nebenan an und aus – 8- bis 30-mal, bis der Wagen drüben war, je gut eine
   * Sekunde lang –, und wer ihn hineinlassen sollte, sah ihn im entscheidenden Augenblick nicht blinken (hinter Mini
   * Adam mit 10 km/h dauerte das 107 s, seither 16 s).
   */
  wunschBleibt(R, c, hier, to, fest, stockt) {
    if (fest) return true;
    const o = hier.vor;
    if (!stockt || !o) return false;
    const dort = this.umfeld(R, c, to, _u3).vor;
    return !!dort && dort.speed > o.speed + (c.truck ? REGEL.lkwVorbei : REGEL.vorbei);
  }

  /**
   * Ein laufender Spurwechsel: erst blinken (delay), dann hinüber (k von 0 bis 1 in dur Sekunden; langsamer, solange
   * der Wagen kaum rollt, AUS). Achtsame Fahrer schauen noch einmal, bevor sie hinüberziehen (Schulterblick: Ist die
   * Lücke zu, bleiben sie), und in der ersten Hälfte zur Seite: Fährt dort jemand neben ihnen oder gleich in sie
   * hinein, ziehen sie zurück (rueck) – so weit auf der alten Spur Platz ist (zurueckBis). Unachtsame und wer nicht
   * anders kann (fest: Megafon, die letzte Lücke vor einer Sperrung) ziehen durch – nur hinter einem, an dem er nicht
   * mehr vorbeikäme, zieht niemand hinaus (ausscherbar).
   */
  wechseln(R, c, dt) {
    const ch = c.change;
    const blinkte = ch.t < ch.delay;
    ch.t += dt;
    if (ch.t < ch.delay) return;
    const achtsam = !c.careless && !ch.fest;
    if (blinkte && ((achtsam && !this.passt(R, c, ch.to, 'blick')) || !this.ausscherbar(R, c, ch.to))) {
      c.change = null;
      c.decideIn = rand(0.4, 0.9);
      return;
    }
    const langsam = kriecht(c);
    // (wer im Kriechen hinauszieht, lenkt scharf ein und bleibt dabei im Kriechen, bis er drüben ist: laengs)
    if (blinkte) ch.eng = langsam;
    const neben = (langsam || (achtsam && !ch.rueck && ch.k < 0.45)) && this.nebenan(R, c, ch.to);
    if (neben && !langsam && achtsam) ch.rueck = true;
    // seitwärts nur, so weit er rollt (AUS) – und im Kriechen nicht, solange drüben jemand neben ihm ist: Er wartet,
    // bis der vorbei ist, statt sich hineinzuschieben, und hält dafür an (warteBremse: So bleibt er im Kriechen und
    // schaut weiter nach ihm, auch der Unachtsame). Geht es nach AUS.warten Sekunden nicht weiter, zieht er zurück
    // und gibt den anderen frei – der kommt womöglich nicht an ihm vorbei, solange er halb auf dessen Spur steht.
    ch.wartet = neben && langsam && !ch.rueck;
    ch.warteT = ch.wartet ? ch.warteT + dt : 0;
    if (ch.warteT > AUS.warten) {
      ch.rueck = true;
      ch.wartet = false;
    }
    // Ohne Platz am Heck bleibt der Wechsel auch beim Rollen am Anfang hängen.
    // Nach derselben Frist entscheidet er neu, auch nach einem Megafonruf.
    // Wenn die Spur endet, muss er sich dagegen einordnen und wartet weiter.
    ch.heckEng = R.ours && ch.k <= 0 && !ch.rueck && platzAmHeck(c, R.P, Math.sign(ch.to - ch.from), (c.speed - c.vz) * dt) === 0;
    ch.stockT = ch.k <= 0 && (c.speed < STAND_V || ch.heckEng) ? ch.stockT + dt : 0;
    if (ch.stockT > AUS.warten && (!ch.fest || (ch.heckEng && this.t < c.megafonBis))) {
      c.change = null;
      c.vx = c.steig = 0;
      c.decideIn = rand(0.4, 0.9);
      return;
    }
    let k = Math.max(0, ch.k + this.querSchritt(c, dt));
    if (ch.rueck) {
      // zurück nur, so weit auf der alten Spur Platz ist (zurueckBis): Wer mit dem Bug schon neben dem steht, an dem
      // er vorbeiwollte, bliebe beim Zurückziehen an ihm hängen. Er hält seinen Stand – und zieht doch hinüber, sobald
      // drüben niemand mehr neben ihm ist. (Bis zum 17.12.2026 zog er blind zurück: Im Labor wartete ein Lkw neben
      // dem quer stehenden Mini Adam fünf Sekunden auf eine Lücke, zog zurück und streifte dessen Heck.)
      const bis = this.zurueckBis(R, c);
      // (für alle, die vorausschauen: querIn)
      ch.bis = bis;
      const haelt = k < bis;
      if (haelt) k = Math.min(ch.k, bis);
      // (ebenso, wer steht: Im Stand kommt er auch nicht zurück – bis zum 17.12.2026 rangierte er zurück)
      if ((haelt || c.speed < STAND_V) && !this.nebenan(R, c, ch.to)) {
        ch.rueck = false;
        ch.warteT = 0;
      }
    }
    ch.k = this.nachDerNase(c, k, dt, R);
    const x = lerp(ROAD.laneCenter(ch.from), ROAD.laneCenter(ch.to), smoothstep(0, 1, ch.k));
    c.vx = dt > 0 ? (x - c.x) / dt : 0;
    // (sein Weg: so viel zur Seite je Meter voran – im Stand bleibt es beim letzten Wert, er dreht sich dann nicht)
    const roll = c.speed - c.vz;
    if (Math.abs(roll) > 1e-6) c.steig = c.vx / roll;
    c.x = x;
    c.lane = ch.k >= 0.5 ? ch.to : ch.from;
    if (ch.k >= 1 || (ch.k <= 0 && (ch.rueck || c.vz > 0))) {
      c.change = null;
      c.vx = c.steig = 0;
      c.ruhe = Math.max(c.ruhe, this.t + rand(FAHRER.ruhe[0], FAHRER.ruhe[1]));
    }
  }

  /**
   * So weit kommt der Spurwechsel von c in diesem Bild voran (Anteil wie change.k; negativ: zurück): seitwärts nur, so
   * weit er rollt (wechselTempo, AUS). Eine eigene Regel, damit der Prüfstand die bis zum 17.12.2026 dagegenhalten
   * kann (tools/verkehrski-test.mjs, „Wer steht, kommt nicht zur Seite“).
   */
  querSchritt(c, dt) {
    return wechselTempo(c) * dt;
  }

  /**
   * Zur Seite kommt c nur, so weit seine Nase dorthin zeigt, und die dreht sich mit jedem Meter höchstens um AUS.dreh.
   * k: der Stand (wie change.k), den er in diesem Bild erreichen will; zurück: der, den er erreicht. Bei einem
   * gewöhnlichen Spurwechsel ändert das nichts, dort folgt die Nase dem Weg von allein. Es zählt, wo sein Weg sonst
   * knickt: Wer umkehrt (er zieht zurück oder doch noch hinüber), rollt geradeaus, bis die Nase gerade steht, und wer
   * auf einen neben sich gewartet hat, lenkt danach erst wieder ein. Bis zum 22.12.2026 sprang sein Weg in einem
   * einzigen Bild auf die neue Richtung: Wer im Kriechen mit 24° hinauszog, als drüben einer neben ihm auftauchte,
   * rollte sofort mit 27° zurück, die Nase noch zur anderen Seite, und rutschte 0,72 m quer zu ihr (Rüttel-Probe, Lage
   * „quer“, Verschiebung 5).
   */
  nachDerNase(c, k, dt, R) {
    const ch = c.change;
    const roll = (c.speed - c.vz) * dt;
    const x0 = ROAD.laneCenter(ch.from);
    const x1 = ROAD.laneCenter(ch.to);
    const quer = lerp(x0, x1, smoothstep(0, 1, k)) - c.x;
    // (in welche Richtung sein Weg führen soll, wie das Vorzeichen von gier)
    const seite = Math.sign(quer * roll);
    if (!seite) return k;
    // (1,5 rad: In einem langen Bild dreht sich ein Schneller rechnerisch weiter, als ein Tangens reicht)
    const weg = Math.abs(roll);
    let reicht = weg * Math.tan(clamp(seite * c.gier + drehbar(c, roll), 0, 1.5));
    if (c.auf !== null && ch.from === 4 && ch.to === 3) {
      // Beim Anfahren schwenkt das Heck zur Planke (road.js), beim Zurückziehen die Nase.
      // Wie bei lenken: Schritt plus halbe Länge mal Neigung müssen in die freie Breite passen.
      const frei = Math.max(0, ROAD.right + 0.55 - 0.05 - c.x - c.w / 2);
      reicht = Math.min(reicht, frei * weg / (c.len / 2 + weg));
    }
    // Beim Abbruch schwenkt das Heck in die Spur, die er wieder freigibt.
    // Neben Adam braucht es auch zu Beginn des Wechsels Platz.
    if (roll > 0) {
      // Beim Zurückziehen reicht die Nase schon auf die alte Spur, bevor
      // die Wagenmitte an der Grenze aus zurueckBis ankommt.
      if (ch.rueck && ch.bis > 0 && seite * (x0 - x1) > 0) {
        const bis = lerp(x0, x1, smoothstep(0, 1, ch.bis));
        const frei = Math.max(0, (bis - c.x) * seite + AUS.luft - 0.05);
        reicht = Math.min(reicht, frei * weg / (c.len / 2 + weg));
      }
      const achten = (o) => {
        const d = (c.s - o.s) * R.dir;
        const ab = (c.x - o.x) * seite;
        if (d <= 0 || d > (c.len + o.len) / 2 + AUS.rest || ab <= 0) return;
        const frei = Math.max(0, ab - (c.w + o.w) / 2 - 0.05);
        reicht = Math.min(reicht, frei * weg / (c.len / 2 + weg));
      };
      if (ch.rueck) for (const o of R.cars) achten(o);
      if (R.ours) {
        const platz = platzAmHeck(c, R.P, seite, weg);
        reicht = Math.min(reicht, platz * weg / (c.len / 2 + weg));
      }
    }
    if (Math.abs(quer) <= reicht) return k;
    return reicht > 0 ? stufeInv(clamp((c.x + Math.sign(quer) * reicht - x0) / (x1 - x0), 0, 1)) : ch.k;
  }

  /**
   * Wie weit kann c seinen Spurwechsel zurücknehmen (Stand wie change.k; 0: ganz), ohne einen zu berühren, der auf der
   * Seite seiner alten Spur der Länge nach neben ihm ist – den, an dem er gerade vorbeizieht, oder einen, der hinter
   * ihm aufgerückt ist? Mit AUS.luft zwischen beiden wie beim Vorbeiziehen (vorbei); wer noch AUS.rest vor seinem
   * Bug oder hinter seinem Heck ist, zählt schon dazu.
   */
  zurueckBis(R, c, luft = AUS.luft) {
    const ch = c.change;
    const x0 = ROAD.laneCenter(ch.from);
    const x1 = ROAD.laneCenter(ch.to);
    const seite = Math.sign(x1 - x0);
    let bis = 0;
    const sehen = (o) => {
      if ((o.x - c.x) * seite >= 0 || Math.abs(o.s - c.s) - (o.len + c.len) / 2 >= AUS.rest) return;
      const xFrei = o.x + seite * ((c.w + o.w) / 2 + luft);
      bis = Math.max(bis, stufeInv(clamp((xFrei - x0) / (x1 - x0), 0, 1)));
    };
    for (const o of R.cars) if (o !== c) sehen(o);
    sehen(R.P);
    return bis;
  }

  /**
   * Wo c in tau Sekunden quer steht (x wie c.x), wenn sein Spurwechsel so weiterläuft wie gerade: erst der Rest des
   * Blinkens, dann zur Seite (wechselWeg). Für alle, die vorausschauen (die Kamera des Abspanns, camera/orbit.js):
   * Der Stand eines Wechsels ist change.k, nicht seine Uhr change.t – im Stau wartet oder kriecht ein Wagen, und wer
   * zurückzieht, läuft rückwärts, aber nur so weit, wie auf seiner alten Spur Platz ist (change.bis aus zurueckBis).
   * (Zweiter Blick, 17.12.2026: Die Kamera rechnete noch nach der Uhr und lag im Stau um bis zu eine Spur daneben.)
   * Was der Wagen bis dahin neu entscheidet, weiß die Vorschau nicht: Hält einer vor dem an, an dem er noch nicht
   * vorbei ist, oder rollt er aus dem Stand wieder los, lag sie in der Messung bis zu 1 m daneben.
   */
  querIn(c, tau) {
    const ch = c.change;
    if (!ch) return c.x;
    const k = clamp(ch.k + wechselWeg(c, tau - Math.max(0, ch.delay - ch.t)), ch.rueck ? Math.min(ch.k, ch.bis) : 0, 1);
    return lerp(ROAD.laneCenter(ch.from), ROAD.laneCenter(ch.to), smoothstep(0, 1, k));
  }

  /**
   * Fährt auf Spur to jemand neben c – der Länge nach neben ihm oder so schnell von hinten heran, dass er es gleich
   * wäre (Mini Adam in einer Sekunde, ein anderer meist in 0,6)? Wer vor ihm ist oder hinter ihm steht, zählt erst, wenn
   * sich beide der Länge nach überdecken: Sonst warteten zwei, die schräg hintereinander auf dieselbe Spur wollen,
   * für immer aufeinander. Nur beim Spurwechsel gerufen (c.change).
   */
  nebenan(R, c, to) {
    const dir = R.dir;
    const seite = Math.sign(ROAD.laneCenter(to) - ROAD.laneCenter(c.change.from));
    for (const o of R.cars) {
      // (nur, wer auf der Seite fährt, zu der er zieht – nicht der, der von seiner alten Spur aus hinter ihm her will)
      if (o === c || (o.x - c.x) * seite <= 0 || (!laneOverlap(o, to) && !(o.change && o.change.to === to))) continue;
      const d = dir * (c.s - o.s);
      const luft = Math.abs(d) - (o.len + c.len) / 2;
      // (wer noch ganz hinter ihm ist und nicht mehr an ihm vorbeikommt, fährt hinter ihm, nicht neben ihm – imWeg)
      if (d > 0 && luft > 0 && this.imWeg(c, o, seite)) continue;
      // Ein kriechender Lkw schwenkt beim Anfahren mit dem Bug weit aus.
      // Kann der Hintermann noch vorbeifahren, seinen Bremsweg beim
      // Einscheren berücksichtigen (wie in laengs), höchstens bis zum
      // doppelten Vorlauf. Im stockenden Verkehr bleibt es bei 0,6 s.
      const v = d > 0 && o.speed > 1 ? Math.max(0, o.speed - c.speed) : 0;
      let weg = v * 0.6;
      if (v > 0 && c.truck && kriecht(c) && Math.abs(o.x - c.x) + AUS.luft >= halberQuerschnitt(c) + o.w / 2) {
        const bremsweg = v * v / (2 * FAHRER.sicher / REGEL.blick);
        weg = clamp(bremsweg, weg, 2 * weg);
      }
      if (luft < (d > 0 && o.speed > 1 ? 2 + weg : 0.3)) return true;
    }
    const P = R.P;
    if (!laneOverlap(P, to)) return false;
    const d = c.s - P.s;
    const luft = Math.abs(d) - (P.len + c.len) / 2;
    // (Mini Adam vor ihm, der auch seine alte Spur versperrt: Hinter dem steht er ohnehin und bremst für ihn, laengs –
    // neben ihm ist er erst, wenn sich beide der Länge nach überdecken. Sonst wartete, wer näher als 2 m hinter dem
    // quer stehenden Mini Adam hält, bei jedem Schritt zur Seite auf ihn, zog zurück und begann von vorn.)
    if (d < 0 && laneOverlap(P, c.change.from)) return luft < 0;
    return luft < 2 + (d > 0 ? Math.max(0, P.speed - c.speed) : 0);
  }

  /**
   * Steht c, der gerade zur Seite seite hinüberzieht (-1 links, +1 rechts), dem Wagen o hinter ihm schon im Weg – so
   * weit drüben, dass der nicht mehr an ihm vorbeikommt (weniger als AUS.luft zwischen beiden; dann ist er auch
   * dessen Vordermann, voraus)? Nicht, wenn o selbst in dieselbe Richtung zur Seite zieht: Der kommt so an ihm vorbei.
   * Auf den, der nicht vorbeikann, wartet niemand – der bremst ohnehin hinter ihm. Zweite Durchsicht, 17.12.2026: Bis
   * dahin blieb einer, der im Kriechen hinauszog, auch mitten in der Spur vor dem stehen, der von hinten kam, und
   * wartete, bis der hinter ihm stand. Reichte dem die Bremse nicht, rutschte er neben sein Heck, und beide standen
   * bis zu 45 s ineinander verkeilt – jeder wartete auf den anderen (im Dauerlauf hinter dem stehenden Mini Adam
   * zweimal in knapp zehn Stunden). Dass keiner mehr neben das Heck rutscht, besorgt das Netz (auffahren); diese Regel
   * nimmt dem Vorderen das Warten.
   */
  imWeg(c, o, seite) {
    if (Math.abs(o.x - c.x) >= (o.w + c.w) / 2 + AUS.luft) return false;
    const och = o.change;
    return !(och && !och.rueck && och.t >= och.delay && Math.sign(och.to - och.from) === seite);
  }

  /**
   * Vor einer Engstelle (left(s): Ist seine Spur bei s schon zu?) nach rechts einordnen. Früh (REGEL.frueh Sekunden
   * voraus) blinkt er und wechselt, sobald es rücksichtsvoll passt – wer rechts hinter ihm fährt, macht ihm eine Lücke
   * auf (laengs, Reißverschluss). Kurz davor (REGEL.spaet Sekunden, so spät begann es bis zum 17.12.2026 für alle)
   * nimmt er auch die knappe Lücke; kommt er nicht hinüber, hält er vor der Sperrung und wartet.
   * spaet: nur der späte Teil (auf den Verzögerungsstreifen – der beginnt erst kurz vor dem Ende der Autobahn).
   * seite: 1 nach rechts, −1 nach links (vom Beschleunigungsstreifen, einfaedeln).
   */
  einordnen(R, c, left, spaet = false, seite = 1) {
    const v = c.speed;
    const to = c.lane + seite;
    // Bremsweg bei den 4 m/s², mit denen ein Fahrzeug vor der Sperrfläche hält (c.closed): er zählt bei jedem Blick
    // voraus mit, sonst wäre der Wagen schon zu nah, wenn er die Verengung bemerkt
    const stop = (v * v) / 8;
    const zu = left(haltepunkt(c));
    if (c.change) {
      // (wer beim Hinüberziehen auf einen neben sich wartet, kommt solange nicht zur Seite, wechseln – und rollt dann
      // auch nicht weiter auf die Sperrung zu)
      // Beim Einordnen mit dichtem Hintermann einen Kriechweg früher leicht
      // bremsen. Sobald Adam steht, kann der Vordermann gerade vorrollen.
      const eng = c.change.heckEng && R.P.speed > 0;
      c.change.fruehBremsen ||= eng && left(haltepunkt(c) + kriechWeg(c, c.change.dur));
      c.closed = c.closed || ((c.change.wartet || eng) && zu);
      return;
    }
    const knapp = left(c.s + stop + 30 + v * REGEL.spaet);
    if (knapp || (!spaet && left(c.s + stop + 30 + v * REGEL.frueh))) {
      c.pflicht = to;
      if (this.ausscherbar(R, c, to) && this.passt(R, c, to, knapp || c.careless ? 'schlampig' : c.f.eng ? 'eng' : 'normal')) {
        this.startChange(c, to);
        // (er blinkt schon, seit er hinüber will. Der Unachtsame zieht wie sonst nach einem Augenblick – mit dem ist
        // seine Lücke gerechnet, schlampigHinter. Zweite Durchsicht, 17.12.2026: Bis dahin blinkte auch er hier bis
        // zu 1,3 s. Passt die Lücke gleich beim ersten Blick gerade eben, ist sie danach um bis zu 0,8 s Fahrt des
        // Schnelleren zu klein – mit so langem Blinken muss an der Grenze das Netz die beiden trennen, gebaut in
        // tools/verkehrski-test.mjs. Vor Baustelle und Autobahnende, wo eingeordnet wird, fahren alle schon ähnlich
        // schnell; dort fiel es nicht auf.)
        if (knapp) c.change.delay = 0.3;
        else if (!c.careless) c.change.delay = c.zeigte === seite ? clamp(1 - (this.t - c.zeigteAb), 0.3, 1) : rand(0.9, 1.3);
        c.change.fest = knapp;
      }
    }
    // die Spur endet gleich und es ging nicht hinüber: anhalten und warten
    c.closed = c.closed || (!c.change && zu);
  }

  /** XXL: vor dem Ende der Autobahn rechtzeitig nach rechts und über die Rampe hinaus (this.end) auf unsere Straße. */
  towardsEnd(R, c) {
    const E = this.end;
    if (c.s > E.fs) this.hinaus(c);
    else if (c.lane < 4 && c.s > E.fs - END_ROOM) this.einordnen(R, c, (s) => ROAD.laneCenter(c.lane) - c.w / 2 - 0.4 < E.openLeft(s), c.lane === 3);
  }

  /**
   * Hinter der letzten Ausfahrt: c fährt ab jetzt auf unserer Straße (WEG). Eine Rolle auf der Autobahn (Kolonne, Drängler,
   * Elefantenrennen) ist vorbei, ebenso der Einsatz der Polizei: Hier kommt sie an niemandem vorbei, und ihr Martinshorn
   * führe sonst Minuten vor Mini Adam her. Sein x liegt ab hier in ihrem Straßenprofil, an der Gabelung ist es dasselbe.
   * (Bis zum 24.12.2026 blieb er in Koordinaten der Autobahn, und in x steckte der Versatz der Rampe, der mit jedem Meter
   * wächst.)
   */
  hinaus(c) {
    c.weg = true;
    c.lane = 4;
    c.auf = c.pflicht = c.will = c.change = null;
    c.vx = 0;
    c.draengt = c.close = c.sirens = false;
    c.quer = c.x - this.wegSpur(c.s);
    if (c.elefantUntil !== undefined) c.elefantUntil = this.t;
  }

  /** Mitte unserer Spur bei s auf unserer Straße (ohne Fahrt: die der Rampe). */
  wegSpur(s) {
    return this.strasse ? this.strasse.spur(s) : ROAD.laneCenter(4);
  }

  /**
   * So schnell fährt c auf unserer Straße: das Tempolimit dort (vor dem Ortseingang rechtzeitig gebremst) mal seiner Eile
   * (WEG), bei Nässe weniger, und wo Mini Adam überholen kann, langsamer, solange er ihm Platz macht. Ohne Fahrt: das
   * Tempo der Rampe.
   */
  wegTempo(c) {
    if (!this.strasse) return END_V;
    const k = clamp((c.v0 / KMH - WEG.jeTempo[0]) / (WEG.jeTempo[1] - WEG.jeTempo[0]), 0, 1);
    const v = this.beiNaesse(this.strasse.tempo(c.s, lerp(WEG.eile[0], WEG.eile[1], k), (c.truck ? CURVE.truck : CURVE.car).dec), c.truck);
    return this.t < c.platzBis && this.strasse.breit(c.s) ? Math.min(v, c.v0) * WEG.platz.eile : v;
  }

  /** Höchsttempo eines Wagens auf unserer Straße, der hinter Mini Adam fährt: Vor dem nächsten Ort lässt er sich zurückfallen (WEG.hinten). */
  zurueckfallen(c) {
    const P = this.P;
    if (!this.strasse || c.s >= P.s) return Infinity;
    const weit = this.strasse.bisOrt(P.s);
    if (weit > WEG.ab[0]) return Infinity;
    return Math.max(WEG.mindestens, P.speed * lerp(WEG.hinten, 1, smoothstep(WEG.ab[1], WEG.ab[0], weit)));
  }

  /** Auf unserer Straße: an der nächsten Auffahrt links blinken, und auf der Autobahn ist er wieder einer von ihr (einfaedeln). */
  unterwegsZu(c) {
    if (!this.strasse) return;
    const auf = this.strasse.auffahrt(c.s);
    if (auf !== null) {
      c.weg = false;
      c.auf = auf;
      c.x = ROAD.laneCenter(4);
      c.quer = c.steig = 0;
    } else if (this.strasse.biegtEin(c.s)) c.pflicht = 3;
  }

  /** Auf dem Beschleunigungsstreifen, über den er auffährt: nach links auf die Autobahn, bevor der Streifen endet (c.auf). */
  einfaedeln(R, c) {
    if (c.lane === 4) {
      // Nach dem Halt im Stau muss ein Sattelzug noch ganz hinüberkommen. Zum Weg im
      // Kriechen eine halbe Länge Reserve, weil er an der Planke flacher ansetzt (nachDerNase).
      const vorlauf = c.truck ? kriechWeg(c, DAUER[1][0]) + c.len / 2 : 0;
      this.einordnen(R, c, (s) => s > c.auf - vorlauf, false, -1);
    } else if (!c.change) c.auf = null;
  }

  /** Auf unserer Straße in der Spurmitte bleiben, weg Meter weiter, oder für Mini Adam nach rechts rücken (WEG.platz). */
  lenken(c, weg) {
    if (!(weg > 0)) return;
    const mitte = this.wegSpur(c.s);
    const ziel = this.t < c.platzBis ? clamp(WEG.platz.rand - c.w / 2 - mitte, 0, WEG.platz.quer) : 0;
    c.quer = ziel + (c.quer - ziel) * Math.exp(-weg / WEG.lenkt);
    if (c.quer > 0 && this.strasse) c.quer = Math.min(c.quer, WEG.platz.quer * this.strasse.platzAnteil(c.s));
    let x = mitte + c.quer;
    if (c.quer > 0) {
      // Am Brunnen rückt die Spur nach rechts. Der noch vorhandene Versatz
      // darf den Wagen nicht über den Bordstein tragen. Beim Eindrehen
      // schwenkt auch die vordere oder hintere Ecke um bis zu eine halbe
      // Wagenlänge mal die Neigung aus. Dafür bleibt 10 cm Luft zum Schwenken.
      const grenze = WEG.platz.rand - c.w / 2;
      const schritt = Math.max(0, grenze + 0.10 - c.x) * weg / (c.len / 2 + weg);
      x = Math.max(mitte, Math.min(grenze, clamp(x, c.x - schritt, c.x + schritt)));
      c.quer = x - mitte;
    }
    c.steig = (x - c.x) / weg;
    c.x = x;
  }

  /**
   * Baustelle: rechtzeitig von den gesperrten linken Spuren nach rechts (wie vor dem Ende einer Autobahn,
   * towardsEnd); wer nicht hinüberkommt, hält vor den Baken und wartet auf eine Lücke.
   */
  towardsWork(R, c) {
    const W = this.work;
    if (c.lane >= 2 || c.s < W.s0 - WORK.ordnen || c.s > W.s0 + BAU_LEN) return;
    // (wer weiter vorausschaut, als die Baustelle lang ist, sieht noch ihre Gasse: Dahinter wäre die Spur wieder offen)
    const zu = (spur, s) => ROAD.laneCenter(spur) - c.w / 2 - 0.4 < bauLeftLogical(Math.min(s - W.s0, BAU_LEN - BAU.out));
    this.einordnen(R, c, (s) => zu(c.lane, s));
    // Beide linken Spuren enden. Auch wer beim Aufbau gerade zum Überholen
    // ausschert, muss schon für das Ende seiner Zielspur bremsen. Im Kriechen
    // darf er weiter zur Seite rollen.
    const ziel = c.change?.to;
    if (ziel < 2 && c.speed > AUS.kriech && zu(ziel, haltepunkt(c))) c.closed = true;
  }

  startChange(c, to) {
    c.will = null;
    c.change = { from: c.lane, to, t: 0, k: 0, delay: rand(...(c.careless ? BLINKEN.unachtsam : BLINKEN.achtsam)), dur: rand(...DAUER[c.truck ? 1 : 0]), rueck: false, bis: 0, fest: false, wartet: false, warteT: 0, stockT: 0, eng: false };
  }

  /**
   * Blinker eines Wagens in diesem Bild: beim Spurwechsel in dessen Richtung (wer zurückzieht, nimmt ihn heraus), beim
   * Einordnen und beim Warten auf eine Lücke dorthin, der Drängler links, am Stauende, am Begleitfahrzeug und bei dem,
   * der zurücksetzen will und nicht kann (rueckWunsch), beide.
   * Beim Letzten im Stau geht das Warnen vor (c.ende): Wohin er möchte, zeigt er erst, wenn er wirklich hinauszieht;
   * wohin er muss (pflicht), sobald er rollt. Wer ihn hineinlässt, sieht seinen Wunsch auch so (laengs), und er selbst
   * ordnet sich ein, als hätte er ihn gezeigt (zeigte, seit zeigteAb): Das Warnen ändert am Fahren nichts.
   */
  blinker(c) {
    const ch = c.change;
    let b = 0;
    if (c.behavior === 'begleit') b = 2;
    else if (ch) b = ch.rueck ? 0 : ch.to < ch.from ? -1 : 1;
    else if (c.pflicht !== null) b = c.pflicht < c.lane ? -1 : 1;
    // Nach der Auffahrt weiterblinken, auch wenn einordnen das Ende des Streifens noch nicht sieht.
    else if (c.auf !== null && c.lane === 4) b = -1;
    else if (c.will !== null) b = c.will < c.lane ? -1 : 1;
    else if (c.draengt) b = -1;
    else if (c.weg && this.t < c.platzBis) b = 1;
    else if (this.t < c.warn || this.t < c.stauBis || c.rueckWunsch > 0) b = 2;
    if (b !== c.zeigte) {
      c.zeigte = b;
      c.zeigteAb = this.t;
    }
    if (c.ende && (ch ? ch.rueck : c.pflicht === null || c.speed < STAND_V)) b = 2;
    // Wer nach dem Stauende schon die Richtung zeigt, nimmt die alte Stauwarnung danach nicht wieder auf.
    // Andere Warnungen, etwa bei einer Notbremsung, bleiben unabhängig davon.
    if (b !== 2) c.stauBis = 0;
    if (b === c.blink) return;
    c.blink = b;
    c.v.setBlink(b);
  }

  /** Der Wagen c warnt sek Sekunden lang mit dem Warnblinker (game/lafamila.js: jemand hat dem Hausmeister gehupt). */
  warnt(c, sek) {
    c.warn = Math.max(c.warn, this.t + sek);
  }

  /** Megafon-Durchsage: Autos vor dem Spieler machen Platz. */
  megafon(player) {
    let n = 0;
    // Auf unserer Straße (weg) rückt der übrige Verkehr nach rechts.
    for (const c of this.cars) {
      const ds = c.s - player.s;
      if (!c.weg || c.halt || vomRufAusgenommen(c) || !(ds > 0 && ds < WEG.platz.weit)) continue;
      c.platzBis = this.t + rand(...WEG.platz.dauer);
      n++;
    }
    // (von der Autobahn nur, wenn Mini Adam auf ihr fährt – siehe police)
    if (!this.dabei()) return n;
    const R = this.hin;
    R.cars = this.cars;
    const P = (R.P = this.lage(player));
    for (const c of this.cars) {
      const ds = c.s - player.s;
      if (ds > 0 && ds < 160 && Math.abs(c.x - P.x) < 2.6 && !c.change && c.lane <= 3 && !c.halt) {
        if (vomRufAusgenommen(c) || inBaugasse(this.work, c)) continue;
        // Vor der letzten Ausfahrt wie in decide: nur noch nach rechts. Links endet die Spur womöglich während des Wechsels.
        const ende = this.end && c.s > this.end.fs - END_ROOM;
        // nur auf freie Nachbarspuren ausweichen; bei Gleichstand lieber nach rechts
        const nachbarn = ende ? [c.lane + 1] : [c.lane + 1, c.lane - 1];
        const opts = nachbarn.filter((l) => l >= (c.truck ? 2 : 0) && l <= 3 && !this.workClosed(l, c.s, WORK.look) && this.ausscherbar(R, c, l) && this.passt(R, c, l, 'schlampig'));
        const to = opts.sort((a, b) => Math.abs(ROAD.laneCenter(b) - player.x) - Math.abs(ROAD.laneCenter(a) - player.x))[0];
        if (to !== undefined) {
          c.will = null;
          c.change = { from: c.lane, to, t: 0, k: 0, delay: 0.3, dur: 1.8, rueck: false, bis: 0, fest: true, wartet: false, warteT: 0, stockT: 0, eng: false };
          // eine Weile auf der neuen Spur bleiben, statt per Rechtsfahrgebot gleich zurückzuziehen (auch die
          // Unachtsamen wechseln so lange nicht „einfach so“ zurück, und niemand, weil er dort bremsen muss: decide)
          c.ruhe = c.launeAb = c.megafonBis = this.t + 10 + rand(0, 5);
          n++;
        }
      }
    }
    return n;
  }

  /** Elefantenrennen: zwei Lkw nebeneinander auf den rechten Spuren (null: kein Platz, später erneut versuchen). */
  elefantenrennen(sPlayer) {
    // Ein anderes Muster oder ein Spurwechsel am bisherigen Einsatzort hat Vorrang.
    const spuren = [2, 3, 4];
    if (!this.musterPlatz(sPlayer + 360, sPlayer + 480, spuren)) return null;
    // Eine freie Lücke für beide Lkw suchen, ohne dafür einen Wagen aus dem Bild zu
    // nehmen. Erst am Rand des Dunsts beginnen (beide Hecks jenseits der 430 m), bis
    // dorthin, wo auch der Schwertransport startet. Sonst 500 m später erneut versuchen.
    const versatz = 3;
    let s = sPlayer + 450;
    while (this.musterPlatz(s - versatz - 60, s + 60, spuren)?.length !== 0) {
      s += 10;
      if (s > sPlayer + 650) return null;
    }
    const a = this.spawn(s, 3, { kind: 'lkw', speed: 84 * KMH, behavior: 'elefant' });
    // Der Überholer beginnt drei Meter dahinter. Bei 0,6 km/h Unterschied sind sie nach 18 s gleichauf.
    const b = this.spawn(s - versatz, 2, { kind: 'lkw', speed: 84.6 * KMH, behavior: 'elefant' });
    // nach 26 s Spielzeit (die Pause und Szenen halten sie an) fahren beide wieder wie alle (update)
    a.elefantUntil = b.elefantUntil = this.t + 26;
    return [a, b];
  }

  /**
   * Verkehrsmuster (game/parts/ereignisse.js): eine Kolonne Wohnmobile auf der rechten Spur, ein Drängler von hinten,
   * ein Schwertransport mit Begleitfahrzeug. Kolonne und Schwertransport räumen sich den Platz voraus frei und
   * fahren nach until Sekunden wieder wie alle (Wohnmobile, Drängler) – der Schwertransport bleibt, bis er hinter dem
   * Spieler verschwindet.
   * musterPlatz liefert die gewöhnlichen Wagen dort. Hat einer eine Rolle (ein anderes Muster, die Polizei) oder
   * fährt er schon auf unserer Straße hinter dem Ende der Autobahn (weg), liefert die Prüfung null, und das
   * Muster kommt diesmal nicht (die Aufrufer versuchen es später). (Audit 11, R36-V1, 20.12.2026: Bis dahin räumte jedes
   * Muster ab, was dort fuhr – das Elefantenrennen den Schwertransport samt Begleitfahrzeug oder Wohnmobile einer
   * Kolonne, die Kolonne einen der beiden Elefanten, 400 bis 500 m vor Mini Adam im Bild, und vom reisenden Brunnen, über
   * den der Chat gerade schrieb, blieb nichts zum Anhupen.)
   */
  musterPlatz(von, bis, lanes) {
    const weg = [];
    for (const c of this.cars) {
      if (c.s <= von || c.s >= bis) continue;
      if (!lanes.includes(c.lane)) {
        // Noch auf der Nachbarspur, aber schon unterwegs zu uns, oder die Karosserie ragt beim
        // Hinauswechseln noch herein. Den Nachbarn behalten und das ganze Muster verschieben.
        if (lanes.some((l) => laneOverlap(c, l) || c.change?.to === l)) return null;
        continue;
      }
      if (c.behavior !== 'normal' || c.weg) return null;
      weg.push(c);
    }
    return weg;
  }

  clearAt(s, lanes, span = 60) {
    const weg = this.musterPlatz(s - span, s + span, lanes);
    if (!weg) return false;
    for (const c of weg) this.releaseVehicle(c.v);
    if (weg.length) this.cars = this.cars.filter((c) => !weg.includes(c));
    return true;
  }

  /** Urlaubszeit: n Wohnmobile hintereinander auf der rechten Spur, gemütlich und ohne zu überholen (null: clearAt). */
  kolonne(sPlayer, n = 4) {
    // Bis 430 m ist das Heck voraus noch im Bild. Dann erst 30 m weiter suchen.
    // Auch dort darf die Kolonne keine andere Rolle oder einen Spurwechsel verdrängen.
    let s = sPlayer + 480;
    const span = n * 16 + 60;
    const pruefen = () => this.musterPlatz(s + n * 14 - span, s + n * 14 + span, [3]);
    const imBild = (c) => c.s - c.len / 2 <= sPlayer + 430;
    const dort = pruefen();
    if (!dort) return null;
    if (dort.some(imBild)) {
      s += 30;
      const weiter = pruefen();
      if (!weiter || weiter.some(imBild)) return null;
    }
    if (!this.clearAt(s + n * 14, [3], span)) return null;
    const out = [];
    for (let i = 0; i < n; i++) {
      const c = this.spawn(s + i * 28, 3, { kind: 'wohnmobil', speed: (92 + i * 0.4) * KMH, behavior: 'kolonne' });
      c.cruise = c.v0;
      c.elefantUntil = this.t + 70;
      // (sie fahren als Kolonne dicht hintereinander: 28 m von Mitte zu Mitte sind bei ihrem Tempo 0,8 s)
      c.TSonst = c.f.T;
      c.f.T = c.T = KOLONNE_T;
      out.push(c);
    }
    return out;
  }

  /** Ein Drängler von hinten auf der Spur des Spielers (nur links, nie hinter einer Baustelle). Liefert ihn oder null. */
  draengler(player) {
    const lane = Math.round((player.x - this.shiftAt(player.s) - ROAD.laneCenter(0)) / ROAD.laneWidth);
    if (lane < 0 || lane > 1 || this.work) return null;
    const s = this.begin !== null ? Math.max(player.s - 160, this.begin + 40) : player.s - 160;
    // Das Anfangstempo setzt freie Fahrt bis zum Spieler voraus, auch wenn
    // ein Nachbar bisher nur in diese Spur blinkt.
    const von = s - 40;
    if (s > player.s - 80 || !this.laneFree(lane, (von + player.s) / 2, (player.s - von) / 2)) return null;
    const c = this.spawn(s, lane, { kind: 'sport', speed: Math.max(player.speed + 12, 210 * KMH), behavior: 'draengler', careless: true });
    // Gleich hinter einer Auffahrt bleiben bisweilen nur 80 statt 160 m Anlauf. Bei 210 km/h
    // reicht dort selbst eine sofortige Vollbremsung nicht mehr. Nur so schnell einsetzen, wie Platz ist.
    const platz = player.s - s - (player.len + c.len) / 2 - DRANG.abstand + bremswegAdam(player.speed);
    c.speed = Math.min(c.speed, Math.sqrt(2 * DRANG.bNot * platz));
    c.v0 = 240 * KMH;
    c.cruise = 200 * KMH;
    c.TSonst = c.f.T;
    c.f.T = c.T = DRAENGLER_T;
    c.passed = true;
    c.free = false;
    c.elefantUntil = this.t + 30;
    return c;
  }

  /** Drängler: dicht auf, links blinken (blinker); hat der Spieler die Spur verlassen, darf er vorbei. */
  draengle(c, P) {
    const ds = P.s - c.s;
    const same = laneOverlap(P, c.lane);
    const behind = ds > 0 && ds < 60 && same;
    c.draengt = behind;
    c.close = behind && ds < 25;
    // (Platz gemacht: Der Spieler ist von seiner Spur, solange er dicht dahinter war)
    if (!same && ds > 0 && ds < 80) c.free = true;
  }

  /** Schwertransport: ein Brunnen auf dem Tieflader, rechts mit 60 km/h, dahinter sein Begleitfahrzeug mit Warnlicht (null: clearAt). */
  schwertransport(sPlayer) {
    const s = sPlayer + 650;
    if (!this.clearAt(s, [2, 3], 90)) return null;
    const a = this.spawn(s, 3, { kind: 'schwer', speed: 60 * KMH, behavior: 'schwer' });
    const b = this.spawn(s - 30, 3, { kind: 'begleit', speed: 60 * KMH, behavior: 'begleit' });
    a.v0 = 60 * KMH;
    b.v0 = 62 * KMH;
    return [a, b];
  }

  /** Polizei Gifhorn kommt von hinten auf der Überholspur. */
  police(sPlayer, text, vPlayer = 0, { ehrenrunde = false } = {}) {
    // Nur auf der Autobahn, auf der Mini Adam fährt (auf der Rampe an ihrem Ende noch: rampe). Audit 11, R9-V2,
    // 19.12.2026: Die Sammelaktion „Ehrenrunde der Polizei Gifhorn“ endet auch auf der Landstraße, im Ort oder im
    // Ladepark – dann kam die Polizei auf den passiven Verkehr einer Autobahn, die gerade niemand sieht: 14 s Martinshorn
    // aus einem unsichtbaren Streifenwagen, und der Chat schrieb über sie (Testfahrt 11.12.2026: „Ich höre oft eine
    // Polizeisirene, aber sehe keine Polizei“). Ebenso das Megafon: Es schickte Wagen dieser Autobahn zur Seite, und der
    // Rand meldete sie („2 Fahrzeuge machen Platz“).
    if (!this.dabei()) return null;
    // einzige Rücksicht auf die freigeschaltete Spur: Dort säße sie Mini Adam sonst im Nacken
    const lane = this.leftOpen ? 1 : 0;
    // nicht vor dem Beginn dieser Autobahn (dort ist keine Straße): bis 40 m dahinter, und reicht das nicht für einen
    // Anlauf von hinten, kommt sie diesmal nicht
    let s = this.begin !== null ? Math.max(sPlayer - 170, this.begin + 40) : sPlayer - 170;
    const grenze = this.end ? Math.min(sPlayer - 60, this.end.fs - 2 * END_ROOM) : sPlayer - 60;
    // Wie beim schnellen Nachschub auch Blinkende berücksichtigen. Sonst setzt die Polizei
    // im Spiegel einen Wagen zurück. Ohne Lücke wartet die bezahlte Ehrenrunde (sobald).
    const abstand = 40;
    if (ehrenrunde) {
      // Hinter einem langsameren Wagen kann die bezahlte Runde schon wieder vorbei sein,
      // bevor sie auch nur in Hörweite kommt. Dann erst vor diesem Wagen suchen.
      for (const c of this.cars) {
        if (c.s >= sPlayer + abstand || c.speed >= vPlayer) continue;
        if (laneOverlap(c, lane) || c.change?.to === lane) s = Math.max(s, c.s + c.len + abstand + 1e-6);
      }
    }
    if (s > grenze || this.workClosed(lane, s, 600)) return null;
    // Das Wunschtempo bleibt höher als das des Spielers, damit die Sirene auch vorbeikommt.
    // Das Anfangstempo hängt dagegen von der Lücke ab, auch bei der bezahlten Runde.
    const v = Math.max(185 * KMH, vPlayer + POLICE_GAIN);
    const laenge = CAR_TYPES.kombi.L;
    const hier = (o) => laneOverlap(o, lane) || o.change?.to === lane;
    const freiBei = (o, d) => Math.max(0, d - (o.len + laenge) / 2 - FAHRER.luecke.min);
    const mehr = (o, d) => Math.sqrt(2 * FAHRER.sicher * freiBei(o, d));
    const p = this.hin.P;
    const gleicheSpur = laneOverlap(p, lane);
    const anlauf = (ort) => {
      if (!this.laneFree(lane, ort, abstand)) return null;
      let tempo = v;
      // Mini Adam steht separat von den NPCs. Er kann sofort mit den stärksten Bremsen anhalten.
      if (gleicheSpur) {
        const weg = freiBei(p, sPlayer - ort) + bremswegAdam(Math.max(0, p.speed));
        tempo = Math.min(tempo, Math.sqrt(2 * FAHRER.bNot * weg));
      }
      for (const o of this.cars) if (o.s > ort && hier(o)) {
        const d = o.s - ort;
        tempo = Math.min(tempo, Math.max(0, o.speed) + mehr(o, d));
        // Der Wagen dazwischen bremst dann ebenfalls. Beide Anhaltewege vergleichen,
        // mit einer Sechstelsekunde Reserve wie in laengs.
        if (gleicheSpur && o.s < sPlayer) {
          // Reicht die Bremse nur mit Ausweichen, darf das Blaulicht den Wechsel nicht stören.
          const platz = sPlayer - o.s - (p.len + o.len) / 2 - 0.5 + bremswegAdam(Math.max(0, p.speed));
          if (o.speed > STAND_V && o.speed ** 2 > 2 * FAHRER.bNot * platz) return null;
          const rest = Math.max(0, freiBei(o, d) - v / 6);
          tempo = Math.min(tempo, Math.sqrt(o.speed ** 2 + 2 * FAHRER.bNot * rest));
        }
      }
      // Wer schon hinter der Lücke ist, muss sein Mehrtempo noch abbauen können.
      for (const o of this.cars) if (o.s < ort && hier(o)) {
        const d = ort - o.s;
        if (o.speed > tempo + mehr(o, d)) return null;
        // Bremst die Streife hinter Mini Adam, muss auch der Hintermann anhalten können.
        if (gleicheSpur && o.speed > tempo) {
          const rest = Math.max(0, freiBei(o, d) - o.speed / 6);
          if (o.speed ** 2 > tempo ** 2 + 2 * FAHRER.bNot * rest) return null;
        }
      }
      return tempo;
    };
    let los = anlauf(s);
    if (los === null) {
      // Jede mögliche Lücke beginnt am Ende des Abstands zu einem Wagen.
      // Auch schmale Lücken treffen, unabhängig von der Reihenfolge im Feld.
      let frei = Infinity;
      for (const c of this.cars) {
        if (c.s >= grenze) continue;
        const ab = Math.min(grenze, c.s + c.len + abstand + 1e-6); // Rundung am Rand
        if (ab <= s || ab >= frei) continue;
        const tempo = anlauf(ab);
        if (tempo === null) continue;
        frei = ab;
        los = tempo;
      }
      if (frei > grenze || this.workClosed(lane, frei, 600)) return null;
      s = frei;
    }
    this.policeText = text;
    const car = this.spawn(s, lane, { kind: 'polizei', speed: los, v0: v, behavior: 'polizei' });
    // im Einsatz: Sie bleibt auf ihrer Spur, statt sich rechts einzuordnen, und nimmt auf niemanden Rücksicht – die
    // anderen machen ihr Platz (decide, Blaulicht)
    car.ehrenrunde = ehrenrunde;
    car.f.rechts = 0;
    car.f.hoef = 0;
    car.passed = true; // kommt von hinten – erst wenn sie vorbei ist, kann man sie überholen
    return car;
  }

  /**
   * Wer auf der Straße von Mini Adam fährt, bis range Meter voraus: für die Spuransicht des Mittelbildschirms. An einer
   * gewöhnlichen Ausfahrt niemand (deren Autobahn liegt woanders), hinter dem Ende einer Autobahn, wer mit ihm hinausfuhr.
   */
  nearby(player, range = 130) {
    const out = [];
    for (const c of this.cars) {
      const ds = c.s - player.s;
      if (!(ds > -25 && ds < range) || !(c.weg || this.dabei())) continue;
      out.push({ dx: c.x + (c.weg ? 0 : this.shiftAt(c.s)), ds, len: c.len, w: c.w, kind: c.kind, brake: c.brake });
    }
    return out;
  }
}

// Baustelle: lead so weit vor der Verengung sind die linken Spuren für neue Fahrzeuge und Spurwechsel schon zu,
// look so weit schaut ein Fahrer voraus, bevor er nach links wechselt; v Tempo in der Baustelle, dec sanftes Bremsen.
// ordnen: so weit davor beginnt das Einordnen nach rechts (wann genau, bestimmt einordnen nach dem Tempo), gasse: so
// weit vor der Verengung wechselt auf den offenen Spuren niemand mehr (und nicht, bis die Gasse sich wieder öffnet)
// (look + lead = ordnen: Wo das Einordnen beginnt, zieht auch niemand mehr nach links – bis zum Zweiten Blick am
// 17.12.2026 blieben mit look 400 dazwischen 50 m, in denen einer noch auf eine Spur zog, die er gleich räumen musste)
const WORK = { lead: 250, look: 450, v: 80 * KMH, dec: 1.0, ordnen: 700, gasse: 30 };

/** Das Gespann bleibt auch nach der letzten Ausfahrt zusammen. */
function vomRufAusgenommen(c) {
  return c.behavior === 'elefant' || c.behavior === 'begleit' || c.behavior === 'schwer';
}

// Bei 670 m öffnet sich die Gasse links, rechts stehen noch bis 712 m Baken.
// Die letzte aus demselben Plan wie die Szenerie nehmen, samt Fuß (bis 36 cm beim Fass).
const BAKEN_ENDE = bakenBetween(BAU_LEN - BAU.out, BAU_LEN).reduce(
  (ende, b) => b.side > 0 ? b.u + 0.4 : ende, BAU_LEN - BAU.out,
);

/** Erst wenn auch das ausschwenkende Heck an den Baken vorbei ist, darf er Platz machen. */
function inBaugasse(W, c) {
  return W && c.s > W.s0 - WORK.gasse && c.s - c.len / 2 <= W.s0 + BAKEN_ENDE;
}

/** Höchsttempo vor und in der Baustelle: sanft herunter auf WORK.v, dahinter wieder frei. */
function workSpeed(c, W, weg = 0) {
  const u = c.s - W.s0;
  if (u > BAU_LEN) return Infinity;
  return Math.sqrt(WORK.v * WORK.v + 2 * WORK.dec * Math.max(0, -u - weg));
}

// so viel schneller als Mini Adam fährt die Polizei mindestens heran (m/s, 60 km/h): Sie ist in gut zehn Sekunden vorbei
const POLICE_GAIN = 60 * KMH;
// Abstand in Sekunden: die Wohnmobile einer Kolonne untereinander, der Drängler hinter jedem
const KOLONNE_T = 0.8;
const DRAENGLER_T = 0.35;
// Nur der drängelnde Sportwagen hat diese Notbremse (m/s²). Adam kann die stärksten Sportbremsen haben.
// Nach dem Wiedereinscheren je fehlendem Meter Bremsweg 0,7 m/s² verzögern.
// So baut er schon vor Adams Vollbremsung den nötigen Abstand auf (#541).
const DRANG = { abstand: 10, b: 7, bNot: 12.5, reserve: 0.7 };
const bremswegAdam = v => (v * v) / (2 * brakeDecel(2, 0));

// so weit vor der letzten Ausfahrt einer endenden Autobahn kommen keine Fahrzeuge mehr hinzu und alle ordnen sich rechts ein
const END_ROOM = 650;
// END_SLOW Meter vor ihr rollen alle nur noch mit END_V, dem Tempo der Rampe: schneller reicht die Verengung nicht,
// um Spur für Spur nach rechts zu kommen oder vor der Sperrfläche zu halten (towardsEnd)
const END_SLOW = 250;
const END_V = 80 * KMH;
// so viel Fahrbahn links der Spurmitte braucht, was vor der Sperrfläche auf einer Spur liegen soll (laneOpen)
const LANE_CLEAR = 1.4;

/**
 * XXL: Höchsttempo vor dem Ende einer Autobahn (E = traffic.end) – wie vor einer Kurve so früh gedeckelt, dass
 * sanftes Bremsen bis END_SLOW vor der letzten Ausfahrt genügt; von dort an gilt END_V (dahinter: wegTempo).
 */
function endSpeed(c, E, weg = 0) {
  const dec = (c.truck ? CURVE.truck : CURVE.car).dec;
  return Math.sqrt(END_V * END_V + 2 * dec * Math.max(0, E.fs - END_SLOW - c.s - weg));
}

/**
 * Höchsttempo, mit dem das Fahrzeug d Meter vor dem Spieler jetzt fahren darf, damit es jede Kurve der nächsten
 * CURVE.look Meter mit sanftem Bremsen bequem nimmt (Infinity: keine Grenze). Lkw zusätzlich langsamer am Berg.
 * dir: Fahrtrichtung entlang d (+1 mit dem Spieler, −1 Gegenverkehr).
 * weg: auch die nächsten so vielen Meter berücksichtigen, wie bei workSpeed und endSpeed (bremsraum).
 */
function curveSpeed(c, d, dir = 1, weg = 0) {
  const C = c.truck ? CURVE.truck : CURVE.car;
  let v = Infinity;
  for (let u = 0; u <= CURVE.look + weg; u += 25) {
    const k = Math.abs(curveAt(d + dir * u, _cf).k);
    if (k < 1e-5) continue;
    v = Math.min(v, Math.sqrt(C.lat / k + 2 * C.dec * Math.max(0, u - weg)));
  }
  if (c.truck) {
    const g = dir * curveAt(d, _cf).g;
    if (g > 0.02) v = Math.min(v, c.v0 - (g - 0.02) * 100 * CURVE.climb * KMH);
  }
  return v;
}

function halberQuerschnitt(o) {
  return (o.w * Math.abs(Math.cos(o.gier)) + o.len * Math.abs(Math.sin(o.gier))) / 2;
}

// Ein schräg stehender Wagen ragt mit Nase und Heck in die Nachbarspuren.
// Beim Anfahren zählt noch das ausschwenkende Heck. Die Nase sieht ein
// achtsamer Hintermann schon über V.kommt. Der Unachtsame übersieht das
// Einscheren, muss aber bremsen, sobald der Bug wirklich im Weg steht.
function halbeSpurbreite(o, c) {
  if (!o.gier || o.speed >= AUS.kriech || (!c.careless && o.speed > STAND_V && (c.x - o.x) * o.gier >= 0)) return o.w / 2;
  return halberQuerschnitt(o);
}

function laneOverlap(o, lane, h = o.w / 2) {
  const c = ROAD.laneCenter(lane);
  const lo = Math.max(o.x - h, c - 1.875);
  const hi = Math.min(o.x + h, c + 1.875);
  return hi - lo > 0.35;
}

function pickLane() {
  const r = VERKEHR.random();
  return r < 0.17 ? 0 : r < 0.4 ? 1 : r < 0.66 ? 2 : 3;
}

// (eingehängt um jeden Weg, auf dem der Verkehr würfelt, auch über rand/chance aus util.js und beim Bau)
{
  const f = Traffic.prototype.acquire;
  Traffic.prototype.acquire = function (...args) {
    return mitZufall(BAU_ZUFALL, () => f.apply(this, args));
  };
}
for (const name of ['spawn', 'spawnOncoming', 'populate', 'update', 'megafon', 'elefantenrennen', 'kolonne', 'draengler', 'schwertransport', 'police']) {
  const f = Traffic.prototype[name];
  Traffic.prototype[name] = function (...args) {
    return mitZufall(VERKEHR, () => f.apply(this, args));
  };
}

export { laneOverlap, KMH };
