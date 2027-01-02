// Die Häuser an der Straße (24.12.2026): Bauernhäuser, Scheunen und Siedlungshäuser, je Landschaft so, wie sie dort stehen.
// Bauteile in dorfbau.js; welche Gegend welche Häuser hat, steht in xxl/dorf.js, die Quellen in plan/GEGENDEN.md.
// mass: Grundriss [Breite an der Straße, Tiefe] in Metern samt Nebengebäuden, ohne Dachüberstand (tools/dorf-test.mjs prüft ihn).
import {
  hof, teil, mauer, ringhof, gauben, zwerchhaus, schmuckgiebel, krueppelwalm, pultdach, laube, tor, bretter, gemauert, kamin,
  oeffnungen as offnen,
  BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, STEIN, PAL, REET, HELL, mix,
} from './dorfbau.js';
import { HAEUSER_SUED } from './dorfhaeuser-sued.js';
import { HAEUSER_FERN } from './dorfhaeuser-fern.js';

const [ROT, ROTBRAUN, DUNKELROT] = BACKSTEINE.backstein;
const KLINKER = BACKSTEINE.klinker;
const GELB = BACKSTEINE.gelbklinker;
const KALK = FASSADE.creme; // geweißte Wand
const FELD = STEIN.grauwacke; // Feldstein, Findlinge
const SCHIEFERSTEIN = STEIN.schiefer;
const SANDSTEIN = STEIN.gelbsand;
const ROTSANDSTEIN = STEIN.rotsand;
const GERANIEN = [LACK.geranie, 0xe05a6e, LACK.geranie];
const BUNT = [LACK.geranie, LACK.sonne, LACK.rosa];

