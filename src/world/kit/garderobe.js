// Stadt-Baukasten, Teil Garderobe: wer im Ort unterwegs ist (23.12.2026). Aus der Art eines Menschen (mann, oma, kind …)
// und einem festen Zufall entsteht sein Steckbrief für figur.js: Größe, Frisur, Kleidung, was er dabeihat, dazu die Farbe
// jedes Fachs. Bis dahin gab es jede Art genau einmal, nur das Oberteil wechselte die Farbe: In jeder Straße standen
// dieselben fünf Leute. Jetzt sieht jeder anders aus, und die Kleidung passt zur Temperatur im Ort (grad, °C): im Winter
// Mantel, Mütze und Schal, im Sommer T-Shirt und kurze Hose.
//
// Alle Farben kommen aus der Palette (PAL, CITY) oder sind aus ihr gemischt, so bleibt die Menge ruhig (plan/STIL.md).
import { PAL, CITY, mix, rng, lin } from './citycore.js';
import { stil } from './stil.js';
import { FACH } from './figur.js';

const C = CITY.cloth;
const HELL = PAL.frame;
const TINTE = PAL.ink;
const [HAUT_H, HAUT_M, HAUT_B, HAUT_D] = CITY.skin;
const [BRAUN, SCHWARZ, BLOND, GRAU, ROT] = CITY.hair;

// Farben zum Anziehen: kräftige (die des Baukastens, eine Spur ruhiger) und gedeckte. Eine Straße ist zur Hälfte gedeckt
const BUNT = C.slice(0, 9).map((c) => mix(c, PAL.stone, 0.12));
const GEDECKT = [
  mix(PAL.marine, HELL, 0.12), mix(PAL.marine, HELL, 0.42), mix(PAL.petrol, HELL, 0.25), mix(PAL.fir, HELL, 0.28), mix(PAL.rust, PAL.stone, 0.25),
  PAL.granite, mix(TINTE, HELL, 0.22), HELL, mix(CITY.sandDark, HELL, 0.35), mix(PAL.walnut, PAL.stone, 0.3), mix(PAL.patina, HELL, 0.3), mix(C[4], TINTE, 0.35),
];
const JEANS = [mix(PAL.marine, HELL, 0.3), mix(PAL.marine, PAL.granite, 0.25), mix(PAL.marine, TINTE, 0.35), mix(PAL.marine, HELL, 0.5)];
const HOSEN = [...JEANS, ...JEANS, mix(TINTE, HELL, 0.12), mix(PAL.walnut, PAL.stone, 0.25), mix(CITY.sandDark, PAL.stone, 0.35), PAL.granite, mix(PAL.fir, CITY.sandDark, 0.55)];
const LEDER = [PAL.walnut, mix(PAL.trunk, TINTE, 0.2), mix(TINTE, HELL, 0.08)];
const TURNSCHUH = [HELL, HELL, mix(PAL.marine, HELL, 0.2), C[0], mix(TINTE, HELL, 0.2), mix(C[1], HELL, 0.2)];
const WINTER = [mix(PAL.marine, HELL, 0.1), mix(TINTE, HELL, 0.15), mix(PAL.fir, HELL, 0.15), PAL.rust, mix(CITY.sandDark, PAL.trunk, 0.3), PAL.granite, mix(PAL.petrol, HELL, 0.15), mix(C[4], TINTE, 0.35), mix(C[0], TINTE, 0.15)];
const TASCHEN = [PAL.walnut, PAL.trunk, mix(TINTE, HELL, 0.1), mix(PAL.rust, PAL.stone, 0.15), mix(CITY.sandDark, PAL.trunk, 0.35), mix(PAL.marine, HELL, 0.15)];
const WOLLE = [C[0], C[1], mix(C[3], PAL.stone, 0.1), C[2], C[6], C[7], HELL, mix(PAL.marine, HELL, 0.15), PAL.granite];
const WEISS = mix(GRAU, HELL, 0.55);
const UNIFORM = mix(PAL.marine, PAL.signBlue, 0.45);

