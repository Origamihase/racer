// Stadt-Baukasten, Teil Wahrzeichen: die Fernsehtürme (Berlin, Düsseldorf, Stuttgart, München), das Brandenburger Tor, die Münchner
// Frauenkirche, das Völkerschlachtdenkmal, der Fuldaer Dom, das Mühlenmuseum Gifhorn und das Neue Rathaus Hannover.
// Aus landmarks.js gelöst; dieselben Regeln wie dort (Kopf von landmarks.js), angemeldet mit landmark()
// (wahrzeichen-liste.js) in der Reihenfolge, in der landmarks.js die Teile lädt.
import { PAL, mix, dachart } from './citycore.js';
import { arch, archWin } from './town.js';
import { ballTree } from './parts.js';
import { TAU, chamfer, circle, loft, ngon, prism } from './wahrzeichen-formen.js';
import { landmark } from './wahrzeichen-liste.js';
import { leipzig, leipzigQuader } from './wahrzeichen-leipzig.js';
import { lancet } from './wahrzeichen-frankfurt-koeln-hamburg.js';

// =============================================================================================================
// Fernsehtürme: Berlin, Düsseldorf, Stuttgart, München (Olympiaturm)
// =============================================================================================================
const CONCRETE = 0xd8d2c6;

/** Antenne von y0 bis y1 (Radius r0 → r1), in n Ringen abwechselnd weiß und rot; Spitze mit Licht. */
export function antenna(b, y0, y1, r0, r1, n = 6, cols = [0xf0eee8, 0xd9573e]) {
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    b.F.cyl(0, y0 + (y1 - y0) * t0, 0, r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, (y1 - y0) / n, cols[i % cols.length], { seg: b.lod ? 6 : 8, top: i === n - 1 });
  }
  b.L.ball(0, y1 + 0.3, 0, Math.max(0.5, r1 * 1.4), 0xff5a4a, { ws: 6, hs: 3 });
}

landmark('rheinturm', { places: ['Düsseldorf'], slot: 'skyline', far: true, title: 'Rheinturm', strahler: 0 }, (b) => {
  const { F, G, L } = b;
  const near = !b.lod;
  const seg = near ? 18 : 10;
  b.xf([0, 0, -20], [0, 0, 0], 0.85, () => {
    F.box(0, 0, 0, 30, 6, 26, 0xe7e3da, { g: [0.9, 1] });
    const schaft = [[9.5, 0], [8.2, 20], [6, 90], [4.6, 160]];
    F.lathe(0, 0, 0, schaft, CONCRETE, { seg, top: false, g: [0.9, 1.04] });
    // Korb: Kelch, Fensterband, flaches Dach
    F.lathe(0, 158, 0, [[4.6, 0], [12.5, 12], [13, 13]], 0xe7e3da, { seg: near ? 24 : 12, top: false });
    G.lathe(0, 171, 0, [[13.05, 0], [13.05, 6]], 0x5f7891, { seg: near ? 24 : 12, top: false, licht: true });
    F.lathe(0, 177, 0, [[13, 0], [12.6, 1.2], [6, 5]], 0xe7e3da, { seg: near ? 24 : 12, bottom: true });
    F.lathe(0, 182, 0, [[4.2, 0], [3.8, 14]], CONCRETE, { seg: 12 });
    antenna(b, 196, 240, 1.8, 0.6, 4, [0xf0eee8, 0xf0eee8, 0xf0eee8, 0xd9573e]);
    // Lichtzeitpegel: senkrechte Reihe kleiner Lichter an der Schauseite des Schafts, auch von weitem zu sehen. Der Schaft ist
    // geknickt: Auf der geraden Linie vom Fuß zum Kopf hingen die Lampen bis 60 cm davor (Code-Audit 11)
    for (let i = 0; i < 39; i++) {
      const y = 42 + i * 2.8 + Math.floor(i / 13) * 4;
      const [[r0, y0], [r1, y1]] = y < 90 ? schaft.slice(1) : schaft.slice(2);
      L.disc(0, y, r0 + ((r1 - r0) * (y - y0)) / (y1 - y0) + 0.05, 0.45, i % 13 < 5 ? 0xffd98a : 0xfff4d6, { seg: near ? 6 : 4 });
    }
  });
  return { w: 30, d: 34, h: 205 };
});

landmark('fernsehturmStuttgart', { places: ['Stuttgart'], slot: 'skyline', far: true, title: 'Fernsehturm', strahler: 0 }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  b.xf([0, 0, -14], [0, 0, 0], 0.85, () => {
    // kegelförmiger Fuß, schlanker Schaft, mehrstöckiger Korb, rot-weiße Antenne
    F.lathe(0, 0, 0, [[13.5, 0], [8, 3], [5.4, 8], [4.2, 70], [3.0, 132]], CONCRETE, { seg: near ? 16 : 10, top: false, g: [0.9, 1.04] });
    F.lathe(0, 132, 0, [[3.0, 0], [7.5, 6]], 0xe7e3da, { seg: 16, top: false });
    F.lathe(0, 138, 0, [[7.5, 0], [7.5, 12]], 0xe7e3da, { seg: 16, top: false });
    for (let i = 0; i < 4; i++) G.lathe(0, 139 + i * 2.9, 0, [[7.56, 0], [7.56, 1.6]], 0x5f7891, { seg: 16, top: false, licht: true });
    F.lathe(0, 150, 0, [[8.4, 0], [8.4, 0.8], [4, 2.4], [2.2, 6]], 0xe7e3da, { seg: 16, bottom: true });
    antenna(b, 156, 216.6, 1.6, 0.5, 6);
  });
  return { w: 23, d: 25.5, h: 185 };
});

landmark('olympiaturm', { places: ['München'], slot: 'skyline', far: true, title: 'Olympiaturm', strahler: 0 }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const seg = near ? 16 : 10;
  b.xf([0, 0, 0], [0, 0, 0], 0.85, () => {
    F.box(0, 0, -15, 44, 9, 30, 0xe7e3da, { g: [0.9, 1] });
    b.at(0, 0, -42, 0, () => {
      F.lathe(0, 0, 0, [[20, 0], [8.25, 3]], 0xc3bfb6, { seg, top: false });
      F.lathe(0, 0, 0, [[8.25, 0], [7.4, 25], [6.4, 70], [5.2, 110], [4.3, 145], [4.0, 172], [3.6, 200], [3.0, 248]], CONCRETE, { seg, top: false, g: [0.9, 1.04] });
      // unterer Korb mit drei Antennenkränzen
      F.lathe(0, 146, 0, [[4.3, 0], [10.55, 6], [10.55, 20], [9, 22]], 0xe7e3da, { seg: near ? 20 : 12 });
      for (const y of [152, 160, 168]) F.cyl(0, y - 0.35, 0, 14.1, 14.1, 0.7, 0xc3bfb6, { seg: near ? 20 : 12, bottom: true });
      // oberer Korb mit Fensterband und Aussichtsdeck
      F.lathe(0, 172, 0, [[4.3, 0], [14.15, 6], [14.15, 15]], 0xe7e3da, { seg: near ? 24 : 14 });
      G.lathe(0, 181, 0, [[14.2, 0], [14.2, 5]], 0x647f98, { seg: near ? 24 : 14, top: false, licht: true });
      if (near) {
        F.torus(0, 189, 0, 14.05, 0.12, 0x7a7873, { seg: 24, tube: 3 });
        for (let i = 0; i < 12; i++) F.box(Math.sin((i * TAU) / 12) * 14.02, 187, Math.cos((i * TAU) / 12) * 14.02, 0.14, 2, 0.14, 0x7a7873, { skip: 'tb' });
      }
      F.lathe(0, 187, 0, [[6, 0], [5, 5]], 0xe7e3da, { seg: 12 });
      antenna(b, 192, 291.3, 2.2, 0.6, 7, [0xf0eee8, 0xf0eee8, 0xf0eee8, 0xf0eee8, 0xf0eee8, 0xd9573e, 0xf0eee8]);
    });
  });
  return { w: 44, d: 53, h: 248.6 };
});

// =============================================================================================================
// Berlin: Brandenburger Tor
// =============================================================================================================
/** Pferd im Profil (Blick nach +z), als dicke Scheibe: Ursprung zwischen den Hufen. */
function horse(b, x, col) {
  const prof = [[-1.3, 0], [-1.1, 0], [-0.95, 1.3], [0.7, 1.3], [0.95, 0.9], [1.6, 1.8], [1.25, 1.95], [0.95, 1.5], [1.0, 2.0], [1.55, 2.75], [1.95, 2.65], [2.05, 2.95], [1.5, 3.3], [0.9, 2.9], [0.6, 2.2], [-0.9, 2.15], [-1.5, 2.2], [-1.75, 1.4], [-1.45, 1.55], [-1.25, 1.4]];
  b.xf([x, 0, 0], [0, -Math.PI / 2, 0], 1, () => b.F.extrude(prof.map(([z, y]) => [z, y]), -0.42, 0.42, col, { crease: 0.6 }));
}

