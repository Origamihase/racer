// Blick vom Fahrer zur Parklücke. Gedrehte Grundrisse samt Höhe, in den Koordinaten
// des Ortsplans. Die Messung kennt keine fahrenden Wagen und keine Kameraschwenks.
import { LOKALE } from '../../src/world/kit/platzladen-plan.js';

export function treffer(von, bis, fp, unten, oben) {
  const c = Math.cos(fp.ang), s = Math.sin(fp.ang);
  const x = von[0] - fp.cx, z = von[2] - fp.cz;
  const dx = bis[0] - von[0], dz = bis[2] - von[2];
  let ein = 0, aus = 1;
  function achse(a, d, min, max) {
    if (Math.abs(d) < 1e-10) return a >= min && a <= max;
    const t = (min - a) / d, u = (max - a) / d;
    ein = Math.max(ein, Math.min(t, u));
    aus = Math.min(aus, Math.max(t, u));
    return ein <= aus;
  }
  if (!achse(von[1], bis[1] - von[1], unten, oben)) return Infinity;
  if (!achse(x * c - z * s, dx * c - dz * s, -fp.hw, fp.hw)) return Infinity;
  if (!achse(x * s + z * c, dx * s + dz * c, -fp.hd, fp.hd)) return Infinity;
  return ein;
}

// Maße der Tafeln und der vier Dachzeichen in kit/weihnachtsmarkt.js.
// Mitte und halbe Abstände für ein Raster von 3 × 3 Punkten innerhalb der Schauseite.
const ZEICHEN = {
  xmasGluehwein: [3.86, 0.3, 0.26, 0.34],
  xmasMandeln: [4.1, 0.15, 0.2, 0.18],
  xmasLebkuchen: [3.82, 0.35, 0.26, 1.65],
  xmasSterne: [4.41, 0.26, 0.26, 1.6],
};

function raster(it, [y, dx, dy, z, mitte = 0]) {
  const c = Math.cos(it.ry), s = Math.sin(it.ry);
  const punkte = [];
  for (const x of [mitte - dx, mitte, mitte + dx]) for (const h of [-dy, 0, dy]) {
    punkte.push([it.x + x * c + z * s, it.y + y + h, it.z - x * s + z * c]);
  }
  return { it, punkte };
}

export function tafeln(plan) {
  const { bucht, huetten, schild } = plan.markt;
  function finde(p) {
    return p && plan.items.find((it) => it.name === p.name && it.x === p.x && it.z === p.z);
  }
  const schilder = plan.markt.laden ? [LOKALE[plan.markt.laden]?.schild ?? 'platzParken'] : ['xmasParken', 'xmasParkenPortugal', 'xmasParkenPolen', ...Object.values(LOKALE).map((l) => l.schild)];
  const parken = schilder.map((name) => finde({ ...bucht.schild, name })).find(Boolean);
  const p = parken ? raster(parken, [parken.name === 'platzParkenEd' ? 3.44 : 3.28, 0.32, 0.32, 0.05]) : null;
  const dach = finde(huetten[0]);
  if (plan.markt.laden) {
    const masse = ladenTafeln.get(dach.name);
    return {
      parken: p,
      tafel: raster(dach, masse.tafel),
      dach: raster(dach, masse.dach),
    };
  }
  const tafel = finde(schild);
  // (Mitte und halber Abstand der Zeilen: „WEIHNACHTSMARKT“ hat eine, Gifhorn drei, der Markt in Polen zwei)
  const [mitte, zeile] = { xmasSchildGifhorn: [5.97, 0.72], xmasSchildPolen: [5.76, 0.55] }[tafel?.name] ?? [5.85, 0.23];
  return {
    parken: p,
    tafel: tafel && raster(tafel, [mitte, tafel.fp.hw * 0.8, zeile, 0.068]),
    // (auf dem Markt in Speyer ist der Stand mit den Glückskeksen die erste Hütte)
    dach: raster(dach, ladenTafeln.get(dach.name)?.dach ?? ZEICHEN[dach.name.replace(/Warm$/, '')]),
  };
}

export function koerper(plan, info) {
  return plan.items.map((it) => {
    const { name, fp, y } = it;
    const art = info(name).kind;
    // Ein Lichterbogen ist kein Brett bis zum Asphalt. Seine beiden Masten stehen im Plan.
    const boden = name === 'xmasBogen' ? 4.7 : /^xmasSchild(Gifhorn|Polen)$/.test(name) ? 4.9 : name.startsWith('xmasSchild') ? 5.3 : 0;
    return { it, fp: art === 'lamp' ? fp.thin ?? fp : fp, unten: y + boden, oben: y + fp.h };
  });
}

// Nur den ersten Treffer je Strahl zählen. Damit bleibt jeder fehlende Punkt zuzuordnen.
export function messe(auge, ziel, dinge) {
  const davor = new Map();
  let frei = 0;
  for (const p of ziel.punkte) {
    let vorn = 1, warum = null;
    if (p[2] >= auge[2]) warum = 'schon vorbei';
    else for (const ding of dinge) {
      if (ding.it === ziel.it || ding.oben < auge[1] || ding.unten > p[1]) continue;
      const t = treffer(auge, p, ding.fp, ding.unten, ding.oben);
      if (t < vorn) {
        vorn = t;
        warum = ding.it.name;
      }
    }
    if (!warum) frei++;
    else davor.set(warum, (davor.get(warum) ?? 0) + 1);
  }
  return { frei, davor: [...davor].map(([n, zahl]) => n + ' × ' + zahl).join(', ') };
}

