// Stadt-Baukasten, Teil Flussufer: was an Main, Rhein und Elbe links und rechts der Straßenbrücke steht (Eigentümer,
// 24.12.2026: „Frankfurt am Main und andere Großstädte müssen mehr nach Großstadt aussehen“). Die Häuserzeilen und die Reihen
// dahinter reichen nur 80 bis 95 m neben die Straße. Von der Brücke aus sah man deshalb einen schmalen Streifen Stadt und
// daneben Wiese. Jetzt läuft am jenseitigen Ufer eine geschlossene Front bis 330 m zu beiden Seiten, diesseits bis 190 m
// (dorthin schaut man nur zur Seite und im Spiegel). Die Häuser: uferhaus.js.
//
// Rein rechnerisch, wie layout.js: derselbe Ort bekommt immer denselben Plan (eigener Zufall). Gerechnet wird in
// Flusskoordinaten (map/rivers.js): X längs des Flusses (rechts der Straße +), D quer (jenseits +).
import { hashKey } from './ortsprofil.js';
import { riverAt, riverCross } from '../../map/rivers.js';

const SCHIEFER = [0x4f555c, 0x59626c, 0x474c53];
/**
 * Je Stadt die Fronten. sg: Ufer (1 jenseits, −1 diesseits) · dir: Seite der Straße (1 rechts, −1 links) · von, bis: Meter
 * neben der Straßenachse (ohne von: gleich am Gehweg) · hinter: so weit hinter der Wasserkante stehen die Häuser ·
 * strasse: dort beginnt die Uferstraße (Fahrbahn, dahinter der Gehweg bis an die Häuser) · platz: [von, bis] gepflastert ·
 * bau: Häuser der Reihe nach, sonst die der Stadt. Wo ein Wahrzeichen am Ufer steht (Eiserner Steg, Rampen der
 * Hohenzollernbrücke, Containerbrücken, Hafen), weicht die Front dahinter zurück.
 * turm: [Baustein, X, hinter] Kirche hinter der ersten Reihe, hoch: Hochhäuser weiter hinten [[Baustein, X, hinter], …].
 */
export const UFER = {
  'Frankfurt am Main': {
    bau: ['uferMain1', 'uferMain4', 'uferMain2', 'uferMain5', 'uferMain3', 'uferMain2', 'uferMain4', 'uferMain1', 'uferMain3'],
    dach: SCHIEFER,
    lang: [52, 74],
    fronten: [
      { sg: 1, dir: 1, bis: 330, strasse: 10, hinter: 16.9 },
      { sg: 1, dir: -1, bis: 330, strasse: 13, hinter: 19.9, platz: [10, 13] },
      { sg: -1, dir: 1, bis: 190, strasse: 10, hinter: 16.9 },
      { sg: -1, dir: -1, bis: 190, strasse: 13, hinter: 19.9, platz: [10, 13] },
    ],
    turm: ['uferDomturm', -74, 58],
    hoch: [['hochBank', -212, 128], ['hochSchraeg', -258, 92], ['hochZwilling', -306, 150], ['hochNadel', -178, 176], ['hochStahl', 196, 142]],
  },
  Köln: {
    bau: ['uferRhein1', 'uferRhein3', 'uferRhein2', 'uferRhein6', 'uferRhein1', 'uferRhein5', 'uferRhein4', 'uferRhein2', 'uferRhein6', 'uferRhein3'],
    dach: [0x4f555c, 0x6b4a3e, 0x59626c, 0x7a4e3c],
    lang: [44, 62],
    fronten: [
      { sg: 1, dir: 1, bis: 330, hinter: 26, platz: [21, 26] },
      { sg: 1, dir: -1, bis: 112, hinter: 46, platz: [39.76, 46] },
      { sg: 1, dir: -1, von: 126, bis: 330, hinter: 26, platz: [21, 26] },
      { sg: -1, dir: 1, bis: 190, hinter: 24, platz: [20, 24], bau: ['zeileSattel4', 'zeileWalm4', 'zeileFlach4'] },
      { sg: -1, dir: -1, bis: 112, hinter: 46, platz: [39.76, 46], bau: ['zeileSattel4', 'zeileFlach4'] },
      { sg: -1, dir: -1, von: 126, bis: 190, hinter: 24, platz: [20, 24], bau: ['zeileWalm4'] },
    ],
    turm: ['uferMartin', 92, 62],
  },
  Hamburg: {
    bau: ['uferElbe1', 'uferElbe4', 'uferElbe3', 'uferElbe2', 'uferElbe5', 'uferElbe4', 'uferElbe1', 'uferElbe3', 'uferElbe4'],
    dach: [0x86ac9e, 0x7fa396, 0x59626c],
    lang: [60, 84],
    fronten: [
      { sg: 1, dir: 1, bis: 242, hinter: 66, platz: [58, 66], bau: ['uferElbe1', 'uferElbe3', 'uferElbe2', 'uferElbe5'] },
      { sg: 1, dir: 1, von: 252, bis: 330, strasse: 10, hinter: 16.9 },
      { sg: 1, dir: -1, bis: 118, hinter: 66, platz: [62, 66], bau: ['uferElbe2', 'uferElbe1', 'uferElbe3'] },
      { sg: 1, dir: -1, von: 130, bis: 330, strasse: 10, hinter: 16.9 },
      { sg: -1, dir: 1, bis: 190, strasse: 10, hinter: 16.9 },
      { sg: -1, dir: -1, bis: 190, strasse: 10, hinter: 16.9 },
    ],
  },
};
const FAHRBAHN = 4.5; // so breit ist die Fahrbahn einer Uferstraße
/**
 * Die Uferstraßen, die auf der Seite dir (1 rechts, −1 links) in die Straße münden: je { sg: Ufer, von, bis: ihre Fahrbahn,
 * hinter: ab hier stehen Häuser }, in Metern hinter der Wasserkante. So weit rückt die Häuserzeile der Stadt vom Fluss ab
 * (layout.js), ihr Eckhaus stünde sonst auf der Uferstraße.
 */
