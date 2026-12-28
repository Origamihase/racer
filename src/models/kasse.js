// Was in Königsbrunn über Kasse 2 geht (scenes/kasse.js): Milch, Brot, Nudeln, die Pomelo, die Gurke, das Makrelenfilet und der Wein,
// dazu der Getränkekasten, die Warentrenner, die Münzen und die Treuepunkte. Nur Farben und Bilder, keine Marke.
// Alles etwas größer als echt, sonst erkennt man es auf dem Band nicht. Der Ursprung liegt unten in der Mitte.
import { PAL } from '../world/kit/palette.js';
import { netze, stoff } from './mitbringsel.js';
import { Bau, F, TAU, eck, rund, ton } from './mitbringsel-bau.js';

const BAUEN = {
  milch(b) {
    b.kasten(0.1, 0.17, 0.1, F.weiss, { at: [0, 0.085, 0], rund: 0.004 });
    b.platte([[-0.05, 0], [0.05, 0], [0.004, 0.045], [-0.004, 0.045]], 0.098, F.weiss, { at: [0, 0.17, 0], fase: 0 });
    b.kasten(0.1, 0.014, 0.006, F.weiss, { at: [0, 0.22, 0], rund: 0 });
    b.kasten(0.102, 0.055, 0.102, F.blau, { at: [0, 0.045, 0], rund: 0.003 });
    // eine Kuh hat hier keinen Platz, ein Fleck schon
    for (const [x, y, r] of [[-0.018, 0.125, 0.021], [0.012, 0.118, 0.016], [0.02, 0.142, 0.011]]) b.platte(rund(r, x, y, 0.8), 0.002, F.schwarz, { at: [0, 0, 0.0505], fase: 0 });
  },
  brot(b) {
    b.kapsel(0.058, 0.15, (x, y, z) => (z > 0.028 && Math.abs(((y * 26) % 1) - 0.5) < 0.16 ? PAL.birch : F.teig), { at: [0, 0.055, 0], rot: [-Math.PI / 2, 0, Math.PI / 2], fein: 22, s: [1.15, 1, 0.92] });
  },
  nudeln(b) {
    b.kasten(0.13, 0.17, 0.055, F.gelb, { at: [0, 0.09, 0], rund: 0.02 });
    b.kasten(0.13, 0.02, 0.008, PAL.awning[2], { at: [0, 0.182, 0], rund: 0 });
    b.kasten(0.128, 0.05, 0.057, PAL.awning[2], { at: [0, 0.125, 0], rund: 0.012 });
    for (let i = 0; i < 9; i++) b.kapsel(0.006, 0.022, ton(F.gelb, 0.86), { at: [-0.042 + (i % 3) * 0.042, 0.03 + Math.floor(i / 3) * 0.024, 0.0275], rot: [0, 0, 0.7 + (i % 4) * 0.8], fein: 8 });
  },
  pomelo(b) {
    // fast so groß wie sein Kopf: Er hielt sie für eine „Atombirne“
    b.kugel(0.088, (x, y) => (y > 0.079 ? PAL.crown[3] : PAL.palme[1]), { at: [0, 0.086, 0], s: [1, 1.06, 1], fein: 26 });
    b.rolle(0.006, 0.004, 0.014, PAL.trunk, { at: [0, 0.176, 0], fein: 8 });
    b.platte(eck(0.034, 0.034), 0.002, PAL.awning[3], { at: [0.012, 0.09, 0.0885], rot: [0, 0.12, 0.3], fase: 0 });
  },
  gurke(b) {
    b.kapsel(0.03, 0.27, (x, y, z) => (Math.abs(((Math.atan2(z, x) * 5) / TAU) % 1) < 0.22 ? PAL.crown[1] : PAL.fir), { at: [0, 0.032, 0], rot: [0, 0, Math.PI / 2], fein: 20, krumm: 0.12 });
    b.rolle(0.006, 0.004, 0.016, PAL.crown[0], { at: [0.164, 0.036, 0], rot: [0, 0, -Math.PI / 2], fein: 8 });
  },
  dose(b) {
    // flache Dose mit einem Fisch darauf
    b.platte(eck(0.17, 0.105).map(([x, y]) => [x, y]), 0.034, PAL.steel, { at: [0, 0.018, 0], rot: [-Math.PI / 2, 0, 0], fase: 0.008, art: 'glanz' });
    b.platte(eck(0.152, 0.088), 0.003, F.blau, { at: [0, 0.0362, 0], rot: [-Math.PI / 2, 0, 0], fase: 0 });
    fisch(b, { at: [0, 0.039, 0], rot: [-Math.PI / 2, 0, 0] });
    b.ring(0.012, 0.0025, PAL.steel, { at: [0.066, 0.041, 0], rot: [-Math.PI / 2, 0, 0], fein: 12, art: 'glanz' });
  },
  wein(b) {
    b.dreh([[0, 0], [0.036, 0], [0.038, 0.006], [0.038, 0.16], [0.03, 0.19], [0.014, 0.215], [0.0135, 0.275], [0.016, 0.277], [0.016, 0.29], [0, 0.29]], ton(PAL.fir, 0.62), { art: 'glanz', fein: 22 });
    b.dreh([[0.0172, 0.235], [0.0172, 0.292], [0, 0.293]], F.rot, { fein: 18 });
    b.dreh([[0.0386, 0.05], [0.0386, 0.135]], (x, y) => (y > 0.115 || y < 0.07 ? F.rot : F.papier), { fein: 22 });
    // Trauben auf dem Etikett
    for (const [x, y] of [[-0.009, 0.104], [0, 0.104], [0.009, 0.104], [-0.0045, 0.096], [0.0045, 0.096], [0, 0.088]]) b.kugel(0.0052, PAL.trauben, { at: [x, y, 0.0372], fein: 8 });
  },
  flasche(b) {
    b.dreh([[0, 0], [0.032, 0], [0.036, 0.008], [0.036, 0.05], [0.033, 0.06], [0.036, 0.07], [0.036, 0.14], [0.03, 0.175], [0.013, 0.2], [0.013, 0.215], [0, 0.215]], PAL.water, { art: 'glanz', fein: 20 });
    b.dreh([[0.0366, 0.082], [0.0366, 0.132]], F.weiss, { fein: 20 });
    b.rolle(0.0155, 0.0155, 0.018, F.blau, { at: [0, 0.21, 0], fein: 14 });
  },
};
/** Ein Fisch in der xy-Ebene, 11 cm lang. */
function fisch(b, o) {
  const leib = Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * TAU;
    return [-0.008 + Math.cos(a) * 0.038, Math.sin(a) * 0.017 * (1 - 0.25 * Math.cos(a))];
  });
  const f = new Bau();
  f.platte(leib, 0.003, F.weiss, { fase: 0 });
  f.platte([[0.024, 0], [0.052, 0.018], [0.045, 0], [0.052, -0.018]], 0.003, F.weiss, { fase: 0 });
  f.platte(rund(0.0032, -0.032, 0.004, 1, 8), 0.0045, F.schwarz, { fase: 0 });
  b.dazu(f, o);
}
/** So hoch liegt die Mitte jeder Ware über ihrem Ursprung: Daran hält er sie. */
export const WAREN = { milch: 0.09, brot: 0.055, nudeln: 0.09, pomelo: 0.09, gurke: 0.032, dose: 0.02, wein: 0.1, flasche: 0.1 };
const NAMEN = { milch: 'Milch', brot: 'Brot', nudeln: 'Nudeln', pomelo: 'Pomelo', gurke: 'Gurke', dose: 'Makrelenfilet', wein: 'Wein', flasche: 'Wasserflasche' };