/** Fell der Hunde: [Körper, Schnauze und Pfoten] je Rasse. */
const FELL = {
  mischling: [[CITY.sandDark, PAL.chalk], [PAL.trunk, CITY.sandDark], [mix(TINTE, HELL, 0.1), mix(PAL.trunk, HELL, 0.2)], [PAL.chalk, CITY.sandDark]],
  dackel: [[mix(PAL.trunk, TINTE, 0.35), mix(PAL.trunk, CITY.sandDark, 0.4)], [mix(TINTE, PAL.trunk, 0.2), PAL.trunk]],
  spitz: [[PAL.chalk, HELL], [mix(CITY.sandDark, PAL.orange, 0.2), PAL.chalk], [mix(TINTE, HELL, 0.12), mix(TINTE, HELL, 0.2)]],
  terrier: [[PAL.chalk, PAL.trunk], [mix(PAL.granite, HELL, 0.2), PAL.chalk]],
};

/** Körper je Art: [Statur, Bauch]. */
const KOERPER = {
  mann: [[1, 0], [1.05, 0], [1.05, 0.2], [1.12, 0.55]],
  frau: [[0.92, 0], [0.97, 0], [1.04, 0.3]],
  opa: [[1.04, 0.3], [1.1, 0.8]],
  oma: [[1, 0.2], [1.1, 0.5]],
};

/**
 * Der Steckbrief eines Menschen: look für figur.js samt look.farben (Fach → Farbe). art: Art des Baukastens (people.js),
 * seed: sein fester Zufall, grad: Temperatur im Ort. look.gross: Maßstab der fertigen Figur. o: { oben (Farbe des Oberteils, sonst gewählt), fell (Grundfarbe des
 * Hunds) }.
 */
