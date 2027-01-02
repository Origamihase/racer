// Was neben den Straßen steht, als Dreiecke für die Prüfstände buendig und tiefe: die Sachen und Häuser am Rand der Landstraßen (xxl/forest.js), jede
// ihrer Formen für sich, und die Teile des Stadtbaukastens außer Häusern und Wahrzeichen. Erst nach installDom() laden. Beide liefern Stück für
// Stück: Alle Dreiecke auf einmal passen nicht in den Speicher, den GitHub einem Prüfstand gibt.
import { flaechen } from './ebenen.mjs';

/** Alles Feste am Rand der Landstraßen: { name, form (0 nah, 1 mittel, 2 fern), tris }. Pflanzen und Tiere haben keine ebenen Flächen und fehlen. */
export async function* strassenrand(nur) {
  const THREE = await import('three');
  const { PropSet, TYPES, addProp } = await import('../../src/world/xxl/forest.js');
  const { PFLANZEN, TIERE } = await import('../../src/world/xxl/pflanzen.js');
  const weich = new Set([...PFLANZEN, ...TIERE, 'deer']);
  const satz = new PropSet(new THREE.Group());
  const liste = [];
  const arten = TYPES.map((name, t) => [name, t]).filter(([name]) => !weich.has(name) && (!nur || name === nur));
  for (const [, t] of arten) addProp(liste, t, 20 + t, 10, 1, 1, 1, 0, 0xffffff);
  if (arten.length) satz.fill([liste], 0);
  for (const [name, t] of arten) {
    const roh = satz.meshes[t].geometry;
    const geo = roh.index ? roh.toNonIndexed() : roh;
    const formen = roh.userData.formen ?? [{ start: 0, count: geo.attributes.position.count }];
    for (const [form, f] of formen.entries()) {
      if (!f || (form && f === formen[form - 1])) continue;
      const teil = (n) => ({ array: geo.attributes[n].array.slice(f.start * 3, (f.start + f.count) * 3) });
      yield { name, form, tris: flaechen({ fixed: { attributes: { position: teil('position'), color: teil('color') } } }) };
    }
  }
}

/** Die übrigen Teile des Stadtbaukastens: Straße, Rasthof und Ladepark, Brunnen, Terminal, SkylineTV-LIVE-Stadt, je nah und fern: { name, fern, tris }. */
export function* bauteile(kit, nur) {
  for (const art of ['street', 'rest', 'fountains', 'terminal', 'modellstadt']) for (const name of kit[art].list()) {
    if (nur && name !== nur) continue;
    for (const fern of [false, true]) {
      const geo = kit[art].geo(name, fern);
      if (geo) yield { name, fern, tris: flaechen(geo.attributes ? { fixed: geo } : geo) };
    }
  }
}
