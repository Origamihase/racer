// Stadt-Baukasten, Teil Häuser: Dorf, Kleinstadt, Großstadt und regionale Spielarten.
// Jeder Baustein steht mit der Mitte seiner Vorderkante im Ursprung, schaut nach +z und reicht nach −z (Tiefe d).
// Die Straßenseite ist ausgearbeitet, die Rückseite geschlossen und schlicht. Wände liegen im Eimer T
// (fast weiß, die Instanzfarbe färbt sie), Dächer und Aufbauten in F, Fenster, Türen und Schilder in G.
//
// Hier: die Häuser des Baukastens (Dorf, Kleinstadt, Großstadt, Hafen) und ihre regionalen Spielarten. Das Haus
// selbst und die Bauteile stehen in haus-bau.js, die Gegenden in haus-regionen.js.
import { PAL, CITY, mix, makeKit } from './citycore.js';
import { strauss } from './blumen.js';
import { DOORS, FLAG, R, WHITE, arch, archWin, clock, flag, hangIcon, hinterhaus, house, icon3d, onion, slab, weathercock } from './haus-bau.js';
import { DRESS, MATERIAL, REGIONS, R_CREAM, hashName, regionalHouse, roleOf } from './haus-regionen.js';
import { STADTHAEUSER } from './stadthaus.js';
import { HOCHHAUS_DEFS } from './hochhaus.js';
import { SIEDLUNG } from './siedlung.js';
import { SIEDLUNGSHAEUSER } from './siedlung-haus.js';
import { UFERHAEUSER } from './uferhaus.js';

const WALLS = PAL.wall;
const defs = {};
const HOUSES = {}; // Parameter jeder Haus-Variante, für die regionalen Spielarten
/** Haus-Variante in die Tabelle eintragen. */
function addHouse(name, kind, tints, p, extra) {
  HOUSES[name] = { kind, p, extra };
  defs[name] = {
    kind,
    tints,
    far: true,
    make: (b, lod, platz, platzseiten) => {
      const info = house(b, { ...p, roofTint: true, platz, platzseiten });
      if (extra) extra(b, info);
      return info;
    },
  };
}

// --- Dorf ---------------------------------------------------------------------------------------------------
addHouse('cottage1', 'village', [WALLS[0], WALLS[1], WALLS[6], WALLS[4]], { w: 9, d: 8, floors: 1, roof: 'side', rh: 3.6, dormers: 2, shutter: PAL.door[0], flowers: [PAL.red, PAL.blossom[0]] });
addHouse('cottage2', 'village', [WALLS[6], WALLS[3], WALLS[5], WALLS[1]], { w: 8, d: 9, floors: 2, roof: 'front', roofCol: PAL.roof[1], shutter: PAL.door[1], flowers: [PAL.signYellow, PAL.red], door: DOORS[1] });
addHouse('cottage3', 'village', [WALLS[2], WALLS[0], WALLS[4]], { w: 10.5, d: 8, floors: 1, roof: 'hip', rh: 3.2, roofCol: PAL.roof[4], ground: 'garage', door: DOORS[2] });
addHouse('timberHouse1', 'village', [WALLS[6], WALLS[0], WALLS[1]], { w: 8, d: 9.5, floors: 2, roof: 'front', style: 'timber', jetty: 0.22, roofCol: PAL.roof[1], flowers: [PAL.red], flowersAll: true, door: DOORS[3], gableWin: 'win' });
addHouse('timberHouse2', 'village', [WALLS[0], WALLS[6], WALLS[5]], { w: 10, d: 8, floors: 2, roof: 'side', style: 'timber', timberFrom: 0, roofCol: PAL.roof[0], flowers: [PAL.red, PAL.signYellow], door: DOORS[0], dormers: 1 });

// --- Dorf: besondere Häuser ----------------------------------------------------------------------------------
defs.farm = {
  kind: 'village', tints: [WALLS[6], WALLS[0], WALLS[1]], far: true,
  make(b, lod, platz) {
    const { F, G } = b;
    const near = b.lod === 0;
    // Wohnhaus links, Hoftor in der Mauer, Scheune rechts
    let hi = null;
    b.at(-8.4, 0, 0, 0, () => {
      hi = house(b, { w: 9.2, d: 9, floors: 2, roof: 'front', style: 'timber', roofCol: PAL.roof[1], flowers: [PAL.red], flowersAll: true, door: DOORS[0], sideWin: false });
    });
    // Mauer mit Torbogen und Ziegelabdeckung
    const gate = arch(0, 3.6, 0, 3.5, near ? 10 : 6);
    b.at(-1.3, 0, -0.5, 0, () => {
      F.extrude([[-2.5, 0], [2.5, 0], [2.5, 4.3], [-2.5, 4.3]], -0.25, 0.25, PAL.stone, { holes: [gate], g: [0.86, 1.02] });
      b.gable(0, 4.3, 0, 5, 0.5, 0.3, PAL.roof[1], { axis: 'x', oe: 0.18, og: 0.02, t: 0.12, ridge: false, giebel: PAL.stone });
      // offene Torflügel, in den Hof geöffnet (nach vorn standen sie quer auf dem Gehweg): Bretter, innen zwei Bänder und eine Strebe
      for (const s of [-1, 1]) b.at(s * 1.8, 0, -0.25, s * -1.25, () => {
        G.box(s * -0.85, 0.05, 0, 1.7, 2.7, 0.1, DOORS[0], { g: [0.9, 1.03] });
        if (!near) return;
        for (const z of [-1, 1]) b.at(s * -0.85, 0, 0, z > 0 ? 0 : Math.PI, () => {
          for (let i = 1; i < 6; i++) G.rect(-0.85 + (i * 1.7) / 6, 0.07, 0.065, 0.03, 2.66, DOORS[0], { k: 0.7 });
          for (const y of [0.45, 2.15]) G.rect(0, y, 0.08, 1.6, 0.12, PAL.darkMetal);
        });
      });
    });
    // Scheune: Bretterwände, großes Tor, Heuluke
    const bw = 11;
    const bd = 10;
    const bh = 4.6;
    const rh = 4.2;
    b.at(7.1, 0, 0, 0, () => {
      F.rbox(0, 0, -bd / 2, bw + 0.1, 0.5, bd + 0.1, R, PAL.stone);
      F.rbox(0, 0.5, -bd / 2, bw, bh - 0.5, bd, R, CITY.wood, { top: false, ks: [0.86, 1], prof: [[0, 0], [0, bh - 0.5]] });
      b.at(0, 0, -bd / 2, Math.PI / 2, () => F.extrude([[-bd / 2, bh], [bd / 2, bh], [0, bh + rh]], -bw / 2 + 0.01, bw / 2 - 0.01, CITY.wood, { sides: false }));
      b.gable(0, bh, -bd / 2, bw, bd, rh, PAL.roof[4], { axis: 'x' });
      if (near) for (let x = -bw / 2 + 0.6; x < bw / 2 - 0.3; x += 0.6) G.rect(x, 0.5, 0.008, 0.035, bh - 0.5, CITY.woodDark);
      // Zwei Fenster im hölzernen Vorbau an der freien Seite der Scheune.
      if (platz) b.at(5.9, 0, -bd / 2, Math.PI / 2, () => {
        F.box(0, 1.25, -0.22, 4.9, 1.95, 0.44, CITY.woodDark, { skip: 'k' });
        for (const x of [-1.12, 1.12]) b.win(x, 1.58, 1.56, 1.23, { cross: 2, frame: PAL.frame, flat: true });
      });
      // Scheunentor mit Kreuzstreben
      G.box(0, 0.2, 0.04, 3.9, 3.5, 0.08, PAL.frame, { skip: 'kb' });
      for (const s of [-1, 1]) {
        G.rect(s * 0.92, 0.3, 0.085, 1.78, 3.3, DOORS[0], { g: [0.92, 1.03] });
        if (near) {
          const x0 = s * 0.92 - 0.8;
          const x1 = s * 0.92 + 0.8;
          const t = 0.08;
          G.quad([x0, 0.4, 0.095], [x0 + t * 2, 0.4, 0.095], [x1, 3.5, 0.095], [x1 - t * 2, 3.5, 0.095], PAL.frame);
          G.quad([x1 - t * 2, 0.4, 0.095], [x1, 0.4, 0.095], [x0 + t * 2, 3.5, 0.095], [x0, 3.5, 0.095], PAL.frame);
        }
      }
      // Wetterhahn und Heuballen
      if (near) {
        weathercock(b, 0, bh + rh + 0.05, -bd / 2);
        b.xf([-4.2, 0.55, 0.9], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.6, 0, 0.55, 0.55, 1.2, PAL.hay, { seg: 10, bottom: true }));
      }
    });
    // höher ist das Wohnhaus (First), nicht die Scheune mit Wetterhahn
    return { w: 26, d: 10, h: Math.max(bh + rh + 1.6, hi && hi.h ? hi.h : 0), over: 1.6 };
  },
};

/** Dorfkirche: Turm vorne an der Straße, Schiff dahinter. spire: 'point' Spitzhelm, 'onion' Zwiebelhaube. */
function church(b, p) {
  const { T, F, G } = b;
  const near = b.lod === 0;
  const tw = p.tw ?? 4.6;
  const th = p.th ?? 13;
  const nw = p.nw ?? 9;
  const nl = p.nl ?? 14;
  const nh = p.nh ?? 6.4;
  const rh = nw * 0.62;
  const roofCol = p.roofCol ?? CITY.slate;
  // Schiff mit Apsis
  const z0 = -tw + 0.4;
  F.rbox(0, 0, z0 - nl / 2, nw + 0.16, 0.5, nl + 0.16, R, PAL.stone);
  T.rbox(0, 0.5, z0 - nl / 2, nw, nh - 0.5, nl, R, WHITE, { top: false, prof: [[0, 0], [0, 0.6], [0, nh - 1.1], [0, nh - 0.5]], ks: [0.9, 1, 1, 0.88] });
  T.extrude([[-nw / 2, nh], [nw / 2, nh], [0, nh + rh]], z0 - nl + 0.01, z0 - 0.01, WHITE, { sides: false });
  b.gable(0, nh, z0 - nl / 2, nw, nl, rh, roofCol, { axis: 'z', oe: 0.35, og: 0.25 });
  const ar = nw * 0.36;
  T.lathe(0, 0, z0 - nl, [[ar, 0], [ar, nh - 0.6]], WHITE, { seg: 8, a0: Math.PI / 2, a1: Math.PI * 1.5, top: false, ks: [0.88, 1] });
  b.dach(() => F.lathe(0, nh - 0.6, z0 - nl, [[ar + 0.3, 0], [ar * 0.6, rh * 0.42], [0, rh * 0.62]], roofCol, { seg: 8, a0: Math.PI / 2, a1: Math.PI * 1.5, g: [0.86, 1.04], bottom: near }));
  // Bogenfenster an den Längsseiten
  const nWin = p.wins ?? 3;
  for (const s of [-1, 1]) {
    b.at((s * nw) / 2, 0, z0 - nl / 2, (s * Math.PI) / 2, () => {
      for (let i = 0; i < nWin; i++) archWin(b, (-nl / 2 + (nl / nWin) * (i + 0.5)) * 1, 2.0, 1.1, 3.2, { pointed: p.pointed });
    });
  }
  // Turm
  F.rbox(0, 0, -tw / 2, tw + 0.2, 0.6, tw + 0.2, R, PAL.stone);
  T.rbox(0, 0.6, -tw / 2, tw, th - 0.6, tw, R, WHITE, { top: false, prof: [[0, 0], [0, 1], [0, th - 1.2], [0, th - 0.6]], ks: [0.9, 1, 1, 0.9] });
  F.rbox(0, th, -tw / 2, tw + 0.36, 0.3, tw + 0.36, R, PAL.stone, { bottom: near });
  // Portal, Schallöffnungen, Uhr
  // (vor dem Sockel, der 10 cm vor der Wand steht: Dahinter fehlte der Tür der untere halbe Meter)
  G.extrude(arch(0, 1.7, 0.2, 2.9, near ? 10 : 6, p.pointed), 0.01, 0.115, DOORS[3], { caps: 'f', sides: false, g: [0.9, 1.05] });
  G.extrude(arch(0, 2.1, 0.2, 3.1, near ? 10 : 6, p.pointed), 0, near ? 0.16 : 0.115, PAL.stone, { caps: 'f', holes: [arch(0, 1.7, 0.2, 2.9, near ? 10 : 6, p.pointed)], sides: near });
  if (near) {
    G.rect(0, 0.2, 0.12, 0.06, 2.3, mix(DOORS[3], 0x000000, 0.25));
    F.box(0, 0, 0.3, 2.6, 0.2, 0.6, PAL.stone, { skip: 'kb' });
  }
  b.sides(tw, tw, (len, side) => {
    if (side === 'k') return;
    const louvre = arch(0, 1.1, th - 3.6, 2.2, near ? 8 : 5, p.pointed);
    G.extrude(louvre, 0.01, 0.02, mix(CITY.ink, PAL.timber, 0.5), { caps: 'f', sides: false });
    G.extrude(arch(0, 1.4, th - 3.75, 2.5, near ? 8 : 5, p.pointed), 0, 0.05, PAL.stone, { caps: 'f', holes: [louvre], sides: near });
    if (near) for (let i = 0; i < 4; i++) G.rect(0, th - 3.45 + i * 0.36, 0.03, 1.0, 0.1, PAL.stone, { k: 0.8 });
    if (side === 'f' || near) clock(b, 0, th - 5.3, 0.85);
  });
  // (am kurzen Turm der Dorfkirche tiefer, sonst liegt das Zifferblatt auf dem Fenster)
  archWin(b, 0, Math.min(5.4, th - 8.3), 0.7, 1.7, { pointed: p.pointed, cross: 0 });
  // Helm
  let top = th + 0.3;
  if (p.spire === 'onion') {
    F.lathe(0, top, -tw / 2, [[tw * 0.44, 0], [tw * 0.44, 1.2]], WHITE, { seg: 8, top: false });
    F.kuppel(0, top + 1.2, -tw / 2, onion(tw * 0.46, 4.6), p.spireCol ?? CITY.copper, { seg: 10, g: [0.86, 1.05] });
    top += 5.8;
  } else {
    const sh = p.sh ?? 8.5;
    b.dach(() => F.frust(0, top, -tw / 2, tw + 0.5, tw + 0.5, 0.12, 0.12, sh, p.spireCol ?? roofCol, { skip: near ? '' : 'b', g: [0.84, 1.06] }));
    top += sh - 0.1;
  }
  weathercock(b, 0, top - 0.1, -tw / 2);
  return { w: Math.max(nw, tw) + 0.2, d: tw - 0.4 + nl + ar, h: top + 1.5, over: 0.6 };
}
defs.villageChurch1 = { kind: 'village', tints: [WALLS[6], WALLS[0]], far: true, make: (b) => church(b, {}) };
defs.villageChurch2 = { kind: 'village', tints: [WALLS[6], WALLS[1], WALLS[5]], far: true, make: (b) => church(b, { spire: 'onion', roofCol: PAL.roof[1], th: 12 }) };

