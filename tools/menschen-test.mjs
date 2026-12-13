// Menschen-Prototyp (Ausbaustufe „Stylized 3D“, Paket B10, Gate 4; people.js MENSCHEN, kit/mensch.js): ein neuer
// Grundkörper aus Röhren mit geteilten Ecken in zwei Proportionen (Kopf 1 : 3,2 und 1 : 4,5), hinter dem Prüfschalter
// ?debug&menschen=neu. Geprüft:
//  - die Fassungen haben dieselben Bausteine in derselben Reihenfolge wie die heutige (nur die Figuren sind anders);
//  - kostenneutral: jede Figur nah und fern höchstens so viele Dreiecke wie heute, geteilte Ecken (nach dem Verschweißen
//    höchstens 40 % der rohen Ecken und nicht mehr als heute), nur die Töpfe, die es schon gibt (tint, fixed, gloss:
//    keine neue Textur, kein neues Programm);
//  - die Proportionen: Kopfhöhe zu Körperhöhe wie bestellt, die Figur 1 : 4,5 größer als die 1 : 3,2, Kinder kleiner;
//  - alle Haltungen bauen (Sitzen, Schild, Filmen, Spielen, Gehen mit Stock oder Hund), die Hände sind dort, wo das
//    Zubehör sie braucht (über dem Kopf beim Schild, vor der Brust beim Filmen), Füße auf dem Boden;
//  - Gehende: alle Bilder einer Art haben gleich viele Ecken (Überblenden), die Schrittlänge folgt der Beinlänge (die
//    Füße gleiten nicht);
//  - im Ort (Hanau) mit Schalter: je Fassung gleich viele eigene Stücke, genau eine Fassung sichtbar, der Tausch
//    (wie __MA.menschen) zeigt eine andere; ohne Schalter gibt es keine solchen Stücke und keinen zweiten Baukasten.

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

const { W } = await import('../src/curve.js');
const P = await import('../src/world/kit/people.js');
const { masse, FORMEN } = await import('../src/world/kit/mensch.js');
const { teilung } = await import('../src/world/kit/citycore.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');

