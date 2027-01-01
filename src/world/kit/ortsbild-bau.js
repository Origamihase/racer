// Kleine Wahrzeichen am Brunnenplatz. Jedes Teil steht um x = 0, vor der Wand ist +z.
// Die Breiten ergeben zusammen die Platzbreite. Türme springen vor, Flügel liegen weiter
// hinten, damit die Silhouette auch bei der schrägen Anfahrt lesbar bleibt.
import { PAVES } from './steckbrief.js';
import { FASSADE, PAL as P } from './palette.js';
import { mix } from './citycore.js';
import { arch, archWin, clock, dome, onion, timber, timberGable } from './haus-bau.js';
import { prism } from './wahrzeichen-formen.js';
import { spruce, kahlerBaum, herbstton } from './parts.js';
import { landmark } from './wahrzeichen-liste.js';
import { BUNTLAUB, NADEL, RINDE, BACKSTEIN, BRUCHSTEIN, QUADER } from '../../curve.js';

export function teil(w, d, h, bau, wand) {
  return { w, d, h, bau, wand };
}
// Dieses Teil ist gemauert: seine Wände (Teil.wand) und was sonst in einer der farben steht.
const gemauert = art => (t, ...farben) => ({ ...t, bau: b => b.mauerwerk([t.wand ?? [], farben].flat(), () => t.bau(b), art) });
/** Aus Backstein. */
export const klinker = gemauert(BACKSTEIN);
/** Aus Naturstein, unregelmäßig wie an einer alten Burg. */
export const bruchstein = gemauert(BRUCHSTEIN);
/** Aus gerade behauenen Steinen in Lagen. */
export const quader = gemauert(QUADER);
// Seine Dächer tragen Ziegel oder Schiefer wie die Häuser daneben, auch wo ein Modell sie nur glatt anlegt (gedeckt, citycore.js).
function mitZiegeln(b, bau) {
  const vorher = b.ziegeldach;
  b.ziegeldach = true;
  bau(b);
  b.ziegeldach = vorher;
}
/** Auch vor diesem Teil sollen keine Marktstände stehen (layout.js): Sie verdeckten Portal, Haustür oder Wasser. */
export const davorFrei = t => ({ ...t, davorFrei: true });
/** Teil, für das der Ort bekannt ist. Es steht rechts am Platz (rechts, weil der Wagen von dort kommt), und davor bleibt es frei. */
export const bauwerk = (w, d, h, bau) => ({ ...teil(w, d, h, b => mitZiegeln(b, bau)), bekannt: true });

/** Das Kopfsteinpflaster des Platzes in den Hof oder unter die Markisen fortsetzen (street.js, plaza:kopf). */
export function platzpflaster(F, links, rechts, vorn, hinten) {
  const [a, dunkel] = PAVES.kopf.slab;
  const licht = mix(a, FASSADE.weiss, 0.08);
  const y = 0.12;
  for (let z = vorn; z > hinten; z -= 2) {
    const z1 = Math.max(z - 2, hinten);
    for (let x = links; x < rechts; x += 2) {
      const x1 = Math.min(x + 2, rechts);
      const farbe = Math.round((x + z) / 2) % 2 ? licht : dunkel;
      F.quad([x, y, z], [x1, y, z], [x1, y, z1], [x, y, z1], farbe, { flat: true });
    }
  }
}

export function platz(key, title, ...teile) {
  const w = teile.reduce((sum, t) => sum + t.w, 0);
  const d = Math.max(...teile.map(t => t.d));
  const h = Math.round(Math.max(...teile.map(t => t.h)) * 100) / 100;
  const laub = teile.some(t => t.laub);
  landmark('platz-' + key, { laub, places: [key], slot: 'square', title, frei: teile.at(-1).bekannt || (teile.at(-1).davorFrei && 'stand'), strahler: 0 }, b => {
    let x = -w / 2;
    // Jedes zweite Teil 4 cm weiter hinten: Dachstirnen und Wände von Nachbarn lägen sonst in einer Ebene und flimmerten
    for (const [i, t] of teile.entries()) {
      b.at(x + t.w / 2, 0, i % 2 ? -0.04 : 0, 0, () => b.teil(t.bau));
      x += t.w;
    }
    return { w, d, h };
  });
}