landmark('brandenburgerTor', { places: ['Berlin'], slot: 'skyline', title: 'Brandenburger Tor', strahler: 0 }, (b) => {
  const { F } = b;
  const near = !b.lod;
  const stone = 0xe6dcc8;
  const shade = 0xcfc3ab;
  const green = 0x6f9e8c;
  const d = 11;
  const W = 40;
  // Säulen: sechs vorn, sechs hinten; mittlerer Durchgang breiter
  const xs = [-17.9, -11.6, -5.3, 5.3, 11.6, 17.9];
  F.box(0, 0, -d / 2, W + 1, 1.2, d + 1, shade);
  for (const x of xs) {
    for (const z of [-0.9, -d + 0.9]) {
      F.cyl(x, 1.2, z, 0.95, 0.8, 13.2, stone, { seg: near ? 12 : 8, top: false, g: [0.88, 1.03] });
      if (near) F.box(x, 14.2, z, 2.1, 0.5, 2.1, stone);
    }
  }
  // Querwände zwischen den Durchgängen (unter den inneren Säulenpaaren)
  for (const x of xs.slice(1, 5)) F.box(x, 1.2, -d / 2, 1.5, 13.4, d - 2.6, shade);
  for (const x of [xs[0], xs[5]]) F.box(x, 1.2, -d / 2, 1.5, 13.4, d - 2.6, shade);
  // Gebälk mit Triglyphen, Attika mit Relief, Stufen der Attika
  F.box(0, 14.4, -d / 2, W + 1.2, 2.6, d + 0.8, stone, { g: [0.95, 1.02] });
  if (near) for (let i = 0; i < 24; i++) b.G.rect(-W / 2 + 0.9 + i * (W - 1.6) / 23, 14.7, 0.42, 0.55, 1.4, shade);
  F.box(0, 17, -d / 2, W + 1.6, 0.6, d + 1.2, stone);
  F.box(0, 17.6, -d / 2, 24, 3.6, d - 1, stone, { g: [0.95, 1.03] });
  F.box(0, 21.2, -d / 2, 22, 0.5, d - 1.4, stone);
  b.G.rect(0, 18.2, -0.48, 18, 2.4, shade);
  F.box(0, 17.6, -d / 2, W - 2, 1.4, d - 1.2, stone);
  // Quadriga: vier Pferde, Wagen und die Lenkerin mit Stab, in Patinagrün
  b.at(0, 21.7, -d / 2 + 1, 0, () => {
    for (const x of [-2.4, -0.8, 0.8, 2.4]) horse(b, x, green);
    F.box(0, 0, -2.2, 3.4, 1.6, 1.6, green);
    F.cyl(0, 1.6, -2.4, 0.42, 0.32, 2.6, green, { seg: 6 });
    F.ball(0, 4.5, -2.4, 0.38, green, { ws: 6, hs: 4 });
    F.cyl(0.7, 1.6, -2.2, 0.06, 0.06, 4.6, green, { seg: 4 });
    F.ball(0.7, 6.3, -2.2, 0.3, green, { ws: 6, hs: 3 });
  });
  // Seitenflügel mit kleinen Säulenhallen
  for (const s of [-1, 1]) {
    const x = s * 27;
    F.box(x, 0, -d / 2 - 1, 12, 9, d - 2, stone, { g: [0.9, 1.02] });
    F.box(x, 9, -d / 2 - 1, 12.6, 1.2, d - 1.4, stone);
    if (near) for (const dx of [-4.2, -1.4, 1.4, 4.2]) F.cyl(x + dx, 0, -0.6, 0.45, 0.4, 7.6, stone, { seg: 8, top: false });
    b.at(x, 0, -1.98, 0, () => b.G.rect(0, 0.2, 0, 4, 5.5, 0x8a7d6c));
  }
  return { w: 66, d: 12, h: 28.5 };
});

// Der Fernsehturm nach dem Tor: So steht das Tor in der vorderen Reihe an der Straße, der Turm ragt dahinter auf.
landmark('fernsehturmBerlin', { places: ['Berlin'], slot: 'skyline', far: true, title: 'Fernsehturm', strahler: 0 }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const seg = near ? 20 : 12;
  b.xf([0, 0, -30], [0, 0, 0], 0.85, () => {
    // Pavillon am Fuß: Ring mit gefaltetem Dach (Zacken)
    prism(F, circle(30, near ? 24 : 12), 0, 6, 0xe7e3da, { smooth: 0.8, top: false });
    const n = near ? 24 : 12;
    const P = [];
    const idx = [];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU;
      const a1 = ((i + 1) / n) * TAU;
      const am = (a0 + a1) / 2;
      const q = P.length / 3;
      P.push(Math.cos(a0) * 30, 6, Math.sin(a0) * 30, Math.cos(a1) * 30, 6, Math.sin(a1) * 30, Math.cos(am) * 31, 9, Math.sin(am) * 31, Math.cos(a0) * 14, 7.5, Math.sin(a0) * 14, Math.cos(a1) * 14, 7.5, Math.sin(a1) * 14);
      idx.push(q, q + 2, q + 1, q, q + 3, q + 2, q + 2, q + 3, q + 4, q + 1, q + 2, q + 4);
    }
    F.mesh(P, null, idx, 0xf2efe8);
    // (der Schaft endet erst in der Kugel: Bei 196 m stand sie einen Spalt breit in der Luft – Code-Audit 11)
    F.lathe(0, 0, 0, [[16, 0], [12, 30], [8.5, 120], [6.1, 200]], CONCRETE, { seg, top: false, g: [0.9, 1.04] });
    // Kugel: glänzend (Sonnenkreuz), Fensterband unter dem Äquator
    G.ball(0, 213, 0, 16, 0xc8ccd2, { ws: near ? 24 : 14, hs: near ? 12 : 8 });
    G.lathe(0, 206, 0, [[15.45, 0], [16.05, 3.4], [16.05, 5.2]], 0x55606e, { seg: near ? 24 : 14, top: false, licht: true });
    // (sein Boden bis an die Kugel: Es steht unten einen Meter von ihr ab. Er leuchtet nicht, sonst wäre der Turm nachts nah heller als fern)
    if (near) G.lathe(0, 206, 0, [[14.2, 0], [15.45, 0]], 0xc8ccd2, { seg: 24, top: false });
    F.lathe(0, 228, 0, [[5.6, 0], [5.2, 24]], CONCRETE, { seg: 12 });
    antenna(b, 252, 368, 2.4, 0.7, 8);
  });
  return { w: 52, d: 60, h: 313 };
});

