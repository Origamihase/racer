// Was den Brunnenplatz einfasst (30.12.2026, der Besitzer: „Geh bitte nochmal jede Stadt durch. Suche nach Fehlern und
// Optimierungspotenzial.“): In fast jedem kleinen und mittleren Ort endete das Pflaster mit einer rechtwinkligen Kante in einer
// leeren Wiese, und die lief bis zum Horizont. Jetzt liegen an der Kante geschwungene Beete, auf dem Rasen vor dem Bauwerk stehen
// Büsche und Stauden, und hinter der Sichtlinie auf das Bauwerk fängt der Garten der Nachbarn an: ein Zaun, eine Hecke oder eine
// Mauer, wie sie in der Gegend üblich sind (xxl/vorgarten.js, gesehen auf Fotos), dahinter Obstbäume, Reben, Lavendel oder die
// Allee der Stadt. Dasselbe in den Lücken der linken Zeile, durch die man ein Wahrzeichen sieht.
//
// Alles steht im Ortsplan (planPlatzrand) wie jedes andere Stück: verschmolzen mit seinem Ortsstück, ohne eigenes Material und ohne
// eigenen Zeichenaufruf. Eigener Zufall je Ort. Was vor dem Bauwerk steht, bleibt unter Augenhöhe (NIEDRIG).
import { CITY, PAL, mix, rng, wurfAn } from './citycore.js';
import { kissen } from './blumen.js';
import { GARTEN, STUECK } from './dorfgarten.js';
import { GARTENFARBEN, HOLZ } from './palette.js';
import { stil } from './stil.js';
import { hashKey } from './ortsprofil.js';
import { WEINBAU } from '../hang.js';

const TAU = Math.PI * 2;
const HELL = 0xffffff;
/** So hoch (m) ist höchstens, was zwischen der Straße und dem Bauwerk steht: Aus dem Wagen (Auge 1,4 m) sieht man darüber hinweg. */
export const NIEDRIG = 1.2;
/** Länge (m) eines Stücks Zaun: drei Stücke der Dörfer. */
const LANG = 3 * STUECK;
const KERBE = mix(PAL.stone, 0xffffff, 0.3);
const DUERR = 0x8d6d4b;

/** Rücken aus Laub längs x: von Zeile zu Zeile, an jeder Ecke anders hoch. An den Enden ist er zu, dort schaut man vom Auto aus hinein. */
function ruecken(P, z, { halb = 4, breit, y = 0, hoch, col, n, los }) {
  const [pos, k, idx] = [[], [], []];
  const quer = [[-1, 0, 0.62], [-0.86, 0.66, 0.92], [0, 1, 1.12], [0.86, 0.66, 0.92], [1, 0, 0.62]];
  for (let i = 0; i <= n; i++) {
    const h = hoch * (0.82 + 0.3 * wurfAn(i, z, los));
    const w = breit * (0.84 + 0.3 * wurfAn(i, z, los + 1));
    for (const [q, t, hell] of quer) {
      pos.push(-halb + (2 * halb * i) / n, y + h * t, z + q * w);
      k.push(hell * (0.94 + 0.12 * wurfAn(i, z + q, los + 2)));
    }
    if (i) for (let j = 0; j < 4; j++) {
      const a = 5 * (i - 1) + j;
      idx.push(a, a + 1, a + 6, a, a + 6, a + 5);
    }
  }
  for (let j = 1; j < 4; j++) idx.push(0, j + 1, j, 5 * n, 5 * n + j, 5 * n + j + 1);
  P.mesh(pos, null, idx, col, {}, null, k);
}

/** Die Riegel der Zäune in dorfgarten.js: [von, bis] in m über dem Boden. */
const RIEGEL = { staketen: [[0.3, 0.38], [0.72, 0.8]], jaegerzaun: [[0.26, 0.33], [0.76, 0.83]] };
/** Zaun, Hecke oder Mauer der Dörfer (dorfgarten.js), LANG Meter längs x, die Straße bei +z. */
const zaun = (art, h) => ({
  kind: 'green',
  make(b) {
    // (er steht 25 m und weiter hinter dem Gehweg: Aus der Nähe genügt dort die mittlere Form der Dörfer)
    const { lod } = b;
    b.weit = lod > 0;
    b.lod = 1;
    for (const i of [-1, 0, 1]) b.at(i * STUECK, 0, 0, 0, () => GARTEN[art].baue(b));
    // (in den Dörfern läuft der Zaun weiter, hier hört er auch einmal auf: Die Riegel sind am Ende zu)
    if (!b.weit) for (const [u, o] of RIEGEL[art] ?? []) for (const x of [-LANG / 2, LANG / 2]) b.T.quad([x, u, -0.075], [x, u, -0.025], [x, o, -0.025], [x, o, -0.075], HELL, { k: 0.84, beide: true });
    b.lod = lod;
    return { w: LANG, d: 0.8, h, centre: true };
  },
});