/** Alle Waren: { Schlüssel: Gruppe }. */
export const buildWaren = () => Object.fromEntries(Object.entries(BAUEN).map(([key, fn]) => {
  const b = new Bau();
  fn(b);
  return [key, netze(NAMEN[key], b, stoff())];
}));

/** Der Getränkekasten: 4 mal 6 Flaschen (Y9PHiBktB7o 9:16), er steht quer auf dem Band. */
export const KASTEN = { w: 0.36, h: 0.2, d: 0.25 };
export function buildKasten() {
  const { w, h, d } = KASTEN;
  const b = new Bau();
  const [rot, dunkel] = [F.rot, ton(F.rot, 0.72)];
  for (const s of [-1, 1]) {
    b.kasten(w, h, 0.014, rot, { at: [0, h / 2, s * (d / 2 - 0.007)], rund: 0.004 });
    b.kasten(0.014, h, d - 0.028, rot, { at: [s * (w / 2 - 0.007), h / 2, 0], rund: 0.004 });
    // die Griffe
    b.platte(eck(0.1, 0.03), 0.002, dunkel, { at: [0, h * 0.76, s * (d / 2 + 0.0005)], fase: 0 });
    b.platte(eck(0.09, 0.03), 0.002, dunkel, { at: [s * (w / 2 + 0.0005), h * 0.76, 0], rot: [0, Math.PI / 2, 0], fase: 0 });
  }
  b.kasten(w - 0.02, 0.012, d - 0.02, dunkel, { at: [0, 0.008, 0], rund: 0 });
  for (let i = 0; i < 6; i++) {
    for (let k = 0; k < 4; k++) {
      const [x, z] = [(i - 2.5) * 0.0545, (k - 1.5) * 0.0545];
      b.dreh([[0, 0.02], [0.024, 0.02], [0.024, 0.155], [0.0105, 0.19], [0.0105, 0.224], [0, 0.224]], ton(PAL.trunk, 0.8), { at: [x, 0, z], art: 'glanz', fein: 9 });
      b.rolle(0.0125, 0.0125, 0.009, F.gelb, { at: [x, 0.227, z], fein: 9 });
    }
  }
  return netze('Getränkekasten', b, stoff());
}