defs.inn = {
  kind: 'village', tints: [WALLS[6], WALLS[0], WALLS[1]], far: true,
  make(b) {
    const info = house(b, { w: 13, d: 11, floors: 2, gh: 3.1, roof: 'side', style: 'timber', rh: 5.2, dormers: 3, cols: 5, doorCol: 2, doorW: 1.5, light: true, door: DOORS[3], flowers: [PAL.red, PAL.signYellow], flowersAll: true, roofCol: PAL.roof[1] });
    // Schild über dem Eingang und das goldene Mikrofon am Ausleger
    b.board(0, 0.3 + 2.62, 4.4, 'inn');
    hangIcon(b, -6.1, 5.2, 'mic', 1);
    if (b.lod === 0) {
      // Bank vor dem Haus
      b.F.box(3.9, 0.4, 0.38, 1.9, 0.07, 0.42, CITY.wood);
      for (const s of [-1, 1]) b.F.box(3.9 + s * 0.8, 0, 0.38, 0.09, 0.4, 0.36, CITY.woodDark);
      b.F.box(3.9, 0.47, 0.2, 1.9, 0.42, 0.06, CITY.wood);
    }
    return { ...info, over: 1.05 };
  },
};

defs.fireStation = {
  kind: 'village', tints: [WALLS[6], WALLS[3], WALLS[0]], far: true,
  make(b) {
    const { T, F, G } = b;
    const near = b.lod === 0;
    const w = 11;
    const d = 10;
    const h = 5.2;
    // Fahrzeughalle mit zwei roten Toren
    b.at(-1.8, 0, 0, 0, () => {
      F.rbox(0, 0, -d / 2, w + 0.1, 0.3, d + 0.1, R, PAL.stone);
      T.rbox(0, 0.3, -d / 2, w, h - 0.3, d, R, WHITE, { top: false, prof: [[0, 0], [0, 0.5], [0, h - 0.8], [0, h - 0.3]], ks: [0.9, 1, 1, 0.88] });
      b.at(0, 0, -d / 2, Math.PI / 2, () => T.extrude([[-d / 2, h], [d / 2, h], [0, h + 2.2]], -w / 2 + 0.01, w / 2 - 0.01, WHITE, { sides: false }));
      b.gable(0, h, -d / 2, w, d, 2.2, PAL.roof[3], { axis: 'x' });
      for (const s of [-1, 1]) {
        const x = s * 2.55;
        G.box(x, 0.1, 0.04, 4.1, 3.75, 0.08, PAL.frame, { skip: 'kb' });
        for (let i = 0; i < 5; i++) {
          const glass = i === 3;
          G.rect(x, 0.2 + i * 0.71, 0.085, 3.8, 0.67, glass ? mix(PAL.glass, PAL.glassDark, 0.3) : PAL.red, { g: [0.94, 1.04] });
          if (glass && near) for (let k = 1; k < 4; k++) G.rect(x - 1.9 + k * 0.95, 0.2 + i * 0.71, 0.09, 0.06, 0.67, PAL.red);
        }
      }
      b.board(0, 3.92, 3.15, 's:feuerwehr'); // zwischen Torrahmen und Traufbrett
    });
    // Schlauchturm mit Sirene
    const tx = 5.4;
    const tw = 3.2;
    const th = 11;
    F.rbox(tx, 0, -tw / 2 - 0.6, tw + 0.1, 0.3, tw + 0.1, R, PAL.stone);
    T.rbox(tx, 0.3, -tw / 2 - 0.6, tw, th - 0.3, tw, R, WHITE, { top: false, prof: [[0, 0], [0, 0.5], [0, th - 0.8], [0, th - 0.3]], ks: [0.9, 1, 1, 0.9] });
    b.hip(tx, th, -tw / 2 - 0.6, tw, tw, 1.9, PAL.roof[3], { oe: 0.35 });
    b.at(tx, 0, -0.6, 0, () => {
      b.door(0, 1.0, 2.1, PAL.red, { y: 0.3, steps: true });
      for (let i = 0; i < 3; i++) b.win(0, 4.0 + i * 2.3, 0.7, 1.2, { cross: 1 });
    });
    if (near) {
      F.cyl(tx, th + 1.85, -tw / 2 - 0.6, 0.06, 0.06, 0.9, PAL.steel, { seg: 5 });
      F.lathe(tx, th + 2.7, -tw / 2 - 0.6, [[0.12, 0], [0.42, 0.08], [0.4, 0.2], [0.1, 0.34]], PAL.red, { seg: 10, bottom: true });
    }
    return { w: 14.6, d: 10, h: th + 3.2, over: 0.45 };
  },
};

defs.busShelter = {
  kind: 'village', far: true, fade: 1.6,
  make(b) {
    const { F, G } = b;
    const near = b.lod === 0;
    const w = 4.2;
    const d = 1.7;
    const h = 2.35;
    slab(b, 0, -d / 2 - 0.1, w + 1.4, d + 0.6, PAL.sidewalk);
    // Pfosten und Scheiben (hinten und an den Seiten), Dach leicht gewölbt
    for (const x of [-w / 2, w / 2]) {
      F.cyl(x, 0.08, -d, 0.06, 0.06, h, PAL.signGreen, { seg: 6 });
      F.cyl(x, 0.08, -0.25, 0.06, 0.06, h, PAL.signGreen, { seg: 6 });
    }
    const pane = mix(PAL.glass, 0xffffff, 0.35);
    G.box(0, 0.5, -d, w - 0.12, 1.65, 0.05, pane);
    for (const s of [-1, 1]) G.box((s * w) / 2, 0.5, -d / 2 - 0.12, 0.05, 1.65, d - 0.25, pane);
    const roof = [];
    for (let i = 0; i <= 6; i++) roof.push([-d / 2 - 0.3 + ((d + 0.6) * i) / 6 - 0, h + 0.1 + Math.sin((i / 6) * Math.PI) * 0.22]);
    const prof = [...roof, ...roof.map(([x, y]) => [x, y - 0.1]).reverse()];
    b.at(0, 0, -d / 2 - 0.1, Math.PI / 2, () => F.extrude(prof, -w / 2 - 0.25, w / 2 + 0.25, PAL.signGreen, { crease: 0.3, down: 0xf3ead8 }));
    // Bank, Fahrplan, Plakat
    F.box(0, 0.5, -d + 0.35, w - 1.2, 0.07, 0.4, CITY.wood);
    for (const s of [-1, 1]) F.box(s * (w / 2 - 1.0), 0.08, -d + 0.35, 0.07, 0.42, 0.34, PAL.darkMetal);
    if (near) {
      b.at(-w / 2 + 0.03, 0, -d / 2 - 0.12, Math.PI / 2, () => G.sign(0, 0.72, 0, 0.8, 'p:fest'));
      b.at(w / 2 - 0.03, 0, -d / 2 - 0.12, -Math.PI / 2, () => G.sign(0, 0.72, 0, 0.8, 'p:live'));
      G.box(1.2, 1.1, -d + 0.04, 0.6, 0.8, 0.03, PAL.frame);
    }
    // Haltestellenschild
    const sx = w / 2 + 0.75;
    // Der Mast endet unter der Tafel. Die beiden Schilder schließen den Kasten.
    F.cyl(sx, 0.08, -0.3, 0.045, 0.045, h - 0.08, PAL.steel, { seg: 6 });
    for (const s of [0, Math.PI]) b.at(sx, 0, -0.3, s, () => G.sign(0, h, 0.025, 0.62, 'y:bus'));
    G.box(sx, h, -0.3, 0.62, 0.62, 0.05, PAL.frame, { skip: 'fk' });
    return { w: w + 1.4, d: d + 0.6, h: 3.1 };
  },
};

