// Die Häuser an der Straße im Norden und Osten Europas und in Übersee (24.12.2026): vom reetgedeckten Cottage bis zur roten
// Scheune in Wisconsin und zum Kayabuki-Haus in Japan. Wie dorfhaeuser.js aus den Bauteilen in dorfbau.js; welche Gegend
// welche Häuser hat, steht in xxl/dorf.js.
import {
  hof, teil, gauben, zwerchhaus, schmuckgiebel, pultdach, laube, veranda, stufen, tor, gemauert, ringhof, mauer, bretter, fachwerk,
  bogengang, oeffnungen as offnen,
  BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, STEIN, PAL, REET, CITY, HELL, mix,
} from './dorfbau.js';

const [ROT, , DUNKELROT] = BACKSTEINE.backstein;
const LONDON = mix(BACKSTEINE.gelbklinker[3], PAL.trunk, 0.4); // Londoner Backstein, vom Ruß dunkel
const WEISS = HOLZ.weiss;
const GRANIT = STEIN.grauwacke;
const COTSWOLD = STEIN.gelbsand; // honigfarbener Kalkstein
const TUFF = STEIN.tuff; // rosa Tuff aus Armenien
const LEHM = FASSADE.lehm; // Adobe
const GRAS = DECKE.gras; // Grasdach
const JURA = FASSADE.duene; // heller Kalkstein in Jordanien
const SCHINDELN = FASSADE.schiefer; // Bitumenschindeln in Nordamerika
const BLECHGRUEN = DECKE.blechgruen;

