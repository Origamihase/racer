// Edertal, die Sperrmauer des Edersees von der Talseite: die gebogene Mauer aus Bruchstein mit ihren Überläufen unter der Krone,
// zwei Torhäuser mit offenen Hallen, davor das Wasser und die beiden alten Kraftwerke.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein } from './ortsbild-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';

const FARBE = {
  mauer: mix(mix(STEIN.grauwacke, STEIN.bruch, 0.5), FASSADE.beton, 0.4), pfeiler: mix(STEIN.granit, STEIN.feldstein, 0.4), rinne: mix(STEIN.bruch, FASSADE.stahl, 0.6), nass: mix(mix(STEIN.grauwacke, STEIN.bruch, 0.5), FASSADE.stahl, 0.35), kalk: mix(STEIN.granit, FASSADE.kiesel, 0.3),
  turm: mix(STEIN.feldstein, STEIN.granit, 0.35), licht: mix(FASSADE.muschel, FASSADE.travertin, 0.55), ring: mix(STEIN.bruch, FASSADE.beton, 0.6), rueck: mix(FASSADE.schieferhell, FASSADE.kiesel, 0.3),
  weg: mix(FASSADE.beton, FASSADE.kiesel, 0.3), schindel: mix(DECKE.holzschindel, DECKE.schieferhell, 0.4), schiefer: mix(DECKE.schiefer, LACK.kornblume, 0.12), schornstein: mix(FASSADE.ziegel, FASSADE.schiefer, 0.35),
  relief: mix(STEIN.gelbsand, FASSADE.travertin, 0.4), adler: mix(STEIN.gelbsand, HOLZ.eiche, 0.5), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), rahmen: FASSADE.weiss, tief: mix(DUNKEL, P.ink, 0.4), mast: mix(P.darkMetal, FASSADE.zink, 0.4),
  haus: mix(STEIN.sandstein, STEIN.feldstein, 0.45), gelb: mix(STEIN.hellsand, LACK.sonne, 0.35), hang: mix(DECKE.gras, LACK.tanne, 0.35), wald: mix(DECKE.gras, LACK.tanne, 0.62), rasen: mix(DECKE.gras, LACK.oliv, 0.15), wasser: mix(P.water, FASSADE.tanne, 0.55),
};
const S = 0.3;
const VORN = { skip: 'k', bottom: true };