defs.maypole = {
  kind: 'village', far: true, fade: 3,
  make(b) {
    const { F } = b;
    const near = b.lod === 0;
    const h = 15;
    F.cyl(0, 0, 0, 0.5, 0.42, 0.5, PAL.stone, { seg: 8 });
    // weiß-blau geringelter Stamm
    const n = 30;
    const prof = [];
    const cols = [];
    for (let i = 0; i <= n; i++) {
      prof.push([0.19 - 0.09 * (i / n), 0.5 + ((h - 0.5) * i) / n]);
      if (i < n) cols.push(i % 2 ? PAL.signBlue : PAL.frame);
    }
    F.lathe(0, 0, 0, prof, cols, { seg: 7 });
    // Kranz mit Bändern, darüber ein Bäumchen
    F.torus(0, h - 3.2, 0, 1.0, 0.16, CITY.leafDark, { seg: 14, tube: 5 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      F.rod([Math.sin(a), h - 3.2, Math.cos(a)], [Math.sin(a) * 0.12, h - 1.8, Math.cos(a) * 0.12], 0.02, PAL.darkMetal, { seg: 4 });
      if (near) F.quad([Math.sin(a) * 1.0, h - 3.3, Math.cos(a) * 1.0], [Math.sin(a + 0.2) * 1.0, h - 3.3, Math.cos(a + 0.2) * 1.0], [Math.sin(a + 0.2) * 1.05, h - 4.5, Math.cos(a + 0.2) * 1.05], [Math.sin(a) * 1.05, h - 4.5, Math.cos(a) * 1.05], [PAL.red, PAL.signYellow, PAL.signBlue, PAL.frame][i], { beide: true });
    }
    F.cyl(0, h, 0, 0.9, 0.02, 2.2, PAL.conifer[0], { seg: 8, bottom: true, g: [0.85, 1.1] });
    // Zunftzeichen an Querarmen
    const icons = ['bell', 'heart', 'cup', 'star', 'cone', 'mic'];
    for (let i = 0; i < 3; i++) {
      const y = 4.6 + i * 2.3;
      const l = 1.9 - i * 0.3;
      F.box(0, y, 0, l * 2, 0.09, 0.09, CITY.woodDark);
      if (near) for (const s of [-1, 1]) b.at(s * (l - 0.35), y, 0, 0, () => icon3d(b, icons[i * 2 + (s > 0 ? 1 : 0)], 0));
    }
    return { w: 4, d: 4, h: h + 2.2, centre: true };
  },
};


// --- Kleinstadt: Reihenhäuser mit Läden ----------------------------------------------------------------------
const TOWN = [WALLS[1], WALLS[2], WALLS[3], WALLS[4], WALLS[5], WALLS[6], WALLS[0], 0xe8b89a, 0xcfe3c0];
const tints = (...i) => i.map((k) => TOWN[k]);
const ROOF = PAL.roof;
const T3 = { d: 11, terrace: true, ground: 'shop', flowers: [PAL.red, PAL.signYellow, PAL.blossom[0]] };
const shopHouse = (name, t, p, extra) => {
  addHouse(name, 'shop', t, { ...T3, ...p }, extra);
  defs[name].shop = p.shop;
};
shopHouse('shopBakery', tints(0, 6, 5), { shop: 'bakery', w: 7.5, floors: 3, roof: 'side', dormers: 2, roofCol: ROOF[0], door: DOORS[3] });
shopHouse('shopIce', tints(4, 1, 5), { shop: 'ice', w: 7, floors: 3, roof: 'front', roofCol: ROOF[1], door: DOORS[1], gableWin: 'round', doorLeft: true });
shopHouse('shopKiosk', tints(3, 8, 0), { shop: 'kiosk', w: 6, floors: 2, roof: 'flat', door: DOORS[0], flowers: null });
shopHouse('shopDoner', tints(1, 7, 0), { shop: 'doner', w: 7, floors: 3, roof: 'mansard', dormers: 2, roofCol: ROOF[3], door: DOORS[1], doorLeft: true });
shopHouse('shopPharmacy', tints(5, 3, 2), { shop: 'pharmacy', w: 8, floors: 3, roof: 'side', dormers: 1, roofCol: ROOF[2], door: DOORS[0], shutter: PAL.door[0] });
shopHouse('shopBooks', tints(5, 0, 6), { shop: 'books', w: 7, floors: 3, roof: 'front', style: 'timber', jetty: 0.2, roofCol: ROOF[1], door: DOORS[2], doorLeft: true });
shopHouse('shopBank', tints(5, 2, 0), { shop: 'bank', w: 10, floors: 3, roof: 'mansard', dormers: 3, roofCol: ROOF[3], door: DOORS[2], flowers: null, corners: PAL.stone }, (b) => {
  // Geldautomat neben dem Schaufenster
  if (b.lod === 0) {
    // (weiter vor als der Rahmen des Schaufensters: Dessen Bank lief quer über den Automaten)
    b.G.box(-4.3, 1.0, 0.08, 0.7, 1.1, 0.16, PAL.steel, { skip: 'k' });
    b.G.sign(-4.3, 1.45, 0.165, 0.5, 'y:euro');
  }
});
shopHouse('shopFlowers', tints(3, 4, 0), { shop: 'flowers', w: 6.5, floors: 2, roof: 'front', roofCol: ROOF[0], door: DOORS[0], doorLeft: true, flowersAll: true }, (b) => {
  // Blumenkübel vor dem Laden
  if (b.lod === 0) {
    const cols = [PAL.red, PAL.signYellow, 0xf4a6c0, PAL.blossom[1], PAL.orange];
    for (let i = 0; i < 4; i++) {
      const x = 0.4 + i * 0.62;
      b.F.cyl(x, 0, 0.75, 0.2, 0.26, 0.42, i % 2 ? CITY.woodDark : PAL.darkMetal, { seg: 7, top: false });
      strauss(b, x, 0.4, 0.75, 0.285, 0.18, [cols[i], cols[i + 1]], 4, 0.125, { klein: true });
    }
  }
});
shopHouse('shopVeg', tints(6, 3, 5), { shop: 'veg', w: 7, floors: 3, roof: 'side', dormers: 2, roofCol: ROOF[4], door: DOORS[0] }, (b) => {
  // Obstkisten unter der Markise
  if (b.lod === 0) {
    const cols = [PAL.red, PAL.orange, PAL.signYellow, CITY.leaf];
    for (let i = 0; i < 4; i++) {
      const x = -2.6 + i * 1.02;
      b.F.frust(x, 0, 0.62, 0.86, 0.5, 0.92, 0.6, 0.62, CITY.wood, { skip: 'b' });
      for (let k = 0; k < 6; k++) b.F.ball(x - 0.3 + (k % 3) * 0.3, 0.66, 0.5 + Math.floor(k / 3) * 0.26, 0.13, cols[i], { ws: 6, hs: 3 });
    }
  }
});
shopHouse('shopCafe', tints(0, 4, 2), { shop: 'cafe', w: 8, floors: 3, roof: 'mansard', dormers: 2, roofCol: ROOF[2], door: DOORS[3], doorLeft: true });
shopHouse('shopHair', tints(4, 2, 5), { shop: 'hair', w: 6.5, floors: 3, roof: 'side', dormers: 1, roofCol: ROOF[1], door: DOORS[2] });
shopHouse('shopToys', tints(0, 3, 4), { shop: 'toys', w: 7.5, floors: 2, roof: 'front', style: 'timber', timberFrom: 1, jetty: 0.2, roofCol: ROOF[0], door: DOORS[1] });
shopHouse('shopElectro', tints(2, 5, 8), { shop: 'electro', w: 8, floors: 4, roof: 'flat', door: DOORS[2], flowers: null, cross: 1 });
shopHouse('shopDriving', tints(5, 6, 1), { shop: 'driving', w: 6.5, floors: 3, roof: 'side', dormers: 2, roofCol: ROOF[0], door: DOORS[2], doorLeft: true });
shopHouse('shopPizza', tints(1, 0, 3), { shop: 'pizza', w: 7, floors: 3, roof: 'side', dormers: 1, roofCol: ROOF[1], door: DOORS[0], shutter: PAL.signGreen });
shopHouse('shopTravel', tints(2, 4, 5), { shop: 'travel', w: 7, floors: 4, roof: 'mansard', dormers: 2, roofCol: ROOF[3], door: DOORS[2], doorLeft: true });

// Reihenhäuser ohne Laden
const TH = { d: 11, terrace: true, flowers: [PAL.red, PAL.blossom[0]] };
addHouse('townHouse1', 'town', tints(0, 2, 4, 7), { ...TH, w: 7, floors: 3, roof: 'side', dormers: 2, roofCol: ROOF[0], light: true, door: DOORS[0] });
addHouse('townHouse2', 'town', tints(5, 1, 3, 6), { ...TH, w: 8, floors: 4, roof: 'mansard', dormers: 2, roofCol: ROOF[3], light: true, door: DOORS[1], shutter: PAL.door[2] });
addHouse('townHouse3', 'town', tints(3, 0, 8, 5), { ...TH, w: 6.5, floors: 3, roof: 'front', roofCol: ROOF[1], door: DOORS[2], gableWin: 'round' });
addHouse('townHouse4', 'town', tints(6, 4, 2, 0), { ...TH, w: 7.5, floors: 2, roof: 'side', dormers: 2, roofCol: ROOF[4], door: DOORS[3], shutter: PAL.door[1], flowersAll: true });

// --- Stadttiefe (B9b, layout.js planTiefe): schlanke Hinterhäuser der hinteren Reihen und das Giebelhaus am Ende eines
// Querstraßen-Stummels (haus-bau.js hinterhaus). Firstrichtungen und Höhen gemischt, damit die Dachlandschaft hinter der
// Zeile nicht wie ein Schachbrett wirkt; Farben wie die Häuser vorn (Dorf, Stadt: Farben des Orts; Großstadt eigene)
// Große Häuser direkt am Rand einer offenen Fläche. Die Fenster stammen aus der schlichten Grundform.
// Vorn zeichnen die Rahmen den Treppenaufgang nach, auf der Schmalseite gehen die Bänder weiter.
function amPlatz(b, p) {
  const { w, d, floors, fh, band } = p;
  const { F } = b;
  const info = hinterhaus(b, { ...p, seiten: 3, glasVor: 0.075 }); // (vor den Rahmen)
  const n = band ? 3 : p.cols;
  const schritt = (band ? w - 1.4 : w) / n;
  const breite = band ? schritt - 0.08 : (p.winW ?? 1.1), hoch = p.winH ?? Math.min(1.4, fh * 0.48);
  const x = (i) => (i - (n - 1) / 2) * schritt;
  const achse = Math.floor(n / 2);
  const modern = band || p.roof === 'flat';
  const rahmen = modern ? CITY.ivory : PAL.frame;
  const sockel = modern ? PAL.stone : CITY.wood;
  F.rect(x(achse), 0.75, 0.03, schritt - 0.06, floors * fh - 0.35, sockel);
  for (let f = 0; f < floors; f++) {
    const y = 0.4 + fh * f;
    if (f && f % 2 === 0) F.box(0, y, 0.095, w, 0.21, 0.19, rahmen, { skip: 'k' });
    if (band) F.rect(0, y + 0.3 * fh - 0.12, 0.06, w - 1.1, hoch + 0.24, rahmen);
    else for (let i = 0; i < n; i++) {
      if (!f && i === achse) continue;
      F.rect(x(i), y + 0.3 * fh - 0.14, 0.06, breite + 0.28, hoch + 0.28, rahmen);
      if (f && f % 2 && i === (modern ? 0 : n - 1)) {
        F.box(x(i), y + 0.24, 0.26, 2.45, 0.16, 0.52, rahmen, { skip: 'k' });
        F.box(x(i), y + 0.41, 0.46, 2.45, 0.76, 0.12, sockel, { skip: 'kb' });
      }
    }
  }
  for (const s of [-1, 1]) b.at(s * w / 2, 0, -d / 2, s * Math.PI / 2, () => {
    for (let f = 2; f < floors; f += 2) F.rect(0, 0.4 + fh * f, 0.05, d, 0.21, rahmen);
    F.rect(0, info.eaves - 0.24, 0.05, d, 0.21, rahmen);
  });
  return info;
}

/** Maße jedes Hinterhauses (haus-bau.js hinterRaster), für die Rückseiten in Warstein (xxl/umland-hof.js). */
export const HINTERHAEUSER = {};
function addHinter(name, kind, ts, p) {
  HINTERHAEUSER[name] = p;
  // (far: false, nah und fern dieselbe Form: ein Bau je Hinterhaus)
  defs[name] = { kind, tints: ts, make: (b) => hinterhaus(b, p) };
  // Hinterhäuser direkt am offenen Platz zeigen ihre Seiten zum Ufer oder zum Garten.
  if ((!p.seiten || kind === 'city') && p.floors > 1) {
    defs[name + '-ufer'] = { kind, tints: ts, make: (b) => kind === 'city' ? amPlatz(b, p) : hinterhaus(b, { ...p, seiten: 3 }) };
  }
}
addHinter('hinterDorf1', 'village', [WALLS[0], WALLS[1], WALLS[6], WALLS[4]], { w: 9, d: 8, floors: 1, fh: 2.8, roof: 'side', rh: 3.6, roofCol: ROOF[1], chimney: true });
addHinter('hinterDorf2', 'village', [WALLS[6], WALLS[3], WALLS[5], WALLS[1]], { w: 8, d: 9, floors: 2, fh: 2.7, roof: 'front', roofCol: ROOF[0] });
addHinter('hinterDorf3', 'village', [WALLS[2], WALLS[0], WALLS[4]], { w: 10, d: 8, floors: 1, fh: 2.9, roof: 'hip', rh: 3.2, roofCol: ROOF[4] });
addHinter('hinterSchuppen', 'village', [WALLS[6], WALLS[0], WALLS[1]], { w: 6, d: 5, floors: 1, fh: 2.5, roof: 'side', rh: 2.0, roofCol: ROOF[1], tor: DOORS[0] });
addHinter('hinterScheune', 'village', [WALLS[0], WALLS[6]], { w: 11, d: 9, floors: 1, fh: 4.2, roof: 'side', rh: 4.4, roofCol: ROOF[0], tor: DOORS[3] });
addHinter('hinterStadt1', 'town', tints(0, 2, 4, 7), { w: 8, d: 10, floors: 3, roof: 'side', roofCol: ROOF[0], chimney: true });
addHinter('hinterStadt2', 'town', tints(3, 0, 8, 5), { w: 7, d: 10, floors: 3, roof: 'front', roofCol: ROOF[1] });
addHinter('hinterStadt3', 'town', tints(5, 1, 3, 6), { w: 10, d: 10, floors: 4, roof: 'hip', rh: 3.6, roofCol: ROOF[3] });
addHinter('hinterStadt4', 'town', tints(6, 4, 2, 0), { w: 9, d: 9, floors: 2, roof: 'side', roofCol: ROOF[4], chimney: true });
// Die regionalen Fassaden zur Gasse am Ladepark. Sie teilen sich mit den normalen
// Hinterhäusern auch in der Nähe dieselbe schlanke Form, einschließlich der Fenster.
function hofgiebel(name, kind, p, schmuck) {
  defs[name] = {
    kind, tints: tints(5, 0), make(b) {
      const info = hinterhaus(b, { roof: 'front', roofCol: ROOF[1], cols: 3, seiten: 2, ...p });
      b.at(0, 0, 0.015, 0, () => schmuck(b.F, info.eaves)); // (vor dem Sockel)
      return info;
    },
  };
}

/** Band an der Fassade eines Hinterhauses der Breite w, links und rechts der Haustür in der Mitte (sie ist 1,1 m breit). */
const nebenDerTuer = (F, y, w, h, col) => {
  for (const s of [-1, 1]) F.rect(s * (w / 4 + 0.275), y, 0.03, w / 2 - 0.55, h, col);
};

hofgiebel('hinterGruender', 'town', { w: 8, d: 9, floors: 3, roof: 'hip', rh: 2.6 }, (F, h) => {
  nebenDerTuer(F, 0.6, 8, 0.18, CITY.ivory);
  for (const y of [3.14, 6.04, h - 0.21]) F.rect(0, y, 0.03, 8, 0.18, CITY.ivory);
  for (const x of [-3.8, 3.8]) F.rect(x, 0.6, 0.04, 0.3, h - 0.6, CITY.ivory);
  for (const x of [-8 / 3, 0, 8 / 3]) for (const y of [4.1, 7]) {
    F.rect(x, y, 0.03, 1.45, 0.15, CITY.ivory);
    F.rect(x, y + 1.51, 0.03, 1.48, 0.18, CITY.ivory);
    if (y < 7) F.tri([x - 0.8, y + 1.69, 0.03], [x + 0.8, y + 1.69, 0.03], [x, y + 2.03, 0.03], CITY.ivory);
  }
});

hofgiebel('hinterBalken', 'town', { w: 7, d: 9, floors: 2 }, (F, h) => {
  const holz = PAL.timber;
  nebenDerTuer(F, 0.52, 7, 0.18, holz);
  for (const y of [3.06, h - 0.18]) F.rect(0, y, 0.03, 7, 0.18, holz);
  for (const x of [-3.34, -1.15, 1.15, 3.34]) F.rect(x, 0.6, 0.033, 0.19, h - 0.6, holz);
  F.rect(0, h, 0.03, 0.2, 3.05, holz);
  for (const s of [-1, 1]) {
    const x = s * 1.2;
    F.rect(x, h, 0.03, 0.17, 1.94, holz);
    for (const y of [0.66, 3.24, h]) {
      const x0 = 3.24 * s;
      const x1 = x0 - 0.65 * s; // (bis unter das Fenster, nicht davor)
      F.quad([x0 - 0.12, y, 0.036], [x0 + 0.12, y, 0.036], [x1 + 0.12, y + 0.58, 0.036], [x1 - 0.12, y + 0.58, 0.036], holz);
    }
  }
});

hofgiebel('hinterAlm', 'village', { w: 9, d: 8, floors: 2, rh: 2.1, roofCol: ROOF[3] }, (F, h) => {
  F.tri([-4.4, h, 0.02], [4.4, h, 0.02], [0, h + 2.04, 0.02], CITY.woodDark);
  F.rect(0, h + 0.27, 0.04, 1, 0.85, CITY.wood);
  F.rect(0, h + 0.37, 0.05, 0.8, 0.65, CITY.ink);
  F.box(0, 3, 0.26, 8.6, 0.24, 0.62, CITY.woodDark, { skip: 'k' });
  F.rect(0, 3.22, 0.55, 8.5, 0.88, CITY.wood);
  for (let i = -4; i <= 4; i++) F.rect(i, 3.24, 0.57, 0.13, 0.86, CITY.woodDark);
  F.rect(0, 4.1, 0.57, 8.6, 0.15, CITY.woodDark);
});

hofgiebel('hinterBackstein', 'town', { w: 7, d: 9, floors: 3 }, (F, h) => {
  for (const y of [3.15, 6.05, h - 0.25]) F.rect(0, y, 0.03, 7, 0.15, CITY.sand);
  for (const x of [-3.28, -1.15, 1.15, 3.28]) F.rect(x, 0.65, 0.035, 0.23, h - 0.65, CITY.brickDark);
  for (const x of [-1.4, 0, 1.4]) {
    const hoch = x ? 1.1 : 2.2;
    F.rect(x, h + 0.08, 0.03, 0.85, hoch, CITY.sand);
    F.rect(x, h + 0.12, 0.04, 0.57, hoch - 0.17, CITY.ink);
  }
});
addHinter('hinterAlt', 'town', tints(5, 0, 6, 4), { w: 6, d: 10, floors: 3, fh: 2.6, roof: 'front', roofCol: ROOF[1] });
addHinter('hinterGiebel', 'town', tints(0, 5, 3, 6), { w: 14, d: 10, floors: 3, roof: 'front', rh: 6.2, cols: 5, roofCol: ROOF[0], chimney: true });
addHinter('hinterBlock', 'city', tints(5, 0, 2, 3, 4), { w: 16, d: 12, floors: 5, fh: 2.8, roof: 'flat', cols: 6 });
addHinter('hinterBuero', 'city', tints(2, 5, 8, 3), { w: 18, d: 14, floors: 6, fh: 3.4, roof: 'flat', band: true, winH: 2.0 });
// hinter den Stadthäusern der Großstadt (stadthaus.js): so hoch wie die Zeile davor
addHinter('hinterHoch1', 'city', tints(5, 0, 2, 3, 4), { w: 18, d: 13, floors: 7, fh: 3.3, roof: 'flat', cols: 5, winW: 1.8, winH: 1.7, seiten: 2 });
addHinter('hinterHoch2', 'city', tints(0, 5, 3, 6, 1), { w: 17, d: 12, floors: 6, fh: 3.4, roof: 'hip', rh: 4.2, cols: 5, winW: 1.5, winH: 1.8, seiten: 2, roofCol: ROOF[3] });

// Altstadt: schmale Giebelhäuser, einzeln und als fertige Zeile
const OLD = [
  { w: 5.6, floors: 3, style: 'timber', timberFrom: 1, jetty: 0.2, roofCol: ROOF[1], door: DOORS[3], wall: 0xffffff },
  { w: 6.4, floors: 4, roofCol: ROOF[0], door: DOORS[1], gableWin: 'round', wall: 0xffe8c8, shutter: PAL.door[1] },
  { w: 5.2, floors: 3, style: 'timber', timberFrom: 0, roofCol: ROOF[4], door: DOORS[0], wall: 0xfff6e0 },
  { w: 6.6, floors: 3, roofCol: ROOF[1], door: DOORS[2], ground: 'shop', shop: 'cafe', wall: 0xe4f0ff, awning: false },
  { w: 5.8, floors: 4, style: 'timber', timberFrom: 1, jetty: 0.2, roofCol: ROOF[0], door: DOORS[3], wall: 0xffeedd },
];
OLD.forEach((p, k) => addHouse('oldTown' + (k + 1), 'town', tints(5, 0, 6, 4), { d: 10, terrace: true, roof: 'front', flowers: [PAL.red, PAL.signYellow], fh: 2.5, ...p, wall: 0xffffff }));
defs.oldTownRow = {
  kind: 'town', tints: tints(5, 0, 6), far: true,
  make(b) {
    let x = -OLD.reduce((a, p) => a + p.w, 0) / 2;
    let h = 0;
    for (const p of OLD) {
      b.at(x + p.w / 2, 0, 0, 0, () => {
        h = Math.max(h, house(b, { d: 10, terrace: true, roof: 'front', flowers: [PAL.red, PAL.signYellow], fh: 2.5, ...p }).h);
      });
      x += p.w;
    }
    return { w: 2 * x, d: 10, h, over: 1 };
  },
};

// --- Kleinstadt: besondere Häuser ----------------------------------------------------------------------------
defs.townHall = {
  kind: 'town', tints: tints(5, 0, 1, 6), far: true,
  make(b) {
    const { T, F, G } = b;
    const near = b.lod === 0;
    const w = 16;
    const d = 12;
    const gh = 4.2;
    const H = 0.3 + gh + 2 * 3.1;
    const rh = 4.6;
    F.rbox(0, 0, -d / 2, w + 0.1, 0.3, d + 0.1, R, PAL.stone);
    // Laubengang: Bogenwand vorne, das Erdgeschoss dahinter springt zurück
    const n = near ? 10 : 6;
    const holes = [-5, 0, 5].map((x) => arch(x, 3.4, 0.3, 3.6, n));
    T.extrude([[-w / 2, 0.3], [w / 2, 0.3], [w / 2, 0.3 + gh], [-w / 2, 0.3 + gh]], -0.5, 0, 0xffffff, { holes, g: [0.9, 1] });
    T.rbox(0, 0.3, -d / 2 - 1.3, w, gh, d - 2.6, R, 0xffffff, { top: false, ks: [0.72, 0.8], prof: [[0, 0], [0, gh]] });
    for (const s of [-1, 1]) T.box(s * (w / 2 - 0.25), 0.3, -1.3, 0.5, gh, 2.6, 0xffffff, { skip: 'tb' });
    b.at(0, 0, -2.6, 0, () => {
      b.door(0, 1.8, 2.6, DOORS[3], { y: 0.3, light: true });
      for (const x of [-5, 5]) b.win(x, 1.3, 1.6, 1.8, { flat: !near });
    });
    // Obergeschosse
    T.rbox(0, 0.3 + gh, -d / 2, w, H - 0.3 - gh, d, R, 0xffffff, { top: false, bottom: true, prof: [[0, 0], [0, 0.4], [0, H - gh - 0.9], [0, H - 0.3 - gh]], ks: [0.9, 1, 1, 0.88] });
    G.rect(0, 0.3 + gh - 0.1, 0.012, w - 0.3, 0.24, PAL.stone);
    for (let f = 0; f < 2; f++) {
      for (let i = 0; i < 5; i++) {
        const x = -6 + i * 3;
        b.win(x, 0.3 + gh + 0.8 + f * 3.1, 1.3, 1.8, { flowers: f === 0 && i !== 2 ? PAL.red : 0, cross: 2 });
      }
    }
    b.sides(w, d, (len) => {
      for (let f = 0; f < 2; f++) for (let i = 0; i < 3; i++) b.win(-3.6 + i * 3.6, 0.3 + gh + 0.8 + f * 3.1, 1.3, 1.8, { flat: !near });
    }, 'rl');
    b.board(0, 0.3 + gh - 0.39, 3.0, 's:rathaus'); // mittig zwischen Bogen und Balkonplatte
    // Balkon mit Fahnen über dem mittleren Bogen
    F.box(0, 0.3 + gh + 0.5, 0.45, 3.6, 0.16, 0.9, PAL.stone);
    for (let i = 0; i <= 6; i++) F.cyl(-1.7 + (i * 3.4) / 6, 0.3 + gh + 0.66, 0.82, 0.05, 0.05, 0.8, PAL.frame, { seg: 5 });
    F.box(0, 0.3 + gh + 1.46, 0.82, 3.6, 0.08, 0.12, PAL.frame);
    // Walmdach, Zwerchgiebel mit Uhr, Dachreiter
    b.hip(0, H, -d / 2, w, d, rh, ROOF[1], { oe: 0.5 });
    T.extrude([[-2.6, H - 0.1], [2.6, H - 0.1], [2.6, H + 1.2], [0, H + 4.2], [-2.6, H + 1.2]], -3, 0.02, 0xffffff, { sides: false });
    // (seine Seitenwände unter der Traufe, sonst sah man von der Seite unter dem kleinen Dach durch)
    for (const s of [-1, 1]) b.at(s * 2.6, 0, -1.49, (s * Math.PI) / 2, () => T.rect(0, H - 0.1, 0, 3.02, 1.3, 0xffffff));
    b.gable(0, H + 1.2, -1.5, 5.2, 3.1, 3.0, ROOF[1], { axis: 'z', oe: 0.3, og: 0.25 });
    clock(b, 0, H + 1.5, 0.95);
    const ty = H + rh - 0.4;
    const tw = 1.9;
    // (reicht 60 cm ins Dach: Vor und hinter dem First schwebte er sonst über der Schräge, man sah unter ihm durch)
    F.rbox(0, ty - 0.6, -d / 2, tw, 3.0, tw, 0.2, PAL.wall[6], { ks: [0.9, 1], prof: [[0, 0], [0, 3.0]] });
    if (near) b.at(0, 0, (tw - d) / 2, 0, () => {
      b.sides(tw, tw, () => archWin(b, 0, ty + 0.7, 0.7, 1.4, { cross: 0, fw: 0.08 }), 'frl');
    });
    F.kuppel(0, ty + 2.4, -d / 2, onion(1.05, 2.6), CITY.copper, { seg: 8, g: [0.86, 1.05] });
    weathercock(b, 0, ty + 4.9, -d / 2);
    if (near) for (const s of [-1, 1]) b.xf([s * 1.5, 0.3 + gh + 0.7, 0.85], [0.5, 0, 0], 1, () => flag(b, 0, 0, 0, 2.6, s > 0 ? FLAG.pink : FLAG.mint, 1.2));
    return { w, d, h: ty + 6.6, over: 1 };
  },
};

defs.marketHall = {
  kind: 'town', tints: [PAL.brick, CITY.brickYellow, 0xd98a6a], far: true,
  make(b) {
    const { T, F, G } = b;
    const near = b.lod === 0;
    const w = 26;
    const d = 14;
    const h = 6.2;
    const rh = 3.6;
    F.rbox(0, 0, -d / 2, w + 0.1, 0.4, d + 0.1, R, PAL.stone);
    T.rbox(0, 0.4, -d / 2, w, h - 0.4, d, R, 0xffffff, { top: false, prof: [[0, 0], [0, 0.6], [0, h - 1], [0, h - 0.4]], ks: [0.9, 1, 1, 0.88] });
    b.at(0, 0, -d / 2, Math.PI / 2, () => T.extrude([[-d / 2, h], [d / 2, h], [0, h + rh]], -w / 2 + 0.01, w / 2 - 0.01, 0xffffff, { sides: false }));
    b.gable(0, h, -d / 2, w, d, rh, CITY.slate, { axis: 'x' });
    // Glaslaterne auf dem First
    const glas = mix(PAL.glass, 0xffffff, 0.2);
    G.box(0, h + rh - 0.5, -d / 2, w * 0.7, 1.3, 2.4, glas, { skip: 'b', g: [0.9, 1.1] });
    b.gable(0, h + rh + 0.8, -d / 2, w * 0.7, 2.4, 0.7, CITY.slate, { axis: 'x', oe: 0.25, og: 0.25, t: 0.14, giebel: glas });
    // Mittelbau mit Portal, links und rechts je zwei große Bogenfenster
    T.extrude([[-3.4, 0.4], [3.4, 0.4], [3.4, h + 0.4], [0, h + 3.2], [-3.4, h + 0.4]], -1, 0.35, 0xffffff, { g: [0.92, 1] });
    b.gable(0, h + 0.4, -0.3, 6.8, 1.6, 2.8, CITY.slate, { axis: 'z', oe: 0.3, og: 0.25 });
    b.at(0, 0, 0.35, 0, () => {
      const door = arch(0, 3.2, 0.4, 4.4, near ? 12 : 6);
      G.extrude(door, 0.01, 0.02, mix(PAL.glass, PAL.glassDark, 0.5), { caps: 'f', sides: false, g: [1.1, 0.8] });
      G.extrude(arch(0, 3.8, 0.4, 4.7, near ? 12 : 6), 0, 0.1, CITY.sand, { caps: 'f', holes: [door], sides: near });
      G.rect(0, 0.4, 0.03, 2.2, 2.5, DOORS[0], { g: [0.92, 1.04] });
      if (near) G.rect(0, 0.4, 0.04, 0.07, 2.5, PAL.frame);
      b.board(0, h + 0.35, 3.3, 's:markthalle'); // im Giebelfeld über der Traufe des Hauptdachs
    });
    for (const x of [-10, -6.2, 6.2, 10]) archWin(b, x, 1.4, 2.5, 3.9, { frame: CITY.sand });
    b.sides(w, d, (len) => {
      for (const x of [-3.6, 0, 3.6]) archWin(b, x, 1.4, 2.3, 3.7, { frame: CITY.sand });
    }, 'rl');
    for (const y of [0.4 + 0.75, h - 0.5]) b.sides(w, d, (len) => G.rect(0, y, 0.012, len - R, 0.16, CITY.sand), 'frl');
    return { w, d, h: h + rh + 2, over: 0.5 };
  },
};

defs.station = {
  kind: 'town', tints: tints(0, 6, 5, 1), far: true,
  make(b) {
    const { T, F, G } = b;
    const near = b.lod === 0;
    const cw = 12;
    const d = 11;
    const ch = 8.6;
    const ww = 8.5;
    const wh = 5;
    // Seitenflügel
    for (const s of [-1, 1]) {
      const x = s * (cw / 2 + ww / 2);
      F.rbox(x, 0, -d / 2, ww + 0.1, 0.4, d - 0.9, R, PAL.stone);
      T.rbox(x, 0.4, -d / 2, ww, wh - 0.4, d - 1, R, 0xffffff, { top: false, prof: [[0, 0], [0, 0.6], [0, wh - 0.9], [0, wh - 0.4]], ks: [0.9, 1, 1, 0.88] });
      b.hip(x, wh, -d / 2, ww, d - 1, 2.6, ROOF[1], { oe: 0.45 });
      b.at(x, 0, -0.5, 0, () => {
        for (const k of [-1, 0, 1]) archWin(b, k * 2.6, 1.3, 1.4, 2.7, { frame: PAL.stone, licht: b.brennt(k, 1) });
      });
      b.at(x + (s * ww) / 2, 0, -d / 2, (s * Math.PI) / 2, () => {
        for (const k of [-1, 1]) archWin(b, k * 2.2, 1.3, 1.4, 2.7, { frame: PAL.stone, licht: b.brennt(k, 1) });
      });
    }
    // Mittelbau mit Uhrengiebel und drei Bogentüren
    F.rbox(0, 0, -d / 2, cw + 0.1, 0.4, d + 0.1, R, PAL.stone);
    T.rbox(0, 0.4, -d / 2, cw, ch - 0.4, d, R, 0xffffff, { top: false, prof: [[0, 0], [0, 0.6], [0, ch - 0.9], [0, ch - 0.4]], ks: [0.9, 1, 1, 0.88] });
    b.hip(0, ch, -d / 2, cw, d, 3.4, ROOF[1], { oe: 0.5 });
    T.extrude([[-2.8, ch - 0.1], [2.8, ch - 0.1], [2.8, ch + 1], [0, ch + 3.4], [-2.8, ch + 1]], -2.5, 0.02, 0xffffff, { sides: near });
    b.gable(0, ch + 1, -1.2, 5.6, 2.6, 2.4, ROOF[1], { axis: 'z', oe: 0.3, og: 0.25 });
    clock(b, 0, ch + 0.9, 1.0);
    for (const k of [-1, 0, 1]) {
      const door = arch(k * 3.5, 2.2, 0.4, 3.6, near ? 10 : 6);
      G.extrude(door, 0.01, 0.02, mix(PAL.glass, PAL.glassDark, 0.45), { caps: 'f', sides: false, g: [1.1, 0.78], licht: true });
      G.extrude(arch(k * 3.5, 2.7, 0.4, 3.85, near ? 10 : 6), 0, 0.09, PAL.stone, { caps: 'f', holes: [door], sides: near });
      if (near) {
        G.rect(k * 3.5, 0.4, 0.03, 0.07, 2.4, PAL.frame);
        G.rect(k * 3.5, 2.7, 0.03, 2.1, 0.07, PAL.frame);
      }
      b.win(k * 3.5, 5.6, 1.4, 1.9, { cross: 2 });
    }
    b.board(0, 4.45, 3.4, 's:bahnhof');
    // Vordach auf schlanken Stützen
    F.box(0, 3.95, 1.3, cw - 0.6, 0.16, 2.6, PAL.signGreen, { g: [1, 1] });
    for (const x of [-5.2, -1.75, 1.75, 5.2]) F.cyl(x, 0, 2.4, 0.07, 0.07, 3.95, PAL.signGreen, { seg: 6 });
    if (near) {
      F.box(0, 0, 0.9, cw - 1, 0.14, 1.8, PAL.stone, { skip: 'b' });
      flag(b, cw / 2 + ww + 1.2, 0, -1, 7, FLAG.apricot, 1.6);
    }
    return { w: cw + 2 * ww + 3, d, h: ch + 4.4, over: 2.7 };
  },
};

defs.school = {
  kind: 'town', tints: tints(0, 1, 5, 2), far: true,
  make(b) {
    const { T, F } = b;
    const near = b.lod === 0;
    const w = 22;
    const d = 12;
    const H = 0.5 + 3 * 3.3;
    F.rbox(0, 0, -d / 2, w + 0.1, 0.5, d + 0.1, R, PAL.stone);
    T.rbox(0, 0.5, -d / 2, w, H - 0.5, d, R, 0xffffff, { top: false, prof: [[0, 0], [0, 0.6], [0, H - 1], [0, H - 0.5]], ks: [0.9, 1, 1, 0.88] });
    // (Überstand 35 cm: Der Mittelrisalit steht 40 cm vor, mit 50 lief die Traufe quer über seine Wand und unter der Uhr durch)
    b.hip(0, H, -d / 2, w, d, 3.6, ROOF[0], { oe: 0.35 });
    // Mittelrisalit mit Eingang, Schild und Uhr
    T.extrude([[-3, 0.5], [3, 0.5], [3, H + 0.3], [0, H + 2.6], [-3, H + 0.3]], -1.4, 0.4, 0xffffff, { g: [0.92, 1] });
    b.gable(0, H + 0.3, -0.5, 6, 1.9, 2.3, ROOF[0], { axis: 'z', oe: 0.3, og: 0.25 });
    b.at(0, 0, 0.4, 0, () => {
      b.door(0, 2.0, 2.6, DOORS[2], { y: 0.5, light: true, steps: true, glass: true });
      b.board(0, 3.75, 2.6, 's:schule');
      b.win(0, 4.9, 1.6, 1.8, {});
      clock(b, 0, H - 0.6, 0.85);
    });
    for (let f = 0; f < 3; f++) {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.win(s * (4.6 + i * 2.6), 1.5 + f * 3.3, 1.9, 1.9, { cross: 2, fw: 0.1 });
    }
    b.sides(w, d, (len) => {
      for (let f = 0; f < 3; f++) for (const x of [-2.8, 2.8]) b.win(x, 1.5 + f * 3.3, 1.9, 1.9, { flat: !near });
    }, 'rl');
    if (near) flag(b, -w / 2 - 1.2, 0, -1, 8, FLAG.lilac, 1.6);
    return { w: w + 2.6, d, h: H + 4.6, over: 0.9 };
  },
};

defs.cinema = {
  kind: 'town', tints: tints(1, 4, 0, 2), far: true,
  make(b, lod, platz, platzseiten) {
    const { T, F, G } = b;
    const near = b.lod === 0;
    const w = 12;
    const d = 18;
    const h = 8.5;
    F.rbox(0, 0, -d / 2, w + 0.1, 0.3, d + 0.1, R, PAL.stone);
    T.rbox(0, 0.3, -d / 2, w, h - 0.3, d, R, 0xffffff, { top: false, prof: [[0, 0], [0, 0.6], [0, h - 0.3]], ks: [0.9, 1, 1] });
    // (unten zu, 1 cm unter dem Fuß des Giebels: Sonst sah man an der Seite als hellen Strich durch das Gesims)
    F.rbox(0, h - 0.01, -d / 2, w + 0.2, 0.26, d + 0.2, R + 0.1, PAL.concrete, { bottom: true });
    // getreppter Giebel mit Stern
    T.extrude([[-6, h], [6, h], [6, h + 0.8], [3.4, h + 0.8], [3.4, h + 1.8], [1.6, h + 1.8], [1.6, h + 2.7], [-1.6, h + 2.7], [-1.6, h + 1.8], [-3.4, h + 1.8], [-3.4, h + 0.8], [-6, h + 0.8]], -0.7, 0, 0xffffff, { g: [0.95, 1.03] });
    b.at(0, h + 2.25, 0.02, 0, () => icon3d(b, 'star'));
    // senkrechte Lichtbänder
    for (const x of [-4.4, -2.6, 2.6, 4.4]) G.rect(x, 4.9, 0.014, 0.5, h - 4.2, CITY.gold, { g: [1.05, 0.9], licht: true });
    b.board(0, 6.0, 4.4, 's:kino');
    // Vordach mit Lichterkette und Schriftzug
    F.rbox(0, 3.5, 1.0, w - 1.2, 0.7, 2.6, 0.5, PAL.red, { bottom: true, seg: 3 });
    b.at(0, 0, 2.3, 0, () => b.G.sign(0, 3.6, 0.01, 5.2, 'cinema'));
    if (near) for (let i = 0; i < 14; i++) G.ball(-4.9 + i * 0.754, 3.48, 2.2, 0.07, 0xffe9a8, { ws: 5, hs: 3, licht: true });
    // Glastüren und Plakatkästen
    b.door(-0.95, 1.7, 2.5, DOORS[1], { y: 0.3, glass: true });
    b.door(0.95, 1.7, 2.5, DOORS[1], { y: 0.3, glass: true });
    for (const [x, k] of [[-4.2, 'p:live'], [4.2, 'p:fest']]) {
      G.box(x, 0.95, 0.04, 1.3, 1.9, 0.08, CITY.ink, { skip: 'k' });
      G.sign(x, 1.02, 0.085, 1.18, k);
    }
    // Am Platz wiederholen hohe Foyerfenster und goldene Streifen das Motiv des Eingangs.
    if (platz) b.sides(w, d, () => {
      for (const x of [-6, -2, 2, 6]) {
        b.win(x, 2.1, 1.8, 4.2, { frame: CITY.ink, flat: true });
        if (near) {
          for (const dx of [-1.22, 1.22]) G.rect(x + dx, 1.8, 0.03, 0.1, 4.8, CITY.gold);
          G.rect(x, 2.1, 0.055, 0.065, 4.2, CITY.gold);
          for (const y of [2.9, 5.5]) G.rect(x, y, 0.06, 1.8, 0.065, CITY.gold);
        }
      }
      for (const y of [1.45, 6.85]) G.rect(0, y, 0.02, d - 0.5, 0.2, CITY.ink);
    }, platzseiten);
    // roter Teppich: Oberkante 1 cm über dem Gehweg (STREET.top 0,12). Genau auf Gehweghöhe zeichneten Teppich und
    // Gehweg um die Wette, er flimmerte (Michaels Testfahrt 16.12.2026). Nach 2,1 m ist er zu Ende: Ab 2,15 m kann die Baumscheibe
    // eines Straßenbaums liegen, genauso hoch wie er (street.js grate)
    if (near) F.box(0, 0, 1.05, 5, 0.13, 2.1, PAL.red, { skip: 'b', k: 0.9 });
    return { w, d, h: h + 2.8, over: 2.4 };
  },
};

defs.hotel = {
  kind: 'town', tints: tints(5, 0, 4, 2), far: true,
  make(b) {
    const { F, G } = b;
    const near = b.lod === 0;
    const info = house(b, { w: 14, d: 13, floors: 5, gh: 3.6, roof: 'mansard', dormers: 4, cols: 5, roofCol: ROOF[3], doorCol: 2, doorW: 2.0, doorGlass: true, light: true, lamp: false, door: DOORS[2], flowers: [PAL.red], corners: PAL.stone, sideWin: true, chimney: false });
    const H = info.eaves;
    // Vordach über dem Eingang, Schild, Kübelbäumchen
    F.rbox(0, 3.25, 1.0, 4.4, 0.3, 2.2, 0.35, PAL.red, { bottom: true });
    for (const s of [-1, 1]) {
      F.cyl(s * 1.9, 0, 1.9, 0.05, 0.05, 3.25, CITY.gold, { seg: 6 });
      if (near) {
        F.cyl(s * 2.9, 0, 0.75, 0.3, 0.36, 0.55, PAL.darkMetal, { seg: 8 });
        F.cyl(s * 2.9, 0.55, 0.75, 0.05, 0.05, 0.8, PAL.trunk, { seg: 5 });
        F.ball(s * 2.9, 1.7, 0.75, 0.5, CITY.leaf, { ws: 8, hs: 5 });
      }
    }
    // Vom Fahrersitz aus verschwand der Name hinter dem Vordach. An dessen
    // Vorderkante steht die Tafel frei und braucht auch eine Rückseite.
    b.at(0, 0, 2, 0, () => {
      const sh = b.board(0, 3.58, 4.1, 'hotel');
      b.at(0, 0, 0, Math.PI, () => G.rect(0, 3.55, 0, 4.16, sh + 0.06, PAL.darkMetal));
    });
    // Balkone in der Mittelachse
    for (let f = 1; f < 4; f++) {
      const y = 0.3 + 3.6 + f * 2.6 - 0.1;
      F.box(0, y, 0.4, 2.6, 0.12, 0.8, PAL.stone);
      G.box(0, y + 0.12, 0.76, 2.6, 0.85, 0.06, PAL.darkMetal, { skip: 'b' });
      for (const s of [-1, 1]) G.box(s * 1.27, y + 0.12, 0.4, 0.06, 0.85, 0.72, PAL.darkMetal, { skip: 'b' });
    }
    // Dachschrift und Fahnen
    b.at(0, 0, -0.45, 0, () => {
      // Die Stützen reichen bis in die beiden mittleren Gaubendächer.
      for (const s of [-1, 1]) F.cyl(s * 1.61, H + 1.9, 0, 0.05, 0.05, 1.6, PAL.darkMetal, { seg: 5 });
      const sh = G.sign(0, H + 3.5, 0.06, 5.2, 's:hotel');
      G.box(0, H + 3.5, 0, 5.2, sh, 0.12, CITY.ink, { skip: 'f' });
    });
    if (near) for (const s of [-1, 1]) b.xf([s > 0 ? 3.62 : -4.78, 3.9, 0.1], [0.6, 0, 0], 1, () => { // (zwischen den Fenstern, in einem Halter an der Wand)
      F.box(0, -0.08, 0, 0.16, 0.3, 0.2, PAL.darkMetal);
      flag(b, 0, 0, 0, 2.4, s > 0 ? FLAG.pink : FLAG.mint, 1.1);
    });
    return { ...info, h: H + 5, over: 2.2 };
  },
};

defs.supermarket = {
  kind: 'town', tints: tints(5, 0, 2), far: true,
  make(b) {
    const { T, F, G } = b;
    const near = b.lod === 0;
    const w = 34;
    const pd = 18; // Parkplatz vor der Halle
    const hd = 20;
    const h = 6;
    // Parkplatz: Asphaltplatte, Buchten, Laternen
    slab(b, 0, -pd / 2, w, pd, PAL.asphaltTown);
    const line = (x0, z0, x1, z1) => G.quad([x0, 0.085, z1], [x1, 0.085, z1], [x1, 0.085, z0], [x0, 0.085, z0], PAL.marking);
    for (const z of [-1.2, -11.8]) {
      for (let i = 0; i <= 10; i++) line(-13.56 + i * 2.7, z - 5, -13.44 + i * 2.7, z);
    }
    for (const x of [-9, 9]) {
      F.cyl(x, 0.08, -9, 0.09, 0.07, 6, PAL.steel, { seg: 6 });
      F.box(x, 6.05, -9, 1.7, 0.1, 0.34, PAL.darkMetal);
      if (near) for (const s of [-1, 1]) G.box(x + s * 0.6, 6.0, -9, 0.42, 0.05, 0.26, 0xffe9a8, { licht: true });
    }
    // Einkaufswagen-Unterstand
    b.at(15, 0, -9.4, 0, () => {
      for (const [x, z] of [[-1.1, -2.2], [1.1, -2.2], [-1.1, 2.2], [1.1, 2.2]]) F.cyl(x, 0.08, z, 0.05, 0.05, 2.1, PAL.steel, { seg: 5 });
      F.rbox(0, 2.15, 0, 2.6, 0.12, 5, 0.3, PAL.awning[1], { bottom: true });
      if (near) for (let i = 0; i < 5; i++) {
        const z = -1.6 + i * 0.5;
        F.box(0, 0.5, z, 0.6, 0.5, 0.42, PAL.steel, { g: [0.9, 1.05] });
        G.box(0, 0.98, z + 0.2, 0.62, 0.06, 0.06, PAL.red);
        // Gestell und Rollen: Ohne sie schwebten die Körbe einen halben Meter über dem Asphalt
        for (const x of [-0.25, 0.25]) {
          F.box(x, 0.18, z, 0.04, 0.34, 0.36, PAL.steel, { skip: 'tb' });
          for (const s of [-0.14, 0.14]) F.box(x, 0.08, z + s, 0.05, 0.1, 0.1, PAL.ink, { skip: 'b' });
        }
      }
    });
    // Halle mit Farbband, Glaseingang und Schild
    b.at(0, 0, -pd, 0, () => {
      F.rbox(0, 0, -hd / 2, w + 0.1, 0.3, hd + 0.1, R, PAL.stone);
      T.rbox(0, 0.3, -hd / 2, w, h - 0.3, hd, R, 0xffffff, { top: false, prof: [[0, 0], [0, 0.6], [0, h - 0.3]], ks: [0.9, 1, 1] });
      F.rbox(0, h, -hd / 2, w + 0.3, 0.3, hd + 0.3, R + 0.1, PAL.concrete, { bottom: near });
      b.sides(w, hd, (len) => G.rect(0, h - 1.5, 0.012, len - R, 1.0, PAL.awning[1]), 'frl');
      // Eingang
      F.rbox(0, 3.3, 1.3, 9, 0.3, 2.9, 0.4, PAL.awning[1], { bottom: true });
      for (const s of [-1, 1]) F.cyl(s * 4.1, 0.08, 2.5, 0.08, 0.08, 3.25, PAL.steel, { seg: 6 });
      b.win(0, 0.4, 7.6, 2.7, { cross: 0, fw: 0.12, sill: false });
      if (near) for (const x of [-1.9, 0, 1.9]) G.rect(x, 0.4, 0.04, 0.1, 2.7, PAL.frame);
      b.board(0, 3.9, 9, 'market');
      for (const x of [-12.5, -9, 9, 12.5]) b.win(x, 1.6, 2.4, 1.3, { cross: 1 });
    });
    return { w, d: pd + hd, h: h + 0.4 };
  },
};

defs.chargePark = {
  kind: 'town', far: true, tints: tints(5),
  make(b) {
    const { T, F, G } = b;
    const near = b.lod === 0;
    const w = 22;
    const d = 16;
    slab(b, 0, -d / 2, w, d, PAL.asphaltTown);
    // das alte Tankstellendach, frisch gestrichen
    const ch = 4.7;
    F.rbox(0, ch, -6, 15, 0.7, 8.6, 0.5, PAL.frame, { bottom: true });
    G.rect(0, ch + 0.08, -6 + 4.32, 14.4, 0.54, PAL.signGreen);
    b.at(0, 0, -6 + 4.33, 0, () => G.sign(0, ch + 0.1, 0, 3.4, 's:ladepark'));
    for (const x of [-5, 5]) F.rbox(x, 0.08, -6, 0.55, ch, 0.55, 0.16, PAL.frame, { top: false });
    // Ladesäulen auf zwei Inseln
    for (const x of [-5, 5]) {
      F.rbox(x, 0.08, -6, 1.1, 0.16, 6.4, 0.3, PAL.curb);
      for (const z of [-8, -4]) {
        b.at(x, 0.24, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, () => {
          F.rbox(0, 0, 0, 0.5, 1.75, 0.34, 0.1, PAL.frame, { ks: [0.9, 1], prof: [[0, 0], [0, 1.75]] });
          G.rect(0, 1.0, 0.176, 0.34, 0.5, CITY.ink);
          G.sign(0, 1.08, 0.18, 0.3, 'y:charge');
          G.rect(0, 0.3, 0.176, 0.5, 0.14, PAL.signGreen);
          if (near) {
            F.rod([0.26, 1.2, 0], [0.42, 0.75, 0.1], 0.025, CITY.ink, { seg: 5 });
            F.rod([0.42, 0.75, 0.1], [0.3, 0.42, 0.05], 0.025, CITY.ink, { seg: 5 });
          }
        });
      }
    }
    // Shop dahinter
    b.at(0, 0, -11.2, 0, () => {
      T.rbox(0, 0.08, -2.2, 12, 3.4, 4.4, R, 0xffffff, { top: false, prof: [[0, 0], [0, 3.4]], ks: [0.9, 1] });
      F.rbox(0, 3.48, -2.2, 12.4, 0.3, 4.8, R + 0.1, PAL.signGreen, { bottom: near });
      b.win(-2.6, 0.5, 5.2, 2.2, { cross: 0, sill: false });
      b.door(3.4, 1.4, 2.3, PAL.signGreen, { y: 0.08, glass: true });
      b.board(-2.6, 2.83, 2.65, 's:cafe');
    });
    // Preismast: heute zeigt er Stecker statt Zahlen
    F.rbox(-9.4, 0.08, -1.4, 1.5, 5.4, 0.4, 0.15, PAL.frame, { ks: [0.9, 1], prof: [[0, 0], [0, 5.4]] });
    for (const s of [0, Math.PI]) {
      b.at(-9.4, 0, -1.4, s, () => {
        G.sign(0, 4.1, 0.205, 1.1, 'y:charge');
        G.rect(0, 2.9, 0.205, 1.1, 0.9, PAL.signGreen);
        G.sign(0, 1.7, 0.205, 1.0, 'y:live');
      });
    }
    return { w, d, h: ch + 0.8 };
  },
};

defs.parkingGarage = {
  kind: 'town', tints: tints(5, 2, 3, 0), far: true,
  make(b) {
    const { T, F, G } = b;
    const near = b.lod === 0;
    const w = 28;
    const d = 18;
    const fh = 3.0;
    const n = 4;
    // dunkles Inneres, davor je Deck eine helle Brüstung
    F.box(0, 0, -d / 2, w - 0.8, n * fh, d - 0.8, mix(CITY.ink, PAL.glassDark, 0.4), { skip: 'b' });
    for (let i = 0; i <= n; i++) {
      const y = i * fh + (i === 0 ? 0 : -0.25);
      T.rbox(0, y, -d / 2, w, i === 0 ? 0.5 : 1.25, d, 0.3, 0xffffff, { bottom: true, ks: [0.86, 1], prof: [[0, 0], [0, i === 0 ? 0.5 : 1.25]] });
    }
    for (let i = -3; i <= 3; i++) F.box(i * 4.2, 0, -0.3, 0.5, n * fh, 0.5, PAL.concrete, { skip: 'tb' });
    // Treppenturm mit Glasband und Schild
    const tx = -w / 2 + 1.95; // (5 cm vor den Decks, nicht in ihrer Ebene)
    T.rbox(tx, 0, -2, 4, n * fh + 2.2, 4.4, 0.3, 0xffffff, { ks: [0.9, 1], prof: [[0, 0], [0, n * fh + 2.2]] });
    b.at(tx, 0, 0.2, 0, () => {
      G.rect(0, 0.4, 0.014, 1.3, n * fh + 1.2, mix(PAL.glass, PAL.glassDark, 0.3), { g: [1.1, 0.8] });
      if (near) for (let i = 1; i <= n; i++) G.rect(0, i * fh - 0.1, 0.02, 1.3, 0.12, PAL.frame);
    });
    b.at(4, 0, 0.02, 0, () => {
      b.board(0, n * fh - 0.05, 5.6, 's:parkhaus');
    });
    // (die Brüstung des obersten Decks reicht bis 1 m über seinen Boden, darauf steht das Schild)
    G.box(w / 2 - 3, n * fh + 1.25, -1.5, 2.4, 2.4, 0.2, PAL.signBlue);
    for (const s of [0, Math.PI]) b.at(w / 2 - 3, 0, -1.5, s, () => G.sign(0, n * fh + 1.35, 0.105, 2.2, 'y:park'));
    F.cyl(w / 2 - 3, n * fh + 0.95, -1.5, 0.08, 0.08, 0.35, PAL.steel, { seg: 5 });
    // Einfahrt mit Schranke
    b.at(8, 0, 0.26, 0, () => {
      G.rect(0, 0, 0, 5.2, 2.5, mix(CITY.ink, PAL.glassDark, 0.5));
      if (near) {
        F.cyl(-2.3, 0, 0.5, 0.1, 0.1, 1.0, PAL.signYellow, { seg: 6 });
        const cols = [PAL.red, PAL.frame, PAL.red, PAL.frame, PAL.red, PAL.frame];
        b.xf([-2.3, 0.95, 0.5], [0, 0, -Math.PI / 2 + 0.06], 1, () => F.lathe(0, 0, 0, cols.map((c, i) => [0.05, i * 0.7]).concat([[0.05, 4.2]]), cols, { seg: 5 }));
      }
    });
    return { w, d, h: n * fh + 3.65 };
  },
};

// --- Großstadt: Wohnblock, Bürohaus, Kaufhaus, Glastürme --------------------------------------------------------
const BALC = [0xf4a6c0, 0x8fd3c2, 0xf6c56b, 0x9ec9f0, 0xc3a6e6];

/** Wohnblock: sieben Geschosse, flaches Dach, offene Balkone mit bunten Brüstungen an jeder zweiten Achse. */
defs.apartment = {
  kind: 'city', tints: tints(5, 0, 2, 3, 4), far: true,
  make(b) {
    const { F } = b;
    const w = 22;
    const cols = 8;
    const info = house(b, { w, d: 12, floors: 7, gh: 3.0, fh: 2.8, roof: 'flat', cols, door: DOORS[2], flowers: null, chimney: false, light: true, flatWin: true });
    const step = w / cols;
    for (let f = 1; f < 7; f++) {
      const y = 0.3 + 3.0 + (f - 1) * 2.8 - 0.05;
      for (let i = 1; i < cols; i += 2) {
        const x = -w / 2 + step * (i + 0.5);
        F.box(x, y, 0.55, 2.3, 0.14, 1.1, PAL.concrete, { skip: 'k' });
        F.box(x, y + 0.14, 1.06, 2.3, 0.86, 0.08, BALC[(i + f) % BALC.length], { skip: 'bk' });
      }
    }
    return { ...info };
  },
};

/** Bürohaus: hohe Fensterbänder, Eingang mit Vordach, Technik auf dem Dach. */
defs.office = {
  kind: 'city', tints: tints(2, 5, 8, 3), far: true,
  make(b) {
    const { F, G } = b;
    const near = b.lod === 0;
    const w = 20;
    const d = 14;
    const info = house(b, { w, d, floors: 6, gh: 4.2, fh: 3.4, roof: 'flat', cols: 6, winW: 2.5, winH: 2.1, door: DOORS[2], doorW: 2.4, doorGlass: true, flowers: null, chimney: false, corners: PAL.stone, flatWin: true });
    const H = info.eaves;
    // Vordach über der Tür (house stellt sie in die zweite von sechs Achsen), knapp über den Fenstern daneben
    F.rbox((-w / 6) * 1.5, 3.42, 0.9, 6.2, 0.3, 1.8, 0.3, PAL.steel, { bottom: true });
    F.rbox(3, H, -d / 2, 6, 2.2, 5, 0.3, PAL.concrete);
    if (near) for (let i = 0; i < 4; i++) G.rect(1.1 + i * 1.3, H + 0.4, -d / 2 + 2.52, 0.9, 1.3, mix(PAL.steel, CITY.ink, 0.3));
    return { ...info, h: H + 2.2 };
  },
};

/** Kaufhaus: breite Schaufensterfront, vier hohe Geschosse, großer Schriftzug auf dem Dach. */
defs.deptStore = {
  kind: 'city', tints: tints(5, 0, 6), far: true,
  make(b) {
    const { F, G } = b;
    const w = 30;
    const d = 20;
    const info = house(b, { w, d, floors: 4, gh: 4.6, fh: 4.0, roof: 'flat', ground: 'shop', shop: 'toys', cols: 9, winW: 2.0, winH: 2.4, door: DOORS[2], flowers: null, chimney: false, corners: PAL.stone, awning: false, flatWin: true });
    const H = info.eaves;
    // Direkt an der Dachkante, damit die Attika die Schrift von unten frei lässt.
    b.at(0, 0, -0.26, 0, () => {
      for (const s of [-1, 1]) F.cyl(s * 4.2, H, 0, 0.07, 0.07, 1.4, PAL.darkMetal, { seg: 5 });
      const sh = G.sign(0, H + 1.4, 0.08, 10, 's:kaufhaus');
      G.box(0, H + 1.4, 0, 10, sh, 0.16, CITY.ink, { skip: 'f' });
    });
    return { ...info, h: H + 4 };
  },
};

/**
 * Glasturm für Skylines: Steinsockel, Schaft in der Instanzfarbe mit Glasbändern je Geschoss auf allen vier Seiten
 * (fern: Bänder zu zweit), Krone nach p.crown ('spire' Spitze mit Antenne, 'slant' schräges Dach, 'cap' Laterne).
 */
function tower(b, p) {
  const { T, F, G } = b;
  const near = b.lod === 0;
  const { w, d, n } = p;
  const fh = 3.6;
  const y0 = 7;
  const H = y0 + n * fh;
  const r = Math.min(1.6, w * 0.08);
  F.rbox(0, 0, -d / 2, w + 1.2, y0, d + 1.2, r + 0.6, PAL.stone, { seg: 3, ks: [0.85, 1] });
  // Vorplatz: helle Platten rundum, damit der Turm nicht auf der Wiese steht
  F.box(0, 0, -d / 2, w + 14, 0.08, d + 14, CITY.sand, { skip: 'b' });
  G.rect(0, 0.4, 0.62, w * 0.5, 4.2, mix(PAL.glass, PAL.glassDark, 0.4), { licht: true });
  T.rbox(0, y0, -d / 2, w, H - y0, d, r, 0xffffff, { seg: 3, ks: [0.9, 1.04], g: [0.92, 1.06] });
  const band = mix(PAL.glass, PAL.glassDark, 0.45);
  const every = near ? 1 : 2;
  for (const [x, z, ry, len] of [[0, 0, 0, w], [0, -d, Math.PI, w], [w / 2, -d / 2, Math.PI / 2, d], [-w / 2, -d / 2, -Math.PI / 2, d]]) {
    b.at(x, 0, z, ry, () => {
      // (je Geschosspaar Felder von etwa 8 m, nachts brennt in manchen Licht)
      for (let i = 0; i < n; i += every) b.glasband(0, y0 + i * fh + 0.7, 0.03, len - 2 * r - 0.4, fh * Math.min(every, n - i) - 1.2, band, Math.round(len / 8), { g: [0.9, 1.15], zeile: i >> 1 });
    });
  }
  if (p.crown === 'spire') {
    F.frust(0, H, -d / 2, w * 0.7, d * 0.7, 0.6, 0.6, w * 0.6, PAL.steel, { skip: 'b' });
    F.cyl(0, H + w * 0.6, -d / 2, 0.25, 0.08, 12, PAL.steel, { seg: 6 });
    F.ball(0, H + w * 0.6 + 12, -d / 2, 0.35, PAL.red, { ws: 6, hs: 3 });
  } else if (p.crown === 'slant') {
    // schräges Dach: Keil, vorne niedrig, hinten hoch
    const k = d * 0.45;
    b.xf([0, H, -d / 2], [0, Math.PI / 2, 0], 1, () => F.extrude([[-d / 2, 0], [d / 2, 0], [d / 2, k]], -w / 2, w / 2, PAL.steel, { crease: 0.3 }));
  } else {
    T.rbox(0, H, -d / 2, w * 0.6, 5, d * 0.6, r * 0.6, 0xffffff, { seg: 3, ks: [0.95, 1.05] });
    G.rect(0, H + 1, -d / 2 + d * 0.3 + 0.03, w * 0.6 - 2 * r * 0.6 - 0.3, 3, band);
    F.cyl(0, H + 5, -d / 2, 0.2, 0.05, 6, PAL.steel, { seg: 5 });
  }
  return { w: w + 14, d: d + 14, h: H + (p.crown === 'spire' ? w * 0.6 + 12.4 : p.crown === 'slant' ? d * 0.45 : 11) };
}
const GLASS = [0xd8ecf5, 0xfaf7f0, 0xe6f2d5, 0xf4d6e0, 0xbcd4e6];
// Der Vorplatz (7 m rundum) gehört zum Grundriss: um 7 m zurück, damit seine Vorderkante auf z = 0 liegt
const towerBlock = (p) => (b) => {
  let info;
  b.at(0, 0, -7, 0, () => {
    info = tower(b, p);
  });
  return info;
};
defs.glassTower1 = { kind: 'city', tints: GLASS, far: true, fade: 3, make: towerBlock({ w: 18, d: 18, n: 22, crown: 'spire' }) };
defs.glassTower2 = { kind: 'city', tints: GLASS, far: true, fade: 3, make: towerBlock({ w: 22, d: 16, n: 28, crown: 'slant' }) };
defs.glassTower3 = { kind: 'city', tints: GLASS, far: true, fade: 3, make: towerBlock({ w: 16, d: 16, n: 15, crown: 'cap' }) };

// --- Großstadt: Messehalle -------------------------------------------------------------------------------------
const FLAGS = [0xe5483a, 0xf6c56b, 0x4fae6a, 0x3f8fd0, 0xb07cc6, 0xf4a6c0];
/**
 * Messehalle (44 × 34 m): lange Halle mit silbernem Tonnendach, das sich zur Straße hin als Bogen zeigt, Glasband unter
 * dem Bogen; davor ein gläserner Eingangsbau mit weit auskragendem Vordach, auf dessen Kante der Schriftzug MESSE
 * steht, und je drei Fahnenmasten mit bunten Fahnen links und rechts. Wände in der Instanzfarbe.
 */
defs.messe = {
  kind: 'city', tints: [0xeef2f5, 0xf3ece0, 0xe4efe9, 0xf2e6ea], far: true,
  make(b) {
    const { T, F, G } = b;
    const near = b.lod === 0;
    const w = 44;
    const d = 34;
    const zf = -8; // Vorderwand der Halle
    const hw = 11; // Wandhöhe
    const rise = 5.5;
    // Halle und Tonnendach (Kreissegment über der ganzen Breite, quer zur Straße gezogen)
    T.rbox(0, 0, (zf - d) / 2, w, hw, d + zf, 0.6, 0xffffff, { seg: near ? 3 : 1, top: false, ks: [0.86, 1], g: [0.92, 1.04] });
    const n = near ? 18 : 8;
    const half = w / 2 + 0.4;
    const R0 = (half * half + rise * rise) / (2 * rise);
    const a0 = Math.asin(half / R0);
    const arc = [];
    for (let i = 0; i <= n; i++) {
      const a = -a0 + (2 * a0 * i) / n;
      arc.push([R0 * Math.sin(a), hw + R0 * Math.cos(a) - (R0 - rise)]);
    }
    F.extrude(arc.reverse(), -d - 0.4, zf + 0.4, 0xc9d3dc, { g: [0.9, 1.08], down: 0xb9c2ca });
    // Bogenfeld über der Vorderwand: Glas mit Sprossen
    b.at(0, 0, zf + 0.02, 0, () => {
      b.glasband(0, hw - 3.2, 0.01, w - 3, 2.6, mix(PAL.glass, PAL.glassDark, 0.25), 10, { g: [1.1, 0.85] });
      if (near) for (let i = 1; i < 10; i++) G.rect(-w / 2 + 1.5 + (i * (w - 3)) / 10, hw - 3.2, 0.02, 0.14, 2.6, R_FRAME_CITY);
    });
    // Eingangsbau: Glaskasten 18 × 5 × 6,5 m, Pfosten, Vordach 22 × 8 m
    const ew = 18;
    const eh = 6.5;
    b.at(0, 0, -3, 0, () => {
      b.glasband(0, 0.1, 0.02, ew, eh - 0.3, mix(PAL.glass, PAL.glassDark, 0.3), 6, { g: [1.12, 0.82] });
      if (near) for (let i = 0; i <= 6; i++) F.box(-ew / 2 + (i * ew) / 6, 0, 0.08, 0.16, eh, 0.16, R_FRAME_CITY);
      // Drehtür in der Mitte, halb im Glas (sie stand frei davor, ihr Deckel hatte keine Unterseite)
      F.lathe(0, 0, 0.1, [[1.2, 0], [1.2, 2.6]], mix(PAL.glass, 0xffffff, 0.2), { seg: near ? 14 : 8, a0: -Math.PI / 2, a1: Math.PI / 2, top: false });
      F.lathe(0, 2.6, 0.1, [...(near ? [[1.2, 0]] : []), [1.35, 0], [1.35, 0.3], [0, 0.3]], R_FRAME_CITY, { seg: near ? 14 : 8, a0: -Math.PI / 2, a1: Math.PI / 2 });
    });
    for (const s of [-1, 1]) b.at(s * ew / 2, 0, -5.5, s * Math.PI / 2, () => G.rect(0, 0.1, 0.02, 5, eh - 0.3, mix(PAL.glass, PAL.glassDark, 0.3), { g: [1.12, 0.82] }));
    F.rbox(0, eh, -4.2, 22, 0.55, 8.4, 0.5, PAL.concrete, { seg: near ? 3 : 1, bottom: true, prof: [[0, 0], [0, 0.45], [0.08, 0.55]], ks: [0.9, 1, 1.05] });
    // Schriftzug auf der Vordachkante (zum Lesen von der Straße aus)
    F.rbox(0, eh + 0.55, -0.6, 10.6, 2.9, 0.3, 0.12, PAL.frame, { seg: 2 });
    G.sign(0, eh + 0.75, -0.44, 10, 's:messe');
    // Fahnen: je drei Masten links und rechts des Eingangs
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const x = s * (13 + i * 2.4);
      F.cyl(x, 0, -1.4, 0.07, 0.05, 9, POLE_CITY, { seg: near ? 6 : 4 });
      F.ball(x, 9, -1.4, 0.1, POLE_CITY, { ws: 5, hs: 3 });
      F.box(x + 0.62, 6.0, -1.4, 1.1, 2.7, 0.05, FLAGS[(i * 2 + (s > 0 ? 1 : 0)) % FLAGS.length]);
      if (near) F.box(x + 0.62, 8.7, -1.4, 1.2, 0.06, 0.06, POLE_CITY);
    }
    return { w, d, h: hw + rise + 0.2 };
  },
};
const R_FRAME_CITY = 0xf3ecdd;
const POLE_CITY = mix(PAL.steel, 0xffffff, 0.2);

