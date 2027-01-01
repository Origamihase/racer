// Die Pkw des Verkehrs: Maße und Gesicht je Typ (gebaut in models/karosserie.js, die Kästen dazu in models/kastenwagen.js).
//
// Maße in Metern, längs ab dem Bug (u): L Länge, half halbe Breite, H Höhe, weight Häufigkeit im Verkehr. L, half und H
// sind auch die Trefferflächen des Verkehrs (models/vehicles.js Vehicle) – wer hier nur das Aussehen ändern will, lässt
// sie stehen.
// - axles Achsen, wr Radius der Räder, luft Spalt zwischen Rad und Radlauf, cl Bodenfreiheit am Schweller
// - nose Kante der Haube vorn, belt Gürtellinie an der Frontscheibe, steig: so viel steigt sie bis zum Heck
// - hood Fuß der Frontscheibe, ws ihre Oberkante, re Ende des Dachs, ce Fuß der Heckscheibe (alles in der Wagenmitte)
// - dachB halbe Breite an der Oberkante der Scheiben
// - bug, ende: Rundung des Grundrisses vorn und hinten (tief: so lang, a, b: Exponenten der Superellipse, größer = eckiger)
// - fenster: Seitenfenster – b Mitte der B-Säule, ende [unten, oben] sein hinteres Ende, teilung: Steg zum hinteren
//   Dreiecksfenster
// - tueren: Fugen – vorn, b, hinten (an der Gürtellinie)
// - buckel: so viel höher sind die Kotflügel über den Rädern
//
// gesicht: wo Leuchten, Grill und Stoßfänger sitzen (models/gesicht.js). Orte: ['v', x, y] vorn (x quer ab der Mitte, y
// Höhe), ['s', u, y] an der Seite (u längs), ['h', x, y] hinten; Ecken in der Reihenfolge innen unten, außen unten, außen
// oben, innen oben. grill und mitte liegen um die Wagenmitte: [halbe Breite, Höhe] unten und oben. Felder in den Leuchten
// (linsen, tag, band, bremse, rueckfahr) in Anteilen ihrer Breite und Höhe. Der blinkrahmen umgibt die anderen Lichter
// mit Feldern [innen, außen, unten, oben] bis auf den Rand der Leuchte. Beim blinkring sind Außenradius, Breite nah
// und Breite mittel Anteile des Radius. Echte Marken sind keine gemeint, das Zeichen ist ein schlichter Ring.
const BLINKER_VORN = [[0.01, 0.99, -0.025, 0.39], [0.01, 0.13, 0.39, 0.82], [0.72, 0.99, 0.39, 0.82], [0.01, 0.99, 0.82, 1.025]];
const BLINKER_HOCH = [[0.01, 0.99, 0, 0.4], [0.01, 0.14, 0.4, 0.8], [0.7, 0.99, 0.4, 0.8], [0.01, 0.99, 0.8, 1]];