export const HAEUSER_FERN = {
  // --- Großbritannien und Irland -----------------------------------------------------------------------------------------------
  cottage: {
    dach: REET, mass: [14, 8],
    baue(b) {
      const m = hof(b, {
        w: 13, d: 7, h: [2.8], sockel: 0.3, wand: [{}], dach: { first: 'x', form: 'krueppel', kw: 0.3, rh: 4.7, oe: 0.42, og: 0.3, t: 0.5 }, // (die Traufe hing 1,70 m hoch vor der Tür)
        v: ['F.TF.F'], s: ['f'], k: ['F..F'], fen: { w: 1.1, h: 1, rahmen: HOLZ.weiss, kreuz: 2 },
        tuer: { col: HOLZ.gruen, rahmen: HOLZ.weiss }, schorn: [[-0.86, 0, ROT], [0.86, 0, ROT]],
      });
      gauben(b, m, [-4.1, 0, 4.1], 0.2, { form: 'auge', w: 1.2, h: 0.85, wand: WEISS, rahmen: HOLZ.weiss, col: REET });
    },
  },
  // Doppelhaus der Dreißiger: Walmdach, runde Erker über zwei Geschosse, unten Backstein, oben Rauputz
  semi: {
    dach: DECKE.braun, mass: [15.5, 10.5],
    baue(b) {
      hof(b, {
        w: 15, d: 8.4, h: [2.8, 2.7], wand: [{ art: 'backstein', col: DUNKELROT }, {}], dach: { first: 'x', form: 'walm', rh: 3.9, oe: 0.45 }, v: ['..TT..', '..FF..'], s: ['T', 'F'], k: ['F.F.F', 'F.F.F'], fen: { w: 1.1, h: 1.35, rahmen: HOLZ.weiss, kreuz: 2 },
        tuer: { col: LACK.weinrot, rahmen: HOLZ.weiss, licht: true }, schorn: [[0, 0, ROT]],
      });
      for (const s of [-1, 1]) {
        b.at(s * 5, 0, 4.2, 0, () => {
          const kante = [[-1.75, 0], [-1.05, 0.95], [1.05, 0.95], [1.75, 0]];
          const umriss = (y) => kante.map(([x, z]) => [x, y, z]);
          for (let i = 0; i < 3; i++) {
            const [p, q] = [kante[i], kante[i + 1]];
            const quad = (P, col, y0, y1, k) => P.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col, { k });
            quad(b.F, DUNKELROT, 0, 1.15, 0.95);
            quad(b.G, HOLZ.weiss, 1.15, 2.65, 1);
            quad(b.T, HELL, 2.65, 3.85, 0.98);
            quad(b.G, HOLZ.weiss, 3.85, 5.3, 1);
            const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
            b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(p[1] - q[1], q[0] - p[0]), () => {
              for (const y of [1.25, 3.95]) b.win(0, y, l - 0.3, 1.25, { frame: HOLZ.weiss, cross: i === 1 ? 2 : 1, sill: false, flat: true });
            });
          }
          b.dach(() => {
            const [u, o] = [umriss(5.3).map(([x, y, z]) => [x * 1.12, y, z * 1.2]), [0, 7, -0.6]];
            for (let i = 0; i < 3; i++) b.R.tri(u[i], u[i + 1], o, HELL, { k: 0.98 });
          }, 0.01);
          // Stirnbrett und Untersicht: Das Dächlein war ein Blatt ohne Dicke (R84-A166)
          const [innen, unten, oben] = [umriss(5.18), ...[5.18, 5.3].map((y) => umriss(y).map(([x, , z]) => [x * 1.12, y, z * 1.2]))];
          if (!b.weit) for (let i = 0; i < 3; i++) {
            b.F.quad(unten[i], unten[i + 1], oben[i + 1], oben[i], HOLZ.weiss);
            b.F.quad(innen[i], innen[i + 1], unten[i + 1], unten[i], HOLZ.weiss, { k: 0.8 });
          }
        });
      }
    },
  },
  // Viktorianische Zeile aus Backstein, jedes Haus mit Erker und Kamin
  terrace: {
    dach: DECKE.schiefer, mass: [20.5, 10.5],
    baue(b) {
      hof(b, {
        w: 20.4, d: 8.4, h: [3, 2.8], wand: [{ art: 'backstein', col: LONDON }], dach: { first: 'x', rh: 3.6, oe: 0.3, og: 0.05 }, v: ['T.T.T.T.', 'FFFFFFFF'], s: ['', ''], k: ['TFTFTFTF', 'FFFFFFFF'], fen: { w: 0.95, h: 1.5, rahmen: HOLZ.weiss, kreuz: 1 },
        tuer: { col: HOLZ.blau, rahmen: HOLZ.weiss, licht: true }, schorn: [[-0.97, 0, LONDON], [-0.5, 0, LONDON], [0, 0, LONDON], [0.5, 0, LONDON], [0.97, 0, LONDON]],
      });
      for (let i = 0; i < 4; i++) {
        b.at(-6.35 + i * 5.1, 0, 4.2, 0, () => {
          b.F.box(0, 0, 0.42, 2.3, 2.95, 0.84, HOLZ.weiss, { skip: 'k', g: [0.86, 1.02] });
          b.at(0, 0, 0.84, 0, () => b.win(0, 0.95, 1.7, 1.5, { frame: HOLZ.weiss, cross: 2, sill: false, flat: true }));
          // Walmdächlein auf einem Gesims: Ein schräges Blatt ohne Dicke schwebte über dem Kasten, seitlich sah man durch (R84-A166)
          if (!b.weit) b.F.box(0, 2.93, 0.48, 2.6, 0.1, 1.04, HOLZ.weiss, { skip: 'k' });
          const [v, h] = [(x) => [x, 3.03, 1], (x) => [x, 3.48, 0]];
          b.dach(() => {
            b.R.quad(v(-1.3), v(1.3), h(0.85), h(-0.85), HELL);
            b.R.tri(v(1.3), [1.3, 3.03, 0], h(0.85), HELL, { k: 0.92 });
            b.R.tri([-1.3, 3.03, 0], v(-1.3), h(-0.85), HELL, { k: 0.92 });
          }, 0.01);
        });
      }
    },
  },
  cotswold: {
    dach: DECKE.kalkplatte, mass: [15.5, 8],
    baue(b) {
      const wand = { art: 'bruch', col: COTSWOLD };
      const fen = { w: 1.4, h: 1.2, rahmen: FASSADE.sand, kreuz: 1 };
      const m = hof(b, { w: 15, d: 7.5, h: [2.7, 1.1], sockel: 0.1, wand: [wand], dach: { first: 'x', rh: 4.9, oe: 0.25, og: 0.08 }, v: ['F.T.F.F'], s: ['f'], k: ['F.F.F'], gs: ['f'], fen, tuer: { col: HOLZ.gruen, rahmen: FASSADE.sand }, schorn: [[-0.96, 0, COTSWOLD], [0.2, 0, COTSWOLD], [0.96, 0, COTSWOLD]] });
      for (const x of [-5, 0.1, 5]) zwerchhaus(b, m, x, 2.4, 0.7, 1.5, { wand, muster: 'F', fen: { ...fen, w: 1.1, h: 1.1 } });
    },
  },
  // Hopfendarre in Kent: runde Türme mit weißen Drehhauben neben der Scheune
  oast: {
    dach: DECKE.rot, mass: [23, 9.5],
    baue(b) {
      teil(b, 3.5, 0, 0, () => hof(b, {
        w: 15, d: 8, h: [2.8, 2.5], wand: [{ art: 'backstein', col: ROT }, { art: 'holz', col: LACK.graphit, brett: 'quer' }], dach: { first: 'x', rh: 4, oe: 0.35, og: 0.2 }, v: ['F.T.F', 'F.F.F'], s: ['F', 'F'], k: ['F.F.F', 'F.F'], fen: { w: 1, h: 1.2, rahmen: HOLZ.weiss },
        tuer: { col: HOLZ.weiss, rahmen: HOLZ.weiss },
      }));
      const n = b.weit ? 7 : b.lod ? 10 : 18;
      for (const [x, z] of [[-6.6, 1.6], [-9, -2.3]].slice(0, 2)) {
        gemauert(b, 'backstein', ROT, () => b.F.cyl(x, 0, z, 2.35, 2.35, 5.3, ROT, { seg: n, top: false, g: [0.86, 1.02] }));
        b.dach(() => b.R.cyl(x, 5.1, z, 2.6, 0.75, 5, HELL, { seg: n, g: [0.84, 1.05] }), 0.01);
        b.F.lathe(x, 10.1, z, [[0.78, 0], [0.62, 0.9], [0.1, 2.1]], HOLZ.weiss, { seg: b.lod ? 6 : 10 });
      }
    },
  },
  // Schottisches und irisches Bauernhaus: weiß, niedrig, Kamine auf den Giebeln
  croft: {
    dach: DECKE.schiefer, mass: [14.5, 7],
    baue(b) {
      const m = hof(b, {
        w: 14, d: 6.2, h: [2.6, 0.5], sockel: 0.2, sockelCol: FASSADE.schiefer, wand: [{ col: WEISS }], dach: { first: 'x', rh: 3.3, oe: 0.2, og: 0.06 }, v: ['F.T.F'], s: ['f'], k: ['f.f'], fen: { w: 0.95, h: 1.2, rahmen: FASSADE.schiefer, kreuz: 2 }, tuer: { col: HOLZ.falun, rahmen: FASSADE.schiefer },
        schorn: [[-0.96, 0, WEISS], [0.96, 0, WEISS]],
      });
      gauben(b, m, [-4.4, 4.4], 0.12, { w: 1.4, h: 1.3, wand: WEISS, rahmen: FASSADE.schiefer });
    },
  },
  irlandhaus: {
    dach: REET, mass: [13.5, 7],
    baue(b) {
      hof(b, {
        w: 13, d: 5.8, h: [2.6], sockel: 0.35, sockelCol: DECKE.anthrazit, wand: [{}], dach: { first: 'x', rh: 3.4, oe: 0.35, og: 0.03, t: 0.44 }, v: ['F.TF'], s: [''], k: ['f.f'], fen: { w: 0.9, h: 1.05, rahmen: HOLZ.weiss, kreuz: 2 }, tuer: { col: LACK.tanne, rahmen: HOLZ.weiss },
        schorn: [[-0.94, 0, WEISS], [0.25, 0, WEISS], [0.94, 0, WEISS]],
      });
    },
  },
  steinvilla: {
    dach: DECKE.schiefer, mass: [13.5, 9.5],
    baue(b) {
      const wand = { art: 'quader', col: GRANIT };
      const fen = { w: 1, h: 1.6, rahmen: HOLZ.weiss, kreuz: 1 };
      const m = hof(b, { w: 13, d: 8.4, h: [3, 1.6], sockel: 0.2, wand: [wand], dach: { first: 'x', rh: 3.7, oe: 0.25, og: 0.05 }, v: ['F.T.F'], s: ['f'], k: ['F.F.F'], fen, tuer: { w: 1.2, col: HOLZ.blau, rahmen: FASSADE.zink, licht: true }, schorn: [[-0.96, 0, GRANIT], [0.96, 0, GRANIT]] });
      for (const x of [-4.4, 0, 4.4]) zwerchhaus(b, m, x, 1.8, 0.7, 1.4, { wand, muster: 'F', fen: { ...fen, h: 1.4 } });
    },
  },
  // --- Skandinavien und Finnland ------------------------------------------------------------------------------------------------
  falu: {
    dach: DECKE.rot, mass: [12.5, 12],
    baue(b) {
      const m = hof(b, {
        w: 12, d: 7.5, h: [2.7, 1.1], sockel: 0.5, sockelCol: STEIN.granit, wand: [{ art: 'holz', col: HOLZ.falun, brett: 'auf' }], dach: { first: 'x', rh: 3.6, oe: 0.45, og: 0.35 }, v: ['FF.FF'], s: ['F.F'], k: ['F.F.F'], gs: ['F'], ecken: HOLZ.weiss,
        fen: { w: 1.05, h: 1.3, rahmen: HOLZ.weiss, kreuz: 2 }, schorn: [[0.15, 0, ROT]],
      });
      // Vorbau über der Tür
      teil(b, 0, m.S + 0.8, 0, () => hof(b, {
        w: 2.8, d: 1.7, h: [2.6], sockel: 0.5, sockelCol: STEIN.granit, wand: [{ art: 'holz', col: HOLZ.falun }], dach: { first: 'z', rh: 1.3, oe: 0.3, og: 0.3, t: 0.16 }, v: ['T'], s: ['f'], ecken: HOLZ.weiss, fen: { rahmen: HOLZ.weiss }, tuer: { col: LACK.salbei, rahmen: HOLZ.weiss, licht: true },
      }));
    },
  },
  rotescheune: {
    dach: DECKE.blech, mass: [22.5, 10.5],
    baue(b) {
      hof(b, {
        w: 22, d: 9.5, h: [4], sockel: 0.5, sockelCol: STEIN.granit, wand: [{ art: 'holz', col: HOLZ.falun, brett: 'auf' }], dach: { first: 'x', rh: 4.3, oe: 0.5, og: 0.4 }, v: ['ffG.fTf'], s: ['G'], k: ['f.f.G.f'], gs: ['f'], ecken: HOLZ.weiss, fen: { rahmen: HOLZ.weiss },
        tuer: { col: HOLZ.weiss, rahmen: HOLZ.weiss }, tore: { w: 3.4, h: 3.3, col: HOLZ.falun, rahmen: HOLZ.weiss },
      });
    },
  },
  norsk: {
    dach: DECKE.anthrazit, mass: [12.5, 11],
    baue(b) {
      const m = hof(b, {
        w: 12, d: 8, h: [2.8, 1.6], sockel: 0.7, sockelCol: FASSADE.beton, wand: [{ art: 'holz', brett: 'quer' }], dach: { first: 'x', rh: 4, oe: 0.45, og: 0.45 }, v: ['F.T.F'], s: ['F.F'], k: ['F.F.F'], gs: ['FF'], ecken: HOLZ.weiss, fen: { w: 1.1, h: 1.35, rahmen: HOLZ.weiss, kreuz: 2 },
        tuer: { col: BACKSTEINE.klinker[2], rahmen: HOLZ.weiss, licht: true, stufen: false }, schorn: [[-0.2, 0, ROT]],
      });
      zwerchhaus(b, m, 0, 3.6, 1, 2, { wand: { art: 'holz' }, muster: 'FF', fen: { w: 0.9, h: 1.3, rahmen: HOLZ.weiss } });
      b.at(0, 0, 4, 0, () => veranda(b, -2, 2, 0.7, { tief: 1.5, h: 2.3, dach: DECKE.anthrazit, felder: 1 }));
    },
  },
  // Stabbur: Speicher aus Balken auf Füßen, Gras auf dem Dach
  stabbur: {
    dach: GRAS, mass: [5, 5.5],
    baue(b) {
      const HOLZTEER = PAL.timber;
      for (const x of [-2, 2]) for (const z of [-2, 2]) b.F.box(x, 0, z, 0.55, 0.9, 0.55, STEIN.grauwacke, { skip: 'tb' });
      b.F.box(0, 0.85, 0, 5, 2.4, 5, HOLZTEER, { g: [0.84, 1] });
      b.F.box(0, 3.2, 0, 6.4, 2.5, 6.2, HOLZTEER, { g: [0.8, 1.04] });
      b.at(0, 0, 2.5, 0, () => {
        tor(b, 0, 1, 1.2, 1.9, HOLZ.dunkel, { rahmen: HOLZ.braun, r: 0.14 });
        if (!b.lod) for (const [i, h] of [0.99, 0.66, 0.33].entries()) b.F.box(0, 0, 0.12 + 0.22 * i, 1.5, h, 0.23, STEIN.grauwacke, { skip: 'b' });
      });
      b.at(0, 0, 3.1, 0, () => {
        bretter(b, 6.4, 3.2, 5.7, HOLZTEER, { senkrecht: true });
        offnen(b, 4, 3.6, 1.8, 'f.f', { fen: { rahmen: HOLZ.weiss } });
      });
      b.at(0, 0, 0, 0, () => {
        b.F.extrude([[-3.2, 5.7], [3.2, 5.7], [0, 7.7]], -3.09, 3.09, HOLZTEER, { sides: false });
        b.organisch(() => b.gable(0, 5.7, 0, 6.4, 6.2, 2, GRAS, { axis: 'z', oe: 0.5, og: 0.5, t: 0.42, part: b.F }), 0.97);
      });
    },
  },
  // Rintamamiestalo: das Haus der finnischen Nachkriegszeit, fast ein Würfel unter steilem Dach
  rintama: {
    dach: DECKE.schieferhell, mass: [9.5, 11],
    baue(b) {
      hof(b, {
        w: 9, d: 8, h: [2.8, 0.5], sockel: 0.8, sockelCol: STEIN.granit, wand: [{ art: 'holz', brett: 'auf' }], dach: { first: 'x', rh: 4.4, oe: 0.4, og: 0.35 }, v: ['F.FF'], s: ['F.F'], k: ['F.F'], gs: ['F.F'], ecken: HOLZ.weiss, fen: { w: 1.2, h: 1.3, rahmen: HOLZ.weiss, kreuz: 1 }, schorn: [[0, 0, ROT]],
      });
      b.at(-1.1, 0, 4, 0, () => {
        veranda(b, -1.2, 1.2, 0.8, { tief: 1.4, h: 2.2, dach: DECKE.schieferhell, felder: 1 });
        b.door(0, 1, 2, HOLZ.braun, { y: 0.8, frame: HOLZ.weiss });
      });
    },
  },
  // Vierseithof auf Fünen und Seeland: gelb gekalktes Fachwerk unter Reet
  daenenhof: {
    dach: REET, mass: [28.5, 22.5],
    baue(b) {
      const [w, d, tief, H] = [28, 22, 7, 2.9];
      ringhof(b, w, d, tief, H, 5, { t: 0.5, oe: 0.5, kantig: true });
      const fen = { w: 0.95, h: 1.15, rahmen: HOLZ.weiss };
      for (const [ry, len, aus, muster] of [[0, w, d / 2, 'FF.F.B.F.FF'], [Math.PI / 2, d, w / 2, 'f.F..f..f'], [Math.PI, w, d / 2, 'f..G..f..f'], [-Math.PI / 2, d, w / 2, 'F.F.F.F.F']]) {
        b.at(0, 0, 0, ry, () => b.at(0, 0, aus, 0, () => {
          const offen = offnen(b, len, 0.2, H - 0.3, muster, { fen, vorn: ry === 0, tore: { w: 2.8, h: 2.7, col: HOLZ.gruen, y: 0.02 } });
          fachwerk(b, len, 0.1, H - 0.1, offen, { col: HOLZ.dunkel, art: 'gitter', grob: ry !== 0 });
        }));
      }
      b.F.box(-5, H + 4.3, d / 2 - tief / 2, 0.8, 1.6, 0.8, ROT, { skip: 'b' });
      b.F.box(5, H + 4.3, d / 2 - tief / 2, 0.8, 1.6, 0.8, ROT, { skip: 'b' });
    },
  },
  // Landarbeiter- und Bauernhaus in Dänemark und Schonen: niedrig, ocker oder weiß, Krüppelwalm mit roten Pfannen
  daenenhaus: {
    dach: DECKE.hellrot, mass: [17, 9],
    baue(b) {
      const m = hof(b, {
        w: 16.5, d: 8, h: [2.8], sockel: 0.45, sockelCol: FASSADE.stahl, wand: [{}], dach: { first: 'x', form: 'krueppel', kw: 0.35, rh: 4.7, oe: 0.35, og: 0.25 }, v: ['FF.TF.FF'], s: ['F.F'], k: ['F.F.F'], gs: ['F'], fen: { w: 1.1, h: 1.25, rahmen: HOLZ.weiss, kreuz: 2 },
        tuer: { col: HOLZ.blau, rahmen: HOLZ.weiss, licht: true }, schorn: [[-0.5, 0, ROT], [0.4, 0, ROT]],
      });
      zwerchhaus(b, m, -0.6, 3, 1.4, 1.7, { muster: 'F', fen: { w: 1.1, h: 1.2, rahmen: HOLZ.weiss } });
    },
  },
  // --- Polen und das Baltikum ----------------------------------------------------------------------------------------------------
  // „Kostka“: der polnische Würfel der Siebziger, fast flaches Dach, bunter Putz, Balkon
  kostka: {
    dach: DECKE.anthrazit, mass: [10.5, 11],
    baue(b) {
      hof(b, {
        w: 10, d: 10, h: [2.7, 2.7], sockel: 1, sockelCol: STEIN.granit, wand: [{}], dach: { first: 'x', form: 'walm', rh: 1.5, oe: 0.4 }, v: ['F.TF', 'F.FF'], s: ['F.F', 'F.F'], k: ['F.F', 'F.F'], fen: { w: 1.6, h: 1.4, rahmen: HOLZ.weiss, kreuz: 1 }, tuer: { col: HOLZ.braun, rahmen: HOLZ.weiss, licht: true },
        schorn: [[0.2, 0.1, FASSADE.rosenstein]],
      });
      b.at(0, 0, 5, 0, () => {
        b.F.box(2.2, 3.55, 0.6, 5, 0.16, 1.2, FASSADE.zink);
        b.F.box(2.2, 3.71, 1.16, 5, 0.85, 0.06, DECKE.schieferhell, { skip: 'b' });
        if (!b.weit) for (const s of [-1, 1]) b.F.box(2.2 + s * 2.47, 3.71, 0.6, 0.06, 0.85, 1.1, DECKE.schieferhell, { skip: 'b' });
      });
    },
  },
  // Holzhaus in Podlachien: Giebel zur Straße, Bretter in Honig, geschnitzte weiße Rahmen
  podlasie: {
    dach: DECKE.schieferhell, mass: [8, 15.5],
    baue(b) {
      const HONIG = HOLZ.honig;
      hof(b, {
        w: 7.5, d: 15, h: [2.8], sockel: 0.5, sockelCol: STEIN.feldstein, wand: [{ art: 'holz', col: HONIG, brett: 'quer' }], giebel: { art: 'holz', col: mix(HONIG, FASSADE.licht, 0.25), brett: 'auf' }, dach: { first: 'z', rh: 4.2, oe: 0.5, og: 0.45 }, v: ['F.F'], s: ['F.F.T.F'], k: ['F'], gv: ['F'], ecken: FASSADE.creme,
        fen: { w: 1, h: 1.35, rahmen: HOLZ.weiss, laden: LACK.tuerkis, kreuz: 2 }, tuer: { col: LACK.tuerkis, rahmen: HOLZ.weiss }, schorn: [[0, 0.1, ROT]],
      });
    },
  },
  // Einfamilienhaus im heutigen Polen: Walmdach mit dunklen Pfannen, Garage, helle Wände
  polenneu: {
    dach: DECKE.anthrazit, mass: [16.5, 13.5],
    baue(b) {
      hof(b, {
        w: 16, d: 10, h: [2.9], wand: [{}], dach: { first: 'x', form: 'walm', rh: 4.4, oe: 0.7 }, v: ['F.F.G'], s: ['F.F'], k: ['F.F.F.F'], fen: { w: 1.8, h: 1.4, rahmen: DECKE.braun, kreuz: 1 }, tore: { w: 2.9, h: 2.4, col: FASSADE.zink, y: 0.02 }, schorn: [[-0.2, 0, ROT]],
      });
      teil(b, -0.6, 5.4, 0, () => hof(b, { w: 3, d: 1.8, h: [2.9], wand: [{}], dach: { first: 'z', rh: 1.6, oe: 0.4, og: 0.3 }, v: ['T'], tuer: { w: 1.2, col: HOLZ.braun, rahmen: DECKE.braun, licht: true } }));
    },
  },
  // Holzhaus in Litauen und Lettland: bunte Bretter, die verglaste Veranda mit Giebel in der Mitte
  litauen: {
    dach: DECKE.schieferhell, mass: [13.5, 12],
    baue(b) {
      const m = hof(b, {
        w: 13, d: 7.5, h: [2.8], sockel: 0.5, sockelCol: STEIN.feldstein, wand: [{ art: 'holz', brett: 'quer' }], dach: { first: 'x', form: 'krueppel', kw: 0.25, rh: 3.9, oe: 0.45, og: 0.4 }, v: ['F.F...F.F'], s: ['F.F'], k: ['F.F.F'], gs: ['F'], ecken: HOLZ.weiss, fen: { w: 1, h: 1.3, rahmen: HOLZ.weiss, laden: HOLZ.weiss, kreuz: 2 },
        schorn: [[0.15, 0, ROT]],
      });
      teil(b, 0, m.S + 0.9, 0, () => hof(b, {
        w: 3.8, d: 1.9, h: [2.6], sockel: 0.5, sockelCol: STEIN.feldstein, wand: [{ art: 'holz' }], dach: { first: 'z', rh: 1.7, oe: 0.35, og: 0.3, t: 0.16 }, v: ['FTF'], s: ['F'], gv: ['f'], ecken: HOLZ.weiss, fen: { w: 0.8, h: 1.4, rahmen: HOLZ.weiss, kreuz: 2 }, tuer: { col: HOLZ.braun, rahmen: HOLZ.weiss },
      }));
    },
  },
  // --- Nordamerika -----------------------------------------------------------------------------------------------------------------
  // Farmhouse im Mittleren Westen: weiße Bretter, Giebel, breite Veranda
  farmhouse: {
    dach: SCHINDELN, mass: [14.5, 11],
    baue(b) {
      const wand = [{ art: 'holz', col: WEISS, brett: 'quer' }];
      const fen = { w: 0.95, h: 1.6, rahmen: HOLZ.weiss, laden: FASSADE.anthrazit, kreuz: 1 };
      teil(b, -3.4, 0, 0, () => hof(b, { w: 7, d: 10, h: [2.9, 2.7], sockel: 0.6, sockelCol: STEIN.grauwacke, wand, dach: { first: 'z', rh: 4, oe: 0.4, og: 0.4 }, v: ['F.F', 'F.F'], s: ['', 'F....'], l: ['F.F', 'F.F'], k: ['F.F', 'F.F'], gv: ['f'], fen, schorn: [[0, -0.3, ROT]] }));
      teil(b, 3.6, -1, 0, () => hof(b, { w: 7, d: 8, h: [2.9, 2.2], sockel: 0.6, sockelCol: STEIN.grauwacke, wand, dach: { first: 'x', rh: 3.2, oe: 0.4, og: 0.4 }, v: ['T.F', 'F.F'], s: ['F', 'F'], l: ['', ''], k: ['F.F', 'F'], gs: ['f'], fen, tuer: { col: HOLZ.gruen, rahmen: HOLZ.weiss, licht: true, stufen: false } }));
      b.at(3.5, 0, 3, 0, () => veranda(b, -3.35, 3.5, 0.6, { tief: 2.4, dach: SCHINDELN, auf: -2.23 }));
    },
  },
  // Rote Scheune in Wisconsin: Mansarddach, weiße Kreuze auf dem Tor, daneben das Silo
  redbarn: {
    dach: DECKE.blech, mass: [18.5, 18.5],
    baue(b) {
      const SCHEUNENROT = PAL.rust;
      teil(b, -2.8, 0, 0, () => hof(b, {
        w: 12, d: 18, h: [3.8], sockel: 0.9, sockelCol: STEIN.feldstein, wand: [{ art: 'holz', col: SCHEUNENROT, brett: 'auf' }], dach: { first: 'z', form: 'knick', rh: 6.4, oe: 0.45, og: 0.6 }, v: ['f.G.f'], s: ['f.f.f.f.f'], k: ['f.G.f'], gv: ['.L.', 'f'], ecken: HOLZ.weiss, fen: { rahmen: HOLZ.weiss },
        tore: { w: 3.8, h: 3.5, col: SCHEUNENROT, rahmen: HOLZ.weiss },
      }));
      if (!b.weit) b.at(-2.8, 0, 9, 0, () => {
        for (const s of [-1, 1]) for (const [y0, y1] of [[0.2, 4.2], [4.2, 0.2]]) balkenkreuz(b, s * 0.95, 0.85, y0, y1);
      });
      silo(b, 6.6, -1.5, 2.6, 13.5, FASSADE.kalk, DECKE.blech);
    },
  },
  // Getreidesilos aus Wellblech an der Bahn und an der Straße (Prärie, Mittlerer Westen, Texas)
  getreidesilos: {
    dach: DECKE.blech, mass: [26.5, 8.5],
    baue(b) {
      for (const [x, r, h] of [[-9, 4.1, 8.4], [0, 4.1, 8.4], [9, 4.1, 8.4]]) {
        const n = b.weit ? 8 : b.lod ? 12 : 22;
        b.F.cyl(x, 0, 0, r, r, h, PAL.concrete, { seg: n, top: false, g: [0.84, 1.04] });
        b.F.cyl(x, h, 0, r + 0.12, 0.6, 2.2, FASSADE.kiesel, { seg: n, top: true, g: [0.88, 1.05] });
        if (!b.lod) for (let y = 1.4; y < h - 0.4; y += 1.4) b.F.cyl(x, y, 0, r + 0.03, r + 0.03, 0.09, DECKE.blech, { seg: n, top: false });
      }
      // Förderturm mit Laufsteg
      b.F.box(-4.5, 0, -2.6, 1.6, 13.4, 1.6, FASSADE.zink, { skip: 'b', g: [0.86, 1.04] });
      b.F.box(-4.5, 13.4, -2.6, 2.4, 1.6, 2.4, FASSADE.kiesel, { g: [0.9, 1.04] });
      b.F.box(2.4, 11, -2.2, 13.4, 0.35, 0.7, DECKE.blech);
    },
  },
  // Ranch House: lang und niedrig, Backstein, die Garage im Haus
  ranchhaus: {
    dach: SCHINDELN, mass: [23.5, 11.5],
    baue(b) {
      const wand = [{ art: 'backstein' }];
      teil(b, 1.5, -1, 0, () => hof(b, { w: 20, d: 8.6, h: [2.8], sockel: 0.2, wand, dach: { first: 'x', form: 'krueppel', kw: 0.5, rh: 2.3, oe: 0.7, og: 0.4, t: 0.2 }, v: ['..FTF.F'], s: ['F'], l: [''], k: ['F.F.F.F'], fen: { w: 1.7, h: 1.3, rahmen: HOLZ.weiss, kreuz: 1 }, tuer: { col: DECKE.dunkelrot, rahmen: HOLZ.weiss, licht: true }, schorn: [[0.35, -0.2, ROT]] }));
      teil(b, -7.6, 0.8, 0, () => hof(b, { w: 7, d: 9.4, h: [2.8], sockel: 0.05, wand, dach: { first: 'z', rh: 2, oe: 0.55, og: 0.45, t: 0.2 }, v: ['G'], l: ['F.F'], s: ['', ''], fen: { w: 1.1, h: 1.2, rahmen: HOLZ.weiss }, tore: { w: 4.8, h: 2.35, col: PAL.birch, rahmen: HOLZ.weiss, y: 0.02 } }));
      b.at(3, 0, 3.3, 0, () => { if (!b.weit) for (const x of [-5.6, -2.83, -0.07, 2.7]) b.F.box(x, 0, 0.55, 0.2, 2.64, 0.2, HOLZ.weiss, { skip: 'tb' }); });
    },
  },
  // Bungalow in Florida: Pastell, weißes Walmdach, Garage
  bungalow: {
    dach: FASSADE.kiesel, mass: [18.5, 12.5],
    baue(b) {
      teil(b, 0, -1, 0, () => hof(b, { w: 18, d: 9.4, h: [2.8], sockel: 0.2, wand: [{}], dach: { first: 'x', form: 'walm', rh: 2.4, oe: 0.7, t: 0.24 }, v: ['...TFF.F'], s: ['F.F'], k: ['F.F.F.F'], fen: { w: 1.7, h: 1.4, rahmen: HOLZ.weiss, kreuz: 1 }, tuer: { w: 1.2, col: 0x3f8f96, rahmen: HOLZ.weiss, licht: true } }));
      teil(b, -5.4, 2, 0, () => hof(b, { w: 6.4, d: 8, h: [2.8], sockel: 0.05, wand: [{}], dach: { first: 'z', form: 'walm', rh: 1.8, oe: 0.6, t: 0.24 }, v: ['G'], s: [''], l: ['...F'], fen: { w: 1.2, h: 1.2, rahmen: HOLZ.weiss }, tore: { w: 4.6, h: 2.3, col: HOLZ.weiss, rahmen: HOLZ.weiss, y: 0.02 } }));
      if (!b.weit) b.at(1.2, 0, 3.7, 0, () => { for (const x of [-3.2, -1.25]) b.F.box(x, 0, 0.5, 0.32, 2.8, 0.32, HOLZ.weiss, { skip: 'tb' }); });
    },
  },
  // Haus in den Vororten Kaliforniens: Stuck, orange Ziegel, doppelte Garage, Bogen am Eingang
  stuccohaus: {
    dach: DECKE.orange, mass: [15.5, 14.5],
    baue(b) {
      teil(b, 1.2, -1.6, 0, () => hof(b, { w: 12.6, d: 10, h: [2.9, 2.7], sockel: 0.2, wand: [{}], dach: { first: 'x', form: 'walm', rh: 2.2, oe: 0.5, t: 0.22 }, v: ['..BF', '.FFF'], s: ['F.F', 'F.F'], l: ['F..', 'F.f'], k: ['F.F.F', 'F.F.F'], fen: { w: 1.5, h: 1.4, rahmen: FASSADE.creme, kreuz: 1 }, tore: { w: 2, h: 2.6, col: HOLZ.braun, rahmen: FASSADE.creme } }));
      teil(b, -4.1, 2, 0, () => hof(b, { w: 6.6, d: 10, h: [2.9], sockel: 0.05, wand: [{}], dach: { first: 'z', rh: 1.7, oe: 0.45, og: 0.35, t: 0.22 }, v: ['G'], l: ['F.F'], s: [''], fen: { w: 1.1, h: 1.2, rahmen: FASSADE.creme }, tore: { w: 4.9, h: 2.35, col: FASSADE.sand, rahmen: FASSADE.creme, y: 0.02 } }));
    },
  },
  // Colonial in Neuengland: fünf Achsen, schwarze Läden, der große Kamin in der Mitte
  colonial: {
    dach: SCHINDELN, mass: [19.5, 10],
    baue(b) {
      const wand = [{ art: 'holz', brett: 'quer' }];
      const fen = { w: 0.95, h: 1.5, rahmen: HOLZ.weiss, laden: LACK.graphit, kreuz: 2 };
      teil(b, -3, 0, 0, () => hof(b, { w: 13, d: 9, h: [2.8, 2.7], wand, dach: { first: 'x', rh: 3.7, oe: 0.3, og: 0.25 }, v: ['FFTFF', 'FFFFF'], s: ['', 'F...'], l: ['F.F', 'F.F'], k: ['F.F.F', 'F.F.F'], gs: ['F'], ecken: HOLZ.weiss, fen, tuer: { w: 1.2, col: LACK.weinrot, rahmen: HOLZ.weiss, licht: true }, schorn: [[0, 0, ROT]] }));
      teil(b, 6.4, -0.8, 0, () => hof(b, { w: 6, d: 7, h: [2.8], sockel: 0.1, wand, dach: { first: 'x', rh: 3.4, oe: 0.3, og: 0.25 }, v: ['G'], s: ['F'], l: [''], k: ['F'], gs: ['f'], ecken: HOLZ.weiss, fen, tore: { w: 2.9, h: 2.4, col: LACK.weinrot, rahmen: HOLZ.weiss, y: 0.02 } }));
      b.at(-3, 0, 4.5, 0, () => {
        b.F.extrude([[-1.2, 2.75], [1.2, 2.75], [0, 3.35]], 0, 0.35, HOLZ.weiss, { caps: 'f' });
        for (const s of [-1, 1]) b.F.box(s * 0.98, 0.3, 0.1, 0.22, 2.45, 0.2, HOLZ.weiss, { skip: 'kb' });
      });
    },
  },
  // Craftsman-Bungalow: tief herabgezogenes Dach über der Veranda, breite Gaube
  craftsman: {
    dach: SCHINDELN, mass: [11, 16],
    baue(b) {
      const m = hof(b, {
        w: 10.5, d: 10, h: [2.8, 0.6], sockel: 0.6, sockelCol: STEIN.grauwacke, wand: [{ art: 'holz', brett: 'quer' }], dach: { first: 'x', rh: 3.6, oe: 0.6, og: 0.6 }, v: ['FTF'], s: ['F.F.F'], k: ['F.F.F'], gs: ['FF'], fen: { w: 1.5, h: 1.4, rahmen: HOLZ.weiss, kreuz: 1 }, tuer: { w: 1.1, col: HOLZ.braun, rahmen: HOLZ.weiss, licht: true, stufen: false },
        schorn: [[-0.8, 0.15, STEIN.grauwacke]],
      });
      b.at(0, 0, 5, 0, () => {
        veranda(b, -5.25, 5.25, 0.6, { tief: 2.6, h: 2.5, dach: SCHINDELN, felder: 3 });
        if (!b.weit) for (const x of [-5, -1.7, 1.7, 5]) b.F.box(x, 0, 2.5, 0.75, 1.5, 0.75, STEIN.grauwacke, { skip: 'b' });
      });
      zwerchhaus(b, { ...m, S: m.S - 1.6, H: m.H + 1.05 }, 0, 5, 0.9, 1.3, { muster: 'FFF', wand: { art: 'holz' }, fen: { w: 1.1, h: 1, rahmen: HOLZ.weiss, kreuz: 1 } });
    },
  },
  // Adobe in New Mexico: runde Lehmmauern, Balkenköpfe, blaue Tür
  adobe: {
    dach: LEHM, mass: [20, 13.5],
    baue(b) {
      const wand = [{ col: LEHM }];
      const fen = { w: 1, h: 1.1, rahmen: LACK.see, kreuz: 1 };
      const tuer = { w: 1.2, col: LACK.see, rahmen: PAL.timber };
      const flach = { form: 'flach', brust: 0.55, belag: mix(LEHM, 0xffe6c0, 0.2) };
      teil(b, 2.4, -1.4, 0, () => hof(b, { w: 13, d: 10, h: [3.6], sockel: 0, wand, dach: flach, v: ['.FTF.F'], s: ['F.F'], k: ['F.F.F'], fen, tuer }));
      teil(b, -6.4, 0.4, 0, () => hof(b, { w: 7, d: 12, h: [3], sockel: 0, wand: [{ col: mix(LEHM, 0xffe6c0, 0.12) }], dach: flach, v: ['F.F'], l: ['f.F'], s: [''], k: ['F'], fen, tuer }));
      if (!b.weit) for (let i = 0; i < 8; i++) b.F.box(-3 + i * 1.55, 3.05, 3.85, 0.22, 0.22, 0.6, PAL.timber, { skip: 'k' });
      b.at(3, 0, 3.6, 0, () => {
        b.F.box(0, 2.55, 1.1, 8, 0.24, 2.2, PAL.timber, { g: [0.8, 1] });
        if (!b.weit) for (const x of [-3.8, -0.6, 1.6, 3.8]) b.F.box(x, 0, 2, 0.26, 2.55, 0.26, PAL.timber, { skip: 'tb' });
      });
    },
  },
  // Haus im Süden: Säulen über zwei Geschosse, grüne Läden
  suedstaatenhaus: {
    dach: SCHINDELN, mass: [15.5, 13],
    baue(b) {
      teil(b, 0, -1.3, 0, () => hof(b, {
        w: 15, d: 9.6, h: [3.2, 3], sockel: 0.7, sockelCol: ROT, wand: [{ art: 'holz', col: WEISS, brett: 'quer' }], dach: { first: 'x', form: 'walm', rh: 3.2, oe: 0.4 }, v: ['FFTFF', 'FFTFF'], s: ['F.F', 'F.F'], k: ['F.F.F', 'F.F.F'], fen: { w: 1.05, h: 1.9, rahmen: HOLZ.weiss, laden: HOLZ.gruen, kreuz: 2 },
        tuer: { w: 1.3, col: HOLZ.gruen, rahmen: HOLZ.weiss, licht: true, stufen: false }, schorn: [[-0.9, 0, ROT], [0.9, 0, ROT]],
      }));
      b.at(0, 0, 3.5, 0, () => {
        b.F.box(0, 0, 1.4, 14.6, 0.7, 2.8, ROT, { skip: 'bk', g: [0.8, 1] });
        b.F.box(0, 3.7, 1.35, 14.6, 0.2, 2.7, WEISS, { skip: 'k' });
        // Das Dach der Veranda läuft ins Hauptdach, darunter eine Decke, an den Seiten Wangen: Als Blatt ohne Dicke endete es über dem
        // Hauptdach in der Luft, und von der Seite sah man darunter durch (R84-A166)
        pultdach(b, -7.6, 7.6, [3.1, 6.92], [-0.9, 7.65], { t: 0.16 });
        b.at(0, 0, 0, Math.PI / 2, () => b.F.extrude([[-2.9, 6.7], [0.9, 6.7], [0.9, 7.55], [-2.9, 6.83]], -7.35, 7.35, WEISS, { sides: false }));
        if (!b.weit) b.F.quad([-7.35, 6.7, 0], [7.35, 6.7, 0], [7.35, 6.7, 2.75], [-7.35, 6.7, 2.75], WEISS, { k: 0.86 });
        b.F.box(0, 6.34, 2.85, 14.9, 0.45, 0.3, WEISS);
        const n = b.weit ? 4 : 6;
        for (let i = 0; i < n; i++) {
          const x = -7 + (14 * i) / (n - 1);
          if (b.lod) b.F.box(x, 0.7, 2.6, 0.42, 5.8, 0.42, WEISS, { skip: 'tb' });
          else b.F.cyl(x, 0.7, 2.6, 0.25, 0.2, 5.8, WEISS, { seg: 10, top: false });
        }
        if (!b.weit) b.F.box(0, 4.6, 2.62, 14, 0.08, 0.08, WEISS);
        if (!b.lod) for (const s of [-1, 1]) b.F.box(s * 4.2, 1.6, 2.62, 5.6, 0.08, 0.08, WEISS);
        stufen(b, 0, 0.7, 2.8, 2.4, ROT);
      });
    },
  },
  // Shotgun-Häuser in Louisiana: schmal, bunt, die Veranda vorn unter dem Giebel
  shotgun: {
    dach: SCHINDELN, mass: [13.5, 16],
    baue(b) {
      for (const [x, col, laden] of [[-3.7, undefined, LACK.graphit], [3.7, WEISS, 0x4d8f8c]]) {
        teil(b, x, -1.2, 0, () => hof(b, {
          w: 5.6, d: 13, h: [3.2], sockel: 0.7, sockelCol: STEIN.bruch, wand: [{ art: 'holz', col, brett: 'quer' }], dach: { first: 'z', rh: 2.4, oe: 0.35, og: 0.3 }, v: ['FT'], s: ['F.F.F'], k: ['F'], gv: ['f'], ecken: HOLZ.weiss, fen: { w: 0.9, h: 1.9, rahmen: HOLZ.weiss, laden, kreuz: 2 },
          tuer: { w: 1.05, col: laden, rahmen: HOLZ.weiss, licht: true, stufen: false },
        }));
        b.at(x, 0, 5.3, 0, () => veranda(b, -2.8, 2.8, 0.7, { tief: 2, h: 2.6, dach: SCHINDELN, felder: 2, auf: 1.4 }));
      }
    },
  },
  // Blockhaus in den Rocky Mountains: Stämme, grünes Blechdach, Kamin aus Feldstein
  logcabin: {
    dach: BLECHGRUEN, mass: [14, 13],
    baue(b) {
      const STAMM = 0xa56a3e;
      hof(b, {
        w: 12, d: 9, h: [2.8], sockel: 0.5, sockelCol: FASSADE.beton, wand: [{ art: 'holz', col: STAMM, brett: 'quer' }], giebel: { art: 'holz', col: STAMM, brett: 'auf' }, dach: { first: 'z', rh: 4.2, oe: 0.7, og: 0.9 }, v: ['F.T.F'], s: ['F.F'], k: ['F.F'], gv: ['F.F'], fen: { w: 1.2, h: 1.3, rahmen: LACK.salbei, kreuz: 1 },
        tuer: { col: LACK.salbei, rahmen: 0x7a4a2c, stufen: false },
      });
      gemauert(b, 'bruch', STEIN.grauwacke, () => b.F.box(6.35, 0, -0.6, 1.1, 8.4, 2, STEIN.grauwacke, { skip: 'b', g: [0.88, 1.02] }));
      b.at(0, 0, 4.5, 0, () => veranda(b, -5.6, 5.6, 0.5, { tief: 2, h: 2.2, col: STAMM, dach: BLECHGRUEN, felder: 5 }));
    },
  },
  // --- Mexiko und die Karibik ----------------------------------------------------------------------------------------------------
  mexcubo: {
    dach: DECKE.kalkplatte, mass: [15, 11],
    baue(b) {
      const flach = { form: 'flach', brust: 0.5, belag: PAL.curb };
      teil(b, -3.4, 0, 0, () => hof(b, { w: 8, d: 10, h: [3, 2.8], sockel: 0.7, sockelCol: HOLZ.braun, wand: [{}], dach: flach, v: ['TF', 'FF'], s: ['f', 'F'], k: ['f.f', 'F.F'], fen: { w: 1.4, h: 1.3, rahmen: LACK.graphit, kreuz: 1 }, tuer: { w: 1.1, col: LACK.graphit, rahmen: WEISS } }));
      teil(b, 4, -0.6, 0, () => hof(b, { w: 6.8, d: 8.6, h: [3], sockel: 0.7, sockelCol: HOLZ.braun, wand: [{ col: STEIN.hellsand }], dach: flach, v: ['G'], l: [''], s: ['F'], fen: { w: 1.2, h: 1.2, rahmen: LACK.graphit }, tore: { w: 3, h: 2.5, col: 0x5b6a72, y: 0.02 } }));
      // Wassertank auf dem Dach
      b.F.lathe(-5, 7.05, -2.4, [[0.62, 0], [0.68, 0.2], [0.66, 1.1], [0.3, 1.45], [0.28, 1.6]], LACK.graphit, { seg: b.lod ? 6 : 12 });
      b.F.box(-1.2, 7, -3, 1.6, 1.9, 1.6, STEIN.hellsand, { skip: 'b' });
    },
  },
  karibik: {
    dach: DECKE.blech, mass: [10.5, 10.5],
    baue(b) {
      teil(b, 0, -1, 0, () => hof(b, { w: 10, d: 8, h: [2.9], sockel: 0.4, wand: [{ art: 'holz', brett: 'quer' }], dach: { first: 'x', form: 'walm', rh: 2.6, oe: 0.5 }, v: ['FTF'], s: ['F.F'], k: ['F.F'], ecken: HOLZ.weiss, fen: { w: 1.1, h: 1.4, rahmen: HOLZ.weiss, laden: HOLZ.weiss, kreuz: 1 }, tuer: { col: LACK.ocker, rahmen: HOLZ.weiss, stufen: false } }));
      b.at(0, 0, 3, 0, () => veranda(b, -5, 5, 0.4, { tief: 2, h: 2.5, dach: DECKE.blech, felder: 3 }));
    },
  },
  // --- Jordanien, Armenien, Südafrika, Japan ----------------------------------------------------------------------------------------
  // Jordanien: Würfel aus hellem Kalkstein, Flachdach, Bögen am Eingang, Wassertanks
  jordanhaus: {
    dach: DECKE.kalkplatte, mass: [15.5, 13],
    baue(b) {
      const wand = [{ art: 'quader', col: JURA }];
      const flach = { form: 'flach', brust: 0.9, belag: FASSADE.travertin };
      teil(b, -1.5, -0.8, 0, () => hof(b, { w: 12, d: 11, h: [3.3, 3.2], sockel: 0.3, wand, dach: flach, v: ['F..F', 'F.FF'], s: ['F.F', 'F.F'], k: ['F.F.F', 'F.F.F'], fen: { w: 1.3, h: 1.5, rahmen: FASSADE.creme, kreuz: 1 } }));
      teil(b, 6, -2, 0, () => hof(b, { w: 3.4, d: 8, h: [3.3], sockel: 0.3, wand, dach: flach, v: ['f'], s: ['F'], fen: { w: 1, h: 1.3, rahmen: FASSADE.creme } }));
      b.at(-1.5, 0, 5.8, 0, () => bogengang(b, -2.9, 2.9, 3.4, 2, { t: 0.5, col: JURA, art: 'quader', tief: 0.65 }));
      for (const [x, z] of [[-5, -3], [-3.2, -3]]) b.F.cyl(x, 7.7, z, 0.6, 0.6, 1.2, PAL.birch, { seg: b.lod ? 6 : 10 });
    },
  },
  // Armenien: zwei Geschosse aus rosa Tuff, oben die hölzerne Loggia
  tuffhaus: {
    dach: DECKE.dunkelrot, mass: [13.5, 10.5],
    baue(b) {
      hof(b, {
        w: 13, d: 10, h: [3, 3], sockel: 0.2, wand: [{ art: 'quader', col: TUFF }], dach: { first: 'x', form: 'walm', rh: 2.4, oe: 0.6 }, v: ['FBF', 'F...F'], s: ['f.F', 'F.F'], k: ['f.f', 'F.F'], fen: { w: 1, h: 1.6, rahmen: FASSADE.creme, kreuz: 2 }, tore: { w: 2.2, h: 2.5, col: PAL.glassDark, rahmen: STEIN.tufflicht }, schorn: [[0.6, 0, TUFF]],
      });
      b.at(0, 0, 5, 0, () => {
        b.F.rect(0, 3.35, b.weit ? 0.14 : 0.02, 7, 2.6, mix(DECKE.braun, CITY.ink, 0.4));
        laube(b, -3.6, 3.6, 3.35, { tief: 1.3, col: 0x5d86a0, stuetz: 2.5 });
      });
    },
  },
  // Kapholländisches Farmhaus: weiß, Reet, der geschwungene Giebel über der Tür
  kapholland: {
    dach: REET, mass: [22.5, 10],
    baue(b) {
      const m = hof(b, {
        w: 22, d: 8, h: [3.1], sockel: 0.4, wand: [{ col: WEISS }], dach: { first: 'x', rh: 4.5, oe: 0.45, og: -0.05, t: 0.44 }, v: ['F.F...F.F'], s: ['f'], k: ['F.F.F.F'], fen: { w: 1.1, h: 1.7, rahmen: HOLZ.weiss, laden: HOLZ.gruen, kreuz: 2 },
      });
      // Der mittlere Giebel steht als eigene Wand vor der Traufe, mit der Tür darin
      b.at(0, 0, m.S + 0.6, 0, () => {
        b.F.box(0, 0, -0.4, 5.3, 3.35, 0.8, WEISS, { skip: 'bkt', g: [0.9, 1.02] });
        schmuckgiebel(b, 2.6, 3.3, 3.5, 'kap', { col: WEISS, t: 0.8, rand: FASSADE.sand });
        offnen(b, 4, 0.4, 2.9, 'T', { fen: { rahmen: HOLZ.weiss }, tuer: { w: 1.5, col: HOLZ.gruen, rahmen: FASSADE.sand, licht: true } });
        b.win(0, 4.3, 0.9, 1.2, { frame: FASSADE.sand, cross: 2, flat: true });
      });
      for (const s of [-1, 1]) b.at(s * 11.06, 0, 0, s * Math.PI / 2, () => schmuckgiebel(b, 4, m.H, m.rh, 'kap', { col: WEISS, t: 0.5, rand: FASSADE.sand }));
    },
  },
  // Gasshō-Zukuri und Kayabuki: hohes Reetdach über niedrigen Wänden aus dunklem Holz und weißem Lehm
  minka: {
    dach: REET, mass: [16.5, 12],
    baue(b) {
      const DUNKEL = FASSADE.nussbaum;
      hof(b, {
        // (die Traufe zwei Meter über dem Boden: Mit weiterem Überstand hing das Reet bis auf einen Meter herunter, vor Tür und Fenstern)
        w: 15, d: 9.6, h: [3.1], sockel: 0.4, sockelCol: FASSADE.beton, wand: [{ col: FASSADE.creme, fach: 'gitter', holz: DUNKEL }], giebel: { art: 'holz', col: HOLZ.teer, brett: 'auf' }, dach: { first: 'x', rh: 8.6, oe: 0.5, og: 0.7, t: 0.6 }, v: ['FF.T.FF'], s: ['F.F'], k: ['F.F.F.F'], gs: ['FF', 'F'],
        fen: { w: 1.5, h: 1.5, rahmen: DUNKEL, kreuz: 2 }, tuer: { w: 1.6, col: DUNKEL, rahmen: DUNKEL },
      });
      b.at(0, 0, 4.8, 0, () => b.F.box(0, 0.3, 0.6, 12, 0.14, 1.1, HOLZ.eiche));
    },
  },
  // Bauernhaus mit zwei Dächern: unten der umlaufende Dachkranz, oben das Satteldach mit grauen Pfannen
  japanhaus: {
    dach: DECKE.zinn, mass: [13.5, 10.5],
    baue(b) {
      const DUNKEL = HOLZ.dunkel;
      const [w, d] = [13, 9.6];
      hof(b, {
        w, d, h: [2.7], sockel: 0.4, sockelCol: FASSADE.beton, wand: [{ art: 'holz', col: 0x7a5f49, brett: 'auf' }], dach: { form: 'flach', brust: 0.05, belag: DECKE.zinn }, v: ['F.FFT.F'], s: ['F.F'], k: ['F.F.F'], fen: { w: 1.7, h: 1.6, rahmen: DUNKEL, kreuz: 2 }, tuer: { w: 1.5, col: DUNKEL, rahmen: DUNKEL },
      });
      // Dachkranz rundum
      const [a, i] = [1, 1.2];
      const ring = (q, y) => [[-w / 2 - q, y, d / 2 + q], [w / 2 + q, y, d / 2 + q], [w / 2 + q, y, -d / 2 - q], [-w / 2 - q, y, -d / 2 - q]];
      const [U, O, T] = [ring(a, 2.85), ring(-i, 3.85), ring(a, 2.68)];
      b.dach(() => { for (let k = 0; k < 4; k++) b.R.quad(U[k], U[(k + 1) % 4], O[(k + 1) % 4], O[k], HELL, { g: [0.86, 1.03] }); }, 0.01);
      for (let k = 0; k < 4; k++) {
        b.R.quad(T[k], T[(k + 1) % 4], U[(k + 1) % 4], U[k], HELL, { k: 0.75 });
        if (!b.weit) b.F.quad(ring(0, 2.68)[k], ring(0, 2.68)[(k + 1) % 4], T[(k + 1) % 4], T[k], DECKE.holzschindel);
      }
      b.at(0, 3.2, 0, 0, () => hof(b, { w: w - 2.6, d: d - 2.6, h: [2.4], sockel: 0.1, sockelCol: DECKE.zinn, wand: [{ col: FASSADE.creme }], dach: { first: 'x', rh: 2.7, oe: 0.8, og: 0.7, t: 0.26 }, v: ['F.F.F'], s: ['F'], k: ['F.F.F'], fen: { w: 1.6, h: 1.1, rahmen: DUNKEL, kreuz: 2 } }));
    },
  },
  // Einfamilienhaus im heutigen Japan: fast ein Würfel, helle Platten, Balkon, Stellplatz unter dem Vordach
  japanneu: {
    dach: DECKE.anthrazit, mass: [12.5, 13],
    baue(b) {
      teil(b, -1.5, 0, 0, () => hof(b, { w: 9, d: 9, h: [2.8, 2.7], sockel: 0.4, wand: [{}], dach: { first: 'x', form: 'walm', rh: 1.9, oe: 0.5, t: 0.2 }, v: ['T.F', 'FF'], s: ['F', 'F'], k: ['F.F', 'F.F'], fen: { w: 1.7, h: 1.3, rahmen: FASSADE.anthrazit, kreuz: 1 }, tuer: { w: 1.2, col: HOLZ.dunkel, rahmen: FASSADE.anthrazit, licht: true } }));
      b.at(0.4, 0, 4.5, 0, () => {
        b.F.box(0, 3.1, 0.55, 4.6, 0.18, 1.1, PAL.stone);
        b.F.box(0, 3.28, 1.05, 4.6, 0.95, 0.1, HOLZ.eiche, { skip: 'b' });
        if (!b.weit) for (const s of [-1, 1]) b.F.box(s * 2.25, 3.28, 0.55, 0.1, 0.95, 1, HOLZ.eiche, { skip: 'b' });
      });
      // Vordach am Stellplatz
      b.F.box(4.6, 2.5, 1.2, 3, 0.16, 5.4, PAL.sidewalk);
      if (!b.weit) for (const z of [-1.2, 3.6]) b.F.box(5.9, 0, z, 0.12, 2.5, 0.12, STEIN.granit, { skip: 'tb' });
      b.at(-1.5, 0, 6.2, 0, () => mauer(b, -1.9, 4.3, 1.1, { t: 0.2, col: FASSADE.kalk, deckel: PAL.cobble })); // (rechts neben dem Weg zur Haustür)
    },
  },
};

