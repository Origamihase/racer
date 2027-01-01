// Was in einem Dorf an der Landstraße zwischen dem Asphalt und der ersten Häuserreihe liegt (24.12.2026): Gehweg, Hecken, Zäune
// und Mauern, Hoftore, die Wege zu den Haustüren und die Einfahrten. Standen die Häuser ohne das alles auf der Wiese, sah auch
// das schönste Dorf aus wie ausgekippt. Was zu welcher Gegend gehört, steht in VORN (gesehen auf Fotos, plan/GEGENDEN.md, „Die
// Dörfer“): gestutzte Hecken in Drenthe, Staketen vor hessischem Fachwerk, Mauern aus Feldstein in den Cotswolds, Hofmauern mit
// Tor im Osten und Süden, offener Rasen mit Briefkasten in Texas.
//
// Rein rechnerisch, in (d, s) wie dorf.js: d Meter nach außen ab der Kante des Straßenbands, s Meter die Strecke entlang. Die
// Stücke der Zäune sind Instanzen (kit/dorfgarten.js), Gehweg und Wege baut roadkit.js mit der Straße.
import { EINGANG } from '../kit/dorfeingang.js';
import { STUECK, TOR } from '../kit/dorfgarten.js';
import { GARTENFARBEN } from '../kit/palette.js';
import { stil } from '../kit/stil.js';
import { waehle } from './gegend.js';
import { VIS } from './querschnitt.js';

/** Vom Asphalt der Landstraße bis zur Kante ihres Bands (d = 0). */
export const BANKETT = VIS.land.verge;
/**
 * Der Gehweg je Dorfform, von … bis (d): neben dem Grünstreifen am Gartenzaun, im Straßendorf vor den Häusern, im engen Dorf vom
 * Asphalt bis an ihre Wände, mit einem gepflasterten STREIFEN (m) an der Bordkante. Vor Einzelhöfen und in Hufendörfern gibt es
 * keinen.
 */
export const GEHWEG = { haufen: [-2.1, -0.1], siedlung: [-2.1, -0.1], strasse: [0.1, 2.1], eng: [-BANKETT, 1.2] };
export const STREIFEN = { eng: 1.5 };
/** Hier steht der Zaun (hinter dem Gehweg); ein Garten dahinter lohnt ab so viel Tiefe. */
const zaunAb = (form) => Math.max(0, GEHWEG[form]?.[1] ?? 0) + 0.42;
const GARTENTIEFE = 1.8;
const STUMMEL = 3.4;
const BEET = 2.2;
/** Breiter ist zwischen zwei Häusern im engen Dorf und im Straßendorf nicht zugebaut: Dort ist eine Gasse oder ein Garten. */
const HOFLUECKE = 14;

/** Farben, mit denen die Instanz streicht, was ihr Modell offen lässt (kit/dorfgarten.js). Ohne Eintrag: der Putz des Dorfs. */
const F = Object.fromEntries(Object.entries(GARTENFARBEN).map(([k, v]) => [k, v.map((hex) => stil(hex))]));

/**
 * Beläge der Wege und Einfahrten (roadkit.js): Platten und Pflaster sind dieselben Steine wie auf dem Gehweg der Gegend
 * (kit/steckbrief.js PAVES). Was keine Steine hat, liegt im Netz der Äcker: Farbe (sRGB), Muster (fieldtex.js) und alle wie viel
 * Meter es sich wiederholt.
 */
const B = (rgb, muster, je) => ({ rgb, muster, je });
export const BELAG = {
  platten: { stein: 'platte' },
  pflaster: { stein: 'pflaster' },
  kies: B([0.82, 0.77, 0.67], 'rasen', 6),
  asphalt: B([0.45, 0.45, 0.47], 'rasen', 6),
  beton: B([0.8, 0.78, 0.73], 'platten', 2),
  erde: B([0.72, 0.6, 0.45], 'rasen', 6),
};

/**
 * Vor den Häusern einer Gegend. zaun: { Name: Gewicht }, 'offen': kein Zaun · farbe: { Zaun: F } · pflaster: Belag des Gehwegs
 * (kit/steckbrief.js PAVES), null: keiner · weg, einfahrt: BELAG · hof: womit zwischen den Häusern zu ist (Straßendorf und enges
 * Dorf), tor: mit Hoftor · marken: { Name: Anteil der Dörfer }, was bei der Kirche steht (rundbank: unter der Dorflinde) · mast:
 * Fahnenmast im Garten · post: Briefkasten an der Einfahrt · bluete: Farben der Beete (F) · baum: was auf dem Kirchhof steht
 * (bestand.js ART).
 */
