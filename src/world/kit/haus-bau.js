// Stadt-Baukasten, Teil Häuser: das Haus selbst (house) mit Läden, Fachwerk, Giebeln, Balkonen und Stufen, dazu die
// Bauteile besonderer Häuser (Bögen, Uhr, Fahne, Wetterhahn, Zwiebel, Kuppel), die auch die Wahrzeichen benutzen. Aus
// town.js gelöst; dort stehen die Häuser des Baukastens. Dieselben Regeln wie dort (Kopf von town.js).
import { PAL, CITY, FENSTER, mix, atlasAspect, dachbelag, rng } from './citycore.js';
import { hashKey } from './ortsprofil.js';

export const WHITE = 0xffffff;
export const R = 0.14; // Eckradius der Hauswände
const MANSARD = 1.15; // so weit springt ein Mansarddach oben zurück
export const DOORS = PAL.door;

/**
 * Giebeldreieck über der Traufe H (halbe Breite halb, First rh höher) unter einem Dach von b.gable, t dick: Es endet 4 cm
 * über der Unterseite der Dachplatte, nicht 7 cm unter den Ziegeln. So knapp darunter reicht die Tiefe des Bildes ab rund
 * 400 m nicht mehr. Auf Bildern ohne Grafikkarte (SwiftShader, alle Proben) steht die Kante schon viel näher als gestrichelte
 * Linie auf dem Dach: Dort liest die Kantenglättung die Tiefe bis zu 0,75 Bildpunkte neben der Stelle, die sie zeichnet. Eine
 * Grafikkarte tut das nicht, und mit mehr Abstand rückt die Linie auch dort weiter weg.
 */
function giebeldreieck(halb, H, rh, t = 0.24) {
  const luft = Math.max(0, t - 0.11);
  const x = halb * (1 - luft / rh);
  return [[-x, H], [x, H], [0, H + rh - luft]];
}

const ORTGANG = 0.3;
/** Nur die Schrägen und die Oberseite der Mansarde tragen das Dachmaterial.
 * Die beiden Giebel schließen den Putz der Seitenwände über dem Gesims ab. Ihr Rand zur Straße ist 30 cm breit mit dem
 * Dachmaterial verkleidet: Zwischen zwei Häusern einer Zeile bleiben bis zu 40 cm Luft, und der sonnige Putz dahinter
 * stand als heller Strich vom Gesims bis zum First zwischen den dunklen Dächern. */
export function mansardprofil(b, profil, z, halb, g, wand = WHITE, farbe = WHITE, dach = b.R) {
  const art = dach === b.R ? 0 : dachbelag(farbe);
  // (die Straßenseite liegt nach der Drehung bei x < 0, von unten nach oben)
  const vorn = profil.filter(([x]) => x < 0).sort((p, q) => p[1] - q[1]);
  const innen = vorn.map(([x, y]) => [Math.min(0, x + ORTGANG), y]);
  const putz = profil.map((p) => (vorn.includes(p) ? innen[vorn.indexOf(p)] : p));
  b.at(0, 0, z, Math.PI / 2, () => {
    b.T.extrude(putz, -halb, halb, wand, { sides: false, g });
    b.dach(() => {
      dach.extrude(profil, -halb, halb, farbe, { caps: '', g, crease: 2 });
      for (let i = 0; i + 1 < vorn.length; i++) {
        const ecken = [vorn[i], innen[i], innen[i + 1], vorn[i + 1]];
        dach.quad(...ecken.map(([x, y]) => [x, y, halb]), farbe, { k: 0.8 });
        dach.quad(...ecken.reverse().map(([x, y]) => [x, y, -halb]), farbe, { k: 0.8 });
      }
    }, art);
  });
}

// Fernfassung: alles, was aus 150 m nur noch flimmern würde (Blumen, Stufen, Sprossen), fällt weg (b.lod > 0)


/**
 * Hängendes Ladenzeichen am schmiedeeisernen Ausleger der Länge L: kleine Figur statt Schrift, liest sich beim
 * Entlangfahren. L = 0: ohne Ausleger an einem Stab unter einem Balkon oder Vordach, y ist deren Unterkante.
 */
export function hangIcon(b, x, y, kind, side = 1, L = 0.95) {
  if (b.lod > 0) return;
  const { F } = b;
  if (L) {
    // Vierkantstahl für den schmalen Ausleger. Die kleine Endkugel ist nur 10 cm breit.
    F.rod([x, y, 0], [x, y, L], 0.03, PAL.darkMetal, { seg: 4 });
    F.rod([x, y - 0.42, 0], [x, y - 0.03, L * 0.62], 0.022, PAL.darkMetal, { seg: 4 });
    F.ball(x, y, L, 0.05, PAL.darkMetal, { ws: 4, hs: 3 });
  }
  const z = L * 0.66;
  const stab = L ? 0.12 : 0.18;
  b.at(x, y - stab, z, (side * Math.PI) / 2, () => icon3d(b, kind, stab));
}

// So weit unter ihrem Ursprung fangen die Figuren in der Mitte an: Der Stab reicht bis dorthin. Er endete am Ursprung,
// Tasse, Stecker und Herz hingen 16 bis 24 cm darunter in der Luft.
const ZEICHEN_TIEF = {
  bell: 0.01, cross: 0.01, book: 0.03, pig: 0.12, cup: 0.3, mic: 0.06, spit: 0.03, pole: 0.03, flower: 0.07, heart: 0.25,
  cloud: 0.13, star: 0.07, plug: 0.25, globe: 0.13, pizza: 0.08, bear: 0.16, carrot: 0.03, cone2: 0.12,
};

/**
 * Kleine Figuren (rund 0,6 m), hängen an ihrem Ursprung nach unten und zeigen ihre Breitseite nach ±z.
 * stab: so weit über dem Ursprung beginnt der Stab, an dem sie hängen (ohne Angabe kein Stab: der Stern am Giebel des Kinos).
 */
export function icon3d(b, kind, stab) {
  const { F, G } = b;
  const tief = ZEICHEN_TIEF[kind] ?? 0;
  if (stab !== undefined && stab + tief > 0) F.rod([0, stab, 0], [0, -tief, 0], 0.015, PAL.darkMetal, { seg: 4 });
  switch (kind) {
    case 'bell':
      F.lathe(0, -0.5, 0, [[0.27, 0], [0.25, 0.06], [0.16, 0.2], [0.13, 0.36], [0.07, 0.46], [0, 0.5]], CITY.gold, { seg: 10, bottom: true });
      F.ball(0, -0.53, 0, 0.07, CITY.woodDark, { ws: 6, hs: 4 });
      break;
    case 'cone':
      F.cyl(0, -0.62, 0, 0.01, 0.15, 0.34, CITY.sandDark, { seg: 8 });
      F.ball(0, -0.2, 0, 0.17, 0xf4a6c0, { ws: 8, hs: 5 });
      F.ball(0, -0.02, 0, 0.13, PAL.wall[0], { ws: 8, hs: 5 });
      break;
    case 'cross':
      G.box(0, -0.6, 0, 0.2, 0.6, 0.1, PAL.signGreen);
      G.box(0, -0.4, 0, 0.6, 0.2, 0.1, PAL.signGreen);
      break;
    case 'book':
      G.box(0, -0.58, 0, 0.5, 0.56, 0.12, PAL.door[2]);
      G.box(0.03, -0.55, 0, 0.46, 0.5, 0.13, PAL.frame);
      break;
    case 'pig':
      F.ball(0, -0.34, 0, 0.24, 0xf4a6c0, { ws: 9, hs: 6, sz: 0.8 });
      b.xf([0.22, -0.36, 0], [0, 0, -Math.PI / 2], 1, () => F.cyl(0, 0, 0, 0.09, 0.08, 0.08, mix(0xf4a6c0, 0xe5483a, 0.3), { seg: 7 }));
      for (const s of [-1, 1]) {
        F.cyl(-0.1, -0.62, s * 0.1, 0.04, 0.05, 0.12, 0xf4a6c0, { seg: 5, bottom: true });
        F.cyl(0.1, -0.62, s * 0.1, 0.04, 0.05, 0.12, 0xf4a6c0, { seg: 5, bottom: true });
        F.cyl(0.1, -0.16, s * 0.1, 0.06, 0.01, 0.1, 0xf4a6c0, { seg: 4 });
      }
      break;
    case 'cup':
      F.lathe(0, -0.56, 0, [[0.12, 0], [0.2, 0.08], [0.24, 0.4], [0.2, 0.4], [0.16, 0.12]], PAL.signBlue, { seg: 10, bottom: true, top: false }); // (blau: Weiß verschwand vor jeder weißen Wand)
      F.cyl(0, -0.3, 0, 0.19, 0.19, 0.01, CITY.woodDark, { seg: 10 });
      b.xf([0.26, -0.34, 0], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.1, 0.03, PAL.signBlue, { seg: 8, tube: 5 }));
      break;
    case 'mic':
      F.cyl(0, -0.66, 0, 0.045, 0.06, 0.36, CITY.ink, { seg: 7, bottom: true });
      F.ball(0, -0.18, 0, 0.14, CITY.gold, { ws: 9, hs: 6 });
      F.cyl(0, -0.31, 0, 0.07, 0.07, 0.04, CITY.gold, { seg: 7 });
      break;
    case 'spit':
      F.lathe(0, -0.6, 0, [[0.08, 0], [0.2, 0.12], [0.16, 0.42], [0.06, 0.5]], 0xb8703c, { seg: 8, bottom: true });
      F.cyl(0, -0.66, 0, 0.02, 0.02, 0.64, PAL.steel, { seg: 5 });
      break;
    case 'pole': {
      const cols = [PAL.red, PAL.frame, PAL.signBlue, PAL.frame, PAL.red];
      F.lathe(0, -0.62, 0, [[0.09, 0], [0.09, 0.12], [0.09, 0.24], [0.09, 0.36], [0.09, 0.48], [0.09, 0.6]], cols, { seg: 8, bottom: true });
      break;
    }
    case 'flower':
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        F.ball(Math.sin(a) * 0.17, -0.34 + Math.cos(a) * 0.17, 0, 0.12, 0xf4a6c0, { ws: 7, hs: 4, sz: 0.5 });
      }
      F.ball(0, -0.34, 0, 0.1, PAL.signYellow, { ws: 7, hs: 4, sz: 0.7 });
      break;
    case 'heart': {
      const pts = [];
      for (let i = 0; i < 20; i++) {
        const t = (i / 20) * Math.PI * 2;
        pts.push([0.019 * 16 * Math.sin(t) ** 3, -0.33 + 0.019 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
      }
      G.extrude(pts, -0.05, 0.05, PAL.red, { crease: 0.3 });
      break;
    }
    case 'cloud':
      for (const [x, y, r] of [[-0.2, -0.36, 0.14], [0, -0.3, 0.19], [0.2, -0.36, 0.14]]) F.ball(x, y, 0, r, PAL.frame, { ws: 8, hs: 5, sz: 0.7 });
      break;
    case 'star': {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = i % 2 ? 0.14 : 0.32;
        pts.push([Math.sin(a) * r, -0.36 + Math.cos(a) * r]);
      }
      G.extrude(pts, -0.05, 0.05, CITY.gold, { crease: 2 });
      break;
    }
    case 'plug':
      G.box(0, -0.6, 0, 0.36, 0.36, 0.14, PAL.signBlue);
      for (const s of [-1, 1]) F.cyl(s * 0.09, -0.24, 0, 0.03, 0.03, 0.16, PAL.steel, { seg: 5 });
      break;
    case 'globe':
      F.ball(0, -0.36, 0, 0.24, PAL.awning[1], { ws: 10, hs: 6 });
      F.torus(0, -0.36, 0, 0.27, 0.025, CITY.gold, { seg: 14, tube: 4 });
      break;
    case 'pizza':
      b.xf([0, -0.36, 0], [Math.PI / 2, 0, 0], 1, () => {
        F.cyl(0, -0.03, 0, 0.3, 0.3, 0.06, CITY.sand, { seg: 12, bottom: true });
        F.cyl(0, -0.035, 0, 0.25, 0.25, 0.07, PAL.red, { seg: 12, bottom: true });
      });
      break;
    case 'bear':
      F.ball(0, -0.36, 0, 0.22, CITY.wood, { ws: 9, hs: 6, sz: 0.8 });
      for (const s of [-1, 1]) F.ball(s * 0.19, -0.16, 0, 0.09, CITY.wood, { ws: 6, hs: 4, sz: 0.7 });
      F.ball(0, -0.4, 0.14, 0.09, CITY.sand, { ws: 6, hs: 4 });
      break;
    case 'carrot':
      F.cyl(0, -0.66, 0, 0.01, 0.11, 0.46, PAL.orange, { seg: 7 });
      F.ball(0, -0.14, 0, 0.1, CITY.leaf, { ws: 6, hs: 4, sy: 1.3 });
      break;
    default: // 'cone2': Leitkegel der Fahrschule
      F.cyl(0, -0.6, 0, 0.17, 0.04, 0.5, PAL.orange, { seg: 8 });
      F.cyl(0, -0.42, 0, 0.128, 0.097, 0.12, PAL.frame, { seg: 8, top: false }); // (der weiße Ring 5 mm vor dem Kegel, nicht halb darin)
      F.box(0, -0.64, 0, 0.4, 0.04, 0.4, PAL.orange);
  }
}

// Läden: Schild im Atlas, Farbe der Markise, Zeichen am Ausleger
const SHOPS = {
  bakery: { awn: 0, icon: 'bell' },
  ice: { awn: 3, icon: 'cone' },
  kiosk: { awn: 2, icon: 'heart' },
  doner: { awn: 0, icon: 'spit' },
  pharmacy: { awn: 2, icon: 'cross' },
  books: { awn: 1, icon: 'book' },
  bank: { awn: -1, icon: 'pig' },
  flowers: { awn: 2, icon: 'flower' },
  veg: { awn: 2, icon: 'carrot' },
  cafe: { awn: 3, icon: 'cup' },
  hair: { awn: -1, icon: 'pole' },
  toys: { awn: 3, icon: 'bear' },
  electro: { awn: -1, icon: 'plug' },
  driving: { awn: -1, icon: 'cone2' },
  pizza: { awn: 0, icon: 'pizza' },
  travel: { awn: 1, icon: 'globe' },
};