export const CAR_TYPES = {
  // Stadtwäglein mit großen runden Augen und hellem Dach
  klein: {
    L: 3.62, half: 0.83, H: 1.5, weight: 8, rear: 'hatch', axles: [0.66, 3.02], wr: 0.3, cl: 0.16,
    nose: 0.77, belt: 0.93, steig: 0.05, hood: 0.86, ws: 1.46, re: 3.1, ce: 3.45, dachB: 0.62,
    bug: { tief: 0.74, a: 2.7, b: 2.1 }, ende: { tief: 0.55, a: 3.3, b: 2.1 },
    fenster: { b: 1.98, ende: [2.96, 2.84] }, tueren: { vorn: 1.06, b: 2.06 }, dachFarbe: 'dachHell', sitz: 0.86,
    felge: { speichen: 4, rand: 0.68 }, spiegel: { farbe: 'dachHell' },
    gesicht: {
      scheinwerfer: { oval: ['v', 0.61, 0.665], r: [0.145, 0.118], blinkring: [1.08, 0.63, 0.6] },
      grill: [{ unten: [0.22, 0.588], oben: [0.26, 0.622], streben: 0, rund: 0.016, rahmen: 'chrom' }, { unten: [0.36, 0.27], oben: [0.44, 0.4], streben: 2, rund: 0.05 }],
      nebel: [['v', 0.58, 0.35]], zeichen: [0.688, 0.86], tafel: [0.478, 0.7],
      rueckleuchten: {
        ecken: [['h', 0.59, 0.66], ['s', 3.27, 0.65], ['s', 3.29, 0.89], ['h', 0.6, 0.9]], rund: 0.06,
        band: [[[[0.16, 0.12], [0.84, 0.12], [0.86, 0.88], [0.17, 0.88], [0.16, 0.12]], 0.02]],
        blinkrahmen: [[-0.02, 0.28, -0.06, 1.06], [0.74, 1.02, -0.06, 1.06], [0.28, 0.74, -0.06, 0.19], [0.28, 0.74, 0.81, 1.06]],
        bremse: [[0.3, 0.72, 0.5, 0.78]], rueckfahr: [[0.3, 0.72, 0.22, 0.42]],
      },
      mitte: [[[0.5, 0.235], [0.56, 0.35], 0.03, 'lippe'], [[0.31, 0.632], [0.32, 0.77], 0.02, 'fuge']],
      hinten: [[[['h', 0.56, 0.4], ['h', 0.7, 0.405], ['h', 0.7, 0.427], ['h', 0.56, 0.422]], 0.01, 'lichtGlas']],
      auspuff: [], klappe: { x: [0.56, 0.6], y: 0.585 }, heckwischer: true, haube: { breit: 0.4 },
    },
  },
  // Kompaktwagen: geschlitzte Augen, schmaler Grill, steile Klappe mit Spoiler
  kompakt: {
    L: 4.26, half: 0.895, H: 1.46, weight: 22, rear: 'hatch', axles: [0.87, 3.5], wr: 0.325, cl: 0.17,
    nose: 0.73, belt: 0.92, steig: 0.05, hood: 1.1, ws: 1.84, re: 3.68, ce: 4.07, dachB: 0.655,
    bug: { tief: 0.8, a: 3.3, b: 2.2 }, ende: { tief: 0.5, a: 4.2, b: 2.2 },
    fenster: { b: 2.24, ende: [3.36, 3.2] }, tueren: { vorn: 1.3, b: 2.22, hinten: 3.12 }, spoiler: {},
    gesicht: {
      scheinwerfer: {
        ecken: [['v', 0.41, 0.595], ['s', 0.36, 0.655], ['s', 0.54, 0.77], ['v', 0.44, 0.672]],
        blinkrahmen: BLINKER_VORN,
      },
      grill: [{ unten: [0.36, 0.606], oben: [0.4, 0.664], streben: 1, rund: 0.02 }, { unten: [0.46, 0.255], oben: [0.54, 0.4], streben: 3, rund: 0.04 }],
      vorn: [[[['v', 0.63, 0.27], ['v', 0.79, 0.3], ['v', 0.8, 0.44], ['v', 0.68, 0.4]], 0.03]],
      nebel: [['v', 0.725, 0.345]], zeichen: [0.636, 0.815], tafel: [0.47, 0.665],
      rueckleuchten: {
        ecken: [['h', 0.49, 0.735], ['s', 3.84, 0.7], ['s', 3.92, 0.86], ['h', 0.47, 0.86]], rueckfahr: [[0.02, 0.07, 0.2, 0.68]],
        blinkrahmen: [[-0.035, 1.05, -0.13, 0.16], [-0.035, 1.05, 0.72, 1.13], [0.84, 1.05, 0.16, 0.72], [0.11, 0.84, 0.665, 0.72]],
      },
      mitte: [[[0.6, 0.245], [0.66, 0.375], 0.03, 'lippe'], [[0.31, 0.595], [0.33, 0.738], 0.02, 'fuge']],
      hinten: [[[['h', 0.62, 0.405], ['h', 0.78, 0.41], ['h', 0.78, 0.432], ['h', 0.62, 0.427]], 0.01, 'lichtGlas']],
      auspuff: [[0.48, 0.285, 0.075, 0.032]], klappe: { x: [0.67, 0.7], y: 0.572 }, heckwischer: true,
    },
  },
  // Limousine: lange Haube, Grill im Chromrahmen, Leuchten bis weit in den Kofferraumdeckel
  limo: {
    L: 4.78, half: 0.915, H: 1.45, weight: 15, rear: 'sedan', axles: [0.93, 3.76], wr: 0.335, cl: 0.15,
    nose: 0.71, belt: 0.92, steig: 0.065, hood: 1.38, ws: 2.12, re: 3.24, ce: 3.98, dachB: 0.65,
    bug: { tief: 0.85, a: 3.4, b: 2.2 }, ende: { tief: 0.62, a: 3.8, b: 2.2 },
    fenster: { b: 2.5, ende: [3.7, 3.34], zier: 'chrom' }, tueren: { vorn: 1.56, b: 2.46, hinten: 3.42 }, felge: { speichen: 5, zweier: true, rand: 0.73 },
    gesicht: {
      scheinwerfer: {
        ecken: [['v', 0.415, 0.582], ['s', 0.34, 0.632], ['s', 0.52, 0.735], ['v', 0.43, 0.662]], linsen: [[0.1, 0.36, 0.36, 0.84], [0.42, 0.66, 0.38, 0.84]],
        blinkrahmen: [[0.01, 0.99, -0.025, 0.39], [0.01, 0.1, 0.39, 0.82], [0.66, 0.99, 0.39, 0.82], [0.01, 0.99, 0.82, 1.025]],
      },
      grill: [{ unten: [0.31, 0.465], oben: [0.37, 0.662], streben: 5, rund: 0.05, rahmen: 'chrom', strebe: 'felge', dick: 0.007 }, { unten: [0.42, 0.222], oben: [0.46, 0.325], streben: 2, rund: 0.03 }],
      vorn: [[[['v', 0.55, 0.235], ['v', 0.82, 0.26], ['v', 0.83, 0.41], ['v', 0.63, 0.36]], 0.035]],
      zeichen: [0.692, 0.905], tafel: [0.394, 0.77],
      rueckleuchten: {
        ecken: [['h', 0.4, 0.76], ['s', 4.33, 0.72], ['s', 4.4, 0.885], ['h', 0.37, 0.885]],
        band: [[[[0.03, 0.8], [0.5, 0.8], [0.9, 0.78], [0.95, 0.5], [0.93, 0.16]], 0.02], [[[0.03, 0.2], [0.5, 0.2]], 0.014]],
        bremse: [[0.05, 0.5, 0.34, 0.64], [0.56, 0.86, 0.2, 0.6]], rueckfahr: [[0.51, 0.55, 0.2, 0.64]],
        blinkrahmen: [[-0.035, 1.05, -0.13, 0.16], [-0.035, 1.05, 0.68, 1.13], [0.9, 1.05, 0.16, 0.68], [0.01, 0.47, 0.16, 0.295]],
      },
      mitte: [[[0.56, 0.225], [0.62, 0.345], 0.03, 'lippe'], [[0.3, 0.703], [0.3, 0.838], 0.02, 'fuge'], [[0.345, 0.858], [0.345, 0.874], 0, 'chrom']],
      hinten: [[[['h', 0.64, 0.375], ['h', 0.8, 0.38], ['h', 0.8, 0.4], ['h', 0.64, 0.395]], 0.01, 'lichtGlas']],
      auspuff: [[0.5, 0.275, 0.09, 0.034]], klappe: { x: [0.66, 0.69], y: 0.605 }, haube: { breit: 0.42 },
    },
  },
  // Kombi: langes Dach mit Reling, große Klappe
  kombi: {
    L: 4.82, half: 0.915, H: 1.5, weight: 18, rear: 'wagon', axles: [0.93, 3.76], wr: 0.335, cl: 0.16,
    nose: 0.72, belt: 0.93, steig: 0.05, hood: 1.34, ws: 2.08, re: 4.3, ce: 4.64, dachB: 0.665,
    bug: { tief: 0.85, a: 3.4, b: 2.2 }, ende: { tief: 0.5, a: 4.2, b: 2.2 },
    fenster: { b: 2.46, ende: [4.3, 4.12], teilung: 3.52, zier: 'chrom' }, tueren: { vorn: 1.52, b: 2.42, hinten: 3.38 }, spoiler: { lang: 0.12 }, reling: 'chrom', felge: { speichen: 7, rand: 0.71 },
    gesicht: {
      scheinwerfer: {
        ecken: [['v', 0.4, 0.575], ['s', 0.37, 0.64], ['s', 0.5, 0.755], ['v', 0.41, 0.668]], rund: 0.02,
        blinkrahmen: BLINKER_VORN,
      },
      grill: [{ unten: [0.36, 0.572], oben: [0.38, 0.666], streben: 2, rund: 0.012, strebe: 'chrom', dick: 0.01 }, { unten: [0.5, 0.24], oben: [0.6, 0.385], streben: 3, rund: 0.04 }],
      vorn: [[[['v', 0.69, 0.275], ['v', 0.82, 0.3], ['v', 0.82, 0.4], ['v', 0.71, 0.385]], 0.02]],
      nebel: [['v', 0.765, 0.34]], zeichen: [0.619, 0.825], tafel: [0.468, 0.675],
      rueckleuchten: {
        ecken: [['h', 0.53, 0.72], ['s', 4.36, 0.69], ['s', 4.47, 0.895], ['h', 0.52, 0.895]],
        band: [[[[0.05, 0.84], [0.88, 0.82], [0.93, 0.5], [0.91, 0.16], [0.05, 0.16]], 0.02]],
        bremse: [[0.12, 0.8, 0.44, 0.68]], rueckfahr: [[0.12, 0.42, 0.26, 0.4]],
        blinkrahmen: [[-0.035, 1.07, -0.1, 0.22], [-0.035, 1.07, 0.72, 1.1], [-0.035, 0.08, 0.22, 0.72], [0.84, 1.07, 0.22, 0.72], [0.46, 0.84, 0.22, 0.4]],
      },
      mitte: [[[0.62, 0.24], [0.68, 0.37], 0.03, 'lippe'], [[0.32, 0.602], [0.34, 0.75], 0.02, 'fuge']],
      hinten: [[[['h', 0.64, 0.405], ['h', 0.8, 0.41], ['h', 0.8, 0.43], ['h', 0.64, 0.425]], 0.01, 'lichtGlas']],
      auspuff: [[0.5, 0.28, 0.07, 0.03]], klappe: { x: [0.68, 0.71], y: 0.575 }, heckwischer: true,
    },
  },
  // SUV: hoch, Radläufe und Schweller aus dunklem Kunststoff, geteilte Scheinwerfer, Leuchtband am Heck
  suv: {
    L: 4.62, half: 0.94, H: 1.68, weight: 14, rear: 'wagon', axles: [0.92, 3.64], wr: 0.37, cl: 0.24,
    nose: 0.9, belt: 1.07, steig: 0.06, hood: 1.18, ws: 1.84, re: 4.05, ce: 4.42, dachB: 0.7,
    bug: { tief: 0.72, a: 3.9, b: 2.3 }, ende: { tief: 0.5, a: 4.4, b: 2.3 },
    fenster: { b: 2.36, ende: [4.0, 3.82], teilung: 3.42 }, tueren: { vorn: 1.42, b: 2.32, hinten: 3.26 }, spoiler: { lang: 0.14 }, reling: 'lippe', verkleidung: 0.06, unten: 'lippe', felge: { speichen: 5, rand: 0.68 },
    gesicht: {
      scheinwerfer: {
        ecken: [['v', 0.44, 0.79], ['s', 0.36, 0.83], ['s', 0.46, 0.895], ['v', 0.45, 0.845]], rund: 0.015, linsen: [], tag: [[0.04, 0.5], [0.5, 0.5], [0.95, 0.52]], tagBreit: 0.022,
        blinkrahmen: [[0, 1, 0.04, 0.45], [0, 0.075, 0.45, 0.56], [0.925, 1, 0.45, 0.56], [0, 1, 0.56, 0.96]],
      },
      grill: [{ unten: [0.33, 0.62], oben: [0.41, 0.83], streben: 4, rund: 0.05, rahmen: 'chrom', strebe: 'felgeTief', dick: 0.014 }, { unten: [0.5, 0.375], oben: [0.56, 0.475], streben: 2, rund: 0.03 }],
      vorn: [[[['v', 0.52, 0.6], ['v', 0.83, 0.61], ['v', 0.84, 0.745], ['v', 0.5, 0.735]], 0.035, 'glas'], [[['v', 0.55, 0.625], ['v', 0.66, 0.63], ['v', 0.66, 0.715], ['v', 0.54, 0.71]], 0.03, 'linse', 2], [[['v', 0.7, 0.63], ['v', 0.79, 0.635], ['v', 0.79, 0.715], ['v', 0.7, 0.715]], 0.03, 'linse', 2], [[['v', 0, 0.275], ['v', 0.5, 0.275], ['v', 0.56, 0.345], ['v', 0, 0.345]], 0, 'felge', 2]],
      zeichen: [0.728, 0.985], tafel: [0.547, 0.79],
      rueckleuchten: {
        ecken: [['h', 0.5, 0.87], ['s', 4.2, 0.85], ['s', 4.27, 1.02], ['h', 0.52, 0.985]],
        band: [[[[0, 0.55], [0.6, 0.55], [0.92, 0.55]], 0.03]],
        bremse: [[0.1, 0.86, 0.16, 0.34]], rueckfahr: [],
        blinkrahmen: [[-0.03, 1.02, -0.08, 0.12], [-0.03, 1.02, 0.39, 1.09], [-0.03, 0.06, 0.12, 0.39], [0.9, 1.02, 0.12, 0.39]],
      },
      mitte: [[[0.52, 0.9], [0.52, 0.955], 0.01, 'lichtGlas'], [[0.52, 0.92], [0.52, 0.936], 0, 'licht', 2], [[0.32, 0.72], [0.33, 0.862], 0.02, 'fuge'], [[0.5, 0.33], [0.56, 0.41], 0.02, 'felge']],
      hinten: [[[['h', 0.62, 0.53], ['h', 0.8, 0.535], ['h', 0.8, 0.565], ['h', 0.62, 0.56]], 0.012, 'lichtGlas']],
      auspuff: [], klappe: { x: [0.7, 0.73], y: 0.645 }, heckwischer: true, haube: { breit: 0.44 },
    },
  },
  // Sportwagen: flach und breit, Kotflügel höher als die Haube, ovale Augen, durchgehendes Leuchtband
  sport: {
    L: 4.5, half: 0.93, H: 1.27, weight: 4, rear: 'coupe', axles: [1.02, 3.5], wr: 0.345, luft: 0.045, cl: 0.12,
    nose: 0.6, belt: 0.8, steig: 0.06, hood: 1.46, ws: 2.16, re: 2.74, ce: 3.98, dachB: 0.6, buckel: 0.045, knick: [0.07, 0.1], backe: 0.035,
    bug: { tief: 1.0, a: 2.7, b: 2.0 }, ende: { tief: 0.75, a: 3.0, b: 2.1 }, fall: [0.03, 0.02],
    fenster: { ende: [3.36, 2.98] }, tueren: { vorn: 1.66, b: 2.86 }, felge: { speichen: 5, zweier: true, rand: 0.76, sattel: true }, sitz: 0.74, heckscheibe: [0.3, 0.97],
    gesicht: {
      scheinwerfer: {
        oval: ['s', 0.44, 0.655], r: [0.17, 0.075], dreh: 0.32,
        blinkring: [1.44, 0.95, 0.84],
      },
      grill: [{ unten: [0.4, 0.19], oben: [0.46, 0.3], streben: 2, rund: 0.03 }],
      vorn: [[[['v', 0.54, 0.2], ['v', 0.8, 0.22], ['v', 0.82, 0.36], ['v', 0.6, 0.32]], 0.04]],
      zeichen: [0.545, 0.76], tafel: [0.385, 0.5],
      rueckleuchten: {
        ecken: [['h', 0.3, 0.655], ['s', 4.12, 0.64], ['s', 4.16, 0.735], ['h', 0.3, 0.725]], rund: 0.02,
        band: [[[[0, 0.62], [0.5, 0.62], [0.93, 0.62]], 0.022]],
        bremse: [[0.45, 0.86, 0.14, 0.4]], rueckfahr: [],
        blinkrahmen: [[-0.02, 1.01, -0.11, 0.09], [-0.02, 1.01, 0.45, 1.1], [-0.02, 0.4, 0.09, 0.45], [0.91, 1.01, 0.09, 0.45]],
      },
      mitte: [[[0.32, 0.658], [0.32, 0.724], 0, 'lichtGlas'], [[0.32, 0.69], [0.32, 0.71], 0, 'licht', 2], [[0.6, 0.2], [0.66, 0.37], 0.04, 'lippe'], [[0.3, 0.44], [0.31, 0.565], 0.02, 'fuge']],
      auspuff: [[0.17, 0.29, 0.05, 0.045], [0.29, 0.29, 0.05, 0.045]], haube: { breit: 0.4, von: 0.5 },
    },
  },
  // Transporter: kurze Schnauze, große Scheibe, Kasten mit Schiebetür (rechts) und Flügeltüren, Stoßfänger aus Kunststoff
  transporter: {
    L: 5.9, half: 1.0, H: 2.5, weight: 8, rear: 'box', axles: [0.98, 4.6], wr: 0.36, cl: 0.22,
    nose: 0.99, belt: 1.27, steig: 0, hood: 0.7, ws: 1.62, re: 5.8, ce: 5.87, dachB: 0.9, dachEnde: 0.012,
    einzug: 0.045, kant: 0.075, wolb: 0.04, bauch: 0.035, eckH: 0.13, eckQ: 0.075, fall: [0.06, 0.012], knick: [0.2, 0.2], backe: 0.018,
    bug: { tief: 0.62, a: 4.4, b: 2.2 }, ende: { tief: 0.2, a: 9, b: 2.4 }, stoss: 4,
    profil: { hinten: [0.12, 0.05, 0.012, 0, 0.006, 0.014, 0.02, 0.026, 0.032] },
    fenster: { ende: [2.02, 1.98] }, tueren: { vorn: 1.42, b: 2.13 }, sitz: 0.82, spiegel: { farbe: 'lippe', hoch: 1.7, u: 0.16 },
    felge: { speichen: 6, rand: 0.66 }, griff: 'lippe',
    gesicht: {
      scheinwerfer: {
        ecken: [['v', 0.53, 0.75], ['s', 0.4, 0.8], ['s', 0.52, 1.03], ['v', 0.62, 0.93]],
        blinkrahmen: BLINKER_HOCH,
        tag: [[0.06, 0.12], [0.5, 0.12], [0.9, 0.16], [0.93, 0.5], [0.86, 0.86]],
      },
      grill: [{ unten: [0.46, 0.72], oben: [0.52, 0.89], streben: 3, rund: 0.04, strebe: 'felge', dick: 0.012 }, { unten: [0.55, 0.4], oben: [0.6, 0.56], streben: 3, rund: 0.03 }],
      nebel: [['v', 0.74, 0.47]], zeichen: [0.805, 0, 0.062], tafel: [0.62, 0.5],
      rueckleuchten: {
        ecken: [['h', 0.8, 0.76], ['s', 5.71, 0.76], ['s', 5.71, 1.22], ['h', 0.8, 1.22]], rund: 0.03,
        band: [[[[0.16, 0.95], [0.84, 0.95], [0.84, 0.62], [0.16, 0.62], [0.16, 0.95]], 0.022]],
        blinkrahmen: [
          [-0.035, 1.02, 0.3, 0.68], [-0.035, 0.28, 0.68, 1.02], [0.72, 1.02, 0.68, 1.02], [0.28, 0.72, 0.9, 1.02],
          [-0.035, 0.12, -0.02, 0.3], [0.88, 1.02, -0.02, 0.3],
        ],
        bremse: [[0.3, 0.7, 0.7, 0.88]], rueckfahr: [[0.14, 0.86, 0.08, 0.28]],
      },
      auspuff: [], haube: { breit: 0.5, von: 0.3 },
    },
  },
  // Wohnmobil: Fahrerhaus wie der Transporter, dahinter der Aufbau mit Alkoven (models/kastenwagen.js)
  wohnmobil: {
    L: 7.0, half: 1.15, H: 3.0, weight: 2, rear: 'box', alkoven: true, axles: [1.0, 4.9], wr: 0.38, cl: 0.24,
    nose: 1.0, belt: 1.29, steig: 0, hood: 0.72, ws: 1.6, re: 2.5, ce: 2.62, dachB: 0.9, dachEnde: 0.012,
    einzug: 0.045, kant: 0.07, wolb: 0.04, bauch: 0.035, fall: [0.05, 0.01], knick: [0.2, 0.2], backe: 0.018,
    bug: { tief: 0.62, a: 4.4, b: 2.2 }, ende: { tief: 0.16, a: 9, b: 2.4 }, stoss: 4,
    profil: { hinten: [0.09, 0.04, 0.01, 0, 0.006, 0.034, 0.046, 0.062, 0.09] },
    kabine: { L: 6.94, half: 1.05, H: 2.42 },
    fenster: { ende: [1.98, 1.96] }, tueren: { vorn: 1.44, b: 2.02 }, sitz: 0.8, spiegel: { farbe: 'lippe', hoch: 1.7, u: 0.16 },
    felge: { speichen: 6, rand: 0.66 }, griff: 'lippe',
    gesicht: {
      scheinwerfer: {
        ecken: [['v', 0.56, 0.76], ['s', 0.4, 0.81], ['s', 0.52, 1.04], ['v', 0.65, 0.94]], tag: [[0.06, 0.12], [0.5, 0.12], [0.9, 0.16], [0.93, 0.5], [0.86, 0.86]],
        blinkrahmen: BLINKER_HOCH,
      },
      grill: [{ unten: [0.48, 0.73], oben: [0.54, 0.9], streben: 3, rund: 0.04, strebe: 'felge', dick: 0.012 }, { unten: [0.57, 0.41], oben: [0.62, 0.57], streben: 3, rund: 0.03 }],
      nebel: [['v', 0.77, 0.48]], zeichen: [0.815, 0, 0.062], tafel: [0.63, 0.58, 7.0],
      rueckleuchten: {
        blinkrahmen: [[-0.1, 1.08, 0.3, 0.68], [-0.1, 0.28, 0.68, 1.06], [0.72, 1.08, 0.68, 1.06], [0.28, 0.72, 0.9, 1.06], [-0.1, 0.12, -0.06, 0.3], [0.88, 1.08, -0.06, 0.3], [0.12, 0.88, -0.06, 0.06]],
        auf: 'rueck', ecken: [[0.86, 0.98], [1.04, 0.98], [1.04, 1.5], [0.86, 1.5]], rund: 0.03,
        band: [[[[0.16, 0.95], [0.84, 0.95], [0.84, 0.62], [0.16, 0.62], [0.16, 0.95]], 0.022]], bremse: [[0.3, 0.7, 0.7, 0.88]], rueckfahr: [[0.14, 0.86, 0.08, 0.28]],
      },
      auspuff: [], haube: { breit: 0.5, von: 0.3 },
    },
  },
};