// ---- Der Bogen der Mauer -----------------------------------------------------------------------------------------------------------------
const R = 305; // Halbmesser, die Mitte liegt auf der Talseite
const KRONE = -39; // so weit hinten steht die Vorderkante der Krone in der Mitte
const DICK = 6; // Breite der Krone
const [KEHLE, WEG, BRUST] = [30, 42, 43.2]; // Ende der Rinnen, Fahrbahn, Oberkante der Brüstung
const [SCHWELLE, KAEMPFER] = [37.2, 37.95]; // Überlauf: Schwelle und Beginn des Bogens, der Scheitel liegt bei 39,8 m
/** So weit springt die Mauer in der Höhe y vor die Krone vor. */
const PROFIL = [[KEHLE, 0], [25, 1.5], [19, 4.2], [13, 7.1], [7, 10.05], [0, 13.45]];
/** Punkt auf der Mauer: s Meter von der Mitte entlang der Krone, vor Meter davor, Höhe y. */
const ort = (s, vor, y) => { const a = s / R; return [(R - vor) * Math.sin(a), y, KRONE + R - (R - vor) * Math.cos(a)]; };
/** Baut fn(Breite) in der Ebene der Krone zwischen s0 und s1. */
function stueck(b, s0, s1, fn) {
  const [p, q] = [ort(s0, 0, 0), ort(s1, 0, 0)];
  b.at((p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2, -(s0 + s1) / 2 / R, () => fn(Math.hypot(q[0] - p[0], q[2] - p[2])));
}
const GRUPPE = 17.3; // drei Überläufe und ein breiter Pfeiler
const GRUPPEN = 5;
const FELD = 5; // von Überlauf zu Überlauf
const OEFFNUNG = 1.85; // halbe Breite
const UEBERLAUF = (GRUPPE * GRUPPEN) / 2;
const [TURM, HALLE, ENDE] = [UEBERLAUF + 9.1, UEBERLAUF + 21.8, 70];

/** Die schräge Vorderseite der Mauer von s0 bis s1, in jedem Band von farben ein Ton von oben nach unten. */
function schraege(b, s0, s1, farben) {
  for (let i = 0; i + 1 < PROFIL.length; i++) {
    const [[y1, v1], [y0, v0]] = [PROFIL[i], PROFIL[i + 1]];
    b.F.quad(ort(s0, v0, y0), ort(s1, v0, y0), ort(s1, v1, y1), ort(s0, v1, y1), farben[i]);
  }
}
/** Ein Streifen auf der schrägen Mauer: Kalk oder Nässe, die am Stein herunterläuft. */
function streifen(b, s, breit, von, bis, farbe) {
  for (let i = von; i < bis; i++) {
    const [[y1, v1], [y0, v0]] = [PROFIL[i], PROFIL[i + 1]];
    const [k, l] = [breit * (i === von ? 0.45 : 1), breit * (i + 1 === bis ? 0.55 : 1)];
    b.F.quad(ort(s - l, v0 + 0.05, y0), ort(s + l, v0 + 0.05, y0), ort(s + k, v1 + 0.05, y1), ort(s - k, v1 + 0.05, y1), farbe);
  }
}
/** Ein Überlauf: Pfeiler und Bogen, dahinter geht es unter der Krone durch bis zum See, unten läuft die Rinne aus. */
function ueberlauf(b, s) {
  const { F, lod } = b;
  const { pfeiler, ring, rinne, nass } = FARBE;
  const n = lod ? 4 : 8;
  const bogen = r => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * r, KAEMPFER + Math.sin(a) * r]; });
  stueck(b, s - FELD / 2, s + FELD / 2, w => {
    F.extrude(outward([[-w / 2, KEHLE], [-OEFFNUNG, KEHLE], ...bogen(OEFFNUNG), [OEFFNUNG, KEHLE], [w / 2, KEHLE], [w / 2, WEG - 0.4], [-w / 2, WEG - 0.4]]), -DICK, 0, pfeiler, { caps: 'fb' });
    if (!lod) F.extrude(outward([...bogen(OEFFNUNG + 0.62), ...bogen(OEFFNUNG - 0.02).reverse()]), -0.1, 0.07, ring, { caps: 'f' });
    // die Schwelle und die Rinne davor
    F.quad([-OEFFNUNG, SCHWELLE, -1.5], [OEFFNUNG, SCHWELLE, -1.5], [OEFFNUNG, SCHWELLE, -DICK], [-OEFFNUNG, SCHWELLE, -DICK], nass);
    F.quad([-OEFFNUNG, KEHLE, -0.02], [OEFFNUNG, KEHLE, -0.02], [OEFFNUNG, 34, -1], [-OEFFNUNG, 34, -1], nass);
    F.quad([-OEFFNUNG, 34, -1], [OEFFNUNG, 34, -1], [OEFFNUNG, SCHWELLE, -1.5], [-OEFFNUNG, SCHWELLE, -1.5], rinne);
    b.at(0, 0, -DICK, Math.PI, () => F.rect(0, KEHLE, 0, 2 * OEFFNUNG, SCHWELLE - KEHLE, FARBE.rueck));
  });
}
/** Der Auslass weiter unten: ein dunkles Loch unter einem Bogen aus großen Steinen. */
function auslass(b, s) {
  const { F, lod } = b;
  const p = ort(s, 3.05, 21.6);
  b.at(p[0], p[1], p[2], -s / R, () => b.xf([0, 0, 0], [-0.5, 0, 0], 1, () => {
    const form = (r, tief) => outward([[-r, tief], [r, tief], ...circle(r, lod ? 8 : 12).filter(q => q[1] >= -0.01).sort((u, v) => v[0] - u[0])]);
    F.extrude(form(2.3, -3.2), -1.4, 0.16, FARBE.ring, { caps: 'f' });
    F.extrude(form(1.6, -3.2), 0.16, 0.2, FARBE.nass, { caps: 'f', sides: false });
    F.extrude(form(1.6, 0.1), 0.2, 0.23, FARBE.tief, { caps: 'f', sides: false });
  }));
}
/** Brüstung aus hellem Stein mit kleinen Schlitzen, vorn über der Mauer und hinten am See. */
function bruestung(b, s0, s1) {
  const { F, lod } = b;
  const { licht, tief, weg } = FARBE;
  stueck(b, s0, s1, w => {
    F.box(0, WEG - 0.42, 0.02, w, 0.36, 0.5, licht, { skip: 'lr', bottom: true });
    F.box(0, WEG - 0.06, -0.12, w, 1.06, 0.5, licht, { skip: 'lrb' });
    b.dach(() => F.box(0, BRUST - 0.2, -0.12, w, 0.2, 0.64, licht, { skip: 'lr', bottom: true }));
    b.dach(() => F.box(0, WEG - 0.42, -DICK + 0.22, w, 1.62, 0.5, licht, { skip: 'lr', bottom: true }));
    b.dach(() => F.quad([-w / 2, WEG, -0.3], [w / 2, WEG, -0.3], [w / 2, WEG, -DICK + 0.4], [-w / 2, WEG, -DICK + 0.4], weg));
    if (!lod) for (const x of [-0.42, 0, 0.42]) F.rect(x, WEG + 0.3, 0.145, 0.26, 0.34, tief);
  });
}
function mauer(b) {
  const { F, lod } = b;
  const { mauer: stein, pfeiler, nass, rinne, kalk, rueck } = FARBE;
  for (let g = 0; g < GRUPPEN; g++) {
    const m = (g - (GRUPPEN - 1) / 2) * GRUPPE;
    for (const i of [-1, 0, 1]) {
      const s = m + i * FELD;
      ueberlauf(b, s);
      schraege(b, s - OEFFNUNG, s + OEFFNUNG, [nass, nass, (g + i) % 2 ? nass : stein, stein, nass]);
      schraege(b, s - FELD / 2, s - OEFFNUNG, [pfeiler, pfeiler, stein, stein, nass]);
      schraege(b, s + OEFFNUNG, s + FELD / 2, [pfeiler, pfeiler, stein, stein, nass]);
      bruestung(b, s - FELD / 2, s + FELD / 2);
      if ((g * 3 + i) % 2 === 0) streifen(b, s + 0.4, 0.42, (g + i + 5) % 2, 5, (g + i) % 3 ? kalk : rinne);
      else streifen(b, s - 0.7, 0.3, 1, 4, i ? rinne : kalk);
      if (!lod && (g + i) % 2 === 0) streifen(b, s - 1.3, 0.16, 0, 3, kalk);
    }
    // der breite Pfeiler zwischen zwei Gruppen steht je zur Hälfte links und rechts
    for (const q of [-1, 1]) {
      const [s0, s1] = [m + q * 1.5 * FELD, m + (q * GRUPPE) / 2].sort((u, v) => u - v);
      stueck(b, s0, s1, w => { F.box(0, KEHLE, -DICK / 2, w, WEG - 0.4 - KEHLE, DICK, pfeiler, { skip: 'lrtb' }); });
      schraege(b, s0, s1, [pfeiler, pfeiler, stein, stein, nass]);
      bruestung(b, s0, s1);
    }
    auslass(b, m);
  }
  // links und rechts vom Überlauf geht die Mauer ohne Bögen weiter, bis sie im Hang verschwindet
  for (const q of [-1, 1]) for (const [a, e] of [[UEBERLAUF, TURM], [TURM, HALLE], [HALLE, ENDE]]) {
    const [s0, s1] = q > 0 ? [a, e] : [-e, -a];
    schraege(b, s0, s1, [stein, stein, stein, stein, nass]);
    stueck(b, s0, s1, w => { F.box(0, KEHLE, -DICK / 2, w, WEG - 0.4 - KEHLE, DICK, stein, { skip: 'lrtb' }); });
    bruestung(b, s0, s1);
  }
  // Rückseite am See und die beiden Enden
  const n = lod ? 4 : 8;
  for (let i = 0; i < n; i++) { const [s0, s1] = [-ENDE + (2 * ENDE * i) / n, -ENDE + (2 * ENDE * (i + 1)) / n]; F.quad(ort(s1, -DICK, 0), ort(s0, -DICK, 0), ort(s0, -DICK, KEHLE), ort(s1, -DICK, KEHLE), rueck); }
  for (const q of [-1, 1]) {
    const s = q * ENDE;
    const rand = [ort(s, -DICK, BRUST), ort(s, 0.12, BRUST), ...PROFIL.map(([y, v]) => ort(s, v, y))];
    F.poly([ort(s, -DICK, 0), ...(q < 0 ? rand.reverse() : rand)], stein);
  }
}