/** So breit ist das Schild key über einem Laden der Breite w (0,52 m hoch, dazu 3 cm Rand). */
export const schildBreite = (w, key) => Math.min(w - 0.5, 0.52 * atlasAspect(key));

/**
 * Ladenfront über die ganze Hausbreite w (Wandebene z = 0): Sockel, Schaufenster, verglaste Tür, Schild, Markise.
 * y0 = Oberkante des Haussockels. o.gang = { z, y }: Vor der Wand liegt ein Laubengang, seine Straßenseite bei z, sein
 * Sturz ab der Höhe y. Das Schild hängt dann dort: An der Wand dahinter standen Bögen und Pfeiler vor der Schrift.
 * o.zeichen: wo das Ladenzeichen hängt (house) · o.fall: so weit fällt die Markise nach vorn ab. Gibt zurück, wie weit die
 * Front nach vorn übersteht.
 */
export function shopFront(b, w, key, y0, o = {}) {
  const { G } = b;
  const shop = SHOPS[key] || {};
  const doorW = 1.0;
  const m = 0.32;
  const left = o.doorLeft;
  const dx = (left ? -1 : 1) * (w / 2 - m - doorW / 2);
  const wx0 = left ? dx + doorW / 2 + 0.3 : -w / 2 + m;
  const wx1 = left ? w / 2 - m : dx - doorW / 2 - 0.3;
  const wc = (wx0 + wx1) / 2;
  const ww = wx1 - wx0;
  const frame = o.frame ?? PAL.frame;
  // Schaufenster mit Brüstung
  G.box(wc, y0, 0.04, ww + 0.2, 0.42, 0.08, o.plinth ?? mix(PAL.stone, PAL.darkMetal, 0.25), { skip: 'kb' });
  b.win(wc, y0 + 0.5, ww, 1.7, { cross: 0, frame, sill: false, shop: true });
  if (b.lod === 0 && ww > 2.4) G.rect(wc, y0 + 0.5, 0.05, 0.06, 1.7, frame);
  b.door(dx, doorW, 2.2, o.door ?? DOORS[0], { y: y0, glass: true, frame, steps: y0 > 0.2 });
  // Schild über der Front
  const vor = o.gang ? o.gang.z : 0;
  b.at(0, 0, vor, 0, () => b.board(0, o.gang ? o.gang.y - 0.01 : y0 + 2.62, schildBreite(w, key), key));
  let over = vor + 0.1;
  if (shop.awn >= 0 && o.awning !== false) {
    b.awning(wc, y0 + 2.5, ww + 0.3, 1.05, o.fall ?? 0.42, PAL.awning[shop.awn]);
    over = Math.max(over, 1.1);
  }
  if (shop.icon) {
    const { z, L = 0.95, spaeter } = o.zeichen;
    if (!spaeter) ladenzeichen(b, w, key, left, o.zeichen);
    over = Math.max(over, z + (L ? L + 0.05 : 0.3));
  }
  return over;
}

/**
 * Das Zeichen des Ladens key am Rand seiner w breiten Front (left: rechts), rand: so weit von ihrer Kante. Das Stadthaus hängt es
 * erst auf, wenn Vordach, Balkone und Erker stehen (zeichen.spaeter, stadthaus.js).
 */
export function ladenzeichen(b, w, key, left, { z, y, L = 0.95, rand = 0.25 }) {
  const icon = SHOPS[key]?.icon;
  if (icon) b.at(0, 0, z, 0, () => hangIcon(b, left ? w / 2 - rand : rand - w / 2, y, icon, left ? -1 : 1, L));
}

/** Fachwerk auf einer Wand der Breite w zwischen y0 und y1: Schwellen, Ständer, Riegel und Streben (flach, im Eimer G). */
export function timber(b, w, y0, y1, oeffnungen) {
  const { G } = b;
  const c = PAL.timber;
  const t = 0.16;
  const z = 0.012;
  const x0 = -w / 2 + R * 0.4;
  const x1 = w / 2 - R * 0.4;
  // rand: Balken, die bis in die runde Hausecke reichen und dort frei stehen, von beiden Seiten (Code-Audit 6)
  const bar = (ax, ay, bx, by, rand = false) => {
    const dx = bx - ax;
    const dy = by - ay;
    const l = Math.hypot(dx, dy);
    const nx = (-dy / l) * (t / 2);
    const ny = (dx / l) * (t / 2);
    G.quad([ax - nx, ay - ny, z], [bx - nx, by - ny, z], [bx + nx, by + ny, z], [ax + nx, ay + ny, z], c, rand && b.lod === 0 ? { beide: true } : undefined);
  };
  bar(x0, y0 + t / 2, x1, y0 + t / 2, true);
  bar(x0, y1 - t / 2, x1, y1 - t / 2, true);
  const links = x0 + t / 2;
  const rechts = x1 - t / 2;
  bar(links, y0, links, y1, true);
  bar(rechts, y0, rechts, y1, true);
  // Die Scheiben liegen im selben Wandabstand wie das Holz. In der Ferne
  // genügt je ein Ständer zwischen den Fenstern, nah rahmen sie die Öffnungen.
  const mid = y0 + (y1 - y0) * 0.36;
  const feld = (a, ende, rand) => {
    if (ende - a <= t) return;
    if (rand || ende - a > 1.5) {
      const linksOben = a + ende > 0;
      bar(linksOben ? ende : a, y0 + t, linksOben ? a : ende, y1 - t);
    } else bar(a, mid, ende, mid);
  };
  let start = links;
  for (const [x, breite] of oeffnungen) {
    const r = breite / 2 + 0.11 + t / 2;
    if (b.lod) {
      if (start > links) {
        const pfosten = (start + x - r) / 2;
        bar(pfosten, y0, pfosten, y1);
      }
    } else {
      feld(start, x - r, start === links);
      bar(x - r, y0, x - r, y1);
      bar(x + r, y0, x + r, y1);
    }
    start = x + r;
  }
  if (!b.lod) feld(start, rechts, true);
}

/** Fachwerk im Giebeldreieck (Fuß bei y0, Breite w, Höhe rh). */
export function timberGable(b, w, y0, rh, o = {}) {
  const { G } = b;
  const c = o.col ?? PAL.timber;
  const t = 0.16;
  const z = 0.012;
  const hw = w / 2 - R * 0.4;
  const bar = (ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    const l = Math.hypot(dx, dy);
    const nx = (-dy / l) * (t / 2);
    const ny = (dx / l) * (t / 2);
    G.quad([ax - nx, ay - ny, z], [bx - nx, by - ny, z], [bx + nx, by + ny, z], [ax + nx, ay + ny, z], c);
  };
  const sl = rh / (w / 2);
  // Die Unterkante teilt beide Ecken mit dem Geschossbalken, sonst blitzt die Wand
  // durch die Fuge. Nur die oberen Ecken rücken unter die Dachschräge.
  const oben = Math.min(hw, w / 2 - t / sl);
  G.quad([-hw, y0, z], [hw, y0, z], [oben, y0 + t, z], [-oben, y0 + t, z], c, b.lod === 0 ? { beide: true } : undefined);
  // Sparren parallel zur Dachkante, so weit darunter, dass sie ganz unter der Dachplatte liegen
  const dy = 0.36 * Math.hypot(1, sl);
  const xs = hw - (t * 0.5 + dy) / sl;
  bar(-xs, y0 + t * 0.5, 0, y0 + rh - dy);
  bar(xs, y0 + t * 0.5, 0, y0 + rh - dy);
  // Bei niedrigen Giebeln bis über den oberen Fensterrahmen ausweichen.
  const k = Math.max(rh * 0.5, rh * 0.24 + 0.95 + 0.11 + t / 2);
  const yk = y0 + k;
  const xk = Math.max(0.2, (rh - dy - k) / sl);
  bar(-xk, yk, xk, yk);
  if (b.lod === 0) {
    bar(0, yk, 0, y0 + rh - dy - t * 0.4);
    // Die Stiele treffen den Sparren, bevor sie die Höhe des Querriegels erreichen.
    const x = hw * 0.52;
    const ys = Math.min(yk, y0 + rh - dy - x * sl);
    for (const s of [-1, 1]) bar(s * x, y0, s * x, ys);
  }
}

// --- Regionale Zutaten der Häuser -----------------------------------------------------------------------------

/**
 * Umriss eines Schaugiebels über der Traufe H (Breite w, Dach rh hoch), als Vieleck in der Wandebene. L ist die linke
 * Hälfte von außen unten nach innen oben. Jeder Punkt liegt über der Dachfläche dahinter, so verdeckt der Giebel das
 * Dach von vorn ganz. 'step' Treppengiebel (vier, fünf Stufen, oben ein Pfeiler), 'neck' Halsgiebel mit Schultern und
 * Dreieck, 'bell' Glockengiebel mit runder Haube.
 */
function gableOutline(kind, w, H, rh) {
  const hw = w / 2;
  const L = [];
  let mid = [];
  if (kind === 'step') {
    const n = w >= 7 ? 5 : 4;
    const pw = Math.max(0.9, w * 0.15);
    const s = (hw - pw / 2) / n;
    // erste Stufe so hoch, dass ihre innere Ecke über dem Dach liegt; danach steigt jede Stufe steiler als das Dach
    const e0 = 0.32 + (rh * s) / hw;
    const sy = (rh + 0.6 - e0) / n;
    L.push([-hw, H], [-hw, H + e0]);
    for (let k = 1; k <= n; k++) L.push([-hw + k * s, H + e0 + (k - 1) * sy], [-hw + k * s, H + e0 + k * sy]);
  } else {
    const q = w * 0.21;
    const h1 = 0.62 * rh + 0.7;
    const yn = Math.max(H + h1 + 0.9, H + rh + 0.4);
    L.push([-hw, H], [-hw, H + 0.35]);
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      if (kind === 'neck') L.push([-q - (hw - q) * Math.cos((t * Math.PI) / 2), H + 0.35 + (h1 - 0.35) * Math.sin((t * Math.PI) / 2)]);
      else L.push([-hw + ((hw - q) * (1 - Math.cos(t * Math.PI))) / 2, H + 0.35 + (h1 - 0.35) * t]);
    }
    L.push([-q, yn]);
    if (kind === 'neck') {
      L.push([-q - 0.16, yn], [-q - 0.16, yn + 0.16]);
      mid = [[0, yn + 0.16 + q * 0.7]];
    } else {
      for (let i = 1; i < 6; i++) {
        const a = Math.PI - (i / 6) * Math.PI;
        mid.push([Math.cos(a) * q, yn + Math.sin(a) * q * 0.85]);
      }
    }
  }
  return { L, pts: [...L, ...mid, ...L.map(([x, y]) => [-x, y]).reverse()] };
}

/** Halbe Breite des Giebels in der Höhe y (L: linke Randlinie, von unten nach oben). */
function gableHalf(L, y) {
  let x = -Infinity;
  for (let i = 0; i + 1 < L.length; i++) {
    const [x0, y0] = L[i];
    const [x1, y1] = L[i + 1];
    if (y < Math.min(y0, y1) || y > Math.max(y0, y1)) continue;
    x = Math.max(x, y1 === y0 ? Math.max(x0, x1) : x0 + ((x1 - x0) * (y - y0)) / (y1 - y0));
  }
  return x === -Infinity ? 0 : -x;
}

/** Schaugiebel als Mauerscheibe (Tönung), mit Fensterreihen, Abdeckungen und Lastbalken. Gibt die Oberkante zurück. */
function showGable(b, kind, w, H, rh, jet, gz, o) {
  const { T, F } = b;
  const near = b.lod === 0;
  const { L, pts } = gableOutline(kind, w, H, rh);
  T.extrude(pts, jet - gz, jet, o.wall ?? WHITE, { g: [0.94, 1.03], crease: 2 });
  const top = Math.max(...pts.map((q) => q[1]));
  // Fensterreihen im Giebel, nach oben weniger
  const wh = 0.95;
  const reihen = []; // [Unterkante, Anzahl]: Gesims und Lastbalken lassen die Scheiben frei
  for (let y = H + 0.45; y + wh < top - 0.55; y += wh + 0.5) {
    const half = Math.min(gableHalf(L, y), gableHalf(L, y + wh / 2), gableHalf(L, y + wh)) - 0.32;
    const n = Math.min(3, Math.floor((2 * half + 0.6) / 1.35));
    if (n < 1) break;
    reihen.push([y, n]);
    b.at(0, 0, jet, 0, () => {
      for (let i = 0; i < n; i++) b.win((i - (n - 1) / 2) * 1.35, y, 0.6, wh, { frame: o.frame, cross: 1, sill: false, fw: 0.07 });
    });
  }
  const zc = jet - gz / 2;
  if (kind === 'step') {
    // helle Abdeckungen auf den Stufen und ein Spitzchen auf dem Pfeiler
    if (near) {
      for (let k = 1; k + 1 < L.length; k += 2) {
        const [xa, y] = L[k];
        const xb = L[k + 1][0];
        for (const sgn of [-1, 1]) F.box(sgn * (xa + xb) / 2, y, zc, Math.abs(xb - xa) + 0.12, 0.1, gz + 0.12, o.cream);
      }
    }
    const pw = Math.abs(L[L.length - 1][0]) * 2;
    F.box(0, top, zc, pw + 0.14, 0.12, gz + 0.14, o.cream);
    // (so tief wie die Abdeckung: Darüber hinaus hinge es vorn in der Luft, und man sähe von unten hinein)
    const r = Math.min(0.45, pw * 0.4);
    F.cyl(0, top + 0.12, zc, r, 0.04, 0.6, o.cream, { seg: 4, sz: Math.min(1, (gz / 2 + 0.07) / r) });
  } else if (near) {
    // Gesims am Fuß der Haube
    const yn = L[L.length - (kind === 'neck' ? 3 : 1)][1];
    const q = Math.abs(L[L.length - (kind === 'neck' ? 3 : 1)][0]);
    // (an den Fenstern einer Reihe in dieser Höhe unterbrochen: beidseits der Mitte 0,3 Scheibe, 0,07 Rahmen, 2 cm Luft)
    const n = reihen.find(([y]) => y - 0.09 < yn + 0.02 && y + wh + 0.09 > yn - 0.14)?.[1] ?? 0;
    let xa = -q - 0.15;
    for (let i = 0; i <= n; i++) {
      const xb = i < n ? (i - (n - 1) / 2) * 1.35 - 0.39 : q + 0.15;
      if (xb - xa > 0.05) F.box((xa + xb) / 2, yn - 0.14, zc + 0.05, xb - xa, 0.16, gz + 0.12, o.cream);
      xa = xb + 0.78;
    }
  }
  if (o.hoist && near) {
    // über dem obersten Fenster in der Mitte, nicht davor
    const mitte = reihen.filter(([, n]) => n % 2 === 1).at(-1);
    F.box(0, Math.max(top - 0.95, mitte ? mitte[0] + wh + 0.09 : 0), jet + 0.5, 0.16, 0.16, 1.1, CITY.woodDark);
  }
  return top;
}