export function kleide(art, seed, grad = 17, o = {}) {
  const r = rng(seed);
  const ja = (p) => r() < p;
  const aus = (l) => l[Math.floor(r() * l.length)];
  // Auswahl nach Gewicht: { name: gewicht }
  const wahl = (g) => {
    let s = 0;
    for (const k in g) s += Math.max(0, g[k]);
    let x = r() * s;
    let k0;
    for (const k in g) {
      if (g[k] <= 0) continue;
      k0 = k;
      if ((x -= g[k]) < 0) break;
    }
    return k0;
  };
  // (auf dem Weihnachtsmarkt steht man lange draußen: Mantel und Mütze schon, wenn es nur kühl ist)
  const kalt = grad <= (/^advent/.test(art) ? 14 : 8);
  const kuehl = !kalt && grad <= 14;
  const warm = grad > 21;
  const kind = art === 'kind' || art === 'adventkind';
  const alt = art === 'opa' || art === 'oma';
  const frau = kind || art === 'gassi' || art === 'radler' || art === 'musik' || art === 'markt' || art === 'fan' ? ja({ musik: 0.35, markt: 0.4, fan: 0.35 }[art] ?? 0.5) : /^(frau|oma|fan2|adventfrau)/.test(art);

  // --- Haut und Haare
  const haut = mix(...aus([[HAUT_H, HAUT_H], [HAUT_H, HAUT_H], [HAUT_H, HAUT_M], [HAUT_H, HAUT_M], [HAUT_M, HAUT_M], [HAUT_M, HAUT_B], [HAUT_B, HAUT_B], [HAUT_D, HAUT_D]]), r() * 0.8);
  const dunkel = (haut & 255) < 0x70; // dunkle Haut: dunkles, oft krauses Haar
  const grau = alt || (!kind && ja(0.1));
  const natur = () => (dunkel ? mix(SCHWARZ, BRAUN, r() * 0.4) : mix(aus([BRAUN, BRAUN, BLOND, BLOND, SCHWARZ, ROT]), aus([BRAUN, BLOND]), r() * 0.45));
  const haarFarbe = grau ? mix(alt && ja(0.45) ? WEISS : GRAU, alt ? WEISS : BRAUN, r() * 0.35) : natur();
  const haar = kind
    ? frau
      ? wahl({ zoepfe: 3, zopf: 2.5, bob: 2, lang: 1.5, bubi: 0.6, locken: dunkel ? 3 : 0.5 })
      : wahl({ kurz: 3, tolle: 2, bubi: 1.6, scheitel: 1.6, locken: dunkel ? 3 : 1, stoppel: 0.6 })
    : art === 'oma'
      ? wahl({ dutt: 4, locken: 3, bob: 2, bubi: 1.2 })
      : art === 'opa'
        ? wahl({ glatze: 5, scheitel: 2, stoppel: 2, kurz: 1 })
        : frau
          ? wahl({ lang: 3, wellen: 2.6, bob: 2, zopf: 2, dutt: 1, bubi: 0.9, locken: dunkel ? 3 : 1, afro: dunkel ? 2.5 : 0 })
          : wahl({ kurz: 3, scheitel: 2.6, tolle: 1.8, stoppel: dunkel ? 3 : 1.4, locken: dunkel ? 2 : 1, afro: dunkel ? 1.6 : 0, glatze: 0.8, kahl: 0.5 });

  // --- Gestalt: wenige Körper (gleiche Körper teilen sich ihre Netze), dazu ein Maßstab je Mensch (gross)
  const [st, bauch] = kind ? [1, 0] : aus(KOERPER[art === 'markt' || art === 'adventwirt' ? 'opa' : KOERPER[art] ? art : frau ? 'frau' : 'mann']);
  const look = { s: kind ? aus([0.62, 0.7]) : alt ? 0.95 : frau ? 0.97 : 1, art: frau ? 'f' : 'm', haar, statur: st };
  if (bauch) look.bauch = bauch;
  look.gross = kind ? 0.95 + r() * 0.12 : 0.965 + r() * 0.075;
  if (!kind && !frau && ja(alt ? 0.4 : 0.27)) look.bart = ja(0.65) ? 'voll' : 'schnauz';
  if (ja(alt ? 0.45 : kind ? 0.1 : 0.17)) look.brille = true;
  else if (!kind && !alt && !kalt && ja(warm ? 0.25 : 0.08)) look.brille = 'sonne';

  // --- Kleidung nach Temperatur
  const f = { haut, haar: haarFarbe };
  const oben = kalt
    ? wahl({ jacke: kind ? 5 : 4, mantel: kind ? 0.6 : 4 })
    : kuehl
      ? wahl({ jacke: 5, hoodie: alt ? 0 : 2, pulli: 2, mantel: kind ? 0 : 1.2 })
      : kind
        ? wahl({ tshirt: 4, hoodie: warm ? 0.3 : 2, latz: 1.8, streifen: 2, kleid: frau ? 2.4 : 0 })
        : alt
          ? wahl({ hemd: 3, pulli: warm ? 0 : 2, weste: frau ? 0.4 : 2, jacke: warm ? 0 : 1.6, kleid: frau ? 3 : 0 })
          : wahl({ tshirt: warm ? 6 : 3.4, hemd: 2, pulli: warm ? 0 : 1.6, hoodie: warm ? 0 : 1.7, jacke: warm ? 0 : 2.4, streifen: 1, kleid: frau ? 2.6 : 0, weste: 0.4 });
  look.oben = oben;
  if (/tshirt|streifen|latz/.test(oben) || (oben === 'kleid' && !kuehl) || (oben === 'hemd' && ja(warm ? 0.8 : 0.35))) look.aermel = 'kurz';
  f.oben = o.oben ?? (kalt || oben === 'mantel' ? (kind ? aus(BUNT) : aus(WINTER)) : ja(kind ? 0.85 : alt ? 0.3 : 0.5) ? aus(BUNT) : aus(GEDECKT));
  // was darunter hervorschaut: Hemd unter der Jacke, Kragen, Streifen, Ärmel zum Latz
  f.zweit = oben === 'mantel' || (oben === 'jacke' && kalt) ? mix(f.oben, TINTE, 0.16) : oben === 'latz' ? aus([HELL, C[3], mix(C[0], HELL, 0.2), C[2]]) : ja(0.55) ? HELL : aus([...GEDECKT, C[3]]);
  look.unten = oben === 'kleid' ? undefined : frau && !kalt && ja(alt ? 0.6 : 0.24) ? 'rock' : (warm || (kind && !kuehl && !kalt)) && !alt && ja(warm ? 0.55 : 0.4) ? 'shorts' : 'hose';
  if (look.unten === undefined) delete look.unten;
  if (look.unten === 'rock') look.rockLang = alt ? 1.15 : aus([0.72, 0.9, 1.1]);
  else if (oben === 'kleid') look.rockLang = alt ? 1.1 : kind ? 0.8 : aus([0.78, 0.95, 1.2]);
  if (look.unten === 'rock' && ja(0.35)) look.eng = true;
  f.hose = look.unten === 'rock' ? aus([...GEDECKT.slice(0, 7), C[4], C[8]]) : oben === 'latz' ? aus([...JEANS, C[8], mix(C[0], TINTE, 0.1)]) : aus(HOSEN);
  // (nie Hose und Oberteil in derselben Farbe)
  if (nahe(f.hose, f.oben)) f.hose = mix(CITY.sandDark, PAL.stone, 0.35);
  if ((look.unten === 'rock' || oben === 'kleid') && (kuehl || kalt || (alt && ja(0.6)))) f.bein = mix(TINTE, haut, kalt ? 0.15 : 0.35); // Strumpfhose
  look.schuh = kalt && ja(0.45) ? 'stiefel' : ja(alt ? 0.12 : kind ? 0.95 : 0.6) ? 'sneaker' : 'schuh';
  f.schuh = look.schuh === 'sneaker' ? aus(TURNSCHUH) : aus(LEDER);
  if (kalt && ja(0.7)) look.handschuh = true;
  if (kalt ? ja(0.6) : kuehl && ja(0.2)) look.schal = true;
  f.schal = aus(WOLLE);

  // --- Kopfbedeckung
  const muetze = () => {
    look.hut = 'muetze';
    f.hut = aus(WOLLE);
    f.hut2 = ja(0.5) ? HELL : mix(f.hut, HELL, 0.35);
    if (!kind && ja(0.5)) look.bommel = false;
  };
  if (kalt && !/schieber/.test(look.hut ?? '') && ja(kind ? 0.9 : 0.5) && haar !== 'dutt' && haar !== 'afro') muetze();
  else if (art === 'opa' && ja(0.6)) {
    look.hut = 'schieber';
    f.hut = aus([mix(PAL.walnut, PAL.stone, 0.45), PAL.granite, mix(PAL.fir, PAL.stone, 0.4), mix(PAL.marine, PAL.stone, 0.3)]);
  } else if (!kalt && !kuehl && ja(alt ? 0.12 : kind ? 0.24 : 0.09) && haar !== 'dutt' && haar !== 'afro') {
    look.hut = alt || (warm && ja(0.4)) ? 'stroh' : 'kappe';
    f.hut = look.hut === 'stroh' ? mix(PAL.brass, PAL.hay, 0.45) : aus([C[0], C[1], mix(PAL.marine, HELL, 0.1), C[2], mix(TINTE, HELL, 0.15)]);
    f.hut2 = look.hut === 'stroh' ? aus([C[0], PAL.marine, TINTE]) : HELL;
  }

  // --- Was jemand dabeihat
  f.tasche = aus(TASCHEN);
  f.schirm = aus([C[0], C[1], mix(TINTE, HELL, 0.12), mix(PAL.marine, HELL, 0.1), mix(C[3], PAL.stone, 0.1), C[2], C[4]]);
  if (kind) {
    if (ja(0.28)) look.rucksack = true;
    f.tasche = aus([C[0], C[1], C[2], C[4], C[5]]);
  } else if (art === 'oma') {
    if (ja(0.75)) look.tasche = 'hand';
  } else if (art === 'opa') {
    if (ja(0.6)) look.stock = true;
  } else if (/^(mann|frau|frau2)$/.test(art)) {
    const w = wahl({ nichts: 5, rucksack: frau ? 1 : 1.6, umhaenge: frau ? 2.4 : 1, hand: frau ? 1.4 : 0, tuete: 1.3 });
    if (w === 'rucksack' || w === 'umhaenge') look[w] = true;
    else if (w !== 'nichts') look.tasche = w;
    if (w === 'tuete') f.tasche = aus([HELL, mix(CITY.sandDark, HELL, 0.2), C[0], C[2], C[3], mix(C[1], HELL, 0.3)]);
  }

  // --- Besondere Rollen
  if (art === 'gassi') {
    look.hund = wahl({ mischling: 4, dackel: 2.4, spitz: 1.6, terrier: 2 });
    const [a, b] = aus(FELL[look.hund]);
    f.fell = o.fell ?? a;
    f.fell2 = b;
    f.band = aus([C[0], C[1], PAL.marine, C[2]]);
  } else if (art === 'markt') {
    look.schuerze = true;
    delete look.umhaenge;
    f.schuerze = aus([HELL, mix(PAL.fir, HELL, 0.2), mix(PAL.rust, PAL.stone, 0.15), mix(CITY.sandDark, HELL, 0.3)]);
    if (!kalt && ja(0.5) && haar !== 'afro' && haar !== 'dutt') {
      look.hut = 'stroh';
      f.hut = mix(PAL.brass, PAL.hay, 0.45);
      f.hut2 = aus([C[0], PAL.marine, C[2]]);
    }
    if (look.oben === 'kleid' || look.oben === 'latz') look.oben = 'hemd';
    if (look.oben === 'mantel') look.oben = 'jacke';
    if (look.unten !== 'shorts') look.unten = 'hose';
    delete look.rockLang;
    delete look.eng;
  } else if (art === 'musik') {
    look.gitarre = true;
    delete look.brille;
    f.holz = mix(PAL.brass, PAL.trunk, 0.55);
    f.tasche = PAL.walnut;
    if (!look.hut && haar !== 'afro' && haar !== 'dutt' && ja(0.6)) {
      if (kalt || kuehl) muetze();
      else {
        look.hut = ja(0.5) ? 'schieber' : 'stroh';
        f.hut = look.hut === 'stroh' ? mix(PAL.brass, PAL.hay, 0.45) : aus([mix(PAL.walnut, PAL.stone, 0.45), PAL.granite, mix(PAL.marine, PAL.stone, 0.3)]);
        f.hut2 = aus([C[0], PAL.marine, TINTE]);
      }
    }
    if (look.oben === 'mantel') look.oben = 'jacke';
  } else if (art === 'polizei') {
    for (const k of ['schal', 'brille', 'rucksack', 'umhaenge', 'handschuh', 'aermel', 'rockLang', 'eng', 'tasche']) delete look[k];
    Object.assign(look, { oben: kalt ? 'jacke' : 'uniform', unten: 'hose', schuh: 'schuh', hut: 'polizei', guertel: true, stern: true, haar: frau ? 'dutt' : 'kurz' });
    if (warm) look.aermel = 'kurz';
    const blau = mix(UNIFORM, HELL, 0.16);
    Object.assign(f, { oben: blau, zweit: blau, hose: mix(PAL.marine, TINTE, 0.3), schuh: mix(TINTE, HELL, 0.06), hut: UNIFORM, hut2: HELL });
    delete f.bein;
  } else if (art === 'radler') {
    look.hut = 'helm';
    f.hut = aus([C[1], C[0], HELL, C[3], C[2]]);
    f.hut2 = f.hut === HELL ? TINTE : HELL;
    if (/dutt|afro|zoepfe/.test(look.haar)) look.haar = 'bubi';
    if (look.oben === 'kleid' || look.oben === 'mantel') look.oben = 'jacke';
    if (look.unten !== 'shorts') look.unten = 'hose';
    delete look.rockLang;
    delete look.eng;
  } else if (/^fan/.test(art)) {
    // Fans tragen helle, frohe Farben
    if (!kalt) f.oben = o.oben ?? aus([C[0], C[1], C[2], C[3], C[5], C[7], HELL]);
    if (nahe(f.hose, f.oben)) f.hose = JEANS[2];
  } else if (/^advent/.test(art)) {
    if (art === 'adventwirt') {
      look.schuerze = true;
      f.schuerze = aus([HELL, mix(PAL.fir, HELL, 0.15)]);
      look.hut = 'zipfel';
      f.hut = PAL.red;
      f.hut2 = HELL;
      look.haar = ja(0.5) ? 'glatze' : 'kurz';
      look.oben = 'pulli';
      delete look.umhaenge;
    } else if (!look.hut && !/dutt|afro/.test(haar) && ja(0.75)) muetze();
    if (!look.schal && ja(0.5)) look.schal = true;
  }
  if (o.becher) {
    look.tasche = 'becher';
    f.tasche = aus([mix(C[0], TINTE, 0.1), mix(C[1], TINTE, 0.25), mix(PAL.fir, HELL, 0.1)]);
  }
  if (o.schirm && !look.stock && !look.gitarre && !look.telefon && look.tasche !== 'becher') look.schirm = true;
  if (o.telefon && look.tasche !== 'becher' && !look.gitarre) look.telefon = true;
  if (o.ballon && !look.tasche) {
    look.ballon = true;
    f.ballon = aus([C[0], C[0], C[1], C[3], C[2], C[7]]);
  }
  look.farben = f;
  // (nie Schürze und Oberteil in derselben Farbe)
  if (look.schuerze && nahe(f.schuerze, f.oben, 90)) f.schuerze = nahe(HELL, f.oben, 90) ? mix(PAL.fir, HELL, 0.2) : HELL;
  return look;
}
/** Sind sich zwei Farben zu ähnlich (Hose oder Schürze und Oberteil)? */
const nahe = (a, b, um = 60) => Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255)) < um;