// --- Hafen: Speicher aus Backstein -----------------------------------------------------------------------------
const COPPER = 0x6fa58f; // grün angelaufenes Kupfer
const GRANITE = 0x9c968c;
const LOAD = 0x3f6b55; // dunkelgrüne Ladeluken
const TOR = 1.25; // halbe Breite des Tors im Erdgeschoss (mit 1,45 m verdeckte es die Rahmen der Fenster daneben)
/**
 * Ladeluken in der Achse x übereinander (je Geschoss eine zweiflügelige Holztür mit hellem Rahmen und Brüstung), im
 * Erdgeschoss ein Tor; H = Traufe, fh/gh/base wie im Haus.
 */
function loadingAxis(b, x, base, gh, fh, floors, near) {
  const { F, G } = b;
  b.at(x, 0, 0, 0, () => {
    // (vor dem Granitband, sockelband)
    G.rect(0, base, 0.05, 2 * TOR, 3.4, R_FRAME_CITY);
    G.rect(0, base + 0.03, 0.065, 2 * TOR - 0.34, 3.2, LOAD, { g: [0.9, 1.05] });
    if (near) G.rect(0, base + 0.03, 0.08, 0.06, 3.2, mix(LOAD, CITY.ink, 0.35));
    for (let f = 1; f < floors; f++) {
      const y = base + gh + (f - 1) * fh + 0.25;
      G.rect(0, y, 0.02, 1.6, 2.35, R_FRAME_CITY);
      G.rect(0, y + 0.06, 0.03, 1.36, 2.2, LOAD, { g: [0.9, 1.05] });
      if (near) {
        G.rect(0, y + 0.06, 0.035, 0.05, 2.2, mix(LOAD, CITY.ink, 0.35));
        F.box(0, y - 0.02, 0.12, 1.7, 0.08, 0.24, GRANITE);
      }
    }
  });
}
/** Granitband am Fuß eines Speichers bis unter die Fenster, nah und fern, unterbrochen an den Toren [Mitte, halbe Breite] (von links nach rechts). */
function sockelband(b, w, tore) {
  let x0 = -w / 2;
  for (const [x, halb] of [...tore, [w / 2 + 1, 1]]) {
    b.F.rect((x0 + x - halb) / 2, 0, 0.03, x - halb - x0, 0.95, GRANITE, { g: [0.86, 1] });
    x0 = x + halb;
  }
}
/**
 * Kupfertürmchen: runder Schaft aus Backstein (Instanzfarbe) mit Fensterchen in den Richtungen blick, grüner Kegelhelm mit Knauf. Die Fensterchen sitzen
 * dicht unter dem Helm: Weiter unten steckt der Schaft im Dach.
 */