/** Französischer Balkon vor einem Fenster: Platte, Handlauf, Stäbe (yF = Fußboden des Geschosses). */
function ironBalcony(b, x, yF, ww) {
  const { F, G } = b;
  const bw = ww + 0.5;
  F.box(x, yF - 0.1, 0.27, bw, 0.12, 0.54, PAL.stone, { g: [0.85, 1] });
  F.box(x, yF + 0.86, 0.51, bw, 0.05, 0.05, PAL.darkMetal);
  if (b.lod > 0) return;
  for (let i = 0; i <= 5; i++) G.rect(x - bw / 2 + 0.05 + (i * (bw - 0.1)) / 5, yF + 0.02, 0.53, 0.035, 0.84, PAL.darkMetal);
  // Seiten wie die Front: Handlauf und Stäbe statt einer vollen Platte (las sich schräg als schwarzer Kasten)
  for (const sgn of [-1, 1]) {
    const sx = x + sgn * (bw / 2 - 0.02);
    F.box(sx, yF + 0.86, 0.27, 0.04, 0.05, 0.5, PAL.darkMetal, { skip: 'k' });
    for (const z of [0.13, 0.27, 0.41]) G.quad([sx, yF + 0.02, z + 0.018], [sx, yF + 0.02, z - 0.018], [sx, yF + 0.86, z - 0.018], [sx, yF + 0.86, z + 0.018], PAL.darkMetal, { beide: true }); // (flach wie vorn)
  }
}

/** Treppe zur erhöhten Haustür (Hochparterre) mit zwei Wangen. Gibt zurück, wie weit sie vor die Wand reicht. */
function stoop(b, x, dw, base) {
  const F = b.F;
  const n = Math.max(2, Math.round(base / 0.19));
  const run = 0.3;
  for (let k = 0; k < n; k++) F.box(x, 0, (n - 1 - k + 0.5) * run, dw + 0.5, ((k + 1) * base) / n, run, PAL.stone, { skip: 'b' });
  for (const sgn of [-1, 1]) F.box(x + sgn * (dw / 2 + 0.38), 0, (n * run) / 2, 0.22, base + 0.35, n * run, PAL.stone, { skip: 'b' });
  return n * run + 0.1;
}

/**
 * Holzbalkon über die ganze Front (Alpen): Boden, Brüstung mit Brettfugen, Konsolen, Blumenkasten. frei: So weit links und
 * rechts der Mitte steht keine Konsole – dort hängt das Ladenschild (0: kein Schild, alle Konsolen).
 */
function balcony(b, w, y, jet, o, frei = 0) {
  const { F, G } = b;
  const near = b.lod === 0;
  const col = o.col ?? CITY.woodDark;
  const bw = w - 0.5;
  const bd = 1.1;
  // (Boden 1 cm tiefer als das Gurtgesims, Konsolen kürzer als der Erker, Seiten nur bis an die Brüstung: sonst flimmern sie)
  F.box(0, y - 0.17, jet + bd / 2, bw, 0.17, bd, col, { g: [0.8, 1] });
  F.box(0, y, jet + bd - 0.05, bw, 0.95, 0.1, col, { g: [0.86, 1.04] });
  for (const sgn of [-1, 1]) F.box(sgn * (bw / 2 - 0.05), y, jet + bd / 2 - 0.05, 0.1, 0.95, bd - 0.1, col);
  if (near) {
    const k = mix(col, CITY.ink, 0.3);
    for (let x = -bw / 2 + 0.3; x < bw / 2 - 0.2; x += 0.3) G.rect(x, y + 0.08, jet + bd + 0.004, 0.07, 0.78, k);
    // (stehen: ihre Stellen aus house(), zwischen Fenstern und Tür darunter; ohne sie gleichmäßig verteilt)
    const nk = Math.max(2, Math.round(bw / 2.4) + 1);
    const stehen = o.stehen ?? Array.from({ length: nk }, (_, i) => -bw / 2 + 0.5 + (i * (bw - 1)) / (nk - 1));
    // Streben: oben so tief wie der halbe Balkon, unten an der Wand. Als volle Bretter hingen sie von der Seite wie leere
    // graue Schilder unter weißen Balkonen
    const strebe = [[0.02, y - 0.75], [0.02, y - 0.16], [-0.68, y - 0.16], [-0.68, y - 0.27], [-0.11, y - 0.75]];
    for (const x of stehen) if (!frei || Math.abs(x) - 0.07 >= frei) b.at(Math.min(bw / 2 - 0.12, Math.max(0.12 - bw / 2, x)), 0, jet, Math.PI / 2, () => F.extrude(strebe, -0.06, 0.06, col, { crease: 2 }));
  }
  if (o.flowers) {
    F.box(0, y + 0.95, jet + bd - 0.12, bw - 0.3, 0.2, 0.26, col);
    b.bewuchs(F, 0.16 - bw / 2, bw / 2 - 0.16, y + 1.15, jet + bd - 0.12, 0.3, o.flowers, near ? { s: 0.36, rb: 0.17 } : { s: 0.37, rb: 0.24 });
  }
  return bd + 0.15;
}

// Polster des wilden Weins: Abstand von der Mitte (m), Anteil der Höhe, Radius (m), dunkles Laub, Ecken. Vier große wachsen
// ineinander, kleine Büschel lösen den Rand auf. Unten nur der Stamm, oben breit: Umgekehrt sieht er von weitem aus wie
// eine Tanne
const WEIN = [[0.02, 0.4, 0.56, 1, 8], [-0.44, 0.62, 0.6, 0, 8], [0.48, 0.63, 0.62, 1, 8], [0.02, 0.84, 0.58, 0, 8], [-0.22, 0.2, 0.3, 0, 5], [0.84, 0.84, 0.36, 0, 5], [-0.76, 0.84, 0.36, 1, 5]];
// Rand eines Polsters: leicht gelappt, überall anders
const LAPPEN = [1, 0.9, 1.05, 0.87, 0.98, 0.93, 1.06, 0.85];
/** Wilder Wein vom Boden bis zur Höhe h: gewölbte Blattpolster mit gelapptem Rand in zwei Grüntönen, die ineinander
 * wachsen. seite: ±1, nach dort neigt er sich; gross: so viel größer als am Rankgitter. */
function wein(b, x, h, seite, gross = 1) {
  const { F } = b;
  F.quad([x - 0.05, 0, 0.03], [x + 0.05, 0, 0.03], [x + 0.03, h * 0.3, 0.03], [x - 0.03, h * 0.3, 0.03], CITY.woodDark);
  b.organisch(() => WEIN.forEach(([qx, qy, r, dunkel, n], i) => {
    const [mx, my] = [x + seite * qx * gross, qy * h];
    const P = [mx, my, 0.1 + 0.22 * r];
    const N = [0, 0.25, 1];
    const idx = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + i;
      const q = r * gross * LAPPEN[(k + 3 * i) % LAPPEN.length];
      P.push(mx + Math.cos(a) * q, my + Math.sin(a) * q * 0.92, 0.015 + 0.004 * i);
      N.push(Math.cos(a), Math.sin(a) + 0.2, 0.7);
      idx.push(0, 1 + k, 1 + ((k + 1) % n));
    }
    F.mesh(P, N, idx, dunkel ? mix(CITY.leaf, CITY.leafDark, 0.6) : CITY.leaf);
  }), true);
}

/**
 * Bild an der freien Giebelwand eines Ladens, 1,85 m breit um (x, 3.65): die Keramiksonne, eine Sonnenuhr oder keins, nach einem
 * festen Los je Haus und Seite. Dieselbe blaue Sonne hing an fast jedem Giebel, in Karlsruhe an zweien gegenüber.
 */
const giebelbild = (p, seite) => ['sonne', 'uhr', '', ''][Math.floor(rng(hashKey(`giebelbild ${p.gegend ?? p.platz} ${p.shop} ${seite}`))() * 4)];
function maleGiebelbild(b, art, x) {
  const { G } = b;
  if (art === 'sonne') G.sign(x, 3.65, 0.045, 1.85, 'sonne');
  if (art !== 'uhr') return;
  // Sonnenuhr: heller Putzspiegel im Rahmen, Stundenstriche im Halbkreis, der Schattenstab ragt schräg nach unten aus der Wand
  const y = 5.1;
  G.rect(x, 3.65, 0.03, 1.85, 1.75, CITY.sandDark);
  G.rect(x, 3.74, 0.045, 1.67, 1.57, CITY.ivory);
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [r0, r1, t] = [i % 3 ? 0.6 : 0.52, 0.76, i % 3 ? 0.02 : 0.035];
    G.quad([x + c * r1 + s * t, y + s * r1 * 1.5 - c * t, 0.06], [x + c * r1 - s * t, y + s * r1 * 1.5 + c * t, 0.06], [x + c * r0 - s * t, y + s * r0 * 1.5 + c * t, 0.06], [x + c * r0 + s * t, y + s * r0 * 1.5 - c * t, 0.06], CITY.ink, { beide: true });
  }
  b.F.rod([x, y, 0.04], [x, y - 0.42, 0.5], 0.025, PAL.darkMetal, { seg: 4 });
}

// Laubengänge haben keine geschlossene Wand für das Spalier. Ob die Hauszeile am
// Platz endet, ändert nur die Lage des Gitters, nicht die Bauarten mit Bewuchs.
const mitSpalier = (p) => p.terrace && p.roof !== 'flat' && !p.arcade;

/**
 * Freie Seitenwand am Ende einer Häuserzeile, seite: 1 rechts, −1 links. Aus dem Wagen ist sie oft das größte Teil im Bild
 * und war bis auf einen Kaminzug und ein Rankgitter kahl. Jede bekommt genau eine Aufgabe, nach Bauweise und einem festen
 * Los je Haus und Seite: Fachwerk, Verbretterung oder Schiefer im Giebel, Maueranker und Bänder am Backstein, kleine
 * Fenster, ein Plakat (aus dem Atlas, je Ort ein anderes) oder wilden Wein. Mehr nicht: Sie steckt in jedem Haus der Zeile,
 * auch wo der Nachbar sie verdeckt, und kostet zusammen nicht mehr als vorher.
 */