/**
 * Geschwungenes Beet, 2 · A Meter lang: Die gerade Seite (−z) liegt am Pflaster, der Bogen in der Wiese. Hinten runde Büsche, vorn
 * Blumenpolster (die Farbe der Instanz sind ihre Blüten), ringsum ein Randstein.
 */
const beet = (A) => ({
  kind: 'green',
  make(b) {
    const nah = !b.lod;
    const n = Math.round((nah ? 3.5 : 1.5) * A);
    const rand = (i, r) => {
      const a = Math.PI * (1 - i / n);
      return [A * r * Math.cos(a), -1.4 + 2.8 * (1 + (r - 1) * 1.6) * Math.sin(a)];
    };
    for (let i = 0; i < n; i++) {
      const [a, c, d, e] = [rand(i, 1), rand(i + 1, 1), rand(i + 1, 0.955), rand(i, 0.955)];
      b.F.quad([a[0], 0.24, a[1]], [c[0], 0.24, c[1]], [d[0], 0.24, d[1]], [e[0], 0.24, e[1]], KERBE);
      b.F.quad([a[0], -0.05, a[1]], [c[0], -0.05, c[1]], [c[0], 0.24, c[1]], [a[0], 0.24, a[1]], KERBE, { k: 0.86 });
    }
    const boden = [];
    for (let i = 0; i <= n; i++) {
      const [x, z] = rand(i, 0.96);
      boden.push([x, 0.2, z]);
    }
    b.organisch(() => b.F.poly(boden, b.winter ? mix(PAL.earth, CITY.leafDark, 0.35) : CITY.leafDark, { k: 0.8 }), true);
    const gruen = b.winter ? [PAL.fir, mix(PAL.fir, CITY.leaf, 0.3)] : [CITY.leaf, mix(CITY.leaf, CITY.leafDark, 0.5)];
    const o = nah ? { laub: true, ws: 8, hs: 5 } : { laub: true, ws: 5, hs: 3 };
    b.organisch(() => {
      for (const [i, x] of (A > 3 ? [-2.5, -0.9, 0.8, 2.45] : [-1.2, 0.5]).entries()) b.F.ball(x, 0.5, -0.62 + 0.2 * wurfAn(x, 1, 3), 0.5 + 0.08 * (i % 2), gruen[i % 2], { ...o, sy: 0.86 });
    }, true);
    if (nah) b.bepflanzt = true;
    const m = Math.round((nah ? 1.75 : 1) * A);
    for (let i = 0; i < m; i++) {
      const [x, z] = rand((n * (i + 0.7)) / (m + 0.4), 0.76);
      const r = nah ? 0.46 : 0.66;
      kissen(b, x, 0.2, z, r, 0.34, gruen[(i + 1) % 2]);
      const zahl = nah ? 6 : 2;
      for (let j = 0; j < zahl; j++) {
        const [w, q] = [j * 2.4 + i, r * Math.sqrt((j + 0.3) / zahl) * 0.86];
        const [bx, by, bz] = [x + Math.sin(w) * q, 0.52 - 0.32 * (q / r) ** 2 * 0.7, z + Math.cos(w) * q];
        if (b.winter) b.F.ball(bx, by, bz, nah ? 0.05 : 0.1, DUERR, { ws: 4, hs: 2 });
        else b.T.ball(bx, by, bz, nah ? 0.11 : 0.2, HELL, { ws: nah ? 5 : 4, hs: 2, sy: 0.8, k: 0.92 + 0.14 * wurfAn(bx, bz, 7) });
      }
    }
    return { w: 2 * A, d: 2.8, h: 0.95, centre: true };
  },
});