function copperTurret(b, x, y, z, r, h, near, blick) {
  const { T, F, G } = b;
  const seg = near ? 12 : 6;
  T.lathe(x, y, z, [[r, 0], [r, h]], 0xffffff, { seg, top: false, ks: [0.9, 1] });
  b.dach(() => F.lathe(x, y + h, z, [[r + 0.15, 0], [r + 0.15, 0.2], [0.05, 0.2 + r * 2.6]], COPPER, { seg, bottom: true, g: [0.86, 1.08] }));
  F.ball(x, y + h + 0.25 + r * 2.6, z, 0.12, PAL.signYellow, { ws: 6, hs: 4 });
  if (near) for (const a of blick) b.at(x + Math.sin(a) * r, 0, z + Math.cos(a) * r, a, () => G.rect(0, y + h - 0.75, 0.01, 0.3, 0.55, mix(PAL.glass, PAL.glassDark, 0.3)));
}
/**
 * Speicher 1 (16 × 14 m): sechs Geschosse Backstein auf einem Granitsockel, Treppengiebel zur Straße mit Lastbalken,
 * Ladeluken in der Mittelachse, ein Kupfertürmchen an der Ecke, Kupferdach. Seitenwände als fensterlose Brandmauern
 * (Speicher stehen in Reihen).
 */