function brandwand(b, p, { len, seite, base, gh, fh, floors, H, rh, jet, dd, frame }) {
  const { F, G } = b;
  const { style } = p;
  const gegend = p.gegend ?? p.platz;
  const giebel = (p.roof ?? 'side') === 'side';
  const los = rng(hashKey(`brandwand ${gegend} ${style} ${p.w} ${p.d} ${floors} ${p.shop} ${p.roofCol} ${p.door} ${seite}`));
  const wurf = los();
  const xm = (-seite * jet) / 2; // der First steht bei vorkragendem Obergeschoss nicht über der Mitte der Wand
  const decke = (f) => base + gh + (f - 1) * fh; // Oberkante des Geschosses f (1: Erdgeschoss)
  // (nachts dunkel, es sind Dachboden und Treppenhaus: Die Fernform hat diese Fenster nicht, beim Heranfahren gingen sie
  // sonst auf einen Schlag an)
  const fenster = (x, y, breit = 0.7, hoch = 0.95, sprosse = true) => {
    G.rect(x, y - 0.09, 0.012, breit + 0.18, hoch + 0.18, frame);
    G.rect(x, y, 0.024, breit, hoch, FENSTER.glas, { g: [1.12, 0.7], glas: b.fensterWahl(x, y) });
    if (sprosse) G.rect(x, y, 0.036, 0.05, hoch, frame);
  };
  /** Zwei Fenster im Giebel oder eins, je nach Platz unter dem Dach. */
  const oben = (paar) => {
    if (!giebel || rh < 2.4) return;
    const y = H + Math.min(0.62, rh * 0.18);
    const x = Math.min(1.15, (dd / 2) * (1 - (y + 1.25 - H) / rh) - 0.5);
    if (paar && x > 0.6) for (const s of [-1, 1]) fenster(xm + s * x, y);
    else fenster(xm, y);
  };
  /** Fenster in den Obergeschossen, an den Stellen xs: höchstens zwei Geschosse, das oberste zuerst. */
  const obergeschoss = (xs, wieViele = 2) => {
    if (floors === 1) for (const x of xs) fenster(x, base + 1); // (kein Stock darüber: sonst bliebe sie kahl)
    for (let f = floors - 1; f >= Math.max(1, floors - wieViele); f--) for (const x of xs) if (!sonne || Math.abs(x - tx) > 1.4 || decke(f) > 5) fenster(x, decke(f) + 0.85); // (nicht unter dem Bild am Giebel)
  };
  // Keramiksonne oder Sonnenuhr, wo die Wand unten frei bleibt
  const tx = -len * 0.22;
  const sonne = giebel && !p.arcade && p.ground === 'shop' && H > 6 && len > 7 && (seite === 1) === !!p.doorLeft ? giebelbild(p, seite) : '';
  maleGiebelbild(b, sonne, tx);
  const rebe = () => {
    b.bepflanzt = true;
    const gross = sonne ? 1 : Math.min(1.25 + 0.4 * los(), (H - base - 0.6) / 2.75);
    if (!b.winter) wein(b, tx, base + 2.6 * gross, seite, gross);
  };
  /** Giebelwerbung: ein großes Plakat im Rahmen. */
  const plakat = () => {
    const key = ['p:live', 'p:fest', 'p:floh'][Math.floor(los() * 3)];
    const breit = Math.min(2.5, len * 0.3, (H - 2.2) * atlasAspect(key));
    const hoch = breit / atlasAspect(key);
    // (vor dem Band auf Höhe der Decke, nicht in seiner Ebene: Dort flimmerte der Rahmen, ortsbau-test)
    G.rect(tx, 1.52, 0.03, breit + 0.24, hoch + 0.24, PAL.darkMetal);
    G.sign(tx, 1.64, 0.045, breit, key);
  };
  const holz = style === 'siding' || gegend === 'alpine' || gegend === 'schwarzwald';
  if (style === 'timber') {
    // Fachwerk ab dem ersten Stock: Schwellen auf jeder Decke, vier Ständer, zwei Streben
    const [u, t, z] = [decke(1), 0.16, 0.012];
    const x = len / 2 - 0.1;
    for (let f = 1; f <= floors; f++) G.rect(0, decke(f) - (f > 1 ? t : 0), z, 2 * x, t, PAL.timber);
    if (floors > 1) {
      for (const q of [-1, -0.36, 0.36, 1]) G.rect(q * (x - t / 2), u, z, t, H - u, PAL.timber);
      for (const s of [-1, 1]) G.quad([s * x * 0.4 - 0.1, u + t, z], [s * x * 0.4 + 0.1, u + t, z], [s * (x - 0.2) + 0.1, u + fh - t, z], [s * (x - 0.2) - 0.1, u + fh - t, z], PAL.timber);
    }
    if (giebel) b.at(xm, 0, 0, 0, () => timberGable(b, dd, H, rh));
    if (wurf < 0.3) rebe();
    else if (giebel) oben(false);
    else obergeschoss([0], wurf < 0.65 ? 1 : 2);
  } else if (style === 'panel') {
    // Plattenbau: die Fugen der Großtafeln laufen um die Ecke, daneben übereinander die kleinen Fenster der Bäder. Fünf
    // Geschosse ohne ein Fenster standen in jeder Lücke der Zeile
    for (let f = 1; f < floors; f++) b.T.rect(0, decke(f) - 0.03, 0.018, len - 2 * R, 0.06, p.wall ?? WHITE, { k: 0.78 });
    b.T.rect(0, base, 0.034, 0.05, H - base, p.wall ?? WHITE, { k: 0.8 });
    const x = len * (wurf < 0.5 ? 0.2 : -0.2);
    for (let f = 0; f < floors; f++) fenster(x, (f ? decke(f) : base) + 0.95, 0.7, 0.95, false);
  } else if (p.ziegel) {
    // Maueranker halten die Balken der Decken: schwarze Splinte, darüber ein helles Band
    for (let f = 1; f < floors; f++) {
      G.rect(0, decke(f) - 0.12, 0.012, len - 2 * R, 0.14, p.band ?? CITY.sand);
      for (const s of [-0.3, 0.3]) for (const q of [-1, 1]) b.xf([s * len, decke(f) - 0.55, 0.02], [0, 0, q * 0.6], 1, () => G.rect(0, -0.32, 0, 0.07, 0.64, PAL.darkMetal));
    }
    if (giebel) G.rect(0, H - 0.12, 0.012, len - 2 * R, 0.14, p.band ?? CITY.sand);
    if (wurf < 0.25 && !p.arcade) rebe();
    else if (gegend === 'american' && wurf < 0.75 && H > 6.2) plakat(); // (Reklame an der Ziegelwand wie in den Main Streets)
    else if (giebel) oben(wurf < 0.65);
    else obergeschoss(wurf < 0.6 ? [0] : [-len * 0.14, len * 0.14], 1);
  } else if (giebel && (holz || gegend === 'schiefer')) {
    // Alpen, Schwarzwald, Holzhäuser: das Giebeldreieck verbrettert. Schiefergegenden: die Wetterseite verschiefert
    const luft = (p.roofT ?? 0.24) - 0.04;
    const x = (dd / 2) * (1 - luft / rh);
    const farbe = holz ? CITY.woodDark : CITY.slate;
    F.tri([xm - x, H, 0.02], [xm + x, H, 0.02], [xm, H + rh - luft, 0.02], farbe, { g: [0.9, 1.05] });
    // (6 mm hinter der Stirn der Dachplatte, die 3 cm über die Wand steht: In ihrer Ebene flimmerte das Brett, fassaden-test)
    G.rect(xm, H - 0.14, 0.024, dd - 0.1, 0.14, holz ? farbe : frame);
    if (holz) for (let y = H + 0.55; y < H + rh * 0.7; y += 0.7) F.rect(xm, y, 0.0285, 2 * x * (1 - (y + 0.05 - H) / (rh - luft)), 0.05, farbe, { k: 0.66 });
    b.at(0, 0, 0.02, 0, () => oben(wurf < 0.5));
    if (wurf < 0.3) rebe();
    else if (floors > 2) obergeschoss([-tx], 1);
  } else {
    if (p.lowerCol === undefined && floors > 1) G.rect(0, decke(1) - 0.16, 0.012, len - 2 * R, 0.14, mix(frame, PAL.stone, 0.35), { g: [0.65, 1.12] });
    if (wurf < 0.3 && !p.arcade) {
      rebe();
      oben(false);
    } else if (wurf < 0.52 && H > 6.2 && !sonne) {
      plakat();
      oben(true);
    } else if (wurf < 0.75) {
      // (höchstens drei Fenster je Wand: Die Fernform hat sie nicht, mit vieren spiegelte ein schmales Haus nah doppelt so viel)
      obergeschoss([-tx * 0.7], 2);
      oben(false);
    } else {
      obergeschoss([-len * 0.22, len * 0.22], giebel ? 1 : 2);
      oben(false);
    }
  }
}

/** Nur die freie Stirnwand am Platz. Alle Teile landen in den vorhandenen Netzen des Hauses.
 * Zwei Fensterachsen lassen die Mitte für das Spalier und an manchen Läden die Keramiksonne frei.
 * Die ferne Wand braucht je Stockwerk zwei Scheiben, zwei Fensterbänke und ein Gesims (10 Dreiecke). */
function platzwand(b, p, base, gh, fh, floors, H, seite) {
  const { G, T } = b;
  const { w, d, style, platz } = p;
  const nah = !b.lod;
  const fachwerk = style === 'timber';
  const platte = style === 'panel' || platz === 'nachkrieg';
  const holz = style === 'siding' || platz === 'alpine' || platz === 'schwarzwald';
  const stein = platz === 'sandstein' ? CITY.redStone : platz === 'barock' ? CITY.sandDark : p.band ?? p.cornice ?? PAL.frame;
  const japan = platz === 'japanese';
  const leiste = japan ? p.lowerCol : fachwerk ? PAL.timber : holz ? p.corners || CITY.woodDark : stein;
  const frame = p.frame ?? PAL.frame;
  const laden = fachwerk || platte ? undefined : p.shutter ?? (platz === 'med' || platz === 'schiefer' ? DOORS[0] : undefined);
  const breite = platte ? 1.94 : platz === 'haussmann' ? 1.36 : 1.16;
  // Am japanischen Reihenhaus steht oft ein Straßenbaum vor dem hinteren Fenster.
  // Auf dem langen Giebel beide Achsen etwas näher zur Mitte, der Wein bleibt dazwischen.
  const abstand = japan ? Math.min(d * 0.255, Math.max(2.15, d * 0.2)) : d * 0.255;
  const achsen = [-abstand, abstand];
  const sonne = p.ground === 'shop' && H > 6 && !!p.doorLeft === (seite === 'r') && p.roof !== 'flat' && !p.arcade ? giebelbild(p, seite === 'r' ? 1 : -1) : '';
  b.sides(w, d, () => {
    for (let f = 0; f < floors; f++) {
      const unten = f ? base + gh + (f - 1) * fh : base;
      const oben = unten + (f ? fh : gh);
      const h = Math.min(p.winH ?? 1.35, oben - unten - 1.04);
      // Den Fenstersturz unter der Traufe halten. Die Vorderkante eines Giebeldachs
      // am Reihenhaus liegt genau 3 cm vor der Wand.
      const y = unten + (oben - unten - h) / 2 + (f === floors - 1 ? -0.07 : 0.1);
      const balken = fachwerk && f >= (p.timberFrom ?? 1);
      if (nah && balken) timber(b, d, unten, oben, achsen.map((x) => [x, breite]));
      else if (!japan || f > 0) G.rect(0, oben - 0.23, 0.013, d - 2 * R, 0.12, leiste);
      if (nah && holz && (f || p.lowerCol === undefined)) {
        // Schattenfugen der Bretter. In den Alpen und im Schiefer kleinere, versetzte Schindeln.
        const klein = platz === 'alpine' || platz === 'schiefer' || platz === 'schwarzwald';
        for (let k = 1; k * 0.34 < oben - unten - 0.25; k++) {
          const u = unten + k * 0.34;
          T.rect(0, u, 0.009, d - 2 * R, 0.032, p.wall ?? WHITE, { k: 0.73 });
          // Zwei versetzte Reihen als Fries genügen auch an vier Stockwerken.
          if (klein && f > 0 && k >= 5 && k <= 6) {
            for (let x = -d / 2 + 0.42 + (k % 2) * 0.34; x < d / 2 - R; x += 0.68) {
              T.rect(x, u - 0.31, 0.009, 0.025, 0.31, p.wall ?? WHITE, { k: 0.78 });
            }
          }
        }
      }
      for (const x of achsen) {
        if (nah) {
          b.win(x, y, breite, h, { flat: true, frame, shutter: laden });
          G.rect(x, y, 0.05, 0.055, h, frame); // (vor allem, was winA in die Scheibe legt)
          if (!platte) G.rect(x, y + h * 0.63, 0.05, breite, 0.05, frame);
          if (style === 'brick' || platz === 'barock' || platz === 'gruenderzeit' || platz === 'haussmann') {
            G.rect(x, y + h + 0.09, 0.05, breite + 0.48, 0.13, stein, { g: [0.65, 1.1] });
            G.rect(x, y + h + 0.06, 0.062, 0.24, 0.24, stein);
          }
        } else {
          G.rect(x, y, 0.015, breite, h, FENSTER.glas, { g: [1.12, 0.7], licht: b.brennt(x, y), glas: b.fensterWahl(x, y) });
        }
        G.rect(x, y - 0.16, 0.06, breite + 0.38, 0.1, balken ? frame : leiste, { g: [0.7, 1.1] });
      }
    }
    if (!nah) return;
    if (!fachwerk) {
      for (const s of [-1, 1]) G.rect(s * (d / 2 - 0.3), base, 0.019, 0.23, H - base - 0.15, leiste, { beide: true }); // (sie steht über die runde Hausecke hinaus)
      // (nur die Fuge der Platten: Ein halber Meter in Grau oder Hellblau stand hinter dem Brunnen wie ein zweiter Obelisk)
      if (platte) T.rect(0, base, 0.018, 0.07, H - base - 0.26, p.wall ?? WHITE, { k: 0.78 });
    }
    maleGiebelbild(b, sonne, 0);
    // Dasselbe Spalier wie auf der anderen Seite der Hauszeile. Hier steht es
    // mittig zwischen den Fenstern, damit der Wein die Scheiben frei lässt.
    if (mitSpalier(p)) {
      b.bepflanzt = true;
      for (const q of [-0.6, 0.6]) G.rect(q, base + 0.6, 0.02, 0.04, 1.9, CITY.woodDark);
      for (let j = 0; j < 4; j++) G.rect(0, base + 0.75 + j * 0.5, 0.022, 1.3, 0.04, CITY.woodDark);
      if (!b.winter) wein(b, 0, base + 2.6, seite === 'r' ? 1 : -1);
    }
  }, seite);
}

/**
 * Das Haus. p: w, d, floors, gh/fh (Geschosshöhen), base (Sockel), roof ('side' First längs der Straße, 'front'
 * Giebel zur Straße, 'hip', 'flat'), rh (Firsthöhe), roofCol, style ('plaster', 'timber', 'brick', 'siding'),
 * ground ('door', 'shop', 'garage'), shop (Schlüssel), cols (Fensterachsen), shutter, flowers, dormers, chimney,
 * terrace (Reihenhaus: Seiten glatt), jetty (Obergeschoss kragt vor). Regionale Zutaten: gable (Schaugiebel 'step',
 * 'neck', 'bell' vor einem Giebeldach zur Straße), lowerCol (Erdgeschoss in fester Farbe, darüber die Tönung),
 * balcony ({ col, flowers }: Holzbalkon vor dem ersten Stock), bay (Erker neben der Tür, bayFloors hoch), parapet
 * (Attika über dem Flachdach, cornice), balc ('iron': Balkönchen vor den Fenstern der Obergeschosse), eave (Vordach
 * über dem Erdgeschoss), hoist (Lastbalken im Giebel), horse (gekreuzte Giebelbretter), stoop (Treppe zum Hochparterre).
 * Gibt die Maße zurück.
 */
