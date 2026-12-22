// Menschen auf dem Grundkörper (Ausbaustufe „Stylized 3D“, Prototyp Paket B10, ausgerollt in B11; kit/mensch.js,
// people.js figurNeu): Röhren mit geteilten Ecken, Kopf zu Körpergröße 1 : 4,5. Geprüft:
//  - kostenneutral gegenüber der Plüschfigur, die bis B10 im Ort stand (ihre Zahlen stehen unten fest in ALT): jede
//    Figur nah und fern höchstens so viele Dreiecke, nach dem Verschweißen höchstens so viele Ecken und höchstens 40 %
//    der rohen Ecken (geteilte Ecken), nur die Töpfe, die es schon gibt (tint, fixed, gloss: keine neue Textur, kein
//    neues Programm), dieselben Attribute; in Summe weniger als ALT;
//  - die Proportionen: Kopfhöhe zu Körperhöhe 1 : 4,5, Kinder kleiner und mit größerem Kopf;
//  - die Formkorrekturen aus B11: der Hüftring ist so breit wie Hüftgelenk und Oberschenkel (keine Stufe außen), der
//    Schulterring reicht über das Schultergelenk, die Arme hängen im Stand nah am Körper;
//  - Köpfe rundum dicht (Audit 11 R62-M1): neben dem Gesicht sieht man nicht durch die Haare auf den Hintergrund, und
//    bei Walte stehen keine Haare durch die Mütze;
//  - alle Haltungen bauen (Sitzen, Schild, Filmen, Spielen, Gehen mit Stock oder Hund), Füße auf dem Boden;
//  - Gehende: alle Bilder einer Art haben gleich viele Ecken (Überblenden), die Schrittlänge folgt der Beinlänge (die
//    Füße gleiten nicht), höchstens so viele Dreiecke wie ALT;
//  - nur eine Fassung: kein Prüfschalter (?menschen=neu, __MA.menschen), keine Stücke je Fassung im Ort, die Menschen
//    stehen in den Ortsstücken (Hanau).