defs.speicher1 = {
  kind: 'city', tints: [0xb4583f, 0xa95640, 0xc0613f], far: true,
  make(b) {
    const near = b.lod === 0;
    const w = 16;
    // (Tür und Tor auf Höhe des Gehwegs: Über einem glatten Sockel von 1,3 m hingen sie ohne Treppe und Rampe in der Wand)
    const p = { w, d: 14, floors: 6, gh: 4.7, fh: 3.1, base: 0.2, baseCol: GRANITE, style: 'brick', band: R_CREAM, roof: 'front', gable: 'step', rh: w * 0.55, roofCol: COPPER, cols: 4, winW: 0.95, winH: 1.7, frame: R_FRAME_CITY, door: LOAD, doorCol: 0, cross: 1, flowers: null, chimney: false, hoist: true, flatWin: true, lamp: false, sideWin: false };
    const info = house(b, p);
    sockelband(b, w, [[-w / 2 + w / 8, 0.62], [0, TOR]]);
    loadingAxis(b, 0, p.base, p.gh, p.fh, p.floors, near);
    copperTurret(b, w / 2 - 0.8, info.eaves - 2.2, -0.8, 0.8, 4.0, near, [Math.PI / 2, Math.PI * 0.8]); // (vorn verdeckt ihn der Giebel)
    return { ...info, h: Math.max(info.h, info.eaves + 1.8 + 0.45 + 0.8 * 2.6 + 0.15) };
  },
};
/**
 * Speicher 2 (24 × 14 m): fünf Geschosse, Kupferdach längs der Straße mit drei Gauben, zwei Ladeachsen mit Windenerkern
 * unter der Traufe, Türmchen an der linken Ecke.
 */