/** Drei Warentrenner: dreikantig, 34 cm lang. */
export const buildTrenner = () => [F.rot, F.blau, PAL.awning[2]].map((farbe) => {
  const b = new Bau();
  b.platte([[-0.03, 0], [0.03, 0], [0.006, 0.045], [-0.006, 0.045]], 0.34, farbe, { rot: [0, Math.PI / 2, 0], fase: 0.003 });
  for (const s of [-1, 1]) b.platte(eck(0.24, 0.018), 0.0016, F.weiss, { at: [0, 0.0235, s * 0.0188], rot: [-0.49 * s, s < 0 ? Math.PI : 0, 0], fase: 0 });
  return netze('Warentrenner', b, stoff());
});

/** Eine Handvoll Kupfer: der Berg aus 1-Cent-Münzen (Boden bei y = 0, 26 cm breit) und einzelne, die fallen. */
export function buildMuenzen() {
  const kupfer = [PAL.orange, PAL.roof[2], PAL.roof[4]];
  const muenze = (b, i, o) => b.rolle(0.0145, 0.0145, 0.0034, ton(kupfer[i % 3], 0.92), { ...o, fein: 11, art: 'glanz' });
  const berg = new Bau();
  const n = 120;
  for (let i = 0; i < n; i++) {
    // unten dicht, oben spitz; der goldene Winkel verteilt sie
    const k = i / n;
    const r = 0.13 * Math.sqrt(1 - k) * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.7)));
    const a = i * 2.39996;
    muenze(berg, i, { at: [Math.cos(a) * r, Math.max(0, 0.085 * (1 - r / 0.135) - 0.004), Math.sin(a) * r], rot: [0.5 * Math.sin(i * 3.1), 0, 0.5 * Math.cos(i * 2.3)] });
  }
  berg.dreh([[0.118, 0], [0.09, 0.02], [0.05, 0.05], [0.012, 0.072], [0, 0.074]], ton(PAL.roof[4], 0.8), { fein: 18 });
  const einzeln = Array.from({ length: 12 }, (_, i) => {
    const b = new Bau();
    muenze(b, i, { at: [0, -0.0017, 0] });
    return netze('Ein Cent', b, stoff());
  });
  return { berg: netze('Münzberg', berg, stoff()), einzeln };
}

/** Das Heft mit 19 Treuepunkten. */
export function buildTreue() {
  const b = new Bau();
  b.platte(eck(0.15, 0.19), 0.004, F.papier, { fase: 0.001 });
  b.platte(eck(0.146, 0.034, 0, 0.076), 0.0016, PAL.door[0], { at: [0, 0, 0.0026], fase: 0 });
  for (let i = 0; i < 20; i++) {
    const [x, y] = [-0.052 + (i % 4) * 0.0347, 0.04 - Math.floor(i / 4) * 0.029];
    // der zwanzigste fehlt noch
    b.platte(rund(0.0112, x, y, 1, 14), 0.0018, i < 19 ? F.rot : ton(F.papier, 0.86), { at: [0, 0, 0.0028], fase: 0 });
  }
  return netze('Treuepunkte', b, stoff());
}