const V = (zaun, pflaster, o = {}) => ({
  zaun, pflaster, weg: 'platten', einfahrt: 'pflaster', hof: null, tor: false, marken: {}, mast: null, post: false, farbe: {}, bluete: F.blumen, baum: 'linde', ...o,
});
const GRUPPEN = [
  // --- Deutschland: Hecken im Norden, Staketen und Jägerzäune in der Mitte, Mauern am Wein, Naturholz im Süden
  ['altesland knicks heide moor muensterland', V({ hecke: 3, staketen: 1 }, 'klinker', { weg: 'pflaster', farbe: { staketen: F.weiss }, bluete: F.hortensien })],
  ['marsch nordseeinsel foehr', V({ hecke: 2, feldsteinmauer: 1 }, 'klinker', { weg: 'pflaster', farbe: { feldsteinmauer: F.granit }, bluete: F.hortensien })],
  ['niederrhein ruhrgebiet', V({ hecke: 2, ziegelmauer: 1 }, 'platten', { bluete: F.rosen })],
  ['bergisch sauerland siegerland westerwald mitte', V({ hecke: 2, jaegerzaun: 1 }, 'platten')],
  ['ostsee seen altmark', V({ staketen: 2, hecke: 1 }, 'kopf', { einfahrt: 'kies', hof: 'staketen', bluete: F.rosen })],
  ['brandenburg boerde leipzig', V({ jaegerzaun: 1, staketen: 2 }, 'kopf', { hof: 'staketen', tor: true })],
  ['spreewald', V({ staketen: 3, offen: 1 }, 'kopf', { einfahrt: 'kies' })],
  ['oberlausitz sachsen erzgebirge', V({ staketen: 2, hecke: 1 }, 'granit', { einfahrt: 'kies' })],
  ['harz weserbergland thueringerwald', V({ jaegerzaun: 1, staketen: 1 }, 'platten')],
  ['thueringen', V({ staketen: 2, jaegerzaun: 1 }, 'kopf', { hof: 'hofmauer', tor: true })],
  ['wetterau', V({ staketen: 1, hecke: 1 }, 'basalt', { hof: 'hofmauer', tor: true })],
  ['nordhessen vogelsberg rhoen spessart', V({ staketen: 2, jaegerzaun: 1 }, 'basalt')],
  ['mosel eifel hunsrueck', V({ feldsteinmauer: 2, hecke: 1 }, 'basalt', { hof: 'feldsteinmauer', farbe: { feldsteinmauer: F.schiefer } })],
  ['pfaelzerwald', V({ feldsteinmauer: 1, hecke: 1 }, 'platten', { farbe: { feldsteinmauer: F.sandstein } })],
  ['weinrhein weinstrasse', V({ gartenmauer: 1, hecke: 1 }, 'sand', { hof: 'hofmauer', tor: true, farbe: { gartenmauer: F.sandstein } })],
  ['mainfranken', V({ gartenmauer: 1, staketen: 1 }, 'sand', { hof: 'hofmauer', tor: true, farbe: { gartenmauer: F.kalk }, marken: { bildstock: 0.8 } })],
  ['kaiserstuhl rheinebene wuerttemberg alb bodensee', V({ hecke: 2, staketen: 1 }, 'platten', { hof: 'gartenmauer' })],
  ['schwarzwald', V({ staketen: 2, offen: 1 }, 'granit', { einfahrt: 'kies' })],
  ['reichswald mittelfranken fraenkischealb', V({ staketen: 2, hecke: 1 }, 'sand', { marken: { rundbank: 0.6 } })],
  ['oberschwaben oberpfalz bayerwald hallertau niederbayern', V({ staketen: 3, hecke: 1 }, 'granit', { einfahrt: 'kies', marken: { rundbank: 0.6, bildstock: 0.5 } })],
  ['oberland alpen oberoesterreich steiermark', V({ staketen: 2, hecke: 1 }, 'platten', { einfahrt: 'kies', marken: { rundbank: 0.6, bildstock: 0.6 } })],
  // --- Schweiz, Frankreich, Benelux
  ['mittelland berneroberland graubuenden savoyen', V({ hecke: 2, staketen: 1 }, 'granit')],
  ['elsass vogesen', V({ gartenmauer: 1, staketen: 1 }, 'sand', { hof: 'hofmauer', tor: true, farbe: { gartenmauer: F.sandstein } })],
  ['nordfrankreich landes picardie', V({ gartenmauer: 2, hecke: 1 }, 'platten', { einfahrt: 'kies', hof: 'hofmauer', bluete: F.rosen })],
  ['normandie', V({ hecke: 2, gartenmauer: 1 }, 'platten', { einfahrt: 'kies', bluete: F.hortensien })],
  ['bretagne', V({ feldsteinmauer: 2, hecke: 1 }, 'granit', { einfahrt: 'kies', farbe: { feldsteinmauer: F.granit }, bluete: F.hortensien })],
  ['ardennen', V({ feldsteinmauer: 1, hecke: 2 }, 'platten', { farbe: { feldsteinmauer: F.schiefer } })],
  ['polder veluwe limburg flandern', V({ hecke: 1 }, 'klinker', { weg: 'pflaster', hof: 'hecke', bluete: F.hortensien })],
  // --- Süden
  ['provence mittelmeer', V({ feldsteinmauer: 1, gartenmauer: 1 }, 'sand', { einfahrt: 'kies', hof: 'hofmauer', farbe: { feldsteinmauer: F.kalk }, bluete: F.lavendel, baum: 'zypresse' })],
  ['toskana apennin', V({ feldsteinmauer: 2, hecke: 1 }, 'sand', { einfahrt: 'kies', hof: 'hofmauer', farbe: { feldsteinmauer: F.kalk }, bluete: F.rosen, baum: 'zypresse' })],
  ['poebene sueditalien', V({ gartenmauer: 2, hecke: 1 }, 'granit', { hof: 'hofmauer', tor: true, bluete: F.oleander, baum: 'zypresse' })],
  ['meseta portugal andalusien kanaren', V({ gartenmauer: 1 }, 'granit', { hof: 'hofmauer', tor: true, bluete: F.oleander, baum: 'zypresse' })],
  ['atlantik', V({ feldsteinmauer: 1, hecke: 1 }, 'granit', { einfahrt: 'kies', farbe: { feldsteinmauer: F.granit }, bluete: F.hortensien, baum: 'platane' })],
  ['malta apulien dalmatien kroatien', V({ feldsteinmauer: 1 }, 'sand', { einfahrt: 'kies', hof: 'feldsteinmauer', farbe: { feldsteinmauer: F.kalk }, bluete: F.oleander, baum: 'zypresse' })],
  // --- Osten
  ['wien slawonien', V({ staketen: 1 }, 'platten', { hof: 'hofmauer', tor: true, marken: { bildstock: 0.6 } })],
  ['boehmen', V({ staketen: 2, gartenmauer: 1 }, 'granit', { hof: 'hofmauer', tor: true, marken: { bildstock: 0.6 } })],
  ['masowien schlesien pommern', V({ staketen: 2, ziegelmauer: 1 }, 'kopf', { hof: 'staketen', marken: { bildstock: 0.7 } })],
  ['litauen', V({ staketen: 1 }, null, { einfahrt: 'erde', hof: 'staketen', farbe: { staketen: F.bunt } })],
  // --- Norden
  ['daenemark', V({ hecke: 3, offen: 1 }, 'granit', { einfahrt: 'kies', mast: 'mastdaenemark', bluete: F.rosen })],
  ['schonen schweden', V({ staketen: 2, hecke: 1, offen: 1 }, 'granit', { einfahrt: 'kies', mast: 'mastschweden', farbe: { staketen: F.weiss }, bluete: F.rosen, baum: 'ahorn' })],
  ['norwegen', V({ staketen: 2, offen: 1 }, null, { einfahrt: 'kies', mast: 'mastnorwegen', farbe: { staketen: F.weiss }, bluete: F.rosen, baum: 'birke' })],
  ['finnland lappland', V({ staketen: 1, hecke: 1, offen: 1 }, null, { einfahrt: 'kies', mast: 'mastfinnland', farbe: { staketen: F.weiss }, bluete: F.rosen, baum: 'birke' })],
  // --- Britische Inseln
  ['england kent', V({ ziegelmauer: 1, hecke: 2 }, 'platten', { bluete: F.rosen, baum: 'eiche' })],
  ['nordengland', V({ ziegelmauer: 2, hecke: 1 }, 'granit', { hof: 'ziegelmauer', bluete: F.rosen, baum: 'eiche' })],
  ['cotswolds', V({ feldsteinmauer: 3, hecke: 1 }, 'sand', { einfahrt: 'kies', farbe: { feldsteinmauer: F.kalk }, bluete: F.rosen, baum: 'eiche' })],
  ['schottland', V({ feldsteinmauer: 1 }, 'granit', { hof: 'feldsteinmauer', farbe: { feldsteinmauer: F.granit }, baum: 'eberesche' })],
  ['irland', V({ gartenmauer: 1, feldsteinmauer: 1 }, 'granit', { hof: 'gartenmauer', farbe: { gartenmauer: F.weiss, feldsteinmauer: F.granit }, bluete: F.hortensien, baum: 'esche' })],
  // --- Übersee
  ['florida', V({ offen: 3, hecke: 1 }, 'platten', { weg: 'beton', einfahrt: 'beton', post: true, marken: { wasserkugel: 0.7 }, bluete: F.oleander, baum: 'palme' })],
  ['kalifornien', V({ offen: 1, hecke: 1 }, 'platten', { weg: 'beton', einfahrt: 'beton', bluete: F.oleander, baum: 'palme' })],
  ['suedstaaten louisiana', V({ offen: 2, staketen: 1 }, 'platten', { weg: 'beton', einfahrt: 'kies', post: true, marken: { wasserturm: 0.7 }, farbe: { staketen: F.weiss }, bluete: F.azaleen, baum: 'eiche' })],
  ['texas praerie', V({ offen: 3, staketen: 1 }, 'platten', { weg: 'beton', einfahrt: 'kies', post: true, marken: { wasserturm: 0.8 }, farbe: { staketen: F.weiss }, baum: 'eiche' })],
  ['neuengland', V({ staketen: 3, offen: 1 }, 'platten', { weg: 'beton', einfahrt: 'asphalt', post: true, farbe: { staketen: F.weiss }, bluete: F.hortensien, baum: 'ahorn' })],
  ['grosseseen pazifik', V({ offen: 2, staketen: 1 }, 'platten', { weg: 'beton', einfahrt: 'asphalt', post: true, marken: { wasserkugel: 0.7 }, farbe: { staketen: F.weiss }, baum: 'ahorn' })],
  ['rockies grossesbecken', V({ offen: 1 }, null, { weg: 'beton', einfahrt: 'kies', post: true, marken: { wasserturm: 0.4 }, baum: 'espe' })],
  ['suedwesten', V({ gartenmauer: 1, offen: 1 }, 'sand', { einfahrt: 'kies', post: true, farbe: { gartenmauer: F.lehm }, bluete: F.oleander, baum: 'zypresse' })],
  ['mexiko', V({ gartenmauer: 1 }, 'sand', { hof: 'gartenmauer', bluete: F.oleander, baum: 'zypresse' })],
  ['karibik', V({ staketen: 1 }, 'platten', { hof: 'staketen', farbe: { staketen: F.bunt }, bluete: F.oleander, baum: 'palme' })],
  ['jordanien', V({ feldsteinmauer: 1 }, 'sand', { einfahrt: 'kies', hof: 'hofmauer', farbe: { feldsteinmauer: F.kalk }, bluete: F.oleander, baum: 'olive' })],
  ['armenien', V({ feldsteinmauer: 1 }, 'kopf', { einfahrt: 'kies', hof: 'feldsteinmauer', farbe: { feldsteinmauer: F.tuff }, bluete: F.rosen, baum: 'obst' })],
  ['kap', V({ gartenmauer: 1, hecke: 1 }, 'platten', { farbe: { gartenmauer: F.weiss }, bluete: F.hortensien, baum: 'eiche' })],
  ['japan', V({ japanmauer: 1, hecke: 1 }, 'granit', { einfahrt: 'platten', hof: 'japanmauer', farbe: { japanmauer: [...F.weiss, ...F.lehm] }, bluete: F.azaleen, baum: 'sicheltanne' })],
];
const STANDARD = { hecke: F.laub, staketen: F.natur, jaegerzaun: F.jaeger, ziegelmauer: F.ziegel, briefkasten: F.weiss, bildstock: F.weiss };
export const VORN = Object.fromEntries(GRUPPEN.flatMap(([keys, v]) => keys.split(' ').map((k) => [k, v])));
/** Alles aus kit/dorfgarten.js, was in einem Dorf der Gegend key stehen kann. */
export function gartenArten(key) {
  const v = VORN[key] ?? VORN.mitte;
  const arten = new Set(['beet', ...Object.keys(v.zaun).filter((z) => z !== 'offen'), ...Object.keys(v.marken)]);
  if (v.hof) arten.add(v.hof);
  if (v.tor) arten.add('hoftor');
  if (v.mast) arten.add(v.mast);
  if (v.post) arten.add('briefkasten');
  return [...arten];
}