// =============================================================================================================
// München: Frauenkirche
// =============================================================================================================
const FK_ZIEGEL = 0xd08b67;
landmark('frauenkirche', { places: ['München'], slot: 'skyline', title: 'Frauenkirche', strahler: 0, backstein: [FK_ZIEGEL] }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const brick = FK_ZIEGEL;
  const tuff = 0xeaddbf;
  const tile = 0xb8603f;
  const dome = 0x82b9a0;
  b.xf([0, 0, 0], [0, 0, 0], 0.9, () => {
    // Halle, Chor, Pultdach-Schürze und steiles Satteldach. Die Halle beginnt in voller Breite erst hinter den Türmen, nur
    // zwischen ihnen reicht sie nach vorn. (Ihre Seitenwand lief vor den Türmen entlang: Sie verdeckte deren Fenster, und das
    // Gesims der Türme schnitt quer durch das erste Fenster der Halle – Code-Audit 11)
    const [anfang, ende] = [-14, -101];
    const mitte = (anfang + ende) / 2;
    const lang = anfang - ende;
    F.box(0, 0, mitte, 40, 30, lang, brick, { g: [0.85, 1.02] });
    F.box(0, 0, mitte, 40.4, 1.2, lang + 0.4, tuff);
    F.box(0, 0, (anfang - 5) / 2, 12.6, 30, -5 - anfang, brick, { g: [0.85, 1.02], skip: 'lrk' });
    F.box(0, 0, -5.3, 11.6, 1.2, 1, tuff, { skip: 'lrk' });
    const choir = [];
    for (let i = 0; i <= 4; i++) {
      const a = Math.PI + (i / 4) * Math.PI;
      choir.push([Math.cos(a) * 20, -101 + Math.sin(a) * 8]);
    }
    prism(F, choir, 0, 30, brick, { g: [0.85, 1.02] });
    const fenster = (x) => {
      lancet(b, x, 4.5, 3.5, 22.5, 0x5e6c86);
      if (near) {
        G.rect(x, 4.5, 0.075, 0.26, 21.8, tuff);
        for (const y of [11, 18]) G.rect(x, y, 0.105, 3.5, 0.22, tuff);
      }
    };
    // Auch am runden Ende reicht das hohe Fensterband um den Chor.
    for (let i = 0; i < 4; i++) {
      const [x, z] = choir[i];
      const [x2, z2] = choir[i + 1];
      const breite = Math.hypot(x2 - x, z2 - z);
      b.at((x + x2) / 2, 0, (z + z2) / 2, Math.atan2(z2 - z, x - x2), () => {
        if (breite > 10) for (const dx of [-3.6, 3.6]) fenster(dx);
        else fenster(0);
        F.box(0, 1.35, 0.13, breite, 0.7, 0.26, tuff, { skip: 'klr' });
        F.box(0, 28, 0.16, breite, 0.65, 0.32, tuff, { skip: 'klr' });
      });
    }
    for (const s of [-1, 1]) {
      b.dach(() => F.extrude([[s * 16, 30], [s * 20.3, 30], [s * 16, 36]], ende, anfang, tile));
    }
    // Zwischen den beiden Pultdächern bis zum durchlaufenden Gesims.
    F.box(0, 30, -53, 32, 6, 96, brick, { skip: 'lrtb' });
    // Das Gesims reicht bis zum Ansatz des Satteldachs. Ein schmaleres Band
    // ließ von schräg unten einen Spalt zwischen der Traufe und der Halle.
    F.box(0, 36, -53, 35, 1, 96, tuff);
    // Im Westen fällt das Dach zwischen den Türmen zum großen Fenster ab.
    // 1,60 m Steigung pro Meter, wie das Satteldach. Die unteren Streifen
    // führen von den Wänden bis zur Traufe, so wie am Chor.
    b.gable(0, 37, -61.8, 35, 78.4, 28, tile, { axis: 'z', oe: 1, og: 0.1, ridge: near, giebel: brick });
    const first = [0, 65.07, -22.5];
    const traufe = [[-18.5, 35.47, -22.5], [-18.5, 35.47, -4], [18.5, 35.47, -4], [18.5, 35.47, -22.5]];
    const kante = [[-17.5, 37.07, -22.5], [-17.5, 37.07, -5], [17.5, 37.07, -5], [17.5, 37.07, -22.5]];
    b.dach(() => {
      for (let i = 0; i < 3; i++) {
        F.quad(traufe[i], traufe[i + 1], kante[i + 1], kante[i], tile, { beide: true });
        F.tri(kante[i], kante[i + 1], first, tile, { beide: true });
      }
    }, dachart(tile));
    // Der Dachabschluss folgt den vier Seiten des Chors und schließt am First an.
    const reihe = (x, y, d) => choir.map(([u, v]) => [u * x / 20, y, -101 + (v + 101) * d / 8]);
    const saum = reihe(20.3, 30, 8.3), oben = reihe(16, 36, 7.6);
    // Der obere Rand folgt dem Dachquerschnitt. Vom First aus gemessen
    // liegt die Wand bei 17,5 m, die Außenkante der Ziegel bei 18,5 m.
    const tiefe = 8.7 * 17.5 / 18.5;
    const unten = reihe(17.5, 36, tiefe), rand = reihe(17.5, 37.07, tiefe);
    const dach = reihe(18.5, 35.47, 8.7);
    for (let i = 0; i < 4; i++) {
      b.dach(() => F.quad(saum[i], oben[i], oben[i + 1], saum[i + 1], tile, { beide: true }));
      F.quad(oben[i], unten[i], unten[i + 1], oben[i + 1], tuff);
      F.quad(unten[i], rand[i], rand[i + 1], unten[i + 1], tuff);
      // Die Traufe hat mit dem Gesims eine gemeinsame Kante. Sonst
      // endet die Wand mitten in der Dachfläche und flimmert von oben.
      b.dach(() => {
        F.quad(dach[i], rand[i], rand[i + 1], dach[i + 1], tile, { beide: true });
        F.tri(rand[i], [0, 65.07, -101], rand[i + 1], tile, { beide: true });
      }, dachart(tile));
    }
    // Das Portal liegt vor dem hellen Sockel, darüber das hohe Westfenster.
    b.at(0, 0, -5, 0, () => {
      b.at(0, 0, 0.24, 0, () => {
        lancet(b, 0, 0.12, 4.6, 10.1, 0x5b4036);
        if (near) G.rect(0, 0.15, 0.07, 0.22, 8.6, tuff);
      });
      lancet(b, 0, 14, 5.2, 16, 0x5e6c86);
      for (const y of [12, 31]) F.box(0, y, 0.15, 11.6, 0.62, 0.3, tuff, { skip: 'k' });
      if (near) for (const x of [-1.25, 0, 1.25]) G.rect(x, 14, 0.09, 0.2, x ? 13 : 15, tuff);
    });
    // Fenster der Halle und Strebepfeiler auf beiden Seiten im gleichen Abstand, das vorderste Joch gehört dem Turm.
    for (const s of [-1, 1]) {
      b.at(s * 20, 0, -53, (s * Math.PI) / 2, () => {
        for (let z = -30; z <= 40; z += 10) fenster(s * z);
        for (let z = -35; z <= 45; z += 10) F.box(s * z, 0, 0.4, 1.4, 28, 0.8, brick, { skip: 'kb' });
        F.box(s * (-53 - mitte), 28.1, 0.16, lang, 0.65, 0.32, tuff, { skip: 'k' });
      });
    }
    // Türme: Stumpf mit Gesimsbändern, Lanzetten oben, Rundbogenreihe, niedrige grüne Hauben mit Kugel
    for (const s of [-1, 1]) {
      const x = s * 12.75;
      loft(F, [[chamfer(14.5, 14.5, 0.5, x, -7.25), 0], [chamfer(12.5, 12.5, 0.5, x, -7.25), 70]], brick, { g: [0.85, 1.04] });
      for (const y of [12, 27, 42, 55]) {
        const w = 14.5 - (2 * y) / 70 + 0.5;
        F.box(x, y, -7.25, w, 0.7, w, tuff);
      }
      F.box(x, 69.3, -7.25, 13.4, 0.9, 13.4, tuff);
      // Halbbreite des Turms in der Höhe y (verjüngt sich von 7,25 auf 6,25 m)
      // (5 cm davor: Bei 3 cm lag die Unterkante der hohen Fenster genau in der schrägen Wand)
      const half = (y) => 7.25 - y / 70 + 0.05;
      for (const ry of [0, Math.PI / 2, -Math.PI / 2]) {
        b.at(x, 0, -7.25, ry, () => {
          const frei = ry === 0 || Math.sign(ry) === s; // (auf der Innenseite steht unten die Halle davor)
          for (const [y, w, h] of frei ? [[57, 2.2, 9.5], [16, 0.7, 4], [31, 0.7, 4]] : [[57, 2.2, 9.5]]) b.at(0, 0, half(y + h / 2), 0, () => lancet(b, 0, y, w, h, 0x5e6c86));
          if (frei) {
            b.at(0, 0, half(45.5), 0, () => {
              G.disc(0, 48, 0.01, 2.78, tuff, { seg: near ? 16 : 10 });
              goldDial(b, 0, 48, 2.45, 0x37302d, tuff);
            });
          } else b.at(0, 0, half(48), 0, () => lancet(b, 0, 44, 1.6, 8, 0x5e6c86));
        });
      }
      // Unter jeder Haube liegt ein Kranz aus kleinen Rundbögen.
      const seg = near ? 16 : 10;
      F.cyl(x, 70.2, -7.25, 6.22, 6.22, 5, brick, { seg });
      F.cyl(x, 75.2, -7.25, 6.58, 6.58, 0.5, tuff, { seg });
      if (near) for (let k = -5; k < 5; k++) {
        const a = (k + 0.5) * TAU / seg;
        const r = 6.22 * Math.cos(Math.PI / seg);
        b.at(x + Math.sin(a) * r, 0, -7.25 + Math.cos(a) * r, a, () => {
          G.extrude(arch(0, 1.25, 70.8, 3.65, 3), 0, 0.03, 0x493932, { caps: 'f', sides: false });
        });
      }
      const prof = [[6.5, 0], [7.3, 2.8], [7.45, 5.2], [6.3, 9.6], [3.9, 12.8], [0.44, 14]];
      F.kuppel(x, 75.7, -7.25, prof, dome, { seg, g: [0.92, 1.06] });
      // Eine durchgehende Rippe je Bogen. Einzelne Stäbe überlappten sich an den Knicken.
      if (near) for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        const rippe = prof.map(([r, y]) => [
          ngon(4, 0.2, a, 0, 0, x + Math.cos(a) * (r + 0.08), -7.25 + Math.sin(a) * (r + 0.08)), 75.76 + y,
        ]);
        loft(F, rippe, 0x5f9a84);
      }
      F.cyl(x, 89.7, -7.25, 0.24, 0.16, 1.52, 0x5f9a84, { seg: 6 });
      F.ball(x, 91.8, -7.25, 0.8, 0xf1cb62, { ws: 8, hs: 4 });
    }
  });
  return { w: 37.5, d: 100, h: 83.4 };
});

// =============================================================================================================
// Leipzig. Die Anmeldung bleibt an ihrem Platz in der Reihenfolge der Wahrzeichen.
landmark('voelkerschlachtdenkmal', { places: ['Leipzig'], slot: 'skyline', title: 'Völkerschlachtdenkmal', strahler: 0, quader: leipzigQuader }, leipzig);

// =============================================================================================================
// Fulda: Dom St. Salvator (Dientzenhofer, 1704–1712), zwei schlanke Türme mit doppelten Schweifhauben
// =============================================================================================================
const FULDA = { stone: 0xc4987a, light: 0xe2cdb5, roof: 0x564d50, gold: 0xe6bd4e, door: 0x4a3b33, pane: 0x4e5868, deep: 0x3b3436 };

/** Rundbogenfenster ohne Tiefe (Scheibe und flacher Rahmen, G) für Wände, die man nur von weitem sieht. */
export function flatArch(b, x, y, w, h, frame, pane, fw = 0.28) {
  const n = b.lod ? 5 : 8;
  const inner = arch(x, w, y, h, n);
  b.G.extrude(inner, 0.02, 0.03, pane, { caps: 'f', sides: false, g: [1.1, 0.75] });
  if (frame != null) b.G.extrude(arch(x, w + 2 * fw, y - fw, h + 2 * fw, n), 0.04, 0.05, frame, { caps: 'f', holes: [inner], sides: false });
}

/** Goldenes Zifferblatt (Radius r) mit dunklen Zeigern in der Wandebene. */
export function goldDial(b, x, y, r, gold, ink) {
  const { G } = b;
  G.disc(x, y, 0.04, r, gold, { seg: b.lod ? 10 : 16 });
  if (b.lod) return;
  const hand = (a, len, t, z) => G.quad([x - Math.cos(a) * t, y + Math.sin(a) * t, z], [x + Math.cos(a) * t, y - Math.sin(a) * t, z], [x + Math.sin(a) * len, y + Math.cos(a) * len, z], [x + Math.sin(a) * len, y + Math.cos(a) * len, z], ink);
  hand(-Math.PI / 3, r * 0.55, r * 0.09, 0.07);
  hand(Math.PI / 3, r * 0.8, r * 0.07, 0.08);
}

/**
 * Barocke Turmhaube über (x, y, z) wie am Fuldaer Dom: Schweifkuppel, offene Laterne, zweite kleinere Schweifkuppel
 * mit Laterne, Nadel, goldener Knauf und Kreuz, zusammen 22 m · s hoch. Achteckig wie die echten Hauben.
 */
export function baroqueHelm(b, x, y, z, s, c) {
  const { F } = b;
  const near = !b.lod;
  const P = (pts) => pts.map(([r, h]) => [r * s, h * s]);
  const oct = { seg: 8, a0: Math.PI / 8, bottom: true, g: [0.9, 1.1] };
  F.kuppel(x, y, z, P([[4.6, 0], [5.0, 0.9], [4.85, 1.9], [4.15, 2.9], [3.0, 4.0], [2.2, 4.8]]), c.roof, oct);
  // offene Laterne: dunkler Kern, helle Pfosten (fern ein heller Ring)
  if (near) {
    F.cyl(x, y + 4.8 * s, z, 1.4 * s, 1.4 * s, 2.5 * s, c.deep, { seg: 8, top: false });
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU;
      F.box(x + Math.sin(a) * 1.85 * s, y + 4.8 * s, z + Math.cos(a) * 1.85 * s, 0.42 * s, 2.5 * s, 0.42 * s, c.light, { skip: 'b' });
    }
  } else F.cyl(x, y + 4.8 * s, z, 1.9 * s, 1.9 * s, 2.5 * s, mix(c.light, c.deep, 0.45), { seg: 6, top: false });
  F.kuppel(x, y + 7.3 * s, z, P([[2.5, 0], [2.85, 0.7], [2.7, 1.6], [2.1, 2.6], [1.3, 3.6], [1.0, 4.5]]), c.roof, oct);
  // kleine Laterne mit hellem Band, Nadel, Knauf und Kreuz
  F.cyl(x, y + 11.8 * s, z, 0.95 * s, 0.9 * s, 2.5 * s, c.roof, { seg: near ? 8 : 6, top: false });
  if (near) F.cyl(x, y + 12.4 * s, z, 0.99 * s, 0.97 * s, 1.0 * s, c.light, { seg: 8, top: false });
  F.kuppel(x, y + 14.3 * s, z, P([[0.92, 0], [0.6, 0.5], [0.36, 3.0], [0.2, 3.5]]), c.roof, { seg: near ? 8 : 5 });
  F.ball(x, y + 18.3 * s, z, 0.8 * s, c.gold, { ws: near ? 8 : 6, hs: near ? 5 : 3 });
  F.box(x, y + 19.0 * s, z, 0.24 * s, 3.3 * s, 0.24 * s, c.gold);
  F.box(x, y + 21.0 * s, z, 1.5 * s, 0.24 * s, 0.18 * s, c.gold);
}