/** Weißer Balken schräg über einen Torflügel der roten Scheune. */
function balkenkreuz(b, x, halb, y0, y1) {
  const [l, dy] = [2 * halb, y1 - y0];
  const s = Math.sign(dy);
  const [nx, ny] = [(-dy / Math.hypot(l, dy)) * 0.11, (l / Math.hypot(l, dy)) * 0.11];
  const ecken = [[x - halb - nx, y0 - ny], [x + halb - nx, y1 - ny], [x + halb + nx, y1 + ny], [x - halb + nx, y0 + ny]].map(([q, y]) => [q, y, 0.085 + (s > 0 ? 0.004 : 0)]); // (dicht vor dem Torblatt, dorfbau.js tor)
  b.G.quad(...ecken, HOLZ.weiss);
}

/** Silo aus Betonringen oder Blech mit runder Haube. */
function silo(b, x, z, r, h, col, haube) {
  const n = b.weit ? 8 : b.lod ? 12 : 20;
  b.F.cyl(x, 0, z, r, r, h, col, { seg: n, top: false, g: [0.84, 1.04] });
  if (!b.lod) for (let y = 1.6; y < h - 0.5; y += 1.6) b.F.cyl(x, y, z, r + 0.03, r + 0.03, 0.1, mix(col, 0x000000, 0.18), { seg: n, top: false });
  b.F.kuppel(x, h, z, [[r + 0.08, 0], [r * 0.92, r * 0.42], [r * 0.6, r * 0.78], [r * 0.2, r * 0.96], [0, r]], haube, { seg: n, g: [0.86, 1.05] });
}