export function house(b, p) {
  const { T, F, G } = b;
  const near = b.lod === 0;
  const { w, d } = p;
  const floors = p.floors ?? 2;
  const base = p.base ?? 0.3;
  const shop = p.ground === 'shop';
  const gh = p.gh ?? (shop ? 3.4 : 2.75);
  const fh = p.fh ?? 2.6;
  const H = base + gh + (floors - 1) * fh;
  const roof = p.roof ?? 'side';
  const jet = floors > 1 ? p.jetty ?? 0 : 0;
  const dd = d + jet;
  const zc = (jet - d) / 2;
  const span = roof === 'front' ? w : dd;
  const rh = roof === 'flat' ? 0 : p.rh ?? (roof === 'mansard' ? 2.5 : span * (roof === 'hip' ? 0.38 : 0.52));
  const roofCol = p.roofCol ?? PAL.roof[0];
  // roofTint: die Dachflächen kommen weiß in b.R und bekommen ihre Farbe beim Verschmelzen (Dachfarbe des Orts, sonst
  // roofCol, das als info.roofCol mitgeht); rc/rp sind Farbe und Teil für die Dachflächen
  const RT = !!p.roofTint;
  const rc = RT ? 0xffffff : roofCol;
  const rp = RT ? { part: b.R } : {};
  const sideOver = p.terrace ? 0.03 : undefined;
  const style = p.style ?? 'plaster';
  const ww = p.winW ?? 1.0;
  const wh = p.winH ?? 1.3;
  const cols = p.cols ?? Math.max(2, Math.round(w / 2.4));
  const seitenCols = Math.max(1, Math.round(d / 4.2));
  const dcol = p.doorCol ?? (cols > 2 ? 1 : 0);
  const colX = (i, n = cols, width = w) => -width / 2 + (width / n) * (i + 0.5);
  const frame = p.frame ?? PAL.frame;
  const wand = p.wall ?? 0xffffff;
  const par = roof === 'flat' ? p.parapet ?? 0 : 0; // Attika: die Wand steigt über die oberste Fensterreihe
  // Unterkante der Scheiben (Geschoss f): Hohe Fenster (winH) rücken so weit nach unten, dass ihre Fasche (0,11) unter
  // Gurtgesims, Balkonplatte und Dachgesims passt (0,16 bis 0,17 unter der Decke), sonst liefen die vorn durchs Glas
  const gurt = floors > 1 && !p.arcade && style !== 'timber' && style !== 'panel' && !p.lowerCol;
  const enge = gurt || roof === 'hip' || roof === 'mansard';
  const bruestung = (soll, hoehe) => (enge ? Math.min(soll, hoehe - 0.29 - wh) : soll);
  const unterFenster = f => (f === 0 ? base + bruestung(0.9, gh) : base + gh + (f - 1) * fh + bruestung(0.82, fh));
  let over = 0.1;
  let top = 0; // höchster Punkt eines Schaugiebels

  // Sockel und Wandkörper
  // Ein eigener Stein (baseCol) bekommt überall den Ton des Bands darüber: Unter dem grauen Band stand sonst am
  // Sandsteinhaus noch ein sattroter Streifen
  const sockel = mix(p.baseCol ?? PAL.stone, CITY.ink ?? 0x2a2a2a, 0.28);
  // Fallrohr an jedem zweiten Haus (nach seinem Ort), damit Zeilen nicht in gleichen Strichen stehen
  const ort = b.m.elements;
  const rohr = !p.arcade && roof !== 'flat' && (((Math.round(ort[12] * 3.1) * 73856093) ^ (Math.round(ort[14] * 3.1) * 19349663)) >>> 0) % 2 === 0;
  const sockelfarbe = p.baseCol === undefined || p.arcade ? p.baseCol ?? PAL.stone : sockel;
  F.rbox(0, 0, -d / 2, w + 0.1, base, d + 0.1, R, sockelfarbe);
  const wallKs = [0.68, 0.97, 1.06, 0.65];
  const body = (y0, y1, depth, z) => T.rbox(0, y0, z, w, y1 - y0, depth, R, wand, {
    prof: [[0, 0], [0, 0.5], [0, y1 - y0 - 0.5], [0, y1 - y0]], ks: wallKs, top: false,
  });
  if (jet > 0) {
    body(base, base + gh, d, -d / 2);
    T.rbox(0, base + gh, zc, w, H - base - gh, dd, R, wand, { prof: [[0, 0], [0, H - base - gh - 0.5], [0, H - base - gh]], ks: [0.82, 1.06, 0.65], top: false, bottom: true });
    // Balkenköpfe unter dem vorkragenden Geschoss, über einem Laden flacher: Mit 30 cm reichten sie 4 cm in sein Schild
    const kopf = shop ? 0.2 : 0.3;
    if (near) for (let i = 0; i <= cols; i++) F.box(-w / 2 + 0.2 + ((w - 0.4) * i) / cols, base + gh - kopf, jet / 2, 0.16, kopf, jet, PAL.timber, { skip: 'k' });
  } else if (p.lowerCol !== undefined && floors > 1) {
    // Erdgeschoss fest gefärbt (Putz, dunkles Holz), darüber die Tönung (Holz, Putz)
    F.rbox(0, base, -d / 2, w, gh, d, R, p.lowerCol, { prof: [[0, 0], [0, gh]], ks: [0.9, 1], top: false });
    // Beide Wandteile stehen bündig. Schon 2 cm Überstand verdecken Scheiben und Holzfugen.
    T.rbox(0, base + gh, -d / 2, w, H + par - base - gh, d, R, wand, { prof: [[0, 0], [0, H + par - base - gh - 0.5], [0, H + par - base - gh]], ks: [0.82, 1.06, 0.65], top: false });
  } else body(base, H + par, d, -d / 2);

  // Nahform (Stylized 3D, B8/B9): Sockel 55 cm in dunklerem Stein als Spritzwasserband, Gurtgesims zwischen den Geschossen,
  // Ecklisenen an großen Wänden, Fallrohr an einer vorderen Ecke. Flach auf oder knapp vor der Wand, vor allem anderen
  // (Türen und Fenster liegen davor).
  if (near && !p.arcade) {
    // (Sockel und Eckbretter reichen bis in die runde Hausecke und stehen dort frei: von der Seite sieht man ihre
    // Rückseite, darum beidseitig – Code-Audit 6)
    // (an der Wand des Erdgeschosses, auch wenn die Obergeschosse vorkragen: 20 cm davor verdeckte er die Tür)
    // (ein eigener Stein bleibt im matten Eimer wie der Sockel darunter: Glatt daneben sah derselbe Ton grau aus)
    const band = p.baseCol === undefined ? G : F;
    b.sides(w, d, (len) => band.rect(0, 0, p.baseCol === undefined ? 0.006 : 0.01, len - 0.02, base + 0.55, sockel, { g: [0.86, 1], beide: true }), p.terrace ? 'f' : 'frl');
    if (gurt) {
      const gesims = mix(frame, wand === 0xffffff ? PAL.stone : wand, 0.35);
      for (let f = 1; f < floors; f++) {
        const y = base + gh + (f - 1) * fh - 0.16;
        b.sides(w, d, (len, side) => F.box(0, y, (side === 'f' ? jet : 0) + 0.03, len + 0.06, 0.14, 0.06, gesims, { skip: 'k', g: [0.65, 1.12] }), p.terrace ? 'f' : 'frl');
      }
    }
    if (w > 9 && !p.terrace && style !== 'timber') {
      const yl = shop ? base + gh : base + 0.55; // (am Laden erst über dem Erdgeschoss: Unten reicht die Tür fast bis an die Ecke)
      for (const sg of [-1, 1]) b.at(0, 0, jet, 0, () => T.box(sg * (w / 2 - 0.2), yl, 0.02, 0.4, H - yl - 0.05, 0.04, wand, { skip: 'b', k: 1.04 })); // (mit Rückseite: an der runden Ecke steht die Lisene frei)
    }
    if (rohr) {
      const fx = (p.doorLeft ? 1 : -1) * (w / 2 - 0.05);
      // (sein Ende steckt im Dach, 8 cm unter der Dachhaut: Genau in ihrer Ebene schien es als Punkt durch)
      b.at(0, 0, jet, 0, () => F.box(fx, 0, 0.07, 0.08, H - 0.12, 0.08, mix(PAL.darkMetal, PAL.stone, 0.45), { skip: 'b', g: [0.9, 1.05] }));
    }
  }
  // Giebelwand am Zeilen-Ende (Seitenwände eines Reihenhauses; in der Zeile verdeckt), auch unter einem flachen Dach und hinter
  // Lauben. Freistehende Häuser haben dort ohnehin Fenster.
  if (near && p.terrace && p.platzseiten !== 'rl') {
    b.sides(w, d, (len, side) => brandwand(b, p, { len, seite: side === 'r' ? 1 : -1, base, gh, fh, floors, H, rh, jet, dd, frame }), p.platzseiten === 'l' ? 'r' : p.platzseiten === 'r' ? 'l' : 'rl');
  }
  if (p.platzseiten) for (const seite of p.platzseiten) platzwand(b, p, base, gh, fh, floors, H, seite);

  // Giebeldreiecke und Dach
  if (roof === 'side') {
    b.at(0, 0, zc, Math.PI / 2, () => T.extrude(giebeldreieck(dd / 2, H, rh, p.roofT), -w / 2 + 0.01, w / 2 - 0.01, wand, { sides: false, g: [0.94, 1] }));
    b.gable(0, H, zc, w, dd, rh, rc, { axis: 'x', og: sideOver, oe: p.oe, t: p.roofT, ...rp });
  } else if (roof === 'front' && p.gable) {
    // Schaugiebel: Mauerscheibe 0,45 m stark vor dem Dach, ragt über die Dachfläche; das Dach beginnt dahinter
    const gz = 0.45;
    T.extrude(giebeldreieck(w / 2, H, rh, p.roofT), -d + 0.01, jet - gz, wand, { sides: false, g: [0.94, 1] });
    const back = -d - (p.og ?? 0.3);
    b.gable(0, H, (back + jet - gz) / 2, w, jet - gz - back, rh, rc, { axis: 'z', oe: sideOver ?? p.oe, og: 0, t: p.roofT, ...rp });
    top = showGable(b, p.gable, w, H, rh, jet, gz, { wall: wand, frame, cream: p.band ?? CITY.sand, hoist: p.hoist });
  } else if (roof === 'front') {
    T.extrude(giebeldreieck(w / 2, H, rh, p.roofT), -d + 0.01, jet - 0.01, wand, { sides: false, g: [0.94, 1] });
    b.gable(0, H, zc, w, dd, rh, rc, { axis: 'z', oe: sideOver ?? p.oe, og: p.og, t: p.roofT, ...rp });
    if (p.horse && near) {
      // gekreuzte Giebelbretter (Pferdeköpfe) über dem First
      const og = p.og ?? 0.3;
      for (const sgn of [-1, 1]) b.xf([0, H + rh - 0.25, jet + og + 0.05], [0, 0, sgn * 0.5], 1, () => F.box(0, 0, 0, 0.16, 1.5, 0.12, CITY.woodDark ?? PAL.timber));
    }
  } else if (roof === 'hip') {
    b.hip(0, H, zc, w, dd, rh, rc, { oe: p.oe, ...rp });
  } else if (roof === 'mansard') {
    // Mansarddach: steile Schürze zur Straße und nach hinten, oben flach
    const so = sideOver ?? 0.25;
    const RF = RT ? b.R : F;
    // Seitlich 1 cm hinter dem Gesims, sonst flimmern die Giebel.
    const profil = [[-dd / 2 - 0.3, H], [dd / 2 + 0.3, H], [dd / 2 - MANSARD, H + rh], [-dd / 2 + MANSARD, H + rh]];
    mansardprofil(b, profil, zc, w / 2 + so - 0.01, [0.84, 1.04], wand, rc, RF);
    F.box(0, H - 0.16, zc, w + 2 * so, 0.2, dd + 0.76, p.cornice ?? PAL.frame);
    RF.box(0, H + rh, zc, w + 2 * so, 0.1, dd - 2 * MANSARD + 0.3, mix(rc, CITY.ink, 0.3));
  } else {
    // Flachdach: dicke, leicht überstehende Platte mit runden Ecken; mit Attika ein Gesims an der Straßenseite
    F.rbox(0, H + par, zc, w + 0.24, 0.26, dd + 0.24, R + 0.1, p.roofCol ?? PAL.concrete, { prof: [[0, 0], [0, 0.2], [0.06, 0.26]], ks: [0.8, 0.95, 1], bottom: near });
    if (par > 0) F.box(0, H + par - 0.34, jet + 0.14, w + 0.3, 0.34, 0.28, p.cornice ?? PAL.frame, { g: [0.86, 1.04] });
  }

  // Beim Haus mit Garage stehen Tür, Fenster und Tor außerhalb des normalen Rasters.
  const garage = p.ground === 'garage';
  const gw = Math.min(2.6, w * 0.4);
  const gx = w / 2 - 0.5 - gw / 2;
  const tuerX = -w / 2 + 1.1;
  const fensterX = -w / 2 + 3;
  // Fachwerk
  if (style === 'timber') {
    for (let f = p.timberFrom === 0 ? 0 : 1; f < floors; f++) {
      const ya = f === 0 ? base + 0.55 : base + gh + (f - 1) * fh; // (unten steht es auf dem Steinband, die Balken liefen darüber bis zum Boden)
      const yb = f === 0 ? base + gh : ya + fh;
      b.sides(w, d, (len, side) => {
        const n = side === 'f' || side === 'k' ? cols : seitenCols;
        const eg = side === 'f' && f === 0;
        const oeffnungen = [];
        if (eg && garage) {
          oeffnungen.push([tuerX, 1]);
          if (w > 8) oeffnungen.push([fensterX, ww]);
          oeffnungen.push([gx, gw]);
        } else {
          for (let i = 0; i < n; i++) oeffnungen.push([colX(i, n, len), eg && i === dcol ? p.doorW ?? 1.05 : ww]);
        }
        const vor = side === 'f' && f > 0 ? jet : 0;
        b.at(0, 0, vor, 0, () => timber(b, len, ya, yb, oeffnungen));
      }, p.terrace ? 'f' : near ? 'frkl' : 'frl');
    }
    if (roof === 'front') b.at(0, 0, jet, 0, () => timberGable(b, w, H, rh));
    else if (roof === 'side' && !p.terrace) {
      b.sides(w, d, (len) => timberGable(b, len + jet, H, rh), 'rl');
    }
  }
  // Holzverschalung: feine Schattenfugen und helle Eckbretter
  if (style === 'siding' && near) {
    for (let y = (p.lowerCol !== undefined ? base + gh : base) + 0.35; y < H - 0.1; y += 0.34) {
      b.sides(w, d, (len) => T.rect(0, y, 0.009, len - 2 * R, 0.035, wand, { k: 0.84 }), p.terrace ? 'f' : 'frl');
    }
  }
  if ((style === 'siding' || p.corners) && p.corners !== false) {
    const cc = p.corners ?? frame;
    b.sides(w, d, (len) => {
      for (const s of [-1, 1]) G.rect(s * (len / 2 - 0.09 - R * 0.3), base, 0.012, 0.18, H - base, cc, near ? { beide: true } : undefined);
    }, p.terrace ? 'f' : 'frl');
  }
  // Plattenbau: Fugen der Großtafeln, waagerecht in Höhe der Geschossdecken, senkrecht zwischen den Achsen
  if (style === 'panel') {
    for (let f = 1; f <= floors; f++) {
      const y = f === floors ? H - 0.05 : base + gh + (f - 1) * fh - 0.03;
      b.sides(w, d, (len) => T.rect(0, y, 0.009, len - 2 * R, 0.06, wand, { k: 0.78 }), p.terrace ? 'f' : 'frl');
    }
    if (near) {
      b.at(0, 0, jet, 0, () => {
        for (let i = 1; i < cols; i++) T.rect(-w / 2 + (w / cols) * i, base, 0.009, 0.05, H - base, wand, { k: 0.8 });
      });
    }
  }
  // Loggien (Plattenbau, Nachkriegsbau): eingelassene Balkone mit farbiger Brüstung an jeder zweiten Achse
  if (p.loggia && floors > 1) {
    // (am Laden bleibt die Achse mit dem Ladenzeichen frei: Es steckte bis auf die Spitze in der Loggia)
    let ab = p.loggiaFrom ?? 1;
    if (shop && (ab - (p.doorLeft ? cols - 1 : 0)) % 2 === 0) ab = 1 - ab;
    for (let f = 1; f < floors; f++) {
      const y = base + gh + (f - 1) * fh;
      for (let i = ab; i < cols; i += 2) {
        const x = colX(i);
        const lw = Math.min(w / cols - 0.2, 2.4);
        F.box(x, y - 0.06, jet + 0.42, lw, 0.12, 0.84, PAL.concrete, { skip: 'k' });
        F.box(x, y + 0.06, jet + 0.8, lw, 0.9, 0.08, p.loggia[(i + f) % p.loggia.length], { skip: near ? 'b' : 'bk' }); // (Brüstung nah mit Rückseite: von der Seite sichtbar)
        // (Seitenwände von der Fassade bis an die Brüstung: 4 cm weiter vorn lagen sie mit ihr in einer Ebene und flimmerten)
        if (near) for (const sgn of [-1, 1]) F.box(x + sgn * (lw / 2 - 0.04), y + 0.06, jet + 0.38, 0.08, 0.9, 0.76, PAL.concrete, { skip: 'b' });
      }
    }
  }
  // Backstein: helle Bänder in Höhe der Geschossdecken
  if (style === 'brick') {
    for (let f = 1; f < floors; f++) {
      const y = base + gh + (f - 1) * fh - 0.12;
      b.sides(w, d, (len) => G.rect(0, y, 0.012, len - R, 0.14, p.band ?? CITY.sand), p.terrace ? 'f' : 'frl');
    }
  }

  // Straßenseite: Obergeschosse
  // An breiten Ladenfronten sitzen lackierte Fensterläden. Sie gehören nur zur Nahform.
  // Nur im freien Achsabstand. Holzstreben, Erker und schmale Reihen bleiben unverändert.
  const laden = near && shop && style === 'plaster' && !p.flatWin && w / cols >= 2 * ww + 0.32
    ? PAL.door[((SHOPS[p.shop]?.awn ?? 0) + 2) % 3] : undefined;
  // Breite der Läden: ein halbes Fenster, an schmalen Häusern nur bis kurz vor die Hauskante (am äußersten Fenster hing
  // der Laden sonst bis zu 14 cm neben der Wand in der Luft oder vor dem Nachbarhaus). 0,11 ist die Fasche (winA), 0,03
  // der Spalt zwischen ihr und dem Laden
  const ladenB = Math.min(ww / 2, w / cols / 2 - ww / 2 - 0.11 - 0.03 - (rohr ? 0.11 : 0.02)); // (neben dem Fallrohr 2 cm Luft)
  const winOpt = (f, i) => ({
    frame,
    cross: p.cross ?? 2,
    shutter: p.shutter ?? laden,
    shutterW: ladenB,
    flowers: p.flowers && near && (p.flowersAll || (i + f) % 2 === 0) ? p.flowers[(i + f) % p.flowers.length] : 0,
    sillCol: p.sillCol,
    // große Häuser: bündige Fenster (flacher Rahmen), sonst sprengen 50 Fenster das Dreiecksbudget
    flat: !!p.flatWin,
  });
  const bay = p.bay === undefined || shop ? -1 : p.bay === true ? (dcol + 1) % cols : p.bay;
  const bayF = p.bayFloors ?? 1;
  const erkerB = Math.min(w / cols + 0.7, 2.7);
  // Unter der Traufe bleibt die ganze Fasche frei (winA: 11 cm hoch und tief).
  // gable hebt die Ziegel um 7 cm an, die Dachplatte ist bis zu 1,1 × t dick.
  // Gleiche Scheibenhöhe in der Nah- und Fernform, auch an seitlichen Traufen.
  const rahmen = 0.11;
  const unterkante = H + 0.07 - 1.1 * (p.roofT ?? 0.24) - rahmen * rh / (span / 2);
  const unterTraufe = y => Math.min(wh, unterkante - y - rahmen - 0.02);
  for (let f = 1; f < floors; f++) {
    const y = unterFenster(f);
    const hoch = roof === 'side' ? unterTraufe(y) : wh;
    b.at(0, 0, jet, 0, () => {
      for (let i = 0; i < cols; i++) {
        if (i === bay && f < bayF) continue;
        b.win(colX(i), y, ww, hoch, winOpt(f, i));
        if (p.balc === 'iron') ironBalcony(b, colX(i), base + gh + (f - 1) * fh, ww);
      }
    });
  }
  // Laubengang (unten): so tief, sein Sturz so hoch über dem Sockel
  const gang = p.arcade && floors > 1;
  const ad = p.setback ?? 2.1;
  const ah = gh - 0.15;
  const vordach = base + gh + (shop ? 0.17 : 0.05); // (Unterkante an der Wand, über einem Laden höher: Seine Traufe hing 7 cm vor dem Schild)
  // Erdgeschoss
  const yUnten = unterFenster(0);
  const unten = roof === 'side' ? unterTraufe(yUnten) : wh;
  if (shop) {
    // Das Ladenzeichen hängt frei: am vorkragenden Geschoss vor dessen Wand, mit langem Ausleger vor den eisernen
    // Balkönchen (zwischen ihnen und dem Fallrohr an der Hausecke), sonst steckte es darin. Unter einem Vordach oder
    // einem Balkon über die ganze Front hängt es an einem Stab, zwischen ihm und der Markise.
    let zeichen = { z: jet, y: base + 4.1 };
    if (gang) zeichen = { z: ad, y: base + ah + 0.4 };
    else if (p.eave) zeichen = { z: jet + 0.63, y: vordach - 0.4 * 0.63, L: 0 };
    else if (p.balcony && floors > 1) zeichen = { z: jet + 0.63, y: base + gh - 0.17, L: 0 };
    else if (p.balc === 'iron') zeichen = { ...zeichen, L: 1.42, rand: Math.min(0.25, 0.08 + (w / cols - ww - 0.5) / 4) };
    over = Math.max(over, shopFront(b, w, p.shop, base, { doorLeft: p.doorLeft, door: p.door, frame, awning: p.awning, zeichen, gang: gang ? { z: ad, y: base + ah } : undefined }));
  } else if (garage) {
    G.box(gx, base * 0.3, 0.03, gw + 0.2, 2.25, 0.06, frame, { skip: 'kb' });
    for (let i = 0; i < 4; i++) G.rect(gx, base * 0.3 + 0.06 + i * 0.53, 0.065, gw, 0.49, p.door ?? DOORS[3], { g: [0.92, 1.03] });
    b.door(tuerX, 1.0, 2.1, p.door ?? DOORS[3], { y: base, steps: true, frame });
    if (w > 8) b.win(fensterX, yUnten, ww, unten, winOpt(0, 1));
    over = 0.45;
  } else {
    const dc = dcol;
    for (let i = 0; i < cols; i++) {
      if (i === dc) b.door(colX(i), p.doorW ?? 1.05, 2.1, p.door ?? DOORS[0], { y: base, steps: !p.stoop, light: p.light, frame, glass: p.doorGlass });
      else if (i !== bay) b.win(colX(i), yUnten, ww, unten, winOpt(0, i));
    }
    if (p.stoop && base > 0.4) stoop(b, colX(dc), p.doorW ?? 1.05, base); // (sein Überstand zählte nie: gleich danach 0,45)
    over = 0.45;
    if (near && p.lamp !== false) {
      // Laterne neben der Tür. Steht dort der Erker, hängt sie auf der anderen Seite (sie steckte in seiner Wand), und unter einer
      // tiefen Traufe hängt sie so weit unten, dass man sie von der Straße sieht
      const neben = (p.doorW ?? 1.05) / 2 + 0.3;
      const imErker = bay >= 0 && Math.abs(colX(dc) + neben - colX(bay)) < erkerB / 2 + 0.12;
      const lx = colX(dc) + (imErker ? -neben : neben);
      const traufe = roof === 'side' ? H + 0.07 - ((p.oe ?? 0.58) * rh) / (span / 2) - (p.roofT ?? 0.24) : roof === 'hip' ? H - 0.17 : H;
      const ly = Math.min(base + 1.78, traufe - 0.3);
      F.box(lx, ly + 0.17, 0.06, 0.07, 0.07, 0.12, PAL.darkMetal);
      G.lathe(lx, ly, 0.13, [[0.05, 0], [0.09, 0.04]], PAL.darkMetal, { seg: 6, bottom: true, top: false });
      G.lathe(lx, ly, 0.13, [[0.09, 0.04], [0.09, 0.2]], 0xffe9a8, { seg: 6, top: false, licht: true });
      G.lathe(lx, ly, 0.13, [[0.09, 0.2], [0.02, 0.27]], PAL.darkMetal, { seg: 6 });
    }
  }
  // Laubengang vor dem Erdgeschoss (Bern, Thun, Innsbruck, Turin): Pfeiler zwischen den Achsen, Bögen darüber,
  // dunkle Decke; der Gang liegt vor der Fassade, auf dem Vorplatz des zurückgesetzten Hauses (setback = Tiefe)
  if (gang) {
    const aw = w / cols;
    const kopf = base + ah; // Unterkante des Sturzes
    T.box(0, kopf, ad / 2, w, gh - ah + 0.35, ad, wand, { skip: 'k', g: [0.9, 1] });
    F.box(0, kopf - 0.02, ad / 2, w - 0.1, 0.03, ad - 0.1, 0x6a645c, { skip: 't' });
    // Pfeiler schlank (44 cm), an der Hauskante 30: Dort steht der des Nachbarn daneben
    const kante = (i, s) => (i === 0 ? -w / 2 + 0.3 : i === cols ? w / 2 - 0.3 : -w / 2 + aw * i + s * 0.22);
    for (let i = 0; i <= cols; i++) {
      const [x0, x1] = [i ? kante(i, -1) : -w / 2, i < cols ? kante(i, 1) : w / 2];
      // (Pfeiler und Bogen stehen frei vor der Fassade: Unter dem Gang und schräg von der Seite sieht man auch ihre
      // Rückseite; ohne sie sah man durch sie hindurch – Code-Audit 6, Durchsicht-Prüfung)
      // (sie stehen auf dem Boden des Gangs, haus-regionen.js yard: 0,13; in ihm flimmerten sie mit seiner Kante)
      T.box((x0 + x1) / 2, 0.13, ad - 0.25, x1 - x0, kopf - 0.13, 0.5, wand, { skip: 'b', g: [0.86, 1] });
      if (near && i < cols) {
        // Rundbogen von Pfeiler zu Pfeiler, bündig mit ihnen, 34 cm stark. Seine Höhe lässt darunter Platz für die
        // Schaufenster: An einer breiten Achse wird er zum Korbbogen.
        const [a, e] = [x1, kante(i + 1, -1)];
        const r = (e - a) / 2;
        const hoch = Math.min(r, ah * 0.34);
        const n = 8;
        const bogen = Array.from({ length: n + 1 }, (_, k) => [(a + e) / 2 - Math.cos((k / n) * Math.PI) * r, kopf - 0.1 - hoch + Math.sin((k / n) * Math.PI) * hoch]);
        T.extrude([...bogen, [e, kopf], [a, kopf]], ad - 0.34, ad, wand, { sides: false });
        const [P, N, idx] = [[], [], []];
        bogen.forEach(([x, y], k) => {
          const v = [-(x - (a + e) / 2) / r, -(y - (kopf - 0.1 - hoch)) / hoch, 0];
          for (const z of [ad - 0.34, ad]) {
            P.push(x, y, z);
            N.push(...v);
          }
          if (k) idx.push(2 * k - 2, 2 * k - 1, 2 * k + 1, 2 * k - 2, 2 * k + 1, 2 * k);
        });
        T.mesh(P, N, idx, wand, { k: 0.86 });
      }
    }
    over = Math.max(over, ad + 0.05);
  }
  // Giebelfenster
  if (roof === 'front' && rh > 2.6 && p.gableWin !== false && !p.gable) {
    b.at(0, 0, jet, 0, () => {
      if (p.gableWin === 'round') {
        G.disc(0, H + rh * 0.36, 0.015, 0.42, mix(PAL.glass, PAL.glassDark, 0.3), { seg: near ? 14 : 8 });
        if (near) b.xf([0, H + rh * 0.36, 0.03], [Math.PI / 2, 0, 0], 1, () => G.torus(0, 0, 0, 0.45, 0.05, frame, { seg: 14, tube: 4 }));
      } else b.win(0, H + rh * 0.24, 0.8, 0.95, { frame, cross: 1, shutter: p.shutter, flowers: p.flowers && near ? p.flowers[0] : 0 });
    });
  }
  // Seitenwände (freistehend): je Geschoss ein, zwei Fenster
  if (!p.terrace && p.sideWin !== false) {
    b.sides(w, d, (len, side) => {
      const n = seitenCols;
      for (let f = 0; f < floors; f++) {
        const y = unterFenster(f);
        const hoch = roof === 'front' ? unterTraufe(y) : wh;
        for (let i = 0; i < n; i++) {
          if (f === 0 && shop && side === 'r' && i === 0) continue;
          b.win(colX(i, n, len), y, ww, hoch, { frame, cross: p.cross ?? 2, shutter: p.shutter, flat: !near || !!p.flatWin });
        }
      }
      if (roof === 'side' && rh > 2.6) b.win(0, H + rh * 0.22, 0.8, 0.95, { frame, cross: 1 });
    }, 'rl');
  }
  // Gauben auf der Straßenseite (bei First längs der Straße und auf der Mansarde)
  if ((roof === 'side' || roof === 'mansard') && p.dormers) {
    const n = p.dormers;
    const dw = 1.25;
    const dh = 1.15;
    const y0 = H + (roof === 'side' ? rh * 0.16 : 0.3);
    const slope = roof === 'side' ? dd / 2 / rh : (MANSARD + 0.3) / rh;
    const zf = zc + dd / 2 + (roof === 'side' ? 0 : 0.3) - (y0 - H) * slope - 0.12;
    const run = (dh + 0.55) * slope + (roof === 'side' ? 0 : 0.3);
    for (let i = 0; i < n; i++) {
      const x = colX(i, n) * (n === 1 ? 0 : 0.92);
      T.box(x, y0, zf - run / 2, dw, dh, run, wand, { skip: 'kb', k: 0.97 });
      b.gable(x, y0 + dh, zf - run / 2, dw, run, 0.5, rc, { axis: 'z', oe: 0.14, og: 0.14, t: 0.12, ridge: false, ...rp });
      T.extrude([[x - dw / 2, y0 + dh], [x + dw / 2, y0 + dh], [x, y0 + dh + 0.5]], zf - 0.02, zf, wand, { sides: false, caps: 'f' });
      b.at(x, 0, zf, 0, () => b.win(0, y0 + 0.25, 0.75, 0.8, { frame, cross: 1, sill: false, fw: 0.07 }));
    }
  }
  // Erker neben der Tür (über bayFloors Geschosse), mit kleinem Walmdach
  if (bay >= 0) {
    const bx = colX(bay);
    const bw = erkerB;
    const bh = gh + (bayF - 1) * fh - 0.15;
    T.box(bx, base, jet + 0.35, bw, bh, 0.7, wand, { skip: 'b', g: [0.92, 1] });
    if (near) F.box(bx, 0, (jet + 0.76) / 2, bw + 0.1, base, jet + 0.76, sockelfarbe, { skip: 'kb' }); // (auch unter ihm steht der Sockel, sonst schwebte er)
    for (let f = 0; f < bayF; f++) {
      const y = f === 0 ? base + 0.75 : unterFenster(f);
      // Das kleine Walmdach des Erkers hat eine eigene, waagerechte Untersicht.
      const hoch = Math.min(wh + 0.2, base + bh + 0.05 - 0.22 - y - rahmen - 0.02);
      b.at(bx, 0, jet + 0.7, 0, () => b.win(0, y, bw - 0.75, hoch, winOpt(f, bay)));
      if (near) for (const sgn of [-1, 1]) b.at(bx + sgn * bw / 2, 0, jet + 0.35, sgn * Math.PI / 2, () => G.rect(0, y + 0.1, 0.01, 0.34, hoch - 0.2, PAL.glass));
    }
    b.hip(bx, base + bh, jet + 0.42, bw, 0.84, 0.45, p.bayRoof ?? rc, { oe: 0.1, ...(p.bayRoof ? {} : rp) });
    over = Math.max(over, 0.85);
  }
  // Holzbalkon vor dem ersten Stock (Alpen): Boden, Brüstung mit Brettern, Blumenkästen, Konsolen
  if (p.balcony && floors > 1) {
    // Konsolen auf den Grenzen der Achsen, beim Haus mit Garage neben Tür, Fenster und Tor: sonst ragten sie durchs Glas
    // (dicht am Tor, es ist 2,6 m breit; tuer: Rand des Türrahmens, seite: Fensterladen oder Fasche neben der Scheibe)
    const achsen = Array.from({ length: cols + 1 }, (_, i) => -w / 2 + (w / cols) * i);
    const tor = gx - gw / 2 - 0.17;
    const tuer = tuerX + 0.6;
    const seite = p.shutter ? ww / 2 + 0.14 : 0.11;
    const eng = w > 8 ? (tuer + fensterX - ww / 2 - seite) / 2 : tuer + 0.07;
    const stehen = garage ? [-w / 2, eng, (eng + tor) / 2, tor, w / 2] : achsen;
    // Neben einem Erker über zwei Geschosse endet der Balkon an dessen Seite: Über die ganze Front liefe er durch das Erkerfenster
    let [x0, x1] = [-w / 2, w / 2];
    if (bay >= 0 && bayF > 1) {
      const [bx, halb] = [colX(bay), erkerB / 2 - 0.25]; // (balcony lässt an jedem Ende 25 cm frei)
      if (bx >= 0) x1 = bx - halb;
      else x0 = bx + halb;
    }
    const xm = (x0 + x1) / 2;
    const o = shop ? p.balcony : { ...p.balcony, stehen: stehen.filter(x => x >= x0 && x <= x1).map(x => x - xm) };
    b.at(xm, 0, 0, 0, () => { over = Math.max(over, balcony(b, x1 - x0, base + gh, jet, o, shop ? schildBreite(w, p.shop) / 2 + 0.03 : 0)); });
  }
  // Vordach über dem Erdgeschoss (Japan)
  if (p.eave) {
    const y = vordach;
    b.at(0, 0, jet, Math.PI / 2, () => F.extrude([[0, y], [0, y + 0.14], [-0.95, y - 0.24], [-0.95, y - 0.38]], -w / 2 - 0.12, w / 2 + 0.12, p.eave, { g: [0.86, 1.02], crease: 2 }));
    over = Math.max(over, 1.0);
  }
  // Schornstein
  if (p.chimney !== false && roof !== 'flat') {
    const cx = (p.chimneyX ?? 0.24) * w;
    if (roof === 'mansard') b.chimney(cx, H + rh, zc - 0.6, 1.3, p.chimneyCol);
    else if (roof === 'side') b.chimney(cx, H + rh * 0.45, zc - dd * 0.16, rh * 0.55 + 0.75, p.chimneyCol);
    else if (roof === 'front') b.chimney(w * 0.2, H + rh * 0.4, -d * 0.62, rh * 0.6 + 0.7, p.chimneyCol);
    else b.chimney(cx * 0.6, H + rh * 0.5, zc - dd * 0.1, rh * 0.5 + 0.8, p.chimneyCol);
  }
  if (p.loggia && floors > 1) over = Math.max(over, 0.95);
  // Backstein ist die Wand, wenn der Ort sie so färbt (citycore.js geoRaten), hier immer, Holz und Beton nie
  const backstein = { brick: true, siding: false, panel: false }[style];
  return { w, d, h: Math.max(H + par + rh + (roof === 'flat' ? 0.26 : 0.9), top + 0.1), eaves: H, over, rh, ...(backstein !== undefined ? { backstein } : {}), ...(RT && roof !== 'flat' ? { roofCol } : {}) };
}