/** Fulda, Nord- und Südseite nach den Fotos in plan/ORTE.md. Unter dem Pultdach wechseln sich hohe und halbrunde
 * Fenster ab. An den Stirnseiten des Querhauses stehen die Halbkreise übereinander. */
function domSeite(b, s) {
  const { F, G } = b;
  const D = FULDA;
  // Im Fernmodell bleiben die Gliederung und die Farben erhalten.
  const band = (x, y, w, h, tiefe) => {
    if (b.lod) G.rect(x, y, 0.052 + 0.18 * tiefe, w, h, D.light);
    else F.box(x, y, tiefe / 2, w, h, tiefe, D.light, { skip: y === 0 ? 'kb' : 'k' });
  };
  const bogen = (x, y, w, h) => {
    flatArch(b, x, y, w, h, b.lod ? null : D.light, D.pane, 0.19);
    if (!b.lod) {
      // Die senkrechten Sprossen folgen dem Rundbogen.
      for (const i of [-1, 0, 1]) G.rect(x + i * w / 4, y, 0.067, 0.095, h - Math.abs(i) * w * 0.075, D.deep);
      G.rect(x, y + h * 0.38, 0.082, w * 0.94, 0.11, D.deep);
    }
  };
  const winkel = s * Math.PI / 2;
  b.at(s * 16, 0, -24.9, winkel, () => {
    F.box(0, 0, 3.9, 26.2, 10.7, 7.8, D.stone, { skip: 'kb', g: [0.85, 1.02] });
    // Die Oberkante des Gesimses und der schräge Abschluss der Stirnwand
    // reichen in die Dachplatte hinein. Auf der Dachhaut würden sie flimmern.
    b.at(0, 0, 0, -Math.PI / 2, () => {
      const platte = [[-0.05, 15.47], [8.38, 10.94], [8.38, 11.1], [-0.05, 15.63]];
      b.dach(() => F.extrude(platte, -13.15, 13.15, D.roof), dachart(D.roof));
    });
    F.box(0, 10.55, 4.12, 26.2, 0.55, 8.24, D.light, { skip: 'k' });
    // Das Dach reicht über die Kuppelkapellen hinaus. Das Dreieck darunter schließt die Stirnseite.
    const stirn = -s * 13.1;
    F.tri([stirn, 11.1, 0], [stirn, 15.52, 0], [stirn, 11.1, 8.23], D.stone, { beide: true });
    b.at(0, 0, 7.8, 0, () => {
      band(0, 0, 26.2, 0.82, 0.35);
      for (const x of [-12.65, -5.3, 0.5, 7.3, 12.65]) {
        band(s * x, 0.82, 0.72, 9.23, 0.22);
        if (!b.lod) band(s * x, 9.6, 1.06, 0.6, 0.32);
      }
      for (const x of [-8.98, 3.9]) bogen(s * x, 5.3, 5.35, 3.1);
      for (const x of [-2.4, 10]) flatArch(b, s * x, 2.6, 2.35, 5.75, D.light, D.pane);
    });
    for (const x of [-9.75, -3.25, 3.25, 9.75]) flatArch(b, x, 15.75, 2.55, 4.55, b.lod ? null : D.light, D.pane, 0.2);
    for (const x of [-12.55, -6.5, 0, 6.5, 12.55]) band(x, 15.34, 0.84, 5.96, 0.21);
  });
  b.at(s * 26, 0, -50, winkel, () => {
    band(0, 0, 24, 0.85, 0.34);
    band(0, 10.45, 24, 0.58, 0.38);
    for (const x of [-11.2, -5.85, 5.85, 11.2]) {
      band(x, 0.85, 1.15, 9.6, 0.25);
      band(x, 11.03, 1.15, 10.27, 0.25);
    }
    bogen(0, 4.65, 8.35, 4.66);
    bogen(0, 14.2, 8.35, 4.46);
  });
  b.at(s * 16, 0, -68.5, winkel, () => {
    band(0, 0, 13, 0.86, 0.35);
    band(0, 10.42, 13, 0.61, 0.36);
    for (const x of [-5.48, 5.48]) {
      band(x, 0.86, 0.86, 9.56, 0.21);
      band(x, 11.03, 0.86, 10.27, 0.21);
    }
    flatArch(b, 0, 12.9, 2.8, 6.8, D.light, D.pane);
    flatArch(b, 0, 3, 2.2, 3.8, b.lod ? null : D.light, D.pane);
  });
  b.at(s * 9, 0, -87, winkel, () => {
    band(0, 0, 24, 0.86, 0.35);
    for (const x of [-7.8, 0, 7.8]) {
      flatArch(b, x, 7, 2.6, 8, D.light, D.pane);
      if (!b.lod) band(x, 6.46, 3.42, 0.36, 0.24);
    }
    for (const x of [-11.4, -3.9, 3.9, 11.4]) band(x, 0.86, 0.86, 18.44, 0.21);
  });
}