// ---- Die Torhäuser mit ihren Hallen ------------------------------------------------------------------------------------------------------
/** Kleines Fenster mit weißem Rahmen und Sprossen. */
function luke(b, x, y, w, h, z) {
  const { F, G, lod } = b;
  G.rect(x, y, z, w, h, FARBE.glas, { licht: b.brennt(x, y) });
  if (lod) return;
  F.rect(x, y, z + 0.03, 0.08, h, FARBE.rahmen);
  for (const q of [0.33, 0.66]) F.rect(x, y + h * q, z + 0.03, w, 0.07, FARBE.rahmen);
}
function adler(b, y, z) {
  const { F, lod } = b;
  const { licht, relief, adler: tier } = FARBE;
  F.box(0, y, z + 0.06, 3.4, 4, 0.16, licht, VORN);
  F.rect(0, y + 0.3, z + 0.16, 2.8, 3.4, relief);
  if (lod) return void F.rect(0, y + 0.8, z + 0.19, 1.5, 2.3, tier);
  // Kopf, Leib und Schwanz, links und rechts die Schwingen mit ihren Federn
  F.extrude(outward([[-0.18, 3.3], [-0.42, 3.1], [-0.16, 2.9], [-0.36, 2.5], [-0.34, 1.5], [-0.16, 1.2], [-0.4, 0.5], [0.4, 0.5], [0.16, 1.2], [0.34, 1.5], [0.36, 2.5], [0.2, 2.95], [0.2, 3.25]].map(([p, q]) => [p, y + q])), z + 0.14, z + 0.26, tier, { caps: 'f' });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.box(s * (0.5 + i * 0.22), y + 1.25 + i * 0.1, z + 0.19, 0.16, 1.5 - i * 0.12, 0.1, tier, VORN);
}
function torhaus(b, q) {
  const { F, lod } = b;
  const { turm, licht, schindel, tief, schornstein } = FARBE;
  const [B, vor, T, traufe] = [9.1, 4.6, 10.8, 48.6];
  stueck(b, ...(q > 0 ? [UEBERLAUF, TURM] : [-TURM, -UEBERLAUF]), () => b.at(0, 0, vor, 0, () => {
    b.sides(B, T, (w, seite) => {
      const unten = seite === 'k' ? 0 : 14;
      F.rect(0, unten, 0, w, traufe - unten, seite === 'k' ? FARBE.rueck : turm);
      for (const s of [-1, 1]) F.box(s * (w / 2 - 0.36), unten, 0.03, 0.8, traufe - unten, 0.12, licht, { skip: 'kbt' });
      F.box(0, WEG - 0.5, 0.05, w, 0.36, 0.22, licht, VORN);
      F.box(0, traufe - 1.5, 0.05, w + 0.1, 0.34, 0.2, licht, VORN);
      F.box(0, traufe - 0.36, 0.08, w + 0.2, 0.36, 0.3, licht, VORN);
      if (seite === 'l' || seite === 'r') {
        // durch den Turm führt die Straße über die Mauer
        const m = seite === 'l' ? 0.9 : -0.9;
        const tor = Array.from({ length: 9 }, (_, i) => { const a = (Math.PI * i) / 8; return [m + Math.cos(a) * 2.5, 44.2 + Math.sin(a) * 2.1]; });
        F.extrude(outward([[m - 2.5, WEG], [m + 2.5, WEG], ...tor]), 0.02, 0.06, tief, { caps: 'f', sides: false });
      }
    });
    b.at(0, 0, 0, 0, () => {
      F.box(0, 43.9, 0.06, 3.6, 2.3, 0.16, licht, VORN);
      for (const x of [-1.06, 0, 1.06]) luke(b, x, 44.25, 0.78, 1.6, 0.16);
      luke(b, 0, traufe - 1.1, 0.7, 0.66, 0.1);
      adler(b, 35.7, 0);
    });
    // geschweiftes Dach mit kurzem First von vorn nach hinten
    const dach = [[0, 0.55], [0.7, -0.35], [2.3, -1.5], [6.6, -B / 2 + 0.05]];
    b.at(0, 0, -T / 2, 0, () => {
      const kante = ([y, o]) => { const [x, z] = [B / 2 + o, Math.max(T / 2 + o, 1.7)]; return [[-x, traufe + y, z], [x, traufe + y, z], [x, traufe + y, -z], [-x, traufe + y, -z]]; };
      b.dach(() => { for (let i = 0; i + 1 < dach.length; i++) { const [u, o] = [kante(dach[i]), kante(dach[i + 1])]; for (let k = 0; k < 4; k++) F.quad(u[k], u[(k + 1) % 4], o[(k + 1) % 4], o[k], schindel); } });
      F.box(0, traufe - 0.08, 0, B + 1.1, 0.1, T + 1.1, licht, { bottom: true, skip: 't' });
      b.dach(() => F.box(0, traufe + 5.7, -1.4, 0.75, 1.7, 0.75, schornstein, { skip: 'b' }));
    });
    if (!lod) for (const x of [-1, 1]) b.dach(() => F.box(x * 1.2, traufe + 2.9, -1.35, 0.5, 0.5, 0.5, FARBE.mast, { skip: 'kb' }));
  }));
}
/** Die offene Halle neben dem Torhaus: unten Mauer, oben Pfeiler unter einem flachen Walmdach. */
function halle(b, q) {
  const { F, lod } = b;
  const { turm, licht, schindel, tief } = FARBE;
  const [vor, T, traufe] = [4.2, 5.4, 45.5];
  stueck(b, ...(q > 0 ? [TURM, HALLE] : [-HALLE, -TURM]), w => b.at(0, 0, vor, 0, () => {
    b.sides(w, T, (l, seite) => {
      if (seite === 'k') return void F.rect(0, WEG, 0.05, l, traufe - WEG, tief);
      if ((seite === 'l') === (q > 0) && seite !== 'f') return;
      F.rect(0, 14, 0, l, BRUST - 0.1 - 14, turm);
      F.box(0, WEG - 0.5, 0.04, l, 0.32, 0.2, licht, VORN);
      F.box(0, BRUST - 0.25, -0.1, l, 0.25, 0.5, licht, { bottom: true });
      for (const s of [-1, 1]) F.box(s * (l / 2 - 0.36), 14, 0.03, 0.8, BRUST - 14.2, 0.1, licht, { skip: 'kbt' });
      const n = seite === 'f' ? 5 : 2;
      for (let i = 0; i <= n; i++) F.box((i / n - 0.5) * (l - 0.8), BRUST, -0.3, 0.8, traufe - BRUST, 0.6, licht, { skip: 'tb' });
    });
    F.rect(0, BRUST - 0.12, -T + 0.06, w - 0.1, traufe - BRUST + 0.12, tief);
    F.quad([-w / 2, BRUST - 0.12, 0], [w / 2, BRUST - 0.12, 0], [w / 2, BRUST - 0.12, -T], [-w / 2, BRUST - 0.12, -T], tief);
    F.box(0, traufe, -T / 2, w + 0.6, 0.24, T + 1.2, licht, { bottom: true });
    const [x, z, y] = [w / 2 + 0.28, T / 2 + 0.58, traufe + 0.24];
    const [fx, f] = [x - 2.4, 2.5];
    b.at(0, 0, -T / 2, 0, () => b.dach(() => {
      F.quad([-x, y, z], [x, y, z], [q > 0 ? fx : x, y + f, 0], [q > 0 ? -x : -fx, y + f, 0], schindel);
      F.quad([x, y, -z], [-x, y, -z], [q > 0 ? -x : -fx, y + f, 0], [q > 0 ? fx : x, y + f, 0], schindel);
      for (const s of [-1, 1]) F.tri([s * x, y, s * z], [s * x, y, -s * z], [s === q ? s * fx : s * x, y + f, 0], schindel);
    }));
    if (!lod) F.box(0, BRUST - 0.1, -T + 0.4, 1.1, 1.9, 0.1, licht, { skip: 'kb' });
  }));
}