/**
 * Lage der Eingänge eines Hauses mit dem Grundriss { d, s } in (d, s): { tuer: [[d, s]], tor: [d, s, breit] oder null, seite: [d, s]
 * oder null }; keine, wenn seine Front nicht zur Straße zeigt. (Ein Haus lässt sich nicht spiegeln: Was rechts der Straße links in der
 * Front liegt, liegt auf der linken Seite auch links.)
 */
export function eingaenge(name, { d, s }, dreh, side) {
  const E = EINGANG[name];
  if (!E || Math.cos(dreh) < 0.9) return { tuer: [], tor: null, seite: null };
  const [c, n] = [Math.cos(dreh), Math.sin(dreh)];
  const ort = ([x, z]) => [d - c * z + side * n * x, s - n * z - side * c * x];
  return { tuer: (E.tuer ?? []).map(ort), tor: E.tor ? [...ort(E.tor), E.tor[2]] : null, seite: E.seite ? ort([E.seite[0] + Math.sign(E.seite[0]) * 1.1, E.seite[1]]) : null };
}

/**
 * Was vor der ersten Häuserreihe erste = [{ name, o (Grundriss), dreh, platz, kirche }] auf dem Stück a … b liegt (platz: offen, ohne
 * Garten; kirche: mit Mauer oder Zaun um den Kirchhof, auch im engen Dorf).
 * putz: Farben der Wände im Dorf. put(name, d, s, farbe, laengs, kehrt) stellt ein Stück Zaun, ein Tor, ein Beet, einen Mast oder
 * einen Briefkasten, laengs mal so lang wie sein Modell, kehrt: mit dem Rücken zur Straße; weg({ s0, s1, d0, d1, belag }) legt einen Weg, gehweg(s0, s1) einen Gehweg.
 */