landmark('fuldaerDom', { places: ['Fulda'], slot: 'square', title: 'Dom St. Salvator', strahler: 0, quader: [FULDA.stone] }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const D = FULDA;
  const zf = -0.8; // Wandebene der Front; Gesimse, Säulen und Giebel stehen bis z = 0 vor
  b.xf([0, 0, 0], [0, 0, 0], 0.9, () => {
    // --- Langhaus, Querhaus und Chor nach hinten, dunkle Dächer, helle Traufgesimse --------------------------------
    F.box(0, 0, -40.6, 32, 22, 68.8, D.stone, { skip: 'f', g: [0.84, 1.02] });
    F.box(0, 21.05, -40.625, 32.8, 0.7, 69.25, D.light, { skip: 'f' }); // (endet in der Dachplatte, höher lag es als Streifen auf dem Dach)
    // Beide Giebel sitzen bündig auf der Wand, der Ortgang ragt über sie hinaus.
    b.gable(0, 22, -40.5, 32, 69, 11, D.roof, { axis: 'z', oe: 0.5, og: 0.1, ridge: near, giebel: D.stone });
    F.box(0, 0, -50, 52, 22, 24, D.stone, { g: [0.84, 1.02] });
    F.box(0, 21.3, -50, 52.8, 0.7, 24.8, D.light, { skip: 'b' });
    b.hip(0, 22, -50, 52, 24, 9, D.roof, { oe: 0.5 });
    F.box(0, 0, -87, 18, 20, 24, D.stone, { skip: 'f', g: [0.84, 1.02] });
    F.box(0, 19.3, -87, 18.8, 0.7, 24.8, D.light, { skip: 'b' });
    b.hip(0, 20, -87, 18, 24, 7, D.roof, { oe: 0.5 });
    for (const s of [-1, 1]) domSeite(b, s);

    // --- Front: Block zwischen den Kapellen mit Portal, großem Fenster und Giebel -----------------------------------
    F.box(0, 0, zf - 2.7, 32, 21, 5.4, D.stone, { g: [0.84, 1.02] });
    F.box(0, 11.4, zf - 2.4, 33, 0.8, 6.0, D.light);
    F.box(0, 20.5, zf - 2.4, 33.2, 0.9, 6.0, D.light);
    F.box(0, 0, zf - 2.4, 31.4, 0.9, 6.0, D.light, { skip: 'b' });
    F.box(0, 21, zf - 2.7, 12.5, 6, 5.4, D.stone, { g: [0.95, 1.02] });
    F.box(0, 26.6, zf - 2.5, 13.3, 0.7, 5.6, D.light);
    F.extrude([[-6.25, 27.3], [6.25, 27.3], [0, 33.5]], zf - 5.4, zf, D.stone, { crease: 2 });
    for (const sx of [-1, 1]) F.rod([sx * 6.7, 27.1, zf + 0.25], [0, 33.9, zf + 0.25], 0.34, D.light, { seg: 4 });
    // Segnende Figur auf dem Giebel (schlicht, hell)
    F.cyl(0, 33.2, zf - 0.3, 0.45, 0.32, 2.3, D.light, { seg: near ? 6 : 4, bottom: true });
    F.ball(0, 35.8, zf - 0.3, 0.36, D.light, { ws: 6, hs: 4 });
    b.at(0, 0, zf, 0, () => {
      G.disc(0, 29.7, 0.04, 1.0, D.pane, { seg: near ? 12 : 8 });
      // Portal zwischen vier Säulen, mit geradem Sturz und dem Wappen darüber.
      G.rect(0, 0.9, 0.03, 3.24, 5.26, D.door);
      for (const x of [-1.77, 1.77]) G.rect(x, 0.9, 0.09, 0.3, 5.26, D.light);
      G.rect(0, 6.16, 0.1, 4.12, 0.37, D.light);
      if (near) {
        G.rect(0, 0.9, 0.06, 0.1, 5.26, D.deep);
        G.disc(0, 7.83, 0.03, 1.2, D.light, { seg: 10 });
        G.disc(0, 7.83, 0.05, 0.87, D.stone, { seg: 8 });
      }
      for (const x of [-4.5, -2.8, 2.8, 4.5]) F.cyl(x, 0.9, 0.2, 0.5, 0.46, 8.3, D.light, { seg: near ? 8 : 5, top: false });
      F.box(0, 9.2, 0.0, 11.6, 1.0, 1.2, D.light);
      const R = 8.75;
      const yc = 10.2 + 2.2 - R;
      const t0 = Math.acos(5.8 / R);
      const seg = [[-5.8, 10.2]];
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI - t0 - ((Math.PI - 2 * t0) * i) / 8;
        seg.push([Math.cos(a) * R, yc + Math.sin(a) * R]);
      }
      F.extrude(seg, -0.4, 0.55, D.light, { crease: 2 });
      // In den Nischen stehen Figuren auf Sockeln, oben neben dem Fenster,
      // unten unter den Türmen. Am Hals schließt das Gewand direkt an.
      const figur = (x, y, h) => b.organisch(() => F.lathe(x, y, 0.29,
        [[0.45, 0], [0.39, h - 0.8], [0.17, h - 0.52], [0.3, h - 0.23], [0.19, h]],
        D.light, { seg: 4, g: [0.86, 1.06] }));
      archWin(b, 0, 13.4, 4.4, 6.6, { frame: D.light, pane: D.pane, fw: 0.3 });
      if (near) {
        for (const x of [-3.7, 3.7]) {
          F.box(x, 12.9, 0.3, 1.3, 0.5, 0.8, D.light);
          figur(x, 13.4, 3.74);
        }
      }
      // Seitentür und Rundfenster zwischen Nische und Kuppelkapelle.
      for (const x of [-13.55, 13.55]) {
        G.rect(x, 0.9, 0.04, 1.62, 3.35, D.door);
        G.disc(x, 7.1, 0.04, 0.84, D.pane, { seg: near ? 12 : 8 });
        if (near) {
          G.rect(x, 4.25, 0.05, 2.12, 0.22, D.stone);
          G.rect(x, 0.9, 0.065, 0.09, 3.35, D.deep);
        }
      }
      // Vorlagen am Portal und an den Turmkanten, auch aus der Ferne erkennbar.
      const pilaster = (x, y, h, w) => {
        if (near) F.box(x, y, 0.12, w, h, 0.24, D.light, { skip: 'b' });
        else G.rect(x, y, 0.09, w, h, D.light);
      };
      for (const x of [-15.5, -6.6, 6.6, 15.5]) {
        pilaster(x, 0.9, 10.5, 0.9);
        pilaster(x, 12.2, 8.3, 0.9);
      }
      for (const s of [-1, 1]) {
        pilaster(s * 5.5, 21.4, 5.2, 0.9);
        pilaster(s * 13.85, 21.4, 5.1, 0.76);
        pilaster(s * 13.85, 27.1, 8.5, 0.76);
      }
      for (const x of [-10.4, 10.4]) {
        flatArch(b, x, 3.4, 2.3, 4.8, D.light, D.deep);
        if (near) {
          F.box(x, 3.12, 0.35, 1.77, 0.47, 0.78, D.light, { skip: 'k' });
          figur(x, 3.59, 3.65);
        }
        // Je drei dunkle Öffnungen direkt im Sandstein, ohne vorspringende Rahmen.
        for (const y of [13.2, 15.95, 18.7]) G.rect(x, y, 0.08, 0.8, 0.9, D.deep);
      }
    });

    // --- Türme: drei Geschosse über dem Block, das oberste mit gebrochenen Ecken, darauf die Hauben -----------------
    for (const s of [-1, 1]) {
      const tx = s * 10.4;
      const tz = zf - 4.15;
      F.box(tx, 21, tz, 8.3, 15, 8.3, D.stone, { g: [0.88, 1.02] });
      prism(F, chamfer(8.3, 8.3, 1.2, tx, tz), 36, 42.7, D.stone, { g: [0.9, 1.04] });
      F.box(tx, 26.5, tz, 9.0, 0.6, 9.0, D.light);
      F.box(tx, 35.6, tz, 9.1, 0.7, 9.1, D.light);
      prism(F, chamfer(9.4, 9.4, 1.5, tx, tz), 42.2, 42.75, D.light, { bottom: true });
      b.at(tx, 0, zf, 0, () => b.sides(8.3, 8.3, (w, side) => {
        const inner = (side === 'r' && s < 0) || (side === 'l' && s > 0);
        if (side === 'k') return;
        if (!inner) flatArch(b, 0, 22.0, 1.9, 3.6, D.light, D.pane);
        if (side === 'f') goldDial(b, 0, 31.2, 1.15, D.gold, D.deep);
        else flatArch(b, 0, 28.6, 1.9, 4.2, D.light, D.pane);
        flatArch(b, 0, 37.1, 2.0, 4.2, D.light, D.deep, 0.22);
      }));
      baroqueHelm(b, tx, 42.75, tz, 1, D);
    }

    // --- Vierungskuppel: Tambour mit Fenstern, dunkle Schweifkuppel, Laterne -------------------------------------
    const dz = -50;
    const ds = near ? 16 : 10;
    F.cyl(0, 24, dz, 8.6, 8.6, 10, D.stone, { seg: ds, top: false, g: [0.9, 1.04] });
    F.cyl(0, 33.6, dz, 9.2, 9.2, 0.8, D.light, { seg: ds, bottom: true });
    F.kuppel(0, 34.4, dz, [[9.0, 0], [8.8, 2.2], [7.9, 4.4], [6.2, 6.4], [4.0, 7.8], [2.3, 8.4]], D.roof, { seg: ds, g: [0.88, 1.08] });
    F.cyl(0, 42.8, dz, 2.0, 1.9, 3.4, D.light, { seg: near ? 8 : 6, top: false });
    F.kuppel(0, 46.2, dz, [[2.4, 0], [2.0, 0.9], [0.9, 2.0], [0.25, 3.2]], D.roof, { seg: near ? 8 : 6, bottom: true });
    F.ball(0, 49.9, dz, 0.55, D.gold, { ws: 6, hs: 4 });
    F.box(0, 50.3, dz, 0.2, 2.2, 0.2, D.gold);
    F.box(0, 51.7, dz, 1.0, 0.2, 0.15, D.gold);
    if (near) {
      for (let i = 0; i < 8; i++) {
        const a = ((2 * i + 0.5) / 16) * TAU;
        b.at(Math.sin(a) * 8.47, 0, dz + Math.cos(a) * 8.47, a, () => flatArch(b, 0, 26.4, 1.8, 4.6, null, D.pane));
      }
    }

    // --- Kuppelkapellen links und rechts der Front --------------------------------------------------------------
    for (const s of [-1, 1]) {
      const cx = s * 21.5;
      const cz = zf - 5.5;
      F.box(cx, 0, cz, 11, 11.6, 11, D.stone, { g: [0.84, 1.02] });
      F.box(cx, 11.3, cz, 11.8, 0.8, 11.8, D.light);
      F.box(cx, 0, cz, 11.6, 0.9, 11.6, D.light, { skip: 'b' });
      F.cyl(cx, 12.1, cz, 4.3, 4.3, 1.6, D.stone, { seg: near ? 12 : 8, top: false });
      F.kuppel(cx, 13.7, cz, [[4.75, 0], [4.6, 1.5], [4.0, 2.9], [2.9, 4.0], [1.4, 4.7], [0.8, 4.8]], D.roof, { seg: near ? 12 : 8, g: [0.88, 1.06], bottom: true });
      F.cyl(cx, 18.4, cz, 0.85, 0.8, 1.4, D.light, { seg: 6, top: false });
      F.kuppel(cx, 19.8, cz, [[1.05, 0], [0.8, 0.6], [0.2, 1.4]], D.roof, { seg: 6, bottom: true });
      F.ball(cx, 21.4, cz, 0.3, D.gold, { ws: 6, hs: 3 });
      F.box(cx, 21.6, cz, 0.14, 1.3, 0.14, D.gold);
      F.box(cx, 22.4, cz, 0.7, 0.14, 0.1, D.gold);
      const kapelle = () => {
        flatArch(b, 0, 3.8, 2.4, 5, D.light, D.pane);
        for (const x of [-3.6, 3.6]) {
          if (near) F.box(x, 0.9, 0.12, 0.85, 10.4, 0.24, D.light, { skip: 'b' });
          else G.rect(x, 0.9, 0.09, 0.85, 10.4, D.light);
        }
      };
      b.at(cx, 0, zf, 0, kapelle);
      b.at(cx + s * 5.5, 0, cz, (s * Math.PI) / 2, kapelle);
    }
  });
  return { w: 48.6, d: 89.6, h: 58.5 };
});

// =============================================================================================================
// Gifhorn: Mühlenmuseum – Galerieholländer nach research/landmarks/stil-backstein (Braaker Mühle), dazu eine
// Bockwindmühle und der Mühlenteich. Die Flügelkreuze drehen sich (spins).
// =============================================================================================================
const MILL = {
  brick: 0xb65c42, plinth: 0xa6a09a, zinc: 0x9c9a94, zincDark: 0x7e7c78, cap: 0x8c9496, cream: 0xe6dcc4,
  sail: 0xe9e4d6, stock: 0x5a4a3c, red: 0xc0623f, door: 0x5a3a2a, frame: 0xf3ecdd, pane: 0x5e7a8c,
  plank: 0x8a6a4c, plankDark: 0x6e5440, roof: 0x7a5a48, path: 0xd9c9a8,
};
export const OCT = Math.cos(Math.PI / 8);

/**
 * Etwas auf eine Seite eines achteckigen, sich verjüngenden Körpers setzen: Achse (x, z), Seite in Richtung a,
 * Umkreisradius r0 bei y0 bis r1 bei y1. fn zeichnet in der Wandebene (z = 0, x quer, y ab y0 an der Wand entlang).
 */
function onOctFace(b, x, z, a, r0, r1, y0, y1, fn) {
  const tilt = -Math.atan(((r0 - r1) * OCT) / (y1 - y0));
  b.at(x + Math.sin(a) * r0 * OCT, y0, z + Math.cos(a) * r0 * OCT, a, () => b.xf([0, 0, 0], [tilt, 0, 0], 1, fn));
}

