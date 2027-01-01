// Die Häuser an der Straße im Westen und Süden Europas (24.12.2026): von der Stolpboerderij in Nordholland bis zum Trullo.
// Wie dorfhaeuser.js aus den Bauteilen in dorfbau.js; welche Gegend welche Häuser hat, steht in xxl/dorf.js.
import {
  hof, teil, mauer, ringhof, gauben, schmuckgiebel, krueppelwalm, laube, bogengang, tor, gemauert, eimer, kamin,
  oeffnungen as offnen,
  BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, STEIN, PAL, REET, HELL, mix,
} from './dorfbau.js';

const [ROT, ROTBRAUN] = BACKSTEINE.backstein;
const GRACHT = BACKSTEINE.gracht;
const GELB = BACKSTEINE.gelbklinker;
const WEISS = HOLZ.weiss;
const KALKSTEIN = STEIN.kalk; // Malta, Jerusalem, Cotswolds
const BRUCH = FASSADE.muschel;
const GRANIT = STEIN.grauwacke;
const TEER = PAL.darkMetal; // geteerter Sockel
const GERANIEN = [LACK.geranie, 0xe05a6e, LACK.geranie];

export const HAEUSER_SUED = {
  // --- Niederlande, Belgien, Nordfrankreich ----------------------------------------------------------------------------------
  // Stolpboerderij (Nordholland): ein Dach wie eine Pyramide über niedrigen Wänden, vorn ein Spiegel aus Ziegeln
  stolp: {
    dach: REET, mass: [17.5, 18],
    baue(b) {
      const fen = { w: 1, h: 1.45, rahmen: HOLZ.weiss, laden: HOLZ.gruen };
      const m = hof(b, {
        w: 17, d: 17, h: [2.5], sockel: 0.5, sockelCol: TEER, wand: [{ art: 'backstein', col: GRACHT[4] }], dach: { first: 'x', form: 'walm', rh: 10.6, oe: 0.5, t: 0.42 }, v: ['FFTFF'], s: ['F.f.G'], k: ['f.G.f'],
        fen, tuer: { w: 1.2, col: HOLZ.gruen, rahmen: HOLZ.weiss, licht: true }, tore: { w: 3, h: 2.6, col: HOLZ.gruen },
      });
      // Spiegel aus Dachpfannen auf der Vorderseite: von weitem weiter vor dem Reet, sonst flimmerte er
      const [z0, y0] = [m.S + 0.5, m.H + 0.05];
      const vor = b.weit ? 1.6 : b.lod ? 0.8 : 0.35;
      const q = (u, x) => [x, y0 + (m.H + m.rh - y0) * u + 0.1 * vor, z0 * (1 - u) + 0.07 * vor];
      b.dach(() => b.F.quad(q(0.02, -5.6), q(0.02, 5.6), q(0.5, 3.2), q(0.5, -3.2), DECKE.anthrazit), 0.01);
      b.F.box(0, m.H + m.rh - 1.2, 0, 0.9, 2.1, 0.9, ROTBRAUN, { skip: 'b' });
    },
  },
  // Niederländisches Haus: Klinker, steiles Dach, sehr große Fenster
  nlhaus: {
    dach: DECKE.hellrot, mass: [9.5, 12],
    baue(b) {
      hof(b, {
        w: 9, d: 11, h: [2.8, 0.7], wand: [{ art: 'backstein', col: GRACHT[2] }], dach: { first: 'z', rh: 5.4, oe: 0.4, og: 0.25 }, v: ['FTF'], s: ['F.F'], k: ['F.F'], gv: ['F', 'f'],
        fen: { w: 1.9, h: 1.7, rahmen: HOLZ.weiss, kreuz: 1 }, tuer: { w: 1.1, col: HOLZ.gruen, rahmen: HOLZ.weiss, licht: true }, schorn: [[0.25, -0.2, GRACHT[0]]],
      });
    },
  },
  // Rijtjeshuizen: eine Zeile aus drei gleichen Häusern
  rijtjes: {
    dach: DECKE.orange, mass: [19, 10.5],
    baue(b) {
      hof(b, {
        w: 18.6, d: 9.5, h: [2.8, 2.75], wand: [{ art: 'backstein', col: GRACHT[1] }], dach: { first: 'x', rh: 3.6, oe: 0.4, og: 0.15 }, v: ['TFTFTF', 'FFFFFF'], s: ['F', 'F'], k: ['FTFTFT', 'FFFFFF'],
        fen: { w: 2, h: 1.5, rahmen: HOLZ.weiss, kreuz: 1 }, tuer: { col: HOLZ.blau, rahmen: HOLZ.weiss, licht: true }, schorn: [[-0.33, 0, GRACHT[0]], [0.33, 0, GRACHT[0]]],
      });
      // weiße Brüstungsplatten zwischen den Geschossen
      for (const x of [-4.65, 1.55, 7.75]) b.F.box(x, 2.85, 4.75, 2.6, 0.88, 0.09, WEISS, { skip: 'bk' });
    },
  },
  // Langgevelboerderij (Brabant): Wohnung, Stall und Scheune in einer langen, niedrigen Reihe
  langgevel: {
    dach: REET, mass: [26.5, 10.5],
    baue(b) {
      hof(b, {
        w: 26, d: 9.5, h: [2.7], sockel: 0.55, sockelCol: TEER, wand: [{ art: 'backstein', col: GRACHT[4] }], dach: { first: 'x', form: 'krueppel', kw: 0.4, rh: 5.4, oe: 0.45, og: 0.25, t: 0.42 }, v: ['FFTFFf.B.'], s: ['f.f'], l: ['F.F'], k: ['F.F.f.f'],
        gs: ['f'], gl: ['FF'], fen: { w: 0.95, h: 1.35, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { w: 1.1, col: HOLZ.gruen, rahmen: HOLZ.weiss, licht: true }, tore: { w: 3.1, h: 2.7, col: 0x3d4a40, rahmen: WEISS }, schorn: [[-0.75, 0, ROT], [-0.15, 0, ROT]],
      });
    },
  },
  // Vierseithof in Flandern und Haspengau: weiß gekalkt, geteerter Sockel, das Bogentor zur Straße
  hoeve: {
    dach: DECKE.hellrot, mass: [30.5, 24.5],
    baue(b) {
      const [w, d, tief, H] = [30, 24, 7.5, 4.1];
      const wand = { art: 'backstein', col: WEISS };
      ringhof(b, w, d, tief, H, 3.6, { wand });
      if (!b.weit) b.F.box(0, 0, 0, w + 0.06, 0.6, d + 0.06, TEER, { skip: 'tb' });
      const fen = { w: 0.95, h: 1.4, rahmen: HOLZ.weiss, laden: HOLZ.gruen };
      for (const [ry, len, aus, muster] of [[0, w, d / 2, 'FF.FBf..f'], [Math.PI / 2, d, w / 2, 'f..f..f'], [Math.PI, w, d / 2, 'f..G..f'], [-Math.PI / 2, d, w / 2, 'F.F.F.F']]) {
        b.at(0, 0, 0, ry, () => b.at(0, 0, aus, 0, () => offnen(b, len, 0.5, H - 0.6, muster, { fen, vorn: ry === 0, tore: { w: 3.3, h: 2.8, col: HOLZ.gruen, rahmen: ROT, y: 0.02 } })));
      }
      for (const x of [-11, -5]) kamin(b, x, d / 2 - tief / 2, H + 3, H + 4.6, ROT);
    },
  },
  // Zeile in einem flämischen Dorf: drei schmale Backsteinhäuser, verschieden hoch und verschieden rot
  flandernreihe: {
    dach: DECKE.dunkelrot, mass: [20.5, 10.5],
    baue(b) {
      for (const [x, w, hoch, col, tuer] of [[-6.8, 6.8, [3, 2.8], ROT, HOLZ.weiss], [0, 6.8, [3.1, 3], GELB[1], HOLZ.gruen], [6.8, 6.8, [2.9, 2.6], GRACHT[0], HOLZ.braun]]) {
        teil(b, x, 0, 0, () => hof(b, {
          w, d: 9.5, h: hoch, wand: [{ art: 'backstein', col }], dach: { first: 'x', rh: 3.8, oe: 0.3, og: 0.02 }, v: ['FTF', 'FFF'], s: ['', ''], k: ['F.F', 'F.F'],
          fen: { w: 1.05, h: 1.55, rahmen: HOLZ.weiss, bank: STEIN.granit }, tuer: { col: tuer, rahmen: HOLZ.weiss, licht: true }, schorn: [[-0.8, 0, ROT]],
        }));
      }
    },
  },
  // Hof in der Picardie und der Champagne: Scheune aus Backstein mit Kreidebändern an der Straße, das Haus im Hof
  ferme: {
    dach: DECKE.schieferhell, mass: [26.5, 21.5],
    baue(b) {
      const wand = [{ art: 'backstein', col: ROTBRAUN }];
      teil(b, 0, 6.2, 0, () => hof(b, {
        w: 26, d: 8.5, h: [4], wand, dach: { first: 'x', rh: 4, oe: 0.35, og: 0.2 }, v: ['f.f.B.f'], s: ['f'], k: ['f.f.B.f'], gs: ['f'], fen: { rahmen: FASSADE.sand }, tore: { w: 3.5, h: 3.3, col: LACK.taube, rahmen: FASSADE.sand },
      }));
      if (!b.weit) for (const y of [1.3, 2.9]) for (const [x, w] of [[-6.5, 12.6], [9.4, 6.9]]) b.G.rect(x, y, 10.46, w, 0.22, FASSADE.sand);
      teil(b, -4, -5.5, 0, () => hof(b, {
        w: 15, d: 9, h: [2.9, 2.7], wand, dach: { first: 'x', form: 'walm', rh: 4, oe: 0.35 }, v: ['FFTFF', 'FFFFF'], s: ['F', 'F'], k: ['F.F.F', 'F.F.F'], fen: { w: 1, h: 1.5, rahmen: HOLZ.weiss, laden: LACK.taube }, tuer: { col: LACK.taube, rahmen: FASSADE.sand },
        schorn: [[-0.5, 0, ROT], [0.5, 0, ROT]],
      }));
    },
  },
  // Pavillon: das freistehende Haus der französischen Vororte und Dörfer
  pavillon: {
    dach: DECKE.terra, mass: [14, 10.5],
    baue(b) {
      const m = hof(b, {
        w: 13.5, d: 9.5, h: [2.9], sockel: 0.5, wand: [{}], dach: { first: 'x', form: 'krueppel', kw: 0.35, rh: 4.8, oe: 0.45, og: 0.3 }, v: ['FTF.G'], s: ['F.F'], k: ['F.F.F'], gs: ['F'],
        fen: { w: 1.2, h: 1.35, rahmen: HOLZ.weiss, laden: HOLZ.weiss, kreuz: 2 }, tuer: { col: HOLZ.braun, rahmen: HOLZ.weiss }, tore: { w: 2.6, h: 2.2, col: PAL.birch, y: 0.02 }, schorn: [[-0.7, 0.1, FASSADE.sandstein]],
      });
      gauben(b, m, [-3.3, 0.6], 0.24, { w: 1.3, h: 1.25, rahmen: HOLZ.weiss });
    },
  },
  // Dorfhaus der Île-de-France und Burgunds: heller Stein, zwei Geschosse, Schieferdach mit Gauben, Kamine in den Giebeln
  bourghaus: {
    dach: DECKE.schiefer, mass: [13.5, 10],
    baue(b) {
      const m = hof(b, {
        w: 13, d: 9, h: [3.1, 2.9], sockel: 0.4, wand: [{}], dach: { first: 'x', rh: 4.6, oe: 0.3, og: 0.1 }, v: ['FFTFF', 'FFFFF'], s: ['F', ''], k: ['F.F.F', 'F.F.F'],
        fen: { w: 1.05, h: 1.65, rahmen: HOLZ.weiss, laden: 0x8fa3a6, kreuz: 2 }, tuer: { w: 1.2, col: 0x5d7b84, rahmen: FASSADE.sand, licht: true }, schorn: [[-0.93, 0, ROTBRAUN], [0.93, 0, ROTBRAUN]],
      });
      gauben(b, m, [-3.6, 0, 3.6], 0.22, { w: 1.2, h: 1.3, rahmen: HOLZ.weiss, wand: FASSADE.sand });
    },
  },
  // Longère: niedriges langes Haus aus Bruchstein (Bretagne, Westfrankreich, Gascogne)
  longere: {
    dach: DECKE.schiefer, mass: [22.5, 8],
    baue(b) {
      const m = hof(b, {
        w: 22, d: 7.5, h: [2.8], sockel: 0.1, wand: [{ art: 'bruch', col: BRUCH }], dach: { first: 'x', rh: 3.9, oe: 0.25, og: 0.05 }, v: ['FTF.fTFB'], s: ['f'], k: ['F..F..f'],
        fen: { w: 0.95, h: 1.25, rahmen: HOLZ.weiss, laden: HOLZ.blau }, tuer: { col: HOLZ.blau, rahmen: FASSADE.travertin }, tore: { w: 2.6, h: 2.5, col: HOLZ.blau, rahmen: FASSADE.travertin }, schorn: [[-0.95, 0, BRUCH], [0.3, 0, BRUCH], [0.95, 0, BRUCH]],
      });
      gauben(b, m, [-7, -1.4, 4.2], 0.16, { w: 1.2, h: 1.2, rahmen: HOLZ.weiss, art: 'bruch', wand: BRUCH });
    },
  },
  // Chaumière (Normandie): Fachwerk, Reet und Augengauben
  chaumiere: {
    dach: REET, mass: [19, 9.5],
    baue(b) {
      const m = hof(b, {
        w: 18, d: 8, h: [2.8], sockel: 0.4, wand: [{ col: WEISS, fach: 'gitter', holz: HOLZ.dunkel }], dach: { first: 'x', form: 'krueppel', kw: 0.45, rh: 5, oe: 0.55, og: 0.4, t: 0.5 }, v: ['FFTF.F'], s: ['F'], k: ['F.F.F'], gs: ['F'],
        fen: { w: 0.95, h: 1.2, rahmen: HOLZ.weiss, blumen: GERANIEN }, tuer: { col: HOLZ.braun, rahmen: HOLZ.dunkel }, schorn: [[-0.5, 0, ROT], [0.6, 0, ROT]],
      });
      gauben(b, m, [-4.5, 0, 4.5], 0.24, { form: 'auge', w: 1.2, h: 0.9, wand: WEISS, rahmen: HOLZ.weiss, col: REET });
    },
  },
  // --- Provence bis Portugal ---------------------------------------------------------------------------------------------------
  // Mas: Bruchstein, flaches Dach aus Mönch und Nonne, blaue Läden, ein niedriger Anbau
  mas: {
    dach: DECKE.moench, mass: [21.5, 10.5],
    baue(b) {
      const wand = [{ art: 'bruch', col: FASSADE.sandstein }];
      const fen = { w: 0.95, h: 1.4, rahmen: FASSADE.sand, laden: LACK.himmel };
      teil(b, -3, 0, 0, () => hof(b, {
        w: 15, d: 10, h: [3, 2.7], sockel: 0.1, wand, dach: { first: 'x', rh: 2.1, oe: 0.35, og: 0.1, t: 0.2 }, v: ['F.TF.F', 'F.FF.F'], s: ['', ''], k: ['f..f..f', '.f..f.'], l: ['F', 'f'], fen, tuer: { w: 1.2, col: LACK.himmel, rahmen: FASSADE.sand }, schorn: [[-0.8, 0.1, FASSADE.sandstein]],
      }));
      teil(b, 7.4, -0.6, 0, () => hof(b, { w: 6.2, d: 8, h: [3.2], sockel: 0.1, wand, dach: { first: 'x', rh: 1.6, oe: 0.35, og: 0.1, t: 0.2 }, v: ['B'], s: ['f'], k: ['f'], fen, tore: { w: 2.8, h: 2.7, col: HOLZ.braun, rahmen: FASSADE.sand } }));
    },
  },
  // Bastide und Villa: ockerfarbener Putz, Walmdach, Läden in Lavendel und Salbei
  bastide: {
    dach: DECKE.moench, mass: [14.5, 12],
    baue(b) {
      hof(b, {
        w: 14, d: 11, h: [3.1, 2.9], wand: [{}], dach: { first: 'x', form: 'walm', rh: 2.3, oe: 0.55, t: 0.2 }, v: ['FFTFF', 'FFFFF'], s: ['F.F', 'F.F'], k: ['F.F.F', 'F.F.F'],
        fen: { w: 1, h: 1.6, rahmen: FASSADE.creme, laden: FASSADE.blech }, tuer: { w: 1.3, col: FASSADE.blech, rahmen: FASSADE.sand, licht: true }, schorn: [[0.5, 0, FASSADE.sandstein]],
      });
    },
  },
  // Einstöckige Villa am Mittelmeer
  villa: {
    dach: DECKE.terra, mass: [18.5, 11.5],
    baue(b) {
      teil(b, 2, 0, 0, () => hof(b, {
        w: 14, d: 9, h: [2.9], wand: [{}], dach: { first: 'x', rh: 2, oe: 0.45, og: 0.35, t: 0.2 }, v: ['.FTF.F'], s: ['F'], k: ['F.F.F'], fen: { w: 1.3, h: 1.3, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { col: HOLZ.braun }, schorn: [[0.6, 0, WEISS]],
      }));
      teil(b, -6.4, 1, 0, () => hof(b, { w: 5.2, d: 9, h: [3], wand: [{}], dach: { first: 'z', rh: 1.3, oe: 0.4, og: 0.3, t: 0.2 }, v: ['F'], s: [''], l: ['F.F'], k: ['f'], fen: { w: 1.6, h: 1.5, rahmen: HOLZ.weiss, laden: HOLZ.gruen } }));
    },
  },
  // Masía (Katalonien, Balearen): breiter Giebel aus Stein, Bogentor, drei Bogenfenster darüber
  masia: {
    dach: DECKE.moench, mass: [15.5, 13.5],
    baue(b) {
      hof(b, {
        w: 15, d: 13, h: [3.1, 2.8], sockel: 0.1, wand: [{ art: 'bruch', col: FASSADE.sandstein }], dach: { first: 'z', rh: 2.6, oe: 0.45, og: 0.3, t: 0.2 }, v: ['F.B.F', 'FFFFF'], s: ['f.f', 'F.F'], k: ['f.f', 'F.F'], gv: ['f'],
        fen: { w: 0.95, h: 1.35, rahmen: FASSADE.sand, laden: HOLZ.gruen }, tore: { w: 2.4, h: 2.7, col: HOLZ.braun, rahmen: FASSADE.sand }, schorn: [[-0.4, 0, STEIN.gelbsand]],
      });
    },
  },
  // Cortijo (Andalusien, Kastilien): weiße niedrige Flügel um einen Hof, ein Turm am Tor
  cortijo: {
    dach: DECKE.moench, mass: [30.5, 24.5],
    baue(b) {
      const [w, d, tief, H] = [30, 24, 6.5, 3.6];
      ringhof(b, w, d, tief, H, 1.7, { t: 0.18, oe: 0.35 });
      const fen = { w: 0.8, h: 1.1, rahmen: HOLZ.braun };
      for (const [ry, len, aus, muster] of [[0, w, d / 2, 'f.F..B..F.f'], [Math.PI / 2, d, w / 2, 'f..F..f'], [Math.PI, w, d / 2, 'f..G..f'], [-Math.PI / 2, d, w / 2, 'f..F..f']]) {
        b.at(0, 0, 0, ry, () => b.at(0, 0, aus, 0, () => offnen(b, len, 0.3, H - 0.5, muster, { fen, vorn: ry === 0, tore: { w: 2.8, h: 2.6, col: HOLZ.braun, rahmen: 0xd8b070, y: 0.02 } })));
      }
      teil(b, 6.5, d / 2 - 3, 0, () => {
        hof(b, { w: 4.6, d: 5.6, h: [3.6, 2.8], sockel: 0, wand: [{}], dach: { first: 'x', form: 'walm', rh: 1.3, oe: 0.35, t: 0.18 }, v: ['', 'F'], s: [''], k: ['', 'F'], fen: { w: 0.9, h: 1.3, rahmen: 0xd8b070 } });
        // (an den Seiten über dem First der Flügel: Ein Fenster in derselben Höhe steckte halb in ihrem Dach, R84-A163)
        for (const s of [-1, 1]) b.at(0, 0, 0, (s * Math.PI) / 2, () => b.at(0, 0, 2.3, 0, () => offnen(b, 2.4, 4.45, 2, 'f', { fen: { rahmen: 0xd8b070 }, vorn: false })));
      });
    },
  },
  // Dorfhaus der Meseta: Ziegel und Lehm in Ocker, Balkone aus Eisen
  mesetahaus: {
    dach: DECKE.terra, mass: [12.5, 11],
    baue(b) {
      hof(b, {
        w: 12, d: 10, h: [3, 2.8], sockel: 0.6, sockelCol: FASSADE.muschel, wand: [{}], dach: { first: 'x', rh: 2.3, oe: 0.5, og: 0.15, t: 0.2 }, v: ['F.TF', 'F.FF'], s: ['f', 'f'], k: ['f..f', 'F..F'], fen: { w: 0.95, h: 1.45, rahmen: HOLZ.braun }, tuer: { w: 1.3, col: HOLZ.braun, rahmen: STEIN.gelbsand },
        schorn: [[0.6, 0, STEIN.gelbsand]],
      });
      if (!b.weit) for (const x of [-4.5, 1.5, 4.5]) b.F.box(x, 3.75, 5.25, 1.5, 0.75, 0.45, DECKE.pech, { skip: 'k', g: [0.7, 1] });
    },
  },
  // Monte (Alentejo): lang, niedrig, weiß, blaue Bänder, der breite Kamin
  monte: {
    dach: DECKE.moench, mass: [20.5, 9.5],
    baue(b) {
      const BLAU = LACK.kornblume;
      hof(b, {
        w: 20, d: 7.5, h: [3.2], sockel: 0.7, sockelCol: BLAU, wand: [{ col: WEISS }], dach: { first: 'x', rh: 2, oe: 0.3, og: 0.1, t: 0.2 }, v: ['f..F.Tf.F'], s: ['f'], k: ['f...f..f'], fen: { w: 0.8, h: 1.1, rahmen: BLAU }, tuer: { col: HOLZ.gruen, rahmen: BLAU },
      });
      b.F.box(-5.4, 0, 4.1, 2.6, 6.6, 1.1, WEISS, { skip: 'b', g: [0.92, 1.02] });
      b.F.box(-5.4, 6.6, 4.1, 2.9, 0.22, 1.4, BLAU);
      for (const s of [-1, 1]) if (!b.weit) b.F.box(s * 9.9, 0.3, 3.7, 0.5, 3.2, 0.16, BLAU, { skip: 'tb' });
    },
  },
  // Galicien, Kantabrien: Granit, verglaste weiße Galerie im Obergeschoss
  galerihaus: {
    dach: DECKE.terra, mass: [13.5, 10],
    baue(b) {
      hof(b, {
        w: 13, d: 9.5, h: [3, 2.8], sockel: 0.1, wand: [{ art: 'quader', col: GRANIT }, {}], dach: { first: 'x', rh: 2.6, oe: 0.55, og: 0.2, t: 0.2 }, v: ['FTFB', ''], s: ['f', 'F'], k: ['f.f', 'F.F'], fen: { w: 1, h: 1.4, rahmen: HOLZ.weiss }, tuer: { col: HOLZ.gruen, rahmen: GRANIT },
        tore: { w: 2.4, h: 2.6, col: HOLZ.gruen, rahmen: GRANIT }, schorn: [[-0.5, 0, WEISS]],
      });
      b.at(0, 0, 4.75, 0, () => {
        b.F.box(0, 3.1, 0.5, 10.6, 2.75, 1, HOLZ.weiss, { skip: 'k', g: [0.95, 1.02] });
        b.at(0, 0, 1, 0, () => offnen(b, 10.4, 3.5, 2.3, 'FFFFFFF', { fen: { w: 1.15, h: 1.6, rahmen: HOLZ.weiss, kreuz: 2 }, vorn: false }));
      });
    },
  },
  // --- Italien, Malta, Kroatien ------------------------------------------------------------------------------------------------
  // Casa colonica (Toskana): Kubus aus Stein, flaches Walmdach mit dem Taubenturm, Bögen im Erdgeschoss
  colonica: {
    dach: DECKE.moench, mass: [16.5, 13.5],
    baue(b) {
      const wand = [{ art: 'bruch', col: STEIN.gelbsand }];
      const m = hof(b, {
        w: 16, d: 13, h: [3.1, 2.9], sockel: 0.1, wand, dach: { first: 'x', form: 'walm', rh: 2.5, oe: 0.5, t: 0.2 }, v: ['FBBTF', 'FFFFF'], s: ['f.f', 'F.F'], k: ['f.f.f', 'F.F.F'], fen: { w: 0.9, h: 1.35, rahmen: FASSADE.duene, laden: HOLZ.laerche }, tuer: { w: 1.1, col: HOLZ.braun, rahmen: FASSADE.duene },
        tore: { w: 2.5, h: 2.6, col: HOLZ.dunkel, rahmen: FASSADE.duene },
      });
      teil(b, 0, 0, 0, () => hof(b, { w: 4, d: 4, h: [m.H + 2.9], sockel: 0, wand: [{ art: 'bruch', col: STEIN.gelbsand }], dach: { first: 'x', form: 'walm', rh: 1.1, oe: 0.35, t: 0.18 } }));
      if (!b.weit) for (const ry of [0, Math.PI]) b.at(0, 0, 0, ry, () => b.at(0, 0, 2, 0, () => tor(b, 0, m.H + 1.7, 1.1, 1.3, HOLZ.dunkel, { bogen: true, offen: true })));
    },
  },
  // Cascina (Poebene): langer Hof aus Backstein, links Wohnung, rechts die offene Scheune auf Pfeilern
  cascina: {
    dach: DECKE.terra, mass: [30.5, 12],
    baue(b) {
      const back = { art: 'backstein', col: PAL.brick };
      teil(b, -8.5, 0, 0, () => hof(b, {
        w: 13, d: 11, h: [3.1, 2.9], wand: [{}], dach: { first: 'x', rh: 2.6, oe: 0.5, og: 0.25, t: 0.2 }, v: ['FFTFF', 'FFFFF'], s: ['', ''], l: ['F.F', 'F.F'], k: ['F.F.F', 'F.F.F'], fen: { w: 0.95, h: 1.45, rahmen: FASSADE.sand, laden: HOLZ.gruen }, tuer: { w: 1.2, col: HOLZ.gruen, rahmen: FASSADE.sand },
        schorn: [[-0.5, 0, ROT]],
      }));
      const [x0, w] = [-2, 17];
      const H = 6;
      b.at(x0 + w / 2, 0, 0, 0, () => {
        // Rückwand und Giebel, vorn der Bogengang mit dem Heu dahinter
        const [P, c] = eimer(b, back.col);
        gemauert(b, 'backstein', c, () => P.box(0, 0, 0, w, H, 11, c, { skip: 'tbf', g: [0.9, 1.02] }));
        b.at(0, 0, 5.5, 0, () => bogengang(b, -w / 2, w / 2, H, 4, { t: 0.7, ...back, pfeiler: 0.9, scheitel: 0.7, tief: 3.5 }));
        b.F.box(0, 0, 1.2, w - 1, 2.6, 1.4, PAL.hay, { skip: 'bk', g: [0.8, 1] });
        // die rechte Wand von innen: Durch den letzten Bogen sah man an ihr vorbei ins Freie
        if (!b.weit) {
          b.at(w / 2 - 0.02, 0, 3.45, -Math.PI / 2, () => b.F.rect(0, 0, 0, 3.1, H - 0.1, PAL.brick, { k: 0.6 }));
          // … und der Heuboden darüber: Zwischen der Rückwand und dem Dach war es offen
          b.F.quad([-w / 2, H - 0.1, 4.8], [-w / 2, H - 0.1, 1.95], [w / 2, H - 0.1, 1.95], [w / 2, H - 0.1, 4.8], HOLZ.dunkel, { k: 0.8 });
        }
        b.at(0, 0, 0, Math.PI / 2, () => {
          gemauert(b, 'backstein', c, () => P.extrude([[-5.5, H], [5.5, H], [0, H + 2.6]], -w / 2 + 0.01, w / 2 - 0.01, c, { sides: false }));
          krueppelwalm(b, 11, w, 0, H, 2.6, { kw: 0, oe: 0.5, og: 0.25, t: 0.2, first: true });
        });
      });
    },
  },
  // Palazzina: das Haus der italienischen Dörfer von heute, drei Geschosse, grüne Läden, Balkone
  palazzina: {
    dach: DECKE.terra, mass: [14, 12.5],
    baue(b) {
      hof(b, {
        w: 13.5, d: 11.5, h: [2.9, 2.9, 2.8], sockel: 0.5, sockelCol: FASSADE.rosenstein, wand: [{}], dach: { first: 'x', form: 'walm', rh: 2, oe: 0.75, t: 0.2 }, v: ['FTFG', 'FFFF', 'FFFF'], s: ['F.F', 'F.F', 'F.F'], k: ['F.F.F', 'F.F.F', 'F.F.F'],
        fen: { w: 1.05, h: 1.5, rahmen: FASSADE.creme, laden: HOLZ.gruen }, tuer: { w: 1.2, col: HOLZ.braun, rahmen: FASSADE.creme, licht: true }, tore: { w: 2.5, h: 2.3, col: PAL.granite, y: 0.02 }, schorn: [[0.4, 0, STEIN.hellsand]],
      });
      if (!b.weit) for (const y of [3.4, 6.3]) {
        b.F.box(-3.4, y - 0.02, 6.25, 5.6, 0.16, 1.1, FASSADE.sand);
        b.F.box(-3.4, y + 0.14, 6.76, 5.6, 0.85, 0.05, LACK.oliv, { skip: 'b', g: [0.85, 1] });
        for (const s of [-1, 1]) b.F.box(-3.4 + s * 2.77, y + 0.14, 6.25, 0.05, 0.85, 1, LACK.oliv, { skip: 'b' });
      }
    },
  },
  // Masseria (Apulien, Sizilien): ein heller Block wie eine Burg, Zinnen, Bogentor, Außentreppe
  masseria: {
    dach: DECKE.kalkplatte, mass: [24.5, 17.5],
    baue(b) {
      const wand = [{ col: FASSADE.creme }];
      teil(b, 0, 1.5, 0, () => hof(b, {
        w: 15, d: 14, h: [3.8, 3.4], sockel: 0.1, wand, dach: { form: 'flach', brust: 0.8, belag: FASSADE.travertin }, v: ['f.B.f', 'F.F.F'], s: ['f.....', 'F.F'], l: ['.....f', 'F.F'], k: ['f.f', 'F.F'], fen: { w: 0.9, h: 1.5, rahmen: FASSADE.sandstein, laden: HOLZ.gruen }, tore: { w: 2.8, h: 3.1, col: HOLZ.gruen, rahmen: FASSADE.sandstein },
      }));
      // Zinnen
      if (!b.weit) for (let i = 0; i < 9; i++) b.F.box(-7 + i * 1.75, 8.1, 8.25, 0.85, 0.7, 0.5, FASSADE.creme, { skip: 'b' });
      for (const s of [-1, 1]) teil(b, s * 9.6, -1, 0, () => hof(b, { w: 4.8, d: 14, h: [3.3], sockel: 0.1, wand, dach: { form: 'flach', brust: 0.35, belag: FASSADE.travertin }, v: [s > 0 ? 'T' : 'F'], [s > 0 ? 's' : 'l']: ['f..f'], [s > 0 ? 'l' : 's']: [''], fen: { w: 0.8, h: 1.1, rahmen: FASSADE.sandstein }, tuer: { col: HOLZ.gruen } }));
    },
  },
  // Trulli (Itria-Tal): weiße Mauern, graue Kegel aus Kalkstein
  trulli: {
    dach: STEIN.grauwacke, mass: [14.5, 9.5],
    baue(b) {
      const n = b.weit ? 7 : b.lod ? 10 : 16;
      for (const [x, z, w, h, rh] of [[-4.4, 0.6, 5.2, 2.7, 4.2], [0.4, 1.6, 5.6, 2.9, 4.9], [4.6, 0.2, 4.8, 2.5, 3.8], [-1.6, -2.2, 4.6, 2.5, 3.6]]) {
        geschossklotz(b, x, z, w, h);
        const r = w * 0.52;
        b.dach(() => b.R.lathe(x, h - 0.1, z, [[r, 0], [r * 0.52, rh * 0.52], [0.24, rh]], HELL, { seg: n, g: [0.8, 1.08] }), 0);
        b.F.lathe(x, h + rh - 0.12, z, [[0.26, 0], [0.2, 0.32], [0, 0.64]], WEISS, { seg: b.lod ? 5 : 8 });
      }
      b.at(0.4, 0, 4.4, 0, () => offnen(b, 2.4, 0.02, 2.8, 'T', { tuer: { w: 1.1, col: HOLZ.gruen, rahmen: FASSADE.sandstein } }));
      for (const [x, z] of [[-4.4, 3.2], [4.6, 2.6]]) b.at(x, 0, z, 0, () => offnen(b, 2.4, 0.3, 2.2, 'f', { fen: { rahmen: HOLZ.gruen } }));
      b.at(-7, 0, 0.6, -Math.PI / 2, () => offnen(b, 3, 0.3, 2.2, 'f', { fen: { rahmen: HOLZ.gruen } }));
    },
  },
  // Malta: honiggelbe Kuben, flache Dächer, bunte Erker aus Holz (Gallarija)
  maltahaus: {
    dach: KALKSTEIN, mass: [16.5, 11.5],
    baue(b) {
      for (const [x, w, hoch, holz] of [[-4, 8, [3.2, 3], LACK.tanne], [4, 8, [3.4, 3, 2.6], HOLZ.falun]]) {
        teil(b, x, 0, 0, () => hof(b, {
          w, d: 11, h: hoch, sockel: 0.1, wand: [{ art: 'quader', col: KALKSTEIN }], dach: { form: 'flach', brust: 0.7, belag: FASSADE.travertin }, v: ['TF', '.F', 'FF'], s: ['f.f', 'F.F', 'F'], k: ['f.f', 'F.F', 'F'], fen: { w: 0.95, h: 1.5, rahmen: FASSADE.sand, laden: holz },
          tuer: { w: 1.2, col: holz, rahmen: FASSADE.sand, licht: true },
        }));
        b.at(x - w / 4, 0, 5.5, 0, () => {
          const y = hoch[0] + 0.35;
          b.F.box(0, y, 0.42, 2.1, 2.3, 0.84, holz, { skip: 'k', g: [0.9, 1.04] });
          b.at(0, 0, 0.84, 0, () => offnen(b, 2, y + 0.15, 2, 'FF', { fen: { w: 0.7, h: 1.1, rahmen: mix(holz, HELL, 0.35), kreuz: 1 }, vorn: false }));
        });
        if (!b.weit) b.F.cyl(x + w / 4, hoch.reduce((a, v) => a + v, 0) + 0.75, -2.5, 0.75, 0.75, 1.3, PAL.birch, { seg: b.lod ? 6 : 10 });
      }
    },
  },
  // Karst und Dalmatien: heller Kalkstein, flaches Ziegeldach, grüne Läden, Treppe außen
  karsthaus: {
    dach: DECKE.terra, mass: [12.5, 10],
    baue(b) {
      hof(b, {
        w: 12, d: 9.5, h: [2.9, 2.8], sockel: 0.1, wand: [{ art: 'bruch', col: FASSADE.travertin }], dach: { first: 'x', rh: 2.4, oe: 0.35, og: 0.1, t: 0.2 }, v: ['BTF.F', 'FFF.F'], s: ['f', 'F'], k: ['f.f', 'F.F'], fen: { w: 0.9, h: 1.3, rahmen: FASSADE.sand, laden: HOLZ.gruen }, tuer: { col: HOLZ.gruen, rahmen: FASSADE.sand },
        tore: { w: 2.2, h: 2.4, col: HOLZ.braun, rahmen: FASSADE.sand }, schorn: [[-0.6, 0, FASSADE.travertin]],
      });
    },
  },
  // Gorski kotar, Lika: Stein unten, Bretter oben, steiles Dach
  gorskihaus: {
    dach: DECKE.dunkelrot, mass: [12.5, 10.5],
    baue(b) {
      hof(b, {
        w: 12, d: 9.5, h: [2.7], sockel: 0.9, sockelCol: PAL.stone, wand: [{}], giebel: { art: 'holz', col: HOLZ.eiche, brett: 'auf' }, dach: { first: 'z', rh: 6, oe: 0.6, og: 0.6 }, v: ['FF.F'], s: ['F.TF'], k: ['F.F'], gv: ['F.F', 'f'], fen: { w: 0.95, h: 1.2, rahmen: HOLZ.weiss, blumen: GERANIEN },
        tuer: { col: HOLZ.braun }, schorn: [[0.2, 0, ROT]],
      });
      b.at(0, 0, 4.75, 0, () => laube(b, -3.6, 3.6, 3.75, { col: HOLZ.eiche, tief: 1, blumen: GERANIEN }));
    },
  },
  // Slawonien, Vojvodina: der Giebel mit dem Fensterpaar zur Straße, daneben das breite Tor, dahinter der lange Hof
  slawonienhof: {
    dach: DECKE.rot, mass: [15.5, 24.5],
    baue(b) {
      const m = teil(b, -3.5, 0, 0, () => hof(b, {
        w: 8, d: 24, h: [3.4], sockel: 0.6, sockelCol: STEIN.feldstein, wand: [{}], dach: { first: 'z', rh: 4, oe: 0.4, og: 0.03 }, v: ['FF'], s: ['.FT.F.T.F'], k: ['f'], fen: { w: 1.05, h: 1.6, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { col: HOLZ.gruen, rahmen: HOLZ.weiss }, schorn: [[0.2, 0.3, ROT]],
      }));
      b.at(-3.5, 0, 12.1, 0, () => {
        schmuckgiebel(b, m.S, m.H, m.rh, 'mission', { rand: HOLZ.weiss });
        offnen(b, 3, m.H + 0.2, 2, 'ff', { fen: { rahmen: HOLZ.weiss } });
      });
      b.at(0, 0, 11.8, 0, () => {
        mauer(b, 0.5, 7.5, 2.5, { deckel: DECKE.rot });
        b.at(0, 0, 0.02, 0, () => {
          tor(b, 4.6, 0.02, 3, 2.4, HOLZ.gruen);
          tor(b, 1.7, 0.02, 1.1, 2.1, HOLZ.gruen, { r: 0.12 });
        });
      });
    },
  },
};

/** Weiß gekalkter Klotz unter einem Trullo. */
function geschossklotz(b, x, z, w, h) {
  b.F.box(x, 0, z, w, h, w, WEISS, { skip: 'b', g: [0.86, 1.02] });
}