// --- Bauteile für besondere Häuser ---------------------------------------------------------------------------
/** Umriss einer Bogenöffnung um x: Breite w, Fuß y0, Scheitelhöhe h; pointed = Spitzbogen. */
export function arch(x, w, y0, h, n = 8, pointed = false) {
  const r = w / 2;
  const pts = [[x - r, y0], [x + r, y0]];
  if (pointed) {
    // Zwei Kreisbögen um die gegenüberliegenden Kämpfer treffen sich nach 60 Grad genau über der Mitte. Ein niedriger Bogen wird gestaucht.
    const voll = r * Math.sqrt(3);
    const yc = Math.max(y0, y0 + h - voll);
    const hoch = (2 * r * (y0 + h - yc)) / voll;
    const m = Math.max(2, 2 * Math.round(n / 2)); // gerade Zahl, damit eine Ecke auf der Spitze liegt
    for (let i = 0; i <= m; i++) {
      const links = i > m / 2;
      const ang = ((links ? m - i : i) / m) * 2 * (Math.PI / 3);
      const px = 2 * r * Math.cos(ang) - r;
      pts.push([x + (links ? -px : px), yc + hoch * Math.sin(ang)]);
    }
  } else {
    const yc = y0 + h - r;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI;
      pts.push([x + Math.cos(a) * r, yc + Math.sin(a) * r]);
    }
  }
  return pts;
}