const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) {
    t[k] = v;
    return true;
  },
});
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const { W } = await import('../src/curve.js');
const P = await import('../src/world/kit/people.js');
const { masse, FORM } = await import('../src/world/kit/mensch.js');
const { teilung } = await import('../src/world/kit/citycore.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { flaechen, blick } = await import('./lib/ebenen.mjs');

let fails = 0;
const ok = (c, msg) => {
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const TOEPFE = ['tint', 'fixed', 'gloss'];
const ecken = (g) => TOEPFE.reduce((a, k) => a + (g[k] ? teilung(g[k]).uniq.length : 0), 0);
// Attribute je Topf wie bei der Plüschfigur (kein neues Programm)
const ATTR = { tint: 'color,cwForm,normal,position', fixed: 'color,cwForm,normal,position', gloss: 'color,normal,position,uv' };
const roh = (g) => TOEPFE.reduce((a, k) => a + (g[k] ? g[k].attributes.position.count : 0), 0);

// Die Plüschfigur im Ort bis Paket B10 (main fa17fad): je Baustein [Dreiecke nah, Dreiecke fern, Ecken verschweißt]
const ALT = {
  mann_stand: [474, 162, 449], mann_walk: [474, 162, 449], mann_wave: [474, 162, 449], mann_cheer: [474, 162, 449],
  mann_sit: [468, 202, 464], frau_stand: [499, 184, 482], frau_walk: [499, 184, 482], frau_wave: [499, 184, 482],
  frau_cheer: [499, 184, 482], frau_sit: [493, 224, 497], frau2_stand: [480, 174, 458], frau2_walk: [480, 174, 458],
  frau2_wave: [480, 174, 458], opa_stand: [451, 231, 450], opa_walk: [451, 231, 450], opa_sit: [479, 251, 480],
  oma_stand: [496, 234, 470], oma_walk: [496, 234, 470], oma_wave: [496, 234, 470], oma_sit: [484, 222, 470],
  kind_stand: [460, 162, 451], kind_walk: [460, 162, 451], kind_wave: [460, 162, 451], kind_cheer: [460, 162, 451],
  radler_stand: [486, 230, 492], gassi_stand: [472, 192, 443], gassi_walk: [472, 192, 443],
  markt_stand: [496, 276, 496], markt_wave: [496, 276, 496], musik_play: [500, 288, 494],
  polizei_stand: [500, 254, 524], polizei_wave: [500, 254, 524], fan_cheer: [474, 162, 449],
  fan_wave: [474, 162, 449], fan_film: [441, 183, 445], fan_signHallo: [442, 184, 448],
  fan_signDanke: [442, 184, 448], fan_signEhre: [442, 184, 448], fan_signLive: [442, 184, 448],
  fan2_cheer: [499, 184, 482], fan2_wave: [499, 184, 482], fan2_film: [466, 205, 478],
  fan2_signHallo: [467, 206, 481], fan2_signDanke: [467, 206, 481], walte: [522, 264, 524],
  balloon_stand: [235, 235, 195], balloon_walk: [235, 235, 195], 'body:fan': [402, 130, 373],
  'body:fan2': [427, 152, 406], 'body:mann': [402, 130, 373], 'body:frau': [427, 152, 406],
  'body:kind': [388, 130, 375],
};
// Gehende bis B10: Dreiecke eines Bilds je Art
const ALT_GEHEND = { mann: 474, frau: 499, frau2: 480, opa: 451, oma: 496, kind: 460, gassi: 811 };

// 1. Bausteine und Kosten je Figur
const kit = P.createPeopleKit(W);
const namen = kit.list('person');
ok(namen.length === 44 && namen.every((nm) => nm in ALT), `Figuren: ${namen.length}, alle mit Vergleichswert`);
const summe = [0, 0];
const summeAlt = [0, 0];
for (const nm of Object.keys(ALT)) {
  const g = kit.geo(nm);
  const gf = kit.geo(nm, true);
  const [an, af, ae] = ALT[nm];
  if (!nm.startsWith('body:')) {
    summe[0] += g.info.tris;
    summe[1] += gf.info.tris;
    summeAlt[0] += an;
    summeAlt[1] += af;
  }
  ok(g.info.tris <= an, `${nm}: nah ${g.info.tris} Dreiecke > Plüschfigur ${an}`);
  ok(gf.info.tris <= af, `${nm}: fern ${gf.info.tris} Dreiecke > Plüschfigur ${af}`);
  for (const k of Object.keys(g)) if (k !== 'info' && g[k]?.isBufferGeometry) ok(TOEPFE.includes(k), `${nm}: neuer Topf ${k}`);
  const e = ecken(g);
  ok(e <= ae, `${nm}: mehr Ecken als die Plüschfigur (${e} > ${ae})`);
  if (namen.includes(nm) || nm.startsWith('body:')) ok(e <= 0.4 * roh(g), `${nm}: zu wenig geteilte Ecken (${e} von ${roh(g)})`);
  for (const k of TOEPFE) {
    if (!g[k]) continue;
    const names = Object.keys(g[k].attributes).sort().join();
    ok(names === ATTR[k], `${nm} ${k}: andere Attribute (${names})`);
  }
}
ok(summe[0] < summeAlt[0] && summe[1] < summeAlt[1], `Summe ${summe.join('/')} nicht unter der Plüschfigur ${summeAlt.join('/')}`);
console.log(`Dreiecke aller Figuren nah/fern: ${summe.join('/')} (Plüschfigur ${summeAlt.join('/')})`);

// 2. Proportionen und Formkorrekturen
{
  const M = masse();
  ok(Math.abs(M.H / M.Dh - FORM.kopf) < 1e-9 && FORM.kopf === 4.5, `Kopf ${M.H / M.Dh} statt 1 : 4,5`);
  const K = masse(0.7);
  ok(K.H < M.H * 0.75 && K.H / K.Dh < M.H / M.Dh, 'Kinder kleiner und mit größerem Kopf');
  ok(M.hipY > 0.3 * M.H && M.yS > M.hipY && M.yN > M.yS, 'Hüfte, Schulter, Hals in der Reihenfolge');
  for (const B of [M, K, masse(1, 1.12)]) {
    const R = B.rumpf;
    ok(R.huefte[0] >= (B.hipX + B.oberschenkel) * 0.98, `Hüftring ${R.huefte[0].toFixed(3)} schmaler als Hüftgelenk und Oberschenkel (${(B.hipX + B.oberschenkel).toFixed(3)}): Stufe außen`);
    ok(R.schulter[0] > B.schulter + 0.15 * B.oberarm, `Schulterring ${R.schulter[0].toFixed(3)} reicht nicht über das Gelenk (${B.schulter.toFixed(3)})`);
  }
}
ok(kit.geo('mann_stand').info.h > 1.65 && kit.geo('mann_stand').info.h < 1.95, `mann_stand ${kit.geo('mann_stand').info.h} m hoch`);

// 2b. Köpfe aus 1,7 m von allen Seiten: Früher war der Pagenschnitt der Hundehalterin von vorn neben dem Gesicht offen
// (5 % der Fläche) und der Haarkranz unter Hüten stand bis 3 cm vom Kopf ab (2,6 %)
for (const nm of [...namen.filter((q) => /_stand$|^musik/.test(q)), 'walte']) {
  const tris = flaechen(kit.geo(nm));
  const y = nm.startsWith('kind') ? 1 : 1.62;
  let schlimm = { p: 0 };
  for (const grad of [0, 30, 60, 90, 130, 180, 230, 270, 300, 330]) {
    const a = (grad * Math.PI) / 180;
    const v = blick(tris, [Math.sin(a) * 1.7 + 0.013, y + 0.05, Math.cos(a) * 1.7 + 0.017], [0.001, y, 0.001], 20, 200);
    if (v.hohl / v.flaeche > schlimm.p) schlimm = { p: v.hohl / v.flaeche, grad };
  }
  ok(schlimm.p < 0.013, `${nm}: Kopf aus ${schlimm.grad}° zu ${(schlimm.p * 100).toFixed(1)} % durchsichtig`);
}
{
  // Walte: die gelbe Mütze hat einen hellen Umschlag, darüber darf nichts Dunkles (Haare) stehen
  const oben = (wahl) => Math.max(...flaechen(kit.geo('walte')).filter((t) => wahl(...t.c)).flatMap((t) => t.p.map((q) => q[1])));
  const rand = oben((r, g, b) => r > 0.2 && g / r > 0.6 && g / r < 0.75 && b / r > 0.15 && b / r < 0.3);
  const haar = oben((r, g, b) => Math.max(r, g, b) < 0.06);
  ok(rand > 1.5 && haar > 1.4 && haar <= rand, `Walte: Haare bis ${haar.toFixed(2)} m, der Rand der Mütze liegt auf ${rand.toFixed(2)} m`);
}

// 3. Haltungen
for (const nm of namen) {
  const g = kit.geo(nm);
  ok(g.info.tris > 150 && g.info.h > 0.8 && g.info.h < 2.4, `${nm}: Maße ${g.info.tris} Dreiecke, ${g.info.h} m`);
  let minY = Infinity;
  for (const k of TOEPFE) {
    const p = g[k]?.attributes.position;
    if (p) for (let i = 0; i < p.count; i++) minY = Math.min(minY, p.getY(i));
  }
  ok(minY > -0.03 && minY < 0.08, `${nm}: steht nicht auf dem Boden (tiefster Punkt ${minY.toFixed(3)} m)`);
}

// 4. Gehende
for (const kind of P.WALK_KINDS) {
  const w = P.walkFrames(kind);
  const n = (b) => TOEPFE.map((k) => b[k]?.attributes.position.count ?? 0).join();
  ok(w.walk.every((b) => n(b) === n(w.stand)), `Gehende ${kind}: Bilder mit verschieden vielen Ecken`);
  // längere Beine als die Plüschfigur, längere Schritte (mensch.js masse().schritt, je nach Statur)
  const soll = P.STRIDE * w.s * masse(w.s).schritt;
  ok(Math.abs(w.stride / soll - 1) < 0.13, `Gehende ${kind}: Schritt ${w.stride.toFixed(2)} passt nicht zum Bein (${soll.toFixed(2)})`);
  ok(w.stand.info.tris <= ALT_GEHEND[kind], `Gehende ${kind}: ${w.stand.info.tris} Dreiecke > Plüschfigur ${ALT_GEHEND[kind]}`);
}

// 5. nur eine Fassung: kein Prüfschalter mehr im Quelltext, im Ort keine Stücke je Fassung, Menschen in den Ortsstücken
ok(!('MENSCHEN' in P) && !('FORMEN' in P), 'people.js: Prüfschalter MENSCHEN / FORMEN noch da');
const quellen = [];
const lauf = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) lauf(p);
    else if (f.endsWith('.js')) quellen.push(p);
  }
};
lauf(new URL('../src', import.meta.url).pathname);
for (const f of quellen) {
  const t = readFileSync(f, 'utf8');
  ok(!/menschen=neu|userData\.menschen|get menschen|peopleOf|figurDefs\(form/.test(t), `${f}: Rest des Prüfschalters`);
}
{
  const hanau = places.find((q) => q.name === 'Hanau');
  const ck = createCityKit(W);
  ok(!('peopleOf' in ck), 'city.js: peopleOf noch da');
  const g = ck.buildTown(ck.planTown(hanau, { len: townLen(hanau.pop) }), {});
  let jeFassung = 0;
  let menschen = 0;
  g.traverse((o) => {
    if (o.userData.menschen || /^Menschen /.test(o.name)) jeFassung++;
  });
  // die Figuren stehen im Plan wie alle Bausteine und werden mit ihnen zu Ortsstücken verschmolzen
  const plan = ck.planTown(hanau, { len: townLen(hanau.pop) });
  for (const it of plan.items) if (namen.includes(it.name)) menschen++;
  ok(jeFassung === 0, `Hanau: ${jeFassung} Stücke je Fassung`);
  ok(menschen > 10, `Hanau: nur ${menschen} Menschen im Plan`);
  ok(plan.walkers.length > 3 && g.walkers, `Hanau: ${plan.walkers.length} Gehende`);
  console.log(`Hanau: ${menschen} Menschen in den Ortsstücken, keine Stücke je Fassung`);
}

if (fails) {
  console.error(`menschen-test: ${fails} Fehler`);
  process.exit(1);
}
console.log('menschen-test: alles in Ordnung');