// ---- Vor der Mauer -----------------------------------------------------------------------------------------------------------------------
/** Haus aus Sandstein mit einem Walmdach aus Schiefer, x = Mitte, z = Vorderkante. */
function werkhaus(b, x, z, [w, d, h, first], fassade) {
  const { F } = b;
  b.at(x, 0, z, 0, () => {
    b.sides(w, d, (l, seite) => {
      F.rect(0, 0, 0, l, h, seite === 'k' ? FARBE.rueck : FARBE.haus);
      if (seite !== 'k') { F.box(0, h - 0.7, 0.05, l + 0.1, 0.5, 0.24, FARBE.licht, VORN); fassade(l, seite); }
    });
    const [ex, ez] = [w / 2 + 0.7, d / 2 + 0.7];
    const kurz = Math.min(ex, ez);
    const [rx, rz] = [ex - kurz * 0.94, ez - kurz * 0.94];
    b.at(0, 0, -d / 2, 0, () => {
      F.box(0, h - 0.02, 0, 2 * ex, 0.2, 2 * ez, FARBE.licht, { bottom: true, skip: 't' });
      b.dach(() => F.frust(0, h + 0.18, 0, 2 * ex, 2 * ez, 2 * rx, 2 * rz, first, FARBE.schiefer, { bottom: true }));
    });
  });
}
function hohesFenster(b, x, y, w, h) {
  const { F, lod } = b;
  b.G.rect(x, y, 0.06, w, h, FARBE.glas, { licht: b.brennt(x, y) });
  if (lod) return;
  F.box(x, y - 0.25, 0.08, w + 0.4, 0.25, 0.2, FARBE.licht, VORN);
  F.rect(x, y, 0.09, 0.1, h, FARBE.licht);
  for (const q of [0.33, 0.66]) F.rect(x, y + h * q, 0.09, w, 0.1, FARBE.licht);
}
function kraftwerke(b) {
  const { F } = b;
  const { gelb, licht } = FARBE;
  // rechts das stillgelegte alte Kraftwerk: ein hohes Haus und daneben das lange Maschinenhaus
  werkhaus(b, 43, -4.6, [12.5, 12, 9.6, 6.2], (l, seite) => {
    for (const x of seite === 'f' ? [-4.4, -1.5, 1.5, 4.4] : [-3.6, 0, 3.6]) { hohesFenster(b, x, 1.3, 1.5, 2.7); hohesFenster(b, x, 5.6, 1.5, 2); }
  });
  werkhaus(b, 58.6, -5.6, [18.7, 10.5, 7.4, 4.8], (l, seite) => {
    for (const x of seite === 'f' ? [-7.2, -4.3, -1.4, 1.5, 4.4, 7.3] : [-2.6, 0.6, 3.4]) hohesFenster(b, x, 2, 1.7, 3.6);
  });
  // links das jüngere: großes Schieferdach, vorn ein flacher gelber Anbau
  werkhaus(b, -53, -7.2, [24, 10.5, 9.4, 6.4], (l, seite) => {
    for (const x of seite === 'f' ? [-9.4, -6.7, -4, -1.3, 1.4, 4.1, 6.8, 9.5] : [-2.9, 0, 2.9]) hohesFenster(b, x, 5.2, 1.5, 3.1);
  });
  b.at(-53, 0, -3.4, 0, () => {
    b.sides(23, 4, (l, seite) => { if (seite === 'k') return; F.rect(0, 0, 0, l, 4.2, gelb); if (seite === 'f') for (const x of [-8.6, -5.2, -1.8, 1.6, 5, 8.4]) hohesFenster(b, x, 1.5, 1.6, 1.5); });
    b.dach(() => F.box(0, 4.2, -2, 23.8, 0.4, 4.4, licht, { bottom: true }));
  });
}
/** Der Hang, in dem die Mauer endet: eine steile grüne Kuppe, davor eine kleinere. */
function hang(b, q) {
  const { F, lod } = b;
  const kuppe = (x, z, rx, rz, h, farbe) => {
    const prof = [[1, 0], [0.9, 0.22], [0.74, 0.5], [0.52, 0.76], [0.28, 0.94], [0, 1]].map(([r, y]) => [r, y * h]);
    b.dach(() => F.lathe(x, 0, z, prof, farbe, { seg: lod ? 7 : 14, sx: rx, sz: rz, a0: -Math.PI / 2, a1: Math.PI / 2, crease: -1 }));
    b.dach(() => F.lathe(x, 0, z, prof, farbe, { seg: lod ? 5 : 8, sx: rx, sz: 4.6, a0: Math.PI / 2, a1: 1.5 * Math.PI, crease: -1 }));
  };
  kuppe(q * 71, -40.8, 13.4, 37.4, 39, FARBE.hang);
  kuppe(q * 65.5, -29, 8.5, 14, 20, FARBE.wald);
}
function becken(b) {
  const { F, lod } = b;
  const { wasser, mauer: stein, pfeiler, licht, rasen } = FARBE;
  const [x0, x1] = [-40.5, 36];
  b.W.poolRect((x0 + x1) / 2, 1.2, -13, x1 - x0, 25, wasser, { rings: 0.06 });
  // der Damm aus Steinen am Ufer, hinten im Wasser die lange dünne Mauer
  F.box((x0 + x1) / 2, 0, -1.4, x1 - x0 + 2, 2, 1.6, pfeiler, { skip: 'b' });
  F.box(-8, 0.6, -11.5, 62, 1.3, 0.8, licht, { skip: 'b' });
  if (!lod) for (let i = 0; i < 26; i++) { const x = x0 + 1.6 + i * 2.9; const g = 1 + 0.35 * Math.sin(i * 2.7); F.box(x, 0, -2.9 - 0.5 * Math.sin(i * 1.3), 1.9 * g, 1.5 + 0.35 * Math.sin(i * 1.9), 1.4 * g, i % 3 ? stein : pfeiler, { skip: 'b' }); }
  // rechts vor dem alten Kraftwerk der runde Rasenplatz mit seiner Mauer
  const form = r => { const l = []; for (let i = 0; i <= (lod ? 5 : 10); i++) { const a = (Math.PI / 2) * (1 + i / (lod ? 5 : 10)); l.push([36 + Math.cos(a) * r, 2.2, -14 - Math.sin(a) * r]); } return l; };
  const kreis = form(9);
  for (let i = 0; i + 1 < kreis.length; i++) { const [p, r] = [kreis[i], kreis[i + 1]]; F.quad([r[0], 0, r[2]], [p[0], 0, p[2]], p, r, licht); }
  F.quad([27, 0, -14], [27, 0, -2.2], [27, 2.2, -2.2], [27, 2.2, -14], licht);
  F.poly([[27, 2.2, -2.2], [37, 2.2, -2.2], [37, 2.2, -23], ...kreis], rasen);
}
/** Laternen auf der Krone, die Köpfe über der Fahrbahn. */
function laternen(b) {
  const { F, L } = b;
  for (const s of [-26, -8.65, 8.65, 26]) {
    const [p, k] = [ort(s, -DICK + 0.3, WEG), ort(s, -DICK + 1.9, WEG + 6)];
    F.rod(p, [p[0], WEG + 6, p[2]], 0.12, FARBE.mast, { seg: 5, caps: true });
    F.rod([p[0], WEG + 5.9, p[2]], k, 0.1, FARBE.mast, { seg: 4, caps: true });
    (L ?? F).ball(k[0], k[1] - 0.3, k[2], 0.42, FASSADE.licht, { ws: 6, hs: 4 });
  }
}

export const edertalsperre = bruchstein(bauwerk(46.8, 13.8, 16.8, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  mauer(b);
  for (const q of [-1, 1]) { torhaus(b, q); halle(b, q); hang(b, q); }
  kraftwerke(b);
  becken(b);
  laternen(b);
})), FARBE.mauer, FARBE.pfeiler, FARBE.rinne, FARBE.nass, FARBE.turm, FARBE.haus);
