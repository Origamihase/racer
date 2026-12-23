// Terminals der Überfahrten (Fähre, Autozug, Eurotunnel, Luftfracht) für die Abschnitte 'term' der Fahrt (game/trip.js:
// J.term vor, J.termOut nach der Überfahrt): rein rechnerisch wie layout.js, damit ein Node-Test jeden Plan prüfen kann.
// Besitzer, 17.12.2026 (Karte „Sollen Gebote auch über Fähre, Eurotunnel oder Luftfracht führen?“, Option „Auch
// Luftfracht nach Übersee“): Gebote dürfen über jede Überfahrt führen, die Welt bekommt dafür Anleger. Vorher standen an
// jedem Terminal die Häuser eines deutschen Dorfs, auch am Frankfurter Flughafen und bei der Ankunft in New York.
//
// Der Wagen fährt durch: An der Abfahrt endet die Straße in der Fähre (die Heckklappe liegt auf dem Kai), in der
// Frachthalle der Luftfracht, unter dem Dach der Autozug-Verladung bzw. im Portal des Eurotunnels. Am Übergang zwischen
// den beiden Terminals blendet das Bild ab (main.js spiegelTick, world/spiegel.js), und drüben fährt der Wagen aus dem
// Bug derselben Fähre, aus der Frachthalle, unter dem Verladedach bzw. aus dem Portal. Die beiden Hälften stoßen am
// Übergang genau aneinander (beide Abschnitte liegen im selben Rahmen der Fahrt): zusammen eine Fähre von 148 m, eine
// Halle, ein Tunnel; das Hafenbecken reicht vom Kai der Abfahrt bis zum Kai der Ankunft.
//
// Lage wie im Ort (layout.js): u = Meter ab Abschnittsbeginn, z = −u, x seitlich wie im Straßenprofil „stadt“ (Fahrbahn
// 3,9 … 11,0, je 5 m Gehweg). Was über die Straße reicht (Schiff, Halle, Dach, Portal), steht mit seiner Mitte über der
// Straßenmitte TERM.cx und lässt innen TERM.inner zu jeder Seite frei: Fahrbahn und Gehwege baut der Straßenbau weiter
// (xxl/roadkit.js), im Schiff sind sie das Autodeck mit den Gehstegen an den Seiten.
import { STREET, rng, footprint, hashKey } from './layout.js';

const cx = (STREET.curbL + STREET.curbR) / 2;

/**
 * Maße (Meter). cx: Straßenmitte · inner: halbe lichte Weite über der Straße (Fahrbahn und Gehwege reichen 8,55 m) ·
 * ship: halbe Fähre je Terminal (len), halbe Breite außen (beam), Autodeck bis zur Decke (deck), Oberkante des
 * Hauptdecks (top), Kiel (keel), Klappe auf dem Kai (ramp), hochgeklapptes Bugvisier (visor: Länge, Winkel, Unterkante
 * an der Stirn über dem Wasser; terminal.js) · sea: Wasserspiegel (y), Fuß der Kaimauer (wall), so weit
 * reicht das Becken zu jeder Seite (reach), so weit greift es unter die Kante des Kais (over) · apron: Höhe des
 * Vorfelds (y), Reichweite zu jeder Seite je Art, Abstand vom Anfang bzw. Ende des Abschnitts · hall, shed, portal: Länge der
 * Frachthalle, des Verladedachs und des Tunnels bis zum Übergang, x: wie weit Dach bzw. Hügel zu beiden Seiten der
 * Straßenmitte reichen (sie liegen schief zu ihr: das Gleis liegt links; der Baustein hat seine Mitte in der Mitte
 * dazwischen); w, h: Breite und Höhe der Halle, y: Höhe des Verladedachs, road: lichte Höhe der Röhre der Straße ·
 * dach: Abfertigungsdach (Mitte bei u, Tiefe d längs, Unterkante y, Breite w um die Straßenmitte) · track: Gleis links
 * der Straßenmitte · wagon: Wagen samt Lücke.
 */