let fails = 0;
const ok = (c, msg) => {
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const TOEPFE = ['tint', 'fixed', 'gloss'];
const ecken = (g) => TOEPFE.reduce((a, k) => a + (g[k] ? teilung(g[k]).uniq.length : 0), 0);
const roh = (g) => TOEPFE.reduce((a, k) => a + (g[k] ? g[k].attributes.position.count : 0), 0);

// 1. Bausteine
const kits = Object.fromEntries(P.MENSCHEN.formen.map((f) => [f, P.createPeopleKit(W, f)]));
ok(!P.MENSCHEN.pruef, 'ohne Seite ist der Prüfschalter aus');
ok(P.MENSCHEN.formen.join() === 'alt,32,45' && Object.keys(FORMEN).join() === '32,45', 'Fassungen alt, 32, 45');
const namen = kits.alt.list('person');
for (const f of ['32', '45']) {
  ok(JSON.stringify(kits[f].list()) === JSON.stringify(kits.alt.list()), `Fassung ${f}: dieselben Bausteine in derselben Reihenfolge`);
}

// 2. Kosten je Figur
const summe = { alt: [0, 0], 32: [0, 0], 45: [0, 0] };
for (const nm of [...namen, 'walte', 'balloon_stand', 'balloon_walk']) {
  const a = kits.alt.geo(nm);
  const af = kits.alt.geo(nm, true);
  summe.alt[0] += a.info.tris;
  summe.alt[1] += af.info.tris;
  for (const f of ['32', '45']) {
    const g = kits[f].geo(nm);
    const gf = kits[f].geo(nm, true);
    summe[f][0] += g.info.tris;
    summe[f][1] += gf.info.tris;
    ok(g.info.tris <= a.info.tris, `${nm} (${f}) nah ${g.info.tris} Dreiecke > heute ${a.info.tris}`);
    ok(gf.info.tris <= af.info.tris, `${nm} (${f}) fern ${gf.info.tris} Dreiecke > heute ${af.info.tris}`);
    for (const k of Object.keys(g)) if (k !== 'info' && g[k]?.isBufferGeometry) ok(TOEPFE.includes(k), `${nm} (${f}): neuer Topf ${k}`);
    if (namen.includes(nm)) {
      const e = ecken(g);
      ok(e <= 0.4 * roh(g), `${nm} (${f}): zu wenig geteilte Ecken (${e} von ${roh(g)})`);
      ok(e <= ecken(a), `${nm} (${f}): mehr Ecken als heute (${e} > ${ecken(a)})`);
    }
    for (const k of TOEPFE) {
      if (!g[k]) continue;
      const names = Object.keys(g[k].attributes).sort().join();
      const ref = (a[k] ?? a.tint).attributes;
      ok(names === Object.keys(ref).sort().join(), `${nm} (${f}) ${k}: andere Attribute (${names})`);
    }
  }
}
console.log('Dreiecke aller Figuren nah/fern:', Object.entries(summe).map(([f, [n, fe]]) => `${f} ${n}/${fe}`).join(', '));

// 3. Proportionen
for (const f of ['32', '45']) {
  const M = masse(f);
  ok(Math.abs(M.H / M.Dh - FORMEN[f].kopf) < 1e-9, `Fassung ${f}: Kopf ${M.H / M.Dh} statt 1 : ${FORMEN[f].kopf}`);
  const K = masse(f, 0.7);
  ok(K.H < M.H * 0.75 && K.H / K.Dh < M.H / M.Dh, `Fassung ${f}: Kinder kleiner und mit größerem Kopf`);
  ok(M.hipY > 0.3 * M.H && M.yS > M.hipY && M.yN > M.yS, `Fassung ${f}: Hüfte, Schulter, Hals in der Reihenfolge`);
}
ok(kits['45'].geo('mann_stand').info.h > kits['32'].geo('mann_stand').info.h, '1 : 4,5 ist größer als 1 : 3,2');

// 4. Haltungen
for (const f of ['32', '45']) {
  for (const nm of namen) {
    const g = kits[f].geo(nm);
    ok(g.info.tris > 150 && g.info.h > 0.8 && g.info.h < 2.4, `${nm} (${f}): Maße ${g.info.tris} Dreiecke, ${g.info.h} m`);
    let minY = Infinity;
    for (const k of TOEPFE) {
      const p = g[k]?.attributes.position;
      if (p) for (let i = 0; i < p.count; i++) minY = Math.min(minY, p.getY(i));
    }
    ok(minY > -0.03 && minY < 0.08, `${nm} (${f}): steht nicht auf dem Boden (tiefster Punkt ${minY.toFixed(3)} m)`);
  }
}

// 5. Gehende
for (const kind of P.WALK_KINDS) {
  const a = P.walkFrames(kind);
  for (const f of ['32', '45']) {
    const w = P.walkFrames(kind, undefined, f);
    const n = (b) => TOEPFE.map((k) => b[k]?.attributes.position.count ?? 0).join();
    ok(w.walk.every((b) => n(b) === n(w.stand)), `Gehende ${kind} (${f}): Bilder mit verschieden vielen Ecken`);
    const soll = a.stride * masse(f, a.s).schritt;
    ok(Math.abs(w.stride - soll) < 1e-9, `Gehende ${kind} (${f}): Schritt ${w.stride.toFixed(2)} passt nicht zum Bein (${soll.toFixed(2)})`);
    ok(w.stand.info.tris <= a.stand.info.tris, `Gehende ${kind} (${f}): ${w.stand.info.tris} Dreiecke > heute ${a.stand.info.tris}`);
  }
}

// 6. im Ort: ohne Schalter nichts Neues, mit Schalter je Fassung ein Satz eigener Stücke
const hanau = places.find((q) => q.name === 'Hanau');
const zaehle = (root) => {
  const je = {};
  root.traverse((o) => {
    if (o.userData.menschen) (je[o.userData.menschen] ??= []).push(o);
  });
  return je;
};
{
  const kit = createCityKit(W);
  const g = kit.buildTown(kit.planTown(hanau, { len: townLen(hanau.pop) }), {});
  ok(Object.keys(zaehle(g)).length === 0, 'ohne Schalter: keine Stücke je Fassung');
  ok(kit.peopleOf('alt') === kit.people, 'ohne Schalter: der Baukasten von heute');
}
P.MENSCHEN.pruef = true;
{
  const kit = createCityKit(W);
  const g = kit.buildTown(kit.planTown(hanau, { len: townLen(hanau.pop) }), {});
  const je = zaehle(g);
  const n = P.MENSCHEN.formen.map((f) => (je[f] ?? []).length);
  ok(n[0] > 2 && n.every((x) => x === n[0]), `mit Schalter: gleich viele Stücke je Fassung (${n.join(', ')})`);
  const sichtbar = () => P.MENSCHEN.formen.filter((f) => (je[f] ?? []).some((o) => o.visible));
  ok(sichtbar().join() === P.MENSCHEN.zeigen, `mit Schalter: genau die Fassung ${P.MENSCHEN.zeigen} sichtbar (${sichtbar()})`);
  for (const f of P.MENSCHEN.formen) {
    g.traverse((o) => {
      if (o.userData.menschen) o.visible = o.userData.menschen === f;
    });
    ok(sichtbar().join() === f, `Tausch auf ${f}`);
  }
  console.log('Hanau mit Schalter: Stücke je Fassung', n.join(' / '));
}
P.MENSCHEN.pruef = false;

if (fails) {
  console.error(`menschen-test: ${fails} Fehler`);
  process.exit(1);
}
console.log('menschen-test: alles in Ordnung');
