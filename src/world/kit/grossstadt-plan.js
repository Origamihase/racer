// Stadt-Baukasten, Teil Großstadt: der Plan der Häuserzeilen in den Orten ab 300.000 Einwohnern (Eigentümer, Testfahrt vom
// 24.12.2026: „Frankfurt am Main und andere Großstädte müssen mehr nach Großstadt aussehen“). Rein rechnerisch (ohne
// three.js), für den Ortsplaner (layout.js planOrt); die Häuser stehen in stadthaus.js, die Türme in hochhaus.js.
//
// Eine Großstadt erkennt man an ihren Blöcken: Haus an Haus ohne Lücke, 60 bis 120 m lang, dann eine Querstraße, an der Ecke
// ein Eckhaus mit Turm. Jeder Block wird deshalb auf den Meter genau gefüllt. Dazwischen stehen die Hochhäuser der Stadt
// (hochhaus-liste.js), nie vor einem Wahrzeichen. Welche Häuser, Farben und Alleebäume es sind, sagt für jede Stadt ihr Bild
// (grossstadt-bild.js). Eigener Zufall: Der übrige Ortsplan bleibt davon unberührt.
import { weighted } from './steckbrief.js';
import { hashKey } from './ortsprofil.js';
import { HOCHHAUS_MASSE, hochhaeuserIn } from './hochhaus-liste.js';
import { stadtbild } from './grossstadt-bild.js';
import { anstrich } from './ortsfarben.js';

// Freie Ladenwände aus den Vergleichsbildern (#532). Nur das Haus unmittelbar vor der
// Platzkante oder der Zufahrt bekommt die Fenster. In Leipzig sieht man es nur am Start.
export const LADENHOEFE = {
  Chicago: { platz: 'shopPharmacy@american-gross', park: 'shopIce@american-gross' },
  Bilbao: { platz: 'shopTravel@nachkrieg-gross' },
  'Frankfurt am Main': { platz: 'shopDoner@gruenderzeit-gross' },
  'Fort Worth': { platz: 'shopToys@american-gross' },
  Rotterdam: { park: 'shopBank@nachkrieg-gross' },
  Jerewan: { park: 'shopPizza@levante-gross' },
  Vilnius: { park: 'shopTravel@barock-gross' },
  Seattle: { park: 'shopDoner@american-gross' },
  Leipzig: { start: 'shopToys@gruenderzeit-gross' },
  'San Francisco': { park: 'shopIce@american-gross' },
  Liverpool: { park: 'shopTravel@british-gross' },
  Hamburg: { park: 'shopIce@gruenderzeit-gross' },
  Bochum: { park: 'shopDoner@nachkrieg-gross' },
};

/** Die elf Häuser je Bauweise: Name@bauweise-gross. Der Name vor dem @ sagt dem Spiel, welcher Laden darin ist. */
export const NAMEN = ['shopBakery', 'shopIce', 'shopDoner', 'shopPharmacy', 'shopBank', 'shopCafe', 'shopToys', 'shopPizza', 'shopTravel', 'shopElectro', 'townHouse2'];
/** Welche davon es auch als Eckhaus gibt: -eckr (seine rechte Seitenwand liegt frei) und -eckl (die linke). */
export const ECKNAMEN = ['shopBakery', 'shopPharmacy', 'shopBank', 'shopCafe', 'office', 'apartment', 'deptStore'];
/**
 * Breite der Häuser in Metern, in der Reihenfolge von NAMEN, damit der Plan rechnen kann, ohne sie zu bauen
 * (grossstadt-test.mjs vergleicht sie mit den gebauten).
 */