export const TERM = {
  cx,
  inner: 9.4,
  ship: { len: 74, beam: 10.5, deck: 5.6, top: 6.2, keel: -3.4, ramp: 7, visor: { len: 12, ang: 1.4, bot: 0.4 } },
  sea: { y: -1.6, wall: -3.2, reach: 1500, over: 0.3 },
  apron: { y: 0.03, reach: { faehre: 160, zug: 100, tunnel: 120, flug: 200 }, start: 12, end: 10 },
  hall: { len: 46, w: 44, h: 12.5 },
  shed: { len: 46, x: [-29, 11.5], y: 7.8 },
  portal: { len: 36, x: [-56, 30], road: 6.8 },
  dach: { u: 52, d: 12, y: 5.6, w: 2 * (9.4 + 1.0) },
  track: -24,
  wagon: 26.5,
};
const haelften = (beide, ab, an) => ({ ab: { ...beide, ...ab }, an: { ...beide, ...an } });
/**
 * Leuchten an den Decken (terminal.js), wie sie sich im Tesla spiegeln (world/dach.js, models/teslaStoff.js): quer nx Stück
 * alle dx Meter, die erste x Meter von der Kante x0 des Dachs, längs alle du Meter, die erste u Meter hinter seinem Anfang.
 * Jede ist quer 2 hx und längs 2 hu Meter groß. ab ist die Hälfte der Abfahrt, an die der Ankunft: Zusammen sind sie im Lack ein
 * Dach, deshalb geht das Raster über den Übergang hinweg gleichmäßig weiter. vor, bis: So weit vor und hinter dem Anfang hängen
 * welche (ohne: so weit wie das ganze Dach).
 */
const LEUCHTEN = {
  dach: { x: 4.4, dx: 4, nx: 4, hx: 1.1, u: 2.5, du: 3.5, hu: 0.3 },
  faehre: haelften({ x: 4.1, dx: 4.27, nx: 4, hx: 0.7, du: 4, hu: 0.15 }, { u: 4, bis: 2 * TERM.ship.len }, { u: 2, bis: TERM.ship.len }),
  tunnel: haelften({ x: 4.4, dx: 5, nx: 3, hx: 1.2, du: 6, hu: 0.2 }, { u: 3 }, { u: 3 }),
  // (die Halle hat vorn und hinten verschieden viel Abstand bis zur ersten; am Autozug zählen die beiden über der Straße)
  flug: haelften({ x: 7, dx: 10, nx: 4, hx: 1.6, du: 6, hu: 0.15 }, { u: 7, bis: 2 * TERM.hall.len - 4 }, { u: 3, vor: TERM.hall.len - 4, bis: TERM.hall.len - 4 }),
  zug: haelften({ x: 25, dx: 8, nx: 2, hx: 1.6, du: 11, hu: 0.2 }, { u: 7 }, { u: 5 }),
};

/** Art des Terminals: 'faehre', 'flug', 'zug' (Autozug) oder 'tunnel' (der Eurotunnel: so heißt seine Strecke der Karte). */
export function terminalArt(transit, label) {
  return transit === 'zug' && label === 'Eurotunnel' ? 'tunnel' : transit;
}

/** So lang ist, was am Übergang steht (Fähre, Halle, Dach, Tunnel), in Metern längs der Straße. */
export function vehicleLen(art) {
  return art === 'faehre' ? TERM.ship.len : art === 'tunnel' ? TERM.portal.len : art === 'zug' ? TERM.shed.len : TERM.hall.len;
}

/**
 * Was am Terminal über der Straße ein Dach hat, als Kästen { u0, u1 (Meter ab Abschnittsbeginn), x0, x1 (seitlich wie
 * die Straße), y (Unterkante bzw. Decke), hell (sie leuchtet: terminal.js C.soffit), licht (LEUCHTEN), zu (an beiden Seiten
 * stehen Wände) }: an der Abfahrt das
 * Abfertigungsdach, dann Autodeck der Fähre, Frachthalle, Verladedach bzw. die Röhre der Straße im Portal bis zum
 * Übergang; drüben dasselbe vom Anfang bis front. Darunter regnet es nicht (world/dach.js; Besitzer, 20.12.2026: „Das
 * seh ich als Fehler in der Spielwelt und sollte behoben werden“ – zum Regen im Autodeck, in der Halle, im Portal und
 * unter den Brücken). Der Raum dazwischen zählt nur, wo man innen fährt: In Wand, Rumpf und Hügel verdeckt die Tiefe
 * die Regenstriche ohnehin.
 */