// Für jede Ladenart messen wir die echte Geometrie des Dachzeichens. Sie steht mal
// am Giebel und mal auf dem Dach. Das Einkaufslogo und die Tafel haben eigene Maße.
const ladenTafeln = new Map();
export async function messeLaeden() {
  const { Bau, atlasAspect } = await import('../../src/world/kit/citycore.js');
  const { ARTEN, TAFEL } = await import('../../src/world/kit/platzladen-waren.js');
  const { platzladen } = await import('../../src/world/kit/platzladen.js');
  // Ed Debbie’s in Chicago: Dort ist das Dachzeichen die hohe rote Fahne, die Tafel der Name auf der Blende
  const { ED } = await import('../../src/world/kit/eddebevics.js');
  const { x, z, w, y0, y1, dick } = ED.fahne;
  ladenTafeln.set('platzEdDebevics', {
    tafel: [(ED.band + ED.dach) / 2, ED.w * 0.3, 0.3, ED.d / 2 + 0.1],
    dach: [(y0 + y1) / 2, w * 0.35, (y1 - y0) * 0.35, z + dick / 2, x],
  });
  // San Francisco: WATER MASSAGE auf der Blende ist beides
  const { MASSAGE } = await import('../../src/world/kit/wassermassage.js');
  const blende = [MASSAGE.h + 0.22, 2.05, 0.1, MASSAGE.d / 2 + 0.1];
  ladenTafeln.set('platzMassage', { tafel: blende, dach: blende });
  // Königsbrunn: ebenso SUPERMARKT
  const { KASSE } = await import('../../src/world/kit/kasse.js');
  const name = [KASSE.h + 0.33, 1.9, 0.18, KASSE.d / 2 + 0.05];
  ladenTafeln.set('platzKasse', { tafel: name, dach: name });
  // Leuna: ebenso BÄLLEBAD
  const { BAD } = await import('../../src/world/kit/baellebad.js');
  const bunt = [BAD.h + 0.32, 1.9, 0.18, BAD.d / 2 + 0.05];
  ladenTafeln.set('platzBaellebad', { tafel: bunt, dach: bunt });
  // München: ebenso KATZENCAFÉ
  const { CAFE } = await import('../../src/world/kit/katzencafe.js');
  const katze = [CAFE.h + 0.31, 1.8, 0.17, CAFE.d / 2 + 0.05];
  ladenTafeln.set('platzKatzencafe', { tafel: katze, dach: katze });
  // Fort Worth: BULL RIDING über dem Tor
  const { RING } = await import('../../src/world/kit/bullenring.js');
  const tor = [RING.h + 0.34, 2.0, 0.17, RING.d / 2 - 0.02];
  ladenTafeln.set('platzBullenring', { tafel: tor, dach: tor });
  // Warstein: BALLONFAHRT auf dem Schild hinten auf der Wiese
  const { SCHILD } = await import('../../src/world/kit/ballon.js');
  const fahrt = [SCHILD.y + SCHILD.h / 2, SCHILD.w / 2 - 0.2, 0.14, SCHILD.z + 0.12, SCHILD.x];
  ladenTafeln.set('platzBallon', { tafel: fahrt, dach: fahrt });
  // Speyer: GLÜCKSKEKSE auf dem roten Schild über der Theke
  const { SCHILD: ROT } = await import('../../src/world/kit/kekse.js');
  const kekse = [ROT.y + ROT.h / 2, ROT.w / 2 - 0.2, 0.14, ROT.z + 0.1, ROT.x];
  ladenTafeln.set('platzKekse', { tafel: kekse, dach: kekse });
  platzladen((name, typ, bauen, opt) => {
    if (/^platz(Parken|EdDebevics|Massage|Kasse|Baellebad|Katzencafe|Bullenring|Ballon|Kekse)/.test(name)) return;
    const art = ARTEN[name.slice(5, name.indexOf('@'))];
    const b = new Bau();
    const [w, h] = art.schild ? [art.schild[1], art.schild[1] / atlasAspect(art.schild[0])] : [TAFEL.w, 0.42];
    const tafel = [2.54 + h / 2, w * 0.4, h * 0.35, opt.shift + 0.1];
    // Nur die neuen Ecken des Zeichens messen, so gehört der Dachfirst nie dazu.
    const teile = [b.T, b.F, b.G, b.L, b.R];
    const zeichne = art.zeichen;
    let von;
    try {
      art.zeichen = function (bau) {
        von = teile.map((teil) => teil.ecken);
        zeichne.call(this, bau);
      };
      b.at(0, 0, opt.shift, 0, () => bauen(b));
    } finally {
      art.zeichen = zeichne;
    }
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const [j, teil] of teile.entries()) {
      for (let i = von[j] * 3; i < teil.ecken * 3; i++) {
        min[i % 3] = Math.min(min[i % 3], teil.roh.p[i]);
        max[i % 3] = Math.max(max[i % 3], teil.roh.p[i]);
      }
    }
    if (!(min[1] > 2.9 && max[1] > min[1] && max[0] > min[0])) throw Error(name + ' ohne Dachzeichen');
    const dach = [(min[1] + max[1]) / 2, (max[0] - min[0]) * 0.35, (max[1] - min[1]) * 0.35, max[2], (min[0] + max[0]) / 2];
    ladenTafeln.set(name, { tafel, dach });
  });
}