/**
 * Sockel rund um einen Bau von w mal d Metern (seine Mitte ist hier der Nullpunkt), h hoch und vor Meter breiter als die Wand. Vor den Toren
 * bleibt er offen, sonst liefe er quer durch die Durchfahrt. tore: [Seite, Mitte, halbe Breite], Seite 0 vorn, 1 rechts, 2 hinten, 3 links;
 * die Mitte zählt nach rechts, wenn man davor steht.
 */
export function sockelMitTor(F, w, d, h, vor, farbe, tore) {
  const ecken = [0, 1, 2, 3].flatMap(i => {
    const [halb, tief] = i % 2 ? [d / 2, w / 2] : [w / 2, d / 2];
    const kerben = tore.filter(([seite]) => seite === i).flatMap(([, m, g]) => [[m - g, vor], [m - g, -0.05], [m + g, -0.05], [m + g, vor]]);
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][i];
    return [[-halb - vor, vor], ...kerben].map(([x, z]) => [x * c + (tief + z) * s, (tief + z) * c - x * s]);
  });
  prism(F, ecken, 0, h, farbe, { bottom: false });
}

// Hausbreite und Traufhöhe in Metern. Dieselben Fensterraster in beiden Stufen,
// die kleinen Sprossen, Simse, Balken und Geländer erst im Vorbeifahren.
// Giebelhäuser, Speicher und Fabriken in Backsteinrot sind gemauert wie die Häuser des Orts daneben. Bei Kirchen,
// Palästen und Türmen sagt es klinker: Manche sind aus rotem Sandstein.
export function haus(art, w, h, wand, dach = P.roof[1]) {
  const t = { ...gebaeude(art, w, h, wand, dach), davorFrei: art === 'kirche' || art === 'fach' };
  return wand === P.brick && ['giebel', 'stufen', 'speicher', 'werk'].includes(art) ? klinker(t) : t;
}
function gebaeude(art, w, h, wand, dach) {
  const flach = ['glas', 'hotel', 'flach', 'werk'].includes(art);
  const giebel = ['fach', 'giebel', 'holz', 'stufen', 'speicher'].includes(art);
  const rh = art === 'werk' ? 2.8 : flach ? 0.6 : giebel ? w * 0.58 : art === 'alm' ? 2.8 : 4.6;
  const d = 9;
  return teil(w, d + 2, h + rh + 0.3, b => b.at(0, 0, -1.6, 0, () => {
    const { F, G } = b;
    const r = w / 2;
    const fach = art === 'fach';
    const stufen = art === 'stufen';
    const bogen = ['lauben', 'palais', 'kirche'].includes(art);
    const n = Math.max(2, Math.round(w / (bogen ? 3.5 : 2.9)));
    const etagen = art === 'kirche' ? 1 : Math.max(2, Math.round(h / 3.8));
    const dy = h / etagen;
    const balken = art === 'alm' ? P.timber : dach;
    // Wand und Giebel sind ein Stück: Zwischen zwei Körpern blitzte auf Traufhöhe eine punktierte Naht
    if (giebel) F.extrude([[-r, 0], [r, 0], [r, h], [0, h + rh], [-r, h]], -d, 0, wand, { g: [0.8, 1.05] });
    else F.box(0, 0, -d / 2, w, h, d, wand, { g: [0.8, 1.05] });
    // unter den Lauben geht man hindurch: Der Sockel steht nur an ihren Pfeilern
    if (art === 'lauben') b.at(0, 0, -d / 2, 0, () => sockelMitTor(F, w, d, 0.55, 0.07, P.stone, Array.from({ length: n }, (_, i) => [0, (i - (n - 1) / 2) * w / n, w / n * 0.39 + 0.11])));
    else F.box(0, 0, -d / 2, w + 0.14, 0.55, d + 0.14, P.stone);
    if (flach) {
      F.box(0, h, -d / 2, w + 0.5, 0.6, d + 0.6, dach);
      if (art === 'werk') {
        b.dach(() => {
          for (let i = 0; i < 3; i++) F.extrude([[-r + i * w / 3, h + 0.6], [-r + (i + 1) * w / 3, h + 0.6 + 2.2],
            [-r + (i + 1) * w / 3, h + 0.6]], -d, 0, P.steel);
        });
      }
    } else if (giebel) {
      b.gable(0, h, -d / 2, w, d, rh, dach, { axis: 'z', og: stufen ? -0.1 : 0.35 });
      if (stufen) {
        // (die Abdeckung der Stufen läuft vor dem Giebelfenster nicht durch, sie endet links und rechts an seinem Rahmen)
        const fenster = w * 0.085 + 0.2;
        for (let i = 0; i < 5; i++) {
          const y = h + i * rh / 5;
          const breit = w * (1 - i / 5) + 0.18;
          F.box(0, y, 0.18, w * (1 - i / 5), rh / 5, 0.5, wand);
          const oben = y + rh / 5 - 0.18;
          if (oben > h + 0.36 + rh * 0.47 + 0.15) F.box(0, oben, 0.18, breit, 0.21, 0.7, P.chalk);
          else for (const s of [-1, 1]) F.box(s * (breit / 2 + fenster) / 2, oben, 0.18, breit / 2 - fenster, 0.21, 0.7, P.chalk);
        }
      }
      if (fach) {
        timberGable(b, w, h, rh);
        for (const x of w < 11 ? [0] : [-0.95, 0.95]) b.win(x, h + 0.62, w < 11 ? 1.2 : 1.05, Math.min(1.75, rh * 0.5 - 1), { cross: 2 });
      } else b.at(0, h + 0.36, stufen ? 0.43 : 0, 0, () => archWin(b, 0, 0, w * 0.17, rh * 0.47, { frame: P.chalk, licht: b.brennt(0, 0) }));
    } else {
      b.dach(() => F.frust(0, h, -d / 2, w + 0.66, d + 0.96, Math.max(w - 6, 1), 0.45, rh, dach, { g: [0.76, 1.12] }));
      if (art === 'palais') {
        F.extrude([[-w * 0.33, h], [w * 0.33, h], [0, h + 3.3]], -2.6, 0.6, wand);
        F.box(0, h - 0.3, 0.1, w * 0.72, 0.45, 1.4, P.chalk);
        b.at(0, 0, 0.6, 0, () => clock(b, 0, h + 1.3, 0.85));
      }
    }
    b.sides(w, d, (breite, seite) => {
      const vorn = seite === 'f';
      const spalten = vorn ? n : 3;
      const dx = breite / spalten;
      // Balken und Balkone enden kurz vor den Hausecken: vorn 3 cm, an den Seiten 10 cm (in der Wand eines Nachbarn).
      // Ihre Stirnseiten lägen sonst in der Ebene der nächsten Wand und flimmerten
      const lang = breite - (vorn ? 0.06 : 0.2);
      for (let j = 0; j < etagen; j++) {
        const y = j * dy;
        const tuer = i => vorn && !j && !b.ohneTuer && i === Math.floor(spalten / 2);
        if (art === 'glas' || art === 'werk') {
          G.box(0, y + 0.9, 0, breite + 0.05, dy - 1.2, 0.16, P.glassDark, { g: [1.32, 0.76], skip: 'f' });
          b.glasband(0, y + 0.9, 0.08, breite + 0.05, dy - 1.2, P.glassDark, spalten, { g: [1.32, 0.76] });
          if (!b.lod) for (let i = 0; i <= spalten; i++) F.box(-breite / 2 + i * dx, y + 0.85, 0.08, 0.17, dy - 1.1, 0.16, P.steel);
          continue;
        }
        for (let i = 0; i < spalten; i++) {
          const x = (i - (spalten - 1) / 2) * dx;
          if (vorn && !j && art === 'lauben') {
            // (2 cm vor der Wand: Der Rahmen läge sonst in der Ebene des Sockels und flimmerte)
            b.at(0, 0, 0.02, 0, () => archWin(b, x, 0, dx * 0.78, dy - 0.2, { tor: true, cross: 0, pane: P.walnut, frame: P.chalk }));
          } else if (tuer(i)) {
            F.box(x, 0, 0.1, dx * 0.67, Math.min(4, dy * 0.8), 0.26, P.door[0]);
            F.box(x, Math.min(4, dy * 0.8), 0.2, dx * 0.88, 0.22, 0.78, dach);
          } else if (bogen || art === 'speicher') {
            archWin(b, x, y + 0.78, dx * 0.54, dy - 1.2, { frame: P.chalk, pointed: art === 'kirche', licht: art !== 'kirche' && b.brennt(x, y) });
          } else {
            b.win(x, y + 0.79, dx * 0.46, dy - 1.32, { cross: 2, shutter: art === 'land' ? P.patina : null });
          }
        }
        // Fachwerk wie an den Häusern der Straße: Ständer neben den Fenstern, Streben nur in den freien Feldern
        if (fach) timber(b, breite, j ? y : 0.56, y + dy, Array.from({ length: spalten }, (_, i) => [(i - (spalten - 1) / 2) * dx, dx * (tuer(i) ? 0.56 : 0.46)]));
        if (art === 'holz') {
          F.box(0, y + 0.23, 0.08, lang, 0.26, 0.26, P.timber);
          // (an den Seiten 1 cm schmaler: Der Eckbalken ragt vor das Nachbarhaus, in die Ebene seiner Fensterläden)
          // (ganz oben enden sie in der Dachplatte)
          for (let i = 0; i <= spalten; i++) F.box(i * dx - breite / 2, y + 0.34, 0.04, vorn ? 0.18 : 0.17, dy - (j === etagen - 1 ? 0.47 : 0.34), 0.21, P.timber);
        }
        if ((art === 'alm' || art === 'hotel') && j) {
          F.box(0, y - 0.2, 0.46, lang, 0.25, 1.25, balken);
          F.box(0, y + 0.84, 1, lang, 0.16, 0.16, balken);
          const pfosten = b.lod ? 4 : spalten * 5;
          for (let i = 0; i <= pfosten; i++) F.box((lang - 0.14) * (i / pfosten - 0.5), y, 1, 0.14, 0.85, 0.14, balken);
          if (art === 'alm') F.box(0, y + 0.56, 1.15, breite * 0.75, 0.37, 0.36, P.red);
        }
      }
      if (art === 'palais') {
        // (an den Seiten halb in der Wand: Dort steht das Dach nur 33 cm über, weiter vorn kam die Säule oben am Dachrand wieder heraus)
        for (let i = 0; i <= spalten; i++) F.cyl(i * dx - breite / 2, 0, vorn ? 0.16 : 0.02, 0.35, 0.28, h, P.chalk, { seg: 8 });
      }
    }, 'frl');
  }), wand);
}