defs.speicher2 = {
  kind: 'city', tints: [0xa95640, 0xb65c42, 0x9c4f3b], far: true,
  make(b) {
    const { F } = b;
    const near = b.lod === 0;
    const w = 24;
    const p = { w, d: 14, floors: 5, gh: 4.7, fh: 3.1, base: 0.2, baseCol: GRANITE, style: 'brick', band: R_CREAM, roof: 'side', rh: 5.2, roofCol: COPPER, cols: 6, winW: 0.95, winH: 1.7, frame: R_FRAME_CITY, door: LOAD, doorCol: 0, cross: 1, flowers: null, chimney: false, dormers: 3, flatWin: true, lamp: false };
    const info = house(b, p);
    sockelband(b, w, [[-w / 2 + w / 12, 0.62], [-4, TOR], [4, TOR]]);
    for (const x of [-4, 4]) {
      loadingAxis(b, x, p.base, p.gh, p.fh, p.floors, near);
      // Windenerker: kleines Dach mit Lastbalken über der obersten Luke
      F.box(x, info.eaves - 0.1, 0.55, 1.9, 0.9, 1.1, COPPER, { g: [0.9, 1.05] });
      F.box(x, info.eaves - 0.45, 1.05, 0.16, 0.16, 0.9, CITY.woodDark);
    }
    copperTurret(b, -w / 2 + 0.8, info.eaves - 2.2, -0.8, 0.8, 3.6, near, [0.5, -0.5]);
    return { ...info, h: Math.max(info.h, info.eaves + 1.4 + 0.45 + 0.8 * 2.6 + 0.15) };
  },
};