const FORM = {
  hecke: zaun('hecke', 1.2),
  staketen: zaun('staketen', 1.04),
  jaegerzaun: zaun('jaegerzaun', 1.04),
  gartenmauer: zaun('gartenmauer', 1.25),
  feldsteinmauer: zaun('feldsteinmauer', 0.92),
  ziegelmauer: zaun('ziegelmauer', 1.2),
  beet: beet(4),
  beetKlein: beet(2.5),
  // Drei Büsche nebeneinander, keiner wie der andere
  busch: {
    kind: 'green',
    make(b) {
      const o = b.lod ? { laub: true, ws: 5, hs: 3 } : { laub: true, ws: 9, hs: 5 };
      b.organisch(() => {
        for (const [x, z, r, c] of [[-0.62, 0.08, 0.56, CITY.leaf], [0.3, -0.22, 0.66, mix(CITY.leaf, CITY.leafDark, 0.5)], [0.86, 0.36, 0.42, CITY.leaf]]) b.F.ball(x, r * 0.62, z, r, c, { ...o, sy: 0.9 });
      }, true);
      return { w: 2.7, d: 1.6, h: 1.0, centre: true, fleck: [2.6, 1.6] };
    },
  },
  // Stauden in der Wiese: Laubpolster, darüber Blüten in der Farbe der Instanz
  staude: {
    kind: 'green',
    make(b) {
      const nah = !b.lod;
      if (nah) b.bepflanzt = true;
      const orte = [[0, 0, 0.52], [-1, 0.5, 0.42], [0.95, 0.42, 0.46], [-0.6, -0.75, 0.4], [0.7, -0.62, 0.36], [1.7, -0.25, 0.34], [-1.75, -0.2, 0.36]];
      for (const [i, [x, z, r]] of (nah ? orte : orte.slice(0, 4)).entries()) {
        kissen(b, x, -0.03, z, r, r * 0.95, b.winter ? mix(PAL.fir, DUERR, 0.45) : i % 2 ? CITY.leaf : mix(CITY.leaf, CITY.leafDark, 0.4));
        const zahl = nah ? 5 : 3;
        for (let j = 0; j < zahl; j++) {
          const [w, q] = [j * 2.4 + i, r * Math.sqrt((j + 0.3) / zahl) * 0.8];
          const [bx, by, bz] = [x + Math.sin(w) * q, r * (1.02 - 0.55 * (q / r) ** 2), z + Math.cos(w) * q];
          if (b.winter) b.F.ball(bx, by, bz, nah ? 0.045 : 0.1, DUERR, { ws: 4, hs: 2 });
          else b.T.ball(bx, by, bz, nah ? 0.11 : 0.19, HELL, { ws: 4, hs: 2, sy: 0.8, k: 0.92 + 0.14 * wurfAn(bx, bz, 7) });
        }
      }
      return { w: 4.2, d: 2.4, h: 0.65, centre: true };
    },
  },
  // Heidekraut: flache Polster ganz in der Farbe der Instanz, dazwischen zwei dunkle Wacholder
  heide: {
    kind: 'green',
    make(b) {
      const nah = !b.lod;
      if (nah) b.bepflanzt = true;
      const P = b.winter ? b.F : b.T;
      for (let i = 0; i < (nah ? 15 : 7); i++) {
        const [w, q] = [i * 2.4, 2.5 * Math.sqrt((i + 0.4) / (nah ? 15 : 7))];
        const r = (nah ? 0.5 : 0.75) + 0.2 * wurfAn(i, 3, 5);
        const [x, z] = [1.3 * Math.sin(w) * q, 0.8 * Math.cos(w) * q];
        b.organisch(() => P.ball(x, 0.02, z, r, b.winter ? DUERR : HELL, { laub: true, ws: nah ? 7 : 5, hs: nah ? 4 : 3, sy: 0.72, k: 0.82 + 0.3 * wurfAn(x, z, 6) }), true);
      }
      b.organisch(() => {
        for (const [x, z, h] of [[-1.5, -0.8, 1.1], [1.9, 0.5, 0.85]]) b.F.lathe(x, 0, z, [[0.2, 0], [0.32, h * 0.3], [0.24, h * 0.7], [0, h]], PAL.fir, { seg: nah ? 7 : 4 });
      }, true);
      return { w: 7, d: 4.4, h: 1.1, centre: true };
    },
  },
  // Karger Boden: Feldsteine, Agaven und trockene Halme
  karg: {
    kind: 'green',
    make(b) {
      const nah = !b.lod;
      for (const [x, z, r] of [[-1.3, 0.1, 0.5], [-0.65, 0.45, 0.3], [1.5, -0.4, 0.38]]) b.F.ball(x, r * 0.25, z, r, PAL.stone, { ws: nah ? 6 : 5, hs: 3, sx: 1.25, sy: 0.72, facet: true, k: 0.86 + 0.16 * wurfAn(x, z, 4) });
      for (const [x, z, h] of [[0.35, 0.1, 0.8], [1.2, 0.55, 0.52]]) {
        const n = nah ? 11 : 6;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU * 1.618 * 2;
          const weit = h * (0.36 + 0.5 * ((i * 0.618) % 1));
          const [s, c] = [Math.sin(a), Math.cos(a)];
          const br = 0.09 * h;
          const hoch = h * (1.05 - 0.6 * (weit / h));
          b.F.tri([x + s * 0.05 - c * br, 0, z + c * 0.05 + s * br], [x + s * 0.05 + c * br, 0, z + c * 0.05 - s * br], [x + s * weit, hoch, z + c * weit], mix(0x8fae92, 0x6f9477, (i % 3) / 2), { beide: true });
        }
      }
      return { w: 4, d: 1.8, h: 0.85, centre: true };
    },
  },
  // Drei Zeilen Lavendel (die Farbe der Instanz)
  lavendel: {
    kind: 'green',
    make(b) {
      const nah = !b.lod;
      if (nah) b.bepflanzt = true;
      for (const z of [-1.7, 0, 1.7]) {
        b.organisch(() => {
          // (das Laub endet 4 cm vor den Blüten, in einer Ebene flackerten ihre Enden)
          ruecken(b.F, z, { halb: 3.96, breit: 0.5, hoch: 0.36, col: mix(CITY.leaf, 0x9aa59a, 0.6), n: nah ? 10 : 3, los: 11 });
          ruecken(b.winter ? b.F : b.T, z, { breit: 0.42, y: 0.16, hoch: 0.46, col: b.winter ? 0x9aa08c : HELL, n: nah ? 12 : 3, los: 21 });
        }, true);
      }
      return { w: 8, d: 4.4, h: 0.72, centre: true };
    },
  },
  // Drei Zeilen Reben am Draht: Pfähle, darüber die Laubwand
  reben: {
    kind: 'green',
    make(b) {
      const nah = !b.lod;
      if (nah) b.bepflanzt = true;
      for (const z of [-2.1, 0, 2.1]) {
        for (let i = 0; i <= (nah ? 4 : 2); i++) b.F.box(-3.9 + (7.8 * i) / (nah ? 4 : 2), 0, z, 0.08, 1.72, 0.08, HOLZ.braun, { skip: 'b' });
        if (b.winter) {
          // im Winter der geschnittene Stock und die Drähte
          for (const y of [0.72, 1.2]) b.F.box(0, y, z, 7.8, 0.03, 0.03, 0x8b8c8a);
          for (let i = 0; i < 6; i++) b.F.box(-3.3 + 1.32 * i, 0, z, 0.07, 0.85, 0.07, PAL.trunk, { skip: 'b' });
        } else b.organisch(() => ruecken(b.F, z, { breit: 0.34, y: 0.34, hoch: 1.3, col: mix(CITY.leaf, 0x9aa83e, 0.28), n: nah ? 12 : 3, los: 31 }), true);
      }
      return { w: 8, d: 5, h: 1.75, centre: true };
    },
  },
};
/** Bausteine für kit/street.js: { 'rand:hecke': { kind, make }, … }. */
export const RAND = Object.fromEntries(Object.entries(FORM).map(([k, v]) => ['rand:' + k, v]));