/**
 * Bogenfenster in der Wandebene: Scheibe und Rahmenband (G); o.licht: nachts brennt dahinter Licht. o.tor: ein Portal oder Torbogen,
 * er steht auf dem Boden, und sein Rahmen hat unten keine Schwelle.
 */
export function archWin(b, x, y, w, h, o = {}) {
  const { G } = b;
  const fw = o.fw ?? 0.12;
  const n = b.lod ? 6 : 10;
  const inner = arch(x, w, y, h, n, o.pointed);
  const outer = arch(x, w + 2 * fw, o.tor ? y : y - fw, h + (o.tor ? fw : 2 * fw), n, o.pointed);
  G.extrude(inner, 0.014, 0.015, o.pane ?? mix(PAL.glass, PAL.glassDark, 0.45), { caps: 'f', sides: false, g: [1.15, 0.75], licht: o.licht });
  const [links, rechts, ...bogen] = inner;
  const rahmen = o.tor ? [outer[0], links, ...bogen.reverse(), rechts, ...outer.slice(1)] : outer;
  G.extrude(rahmen, 0, b.lod ? 0.02 : 0.07, o.frame ?? PAL.stone, { caps: 'f', holes: o.tor ? undefined : [inner], sides: !b.lod });
  if (!b.lod && o.cross !== 0) {
    G.rect(x, y, 0.03, 0.07, h - 0.05, o.frame ?? PAL.stone);
    if (h > 2.2) G.rect(x, y + h * 0.45, 0.04, w, 0.07, o.frame ?? PAL.stone);
  }
}

/** Turmuhr (Durchmesser 2r) in der Wandebene: helles Zifferblatt, goldener Ring, Zeiger auf zehn nach zehn. */
export function clock(b, x, y, r) {
  const { G } = b;
  G.disc(x, y, 0.03, r, CITY.ivory, { seg: b.lod ? 10 : 20 });
  if (b.lod) return;
  b.xf([x, y, 0.03], [Math.PI / 2, 0, 0], 1, () => G.torus(0, 0, 0, r, r * 0.09, CITY.gold, { seg: 20, tube: 5 }));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const l = i % 3 === 0 ? 0.2 : 0.1;
    const s = Math.sin(a);
    const c = Math.cos(a);
    const t = r * 0.035;
    const r0 = r * (0.86 - l);
    const r1 = r * 0.86;
    G.quad([x + s * r0 - c * t, y + c * r0 + s * t, 0.04], [x + s * r0 + c * t, y + c * r0 - s * t, 0.04], [x + s * r1 + c * t, y + c * r1 - s * t, 0.04], [x + s * r1 - c * t, y + c * r1 + s * t, 0.04], CITY.ink);
  }
  const hand = (a, len, t) => {
    const s = Math.sin(a);
    const c = Math.cos(a);
    G.quad([x - c * t, y + s * t, 0.05], [x + c * t, y - s * t, 0.05], [x + s * len + c * t * 0.5, y + c * len - s * t * 0.5, 0.05], [x + s * len - c * t * 0.5, y + c * len + s * t * 0.5, 0.05], CITY.ink);
  };
  hand(-Math.PI / 3, r * 0.5, r * 0.06);
  hand(Math.PI / 3, r * 0.72, r * 0.045);
  G.disc(x, y, 0.055, r * 0.08, CITY.gold, { seg: 8 });
}

/** Fahnenmast mit wehender Fahne (Streifen cols von oben nach unten). */
// Fahnen nur in Pastell mit Weiß: festlich, ohne an Landesflaggen zu erinnern
// (Farbe auch unten: Ein weißer Streifen am Rand verschwand vor der hellen Wand, die Fahne sah abgeschnitten aus)
export const FLAG = Object.fromEntries(Object.entries({ pink: 0xf4a6c0, mint: 0x8fd3c2, apricot: 0xf6c56b, lilac: 0xc3a6e6 }).map(([k, c]) => [k, [c, PAL.frame, c]]));
export function flag(b, x, y, z, h, cols, fw = 1.5) {
  const { F } = b;
  F.cyl(x, y, z, 0.05, 0.035, h, PAL.steel, { seg: 6 });
  F.ball(x, y + h + 0.04, z, 0.07, CITY.gold, { ws: 6, hs: 4 });
  if (b.lod > 1) return;
  const fh = fw * 0.62;
  const n = cols.length;
  const seg = b.lod ? 2 : 4;
  for (let j = 0; j < n; j++) {
    const y1 = y + h - 0.1 - (fh * j) / n;
    const y0 = y1 - fh / n;
    for (let i = 0; i < seg; i++) {
      const wave = (u) => Math.sin(u * 5.2) * 0.1 * u;
      const u0 = i / seg;
      const u1 = (i + 1) / seg;
      const A = [x + 0.04 + u0 * fw, y0 - u0 * 0.08, z + wave(u0)];
      const B = [x + 0.04 + u1 * fw, y0 - u1 * 0.08, z + wave(u1)];
      const C = [x + 0.04 + u1 * fw, y1 - u1 * 0.08, z + wave(u1)];
      const D = [x + 0.04 + u0 * fw, y1 - u0 * 0.08, z + wave(u0)];
      F.quad(A, B, C, D, cols[j]);
      F.quad(B, A, D, C, cols[j], { k: 0.85 });
    }
  }
}

/** Wetterhahn auf einer Kugel (Spitze von Kirchtürmen): steht im Ursprung auf der Höhe y. */
export function weathercock(b, x, y, z) {
  const { F, G } = b;
  F.ball(x, y + 0.22, z, 0.22, CITY.gold, { ws: 8, hs: 5 });
  F.cyl(x, y + 0.4, z, 0.03, 0.03, 0.75, CITY.ink, { seg: 5 });
  if (b.lod) return;
  const body = [[-0.42, 0.1], [-0.3, -0.06], [0.12, -0.1], [0.3, 0.06], [0.34, 0.3], [0.44, 0.3], [0.36, 0.42], [0.22, 0.4], [0.16, 0.2], [-0.1, 0.16], [-0.36, 0.42], [-0.46, 0.34]];
  b.at(x, y + 1.2, z, 0, () => G.extrude(body, -0.02, 0.02, CITY.gold, { crease: 2 }));
}

