// Kleines am Gehweg (Durchsicht aller Orte 30.12.2026): Briefkasten und Telefonzelle sehen aus wie im Land des Orts, die
// Baumscheibe liegt bündig im Pflaster und nie im Gras, die Rosskastanie trägt ihre Kerzen nur im Mai.
// node tools/ortsmoebel-test.mjs
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { STREET, postImLand } = await import('../src/world/kit/layout.js');
const { ortsbaum } = await import('../src/world/kit/street.js');
const { stelleTag } = await import('../src/game/festzeit.js');

const fehler = [];
const ok = (c, msg) => {
  if (!c) fehler.push(msg);
  return c;
};
const city = createCityKit(W);
const BAEUME = new Set(city.street.list('tree'));

// --- 1. Briefkasten und Telefonzelle je Land -----------------------------------------------------------------------------
const GELB = ['DE', 'AT', 'CH', 'ES', 'FI', 'FR', 'HR', 'LI', 'LT', 'SE', 'VA'];
const KEINE_ANGABE = ['DK', 'LU', 'AM', 'JO', 'CV'];
for (const cc of new Set(places.map((p) => p.cc))) {
  const [kasten, farbe] = postImLand('postBox', cc);
  if (GELB.includes(cc)) ok(kasten === 'postBox', `${cc}: der Briefkasten ist nicht gelb`);
  else if (KEINE_ANGABE.includes(cc)) ok(kasten === 'flowerTub', `${cc}: ein Briefkasten ohne Beleg`);
  else ok(kasten === 'postBoxLand' && farbe !== undefined, `${cc}: der Briefkasten hat keine Farbe des Landes`);
  const [zelle] = postImLand('phoneBox', cc);
  ok(zelle === (cc === 'DE' ? 'phoneBox' : ['GB', 'MT'].includes(cc) ? 'phoneBoxRed' : 'bench'), `${cc}: Telefonzelle ${zelle}`);
}
ok(postImLand('bin', 'US')[0] === 'bin', 'Der Abfalleimer hat mit der Post nichts zu tun');

// --- 2. In den Orten --------------------------------------------------------------------------------------------------------
const zahl = { orte: 0, kasten: 0, zellen: 0, scheiben: 0, gras: 0 };
const kasten = (fp) => {
  const c = Math.abs(Math.cos(fp.ang)), s = Math.abs(Math.sin(fp.ang));
  const [w, d] = [fp.hw * c + fp.hd * s, fp.hw * s + fp.hd * c];
  return [fp.cx - w, fp.cx + w, fp.cz - d, fp.cz + d];
};
for (const p of places) {
  if (p.cc === 'DE' ? p.i % 24 !== 0 : p.i % 4 !== 0 && !['GB', 'MT', 'JO', 'DK'].includes(p.cc)) continue;
  const len = townLen(p.pop);
  const plan = townPlan(city, { kind: 'stadt', profile: 'stadt', place: p.i, s0: 5000, s1: 5000 + len, spotS: 5000 + Math.round(len * 0.6), link: {} });
  zahl.orte++;
  const boden = plan.items.filter((it) => city.info(it.name).kind === 'ground').map((it) => ({ gras: it.name.startsWith('lawn'), b: kasten(it.fp) }));
  for (const it of plan.items) {
    if (/^postBox/.test(it.name)) {
      zahl.kasten++;
      const [soll, farbe] = postImLand('postBox', p.cc);
      ok(it.name === soll && it.tint === farbe, `${p.name}: ${it.name} in Farbe ${it.tint?.toString(16)}`);
    }
    if (/^phoneBox/.test(it.name)) {
      zahl.zellen++;
      ok(it.name === postImLand('phoneBox', p.cc)[0], `${p.name}: ${it.name}`);
    }
    const wiese = BAEUME.has(it.name) && it.name.endsWith('Wiese');
    if (!wiese && !BAEUME.has(it.name + 'Wiese')) continue;
    zahl[wiese ? 'gras' : 'scheiben']++;
    const da = boden.filter(({ b }) => it.x > b[0] - 0.01 && it.x < b[1] + 0.01 && it.z > b[2] - 0.01 && it.z < b[3] + 0.01);
    const hinten = it.x > STREET.curbR + STREET.pave || it.x < STREET.curbL - STREET.pave;
    const pflaster = da.length ? da.some((q) => !q.gras) : !hinten || !!it.river;
    ok(pflaster !== wiese, `${p.name}: ${wiese ? 'Baum ohne Baumscheibe im Pflaster' : 'Baumscheibe im Gras'} bei ${Math.round(it.x)} / ${Math.round(-it.z)} m`);
  }
}
ok(zahl.kasten > 20 && zahl.zellen > 5 && zahl.scheiben > 200 && zahl.gras > 100, 'Zu wenig geprüft: ' + JSON.stringify(zahl));

// --- 3. Die Baumscheibe liegt flach und zeigt Erde -------------------------------------------------------------------------
const punkte = (g) => [g.tint, g.fixed, g.gloss].filter(Boolean).flatMap((t) => {
  const P = t.attributes.position;
  return Array.from({ length: P.count }, (_, i) => [P.getX(i), P.getY(i), P.getZ(i)]);
});
for (const far of [false, true]) {
  // außerhalb des Stamms (Wurzelanlauf) und unter den Bügeln liegt nur die Scheibe
  const rand = punkte(city.street.geo('treeLinde', far)).filter(([x, y, z]) => y < 0.5 && Math.max(Math.abs(x), Math.abs(z)) > 0.6);
  const hoch = Math.max(...rand.map(([, y]) => y));
  ok(rand.length && hoch <= 0.03, `Die Baumscheibe steht ${(hoch * 100).toFixed(1)} cm aus dem Gehweg (${far ? 'fern' : 'nah'})`);
}

// --- 4. Die Kerzen der Rosskastanie --------------------------------------------------------------------------------------------
{
  const voll = { buche: 1, birke: 1, obst: 1, bluete: 0, bunt: 0, obstBunt: 0 };
  for (const name of ['treeKastanie', 'treeKastanieWiese']) {
    const g = city.street.geo(name, false);
    const it = { name, x: 3, z: -7 };
    for (const [monat, tag, blueht] of [[1, 15], [4, 10], [5, 12, true], [6, 20], [7, 12], [10, 3]]) {
      stelleTag(new Date(2026, monat - 1, tag, 12).getTime(), 'datum');
      const da = ortsbaum(g, it, false, voll);
      const mehr = punkte(da).length - punkte(g).length;
      ok(blueht ? mehr > 100 && ortsbaum(g, it, false, voll) === da : da === g, `${name} am ${tag}.${monat}.: ${blueht ? 'keine Kerzen' : 'blüht'}`);
      ok(ortsbaum(city.street.geo(name, true), it, true, voll) === city.street.geo(name, true), name + ': die ferne Fassung wechselt');
    }
    stelleTag(null);
  }
}

if (fehler.length) {
  console.error(`ortsmoebel-test: ${fehler.length} Fehler`);
  for (const f of fehler.slice(0, 40)) console.error('  ' + f);
  process.exit(1);
}
console.log(`ortsmoebel-test: ${zahl.orte} Orte, ${zahl.kasten} Briefkästen, ${zahl.zellen} Telefonzellen, ${zahl.scheiben} Baumscheiben im Pflaster, ${zahl.gras} Bäume im Gras`);