const farben = (name) => GARTENFARBEN[name].map((hex) => stil(hex));
/** Zaun aus dem Garten der Dörfer: Was dort übermannshoch ist, ist am Platz die niedrige Mauer. */
const ZAUN = { hofmauer: 'gartenmauer', japanmauer: 'gartenmauer', offen: null };
const ZAUNFARBE = { hecke: farben('laub'), staketen: farben('natur'), jaegerzaun: farben('jaeger'), ziegelmauer: farben('ziegel'), gartenmauer: farben('kalk'), feldsteinmauer: farben('granit') };
const HEIDE = [0xb06aa4, 0xa35f9e, 0xc07fb0].map((hex) => stil(hex));
const LAVENDEL = new Set(['provence']);
/** Gegenden, in denen im Sommer kaum etwas von selbst wächst (bodenfarbe.js: Bewuchs unter der Hälfte). */
const KARG = new Set(['mittelmeer', 'meseta', 'kanaren', 'malta', 'praerie', 'rockies', 'suedwesten', 'grossesbecken', 'kalifornien', 'mexiko', 'jordanien', 'armenien', 'andalusien', 'apulien']);

/** Was hinter dem Zaun wächst: nach dem Steckbrief (note) und der Gegend. */
export function gartenart(key, note, size, r) {
  if (size === 'gross') return 'allee';
  if (/\bWein(?!gart|h)|\bReben|\bWinzer/.test(note ?? '')) return 'reben';
  if (size === 'stadt') return 'allee';
  if (WEINBAU.has(key)) return 'reben';
  if (LAVENDEL.has(key)) return 'lavendel';
  if (KARG.has(key)) return 'hain';
  return r < 0.6 ? 'obst' : 'baeume';
}

