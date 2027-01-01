// Jahreszeit eines Ackers. Die Frucht, Lage und Richtung der Reihen sind schon
// festgelegt. Hier ändert sich nur, was auf diesem Schlag jetzt zu sehen ist.
import { feldtag } from '../jahreszeit.js';

// Wintergetreide beginnt im Herbst, Hafer im Frühjahr. Tage ab 1. Januar (DWD,
// Jahresmelder 1991–2020, siehe plan/GEGENDEN.md). Der Farbumschlag ist ein
// Übergang zwischen Milch- und Gelbreife, die Ernte beendet den hohen Bestand.
const GETREIDE = {
  //             Auflaufen, Schossen, Ähren, Färbung, Gelbreife, Ernte
  weizen:        [295, 117, 152, 183, 201, 217],
  gerste:        [274, 109, 134, 163, 178, 195],
  roggen:        [283, 108, 134, 180, 196, 214],
  hafer:         [103, 136, 164, 190, 206, 221],
};
const GRUEN = [0.48, 0.67, 0.26];
const BODEN = { h: 0, vorn: 0, sy: 1, y: 0 };
const PFLUG = { ...BODEN, name: 'acker', rgb: [0.66, 0.51, 0.36], row: 1.1, muster: 'furche' };
const REST = { ...BODEN, name: 'stoppel', rgb: [0.88, 0.76, 0.49], row: 1.2, muster: 'stoppeln' };
const SAAT = { ...BODEN, name: 'austrieb', rgb: [0.48, 0.59, 0.25], row: 0.8, muster: 'saat' };
const BLATT = { ...SAAT, name: 'blatt', rgb: GRUEN, muster: 'kronen' };
const STRAUCH = { ...BLATT, rgb: [0.46, 0.53, 0.4], row: 1.7, muster: 'zeilen' };
const gruen = new Map();
const winter = new Map();
const stall = new Map();
const ohneBluete = new Map();
const ohneMahd = new Map();
const ohneStorch = new Map();

// Dieselben Farbtöne am Graben, in der Heide und im Wald. Sie werden mit
// den Farben der Halme und Polster multipliziert. Die Formen bleiben gleich.
const GRUENDECKE = { heide: 0x9dfa6f };
const WINTERDECKE = { ...GRUENDECKE, schilf: 0xffb7ae };
export function unterwuchs(d) {
  if (d === null || (d >= 208 && d < 266)) return null;
  return d < 105 || d >= 305 ? WINTERDECKE : GRUENDECKE;
}

// Die gemähte Wiese hat bis zum ersten Schnitt und nach der letzten Mahd
// wieder eine Grasnarbe. Die Stadel und die Zäune behalten ihre Plätze.
function gruenland(C, d) {
  if (C.heu && (d < 136 || d >= 274)) {
    if (!ohneMahd.has(C)) ohneMahd.set(C, { ...C, muster: 'rasen', row: 17, rgb: [0.6, 0.77, 0.37], ungeschnitten: true });
    return ohneMahd.get(C);
  }
  if (C.blumen && (d < 105 || d >= 264)) {
    if (!ohneBluete.has(C)) ohneBluete.set(C, { ...C, blumen: false });
    return ohneBluete.get(C);
  }
  const ton = unterwuchs(d);
  const farbe = C.graben ? ton?.schilf : C.streu?.heidekraut && ton?.heide;
  if (farbe) {
    if (!ohneBluete.has(C)) ohneBluete.set(C, { ...C, farbeAmTag: farbe, rgb: C.ohneFlor ?? C.rgb });
    C = ohneBluete.get(C);
  }
  // Rund sechs Monate Weidegang ab Mitte April. Der Vergleichstag
  // verschiebt den Austrieb in milden Lagen und auf der Südhalbkugel.
  if (!C.tiere || (d >= 105 && d < 289)) return C;
  if (!stall.has(C)) stall.set(C, { ...C, stall: true });
  return stall.get(C);
}

// Weißstörche kommen Ende März, Anfang April an und ziehen Ende August fort. Nur
// am Oberrhein bleiben viele über den Winter (Quellen: plan/GEGENDEN.md).
const WINTERSTOERCHE = new Set(['elsass', 'rheinebene']);
function zugzeit(C, key, tag) {
  if ((tag >= 85 && tag < 244) || WINTERSTOERCHE.has(key)) return C;
  if (!ohneStorch.has(C)) ohneStorch.set(C, { ...C, storchFort: true });
  return ohneStorch.get(C);
}

// Zwischen denselben Reihen bleibt der Boden sichtbar. Das Gerüst trägt
// selbst die ganze Höhe. Dahinter steht keine geschlossene grüne Wand.
function geruest(C, art) {
  if (!winter.has(C)) winter.set(C, { ...C, art, h: 0, wand: null });
  return winter.get(C);
}

// Eine Form je Stufe und Frucht reicht für alle Äcker. Auch in einer anderen
// Klimazone bleibt die gemeinsame Hochsommerform unverändert.
function korn(C, stufe) {
  if (!gruen.has(C)) gruen.set(C, [0.36, 0.73, 1, 1].map((faktor, i) => ({
    ...C, h: C.h * faktor, sy: C.sy * faktor,
    rgb: i === 3 ? [0.77, 0.78, 0.34] : GRUEN, fuss: [0.24, 0.37, 0.14],
  })));
  return gruen.get(C)[stufe];
}