/** Galerieholländer um die Achse (x, z): Sockel, Galerie, Achtkant, Kappe mit Windrose (Flügel: millSails). */
export function galleryMill(b, x, z) {
  const { F, G } = b;
  const near = !b.lod;
  const M = MILL;
  const oct = { seg: 8, a0: Math.PI / 8 };
  // 1) Backsteinsockel mit acht ebenen Seiten, Steinsockel und hellem Band, Tür und zwei kleine Fenster
  F.lathe(x, 0, z, [[4.6, 0], [4.2, 4.4]], M.brick, { ...oct, facet: true, top: false, g: [0.82, 1.02] });
  F.lathe(x, 0, z, [[4.75, 0], [4.72, 0.4], [4.5, 0.42]], M.plinth, { ...oct, facet: true, top: false });
  F.lathe(x, 2.74, z, [[4.42, 0], [4.4, 0.18]], M.cream, { ...oct, facet: true, top: false }); // zwischen der Tür und den Fenstern
  onOctFace(b, x, z, 0, 4.6, 4.2, 0, 4.4, () => {
    G.extrude(arch(0, 1.3, 0.4, 2.3, near ? 8 : 5), 0.02, 0.04, M.door, { caps: 'f', sides: false });
  });
  for (let i = 0; i < 2; i++) F.box(x, 0, z + 4.52 + i * 0.34, 1.7, 0.42 - i * 0.21, 0.36, M.plinth, { skip: 'b' }); // zwei Stufen bis zur Schwelle
  for (const a of [Math.PI / 4, -Math.PI / 4, (3 * Math.PI) / 4]) {
    onOctFace(b, x, z, a, 4.6, 4.2, 0, 4.4, () => {
      G.rect(0, 2.95, 0.03, 0.9, 1.2, M.frame);
      G.rect(0, 3.05, 0.05, 0.7, 1.0, M.pane, { licht: b.brennt(a, 3) });
    });
  }
  // 2) Galerie: Boden als Ring, Pfosten, Handlauf, Streben
  F.lathe(x, 4.4, z, [[3.5, 0], [5.9, 0], [5.9, 0.3], [3.5, 0.3]], M.cream, { seg: near ? 16 : 8, crease: 0.3, top: false });
  if (near) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      F.box(x + Math.sin(a) * 5.75, 4.7, z + Math.cos(a) * 5.75, 0.12, 0.95, 0.12, M.cream, { skip: 'b' });
    }
    F.torus(x, 5.62, z, 5.75, 0.08, M.cream, { seg: 16, tube: 4 });
    F.torus(x, 5.15, z, 5.75, 0.04, M.cream, { seg: 16, tube: 3 });
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU;
      F.rod([x + Math.sin(a) * 4.25, 3.1, z + Math.cos(a) * 4.25], [x + Math.sin(a) * 5.5, 4.42, z + Math.cos(a) * 5.5], 0.08, M.stock, { seg: 4 });
    }
  } else F.lathe(x, 4.7, z, [[5.8, 0], [5.8, 0.9]], mix(M.cream, M.zinc, 0.35), { seg: 8, top: false });
  // 3) Achtkant mit leichtem Bauch, Blechnähte als dunklere Kanten, kleine Fenster abwechselnd
  const bauch = [[3.9, 0], [3.78, 3], [3.42, 6.5], [2.7, 9.5]];
  F.lathe(x, 4.7, z, bauch, M.zinc, { ...oct, top: false, g: [0.88, 1.06] });
  const wins = [[7.0, 0], [9.5, Math.PI / 2], [12.0, Math.PI / 4], [9.5, -Math.PI / 2], [7.0, Math.PI]];
  for (const [y, a] of wins) {
    if (!near && y > 8) continue;
    // Jedes Fenster sitzt auf dem Stück der Wand, in dem es liegt: Auf der geraden Linie vom Fuß zur Kappe steckte es im
    // Bauch der Mühle, und man sah keines (Code-Audit 11)
    const i = bauch.findIndex(([, h], n) => n && y + 0.35 - 4.7 < h);
    const [[r0, h0], [r1, h1]] = [bauch[i - 1], bauch[i]];
    onOctFace(b, x, z, a, r0, r1, 4.7 + h0, 4.7 + h1, () => {
      G.rect(0, y - 4.7 - h0 - 0.08, 0.03, 0.66, 0.86, M.frame);
      G.rect(0, y - 4.7 - h0, 0.05, 0.5, 0.7, M.pane, { licht: b.brennt(a, y) });
    });
  }
  // 4) Krühring und Kappe (halbes Ellipsoid), Windrose hinten
  F.cyl(x, 14.2, z, 2.95, 2.95, 0.4, M.zincDark, { seg: near ? 12 : 8, bottom: true });
  F.ball(x, 14.6, z, 1, M.cap, { lat: [0, Math.PI / 2], ws: near ? 14 : 8, hs: near ? 5 : 3, sx: 2.2, sz: 3.0, sy: 4.4, g: [0.9, 1.08] });
  F.rod([x, 15.4, z - 2.4], [x, 15.6, z - 4.6], 0.15, M.stock, { seg: 4 });
  F.rod([x, 14.3, z - 2.6], [x, 15.5, z - 4.4], 0.1, M.stock, { seg: 4 });
  const nb = near ? 8 : 4;
  for (let i = 0; i < nb; i++) {
    b.xf([x, 15.6, z - 4.6], [(i / nb) * TAU, 0, 0], 1, () => F.box(0, 0.3, 0, 0.06, 1.45, 0.5, M.red));
  }
  F.ball(x, 15.6, z - 4.6, 0.25, M.stock, { ws: 6, hs: 3 });
}

/** Flügelkreuz um die Nabe (Ursprung, Ebene z = 0): vier Ruten mit Jalousieflügeln, Radius r. */
export function millSails(b, r = 10, o = {}) {
  const { F, G } = b;
  const near = !b.lod;
  const M = MILL;
  b.xf([0, 0, -0.7], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 0.45, 0.42, 0.75, M.stock, { seg: near ? 8 : 6 }));
  const pw = o.panel ?? 2.0;
  const p0 = r * 0.32;
  for (let k = 0; k < 4; k++) {
    b.xf([0, 0, 0.12], [0, 0, Math.PI / 4 + (k * Math.PI) / 2], 1, () => {
      F.box(0, 0.3, 0, 0.3, r - 0.3, 0.3, M.stock);
      // Flügelfläche an einer Seite der Rute: heller Rahmen, Jalousiestreifen
      F.box(0.15 + pw / 2, p0, -0.02, pw, r - 0.4 - p0, 0.1, M.sail);
      if (near) {
        const n = 10;
        for (let i = 0; i < n; i++) G.rect(0.15 + pw / 2, p0 + ((i + 0.5) / n) * (r - 0.4 - p0) - 0.05, 0.05, pw - 0.2, 0.1, M.stock);
        F.box(0.15 + pw, p0, 0, 0.1, r - 0.4 - p0, 0.14, M.stock);
      }
    });
  }
  F.ball(0, 0, 0.2, 0.35, M.stock, { ws: 6, hs: 3 });
}

/** Bockwindmühle um die Achse (x, z): Holzkasten auf dem Bock, Treppe und Steert hinten (Flügel: millSails). */
function postMill(b, x, z) {
  const { F, G } = b;
  const near = !b.lod;
  const M = MILL;
  // Bock: vier Steinsockel, gekreuzte Schwellen, Streben, Hausbaum
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) F.box(x + sx * 2.7, 0, z + sz * 2.7, 0.8, 0.6, 0.8, M.plinth);
  F.box(x, 0.6, z, 6.2, 0.4, 0.4, M.plankDark);
  F.box(x, 0.6, z, 0.4, 0.4, 6.2, M.plankDark);
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) F.rod([x + sx * 2.5, 0.9, z + sz * 2.5], [x + sx * 0.3, 3.0, z + sz * 0.3], 0.14, M.plankDark, { seg: 4 });
  F.cyl(x, 0.9, z, 0.35, 0.32, 2.9, M.plankDark, { seg: 6 });
  // Kasten mit Satteldach
  F.box(x, 3.6, z, 5.0, 6.0, 6.4, M.plank, { g: [0.82, 1.04] });
  b.gable(x, 9.6, z, 5.0, 6.4, 2.2, M.roof, { axis: 'z', oe: 0.25, og: 0.2, ridge: near });
  b.at(x, 0, z + 3.2, 0, () => F.extrude([[-2.5, 9.6], [2.5, 9.6], [0, 11.8]], -0.2, 0, M.plank));
  b.at(x, 0, z - 3.2, Math.PI, () => F.extrude([[-2.5, 9.6], [2.5, 9.6], [0, 11.8]], -0.2, 0, M.plank));
  if (near) {
    // Bretterfugen und Fenster
    for (const s of [-1, 1]) {
      b.at(x + s * 2.5, 0, z, (s * Math.PI) / 2, () => {
        for (let i = 1; i < 6; i++) G.rect(0, 3.6 + i, 0.02, 6.3, 0.05, M.plankDark);
        G.rect(0, 6.0, 0.03, 0.9, 0.9, M.frame);
        G.rect(0, 6.08, 0.05, 0.74, 0.74, M.pane);
      });
    }
  }
  // Treppe und Steert hinten
  b.at(x, 0, z - 3.2, 0, () => {
    F.rod([-0.7, 4.0, 0], [-0.7, 0.2, -5.0], 0.1, M.plankDark, { seg: 4 });
    F.rod([0.7, 4.0, 0], [0.7, 0.2, -5.0], 0.1, M.plankDark, { seg: 4 });
    if (near) for (let i = 1; i < 8; i++) F.box(0, 4.0 - (i * 3.8) / 8, -(i * 5.0) / 8, 1.4, 0.08, 0.3, M.plank);
    F.rod([0, 3.8, 0], [0, 0.5, -7.2], 0.17, M.plankDark, { seg: 4 });
    F.cyl(0, 0, -7.4, 0.25, 0.25, 0.6, M.plankDark, { seg: 5 });
    b.at(0, 0, 0, Math.PI, () => G.rect(0, 4.1, 0.03, 1.0, 1.9, M.door)); // (zur Treppe hin, nicht in die Mühle)
  });
}

landmark('muehlenmuseum', {
  places: ['Gifhorn'], slot: 'skyline', far: true, title: 'Mühlenmuseum', backstein: [MILL.brick],
  spins: [
    { at: [9, 15.9, -16.7 + 3.4], speed: 0.32, make: (b) => millSails(b, 10) },
    { at: [-15, 8.6, -12 + 3.45], speed: 0.4, phase: 0.6, make: (b) => millSails(b, 7.4, { panel: 1.6 }) },
  ],
}, (b) => {
  const { F, W } = b;
  const near = !b.lod;
  // Wiese mit Sandweg, Mühlenteich mit Steinrand, ein paar runde Bäume
  F.box(0, 0, -15, 54, 0.08, 30, mix(PAL.grass[0], PAL.grass[1], 0.4), { skip: 'b' });
  F.poly([[-3, 0.1, 0], [3, 0.1, 0], [10, 0.1, -9], [7, 0.1, -10], [-1.5, 0.1, -2.5], [-12, 0.1, -6.5], [-13.5, 0.1, -5]], MILL.path, { flat: true });
  W.pool(19, 0.16, -6.5, 4.6, 0x7cc0dc, { rings: 0.3 });
  F.lathe(19, 0, -6.5, [[4.5, 0], [5.2, 0], [5.2, 0.35], [4.5, 0.35], [4.5, 0.1]], PAL.stone, { seg: near ? 16 : 10, crease: 0.3, top: false });
  galleryMill(b, 9, -16.7);
  postMill(b, -15, -12);
  ballTree(b, -24, 0.08, -24, 2.6, 7.5, PAL.crown[1]);
  ballTree(b, 22.5, 0.08, -20, 2.2, 6.5, PAL.crown[0]);
  if (near) ballTree(b, -3.5, 0.08, -27, 2.0, 6, PAL.crown[2]);
  return { w: 54, d: 30, h: 26 };
});