export function vorgaerten(key, form, rnd, side, erste, a, b, { putz, put, weg, gehweg }) {
  const G = VORN[key] ?? VORN.mitte;
  const reihe = erste.map((h) => {
    const [hs, hd] = [Math.abs(h.o.a[1]) + Math.abs(h.o.b[1]), Math.abs(h.o.a[0]) + Math.abs(h.o.b[0])];
    return { ...h, s0: h.o.s - hs, s1: h.o.s + hs, vorn: h.o.d - hd };
  }).sort((p, q) => p.s0 - q.s0);
  if (!reihe.length) return;
  const eine = (liste) => liste[Math.floor(rnd() * liste.length)];
  const farbeVon = (name) => eine(name === 'beet' ? G.bluete : (G.farbe[name] ?? STANDARD[name] ?? putz));
  const zaunD = zaunAb(form);
  /** Von s0 bis s1 dicht, mit Stücken, die dafür ein wenig kürzer oder länger werden. */
  const zu = (name, d, s0, s1, farbe) => {
    const lang = (s1 - s0) / STUECK;
    if (lang < 0.35) return;
    const n = Math.max(1, Math.ceil(lang - 0.35));
    for (let k = 0; k < n; k++) put(name, d, s0 + ((k + 0.5) * (s1 - s0)) / n, farbe, lang / n);
  };
  const pfad = (s, breit, d1, belag) => weg({ s0: s - breit / 2, s1: s + breit / 2, d0: -BANKETT, d1, belag });
  if (GEHWEG[form] && G.pflaster) gehweg(Math.max(a, reihe[0].s0 - 5), Math.min(b, reihe.at(-1).s1 + 5));
  const enge = form === 'eng' || form === 'strasse';
  reihe.forEach((h, i) => {
    const [vor, nach] = [reihe[i - 1], reihe[i + 1]];
    if (h.platz) return;
    const { tuer, tor, seite } = eingaenge(h.name, h.o, h.dreh, side);
    // was in der Front offen bleibt: [von, bis]
    const offen = tuer.map(([d, s]) => (pfad(s, 1.2, d, G.weg), [s - 0.7, s + 0.7]));
    if (tor) {
      pfad(tor[1], tor[2] + 0.2, tor[0], G.einfahrt);
      offen.push([tor[1] - tor[2] / 2 - 0.2, tor[1] + tor[2] / 2 + 0.2]);
    }
    if (seite) {
      pfad(seite[1], 2, seite[0] + 0.9, G.weg);
      offen.push([seite[1] - 1.1, seite[1] + 1.1]);
    }
    // Beete an der Hauswand, neben Tür und Tor, wo zwischen Gehweg und Wand Platz ist
    if (!h.kirche && h.vorn - zaunD > 0.5) {
      const frei = [...offen.map(([p, q]) => [p - 0.3, q + 0.3]), [h.s1 - 0.5, Infinity]].sort((p, q) => p[0] - q[0]);
      let von = h.s0 + 0.5;
      for (const [p, q] of frei) {
        const rest = p - von - BEET;
        if (rest > 0 && rnd() < 0.55) put('beet', h.vorn - 0.05, von + BEET / 2 + rnd() * rest, farbeVon('beet'), 1, rnd() < 0.5);
        von = Math.max(von, q);
      }
    }
    if (enge && !h.kirche) {
      // Haus an Haus: Zwischen zwei Nachbarn ist zu, mit einem Tor, wo ein Wagen durchpasst
      const luecke = nach ? nach.s0 - h.s1 : 0;
      if (!G.hof || nach?.platz || luecke < 0.6 || luecke > HOFLUECKE) return;
      const d = Math.max(h.vorn, nach.vorn) + 0.7;
      const farbe = farbeVon(G.hof);
      if (!G.tor || luecke < 2.8) return void zu(G.hof, d, h.s1 - 0.1, nach.s0 + 0.1, farbe);
      const s = nach.s0 - Math.min(TOR / 2 - 0.25, luecke / 2);
      put('hoftor', d, s, farbeVon('hoftor'), 1);
      pfad(s, 2.6, d + 5, G.einfahrt);
      zu(G.hof, d, h.s1 - 0.1, s - TOR / 2 + 0.2, farbe);
      return;
    }
    // Garten vor dem Haus, von der Mitte zwischen den Nachbarn bis zur nächsten Mitte; neben einem Platz endet er am Haus
    const grenze = (n, eigen, fremd, weit) => (!n ? weit : n.platz ? (eigen * 2 + fremd) / 3 : (eigen + fremd) / 2);
    const u = Math.max(a, h.s0 - 5, grenze(vor, h.s0, vor?.s1, a));
    const o = Math.min(b, h.s1 + 5, grenze(nach, h.s1, nach?.s0, b));
    if (!tor && !seite && !h.kirche) {
      // ohne Tor in der Front fährt man neben dem Haus in den Hof
      const [li, re] = [h.s0 - u, o - h.s1];
      if (Math.max(li, re) > 3) {
        const s = re > li ? h.s1 + Math.min(1.9, re - 1.5) : h.s0 - Math.min(1.9, li - 1.5);
        offen.push([s - 1.4, s + 1.4]);
        pfad(s, 2.6, h.vorn + 6, G.einfahrt);
      }
    }
    offen.sort((p, q) => p[0] - q[0]);
    if (G.post && !h.kirche && offen.length) put('briefkasten', 1.1 - BANKETT, offen.at(-1)[1] + 0.35, farbeVon('briefkasten'), 1);
    if (G.mast && !h.kirche && h.vorn > 4 && rnd() < 0.4) put(G.mast, h.vorn - 1.8, h.s0 + (h.s1 - h.s0) * (rnd() < 0.5 ? 0.06 : 0.94), 0xffffff, 1);
    // (um den Kirchhof eine Mauer, wo es in der Gegend welche gibt)
    const zaun = (h.kirche && Object.keys(G.zaun).find((z) => z.endsWith('mauer'))) || waehle(G.zaun, rnd());
    if (zaun === 'offen' || h.vorn - zaunD < GARTENTIEFE) return;
    const farbe = farbeVon(zaun);
    let von = u;
    for (const [p, q] of [...offen, [o, o]]) {
      // (am Rand des Gartens kein einzelnes Stück, das neben der Einfahrt allein in der Wiese steht)
      if ((von > u && p < o) || p - von > STUMMEL) zu(zaun, zaunD, von, p, farbe);
      // dahinter noch ein Beet
      if (!h.kirche && h.vorn - zaunD > 3 && p - von > BEET + 1 && rnd() < 0.4) put('beet', zaunD + 0.85, von + BEET / 2 + 0.3 + rnd() * (p - von - BEET - 0.6), farbeVon('beet'), 1, rnd() < 0.5);
      von = Math.max(von, q);
    }
  });
}