export const BREITE = {
  gruenderzeit: [11.6, 13.92, 11.6, 13.92, 16.24, 11.6, 13.92, 11.6, 13.92, 16.24, 13.92],
  barock: [11.8, 14.16, 11.8, 14.16, 16.52, 11.8, 14.16, 11.8, 14.16, 16.52, 14.16],
  haussmann: [11.3, 13.56, 11.3, 13.56, 15.82, 11.3, 13.56, 11.3, 13.56, 15.82, 13.56],
  nachkrieg: [17.15, 14, 13.5, 16.2, 14.7, 14, 16.2, 14.58, 14.7, 16.8, 13.5],
  platte: [16.2, 18.9, 16.2, 16.2, 18.9, 16.2, 16.2, 18.9, 16.2, 16.2, 18.9],
  brick: [11, 13.2, 11, 13.2, 15.4, 11, 13.2, 11, 13.2, 15.4, 13.2],
  sandstein: [11.5, 13.8, 11.5, 13.8, 16.1, 11.5, 13.8, 11.5, 13.8, 16.1, 13.8],
  schiefer: [11.7, 14.04, 11.7, 14.04, 16.38, 11.7, 14.04, 11.7, 14.04, 16.38, 14.04],
  altstadt: [11.25, 11.25, 13.5, 11.25, 13.5, 11.25, 11.25, 13.5, 11.25, 13.5, 11.25],
  med: [12.5, 15, 12.5, 15, 17.5, 12.5, 15, 12.5, 15, 17.5, 15],
  nordic: [11.4, 13.68, 11.4, 13.68, 15.96, 11.4, 13.68, 11.4, 13.68, 15.96, 13.68],
  british: [11.5, 13.8, 11.5, 13.8, 16.1, 11.5, 13.8, 11.5, 13.8, 16.1, 13.8],
  american: [11.75, 14.7, 13.8, 15.6, 11.75, 17.15, 11.5, 15.6, 14.1, 14.7, 11.5],
  japanese: [10.2, 11.5, 10, 12, 10.2, 11.5, 10, 12, 10.2, 11.5, 10],
  dutch: [12.6, 12.6, 12.6, 12.6, 12.6, 12.6, 12.6, 12.6, 12.6, 12.6, 12.6],
  laube: [12.5, 15, 12.5, 15, 17.5, 12.5, 15, 12.5, 15, 17.5, 15],
  levante: [12.5, 12.5, 12.5, 12.5, 17.5, 10, 15, 10, 15, 15, 15],
  kolonial: [12.25, 14.7, 12.25, 14.7, 17.15, 12.25, 14.7, 12.25, 14.7, 17.15, 14.7],
};
/** Neubauten, die es in jeder Stadt gibt: Name → Breite. */
export const NEUBAU = {
  'office@modern-gross': 21, 'apartment@modern-gross': 19.8, 'hotel@modern-gross': 18.9, 'deptStore@modern-gross': 25,
  'office@neubau-gross': 20.4, 'apartment@neubau-gross': 17.4, 'hotel@neubau-gross': 18.2, 'deptStore@neubau-gross': 24,
  'cinema@kino-gross': 19.2,
};
// Bauweisen aus den Steckbriefen, die es als Stadthaus nicht gibt, und was in der Großstadt an ihrer Stelle steht
const STATT = { fachwerk: 'altstadt', default: 'gruenderzeit' };
// Anteil der Büro- und Wohnhäuser von heute je Bauweise: viele in den wiederaufgebauten Städten, in Turin keine
// (die Bürohäuser aus rotem Klinker nur dort, wo man mit Backstein baut: im Norden und in Amerika. In Wien, Paris und Rom
// stünden sie falsch)
const KLINKER_AB = 51.1; // Grad nördlicher Breite: Ruhrgebiet, Norddeutschland, Niederlande, England, Skandinavien
const HEUTE = { nachkrieg: 0.3, platte: 0.3, american: 0.2, levante: 0.2, gruenderzeit: 0.16, brick: 0.16, nordic: 0.15, japanese: 0.15, british: 0.12, schiefer: 0.12, med: 0.1, dutch: 0.1, kolonial: 0.1, sandstein: 0.1, barock: 0.08, altstadt: 0.06, haussmann: 0.05, laube: 0 };

/** Ein Block ist im Mittel so lang (jede Stadt anders), die Querstraße dahinter so breit (layout.js QUER.stummel); höchstens so viele Türme; ein Rest unter kurz Metern ist keiner. */
const BLOCK = { lang: [84, 100], streu: 11, quer: 12, tuerme: 2, kurz: 24 };
/** Erstes und letztes Haus: so weit hinter dem Ortsanfang, so weit vor dem Ortsende. */
const RAND = { vorn: 18, hinten: 14 };
/** Altstadt vor der Lücke zu einem Wahrzeichen: so viele Meter niedrige Häuser davor und dahinter. */
const ALTSTADT = { davor: 40, dahinter: 30 };
/**
 * Kleine Brunnenplätze: haupt Meter Häuser bis zum Hauptplatz, mitte von Brunnen zu Brunnen, ende bis zum Ortsende. Davor
 * liegt bis zu davor Meter Pflaster, über das man den Brunnen kommen sieht (layout.js vorplatz). So oft wird gewürfelt.
 */
const NEBENPLATZ = { haupt: 40, mitte: 44, ende: 60, davor: 32, wuerfe: 400 };
// Hier gibt es keine Altstadt aus kleinen Häusern
const OHNE_ALTSTADT = new Set(['american', 'kolonial', 'haussmann']);
// Von den elf Häusern einer Bauweise prägen in jeder Stadt andere das Bild: so oft kommen sie vor, reihum ab einer Stelle, die
// ihr Name bestimmt
const LIEBLINGE = [2.4, 0.5, 1, 2.4, 0.5, 1, 1, 2.4, 0.5, 1, 1];
// Diese Bauweisen haben vier Hausarten (die Nummer des Hauses geteilt durch vier, stadthaus.js); wie oft, sagt art im Stadtbild
const VIERERLEI = new Set(['american', 'japanese']);
/**
 * Alleebäume stehen so weit vom Bordstein wie die Straßenbäume überall (layout.js), ihr Stamm braucht stamm Meter nach jeder
 * Seite, eine Laterne lampe, eine Querstraße ecke; vor dem Blick auf ein Wahrzeichen bleiben blick Meter frei, unter einer
 * Lichterkette des Weihnachtsmarkts kette Meter nach jeder Seite (die Krone, 2 m, und die Luft um die Girlande).
 */