/** Zwiebelhaube als Profil (Radius r, Höhe h). */
export const onion = (r, h) => [[r * 0.9, 0], [r * 1.22, h * 0.14], [r * 1.3, h * 0.3], [r * 1.12, h * 0.46], [r * 0.7, h * 0.62], [r * 0.3, h * 0.76], [r * 0.1, h * 0.9], [0, h]];
/** Kuppel als Profil. */
export const dome = (r, h, n = 6) => Array.from({ length: n + 1 }, (_, i) => [Math.max(0, r * Math.cos((i / n) * Math.PI / 2)), h * Math.sin((i / n) * Math.PI / 2)]);

/** Platz- oder Hofboden: flache Platte mit runder Kante (liegt 8 cm über dem Gelände, damit nichts flimmert). */
export function slab(b, x, z, w, d, col, h = 0.08) {
  b.F.rbox(x, 0, z, w, h, d, 0.3, col, { prof: [[0.04, 0], [0, 0.04], [0, h]], ks: [0.85, 0.9, 1], seg: 2 });
}

/** Wo an einem Hinterhaus (p: siehe hinterhaus) was sitzt: Geschosse, Traufe H, Dachhöhe rh, Achsen und Maße der Fenster, die Haustür. */
export function hinterRaster(p) {
  const { w, d } = p;
  const floors = p.floors ?? 2;
  const fh = p.fh ?? 2.9;
  const base = 0.4;
  const roof = p.roof ?? 'side';
  const span = roof === 'front' ? w / 2 : d / 2;
  const cols = p.cols ?? Math.max(1, Math.round(w / 2.6));
  return {
    floors, fh, base, roof, span, cols,
    H: p.h ?? base + floors * fh,
    rh: roof === 'flat' ? 0 : p.rh ?? span * (roof === 'hip' ? 0.7 : 0.95),
    ww: p.winW ?? Math.min(1.1, (w / cols) * 0.5),
    wh: p.winH ?? Math.min(1.4, fh * 0.48),
    doorI: p.door === false || p.tor ? -1 : p.door ?? Math.floor(cols / 2),
  };
}
/**
 * Hinterhaus (Stylized 3D, Paket B9b): die schlanke Form der hinteren Reihen der Stadttiefe und der Häuser, die einen
 * Querstraßen-Stummel abschließen. Nur, was man von der Straße aus sieht: Vorderwand und Seiten, keine Rückwand und kein
 * Boden; Fenster als Farbfelder nur vorn (Glas, dunkler Raum, Gardine, Rollo, oben ein Schattenstreifen), Sockel als
 * dunkles Band, Dach (Sattel quer oder längs, Walm, flach mit Attika und Aufbau) mit Untersicht und Traufbrett vorn,
 * Schornstein nach Wunsch. Nah und fern dieselbe Form, rund 40 bis 150 Dreiecke statt 358 bis 384 der Fernform eines
 * Hauses an der Straße. Dachflächen in b.R (Farbe des Orts beim Verschmelzen), Wände in T (Instanzfarbe).
 * p: w, d, floors, fh (Geschosshöhe), roof ('side' First längs der Straße, 'front' Giebel zur Straße, 'hip', 'flat'),
 * rh (Dachhöhe), cols (Fensterachsen), band (Fensterbänder je Geschoss, Büros), tor (Tor statt Fenster im Erdgeschoss:
 * Schuppen, Scheune), door (Haustür), chimney, par (Attika), aufbau (Dachaufbau bei flachem Dach), roofCol.
 */
export function hinterhaus(b, p) {
  const { T, F, G } = b;
  const Rp = b.R;
  const { w, d } = p;
  const { floors, fh, base, roof, span, cols, H, rh, ww, wh, doorI } = hinterRaster(p);
  const par = roof === 'flat' ? p.par ?? 0.7 : 0;
  const roofCol = p.roofCol ?? PAL.roof[0];
  const dunkel = mix(PAL.stone, CITY.ink ?? 0x2a2a2a, 0.3);
  const brett = CITY.woodDark ?? PAL.timber;
  // Wände: vorn und an den Seiten (die Rückseite schaut nie zur Straße), Sockel als dunkles Band vorn
  // (unter einem Satteldach enden sie 5 cm unter der Dachhaut: Genau in ihrer Ebene schien die Kante als Punktreihe durch)
  const luft = roof === 'side' || roof === 'front' ? 0.05 : 0;
  T.box(0, 0, -d / 2, w, H + par - luft, d, WHITE, { skip: 'ktb', g: [0.86, 1] });
  F.rect(0, 0, 0.03, w, base + 0.25, dunkel, { g: [0.85, 1] });
  const zf = p.glasVor ?? 0.02; // so weit stehen die Scheiben vor der Wand
  // Fenster: Farbfelder nach einem festen Muster je Achse und Geschoss (gleiches Haus, gleiches Bild)
  const seed = Math.round(w * 13 + d * 7 + floors * 3);
  const fuellung = (i, f) => {
    const k = ((i * 73 + f * 151 + seed * 29) ^ (seed >> 1)) % 9;
    if (k === 0 || k === 5) return FENSTER.raum;
    if (k === 1) return mix(FENSTER.gardine, FENSTER.glas, 0.45);
    if (k === 2) return mix(FENSTER.rollo, FENSTER.glas, 0.35);
    return FENSTER.glas;
  };
  // (nachts Licht in drei von sieben, wie in den Häusern davor; ein dunkler Raum bleibt dunkel)
  const licht = (x, y, was) => was !== FENSTER.raum && b.brennt(x, y);
  for (let f = 0; f < floors; f++) {
    const y = base + f * fh + fh * 0.3;
    if (f === 0 && p.tor) {
      // Tor über die halbe Breite, daneben dunkles Holz als Feld
      G.rect(0, 0.05, 0.04, Math.min(3.6, w * 0.5), Math.min(3.2, fh * 0.85), p.tor, { g: [0.9, 1.04] });
      continue;
    }
    if (p.band) {
      // Fensterband: drei Felder je Geschoss, leicht verschieden (Büros, Wohnblöcke)
      const bw = (w - 1.4) / 3;
      for (let i = 0; i < 3; i++) {
        const x = -w / 2 + 0.7 + bw * (i + 0.5);
        const was = fuellung(i, f);
        G.rect(x, y, zf, bw - 0.08, wh, was === FENSTER.raum ? mix(FENSTER.raum, FENSTER.glas, 0.5) : FENSTER.glas, { g: [1.2, 0.75], licht: licht(x, y, was), glas: b.fensterWahl(x, y) });
      }
      continue;
    }
    for (let i = 0; i < cols; i++) {
      const x = -w / 2 + (w / cols) * (i + 0.5);
      if (f === 0 && i === doorI) {
        G.rect(x, 0.05, 0.04, 1.1, Math.min(2.3, fh * 0.8), DOORS[(seed + i) % DOORS.length], { g: [0.9, 1.04] });
        continue;
      }
      const was = fuellung(i, f);
      const glas = b.fensterWahl(x, y); // (auch das Fenster mit Gardine liegt hinter Glas)
      G.rect(x, y, zf, ww, wh, was, { g: [1.2, 0.75], licht: licht(x, y, was), glas });
      if (floors <= 3) G.rect(x, y + wh - 0.1, zf + 0.012, ww, 0.1, FENSTER.laibung, { k: 0.9, glas });
    }
  }
  // p.seiten: so viele Fenster je Geschoss auch in beiden Seitenwänden, ab dem ersten Stock (Großstadt: Man sieht sie vom
  // Fluss und vom Platz)
  if (p.seiten) for (const s of [-1, 1]) b.at((s * w) / 2, 0, -d / 2, (s * Math.PI) / 2, () => {
    for (let f = 1; f < floors; f++) for (let i = 0; i < p.seiten; i++) {
      const x = -d / 2 + (d / p.seiten) * (i + 0.5);
      const y = base + f * fh + fh * 0.3;
      const was = fuellung(i + s + 2, f);
      G.rect(x, y, zf, ww, wh, was, { g: [1.2, 0.75], licht: licht(x + s, y, was), glas: b.fensterWahl(x, y) });
    }
  });
  // Dach
  const oe = 0.45;
  const t = 0.2;
  let hTop;
  if (roof === 'side') {
    // First längs der Straße: Traufe vorn mit Untersicht und Traufbrett, Giebeldreiecke an den Seiten
    const og = 0.3;
    const sl = rh / span;
    const ye = H - oe * sl;
    const yr = H + rh;
    const X = w / 2 + og;
    // (Dachflächen beidseitig: Den Überstand am Ortgang sieht man von unten – Code-Audit 6)
    Rp.quad([-X, ye, oe], [X, ye, oe], [X, yr, -d / 2], [-X, yr, -d / 2], WHITE, { g: [0.84, 1.05], beide: true });
    Rp.quad([X, ye, -d - oe], [-X, ye, -d - oe], [-X, yr, -d / 2], [X, yr, -d / 2], WHITE, { g: [0.84, 1.05], beide: true });
    F.quad([-X, ye - t, oe], [X, ye - t, oe], [X, ye, oe], [-X, ye, oe], brett);
    F.quad([-X, ye - t, oe], [-X, ye - t, 0], [X, ye - t, 0], [X, ye - t, oe], FENSTER.untersicht);
    // (die Enden der Traufe am Giebel zu: Schräg von der Seite sah man in sie hinein)
    F.quad([X, ye - t, oe], [X, ye - t, 0], [X, H, 0], [X, ye, oe], brett);
    F.quad([-X, ye - t, 0], [-X, ye - t, oe], [-X, ye, oe], [-X, H, 0], brett);
    T.tri([w / 2, H - luft, 0], [w / 2, H - luft, -d], [w / 2, yr - luft, -d / 2], WHITE);
    T.tri([-w / 2, H - luft, -d], [-w / 2, H - luft, 0], [-w / 2, yr - luft, -d / 2], WHITE);
    hTop = yr;
  } else if (roof === 'front') {
    // Giebel zur Straße: zwei Dachseiten, Giebeldreieck vorn mit Ortgangbrettern, Untersicht an beiden Traufen
    const og = 0.3;
    const sl = rh / span;
    const ye = H - oe * sl;
    const yr = H + rh;
    const X = w / 2 + oe;
    // (Dachflächen beidseitig: Den Überstand über dem Giebel sieht man von der Straße aus von unten – Code-Audit 6)
    Rp.quad([-X, ye, -d], [-X, ye, og], [0, yr, og], [0, yr, -d], WHITE, { g: [0.84, 1.05], beide: true });
    Rp.quad([X, ye, og], [X, ye, -d], [0, yr, -d], [0, yr, og], WHITE, { g: [0.84, 1.05], beide: true });
    T.tri([-w / 2, H - luft, 0], [w / 2, H - luft, 0], [0, yr - luft, 0], WHITE);
    F.quad([-X, ye - t, og], [0, yr - t, og], [0, yr, og], [-X, ye, og], brett);
    F.quad([0, yr - t, og], [X, ye - t, og], [X, ye, og], [0, yr, og], brett);
    // (Umlauf wie bei der Traufe längs der Straße: Die Vorderseite zeigt nach unten, sonst ist die Untersicht unsichtbar)
    for (const s of [-1, 1]) {
      const [x0, x1] = s < 0 ? [-X, -w / 2] : [w / 2, X];
      F.quad([x0, ye - t, og], [x0, ye - t, -d], [x1, ye - t, -d], [x1, ye - t, og], FENSTER.untersicht);
      // (Traufbrett zwischen Untersicht und Dachkante: Ohne es klaffte dort die ganze Hauslänge entlang ein Spalt von 20 cm)
      const [vorn, hinten] = s < 0 ? [-d, og] : [og, -d];
      F.quad([s * X, ye - t, vorn], [s * X, ye - t, hinten], [s * X, ye, hinten], [s * X, ye, vorn], brett);
      // (und ihr vorderes Ende: Von der Straße aus sah man in den Kasten hinein)
      F.tri([x0, ye - t, og], [x1, ye - t, og], [(s * w) / 2, H - t, og], brett);
      // (und vor der Wand seine Innenseite: Vom Drohnenflug aus sah man unter dem Giebelüberstand quer durch bis an das Traufbrett)
      const [innen, aussen] = s < 0 ? [og, 0] : [0, og];
      F.quad([(s * w) / 2, ye - t, innen], [(s * w) / 2, ye - t, aussen], [(s * w) / 2, H - luft, aussen], [(s * w) / 2, H - luft, innen], brett);
    }
    hTop = yr;
  } else if (roof === 'hip') {
    b.hip(0, H, -d / 2, w, d, rh, WHITE, { part: Rp });
    hTop = H + rh;
  } else {
    // flach: Attika mit Abdeckung (oben die Dachfläche), ein Aufbau für die Silhouette
    // (mit Unterseite: Sie steht 8 cm vor, und darunter schien der Himmel als feine Linie über der Wand durch)
    F.box(0, H + par, -d / 2, w + 0.16, 0.15, d + 0.16, mix(PAL.stone, 0x8d8a86, 0.5), { skip: 'k', g: [0.92, 1.02] });
    hTop = H + par + 0.15;
    if (p.aufbau !== false) {
      const ah = p.aufbau ?? 2.4;
      F.box(w * 0.18, hTop, -d * 0.55, Math.min(5, w * 0.3), ah, Math.min(4, d * 0.3), mix(PAL.stone, 0x9a968f, 0.4), { skip: 'bk', g: [0.9, 1.03] });
      hTop += ah;
    }
  }
  if (p.chimney && roof !== 'flat') {
    // Schornstein auf der hinteren Dachhälfte, schaut über den First
    const cx = w * 0.22 * (seed % 2 ? 1 : -1);
    F.box(cx, H + rh * 0.4, -d * 0.62, 0.55, rh * 0.6 + 0.9, 0.55, PAL.brick, { skip: 'bk', g: [0.9, 1.05] });
    hTop = Math.max(hTop, H + rh + 0.9);
  }
  return { w, d, h: hTop + 0.1, eaves: H, over: oe, rh, hinter: true, ...(roof !== 'flat' ? { roofCol } : {}) };
}