defs.townChurch = { kind: 'town', tints: [0xfaf7f0, CITY.sand, 0xf0d9c0], far: true, make: (b) => church(b, { tw: 6.2, th: 23, nw: 12.5, nl: 24, nh: 10, pointed: true, sh: 15, wins: 5, roofCol: CITY.slate }) };

defs.cityGate = {
  kind: 'town', tints: [0xfaf7f0, CITY.sand, 0xf0d9c0], far: true,
  make(b) {
    const { T, F, G } = b;
    const near = b.lod === 0;
    const w = 12;
    const d = 7;
    const pw = 7;
    const ph = 5.6;
    const h = 14;
    // Torturm: Bogen quer durch (die Straße läuft entlang z hindurch)
    const hole = arch(0, pw, 0, ph, near ? 12 : 8);
    T.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], -d, 0, 0xffffff, { holes: [hole], g: [0.86, 1.02] });
    b.hip(0, h, -d / 2, w, d, 5.2, ROOF[1], { oe: 0.5 });
    for (const face of [0, Math.PI]) {
      b.at(0, 0, face ? -d : 0, face, () => {
        G.extrude(arch(0, pw + 0.9, 0, ph + 0.45, near ? 12 : 8), 0, 0.12, CITY.sand, { caps: 'f', holes: [hole], sides: near });
        clock(b, 0, 10.6, 1.15);
        for (const x of [-3.4, 3.4]) b.win(x, 8.2, 0.9, 1.5, { cross: 1, shutter: PAL.door[1] });
        // Wappen
        G.extrude([[-0.6, 7.9], [0.6, 7.9], [0.6, 7.2], [0, 6.6], [-0.6, 7.2]], 0, 0.08, PAL.signBlue, { crease: 2 });
        G.rect(0, 6.95, 0.085, 0.24, 0.9, PAL.signYellow);
        G.rect(0, 7.25, 0.085, 0.9, 0.24, PAL.signYellow);
      });
    }
    // runde Ecktürmchen
    for (const sx of [-1, 1]) {
      for (const z of [0, -d]) {
        F.lathe((sx * w) / 2, 9.4, z, [[0.2, 0], [0.95, 1.1], [0.95, 4.9]], PAL.wall[6], { seg: 8, top: false, bottom: true, ks: [0.75, 0.95, 1] });
        b.dach(() => F.lathe((sx * w) / 2, 14.3, z, [[1.15, 0], [0, 2.6]], ROOF[1], { seg: 8, bottom: true, g: [0.86, 1.05] }));
      }
    }
    weathercock(b, 0, h + 5.1, -d / 2);
    return { w, d, h: h + 6.6, passage: { w: pw, h: ph } };
  },
};

for (const [name, H0] of Object.entries(HOUSES)) {
  const role = roleOf(H0.kind, H0.p);
  const h = hashName(name);
  for (const region of REGIONS) {
    const r = DRESS[region](role, H0.p, h);
    // (gegend, ziegel: für die Seitenwand am Ende der Zeile, haus-bau.js brandwand. Die Grachtenhäuser färbt erst der Ort zu Backstein)
    const p = { ...H0.p, ...r.p, gegend: region };
    p.ziegel = p.style === 'brick' || (region === 'dutch' && p.style === 'plaster');
    defs[name + '@' + region] = {
      kind: H0.kind,
      tints: r.tints,
      far: true,
      shop: defs[name].shop,
      region,
      make: (b, lod, platz, platzseiten) => {
        const info = regionalHouse(b, platz ? { ...p, platz, platzseiten } : p);
        if (H0.extra && !p.setback) H0.extra(b, info);
        // Baustoff statt Anstrich (Backstein, Schiefer, Sandstein, Holz): der Ort färbt ihn nicht in seine Palette
        return MATERIAL.has(r.tints) ? { ...info, material: true } : info;
      },
    };
  }
}

defs['farm-platz'] = { ...defs.farm, statt: 'farm', make: (b, lod) => defs.farm.make(b, lod, true) };

// Erst wenn am Platz gebraucht, baut das Kit die Fassung mit freier Stirnwand.
// „statt“ erhält die Zufallsfolge des ursprünglichen Hauses auch bei früherem Vorbau.
for (const [name, def] of Object.entries(defs)) {
  if (name !== 'cinema' && !HOUSES[name.split('@')[0]]?.p.terrace) continue;
  // Ein einzelnes Haus zwischen Brunneninsel und Durchblick steht auf beiden Seiten frei.
  for (const [ende, seite] of [['-platz', 'r'], ['-kai', 'l'], ['-kai-platz', 'rl']]) {
    defs[name + ende] = { ...def, statt: name, make: (b, lod) => def.make(b, lod, def.region ?? 'default', seite) };
  }
}

// Großstadt: die Stadthäuser an der Straße (stadthaus.js)
Object.assign(defs, STADTHAEUSER, HOCHHAUS_DEFS, SIEDLUNG, SIEDLUNGSHAEUSER, UFERHAEUSER);

export function createTownKit(F) {
  return makeKit(F, defs);
}

// Bauteile, die auch die Wahrzeichen benutzen
export { arch, archWin, clock, weathercock, onion, dome, slab } from './haus-bau.js';
export { REGIONS } from './haus-regionen.js';