// Höhe einschließlich Turmhelm. Die Zifferblätter und Schallfenster zeigen
// auch zur Einfahrt. Bei Rundtürmen sitzen die Fenster auf dem Achteck.
export function turm(art, w, h, wand, dach = P.darkMetal) {
  const rund = ['rund', 'zinnen', 'haube', 'kuppel', 'feuer'].includes(art);
  const r = w / 2;
  const helm = { rund: w, zinnen: 1.4, haube: w, kuppel: r * 1.24, feuer: 5, spitz: h * 0.43,
    uhr: w * 0.7, tor: w * 0.56, zwiebel: w * 1.17, wehr: 1.6, flach: 0.7, krone: w };
  const y = h - helm[art];
  return teil(w, w + 1, h, b => b.at(0, 0, -r - 0.55, 0, () => {
    const { F, G } = b;
    const oct = { seg: 8, facet: true, a0: Math.PI / 8, bottom: true };
    const kranz = (fuß, hoehe, farbe, extra) => {
      if (rund) F.cyl(0, fuß, 0, r + extra, r + extra, hoehe, farbe, oct);
      else F.box(0, fuß, 0, w + extra * 2, hoehe, w + extra * 2, farbe);
    };
    // Leuchtturm: die Farbringe sind der Schaft selbst (eine Auflage 3,5 cm davor flimmerte ab 380 m)
    if (art === 'feuer') [0, 0.18, 0.38, 0.58, 0.78].forEach((a, i, l) => kranz(y * a, y * ((l[i + 1] ?? 1) - a), i % 2 ? dach : wand, 0));
    else kranz(0, y, wand, 0);
    if (art === 'tor') sockelMitTor(F, w, w, 0.88, 0.22, P.stone, [0, 2].map(seite => [seite, 0, w * 0.305 + 0.37])); // (die Durchfahrt bleibt frei)
    else kranz(0, 0.88, P.stone, 0.22);
    kranz(y - 0.52, 0.5, dach, 0.32); // oben 2 cm unter der Plattform des Turms
    if (art === 'feuer') {
      kranz(y, 0.46, P.darkMetal, 0.98);
      F.cyl(0, y + 0.46, 0, r * 0.76, r * 0.76, 2.85, P.petrol, oct);
      G.cyl(0, y + 0.8, 0, r * 0.8, r * 0.8, 1.93, P.brass, { ...oct, licht: true });
      b.dach(() => F.cyl(0, y + 3.3, 0, r * 0.96, 0.1, 1.7, dach, oct));
      return;
    }
    const uhr = ['uhr', 'tor', 'zwiebel', 'krone'].includes(art);
    // Die Uhr eines Torturms sitzt zwischen Torbogen (mit Rahmen) und Traufe; bei niedrigen Türmen kleiner
    const torH = Math.min(y * 0.49, 7);
    const torOben = art === 'tor' ? torH + 0.91 : 0;
    const uhrR = Math.min(w * 0.26, (y - 0.62 - torOben) / 2.18);
    const uhrY = Math.max(y - w * 0.4 - 0.38, torOben + uhrR * 1.09);
    const glieder = rund ? 8 : 4;
    for (let i = 0; i < glieder; i++) b.at(0, 0, 0, i * 2 * Math.PI / glieder, () => {
      b.at(0, 0, rund ? r * Math.cos(Math.PI / 8) : r, 0, () => {
        if (art === 'spitz' && y > 8) {
          const fenster = Math.min(7, y * 0.36);
          for (const s of [-1, 1]) archWin(b, s * w * 0.18, y - fenster - 1.2, w * 0.2, fenster,
            { pointed: true, frame: P.stone, pane: P.petrol });
          if (y > 15) clock(b, 0, y - fenster - 1.8 - w * 0.17, w * 0.16);
        } else if (uhr) clock(b, 0, uhrY, uhrR);
        else if (y > 5) archWin(b, 0, y - 4.3, Math.min(1.7, w * 0.24), 3, { frame: P.stone, pane: P.walnut });
        if (art === 'tor' && i % 2 === 0) archWin(b, 0, 0, w * 0.61, torH + 0.38, { tor: true, pane: P.ink, fw: 0.38, cross: 0 });
        else if (!b.lod) for (let a = 2; a < y - (art === 'spitz' ? 13 : w * 0.85 + 1.6); a += 4) G.rect(0, a, 0.04, 0.44, 1.65, P.petrol);
      });
    });
    if (art === 'zinnen' || art === 'wehr') {
      for (let i = 0; i < glieder; i++) b.at(0, 0, 0, i * 2 * Math.PI / glieder, () => {
        for (const x of rund ? [0] : [-w / 3, 0, w / 3]) F.box(x, y, r - 0.38, w * 0.18, h - y, 0.82, wand);
      });
    } else if (art === 'flach') {
      kranz(y, h - y, wand, 0.12);
    } else if (art === 'krone') {
      b.dach(() => F.frust(0, y, 0, w + 0.6, w + 0.6, r, r, r, dach));
      G.lathe(0, y + r, 0, [[r * 0.6, 0], [r, r * 0.7], [r * 0.82, r * 0.78]], P.gold, oct);
      for (let i = 0; i < 8; i++) G.ball(Math.cos(i * Math.PI / 4) * r * 0.9, y + r * 1.745 + 0.3, Math.sin(i * Math.PI / 4) * r * 0.9, 0.42, P.gold);
    } else {
      if (art === 'zwiebel' || art === 'haube' || art === 'kuppel') {
        const prof = art === 'kuppel' ? dome(r + 0.2, h - y - 0.35) : onion(r * 0.88, h - y - 0.35);
        F.kuppel(0, y, 0, prof, dach, { seg: b.lod ? 8 : 16, bottom: true });
      } else if (rund) b.dach(() => F.cyl(0, y, 0, r + 0.45, 0.12, h - y - 0.35, dach, oct));
      else b.dach(() => F.frust(0, y, 0, w + 0.72, w + 0.72, 0.22, 0.22, h - y - 0.35, dach, { g: [0.8, 1.14] }));
      G.ball(0, h - 0.32, 0, 0.36, P.gold, { ws: 8, hs: 4 });
    }
  }), wand);
}