// Farben, die niemand wählt, und die aus Haut und Haar abgeleiteten
const FEST = {
  auge: TINTE, glanz: HELL, dunkel: mix(TINTE, HELL, 0.06), sohle: HELL, nacht: TINTE, holz: PAL.trunk, gold: PAL.gold, metall: PAL.darkMetal,
  band: PAL.red, rad: TINTE, ballon: PAL.red, hut: PAL.red, hut2: HELL, schal: PAL.red, tasche: PAL.walnut, schirm: PAL.red, schuerze: HELL,
  zweit: HELL, fell: CITY.sandDark, fell2: PAL.chalk, hose: mix(PAL.marine, HELL, 0.3), schuh: PAL.walnut, oben: HELL,
};
/** Farbe jedes Fachs (sRGB) zu look.farben: Wange, Nase und Mund aus der Haut, die Brauen aus dem Haar. */
export function faecher(farben) {
  const { haut, haar } = farben;
  const alle = {
    ...FEST,
    braue: mix(haar, TINTE, 0.25), bein: haut,
    wange: mix(haut, PAL.red, 0.4), nase: mix(haut, PAL.red, 0.17), mund: mix(mix(haut, PAL.walnut, 0.8), TINTE, 0.45),
    ...farben,
  };
  const out = new Array(Object.keys(FACH).length);
  for (const k in FACH) out[FACH[k]] = alle[k] ?? PAL.stone;
  return out;
}
/** Dieselben als lineare Farben (r, g, b je Fach hintereinander), wie sie der Baukasten in die Ecken schreibt. */
export function fachFarben(farben) {
  const alle = faecher(farben);
  const out = new Float32Array(alle.length * 3);
  alle.forEach((c, i) => out.set(lin(stil(c)), i * 3));
  return out;
}