export const uferstrassen = (key, dir) => (UFER[key]?.fronten ?? []).filter((f) => f.strasse && f.dir === dir && !f.von)
  .map((f) => ({ sg: f.sg, von: f.strasse, bis: f.strasse + FAHRBAHN, hinter: f.hinter }));
const LUECKE = [9.5, 12]; // Querstraße zwischen zwei Blöcken
const DAHINTER = ['hinterHoch1', 'hinterHoch2', 'hinterBlock']; // schließt die Querstraße ab
const HINTEN = 17; // so weit hinter der Rückseite des Blocks
const HOF = 14; // so tief ist gepflastert, wo in der Front kein Haus steht
const UFERWEG = 7.4; // Baumreihe auf dem Uferweg (layout.js RIVERSIDE)
const WAGEN = ['carCompact', 'carEstate', 'carSedan', 'carSmall', 'carVan', 'carSedan'];

/**
 * Plant die Fronten an beiden Ufern. opts: river · key (der Stadt) · hw: halbe Breite der Straße samt Gehwegen · infoOf ·
 * rng · touches · kasten(it): achsparalleler Kasten eines Stücks · setze(name, x, y, z, ry, o): legt ein Stück in den Plan ·
 * weg(it): nimmt es wieder heraus · steht: Kästen dessen, was dort schon steht · zeile: Kästen der Häuserzeile an der Straße ·
 * frei(it, kasten): dürfte es dort stehen? ·
 * baum(rnd): Name eines Straßenbaums · ab: ab dieser Entfernung (m) stehen auf dem Uferweg noch keine Bäume · riverside:
 * Flächen, die der Flussbau pflastert (river.js buildRiver). Ergebnis: die Häuser.
 */