// Von unten offene Viadukte und Arkaden. Der Scheitel trägt bei
// Brückenhäusern das ganze Obergeschoss.
export function boegen(n, w, h, farbe, oben) {
  const d = oben ? oben.d + 0.4 : 6;
  return teil(w, d, h + (oben?.h ?? 0), b => {
    const dx = w / n;
    const pts = [[-w / 2, h - 0.3], [-w / 2, 0]]; // endet in der Deckplatte, nicht bündig mit ihr
    for (let i = 0; i < n; i++) {
      const [links, rechts, ...bogen] = arch((i - (n - 1) / 2) * dx, dx * 0.78, 0, h - 1.15, b.lod ? 5 : 10);
      pts.push(links, ...bogen.reverse(), rechts);
    }
    pts.push([w / 2, 0], [w / 2, h - 0.3]);
    b.F.extrude(pts, -d, -0.3, farbe);
    b.F.box(0, h - 0.6, -d / 2, w + 0.42, 0.6, d + 0.32, P.stone);
    // Eine Haustür führte hier oben ins Leere, an ihrer Stelle sitzt ein Fenster. Nur auf der Seebrücke geht man außen um das Haus herum
    if (oben) b.at(0, h, 0, 0, () => {
      const vorher = b.ohneTuer;
      b.ohneTuer = w - oben.w < 5;
      oben.bau(b);
      b.ohneTuer = vorher;
    });
  }, farbe);
}