const ALLEE = { d: 2.05, stamm: 0.42, lampe: 2.5, ecke: 1.5, blick: 46, kette: 2.6 };

/**
 * Meter ohne ihre Rundungsfehler: Die Länge des Orts und die Insel des Zielbrunnens kommen aus den Metern der Fahrt und
 * weichen je nach Weg in der zwölften Stelle ab. Passte ein Haus genau, standen in Paris andere Häuser, je nachdem, von wo
 * man kam.
 */
export const glatt = (v) => Math.round(v * 1e6) / 1e6;
/** Was von der Strecke s bleibt, wo keine aus list liegt. */
const ohne = (s, list) => list.reduce((l, b) => l.flatMap((q) => (
  b.u1 <= q.u0 || b.u0 >= q.u1 ? [q] : [{ ...q, u1: b.u0 }, { ...q, u0: b.u1 }].filter((t) => t.u1 - t.u0 > 0.01)
)), [s]);

/** Bauweisen einer Großstadt mit ihren Anteilen, aus ihrem Steckbrief (steckbrief.js looks). */
export const bauweisen = (looks) => looks.map(([look, anteil]) => [BREITE[look] ? look : STATT[look] ?? 'gruenderzeit', anteil]);

/**
 * Häuserzeilen einer Großstadt. k: { place, prof, len, uc (Mitte des Hauptplatzes), has, infoOf, rng, zufall (einer davon), add,
 * sx, toRoad, lineD, touches, kasten(side, d0, d1, u0, u1) } aus layout.js planOrt. Ergebnis:
 * - plaetze({ breiten, platz, busy }): wo die kleinen Brunnenplätze liegen;
 * - *zeile({ side, x, u0, u1, niedrig }): füllt eine Strecke mit Häusern, die Front bei x (Platzwände, Brunneninsel); niedrig:
 *   mit Altstadthäusern, die Funktion nennt sie;
 * - *zeilen({ busy, gaps, views, skyBoxes, imBlick, altstadt(), hafen }): beide Straßenseiten; legt die Querstraßen in gaps;
 * - *allee({ … }): die Bäume am Bordstein, wenn die Stadt eine Allee hat (mitAllee).
 */