/**
 * Den Rand des Platzes bepflanzen, zuletzt im Ortsplan. zonen: freie Streifen { side, u0, u1, tief (ab dieser Tiefe hinter der
 * Bordsteinkante verstellt nichts mehr die Sicht), platz (hier beginnt bei u1 das Pflaster des Platzes) }. vorn: { key, zaun, farbe,
 * bluete } der Gegend (xxl/towns.js). frei(it, b, hoch): Regeln des Ortsplans; hoch: ragt über NIEDRIG.
 */
export function* planPlatzrand(plan, { ort, size, zonen, vorn, note, trees, add, infoOf, has, sx, toRoad, lineD, top, aabb, touches, frei, imTitelbild }) {
  const w = rng(hashKey('Platzrand ' + ort));
  const eine = (liste) => liste[Math.floor(w() * liste.length)];
  const key = vorn.key;
  const karg = KARG.has(key);
  const garten = gartenart(key, note, size, w());
  // Wo Reben oder Lavendel wachsen, stehen die Zeilen dicht: Die einzelnen Bäume der Stadttiefe weichen ihnen. Im Titelbild
  // über dem Ladepark bleiben sie stehen: ladeviertel.js hat seine Häuser schon nach dem Grün aufgestellt, das sie dort mitbringen.
  const zeilen = garten === 'reben' || garten === 'lavendel';
  if (zeilen) plan.items = plan.items.filter((it) => !it.tiefe || infoOf(it.name).kind !== 'tree' || imTitelbild(aabb(it.fp)) || !zonen.some((z) => {
    const d = z.side > 0 ? it.x - sx(1, 0) : sx(-1, 0) - it.x;
    return d > z.tief - 1 && d < z.tief + 15 && Math.sign(it.x - sx(-1, 0)) === z.side && -it.z > z.u0 && -it.z < z.u1;
  }));
  const kasten = [];
  const belag = [];
  for (const it of plan.items) {
    const b = aabb(it.fp);
    if (infoOf(it.name).kind === 'ground' && it.fp.h < 0.2) belag.push({ b, gras: it.name.startsWith('lawn') });
    else kasten.push(b);
  }
  const setze = (name, side, d, u, ry, { tint = HELL, luft = 0.3, y, pflaster = false, fern = false } = {}) => {
    if (!has(name)) return null;
    const it = add(name, sx(side, d), 0, -u, ry, { tint });
    const b = aabb(it.fp);
    const p = [b[0] - luft, b[1] + luft, b[2] - luft, b[3] + luft];
    const da = belag.filter((q) => touches(q.b, b));
    if (kasten.some((q) => touches(q, p)) || (!pflaster && da.some((q) => !q.gras)) || !frei(it, b, it.fp.h > NIEDRIG + 0.06)) {
      plan.items.pop();
      return null;
    }
    // auf Rasen oder Pflaster, sonst auf dem blanken Boden: Was nur halb darauf steht, steckt lieber ein wenig darin, als zu schweben
    const [mx, mz] = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2];
    it.y = y ?? ([[mx, mz], [b[0], b[2]], [b[1], b[2]], [b[0], b[3]], [b[1], b[3]]].every(([x, z]) => da.some(({ b: q }) => x > q[0] - 0.01 && x < q[1] + 0.01 && z > q[2] - 0.01 && z < q[3] + 0.01)) ? top : 0);
    it.rand = true;
    if (fern) it.fern = true;
    kasten.push(b);
    return it;
  };
  // ein Zaun für den ganzen Ort
  const arten = [];
  for (const [k, g] of Object.entries(vorn.zaun)) {
    const z = k in ZAUN ? ZAUN[k] : k;
    for (let i = 0; i < g; i++) arten.push(z);
  }
  let art = eine(arten);
  // (mitten in einer Stadt steht kein Gartenzaun)
  if ((size === 'stadt' || size === 'gross') && (art === null || art === 'staketen' || art === 'jaegerzaun')) art = karg ? 'gartenmauer' : 'hecke';
  const zaunfarbe = eine((vorn.farbe?.[art] ?? ZAUNFARBE[art]) || [HELL]);
  const bluete = key === 'heide' ? HEIDE : vorn.bluete;
  const sorten = [...new Set((trees.length ? trees : ['streetTree', 'streetTree2']).map((t) => (has(t + 'Wiese') ? t + 'Wiese' : t)))];
  const stadtbaum = eine(sorten);
  const baum = () => (garten === 'obst' && has('treeObstWiese') ? 'treeObstWiese' : garten === 'allee' ? stadtbaum : eine(sorten));

  for (const z of zonen) {
    const quer = toRoad(z.side);
    // 1. die Kante des Pflasters: Beete, deren Bogen in die Wiese ausschwingt
    if (z.platz) {
      // (zwischen zwei Beeten kommt man vom Pflaster auf die Wiese)
      const am = (name, d) => setze(name, z.side, d, z.u1 - 1.45, 0, { tint: eine(bluete), y: z.stadt ? undefined : 0, luft: 0, pflaster: z.stadt });
      let d = z.platz - 0.2;
      for (; d - 8 > lineD + 1.5; d -= 9.1) {
        am('rand:beet', d - 4);
        yield;
      }
      if (d - 5 > lineD + 1.2) am('rand:beetKlein', d - 2.5);
      yield;
    }
    // 2. der Garten hinter der Sichtlinie
    const dz = z.tief + 1.3;
    const lang = z.u1 - z.u0;
    const stuecke = Math.max(1, Math.round((lang - 1) / LANG));
    const pforte = stuecke > 3 ? 1 + Math.floor(w() * (stuecke - 2)) : -1;
    if (art) for (let i = 0; i < stuecke; i++) {
      if (i !== pforte) setze('rand:' + art, z.side, dz, z.u0 + 0.5 + LANG * (i + 0.5), quer, { tint: zaunfarbe, luft: 0, y: 0 });
      yield;
    }
    const reihe = (name, d, schritt, los, o = {}) => {
      for (let u = z.u0 + schritt / 2; u < z.u1 - schritt * 0.3; u += schritt) if (w() < los) setze(typeof name === 'function' ? name() : name, z.side, d + (o.streu ?? 0) * (w() - 0.5), u + (o.streu ?? 0) * (w() - 0.5), o.ry ?? quer, o);
    };
    if (zeilen) {
      reihe('rand:' + garten, dz + 3.6, 8.1, 0.95, { tint: eine(bluete) });
      yield;
      reihe('rand:' + garten, dz + 9.6, 8.1, 0.8, { tint: eine(bluete) });
      yield;
      reihe(baum, dz + 15.5, 15, 0.7, { streu: 2, fern: true });
    } else if (garten === 'allee') reihe(baum, dz + 3, 10, 0.92, { ry: 0 });
    else {
      // (die zweite Reihe in der Fernform wie alle Bäume der Stadttiefe)
      reihe(baum, dz + 3.4, garten === 'obst' ? 7.6 : 9.4, 0.7, { streu: 1.6 });
      yield;
      reihe(baum, dz + 9.4, garten === 'obst' ? 7.6 : 9.4, 0.7, { streu: 2.4, fern: true });
    }
    yield;
    // 3. auf dem Rasen davor: Büsche und Stauden in lockeren Gruppen, nie höher als der Blick
    const [d0, d1] = [lineD + 5.5, z.tief - 1.2];
    const [a, e] = [z.u0 + 4, z.u1 - (z.platz ? 6 : 4)];
    const zahl = Math.min(9, Math.round(((e - a) * (d1 - d0)) / 130));
    const wahl = key === 'heide' ? ['heide', 'heide', 'busch'] : karg ? ['karg', 'karg', 'staude'] : ['staude', 'busch', 'staude'];
    for (let i = 0; i < zahl; i++) {
      // (gleichmäßig gestreut: der goldene Schnitt quer, dazu ein Wurf)
      const u = a + ((e - a) * (i + 0.2 + 0.6 * w())) / zahl;
      const d = d0 + (d1 - d0) * ((0.3 + i * 0.618 + 0.25 * w()) % 1);
      const was = eine(wahl);
      setze('rand:' + was, z.side, d, u, w() * TAU, { tint: eine(was === 'heide' ? HEIDE : bluete), luft: 1.2 });
      yield;
    }
  }
}