export function terminalDaecher(art, arrival, len) {
  const out = [];
  const V = vehicleLen(art);
  if (!arrival) {
    const D = TERM.dach;
    out.push({ u0: D.u - D.d / 2, u1: D.u + D.d / 2, x0: cx - D.w / 2, x1: cx + D.w / 2, y: D.y, hell: true, licht: LEUCHTEN.dach });
  }
  const u0 = arrival ? 0 : len - V;
  const u1 = arrival ? V : len;
  const licht = LEUCHTEN[art][arrival ? 'an' : 'ab'];
  if (art === 'faehre') {
    // drüben ragt das hochgeklappte Bugvisier über den Kai: seine Unterkante an der Stirn (bot) steht so weit vor
    const V2 = TERM.ship.visor;
    const reach = arrival ? (TERM.ship.top - V2.bot) * Math.sin(V2.ang) : 0;
    out.push({ u0, u1: u1 + reach, x0: cx - TERM.ship.beam, x1: cx + TERM.ship.beam, y: TERM.ship.deck, licht, zu: true });
  }
  else if (art === 'flug') out.push({ u0, u1, x0: cx - TERM.hall.w / 2, x1: cx + TERM.hall.w / 2, y: TERM.hall.h, licht, zu: true });
  else if (art === 'tunnel') out.push({ u0, u1, x0: cx - TERM.inner, x1: cx + TERM.inner, y: TERM.portal.road, licht, zu: true });
  else out.push({ u0, u1, x0: cx + TERM.shed.x[0], x1: cx + TERM.shed.x[1], y: TERM.shed.y, hell: true, licht });
  return out;
}

/** Name des Gebäudes am Terminal (Tafel über dem Eingang). */
const HAUS = { faehre: 'Fährterminal', flug: 'Frachtterminal', zug: 'Autozug-Verladung', tunnel: 'Terminal' };
/** Bildzeichen der blauen Tafel an der Einfahrt (rest.js PICTO). */
const ICON = { faehre: 'ship', flug: 'plane', zug: 'train', tunnel: 'train' };
/** Farbe des Abfertigungsdachs je Art. */
export const DACH_FARBE = { faehre: 0x2f6fb0, flug: 0xf08a2c, zug: 0xd2453a, tunnel: 0x2f9e9a };
/** Frachtflugzeug (terminal.js frachtflugzeug): so weit hinter seinem Ursprung (der Spitze) endet die Plattform des
 * Hochladers vor der Ladeluke (die Luke liegt 8 m dahinter). */
const PLANE_HOLD = 7.85;
/** Hochlader (terminal.js hochlader): halbe Länge; er steht mit der Plattform an der Luke. */
const LOADER_HALF = 4.5;

const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];

/** Wer in den Wartespuren steht: alle Typen des Verkehrs, Wohnmobile öfter als dort (wer übersetzt, macht oft Urlaub). */
const WARTENDE = ['carSmall', 'carCompact', 'carCompact', 'carSedan', 'carEstate', 'carEstate', 'carVan', 'carVan', 'carSport', 'carDelivery', 'carCamper', 'carCamper'];

/**
 * Plan eines Terminals. opts: { infoOf, art (terminalArt), label (Name der Überfahrt auf der Karte: „Fähre“,
 * „Autozug“, „Eurotunnel“, „Luftfracht“), to (Ziel der Überfahrt, nur an der Abfahrt), arrival, len, seed }.
 * Ergebnis wie planPark (layout.js) für buildTown, dazu terminal = { art, arrival, len, front (u, wo das Fahrzeug
 * beginnt bzw. endet), quay (Kante des Kais oder null), sea ({ u0, u1 } oder null), apron ([{ x0, x1, u0, u1 }]),
 * marks ([{ x0, x1, u0, u1, col }]: Linien auf dem Vorfeld) } für den Boden (terminal.js buildTerminalGround) und das
 * Loch im Boden (xxl/towns.js).
 */