// =============================================================================================================
// Hannover: Neues Rathaus (Eggert, 1901–1913) am Maschteich – lange helle Front, zwei Türme am See, Kuppel 97,7 m
// =============================================================================================================
const HAN = { stone: 0xdccfb6, shade: 0xc2b398, cornice: 0xeae0cc, copper: 0x7fae98, copperDark: 0x5f8f7b, pane: 0x4f5c6c, gold: 0xe2b84e, water: 0x86bcd4 };

landmark('neuesRathaus', { places: ['Hannover'], slot: 'skyline', far: true, title: 'Neues Rathaus', strahler: 0, quader: [HAN.stone, HAN.shade] }, (b) => {
  const { F, G, W } = b;
  const near = !b.lod;
  const H = HAN;
  b.xf([0, 0, 0], [0, 0, 0], 0.72, () => {
    // Maschteich vor der Front, Steinkante, Rasen an den Seiten
    F.box(0, 0, -10, 135, 0.08, 20, mix(PAL.grass[0], PAL.grass[1], 0.4), { skip: 'b' });
    W.poolRect(0, 0.14, -9.5, 110, 13, H.water, { rings: 0.08 });
    for (const s of [-1, 1]) {
      F.box(0, 0, -9.5 + s * 6.85, 111.4, 0.45, 0.7, H.cornice);
      F.box(s * 55.35, 0, -9.5, 0.7, 0.45, 13, H.cornice);
    }
    // Vom Platz im Spiel sieht man die Südseite am Maschteich. Das Portal liegt gegenüber.
    const zc = -53, ziegel = 0xa34f40;
    const farbe = (x, y) => ({ licht: b.brennt(x, y), g: [1.08, 0.78] });
    // Die Nahform hat vorspringende Gesimse, die Fernform ein Band gleicher Breite und Höhe.
    function band(x, y, w, h, tiefe, col = H.cornice) {
      if (near) F.box(x, y, tiefe / 2, w, h, tiefe, col, { skip: 'k' });
      else F.rect(x, y, 0.075, w, h, col);
    }
    function fenster(x, y, w, h, bogen) {
      if (bogen && near) {
        G.extrude(arch(x, w, y, h, 5), 0.01, 0.04, H.pane, { caps: 'f', sides: false, ...farbe(x, y) });
        G.rect(x, y, 0.08, 0.17, h - 0.07, H.cornice);
        G.rect(x, y + h - w / 2, 0.085, w, 0.17, H.cornice);
      } else G.rect(x, y, 0.04, w, h, H.pane, farbe(x, y));
    }
    // Drei Fensterachsen je Eckpavillon, dazwischen höhere Rundbogenfenster am Saal.
    function wand(w, n, h, rechts = false) {
      band(0, 0, w, 2.4, 0.22, H.shade);
      band(0, 2.4, w, 0.53, 0.46);
      band(0, 8.4, w, 0.48, 0.36);
      band(0, 17.9, w, 0.52, 0.44);
      const feld = w / n;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * feld;
        fenster(x, 3.6, 2.1, 3.6, false);
        // An der rechten Stirn sieht man die Fenster nur in der Fernform.
        fenster(x, 9.8, 3.1, 6.7, !rechts);
        fenster(x, 19.1, 2.1, h - 20.6, false);
        if (near && !rechts) {
          // Die Fensterbank wirft einen Schatten auf die Quader darunter.
          band(x, 3, 2.92, 0.32, 0.38);
          G.rect(x, 3.6, 0.065, 0.16, 3.6, H.cornice);
          G.rect(x, 5.93, 0.08, 2.1, 0.17, H.cornice);
          G.rect(x, 12.35, 0.095, 3.1, 0.15, H.cornice);
          G.rect(x, 19.1, 0.065, 0.16, h - 20.6, H.cornice);
          F.rect(x, 9.5, 0.02, 3.75, 5.65, H.cornice);
          F.rect(x, 3.32, 0.02, 2.68, 4.14, H.cornice);
          F.rect(x, 18.86, 0.02, 2.68, h - 20.12, H.cornice);
          band(x, 9.2, 3.78, 0.35, 0.4);
        }
        if (near && (n === 5 || rechts) && i + 1 < n) band(x + feld / 2, 8.95, 0.56, 8.92, 0.3, H.shade);
      }
      if (near) for (const s of [-1, 1]) band(s * (w / 2 - 0.65), 2.98, 0.82, h - 3.04, 0.28);
    }
    function gaube(x, y, hinten) {
      if (!near) return;
      F.box(x, y, -2.175, 2.8, 3.5, 4.65, H.stone, { skip: 'bkt' });
      F.tri([x - 1.4, y + 3.5, 0.15], [x + 1.4, y + 3.5, 0.15], [x, y + 5.3, 0.15], H.cornice);
      for (const s of [-1, 1]) {
        const a = [x, y + 5.3, 0.15], c = [x, y + 5.3, -5.7];
        const e = [x + s * 1.4, y + 3.5, 0.15], f = [x + s * 1.4, y + 3.5, -5.7];
        if (s > 0) F.quad(a, e, f, c, ziegel);
        else F.quad(e, a, c, f, ziegel);
      }
      if (!hinten) G.rect(x, y + 0.54, 0.19, 1.5, 2.42, H.pane, farbe(x, y));
    }
    // Die beiden quadratischen Türme vom Maschteich aus. Zwischen den drei
    // Fensterachsen des Saals und dem Außengiebel, an der Vorderkante des Flügels.
    function suedturm(s) {
      const x = s * 42, z = zc + 29;
      F.box(x, 0, z, 9, 42, 9, H.stone, { skip: 'bt', g: [0.85, 1.04] });
      F.box(x, 42, z, 9.8, 1.4, 9.8, H.cornice);
      F.box(x, 43.4, z, 7.6, 6, 7.6, H.stone, { skip: 'bt' });
      b.at(x, 0, z + 4.5, 0, () => {
        band(0, 0, 9, 2.4, 0.22, H.shade);
        band(0, 8.4, 9, 0.48, 0.36);
        band(0, 23.4, 9, 0.9, 0.38);
        fenster(0, 3.6, 2.1, 3.6, false);
        fenster(0, 9.8, 3.1, 6.7, true);
        for (const i of [-1, 0, 1]) fenster(i * 1.45, 19.1, 1.02, 2.8, false);
        for (const y of [26.2, 31.3]) G.rect(0, y, 0.045, 0.42, 1.9, H.shade);
        fenster(0, 36, 2.2, 2.2, false);
        if (near) {
          G.rect(0, 36, 0.08, 0.15, 2.2, H.cornice);
          F.tri([-1.55, 38.3, 0.04], [1.55, 38.3, 0.04], [0, 39.4, 0.04], H.cornice);
        }
      });
      // Kupferdach mit ausgestelltem Fuß, darüber die Laterne und ihre Spitze.
      b.dach(() => {
        F.frust(x, 49.4, z, 8.5, 8.5, 6.6, 6.6, 2.1, H.copper, { skip: 't' });
        F.frust(x, 51.5, z, 6.6, 6.6, 4.3, 4.3, 6.3, H.copper, { skip: 'bt' });
      });
      F.box(x, 57.8, z, 4.3, 0.9, 4.3, H.cornice, { skip: 'b' });
      F.box(x, 58.7, z, 3.4, 4.2, 3.4, H.stone, { skip: 'bt' });
      b.dach(() => {
        F.frust(x, 62.9, z, 4.2, 4.2, 0.55, 0.55, 3.5, H.copper, { skip: 't' });
        F.frust(x, 66.4, z, 0.55, 0.55, 0.09, 0.09, 5.4, H.copperDark, { skip: 'b' });
      });
      if (near) b.at(x, 0, z + 3.8, 0, () => b.sides(7.6, 7.6, () => {
        for (const i of [-1, 1]) fenster(i * 0.82, 44.1, 1.22, 3.4, true);
        F.extrude([[-1.95, 49.32], [1.95, 49.32], [0, 52.32]], -1.05, 0.48, H.stone, { crease: 2 });
        G.disc(0, 49.99, 0.51, 0.78, H.pane, { seg: 8 });
        G.rect(0, 59.4, -2.05, 1.45, 2.8, H.pane);
      }, 'frl'));
    }
    // Der Flügel läuft hinter dem Turm weiter. Davor sind drei Fensterachsen frei.
    function fluegel(w, d, hinten, rechts, turm = 0) {
      // Die Enden liegen vollständig an den höheren Nachbarbauten an, auch am Gesims.
      F.box(0, 0, -d / 2, w, 23.4, d, H.stone, { g: [0.83, 1.03], skip: 'btlr' });
      F.box(0, 23.4, -d / 2, w, 0.9, d + 0.76, H.cornice, { skip: 'lr' });
      b.gable(0, 24.3, -d / 2, w, d, 8.5, ziegel, { oe: 0.26, og: 0.08, ridge: false, giebel: H.stone });
      if (turm) b.at(-turm * 4.5, 0, 0, 0, () => {
        wand(w - 9, 3, 23.4);
        for (const x of [-6.6, 0, 6.6]) gaube(x, 24.3, false);
      });
      else {
        if (!hinten) wand(w, 5, 23.4, rechts);
        for (const x of [-9, 0, 9]) gaube(x, 24.3, hinten);
      }
    }
    for (const s of [-1, 1]) {
      const quer = s * Math.PI / 2, dreh = s > 0 ? 0 : Math.PI;
      b.at(s * 63, 0, zc, quer, () => fluegel(31, 15, false, s > 0));
      for (const t of [-1, 1]) {
        b.at(t * 31.75, 0, zc + s * 32, dreh, () => fluegel(29.5, 15, s < 0, false, s > 0 ? t : 0));
        if (s > 0) suedturm(t);
        const x = t * 55.5, z = zc + s * 24.5;
        F.box(x, 0, z, 18, 26.4, 18, H.stone, { g: [0.84, 1.02], skip: 'bt' });
        F.box(x, 26.4, z, 18.84, 1, 18.84, H.cornice);
        if (s > 0) {
          b.gable(x, 27.4, z, 18, 18, 9.4, ziegel, { axis: 'z', oe: 0.26, og: 0.08, ridge: false, giebel: H.stone });
          b.at(x, 0, z + 9, 0, () => {
            F.extrude([[-6, 27], [6, 27], [3.2, 30], [1.6, 34.9], [0, 37.7], [-1.6, 34.9], [-3.2, 30]],
              -0.5, 0.52, H.stone, { crease: 2 });
            G.rect(0, 28.1, 0.56, 1.92, 3.1, H.pane, farbe(x, 28.1));
          });
        } else {
          b.hip(x, 27.4, z, 18, 18, 11, ziegel, { oe: 0.3 });
          F.kuppel(x, 37.8, z, [[1.1, 0], [1.1, 2.3], [0.5, 4.5], [0.08, 6.7]], [H.cornice, H.copper, H.copper], { seg: 4 });
        }
        const ecke = (hinten, rechts) => {
          if (!hinten) wand(18, 3, 26.4, rechts);
          else if (near) band(0, 17.9, 18, 0.52, 0.44); // seitlich sichtbares Ende des Saalgesimses
          if (s < 0) gaube(0, 27.4, hinten);
        };
        b.at(x, 0, z + s * 9, dreh, () => ecke(s < 0, false));
        b.at(x + t * 9, 0, z, t * Math.PI / 2, () => ecke(false, t > 0));
      }
    }
    // Zum Teich drei Giebel über den Saalfenstern. Hinten bleiben der große Giebel und die Türme.
    for (const teich of [true, false]) {
      b.at(0, 0, zc + (teich ? 33.5 : -33.5), teich ? 0 : Math.PI, () => {
        F.box(0, 0, -8.5, 34, 27.8, 17, H.stone, { g: [0.86, 1.06], skip: 'bt' });
        F.box(0, 27.8, -8.5, 34.66, 0.9, 17.76, H.cornice);
        b.gable(0, 28.7, -8.5, 34, 17, 8.6, ziegel, { oe: 0.24, og: 0.1, ridge: false, giebel: H.stone });
        const giebel = (x, w, h) => {
          F.extrude([[x - w, 28.45], [x + w, 28.45], [x + w * 0.52, 28.45 + h * 0.46], [x + w * 0.29, 28.45 + h * 0.83], [x, 28.45 + h],
            [x - w * 0.29, 28.45 + h * 0.83], [x - w * 0.52, 28.45 + h * 0.46]], teich ? -8.1 : -2, 0.55, H.stone, { crease: 2 });
          if (teich) {
            G.rect(x, 30, 0.6, 1.45, 2.8, H.shade);
            G.rect(x, 32.8, 0.62, 2.8, 0.52, H.cornice);
          }
        };
        if (!teich) {
          giebel(0, 10.7, 15);
          for (const s of [-1, 1]) {
            // Die beiden Türme am Trammplatz stehen vom Teich aus hinter der Kuppel.
            const x = 15.8 * s;
            F.cyl(x, 0, -2.35, 3.26, 3.26, 27.4, H.stone, { seg: 8, top: false });
            F.kuppel(x, 27.4, -2.35, [[3.5, 0], [3.7, 0.9], [2.4, 2], [1.4, 5.8], [0.3, 10]], [H.cornice, H.copper, H.copper, H.copper], { seg: 6 });
          }
          return;
        }
        band(0, 0, 34, 2.5, 0.43, H.shade);
        band(0, 9.55, 34, 0.72, 0.44);
        band(0, 21.75, 34, 0.65, 0.47);
        for (const x of [-10.5, 0, 10.5]) {
          giebel(x, 4.9, 8.3);
          fenster(x, 3.2, 4.6, 5.5, true);
          fenster(x, 11, 6.7, 9.8, true);
          if (near) {
            // Drei kleine Balkone vor den Bogenfenstern der Südseite.
            F.box(x, 10.36, 0.86, 7.7, 0.56, 1.72, H.cornice, { skip: 'k' });
            F.box(x, 12.11, 1.54, 7.7, 0.27, 0.36, H.cornice);
            for (let i = -3; i <= 3; i++) F.cyl(x + i * 1.21, 10.92, 1.54, 0.21, 0.16, 1.19, H.cornice, { seg: 4, top: false });
            for (const s of [-1, 1]) {
              G.rect(x + s * 1.64, 11, 0.08, 0.23, 6.45, H.cornice);
              F.box(x + s * 3.6, 12.11, 0.68, 0.34, 0.27, 1.36, H.cornice, { skip: 'kf' });
              F.box(x + s * 2.6, 9.98, 0.55, 0.76, 0.38, 1.1, H.shade, { skip: 'kt' });
              G.rect(x + s * 1.08, 3.2, 0.095, 0.16, 3.2, H.cornice);
            }
            G.rect(x, 14.15, 0.11, 6.7, 0.2, H.cornice);
          } else {
            G.rect(x, 10.4, 0.1, 7.7, 1.8, H.cornice);
            G.rect(x, 11, 0.12, 0.38, 9.8, H.cornice);
          }
          for (const d of [-2.4, 0, 2.4]) fenster(x + d, 23.2, 1.8, 3.6, false);
        }
        if (near) for (const x of [-15.75, -5.25, 5.25, 15.75]) {
          band(x, 10.35, 1.23, 17.4, 0.33);
          band(x, 0.7, 1.4, 8.75, 0.4);
        }
      });
    }
    // Kuppel: quadratischer Unterbau mit Ecktürmchen, Tambour mit Fenstern, hohe Kupferkuppel, Laterne mit Umgang
    F.box(0, 0, zc, 30, 36, 30, H.stone, { g: [0.84, 1.03] });
    F.box(0, 35.4, zc, 31, 1.0, 31, H.cornice);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tx = sx * 13.2;
        const tz = zc + sz * 13.2;
        F.cyl(tx, 36, tz, 2.3, 2.2, 9, H.stone, { seg: near ? 8 : 6, top: false });
        F.cyl(tx, 45, tz, 2.6, 2.6, 0.6, H.cornice, { seg: near ? 8 : 6, bottom: true });
        F.kuppel(tx, 45.6, tz, [[2.4, 0], [2.3, 1.2], [1.5, 2.8], [0.5, 4.0], [0.12, 5.6]], H.copper, { seg: near && sz > 0 ? 8 : 6 });
      }
    }
    const ds = near ? 20 : 12;
    F.cyl(0, 36.4, zc, 11.6, 11.6, 17.6, H.stone, { seg: ds, top: false, g: [0.9, 1.04] });
    F.cyl(0, 53.6, zc, 12.4, 12.4, 1.0, H.cornice, { seg: ds, bottom: true });
    if (near) {
      // (vorn steht der Giebel mit der Uhr vor dem Tambour: Die acht Fenster liegen links und rechts davon)
      for (const i of [2.5, 4.5, 6.5, 8.5, 11.5, 13.5, 15.5, 17.5]) {
        const a = (i / 20) * TAU;
        b.at(Math.sin(a) * 11.45, 0, zc + Math.cos(a) * 11.45, a, () => flatArch(b, 0, 40, 2.4, 9.5, H.cornice, H.pane, 0.3));
      }
    }
    // Die Uhr am Maschteich sitzt hoch am Unterbau der Kuppel.
    b.at(0, 0, zc + 12.55, 0, () => {
      F.box(0, 36.4, -1.7, 10, 18.3, 3.4, H.stone, { skip: 'b' });
      F.extrude([[-5.4, 54.7], [5.4, 54.7], [0, 58.2]], -3.4, 0.1, H.cornice, { crease: 2 });
      G.disc(0, 49.4, 0.02, 4.26, H.cornice, { seg: near ? 16 : 10 });
      goldDial(b, 0, 49.4, 3.68, H.pane, H.gold);
      if (near) for (const x of [-2.4, 0, 2.4]) fenster(x, 38.2, 1.76, 5.7, true);
    });
    // Vom Maschteich aus nimmt die Laterne mehr Höhe ein als die Kupferkuppel.
    // Ihre Rippen folgen demselben Profil wie das Dach.
    const profil = [[11.4, 0], [11.32, 2.7], [10.8, 8], [9.25, 12], [7, 15], [4.5, 17.1]];
    F.kuppel(0, 54.6, zc, profil, H.copper, { seg: ds, g: [0.86, 1.1] });
    if (near) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const rippe = profil.map(([r, y]) => [Math.sin(a) * r, 54.6 + y, zc + Math.cos(a) * r]);
      for (let k = 1; k < rippe.length; k++) F.rod(rippe[k - 1], rippe[k], 0.21, H.copperDark, { seg: 4 });
    }
    // Unterer Umgang mit kleinen Fenstern, darüber die schmalere Säulenhalle.
    // Der Fuß sitzt ganz auf dem Abschlussring, auch bei unterschiedlicher Teilung.
    const seg = near ? 12 : 8;
    F.lathe(0, 71.7, zc, [[4.3, 0], [4.2, 4.9], [4.5, 5.2], [4.5, 6.7], [3.15, 6.7]], [H.stone, H.cornice, H.cornice, H.shade], { seg, g: [0.93, 1.06] });
    if (near) for (let i = -4; i <= 3; i++) {
      const a = ((i + 0.5) / seg) * TAU;
      b.at(Math.sin(a) * 4.14, 0, zc + Math.cos(a) * 4.14, a, () => G.rect(0, 74.1, 0.03, 1.3, 1.9, H.pane));
    }
    F.cyl(0, 78.4, zc, 2.45, 2.45, 5.7, near ? H.pane : H.shade, { seg: 8, top: false });
    if (near) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      F.cyl(Math.sin(a) * 2.72, 78.4, zc + Math.cos(a) * 2.72, 0.27, 0.22, 5.7, H.cornice, { seg: 5, top: false });
    }
    F.cyl(0, 84.1, zc, 3.25, 3.25, 0.75, H.cornice, { seg, bottom: true });
    F.kuppel(0, 84.85, zc, [[3.1, 0], [2.4, 1.8], [1.15, 3.3], [0.47, 5.5], [0.2, 11.45]], H.copper, { seg });
    F.ball(0, 96.7, zc, 0.5, H.gold, { ws: 6, hs: 4 });
  });
  return { w: 97.2, d: 63, h: 70.4 };
});
