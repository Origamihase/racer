// Blick vom Fahrer zur Parklücke. Gedrehte Grundrisse samt Höhe, in den Koordinaten
// des Ortsplans. Die Messung kennt keine fahrenden Wagen und keine Kameraschwenks.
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

function raster(it, [y, dx, dy, z]) {
  const c = Math.cos(it.ry), s = Math.sin(it.ry);
  const punkte = [];
  for (const x of [-dx, 0, dx]) for (const h of [-dy, 0, dy]) {
    punkte.push([it.x + x * c + z * s, it.y + y + h, it.z - x * s + z * c]);
  }
  return { it, punkte };
}

export function tafeln(plan) {
  const { bucht, huetten, schild } = plan.markt;
  function finde(p) {
    return plan.items.find((it) => it.name === p.name && it.x === p.x && it.z === p.z);
  }
  const parken = finde({ ...bucht.schild, name: 'xmasParken' });
  const dach = finde(huetten[0]);
  const tafel = finde(schild);
  const gifhorn = tafel.name === 'xmasSchildGifhorn';
  return {
    parken: raster(parken, [3.28, 0.32, 0.32, 0.05]),
    tafel: raster(tafel, [gifhorn ? 5.97 : 5.85, tafel.fp.hw * 0.8, gifhorn ? 0.72 : 0.23, 0.068]),
    dach: raster(dach, ZEICHEN[dach.name.replace(/Warm$/, '')]),
  };
}

export function koerper(plan, info) {
  return plan.items.map((it) => {
    const { name, fp, y } = it;
    const art = info(name).kind;
    // Ein Lichterbogen ist kein Brett bis zum Asphalt. Seine beiden Masten stehen im Plan.
    const boden = name === 'xmasBogen' ? 4.7 : name === 'xmasSchildGifhorn' ? 4.9 : name.startsWith('xmasSchild') ? 5.3 : 0;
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