export function planTerminal(opts = {}) {
  const infoOf = opts.infoOf;
  const art = opts.art ?? 'faehre';
  const arrival = !!opts.arrival;
  const len = opts.len ?? (arrival ? 150 : 220);
  const label = opts.label ?? 'Fähre';
  const title = arrival ? HAUS[art] : `${label} nach ${opts.to ?? ''}`.trim();
  const rnd = rng(opts.seed ?? hashKey(title + (arrival ? ':an' : ':ab')));
  const items = [];
  const add = (name, x, y, z, ry, o = {}) => {
    const info = infoOf(name);
    const it = { name, x, y, z, ry, ...o };
    if (o.tint === undefined && info.tints && info.tints.length > 1) it.tint = pick(rnd, info.tints);
    it.fp = footprint(it, info);
    items.push(it);
    return it;
  };
  const A = TERM.apron;
  const ay = A.y;
  const reach = A.reach[art] ?? A.reach.faehre;
  const top = STREET.top;
  const V = vehicleLen(art);
  // Fahrzeug bzw. Halle: an der Abfahrt von front bis zum Ende des Abschnitts, drüben vom Anfang bis front
  const front = arrival ? V : len - V;
  const xR = STREET.curbR + STREET.pave; // Außenkante des Gehwegs rechts
  const xL = STREET.curbL - STREET.pave; // … und links
  const apron = [];
  const marks = [];
  const lamps = (side, us) => {
    for (const u of us) add('lampModern', side > 0 ? STREET.curbR + 0.45 : STREET.curbL - 0.45, top, -u, side > 0 ? -Math.PI / 2 : Math.PI / 2);
  };
  // Wartespuren rechts auf dem Vorfeld (Fähre, Autozug, Eurotunnel): Reihen von Autos, ab und zu ein Lkw, alle zum
  // Fahrzeug hin (an der Abfahrt in Fahrtrichtung, drüben warten sie auf die Rückfahrt), zwischen weißen Linien
  const staging = (u0, u1) => {
    const lanes = [24, 29.5, 35, 40.5];
    for (const x of lanes) {
      let u = u0 + rnd() * 3;
      while (u < u1) {
        const truck = rnd() < 0.18;
        const name = truck ? 'lkw_stehend' : pick(rnd, WARTENDE);
        const d = truck ? 16.5 : infoOf(name).d;
        if (u + d > u1) break;
        add(name, x, ay, -(u + d / 2), arrival ? 0 : Math.PI);
        u += d + 1.3 + rnd() * 1.6;
        if (rnd() < 0.12) u += 6 + rnd() * 8;
      }
    }
    for (let i = 0; i <= lanes.length; i++) {
      const x = i < lanes.length ? lanes[i] - 2.75 : lanes[lanes.length - 1] + 2.75;
      marks.push({ x0: x - 0.06, x1: x + 0.06, u0: u0 - 2, u1: u1 + 2, col: 'white' });
    }
  };
  // Terminalgebäude links der Straße, die Front (x) zur Straße, Mitte bei u; das Band in der Farbe der Überfahrt
  const haus = (x, u) => add('terminalhaus', x, ay, -u, Math.PI / 2, { tint: DACH_FARBE[art], extras: { title: HAUS[art], col: DACH_FARBE[art] } });
  // Poller und Rettungsringe an der Kante des Kais (u), zu beiden Seiten des Schiffs
  const quayEdge = (u, sg) => {
    for (let x = cx + 16; x < cx + reach - 10; x += 14) add('poller', x, ay, -(u - sg * 0.8), 0);
    for (let x = cx - 16; x > cx - reach + 10; x -= 14) add('poller', x, ay, -(u - sg * 0.8), 0);
    for (const x of [cx - 58, cx + 58, cx - 128, cx + 128]) add('rettungsring', x, ay, -(u - sg * 2.2), sg > 0 ? 0 : Math.PI);
  };

  if (!arrival) {
    // Einfahrt: blaue Tafel mit Ziel und Zeichen, dann die Abfertigung unter einem Dach mit je einer Kabine am Gehweg
    add('autobahn_schild', xR + 2.2, 0, -16, 0, { extras: { title, icons: [ICON[art]] } });
    const uC = TERM.dach.u;
    add('checkin_dach', cx, 0, -uC, 0, { tint: DACH_FARBE[art], extras: { title: 'Abfertigung', col: DACH_FARBE[art] } });
    add('checkin_kabine', STREET.curbR + 2.5, top, -uC, 0);
    add('checkin_kabine', STREET.curbL - 2.5, top, -uC, Math.PI);
    lamps(1, [28, 84, 112].filter((u) => u < front - 10));
    lamps(-1, [32, 100].filter((u) => u < front - 10));
    // (am Flughafen vor und hinter den Flugzeugen, deren Flügel bis 31 m zu jeder Seite reichen)
    for (const u of (art === 'flug' ? [60, 160] : [80, 136]).filter((v) => v < front - 6)) for (const sg of [-1, 1]) add('flutlichtmast', cx + sg * 44, ay, -u, 0);
  } else {
    lamps(1, [front + 14, front + 48, front + 82].filter((u) => u < len - 8));
    lamps(-1, [front + 30, front + 66].filter((u) => u < len - 8));
    for (const sg of [-1, 1]) add('flutlichtmast', cx + sg * 44, ay, -(front + (art === 'flug' ? 12 : 40)), 0);
  }

  let quay = null;
  let sea = null;
  if (art === 'faehre') {
    quay = front;
    // die Fähre: an der Abfahrt das Heck mit der Klappe auf dem Kai, drüben der Bug mit offenem Visier
    if (!arrival) add('faehre_heck', cx, 0, -front, 0);
    else add('faehre_bug', cx, 0, 0, 0);
    sea = arrival ? { u0: 0, u1: front } : { u0: front, u1: len };
    quayEdge(front, arrival ? -1 : 1);
    if (!arrival) {
      staging(70, front - 18);
      haus(xL - 6, 98);
    } else {
      staging(front + 24, len - 14);
      haus(xL - 6, front + 44);
    }
  } else if (art === 'flug') {
    // Frachthalle über der Straße, daneben auf dem Vorfeld Frachtflugzeuge mit offener Bugklappe, der Hochlader an der
    // Ladeluke, Containerzüge, ein Schlepper und in der Ferne der Tower
    const halle = { tint: DACH_FARBE.flug, extras: { title: 'Luftfracht', col: DACH_FARBE.flug } };
    if (!arrival) {
      add('frachthalle', cx, 0, -front, 0, halle);
      add('frachtflugzeug', xR + 16, ay, -110, -Math.PI / 2);
      add('hochlader', xR + 16 + PLANE_HOLD - LOADER_HALF, ay, -110, Math.PI / 2);
      add('schlepper', xR + 9, ay, -132, 0.5);
      for (const x of [xR + 8.5, xR + 12.5]) add('uld_reihe', x, ay, -150, 0);
      add('frachtflugzeug', xL - 38, ay, -64, Math.PI / 2);
      add('tower', cx - 170, ay, -96, 0);
      marks.push({ x0: xR + 4, x1: cx + reach - 20, u0: 109.9, u1: 110.1, col: 'yellow' });
      marks.push({ x0: cx - reach + 20, x1: xL - 4, u0: 63.9, u1: 64.1, col: 'yellow' });
    } else {
      add('frachthalle', cx, 0, -front, Math.PI, halle);
      add('frachtflugzeug', xL - 16, ay, -(front + 52), Math.PI / 2);
      add('hochlader', xL - 16 - PLANE_HOLD + LOADER_HALF, ay, -(front + 52), -Math.PI / 2);
      add('schlepper', xR + 8, ay, -(front + 30), -0.6);
      add('uld_reihe', xR + 9, ay, -(front + 14), 0);
      // der Tower weit draußen (von der Abfahrt aus steht er weit hinter der Halle, nicht als ihr Spiegelbild)
      add('tower', cx + 170, ay, -(len - 32), 0);
      marks.push({ x0: cx - reach + 20, x1: xL - 4, u0: front + 51.9, u1: front + 52.1, col: 'yellow' });
    }
    for (const sg of [-1, 1]) marks.push({ x0: sg > 0 ? cx + 110 : cx - 110.1, x1: sg > 0 ? cx + 110.1 : cx - 110, u0: arrival ? 0 : A.start, u1: arrival ? len - A.end : len, col: 'yellow' });
  } else {
    // Autozug und Eurotunnel: Gleis links der Straße, der Zug darauf; über Straße und Gleis das Verladedach bzw. das
    // Portal des Tunnels. An der Abfahrt beginnt der Zug vor dem Dach (Autozug: mit der Rampe, über die die Autos
    // auffahren), drüben endet er hinter dem Dach mit der Lok
    const tunnel = art === 'tunnel';
    const xT = cx + TERM.track;
    const W = TERM.wagon;
    const wagon = tunnel ? 'shuttle_wagen' : 'autozug_wagen';
    const lok = tunnel ? 'shuttle_lok' : 'lok';
    const ext = tunnel ? TERM.portal.x : TERM.shed.x;
    const mitte = (ext[0] + ext[1]) / 2;
    // Gleis in Stücken von W (je ein Wagen), an der Abfahrt bis genau ans Ende, drüben ab dem Anfang: die Stöße liegen
    // am Übergang aufeinander. Wo das Gleis endet, steht ein Prellbock (am Autozug der Abfahrt die Rampe).
    const gleis = (u0, n) => {
      for (let i = 0; i < n; i++) add('gleis', xT, ay, -(u0 + W * i + W / 2), 0);
    };
    if (!arrival) {
      add(tunnel ? 'tunnelportal_ab' : 'verladehalle_ab', cx + mitte, 0, -front, 0);
      const n = Math.floor((len - 92) / W);
      const u0 = len - n * W;
      for (let i = 0; i < n; i++) add(wagon, xT, ay, -(u0 + W * i + W / 2), 0);
      if (tunnel) {
        // die Lok am Ende des Zugs (vorn zieht die zweite, im Tunnel)
        add(lok, xT, ay, -(u0 - 10.25), Math.PI);
        const k = Math.min(2, Math.floor((u0 - A.start - 2) / W));
        gleis(u0 - k * W, n + k);
        add('prellbock', xT, ay, -(u0 - k * W), 0);
      } else {
        gleis(u0, n);
        add('verladerampe', xT, ay, -(u0 - 4.6), 0);
      }
      staging(70, front - 14);
      // das Gebäude links hinter dem Gleis (rechts warten die Autos)
      haus(xT - 6, 104);
    } else {
      add(tunnel ? 'tunnelportal_an' : 'verladehalle_an', cx + mitte, 0, 0, 0);
      const n = Math.floor((front + 30) / W);
      for (let i = 0; i < n; i++) add(wagon, xT, ay, -(W * i + W / 2), 0);
      add(lok, xT, ay, -(n * W + 10), 0);
      const k = Math.floor((len - 40) / W);
      gleis(0, k);
      add('prellbock', xT, ay, -k * W, Math.PI);
      staging(front + 26, len - 14);
      haus(xT - 6, front + 70);
    }
  }

  // Vorfeld: links und rechts vom Gehweg bis weit hinaus gepflastert, an der Fähre bis an die Kante des Kais
  // (am Tunnel nur bis vor das Portal: der Hügel steht in der Wiese)
  const a0 = arrival ? (art === 'faehre' ? front : art === 'tunnel' ? front + 2 : 0) : A.start;
  const a1 = arrival ? len - A.end : art === 'faehre' ? front : art === 'tunnel' ? front - 2 : len;
  apron.push({ x0: cx - reach, x1: STREET.curbL - 2, u0: a0, u1: a1 });
  apron.push({ x0: STREET.curbR + 2, x1: cx + reach, u0: a0, u1: a1 });
  return {
    place: { key: title, name: title, cc: null }, size: 'terminal', region: 'default', len, items, fountains: [], squares: [], texts: [], goal: null, landmarks: [],
    layout: { name: title, len, squares: [], goal: null },
    terminal: { art, arrival, len, front, quay, sea, apron, marks },
  };
}