export function* planUfer({ river, key, hw, infoOf, rng, touches, kasten, setze, weg, steht, zeile, frei, baum, ab, riverside }) {
  const plan = UFER[key];
  const haeuser = [];
  if (!plan) return haeuser;
  const rnd = rng(hashKey('Ufer ' + key));
  const span = ([a, b]) => a + rnd() * (b - a);
  // X der Linie, die seitlich lx neben der Straßenmitte läuft, an der Lage D quer zum Fluss
  const xVon = (lx, D) => (lx + D * river.sin) / river.cos;
  const stehen = [...steht];
  // (wo der Ortsplan am Ufer schon einen Baum hat, wächst daneben kein zweiter: In Hamburg stand einer 25 cm neben dem anderen)
  const pflanze = (px, y, pu) => {
    const [name, dreh] = [baum(rnd), rnd() * 6.28];
    if (steht.some((b) => Math.hypot((b[0] + b[1]) / 2 - px, (b[2] + b[3]) / 2 + pu) < 3)) return;
    setze(name, px, y, -pu, dreh, { fern: true, tiefe: true });
  };
  const neben = new Map(); // Baustein → zuletzt verwendete Farbe
  /** Ein Haus mit der Mitte seiner Vorderkante bei X, die Schauseite zum Wasser, tief Meter hinter der Wasserkante. */
  const haus = (name, sg, X, tief, o = {}) => {
    const info = infoOf(name);
    const [x, u] = riverAt(river, X, sg * (river.half + tief));
    const tints = info.tints ?? [0xffffff];
    const k = (neben.get(name) ?? Math.floor(rnd() * tints.length)) + 1;
    const it = setze(name, x, 0, -u, river.ang + (sg < 0 ? Math.PI : 0), {
      tint: tints[k % tints.length], roof: plan.dach[Math.floor(rnd() * plan.dach.length)], fern: true, tiefe: true, ufer: true, ...o,
    });
    const b = kasten(it);
    if (stehen.some((q) => touches(q, b)) || !frei(it, b)) {
      weg(it);
      return null;
    }
    neben.set(name, k);
    haeuser.push(it);
    return it;
  };

  /** So weit hinter der Wasserkante steht am Ufer sg auf der Seite dir das Eckhaus der Straße, an der fernen Kante seiner Wand. */
  const eckhaus = ({ sg, dir }) => {
    const waende = zeile.filter((b) => (b[0] + b[1] > 2 * river.x) === dir > 0)
      .map((b) => [b[0], b[1]].map((x) => sg * riverCross(river, x, -b[sg > 0 ? 3 : 2]) - river.half)).filter((t) => Math.min(...t) > 0);
    return waende.length ? Math.max(...waende.reduce((p, t) => (Math.min(...t) < Math.min(...p) ? t : p))) : 0;
  };

  // --- Kirchen und Hochhäuser zuerst: Ihr Platz steht fest, die Häuser weichen aus -----------------------------------
  for (const [name, X, tief] of [plan.turm, ...(plan.hoch ?? [])].filter(Boolean)) {
    const it = haus(name, 1, X, tief);
    if (it) stehen.push(kasten(it));
  }

  // --- Fronten --------------------------------------------------------------------------------------------------------
  for (const f of plan.fronten) {
    const D = f.sg * (river.half + f.hinter);
    const bau = f.bau ?? plan.bau;
    let k = Math.floor(rnd() * bau.length);
    // (die Ecke am Gehweg: das Haus steht schräg zur Straße, gemessen vorn und hinten)
    const ecke = Math.max(...[D, D + f.sg * 16].map((d) => f.dir * xVon(f.dir * (hw + 0.8), d)));
    let s = f.von ?? ecke;
    let ende = s; // so weit reicht das letzte Haus
    let block = [];
    let rest = span(plan.lang);
    // Dahinter ist gepflastert, wo kein Haus steht; an den Gehweg der Uferstraße schließt es auf seiner Höhe an
    const an = f.hinter + (f.strasse ? 0.3 : 0);
    const hof = f.strasse ? { gehweg: true } : {};
    const flaeche = (o) => riverside.aprons.push({ lx: f.dir * hw, D0: f.sg * (river.half + an), ...o });
    /**
     * Pflaster in der Lücke vor dem Haus bei s ({ w, d }: seine Maße). Die erste beginnt am Gehweg der Straße und reicht bis an die
     * Wand ihres Eckhauses: Es steht gerade, die Front schräg, in Hamburg liegt es hinter der Front.
     */
    const luecke = ({ w, d }) => {
      const erste = ende === ecke && !f.von;
      const wand = erste ? eckhaus(f) : 0;
      const dahinter = wand > f.hinter + d;
      if (s - ende < 0.5 && !dahinter) return;
      flaeche({ X: f.dir * (dahinter ? s + w : s), D1: f.sg * (river.half + Math.max(an + HOF, wand)), ...(erste ? {} : { X0: f.dir * ende }), ...hof });
    };
    /** Der Block ist zu Ende: Die beiden äußeren Häuser bekommen Fenster an den Seiten. */
    const zu = () => {
      for (const it of [block[0], block.at(-1)]) if (it && !it.name.endsWith('-frei') && it.name.startsWith('ufer')) it.name += '-frei';
      stehen.push(...block.map(kasten));
      block = [];
      rest = span(plan.lang);
    };
    while (s < f.bis) {
      yield;
      const name = bau[k % bau.length];
      const { w, d } = infoOf(name);
      const it = haus(name, f.sg, f.dir * (s + w / 2), f.hinter + (name.startsWith('ufer') ? rnd() * 0.3 : 0));
      if (!it) {
        if (block.length) zu();
        s += 1;
        continue;
      }
      k++;
      luecke({ w, d });
      block.push(it);
      s += w + 0.02;
      ende = s;
      rest -= w;
      if (rest > 0) continue;
      zu();
      // Querstraße, an ihrem Ende steht ein Haus der nächsten Reihe
      const q = span(LUECKE);
      haus(DAHINTER[Math.floor(rnd() * DAHINTER.length)], f.sg, f.dir * (s + q / 2), f.hinter + d + HINTEN, { roof: undefined });
      flaeche({ X0: f.dir * s, X: f.dir * (s + q), D1: f.sg * (river.half + f.hinter + d + HINTEN), asphalt: true });
      s += q;
      ende = s;
    }
    zu();
    // (das letzte Haus reicht über bis hinaus)
    ende = Math.max(f.bis, s);
    // Pflaster und Uferstraße, schräg am Gehweg der Straße abgeschnitten. Liegt dort schon ein Streifen Pflaster (an den
    // Rampen des Eisernen Stegs), läuft er nur weiter
    const boden = (von, bis, o) => {
      const [X, D0, D1] = [f.dir * (ende + 4), f.sg * (river.half + von), f.sg * (river.half + bis)];
      const da = riverside.aprons.find((a) => a.lx * f.dir > 0 && !a.strasse && Math.abs(a.D0 - D0) + Math.abs(a.D1 - D1) < 0.1);
      if (da) da.X = X;
      else riverside.aprons.push({ lx: f.dir * hw, X, D0, D1, ...(f.von ? { X0: f.dir * (f.von - 6) } : {}), ...o });
    };
    if (f.platz) boden(...f.platz, {});
    if (f.strasse) boden(f.strasse, f.hinter + 0.3, { strasse: FAHRBAHN });
    // Wagen am Straßenrand, die ersten 110 m
    const ab0 = Math.max(ecke, f.von ?? 0);
    if (f.strasse) for (let x = ab0 + 14 + rnd() * 8; x < Math.min(ende - 6, ab0 + 110); x += 9 + rnd() * 26) {
      const name = WAGEN[Math.floor(rnd() * WAGEN.length)];
      const { tints } = infoOf(name);
      const [px, pu] = riverAt(river, f.dir * x, f.sg * (river.half + f.strasse + 3.35));
      setze(name, px, 0.03, -pu, river.ang + (rnd() < 0.5 ? 1 : -1) * Math.PI / 2, { tint: tints[Math.floor(rnd() * tints.length)], fern: true, tiefe: true });
    }
    // Bäume auf dem Uferweg, wo der Ortsplan keine mehr setzt; am Ende der Front ein Gehölz
    if (f.hinter < 40) for (let x = Math.max(ab, f.von ?? 0); x < ende; x += 16) {
      yield;
      const [px, pu] = riverAt(river, f.dir * x, f.sg * (river.half + UFERWEG));
      pflanze(px, 0.03, pu);
    }
    if (f.bis >= 190 && f.hinter < 40) for (let i = 0; i < 7; i++) {
      const [px, pu] = riverAt(river, f.dir * (ende + 9 + i * 6 + rnd() * 3), f.sg * (river.half + UFERWEG + 3 + rnd() * 22));
      pflanze(px, 0, pu);
    }
  }
  return haeuser;
}