export const HAEUSER = {
  ...HAEUSER_SUED,
  ...HAEUSER_FERN,
  // --- Norddeutschland ---------------------------------------------------------------------------------------------------
  // Niederdeutsches Hallenhaus: Mensch und Vieh unter einem Dach, das große Tor im Giebel zur Straße, Backstein im Fachwerk
  hallenhaus: hallenhaus({ dach: DECKE.hellrot }),
  // dasselbe mit Reet und Eulenloch, wie in der Heide
  heidehaus: hallenhaus({ dach: REET, t: 0.5, tuer: HOLZ.braun, wand: ROTBRAUN }),
  // Gulfhof (Ostfriesland): schmales Wohnhaus, dahinter die breite Scheune, deren Dach fast bis zum Boden reicht
  gulfhof: {
    dach: DECKE.hellrot, mass: [16.5, 31.5],
    baue(b) {
      const wand = [{ art: 'backstein', col: DUNKELROT }];
      const fen = { w: 1, h: 1.7, rahmen: HOLZ.weiss };
      teil(b, 0, 10.5, 0, () => hof(b, {
        w: 10, d: 10, h: [3.3], wand, dach: { first: 'z', form: 'krueppel', rh: 5.4, kw: 0.32, oe: 0.3, og: 0.3 },
        v: ['FFFF'], s: ['FFF'], gv: ['FF', 'f'], fen, schorn: [[0, 0.55, ROT]],
      }));
      teil(b, 0, -5, 0, () => hof(b, {
        w: 16, d: 21, h: [2.4], wand, dach: { first: 'z', form: 'krueppel', rh: 7.6, kw: 0.38, oe: 0.35, og: 0.3 },
        v: ['f......T'], s: ['f.fTf.f'], l: ['f.fGf.f'], k: ['.G.f..f'], gk: ['f.f'], fen: { ...fen, h: 1.2 }, tuer: { col: HOLZ.gruen },
        tore: { w: 3, h: 3.2, col: HOLZ.gruen, hoch: true },
      }));
    },
  },
  // Haubarg (Eiderstedt): ein Reetdach wie eine Pyramide, darunter Wohnung, Stall und Heu
  haubarg: {
    dach: REET, mass: [20.5, 21],
    baue(b) {
      const wand = [{ art: 'backstein', col: ROT }];
      const m = hof(b, {
        w: 20, d: 20, h: [2.9], wand, dach: { first: 'x', form: 'walm', rh: 12.2, oe: 0.6, t: 0.5 },
        v: ['FFFTFFF'], s: ['FFf.fG'], k: ['G.f.f'], fen: { w: 1, h: 1.5, rahmen: HOLZ.weiss }, tuer: { w: 1.3, col: HOLZ.gruen }, tore: { w: 3, h: 2.7, col: HOLZ.gruen },
      });
      zwerchhaus(b, m, 0, 3.6, 1.5, 2.2, { wand: wand[0], muster: '', t: 0.4 });
      // (sein Fenster sitzt über dem dicken Reet der Traufe: Tiefer verschwand es zu einem Drittel darin, R84-A163)
      b.at(0, 0, m.S + 0.02, 0, () => offnen(b, 3.6, 3.55, 1.95, 'F', { fen: { rahmen: HOLZ.weiss, h: 1.3 } }));
      b.F.box(0, m.H + m.rh - 1.4, 0, 1, 2.3, 1, ROTBRAUN, { skip: 'b' });
    },
  },
  // Friesenhaus (Inseln und Nordfriesland): lang und niedrig, Reet, der spitze Giebel über der Haustür
  friesenhaus: {
    dach: REET, mass: [17.5, 9.5],
    baue(b) {
      const wand = [{ art: 'backstein', col: ROT }];
      const fen = { w: 0.95, h: 1.25, rahmen: HOLZ.weiss, kreuz: 2 };
      const m = hof(b, {
        w: 17, d: 8.5, h: [2.8], wand, dach: { first: 'x', rh: 5.4, oe: 0.5, og: 0.15, t: 0.5 },
        v: ['FFFTFFF'], s: ['FF'], k: ['FF.TFF'], gs: ['F'], fen, tuer: { col: HOLZ.blau, rahmen: HOLZ.weiss, licht: true }, schorn: [[-0.62, 0, ROT], [0.62, 0, ROT]],
      });
      zwerchhaus(b, m, 0, 3.4, 1.6, 2.7, { wand: wand[0], muster: 'F', oben: 'f', fen, t: 0.4 });
      gauben(b, m, [-5, 5], 0.3, { form: 'auge', w: 1.1, h: 0.8, art: 'backstein', wand: ROT, rahmen: HOLZ.weiss, col: REET });
    },
  },
  // Altländer Bauernhaus: weißes Holz im gemusterten Backstein, Reet, am Giebel die Schwanenhälse
  altlaender: {
    dach: REET, mass: [12.5, 21],
    baue(b) {
      const w = 11.5;
      const m = hof(b, {
        w, d: 20, h: [2.8], wand: [{ art: 'backstein', col: ROT, fach: 'gitter', holz: HOLZ.weiss }], dach: { first: 'z', rh: 8, oe: 0.5, og: 0.4, t: 0.5 },
        v: ['FFTFF'], s: ['FFffTff'], k: ['f.B.f'], gv: ['FFF', 'F'], gk: ['f.f'],
        fen: { w: 0.95, h: 1.35, rahmen: HOLZ.weiss }, tuer: { w: 1.2, col: HOLZ.gruen, rahmen: HOLZ.weiss, licht: true }, tore: { w: 3, h: 3.2, col: HOLZ.gruen, hoch: true }, schorn: [[0, 0.1, ROT]],
      });
      // Windbretter und Schwanenhälse am vorderen Giebel
      const [x, y, z] = [m.S + 0.45, m.H - 0.45 * (m.rh / m.S), 10.44];
      for (const s of [-1, 1]) {
        b.G.quad([s * x, y - 0.42, z], [s * x, y - 0.05, z], [-s * 0.3, m.H + m.rh + 0.5, z], [-s * 0.3, m.H + m.rh + 0.13, z], HOLZ.weiss, { beide: true });
      }
    },
  },
  // Geestbauernhaus und Bürgerhaus im Norden: roter Klinker, steiles Dach, weiße Fenster
  klinkerhaus: {
    dach: DECKE.anthrazit, mass: [12, 10],
    baue(b) {
      const wand = [{ art: 'backstein', col: KLINKER[3] }];
      const fen = { w: 1.25, h: 1.35, rahmen: HOLZ.weiss, kreuz: 1 };
      const m = hof(b, {
        w: 11.5, d: 9, h: [2.9], wand, dach: { first: 'x', rh: 5.2, oe: 0.5, og: 0.3 },
        v: ['FTFF'], s: ['FF'], k: ['FFF'], gs: ['FF', 'f'], fen, tuer: { col: HOLZ.weiss }, schorn: [[0.3, 0.1, KLINKER[0]]],
      });
      zwerchhaus(b, m, 2.9, 3.6, 1.5, 1.9, { wand: wand[0], muster: 'F', fen });
    },
  },
  // Gulf- und Marschhof mit Walmdach: großes Backsteinhaus, zwei Geschosse
  backsteinhof: {
    dach: DECKE.rot, mass: [24.5, 21],
    baue(b) {
      const wand = [{ art: 'backstein', col: ROTBRAUN }];
      teil(b, -4.5, 4.5, 0, () => hof(b, {
        w: 15, d: 11, h: [3.2, 2.9], wand, dach: { first: 'x', form: 'walm', rh: 4.6, oe: 0.55 }, v: ['FFTFF', 'FFFFF'], s: ['FFF', 'FFF'], k: ['FFTFF', 'FFFFF'],
        fen: { w: 1, h: 1.55, rahmen: HOLZ.weiss }, tuer: { w: 1.2, col: HOLZ.gruen, rahmen: HOLZ.weiss, licht: true }, schorn: [[-0.4, 0, ROT], [0.4, 0, ROT]],
      }));
      teil(b, 7, -1.5, 0, () => hof(b, {
        w: 9.5, d: 17, h: [3.4], wand, dach: { first: 'z', form: 'krueppel', rh: 4.8, kw: 0.3, oe: 0.4, og: 0.3 }, v: ['fBf'], s: ['f.f.f'], gv: ['fLf'],
        fen: { rahmen: HOLZ.weiss }, tore: { w: 3.2, h: 3.1, col: HOLZ.gruen },
      }));
    },
  },
  backsteinscheune: {
    dach: DECKE.rot, mass: [21.5, 11.5],
    baue(b) {
      hof(b, {
        w: 21, d: 11, h: [4.3], wand: [{ art: 'backstein', col: ROT }], dach: { first: 'x', rh: 5.2, oe: 0.45, og: 0.3 }, v: ['f.fBf.f'], s: ['f.f'], k: ['f.fBf.f'], gs: ['fLf', 'f'],
        fen: { rahmen: GELB[1] }, tore: { w: 3.8, h: 3.6, col: HOLZ.braun, rahmen: GELB[1] },
      });
    },
  },
  // Feldsteinscheune (Mecklenburg, Uckermark, Fläming): Findlinge, Ecken und Tor aus Backstein
  feldsteinscheune: {
    dach: DECKE.dunkelrot, mass: [22.5, 11.5],
    baue(b) {
      const [w, d, H] = [22, 11, 4.4];
      hof(b, {
        w, d, h: [H - 0.35], wand: [{ art: 'bruch', col: FELD }], giebel: { art: 'backstein', col: ROTBRAUN }, dach: { first: 'x', form: 'krueppel', kw: 0.32, rh: 5.4, oe: 0.4, og: 0.3 },
        v: ['f.fGf.f'], s: ['f.f'], k: ['f.G.f'], gs: ['fLf'], fen: { rahmen: ROTBRAUN }, tore: { w: 3.8, h: 3.4, col: HOLZ.braun, rahmen: ROTBRAUN },
      });
      if (!b.weit) b.mauerwerk([ROTBRAUN], () => {
        for (const x of [-1, 1]) for (const z of [-1, 1]) b.F.box(x * (w / 2 - 0.3), 0, z * (d / 2 - 0.3), 0.72, H, 0.72, ROTBRAUN, { skip: 'tb' });
      });
    },
  },
  // Brandenburg und Mecklenburg: einstöckiges Haus mit Mitteltür und Krüppelwalm, verputzt
  kossaetenhaus: {
    dach: DECKE.rot, mass: [15, 10],
    baue(b) {
      const m = hof(b, {
        w: 14.5, d: 9, h: [2.9], wand: [{}], dach: { first: 'x', form: 'krueppel', kw: 0.42, rh: 4.8, oe: 0.45, og: 0.25 }, v: ['FFTFF'], s: ['FF'], k: ['FFTFF'], gs: ['FF'],
        fen: { w: 1, h: 1.35, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { w: 1.2, col: HOLZ.gruen, rahmen: HOLZ.weiss, licht: true }, schorn: [[0.15, 0, ROT]],
      });
      gauben(b, m, [-3.4, 3.4], 0.24, { form: 'schlepp', w: 1.7, h: 0.8, rahmen: HOLZ.weiss });
    },
  },

  // --- Westen und Mitte ----------------------------------------------------------------------------------------------------
  // Hofreite und Frankenhof: Wohnhaus mit dem Giebel zur Straße, daneben das Hoftor, quer dahinter die Scheune
  frankenhof: hofreite({
    dach: DECKE.rot, wand: [{ art: 'quader', col: SANDSTEIN }, { col: KALK, fach: 'mann', holz: HOLZ.dunkel }], fen: { rahmen: HOLZ.weiss, laden: HOLZ.gruen },
    mauer: { art: 'quader', col: SANDSTEIN }, scheune: [{ art: 'bruch', col: SANDSTEIN }], torfarbe: HOLZ.braun,
  }),
  hessenhof: hofreite({
    dach: DECKE.rot, wand: [{ col: KALK, fach: 'mann', holz: HOLZ.schwarz }], fen: { rahmen: HOLZ.weiss }, mauer: { col: FASSADE.kalk },
    scheune: [{ art: 'backstein', col: ROT, fach: 'gitter', holz: HOLZ.dunkel }], torfarbe: HOLZ.dunkel, dachtor: true,
  }),
  pfalzhof: hofreite({
    dach: DECKE.braun, wand: [{ col: 0xe9cf96 }], fen: { rahmen: ROTSANDSTEIN, laden: HOLZ.braun }, form: 'krueppel',
    mauer: { art: 'quader', col: ROTSANDSTEIN }, scheune: [{ art: 'bruch', col: ROTSANDSTEIN }], torfarbe: HOLZ.gruen,
  }),
  // Rheinebene, heute: getöntes Haus mit Zwerchgiebel, Satteldach
  siedlungshaus: {
    dach: DECKE.rot, mass: [11.5, 10],
    baue(b) {
      const fen = { w: 1.2, h: 1.3, rahmen: HOLZ.weiss, kreuz: 1 };
      const m = hof(b, {
        w: 11, d: 9, h: [2.8, 0.9], wand: [{}], dach: { first: 'x', rh: 4.6, oe: 0.5, og: 0.35 }, v: ['FFTF'], s: ['FF'], k: ['FFF'], gs: ['FF', 'f'],
        fen, tuer: { col: HOLZ.braun, rahmen: HOLZ.weiss, licht: true }, schorn: [[0.2, -0.1, ROT]],
      });
      gauben(b, m, [-2.6, 2.6], 0.26, { w: 1.5, h: 1.15, rahmen: HOLZ.weiss });
      b.F.box(1.4, 2.95, m.S + 0.6, 1.9, 0.12, 1.2, DECKE.dunkelrot);
    },
  },
  neubau: {
    dach: DECKE.anthrazit, mass: [15.5, 10.5],
    baue(b) {
      const fen = { w: 1.5, h: 1.4, rahmen: FASSADE.anthrazit, kreuz: 0 };
      const m = teil(b, -2.2, 0, 0, () => hof(b, {
        w: 11, d: 9.5, h: [2.9, 1.1], wand: [{}], dach: { first: 'x', rh: 4.2, oe: 0.45, og: 0.25 }, v: ['FTFF'], s: ['F...'], l: ['FF'], k: ['FF.F'], gs: ['FF'], fen, tuer: { col: FASSADE.anthrazit },
      }));
      b.at(-2.2, 0, 0, 0, () => zwerchhaus(b, m, 2.4, 3.8, 1.9, 1.6, { muster: 'FF', fen: { ...fen, w: 1 } }));
      // Garage mit flachem Dach
      b.F.box(5.6, 0, -0.6, 4.2, 2.6, 6.4, FASSADE.kiesel, { skip: 'tb' });
      b.F.box(5.6, 2.6, -0.6, 4.5, 0.2, 6.7, DECKE.zinn);
      b.at(5.6, 0, 2.6, 0, () => tor(b, 0, 0.02, 2.7, 2.1, FASSADE.weiss));
    },
  },
  // Taunus, Schwalm, Weserbergland: langes Fachwerkhaus mit der Traufe zur Straße, Stall und Scheune unter demselben Dach
  fachwerkhof: {
    dach: DECKE.rot, mass: [19.5, 11],
    baue(b) {
      const m = hof(b, {
        w: 19, d: 10, h: [2.7, 2.6], sockel: 0.6, wand: [{ col: KALK, fach: 'gitter', holz: HOLZ.dunkel }], dach: { first: 'x', rh: 5, oe: 0.5, og: 0.35 },
        v: ['FFTFfG', 'FFFFF.L'], s: ['FF', 'FF'], k: ['F.F.G', 'F.F.F'], gs: ['FF', 'f'], fen: { w: 0.95, h: 1.2, rahmen: HOLZ.weiss }, tuer: { col: HOLZ.gruen },
        tore: { w: 3, h: 2.9, col: HOLZ.braun, y: 0.02 }, schorn: [[-0.35, 0, ROT]],
      });
      gauben(b, m, [-5.6, -1.6], 0.24, { form: 'schlepp', w: 1.6, h: 0.95, rahmen: HOLZ.weiss, wand: KALK });
    },
  },
  // Giebel zur Straße, Dorfstraßen in Hessen, Franken, Württemberg und im Elsass
  fachwerkgiebel: {
    dach: DECKE.rot, mass: [9.5, 14],
    baue(b) {
      hof(b, {
        w: 9, d: 13, h: [2.8, 2.6], sockel: 0.5, sockelCol: ROTSANDSTEIN, wand: [{ col: 0xecd2a2 }, { col: KALK, fach: 'mann', holz: 0x7c4634 }], dach: { first: 'z', rh: 6.2, oe: 0.5, og: 0.4 },
        v: ['FFTF', 'FFFF'], s: ['F.F.F', 'F.F.F'], gv: ['FF', 'F'], fen: { w: 0.95, h: 1.25, rahmen: HOLZ.weiss, laden: HOLZ.gruen, blumen: GERANIEN }, tuer: { col: HOLZ.braun, rahmen: ROTSANDSTEIN },
        schorn: [[0.12, -0.3, ROT]],
      });
    },
  },
  fachwerkscheune: {
    dach: DECKE.dunkelrot, mass: [19.5, 11],
    baue(b) {
      hof(b, {
        w: 19, d: 10.5, h: [2.4, 2.6], sockel: 0.6, wand: [{ art: 'bruch', col: FASSADE.muschel }, { col: FASSADE.sandstein, fach: 'gitter', holz: HOLZ.dunkel }], dach: { first: 'x', rh: 5.2, oe: 0.5, og: 0.35 },
        v: ['f...f', '.f...f.'], s: ['.f.', 'f.f'], k: ['f.f.f', 'f..f'], gs: ['L'], fen: { rahmen: HOLZ.dunkel }, tore: { col: HOLZ.braun, rahmen: HOLZ.dunkel },
        // das hohe Tor reicht bis ins zweite Geschoss
        frei: [[], [{ x: 0, w: 4.2, y: 3, h: 1.42 }]],
      });
      b.at(0, 0, 5.25, 0, () => tor(b, 0, 0.02, 3.8, 4.2, HOLZ.braun, { rahmen: HOLZ.dunkel }));
    },
  },
  // Bergisches Haus, Siegerland: schwarzes Holz, weiße Gefache, grüne Läden, Giebel und Wetterseite unter Schiefer
  bergischhaus: {
    dach: DECKE.schiefer, mass: [14, 10.5],
    baue(b) {
      const wand = { col: HOLZ.weiss, fach: 'gitter', holz: HOLZ.schwarz };
      const m = hof(b, {
        w: 13.5, d: 9.5, h: [2.7, 2.6], sockel: 0.6, sockelCol: SCHIEFERSTEIN, wand: [wand], giebel: { art: 'schiefer', col: FASSADE.anthrazit }, dach: { first: 'x', rh: 5, oe: 0.45, og: 0.3 },
        v: ['FFTFF', 'FFFFF'], s: ['FF', 'FF'], k: ['FFTFF', 'FFFFF'], gs: ['FF', 'f'], fen: { w: 0.95, h: 1.3, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { w: 1.2, col: HOLZ.gruen, rahmen: HOLZ.weiss, licht: true },
        schorn: [[-0.55, 0, ROT], [0.55, 0, ROT]],
      });
      zwerchhaus(b, m, 0, 4, 1.9, 2.1, { wand: { art: 'schiefer', col: FASSADE.anthrazit }, muster: 'FF', fen: { w: 0.8, h: 1.2, rahmen: HOLZ.weiss } });
    },
  },
  // Thüringer Wald, Frankenwald: Schiefer von der Traufe bis fast zum Boden
  schieferhaus: {
    dach: DECKE.schiefer, mass: [12.5, 10.5],
    baue(b) {
      const m = hof(b, {
        w: 12, d: 9.5, h: [2.7, 2.6], sockel: 0.6, sockelCol: SCHIEFERSTEIN, wand: [{}, { art: 'schiefer', col: FASSADE.anthrazit }], dach: { first: 'x', rh: 4.6, oe: 0.4, og: 0.3 },
        v: ['FFTF', 'FFFF'], s: ['FF', 'FF'], k: ['FFF', 'FFF'], gs: ['FF', 'f'], fen: { w: 1, h: 1.25, rahmen: HOLZ.weiss }, tuer: { col: HOLZ.falun, rahmen: HOLZ.weiss, licht: true }, schorn: [[0.3, 0, ROT]],
      });
      gauben(b, m, [-3, 0, 3], 0.22, { w: 1.3, h: 1.1, art: 'schiefer', wand: FASSADE.anthrazit, rahmen: HOLZ.weiss });
    },
  },
  // Trierer Einhaus (Eifel, Hunsrück, Saarland, Lothringen): Wohnung und Scheune unter einem First, ein Rundbogentor
  einhaus: {
    dach: DECKE.schieferhell, mass: [20.5, 12],
    baue(b) {
      hof(b, {
        w: 20, d: 11, h: [2.9, 2.7], wand: [{}], dach: { first: 'x', rh: 4.1, oe: 0.35, og: 0.15 }, v: ['FTFfB.', 'FFF.L.'], s: ['F.F', 'F.F'], k: ['F.F.f', 'F.F.f'], gs: ['f.f'],
        fen: { w: 0.95, h: 1.4, rahmen: SANDSTEIN }, tuer: { w: 1.1, col: HOLZ.braun, rahmen: SANDSTEIN, licht: true }, tore: { w: 3.3, h: 3.6, col: HOLZ.braun, rahmen: SANDSTEIN }, schorn: [[-0.3, 0, PAL.brick]],
      });
    },
  },
  // Mosel, Mittelrhein: schmales, hohes Winzerhaus, unten Schiefer, oben weiß, steiles Schieferdach
  moselhaus: {
    dach: DECKE.schiefer, mass: [9.5, 12.5],
    baue(b) {
      hof(b, {
        w: 9, d: 11.5, h: [3, 2.8], wand: [{ art: 'bruch', col: FASSADE.beton }, { col: HOLZ.weiss }], giebel: { col: HOLZ.weiss, fach: 'mann', holz: HOLZ.dunkel }, dach: { first: 'z', rh: 5.8, oe: 0.35, og: 0.3 },
        v: ['FTB', 'FFF'], s: ['F.F', 'FFF'], k: ['F.F', 'F.F'], gv: ['FF', 'f'], fen: { w: 0.95, h: 1.35, rahmen: HOLZ.weiss, laden: LACK.weinrot, blumen: GERANIEN }, tuer: { col: HOLZ.gruen, rahmen: SANDSTEIN },
        tore: { w: 2.3, h: 2.5, col: HOLZ.braun, rahmen: SANDSTEIN }, schorn: [[0.2, -0.2, ROT]],
      });
    },
  },
  // Rheinisches Backsteinhaus und Zeche: Doppelhaus für zwei Familien, je ein Eingang außen
  zechenhaus: {
    dach: DECKE.dunkelrot, mass: [15.5, 10],
    baue(b) {
      const wand = [{ art: 'backstein', col: DUNKELROT }];
      const fen = { w: 1, h: 1.35, rahmen: HOLZ.weiss, kreuz: 2 };
      const m = hof(b, {
        w: 15, d: 9, h: [2.9, 0.8], wand, dach: { first: 'x', rh: 4.4, oe: 0.45, og: 0.25 }, v: ['TFFFFT'], s: ['FF'], k: ['TFFFFT'], gs: ['FF', 'f'], fen, tuer: { col: HOLZ.gruen, rahmen: HOLZ.weiss, licht: true },
        schorn: [[-0.7, 0, ROT], [0, 0, ROT], [0.7, 0, ROT]],
      });
      zwerchhaus(b, m, 0, 5.4, 1.8, 2.5, { wand: wand[0], muster: 'FF', fen });
    },
  },
  // Mietshaus der Vorstadt im Westen: drei Geschosse, Putz
  mietshaus: {
    dach: DECKE.dunkelrot, mass: [15.5, 12],
    baue(b) {
      hof(b, {
        w: 15, d: 11, h: [2.9, 2.8, 2.8], sockel: 0.7, wand: [{}], dach: { first: 'x', rh: 4, oe: 0.4, og: 0.2 }, v: ['FFTFF', 'FFFFF', 'FFFFF'], s: ['F', 'F', 'F'], k: ['FFFF', 'FFFF', 'FFFF'], gs: ['f'],
        fen: { w: 1.15, h: 1.35, rahmen: HOLZ.weiss, kreuz: 1 }, tuer: { w: 1.3, col: HOLZ.braun, rahmen: HOLZ.weiss, licht: true }, schorn: [[-0.5, 0, ROT], [0.5, 0, ROT]],
      });
    },
  },
  // --- Sachsen, Erzgebirge, Lausitz, Böhmen ----------------------------------------------------------------------------------
  // Dreiseithof: zwei Giebel zur Straße, das Tor dazwischen, die Scheune hinten quer
  sachsenhof: dreiseithof({ dach: DECKE.rot, hoch: [3, 2.8], wand: [{}], fen: { rahmen: HOLZ.weiss }, torfarbe: HOLZ.braun, mauer: { col: FASSADE.kalk }, scheune: [{ art: 'bruch', col: FASSADE.muschel }] }),
  thueringerhof: dreiseithof({
    dach: DECKE.rot, hoch: [2.8, 2.6], wand: [{ col: STEIN.gelbsand }, { col: KALK, fach: 'gitter', holz: HOLZ.dunkel }], fen: { rahmen: HOLZ.weiss }, torfarbe: HOLZ.dunkel,
    mauer: { col: STEIN.gelbsand }, scheune: [{ col: STEIN.gelbsand, fach: 'gitter', holz: HOLZ.dunkel }], dachtor: true,
  }),
  // Südböhmischer Bauernbarock: geschwungene weiße Giebel, dazwischen Mauer und Bogentor (Holašovice)
  boehmenhof: dreiseithof({
    dach: DECKE.rot, hoch: [3.1], wand: [{}], fen: { rahmen: HOLZ.weiss }, torfarbe: HOLZ.gruen, mauer: { col: FASSADE.creme }, scheune: [{ col: FASSADE.duene }], giebel: 'barock', rh: 4.6,
  }),
  // Umgebindehaus (Oberlausitz): Blockstube hinter Holzbögen, oben Fachwerk, Schieferdach
  umgebinde: {
    dach: DECKE.schiefer, mass: [16.5, 10.5],
    baue(b) {
      const [w, d, u] = [15.5, 9.5, 2.75];
      const feld = w / 7;
      const stube = 4 * feld - w / 2;
      const m = hof(b, {
        w, d, h: [u, 2.5], sockel: 0.45, sockelCol: FASSADE.beton, giebel: { art: 'schiefer', col: FASSADE.anthrazit },
        // links die Blockstube, ab der Haustür gemauert und geweißt
        wand: [{ teile: [[-w / 2, stube, { art: 'holz', col: HOLZ.laerche, brett: 'quer' }], [stube, w / 2, { col: KALK }]] }, { col: HOLZ.weiss, fach: 'gitter', holz: HOLZ.schwarz }],
        dach: { first: 'x', form: 'krueppel', kw: 0.3, rh: 5.2, oe: 0.5, og: 0.35 }, v: ['F.F.T.F', 'FFFFFF'], s: ['F', 'FF'], l: ['F.F', 'FF'], k: ['.F.F.F', 'F.F.F'], gs: ['FF'],
        fen: { w: 0.85, h: 1.05, rahmen: HOLZ.weiss }, tuer: { w: 1.1, col: HOLZ.gruen, rahmen: SANDSTEIN, licht: true }, schorn: [[0.1, 0, ROT]],
      });
      // Das Umgebinde: Holzbögen vor der Blockstube, vorn und am linken Giebel, dazwischen die Fenster. Die Säulen stehen auf
      // Steinen am Boden (bis zum Code-Audit 11, R84-A159, hingen sie 20 cm darüber, und eine stand vor einem Fenster)
      const y1 = 0.45 + u + 0.06;
      const vor = 0.3;
      if (!b.weit) for (const [ry, x0, n, breit] of [[0, -w / 2, 4, feld], [-Math.PI / 2, -d / 2, 3, d / 3]]) {
        const bis = x0 + n * breit;
        const [l, r] = ry ? [x0, bis + vor] : [x0 - vor, bis]; // (an der Ecke treffen sich beide Seiten)
        b.at(0, 0, 0, ry, () => b.at(0, 0, (ry ? w : d) / 2 + vor, 0, () => {
          const loecher = Array.from({ length: n }, (_, i) => torbogen(x0 + breit * (i + 0.5), breit - 0.34, 0, y1 - 0.22, b.lod ? 4 : 7));
          b.F.extrude([[l, 0], [r, 0], [r, y1], [l, y1]], -0.2, 0, HOLZ.dunkel, { holes: loecher, caps: b.lod ? 'f' : 'fb', sides: !b.lod });
          if (!b.lod) for (let i = 0; i <= n; i++) b.F.box(x0 + breit * i, 0, -0.1, 0.46, 0.28, 0.3, FASSADE.beton, { skip: 'b' });
        }));
      }
      gauben(b, m, [-3.6, 0.2, 4], 0.24, { form: 'schlepp', w: 1.5, h: 0.95, art: 'schiefer', wand: FASSADE.anthrazit, rahmen: HOLZ.weiss });
    },
  },
  // Erzgebirgshaus: unten geweißt, oben und im Giebel Bretter, steiles Dach
  erzhaus: {
    dach: DECKE.anthrazit, mass: [15.5, 10.5],
    baue(b) {
      const brett = { art: 'holz', col: 0x7b4a35, brett: 'auf' };
      const m = hof(b, {
        w: 15, d: 9.5, h: [2.7, 2.3], sockel: 0.5, sockelCol: FASSADE.beton, wand: [{ col: HOLZ.weiss }, brett], dach: { first: 'x', rh: 5.6, oe: 0.45, og: 0.35 }, v: ['FFTF.F', 'FFFFF'], s: ['F.F', 'FF'], k: ['F.F.F', 'F.F.F'],
        gs: ['FF', 'f'], fen: { w: 0.85, h: 1.1, rahmen: HOLZ.weiss }, tuer: { col: HOLZ.gruen, rahmen: HOLZ.weiss }, schorn: [[-0.15, 0, ROT]],
      });
      gauben(b, m, [-4, 4], 0.22, { form: 'schlepp', w: 1.7, h: 0.95, art: 'holz', wand: 0x7b4a35, rahmen: HOLZ.weiss });
    },
  },
  // Spreewald: Blockhaus auf Pfählen, spitzer Giebel mit gekreuzten Windbrettern, Rohrdach
  spreewaldhaus: {
    dach: REET, mass: [10, 15],
    baue(b) {
      const holz = { art: 'holz', col: PAL.timber, brett: 'quer' };
      const m = hof(b, {
        w: 9, d: 14, h: [2.6], sockel: 0.5, sockelCol: ROTBRAUN, wand: [holz], giebel: { art: 'holz', col: HOLZ.laerche, brett: 'auf' }, dach: { first: 'z', rh: 6.2, oe: 0.5, og: 0.45, t: 0.45 }, v: ['F.F'], s: ['F.T.F'], k: ['F.F'], gv: ['F'],
        fen: { w: 1, h: 1.1, rahmen: HOLZ.weiss, laden: HOLZ.blau }, tuer: { col: HOLZ.blau, rahmen: HOLZ.weiss }, schorn: [[0, -0.1, ROT]],
      });
      windbretter(b, m, 7.5, 0x4f3a2b, 0.5);
    },
  },
  // --- Süddeutschland und Alpen ----------------------------------------------------------------------------------------------
  // Jurahaus (Altmühltal): heller Kubus, flaches Dach aus Kalkplatten, kleine Fenster
  jurahaus: {
    dach: DECKE.kalkplatte, mass: [13.5, 13.5],
    baue(b) {
      hof(b, {
        w: 13, d: 12.5, h: [2.9, 2.7], sockel: 0.3, wand: [{}], dach: { first: 'z', rh: 3.3, oe: 0.35, og: 0.2, t: 0.3 }, v: ['FF.TF', 'FFFF'], s: ['F.F', 'F.F'], k: ['F.F', 'F.F'], gv: ['FF', 'f'],
        fen: { w: 0.85, h: 1.05, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { w: 1.2, col: HOLZ.braun, rahmen: SANDSTEIN }, schorn: [[0.1, 0, FASSADE.travertin]],
      });
    },
  },
  // Waldlerhaus (Bayerischer Wald): unten geweißter Stein, oben dunkles Holz mit dem Schrot (Balkon)
  waldlerhaus: {
    dach: DECKE.braun, mass: [16.5, 11],
    baue(b) {
      const holz = { art: 'holz', col: HOLZ.braun, brett: 'quer' };
      hof(b, {
        w: 16, d: 10, h: [2.7, 2.5], wand: [{ col: HOLZ.weiss }, holz], giebel: { ...holz, brett: 'auf' }, dach: { first: 'x', rh: 3.4, oe: 1.1, og: 0.9 }, laube: true, v: ['FFTF.G', 'F.F.F.F'], s: ['FF', 'FF'], k: ['F.F.F', 'F.F.F'], gs: ['f'],
        fen: { w: 0.85, h: 1.05, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { col: HOLZ.dunkel, rahmen: SANDSTEIN }, tore: { w: 2.6, h: 2.5, col: HOLZ.dunkel }, schorn: [[-0.2, 0, KALK]],
      });
      b.at(0, 0, 5, 0, () => laube(b, -7.6, 7.6, 3.15, { col: HOLZ.dunkel, blumen: GERANIEN }));
    },
  },
  // Einfirsthof (Oberbayern, Tirol): breiter, flacher Giebel zur Straße, zwei Lauben mit Geranien, hinten der Stadel aus Holz
  einfirsthof: {
    dach: DECKE.braun, mass: [14, 26],
    baue(b) {
      const [w, d] = [13.5, 25];
      const holz = { art: 'holz', col: HOLZ.braun, brett: 'auf' };
      const m = hof(b, {
        w, d, h: [2.8, 2.7], wand: [{ col: HOLZ.weiss }], giebel: holz, dach: { first: 'z', rh: 3.4, oe: 1.3, og: 1.7, t: 0.26 }, laube: true, v: ['FFTFF', 'FFFFF'], s: ['F.F.....', 'F.F.....'], l: ['.....F.F', '.....F.F'], k: ['.G.', '...'], gv: ['F.F'],
        fen: { w: 0.95, h: 1.2, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { w: 1.2, col: HOLZ.dunkel, rahmen: HOLZ.dunkel }, tore: { w: 3.6, h: 2.8, col: HOLZ.dunkel }, schorn: [[0.12, 0.35, KALK]],
      });
      // Stall und Heu: hintere Hälfte aus Brettern
      b.F.box(0, 3.1, -5.5, w + (b.weit ? 0.36 : 0.14), m.H - 3.12, 14.1, HOLZ.braun, { skip: 'tb', g: [0.9, 0.96] });
      b.at(0, 0, d / 2, 0, () => {
        laube(b, -w / 2 + 0.1, w / 2 - 0.1, 3.05, { col: HOLZ.dunkel, blumen: GERANIEN });
        laube(b, -3.6, 3.6, m.H + 0.1, { col: HOLZ.dunkel, blumen: GERANIEN, tief: 0.95 });
      });
      for (const s of [-1, 1]) b.at(s * (w / 2), 0, 6.4, (s * Math.PI) / 2, () => laube(b, -5, 5, 3.05, { col: HOLZ.dunkel, blumen: GERANIEN, tief: 1 }));
    },
  },
  // Allgäuer Hof, Bregenzerwald: Schindeln, Wohnung und Stall hintereinander unter flachem Dach, bunte Läden
  allgaeuer: {
    dach: DECKE.rot, mass: [24.5, 13],
    baue(b) {
      const [w, d] = [24, 12];
      const tore = { w: 3, h: 2.6, col: HOLZ.dunkel };
      const m = hof(b, {
        w, d, h: [2.8, 2.6], wand: [{ col: FASSADE.creme }], dach: { first: 'x', rh: 3.9, oe: 0.9, og: 0.8 }, v: ['FFTFF.G.', 'FFFFF...'], s: ['.G.'], l: ['FFF', 'FFF'], k: ['f.f.F.F', '....F.F'], gl: ['FF', 'f'],
        fen: { w: 0.95, h: 1.15, rahmen: HOLZ.weiss, laden: HOLZ.falun, blumen: BUNT }, tuer: { col: HOLZ.gruen, rahmen: HOLZ.weiss }, tore, schorn: [[-0.5, 0, KALK]],
      });
      // der Stadel: obere Hälfte und Giebel aus Brettern, darin die Luken zum Heu
      const x = w / 2 - 4.5;
      const v = b.weit ? 0.12 : 0; // (aus der Ferne trennt die Grafikkarte fünf Zentimeter nicht mehr)
      b.F.box(x + v / 2, 3.15, 0, 9.1 + v, m.H - 3.15, d + 0.12 + 2 * v, HOLZ.eiche, { skip: 'tbl', g: [0.92, 0.94] });
      b.at(x, 0, d / 2 + 0.06, 0, () => bretter(b, 9, 3.15, m.H - 0.05, HOLZ.eiche, { senkrecht: true, weit: 0.45 }));
      b.at(w / 2, 0, 0, Math.PI / 2, () => {
        if (!b.weit) b.F.extrude([[-d / 2 - 0.02, m.H], [d / 2 + 0.02, m.H], [0, m.H + m.rh]], 0, 0.05, HOLZ.eiche, { caps: 'f', sides: false });
        b.at(0, 0, 0.05, 0, () => {
          bretter(b, d, 3.15, m.H - 0.05, HOLZ.eiche, { senkrecht: true, weit: 0.45 });
          offnen(b, d, 3.15, 2.6, '.L.', { tore, vorn: false });
          offnen(b, 2.6, m.H + 0.15, 2.2, 'L', { tore, vorn: false });
        });
      });
    },
  },
  // Schwarzwaldhof: gewaltiger Krüppelwalm, der ringsum tief über Holzwände und Gänge hängt
  schwarzwaldhof: {
    dach: DECKE.schindel, mass: [18.5, 24],
    baue(b) {
      const [w, d] = [18, 23];
      const holz = { art: 'holz', col: HOLZ.laerche, brett: 'auf' };
      const m = hof(b, {
        w, d, h: [2.6, 2.5], sockel: 0.2, wand: [{ art: 'bruch', col: FASSADE.muschel }, holz], dach: { first: 'z', form: 'krueppel', kw: 0.5, rh: 8, oe: 1.6, og: 2.1, t: 0.5 }, laube: true,
        v: ['FFTF.G', 'FFFFFF'], s: ['F.F..f', 'F.F...'], k: ['.G.', '...'], gv: ['FFFF', 'FF'], fen: { w: 0.9, h: 1, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { col: HOLZ.dunkel }, tore: { w: 2.6, h: 2.4, col: HOLZ.dunkel }, schorn: [[0.05, 0.1, KALK]],
      });
      b.at(0, 0, d / 2, 0, () => {
        laube(b, -w / 2 + 0.4, w / 2 - 0.4, 2.8, { col: FASSADE.nussbaum, blumen: GERANIEN });
        laube(b, -5.4, 5.4, m.H + 0.15, { col: FASSADE.nussbaum, blumen: GERANIEN });
      });
      for (const s of [-1, 1]) b.at((s * w) / 2, 0, 3, (s * Math.PI) / 2, () => laube(b, -8, 8, 2.8, { col: FASSADE.nussbaum, tief: 1 }));
    },
  },
  // Oberschwaben, Bodensee: Fachwerk, Wohnung und Scheune unter einem steilen Dach, dazwischen das Tor der Tenne
  oberschwabe: {
    dach: DECKE.rot, mass: [23.5, 13],
    baue(b) {
      hof(b, {
        w: 23, d: 12, h: [2.8, 2.6], sockel: 0.4, wand: [{ col: 0xecd6a6 }, { col: HOLZ.weiss, fach: 'mann', holz: HOLZ.dunkel }], dach: { first: 'x', rh: 6, oe: 0.6, og: 0.4 }, v: ['FFTFG.f', 'FFFF.L..'], s: ['F.F', 'FF'], l: ['FFF', 'FFF'],
        k: ['F.F.G.f', 'F.F....'], gs: ['FF', 'f'], fen: { w: 0.95, h: 1.2, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { col: HOLZ.braun, rahmen: HOLZ.weiss }, tore: { w: 3.4, h: 2.7, col: HOLZ.braun, rahmen: HOLZ.dunkel },
        schorn: [[-0.55, 0, ROT]],
      });
    },
  },
  // Stadel: Scheune aus Brettern, wie sie in ganz Süddeutschland und Österreich neben den Höfen steht
  stadel: {
    dach: DECKE.braun, mass: [16.5, 10.5],
    baue(b) {
      const holz = { art: 'holz', col: 0x7d5c42, brett: 'auf' };
      hof(b, {
        w: 16, d: 10, h: [1.3, 3.4], sockel: 0, wand: [{ art: 'bruch', col: PAL.cobble }, holz], dach: { first: 'x', rh: 3.6, oe: 0.8, og: 0.6 }, v: ['', '..L..L..'], s: ['', '.L.'], k: ['', '.L.'], gs: ['f'],
        fen: { rahmen: HOLZ.dunkel }, tore: { col: HOLZ.dunkel },
      });
      b.at(0, 0, 5, 0, () => tor(b, 0, 0.02, 3.8, 3.7, HOLZ.dunkel, { rahmen: HOLZ.dunkel }));
    },
  },
  // Vierkanthof (Oberösterreich, Mostviertel): vier gleich hohe Flügel um den Innenhof
  vierkanter: {
    dach: DECKE.rot, mass: [34.5, 32.5],
    baue(b) {
      const [w, d, tief, H, rh] = [34, 32, 8.5, 6.4, 4.2];
      if (!b.weit) b.F.box(0, 0, 0, w + 0.12, 0.4, d + 0.12, PAL.stone, { skip: 'tb' });
      const fen = { w: 1, h: 1.35, rahmen: HOLZ.weiss };
      for (const [ry, len, aus, unten, oben] of [[0, w, d / 2, 'FFFFBFFFF', 'FFFFFFFFF'], [Math.PI / 2, d, w / 2, 'F.F.F.F.F', 'F.F.F.F.F'], [Math.PI, w, d / 2, 'f.f.G.f.f', 'f.f.f.f.f'], [-Math.PI / 2, d, w / 2, 'F.F.F.F.F', 'F.F.F.F.F']]) {
        b.at(0, 0, 0, ry, () => b.at(0, 0, aus, 0, () => {
          const o = { fen, vorn: ry === 0, tore: { w: 3.4, h: 3.2, col: HOLZ.braun, rahmen: SANDSTEIN } };
          offnen(b, len, 0.4, 2.9, unten, o);
          offnen(b, len, 3.3, 2.8, oben, o);
        }));
      }
      ringhof(b, w, d, tief, H, rh);
      for (const [x, z] of [[-9, d / 2 - tief / 2], [9, d / 2 - tief / 2], [w / 2 - tief / 2, -6]]) kamin(b, x, z, H + rh - 0.8, H + rh + 0.9, KALK);
    },
  },
  // Streckhof (Burgenland, Marchfeld, Westungarn): schmaler weißer Giebel zur Straße, der lange Hof mit Laubengang daneben
  streckhof: {
    dach: DECKE.rot, mass: [13.5, 26.5],
    baue(b) {
      const [w, d] = [7, 26];
      teil(b, -3, 0, 0, () => hof(b, {
        w, d, h: [3], sockel: 0.4, wand: [{}], dach: { first: 'z', rh: 3.8, oe: 0.35, og: 0.1 }, v: ['FF'], s: ['.FTF..TF..G'], k: ['f'], gv: ['ff'], fen: { w: 1, h: 1.4, rahmen: HOLZ.weiss, laden: HOLZ.gruen }, tuer: { col: HOLZ.gruen },
        tore: { w: 2.4, h: 2.4, col: HOLZ.braun }, schorn: [[0.2, 0.35, ROT], [0.2, -0.2, ROT]],
      }));
      // Hoftor zur Straße, Laubengang mit Pfeilern im Hof
      b.at(0, 0, d / 2, 0, () => {
        mauer(b, 0.5, 6.5, 2.4);
        b.at(0, 0, 0.02, 0, () => tor(b, 3.6, 0.02, 2.9, 2.35, HOLZ.gruen, { rahmen: KALK }));
      });
      if (!b.weit) {
        // (oben schräg wie das Dach darüber: Mit geradem Kopf standen sie an seiner Kante heraus)
        for (let i = 0; i < 7; i++) b.T.extrude([[1.79, 0], [2.21, 0], [2.21, 2.97], [1.79, 3.09]], 8.39 - i * 3.1, 8.81 - i * 3.1, HELL, { caps: 'fb' });
        b.at(0, 0, 0, Math.PI / 2, () => pultdach(b, -10.9, 11.8, [2.5, 2.9], [0.3, 3.52]));
      }
    },
  },
  // Kellergasse (Weinviertel): Presshäuser, klein und weiß, dicht an dicht
  presshaus: {
    dach: DECKE.rot, mass: [15, 8],
    baue(b) {
      for (const [x, h, col] of [[-5, 2.5, HOLZ.weiss], [0, 2.8, FASSADE.sand], [5, 2.4, HOLZ.weiss]]) {
        teil(b, x, 0, 0, () => hof(b, {
          w: 4.7, d: 7, h: [h], sockel: 0.3, sockelCol: STEIN.granit, wand: [{ col }], dach: { first: 'z', rh: 2.5, oe: 0.25, og: 0.15 }, v: ['fT'], gv: ['f'], fen: { rahmen: HOLZ.gruen }, tuer: { w: 1.3, col: HOLZ.gruen },
        }));
      }
    },
  },
  // Berner Bauernhaus: riesiges Dach, unter dem Giebel die geschwungene Ründi, Fensterreihen aus Holz, Geranien
  bernerhaus: {
    dach: DECKE.braun, mass: [18.5, 23],
    baue(b) {
      const [w, d] = [18, 22];
      const holz = { art: 'holz', col: HOLZ.stamm, brett: 'quer' };
      const m = hof(b, {
        w, d, h: [2.6, 2.5], sockel: 0.6, sockelCol: PAL.stone, wand: [holz], dach: { first: 'z', form: 'krueppel', kw: 0.42, rh: 7, oe: 1.5, og: 1.9, t: 0.3 }, v: ['FFFTFFF', 'FFFFFFF'], s: ['F.F..G', 'F.F...'], k: ['.G.', '...'], gv: ['FFFF'],
        fen: { w: 1, h: 1.15, rahmen: HOLZ.weiss, blumen: GERANIEN }, tuer: { col: HOLZ.gruen }, tore: { w: 3, h: 2.6, col: HOLZ.dunkel }, schorn: [[0.1, 0.2, KALK]],
      });
      // Ründi: Die helle Bogenschalung schließt das Vordach, vorn als Brett bis in die Dachkante, unten als Gewölbe bis zur Giebelwand.
      // Als Streifen 1,2 m vor der Wand ragte sie an beiden Schrägen aus dem Dach und endete unten in der Luft (R84-A165)
      const [fuss, xk] = [m.H - 0.2, m.S * 0.42];
      const mitte = (x) => m.H + m.rh - 0.08 - (x * m.rh) / m.S; // … in der halben Dicke des Dachs
      const n = b.weit ? 6 : b.lod ? 8 : 14;
      const bogen = Array.from({ length: n + 1 }, (_, i) => [-Math.cos((Math.PI * i) / n) * 7.1, fuss + Math.sin((Math.PI * i) / n) * 3.8]);
      const rand = [[m.S, fuss], [m.S, mitte(m.S)], [xk, mitte(xk)], [-xk, mitte(xk)], [-m.S, mitte(m.S)], [-m.S, fuss]];
      b.at(0, 0, d / 2, 0, () => b.F.extrude([...rand, ...bogen], -0.05, 1.78, FASSADE.sand, { caps: 'f', sides: !b.weit }));
      b.at(0, 0, d / 2 - 0.01, 0, () => offnen(b, 5.2, m.H + 1.3, 2.2, 'ff', { fen: { rahmen: HOLZ.weiss } }));
      b.at(0, 0, d / 2, 0, () => laube(b, -w / 2 + 0.5, w / 2 - 0.5, 3.15, { col: HOLZ.braun, blumen: GERANIEN, tief: 0.9 }));
    },
  },
  // Engadiner Haus: dicke helle Mauern, kleine tiefe Fenster mit Sgraffito, ein Bogentor
  engadinerhaus: {
    dach: DECKE.kalkplatte, mass: [13.5, 16.5],
    baue(b) {
      hof(b, {
        w: 13, d: 16, h: [3, 2.8], wand: [{}], dach: { first: 'z', rh: 3.2, oe: 0.7, og: 0.7, t: 0.26 }, v: ['FBFF', 'FFFF'], s: ['F.F', 'F.F'], gv: ['FF'], fen: { w: 0.7, h: 0.85, rahmen: HOLZ.weiss, bank: FASSADE.muschel }, tore: { w: 2.8, h: 2.8, col: HOLZ.braun, rahmen: FASSADE.muschel },
        schorn: [[0.15, 0, KALK]],
      });
    },
  },
};

/** Hallenhaus, Giebel mit dem großen Tor zur Straße. */
function hallenhaus({ dach, t, wand = ROT, holz = HOLZ.dunkel, tuer = HOLZ.gruen }) {
  return {
    dach, mass: [14, 22],
    baue(b) {
      hof(b, {
        w: 12.5, d: 21, h: [2.7], wand: [{ art: 'backstein', col: wand, fach: 'gitter', holz }], dach: { first: 'z', form: 'krueppel', rh: 7.4, kw: 0.32, oe: 0.55, og: 0.5, t },
        v: ['FBF'], s: ['ffTffFF'], k: ['FFTFF'], gv: ['FFF', 'f'], gk: ['FFF', 'f'],
        fen: { w: 0.95, h: 1.15, rahmen: HOLZ.weiss }, tuer: { col: tuer }, tore: { w: 3.3, h: 3.5, col: tuer, hoch: true, rahmen: holz }, schorn: [[0.12, -0.6, ROT]],
      });
    },
  };
}

/**
 * Hofreite: links das Wohnhaus mit dem Giebel zur Straße, rechts Hofmauer mit Tor und Pforte, hinten quer die Scheune.
 * wand je Geschoss des Hauses, mauer und scheune ihre Wände, dachtor: das Tor hat ein eigenes Dach.
 */
function hofreite({ dach, wand, fen, form = 'sattel', mauer: mw, scheune, torfarbe, dachtor = false }) {
  return {
    dach, mass: [19.5, 23.5],
    baue(b) {
      teil(b, -5, 4.5, 0, () => hof(b, {
        w: 9, d: 14, h: [2.8, 2.6], sockel: 0.5, wand, dach: { first: 'z', form, kw: 0.3, rh: 5.6, oe: 0.45, og: 0.35 }, v: ['FFF', 'FFF'], s: ['F.TF', 'FFFF'], l: ['F..F', 'F..F'],
        gv: ['FF', 'f'], fen: { w: 0.95, h: 1.25, ...fen }, tuer: { col: torfarbe, rahmen: HOLZ.weiss }, schorn: [[0.15, -0.2, ROT]],
      }));
      b.at(0, 0, 11, 0, () => {
        const h = dachtor ? 3.7 : 3.4;
        mauer(b, -0.6, 9.4, 2.3, { ...mw, deckel: dach });
        const [P, c] = [b.F, mw.col];
        gemauert(b, mw.art, c, () => P.box(3.1, 0, -0.2, 5, h, 0.6, c, { skip: 'b', g: [0.88, 1.02] }));
        b.at(0, 0, 0.1, 0, () => tor(b, 3.1, 0.02, 3.4, 3, torfarbe, { bogen: !dachtor, rahmen: dachtor ? HOLZ.dunkel : mix(mw.col, HOLZ.weiss, 0.3) }));
        tor(b, 7.4, 0.02, 1.1, 2, torfarbe, { r: 0.12 }); // (die Pforte sitzt in der Mauer, sie ist dünner als der Torbau)
        if (dachtor) tordach(b, 3.1, 5, h, mw);
      });
      teil(b, 0, -7.2, 0, () => hof(b, {
        w: 19, d: 8.5, h: [4.4], wand: scheune, dach: { first: 'x', rh: 4.4, oe: 0.4, og: 0.3 }, v: ['...G.'], s: ['f'], k: ['f.f.f'], gs: ['f'], fen: { rahmen: fen.rahmen },
        tore: { w: 3.6, h: 3.8, col: torfarbe },
      }));
    },
  };
}

/**
 * Dach über einem Hoftor, First längs der Mauer: Mitte x, lang, die Mauer (0,6 m stark) bis zur Höhe h. Sie geht unter dem Dach als
 * Giebel weiter: Ohne ihn schwebte es 30 cm darüber.
 */
function tordach(b, x, lang, h, { art, col }) {
  b.at(x, 0, -0.2, Math.PI / 2, () => {
    if (!b.lod) gemauert(b, art, col, () => b.F.extrude([[-0.3, h], [0.3, h], [0.3, h + 0.35], [0, h + 0.69], [-0.3, h + 0.35]], -lang / 2, lang / 2, col, { g: [0.97, 1.02] }));
    krueppelwalm(b, 1.4, lang + 0.2, 0, h - 0.1, 0.8, { kw: 0, oe: 0.3, og: 0.1, t: 0.14, first: false });
  });
}

/** Umriss eines gedrückten Bogens: Mitte x, w breit, von y0 bis y0 + h, n Stücke. */
const torbogen = (x, w, y0, h, n) => {
  const [r, f] = [w / 2, h - w * 0.32];
  return [[x - r, y0], [x + r, y0], ...Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos((Math.PI * i) / n), y0 + f + w * 0.32 * Math.sin((Math.PI * i) / n)])];
};

/** Gekreuzte Windbretter am vorderen Giebel eines Hofs mit First längs z (m aus hof), Ebene z. */
function windbretter(b, m, z, col, ueber) {
  if (b.weit) return;
  const steil = m.rh / m.S;
  for (const s of [-1, 1]) {
    const [x0, x1] = [s * (m.S + 0.4), -s * ueber];
    const y = (x) => m.H + m.rh - Math.abs(x) * steil + 0.02;
    const y1 = m.H + m.rh + ueber * steil;
    const v = z + (s > 0 ? 0.03 : 0); // (am First kreuzen sich die Bretter, eines liegt vorn)
    b.F.quad([x0, y(x0) - 0.36, v], [x0, y(x0), v], [x1, y1, v], [x1, y1 - 0.36, v], col, { beide: true });
  }
}

/**
 * Dreiseithof: links und rechts ein Haus mit dem Giebel zur Straße, dazwischen Mauer und Tor, hinten quer die Scheune.
 * giebel: Form des Schmuckgiebels (schmuckgiebel) statt eines glatten.
 */
function dreiseithof({ dach, hoch, wand, fen, torfarbe, mauer: mw, scheune, dachtor = false, giebel, rh = 5.2 }) {
  return {
    dach, mass: [25.5, 25.5],
    baue(b) {
      const muster = ['F.F', 'F.F'];
      const seiten = [];
      // (8 cm schmaler als die Scheune dahinter: Ihre Seitenwände lagen in einer Ebene und flimmerten, R84-A160)
      for (const [x, tief, s] of [[-8.22, 17, 1], [8.22, 16, -1]]) {
        const m = teil(b, x, 12.5 - tief / 2, 0, () => hof(b, {
          w: 8.4, d: tief, h: hoch, sockel: 0.4, wand, dach: { first: 'z', rh, oe: 0.4, og: giebel ? 0 : 0.3 }, v: muster, [s > 0 ? 's' : 'l']: s > 0 ? ['F.T.F', 'F.F.F'] : ['f.G.f', 'f.f.f'], [s > 0 ? 'l' : 's']: ['F..F', 'F..F'],
          gv: giebel ? [] : ['FF', 'f'], fen: { w: 0.95, h: 1.3, ...fen }, tuer: { col: torfarbe, rahmen: HOLZ.weiss }, tore: { w: 2.4, h: 2.4, col: torfarbe }, schorn: [[0.2, 0, ROT]],
        }));
        seiten.push([x, m]);
      }
      if (giebel) for (const [x, m] of seiten) b.at(x, 0, 12.6, 0, () => {
        schmuckgiebel(b, m.S, m.H, m.rh, giebel, { col: wand[0].col, rand: HOLZ.weiss });
        b.at(0, 0, 0, 0, () => offnen(b, 3.4, m.H + 0.25, 2, 'ff', { fen }));
      });
      b.at(0, 0, 12.2, 0, () => {
        const h = dachtor ? 3.6 : 3.3;
        mauer(b, -4.1, 4.1, 2.4, { ...mw, deckel: dach });
        gemauert(b, mw.art, mw.col, () => b.F.box(-0.6, 0, -0.2, 4.8, h, 0.6, mw.col, { skip: 'b', g: [0.88, 1.02] }));
        b.at(0, 0, 0.1, 0, () => tor(b, -0.6, 0.02, 3.4, 3, torfarbe, { bogen: !dachtor, rahmen: dachtor ? HOLZ.dunkel : HOLZ.weiss }));
        tor(b, 2.9, 0.02, 1.1, 2, torfarbe, { r: 0.12 });
        if (dachtor) tordach(b, -0.6, 4.8, h, mw);
      });
      teil(b, 0, -8.3, 0, () => hof(b, {
        w: 25, d: 8.4, h: [4.4], wand: scheune, dach: { first: 'x', rh: 4.6, oe: 0.4, og: 0.3 }, v: ['..G..'], s: ['f'], k: ['f.f.f.f'], gs: ['f'], fen: { rahmen: fen.rahmen }, tore: { w: 3.6, h: 3.8, col: torfarbe },
      }));
    },
  };
}