export function grossstadt(k) {
  const { place, prof, uc, infoOf, zufall, add, sx, toRoad, lineD, touches, kasten } = k;
  const len = glatt(k.len);
  const key = place.key ?? place.name;
  const zieh = (list) => list[Math.floor(zufall() * list.length)];
  const mische = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(zufall() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // Das Bild der Stadt nach ihrem Original (grossstadt-bild.js); ohne Eintrag gilt der Steckbrief allein
  const bild = stadtbild(key);
  const looks = bild?.bau ?? bauweisen(prof.looks);
  const klinker = place.lat > KLINKER_AB || looks.some(([l]) => l === 'american');
  const blockLang = bild?.block ?? BLOCK.lang[0] + (hashKey('Block ' + key) % (BLOCK.lang[1] - BLOCK.lang[0] + 1));

  // --- Was in dieser Stadt stehen kann: { name, w, g (Gewicht), neu (Neubau) }
  const auswahl = [];
  const eckhaus = (h) => ECKNAMEN.includes(h.name.slice(0, h.name.indexOf('@')));
  /** Wie oft das Haus Nummer i einer Bauweise hier vorkommt, die Summe über alle elf ist 1. */
  const oft = (look) => {
    const ab = hashKey('Lieblingshaus ' + look + key) % NAMEN.length;
    const jeArt = [3, 3, 3, 2]; // von elf Häusern haben so viele die Art 0, 1, 2, 3
    const g = NAMEN.map((name, i) => (VIERERLEI.has(look) && bild?.art ? bild.art[i % 4] / jeArt[i % 4] : LIEBLINGE[(i + ab) % NAMEN.length]));
    const summe = g.reduce((a, b) => a + b, 0);
    return g.map((v) => v / summe);
  };
  for (const [look, anteil] of looks) {
    const heute = bild?.heute ?? HEUTE[look] ?? 0.1;
    const haeufig = oft(look);
    NAMEN.forEach((name, i) => auswahl.push({ name: `${name}@${look}-gross`, w: BREITE[look][i], g: anteil * (1 - heute) * haeufig[i], neu: false }));
    const neu = [['office@modern-gross', 0.32], ['apartment@modern-gross', 0.22], ['apartment@neubau-gross', 0.26], ...(klinker ? [['office@neubau-gross', 0.2]] : [])];
    const summe = neu.reduce((a, [, g]) => a + g, 0);
    if (heute) for (const [name, g] of neu) auswahl.push({ name, w: NEUBAU[name], g: (anteil * heute * g) / summe, neu: true });
  }
  // (an den Ecken so viele Neubauten wie überall, obwohl es von ihnen mehr Eckhäuser gibt)
  const je = NAMEN.length / NAMEN.filter((n) => ECKNAMEN.includes(n)).length;
  const ecken = auswahl.filter(eckhaus).map((h) => (h.neu ? h : { ...h, g: h.g * je }));
  const nimm = (list, vor) => {
    const l = vor ? list.filter((h) => h.name !== vor.name) : list;
    return weighted(l.map((h) => [h, h.g / l.reduce((a, q) => a + q.g, 0)]), zufall());
  };

  /**
   * Häuser für L Meter: pflicht stehen fest, vorn und hinten ein Eckhaus (eckA, eckE), die übrigen so gewählt, dass kaum
   * etwas übrig bleibt; genau: Dahinter ist keine Querstraße, die den Rest nimmt, dann wird länger gesucht. Ergebnis
   * { reihe: [{ name, w }], rest }; ohne Platz eine leere Reihe.
   */
  function fuelle(L, { pflicht = [], eckA = false, eckE = false, genau = false } = {}) {
    const frei = L - pflicht.reduce((a, h) => a + h.w, 0);
    let best = null;
    for (let v = 0; v < (genau ? 150 : 30) && !(best && best.rest < 0.06 * best.reihe.length); v++) {
      const reihe = [];
      let w = 0;
      const passt = (h) => h && w + h.w <= frei;
      const erstes = nimm(eckA ? ecken : auswahl);
      if (passt(erstes)) {
        reihe.push(erstes);
        w += erstes.w;
        const letztes = eckE ? nimm(ecken) : null;
        const hinten = letztes && passt(letztes) ? letztes : null;
        if (hinten) w += hinten.w;
        for (;;) {
          const h = nimm(auswahl, reihe.at(-1));
          if (!passt(h)) break;
          reihe.push(h);
          w += h.w;
        }
        if (hinten) reihe.push(hinten);
      }
      // ein Tausch, der den Rest am besten füllt (an den Ecken nur gegen ein anderes Eckhaus)
      let rest = frei - w;
      let tausch = null;
      reihe.forEach((h, i) => {
        const list = (eckA && i === 0) || (eckE && i === reihe.length - 1) ? ecken : auswahl;
        for (const q of list) {
          if (q.neu !== h.neu) continue;
          const r = frei - w + h.w - q.w;
          if (r >= 0 && r < rest - 0.01 && q.name !== reihe[i - 1]?.name && q.name !== reihe[i + 1]?.name) {
            rest = r;
            tausch = [i, q];
          }
        }
      });
      if (tausch) reihe[tausch[0]] = tausch[1];
      if (!best || rest < best.rest) best = { reihe, rest };
    }
    return best;
  }

  /** Füllen Häuser dieser Stadt L Meter bis auf einen Rest, der nicht auffällt, davon n an einer Ecke? Lange Stücke immer. */
  const [anEcken, alle] = [ecken, auswahl].map((list) => [...new Set(list.map((h) => h.w))]);
  const gehtAuf = (L, n) => L >= 0 && (L < 1.2 || L > 48 || (n ? anEcken : alle).some((w) => gehtAuf(L - w, Math.max(0, n - 1))));

  // Farben wie überall (layout.js add): Putz in den Farben des Orts, Baustoffe in ihren Tönen; nie zwei gleiche nebeneinander
  const farbe = (name, info, vor) => {
    const putz = bild?.farben ?? prof.walls;
    const eigen = info.material || !putz.length || info.kind === 'city';
    const list = eigen ? info.tints : putz.map(anstrich);
    if (info.material && info.kind !== 'city') {
      const h = hashKey('Baustoff ' + name.slice(name.indexOf('@') + 1) + key);
      const drei = [0, 1, 2].map((i) => list[(h + i) % list.length]);
      const l = drei.filter((c) => c !== vor);
      return zieh(l.length ? l : drei);
    }
    const l = list.filter((c) => c !== vor);
    return zieh(l.length ? l : list);
  };

  /** Fuge zwischen den Häusern einer Reihe, in der rest Meter übrig sind: höchstens breit, sonst sähe man hindurch. */
  const fugeVon = (reihe, rest, breit = 0.3) => Math.min(breit, rest / Math.max(1, reihe.length - 1));

  /** Eine Reihe ab u bauen, die Front bei x, zwischen den Häusern je eine Fuge. */
  function* baue(reihe, fuge, { side, x = sx(side, lineD), u, eckA, eckE }) {
    let vor;
    for (let i = 0; i < reihe.length; i++) {
      yield;
      let { name } = reihe[i];
      if (name.endsWith('-gross') && eckhaus(reihe[i])) {
        // (die Wand, auf die man zufährt, ist rechts der Straße die rechte des Hauses, links die linke)
        if (i === 0 && eckA) name += side > 0 ? '-eckr' : '-eckl';
        else if (i === reihe.length - 1 && eckE) name += side > 0 ? '-eckl' : '-eckr';
      }
      const info = infoOf(name);
      const tint = farbe(name, info, vor);
      vor = tint;
      const roof = info.roofCol !== undefined && prof.roofs.length ? weighted(prof.roofs, zufall()) : undefined;
      add(name, x, 0, -(u + reihe[i].w / 2), toRoad(side), roof === undefined ? { tint } : { tint, roof });
      u += reihe[i].w + fuge;
    }
  }

  // die Reihen an den Plätzen [x0, x1, z0, z1]: In sie ragt kein Turm, der daneben an der Straße steht und tiefer ist als der Platz
  const platzwaende = [];
  function* zeile({ side, niedrig, ...o }) {
    const [x, u0, u1] = [o.x, o.u0, o.u1].map(glatt);
    const { reihe, rest } = niedrig ? reiheAlt(u1 - u0, niedrig) : fuelle(u1 - u0, { genau: true });
    const fuge = fugeVon(reihe, rest);
    // (was die Fugen nicht fassen, bleibt je zur Hälfte an beiden Enden)
    yield* baue(reihe, fuge, { side, x, u: u0 + (rest - fuge * (reihe.length - 1)) / 2 });
    const hinten = x + side * Math.max(0, ...reihe.map((h) => infoOf(h.name).d));
    platzwaende.push([Math.min(x, hinten), Math.max(x, hinten), -u1, -u0]);
  }

  /** Niedrige Häuser der Altstadt (altstadt() nennt immer wieder eins), Haus an Haus auf L Metern. */
  function reiheAlt(L, altstadt) {
    const reihe = [];
    let rest = L;
    for (let fehl = 0; fehl < 6;) {
      const name = altstadt();
      const { w } = infoOf(name);
      if (w > rest || name === reihe.at(-1)?.name) fehl++;
      else {
        reihe.push({ name, w });
        rest -= w;
      }
    }
    return { reihe, rest };
  }

  // --- Kleine Brunnenplätze -------------------------------------------------------------------------------------------
  /**
   * Wo sie liegen, links oder rechts, in jeder Stadt woanders (Eigentümer, 24.12.2026: „Ich genieße es richtig, wenn jede Stadt
   * anders aussieht“; bis dahin in 69 von 73 Großstädten der erste 312 m hinter dem Ortsanfang links). Sie liegen dort, wo man
   * fährt: vor dem Hauptplatz, in jeder zweiten Stadt einer dahinter; beginnt die Fahrt in der Stadt, alle dahinter (der
   * Hauptplatz ist dann vorn). breiten: Breite jedes Platzes, platz: die des Hauptplatzes, busy: was schon vergeben ist.
   * Ergebnis je Platz { side, u (Mitte) }, null, wo keiner mehr hinpasst. Jeder würfelt für sich und nimmt die erste freie
   * Stelle: Ist eine vergeben, bleiben die anderen, wo sie sind.
   */
  function plaetze({ breiten, platz, busy }) {
    const N = NEBENPLATZ;
    const belegt = busy.map((b) => ({ side: b.side, u0: glatt(b.u0), u1: glatt(b.u1) }));
    const start = uc < len / 2;
    const hinten = hashKey('Platz hinten ' + key) % (2 * breiten.length);
    return breiten.map((w, i) => {
      const wurf = k.rng(hashKey(`Platz ${i} ${key}${bild?.wurf ?? ''}`));
      const haupt = platz / 2 + N.haupt + w / 2;
      const [von, bis] = start || i === hinten ? [uc + haupt, len - N.ende - w / 2] : [RAND.vorn + BLOCK.kurz + N.davor + w / 2, uc - haupt];
      for (let v = 0; v < N.wuerfe; v++) {
        const side = wurf() < 0.5 ? -1 : 1;
        const u = Math.round(von + wurf() * (bis - von));
        // (davor das Pflaster, und auf beiden Seiten wenigstens ein kurzer Block bis zum nächsten)
        const [u0, u1] = [u - w / 2 - N.davor, u + w / 2];
        const eng = (b) => b.side === side && b.u1 > u0 - BLOCK.kurz && b.u0 < u1 + BLOCK.kurz;
        if (belegt.some((b) => eng(b) || Math.abs(b.brunnen - u) < N.mitte)) continue;
        belegt.push({ side, u0, u1, brunnen: u });
        return { side, u };
      }
      return null;
    });
  }

  // --- Beide Straßenseiten ------------------------------------------------------------------------------------------
  function* zeilen({ busy, gaps, views, skyBoxes, imBlick, altstadt, hafen }) {
    const alt = OHNE_ALTSTADT.has(looks[0][0]) ? [] : views.filter((v) => v.blick && !v.blick.skyline).flatMap((v) => [
      { side: v.side, u0: v.u0 - ALTSTADT.davor, u1: v.u0, alt: 'davor' }, { side: v.side, u0: v.u1, u1: v.u1 + ALTSTADT.dahinter, alt: 'dahinter' },
    ]);
    const bloecke = [];
    for (const side of [1, -1]) {
      // freie Strecken zwischen Plätzen, Sichtlücken, Fluss und Ladepark; die Altstadt trennt ab, ist aber selbst bebaut
      const belegt = busy.filter((b) => b.side === side).map((b) => ({ ...b, u0: glatt(b.u0), u1: glatt(b.u1) }));
      for (const a of alt.filter((b) => b.side === side)) belegt.push(...ohne(a, belegt));
      belegt.sort((a, b) => a.u0 - b.u0);
      const strecken = [];
      let u = RAND.vorn + zufall() * 2;
      for (const b of [...belegt, { u0: len - RAND.hinten, u1: Infinity, ende: true }]) {
        const bis = Math.min(b.u0, len - RAND.hinten);
        const vorige = strecken.at(-1);
        const anAlt = vorige?.alt && vorige.u1 === u;
        // (ein kurzes Stück neben der Altstadt gehört zu ihr: Für ein Stadthaus reichte es oft nicht, dann bliebe dort ein Loch)
        const kurz = bis > u && bis - u < BLOCK.kurz;
        if (kurz && b.alt) b.u0 = u;
        else if (kurz && anAlt) vorige.u1 = bis;
        else if (bis - u > 1) strecken.push({ u0: u, u1: bis, vorn: !vorige ? 'anfang' : anAlt ? 'alt' : 'frei', hinten: b.ende ? 'ende' : b.alt ? 'alt' : 'frei' });
        if (b.u1 <= u) continue;
        if (b.alt) strecken.push({ u0: Math.max(b.u0, u), u1: Math.min(b.u1, len - RAND.hinten), alt: b.alt });
        u = b.u1;
      }
      for (const s of strecken) {
        if (s.alt) {
          const { reihe, rest } = reiheAlt(s.u1 - s.u0, altstadt);
          const fuge = fugeVon(reihe, rest);
          // (was übrig bleibt, macht die Sichtlücke breiter: Dahinter stehen die Häuser an dem, was folgt, Block oder Platz)
          const luft = s.alt === 'dahinter' ? rest - fuge * (reihe.length - 1) : 0;
          if (reihe.length) yield* baue(reihe, fuge, { side, u: s.u0 + luft });
          continue;
        }
        const L = s.u1 - s.u0;
        const n = Math.max(1, Math.round((L + BLOCK.quer) / (blockLang + BLOCK.quer)));
        const lang = (L - (n - 1) * BLOCK.quer) / n;
        let a = s.u0;
        for (let i = 0; i < n; i++) {
          const letzter = i === n - 1;
          const e = letzter ? s.u1 : s.u0 + i * (lang + BLOCK.quer) + lang + (zufall() - 0.5) * 2 * BLOCK.streu;
          // Eckhaus am Anfang (darauf fährt man zu) und vor Plätzen, an der Querstraße dahinter jedes zweite Mal
          const b = { side, u0: a, u1: e, eckA: i > 0 || s.vorn !== 'alt', anfang: !i && s.vorn === 'anfang', eckE: letzter ? s.hinten === 'frei' : zufall() < 0.5, pflicht: [], quer: null, nach: null };
          if (i) bloecke.at(-1).nach = b;
          if (!letzter) gaps.push(b.quer = { side, u: e, breit: BLOCK.quer, stummel: true });
          bloecke.push(b);
          a = e + BLOCK.quer;
        }
      }
    }
    const mitte = (b) => (b.u0 + b.u1) / 2;
    const lang = (b) => b.u1 - b.u0 - b.pflicht.reduce((s, h) => s + h.w, 0);
    // Passt ein Haus der Breite w noch in den Block, und gehen daneben Häuser auf? (an einer Querstraße rückt sie an das letzte
    // heran, vor einem Platz bliebe der Rest ein Loch)
    const passt = (b, w) => (b.quer && lang(b) - w > 11) || gehtAuf(lang(b) - w, b.eckA + b.eckE);

    // Hochhäuser: von der Mitte der Stadt nach außen, je Block erst eins, dann ein zweites; wo sie laut Liste vor der Stadt
    // stehen, nur an den beiden Enden des Orts
    const { zahl, art, aussen } = hochhaeuserIn(place.key);
    const wert = new Map(bloecke.map((b) => [b, Math.abs(mitte(b) - uc) / len + zufall() * 0.18]));
    const folge = bloecke.filter((b) => !aussen || Math.abs(mitte(b) - uc) > 0.26 * len).sort((p, q) => (aussen ? -1 : 1) * (wert.get(p) - wert.get(q)));
    const typ0 = hashKey('Hochhaus ' + key);
    const tuerme = Array.from({ length: zahl }, (_, i) => art[(typ0 + i) % art.length]);
    // steht ein Turm der Tiefe d bei u … u + w frei: nicht in einem Wahrzeichen oder einer Platzwand und nicht im Blick auf jenes?
    const steht = (side, name, u) => {
      const [w, d] = HOCHHAUS_MASSE[name];
      const b = kasten(side, lineD, lineD + d, u, u + w);
      return ![...skyBoxes, ...platzwaende].some((q) => touches(q, b)) && !imBlick(side, b);
    };
    const setzbar = (b, name) => {
      // irgendwo in diesem Block (alle 4 m geprüft)
      const w = HOCHHAUS_MASSE[name][0];
      for (let u = b.u0; u + w <= b.u1; u += 4) if (steht(b.side, name, u)) return true;
      return false;
    };
    for (let runde = 1; runde <= BLOCK.tuerme && tuerme.length; runde++) {
      for (const b of folge) {
        yield;
        if (!tuerme.length) break;
        // (nicht zweimal derselbe im Block oder gegenüber)
        const nah = new Set(bloecke.filter((q) => Math.abs(mitte(q) - mitte(b)) < 130).flatMap((q) => q.pflicht.map((h) => h.name)));
        let i = tuerme.findIndex((t) => !nah.has(t) && setzbar(b, t));
        if (i < 0) i = tuerme.findIndex((t) => setzbar(b, t));
        if (i < 0) continue;
        const w = HOCHHAUS_MASSE[tuerme[i]][0];
        if (!passt(b, w)) continue;
        b.pflicht.push({ name: tuerme.splice(i, 1)[0], w, turm: true });
      }
    }
    // Hotel, Kino und Kaufhaus gehören in jede Großstadt, auch wegen ihrer Schilder: nahe der Mitte, je Block höchstens eins
    const haus = (name) => ({ name, w: NEUBAU[name] });
    const besonders = [zieh(['hotel@modern-gross', 'hotel@neubau-gross']), 'cinema@kino-gross', zieh(['deptStore@modern-gross', 'deptStore@neubau-gross']), zieh(['hotel@modern-gross', 'hotel@neubau-gross'])].map(haus);
    for (const b of [...bloecke].sort((p, q) => wert.get(p) - wert.get(q))) {
      if (!besonders.length) break;
      if (lang(b) > besonders[0].w + 36 && passt(b, besonders[0].w)) b.pflicht.push(besonders.shift());
    }
    // Jeden der elf Läden gibt es in jeder Stadt mindestens einmal, wie selten ihr Haus dort auch ist (der Mitleidskauf und die
    // Insider an den Schildern brauchen sie): reihum je Block einer
    const laeden = mische(NAMEN);
    for (let runde = 0; runde < 3 && laeden.length; runde++) for (const b of mische(bloecke)) {
      if (!laeden.length) break;
      const look = weighted(looks, zufall());
      const w = BREITE[look][NAMEN.indexOf(laeden.at(-1))];
      if (lang(b) > w + 14 && passt(b, w)) b.pflicht.push({ name: `${laeden.pop()}@${look}-gross`, w });
    }
    // Hafenstädte: Speicher in den Blöcken am Ortsrand
    if (hafen) for (const b of [...bloecke].sort((p, q) => Math.abs(mitte(q) - uc) - Math.abs(mitte(p) - uc)).slice(0, 6)) {
      yield;
      const name = zieh(hafen);
      const { w } = infoOf(name);
      if (lang(b) > w + 30 && passt(b, w)) b.pflicht.push({ name, w });
    }

    for (const [nr, b] of bloecke.entries()) {
      yield;
      // Reihenfolge würfeln, bis jeder Turm frei steht; geht es auch mit anderen Nachbarn nicht, zieht der letzte in einen Block
      // weiter
      for (let versuch = 1; ; versuch++) {
        const { reihe, rest } = fuelle(b.u1 - b.u0, { ...b, genau: !b.quer });
        const n = reihe.length + b.pflicht.length;
        const fuge = Math.min(b.quer ? 0.1 : 0.3, rest / Math.max(1, n - 1));
        // (was am Ende übrig ist, rückt die Querstraße heran: Der Block dahinter beginnt früher. Ohne sie fängt der Ort dafür
        // später an)
        const u0 = b.u0 + (b.anfang && !b.quer ? rest - fuge * (n - 1) : 0);
        let gut = null;
        for (let v = 0; v < 24 && !gut; v++) {
          const r = einsortiert(reihe, b.pflicht);
          // (nie zweimal dasselbe Haus nebeneinander, solange es anders geht)
          if ((v > 15 || r.every((h, i) => h.name !== r[i - 1]?.name)) && frei(b.side, r, fuge, u0)) gut = r;
        }
        if (gut) {
          yield* baue(gut, fuge, { ...b, u: u0 });
          if (b.quer) b.nach.u0 = (b.quer.u = b.u0 + gut.reduce((a, h) => a + h.w, 0) + fuge * (n - 1)) + BLOCK.quer;
          break;
        }
        if (versuch % 4) continue;
        const [turm] = b.pflicht.splice(b.pflicht.findLastIndex((h) => h.turm), 1);
        bloecke.find((q, j) => j > nr && lang(q) > turm.w + 11 && setzbar(q, turm.name))?.pflicht.push(turm);
      }
    }

    /** Die festen Häuser irgendwo zwischen die anderen; die Eckhäuser bleiben an ihren Enden, ein Turm darf auch an die Ecke. */
    function einsortiert(reihe, pflicht) {
      const r = [...reihe];
      for (const h of mische(pflicht)) {
        const von = h.turm || !r.length ? 0 : 1;
        r.splice(von + Math.floor(zufall() * (r.length + 1 - 2 * von)), 0, h);
      }
      return r;
    }
    /** Steht jeder Turm der Reihe, die bei u anfängt, frei (steht)? */
    function frei(side, reihe, fuge, u) {
      return reihe.every((h) => {
        const ok = !h.turm || steht(side, h.name, u);
        u += h.w + fuge;
        return ok;
      });
    }
  }

  // --- Alleebäume ---------------------------------------------------------------------------------------------------
  /**
   * Die Allee der Stadt (grossstadt-bild.js baum): auf beiden Seiten am Bordstein in ihrem Abstand ein Baum, zwischen den
   * parkenden Wagen und Laternen. items: was schon steht; leer(side, u): dort steht keiner; views: die Blicke auf Wahrzeichen;
   * ketten: [u], hier hängen im Advent Lichterketten (weihnachtsmarkt-plan.js kettenStellen).
   */
  function* allee({ items, aabb, leer, views, gaps, top, ketten = [] }) {
    if (!bild?.baum) return;
    const { arten, abstand } = bild.baum;
    for (const side of [1, -1]) {
      const x = sx(side, ALLEE.d);
      const steht = []; // [von, bis]: hier ist am Bordstein kein Platz
      const baeume = [];
      for (const it of items) {
        const info = infoOf(it.name);
        if (info.kind === 'ground' || Math.abs(it.x - x) > 9) continue;
        if (info.kind === 'tree') {
          if (Math.abs(it.x - x) < 3) baeume.push(-it.z);
          continue;
        }
        const b = aabb(it.fp.thin ?? it.fp);
        if (info.kind === 'lamp' && Math.abs(it.x - x) < 3) steht.push([-it.z - ALLEE.lampe, -it.z + ALLEE.lampe]);
        else if (b[1] > x - ALLEE.stamm && b[0] < x + ALLEE.stamm) steht.push([-b[3] - ALLEE.stamm, -b[2] + ALLEE.stamm]);
      }
      for (const g of gaps) if (g.side === side) steht.push([g.u - ALLEE.ecke, g.u + g.breit + ALLEE.ecke]);
      for (const v of views) if (v.side === side) steht.push([v.u0 - ALLEE.blick, v.u1 + 3]);
      for (const u of ketten) steht.push([u - ALLEE.kette, u + ALLEE.kette]);
      yield;
      for (let u = 20 + zufall() * abstand; u < len - 14; u += abstand) {
        // der nächste freie Platz um die Stelle, die in der Reihe an der Reihe ist
        for (let v = 0; v * 0.35 < abstand * 0.42; v++) {
          const p = u + (v % 2 ? 1 : -1) * Math.ceil(v / 2) * 0.7;
          if (leer(side, p) || steht.some(([a, b]) => p > a && p < b) || baeume.some((q) => Math.abs(q - p) < Math.max(4.4, abstand * 0.6))) continue;
          baeume.push(p);
          add(zieh(arten), x, top, -p, zufall() * 6.28);
          break;
        }
        yield;
      }
    }
  }

  return { zeile, zeilen, plaetze, allee, mitAllee: !!bild?.baum };
}