function stand(C, tag, [auf, schoss, aehre, milch, gelb, ernte]) {
  if (tag >= ernte && tag < ernte + 24) return REST;
  if (tag >= ernte) return auf > ernte && tag >= auf ? SAAT : PFLUG;
  if (auf < ernte && tag < auf) return PFLUG;
  if (tag < schoss) return SAAT;
  if (tag < aehre) return korn(C, tag < (schoss + aehre) / 2 ? 0 : 1);
  if (tag < gelb) return korn(C, tag < milch ? 2 : 3);
  return C;
}

export function imFeldjahr(C, key, kalender) {
  const d = feldtag(kalender, key);
  if (d === null) return C;
  if (C.wiese) return zugzeit(gruenland(C, d), key, kalender.nr);
  const zeiten = GETREIDE[C.name];
  if (zeiten) return stand(C, d, zeiten);
  switch (C.name) {
    case 'stoppel': return d >= 180 && d < 270 ? C : PFLUG;
    case 'raps':
      if (d >= 206 && d < 248) return PFLUG;
      if (d >= 248 || d < 92) return SAAT;
      return d >= 118 && d < 142 ? C : BLATT;
    case 'mais':
      if (d >= 269 && d < 309) return REST;
      if (d < 132 || d >= 309) return PFLUG;
      if (d < 159) return SAAT;
      return d < 196 ? BLATT : C;
    case 'ruebe':
      if (d < 117 || d >= 279) return PFLUG;
      return d < 164 ? SAAT : C;
    case 'sonnenblume':
      if (d < 124 || d >= 266) return PFLUG;
      if (d < 135) return SAAT;
      return d >= 193 && d < 232 ? C : BLATT;
    // Feldgemüse. Die Spargelernte endet am Johannistag, auch in kühlen Lagen.
    case 'spargel':
      if (d < 69 || d >= 309) return PFLUG;
      return kalender.nr <= 175 ? C : BLATT;
    case 'kartoffel':
      if (d < 105 || d >= 265) return PFLUG;
      return d < 145 ? SAAT : C;
    case 'kohl':
      if (d < 112 || d >= 316) return PFLUG;
      return d < 157 ? SAAT : C;
    case 'gemuese':
      if (d < 67 || d >= 305) return PFLUG;
      return d < 121 ? SAAT : C;
    case 'kuerbis':
      if (d < 135 || d >= 305) return PFLUG;
      return d < 244 ? BLATT : C;
    // Der Fruchtkörper des Kürbisses und die farbigen Blüten liegen im
    // selben Modell wie das Blattwerk. Außerhalb dieser Wochen nur Grün.
    case 'tulpe':
      if (d < 56 || d >= 169) return PFLUG;
      return d >= 85 && d < 135 ? C : SAAT;
    case 'lavendel': return d >= 166 && d < 227 ? C : STRAUCH;
    case 'mohn':
      if (d < 93 || d >= 258) return PFLUG;
      return d >= 157 && d < 213 ? C : BLATT;
    case 'soja':
      if (d < 112 || d >= 278) return PFLUG;
      return d < 162 ? SAAT : C;
    case 'hirse':
      if (d < 135 || d >= 291) return PFLUG;
      if (d < 179) return SAAT;
      if (d < 217) return korn(C, 1);
      return d < 266 ? C : REST;
    // Faserlein blüht im Juni blau. Das Stroh bleibt nach dem Raufen zum Rösten liegen.
    case 'lein':
      if (d < 85 || d >= 231) return PFLUG;
      if (d < 117) return SAAT;
      if (d >= 199) return REST;
      return d >= 155 && d < 181 ? C : BLATT;
    // Weiße Baumwollfasern sieht man erst nach dem Aufspringen der Kapseln.
    case 'baumwolle':
      if (d < 120 || d >= 300) return PFLUG;
      if (d < 154) return SAAT;
      return d < 240 ? BLATT : C;
    case 'reis':
      if (d < 111 || d >= 302) return PFLUG;
      if (d < 154) return SAAT;
      return d < 267 ? C : REST;
    // Mehrjähriger Futterklee überwintert kurz. Zitrus und Olive bleiben immergrün,
    // Zuckerrohr steht im Spiel nur in den ganzjährig grünen Gegenden.
    case 'klee': return d >= 99 && d < 295 ? C : SAAT;
    // Erste Blätter und Blattfall nach den DWD-Jahresmeldern für frühe Reben.
    case 'rebe': return d < 120 || d >= 302 ? geruest(C, 'rebstock') : C;
    // Hallertau, Aufleiten im Mai und Ernte ab Ende August. Vereinfachter
    // Wechsel zwischen leerem Gerüst und geschlossener Ranke.
    case 'hopfen': return d < 135 || d >= 255 ? geruest(C, 'hopfendraht') : C;
    default: return C;
  }
}