export function baum(art, h) {
  const w = art === 'tanne' ? 5 : 7;
  const obst = art === 'kirsch' || art === 'obst';
  const t = teil(w, 9, h, b => {
    const { F } = b;
    if (art === 'tanne') {
      spruce(b, 0, 0, -4, 2.6, h);
      return;
    }
    // Die Kirsche blüht schon vor dem Laubaustrieb. Erst danach entscheidet das Blatt.
    const blume = obst && b.ortslaub?.bluete > 0;
    if (art !== 'palme' && !blume && b.ortslaub?.[obst ? 'obst' : 'buche'] < 0.5) {
      b.at(0, 0, -4, 0, () => kahlerBaum(b, obst ? 'obst' : 'buche', 3.25, h));
      return;
    }
    b.organisch(() => F.cyl(0, 0, -4, 0.45, 0.22, h * 0.8, P.trunk), RINDE);
    if (art === 'palme') {
      for (let i = 0; i < 8; i++) b.at(0, h * 0.79, -4, i * Math.PI / 4, () => {
        b.organisch(() => F.extrude([[0, -0.34], [2, 0.4], [3.8, -0.7], [2.4, 0.9], [1.5, 1.12], [0, 0.28]], -0.36, 0.36, P.crown[i % 4]), NADEL);
      });
    } else {
      const bunt = b.ortslaub?.[obst ? 'obstBunt' : 'bunt'] >= 0.5;
      const bluete = art === 'kirsch' ? P.blossom[0] : mix(P.blossom[1], P.blossom[0], 0.18);
      const col = blume ? bluete : bunt ? herbstton(obst) : P.crown[1];
      const form = blume || bunt ? BUNTLAUB : true;
      F.ball(0, h * 0.68, -4, 3.25, col, { sy: h * 0.1, ws: 9, hs: 5, laub: true, form });
      if (!b.lod) for (const x of [-1.6, 1.6]) F.ball(x, h * 0.58, -2.95, 1.85, col, { ws: 7, hs: 4, laub: true, form });
    }
  });
  t.laub = obst || art === 'linde';
  return t;
}
