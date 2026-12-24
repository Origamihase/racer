// Weihnachtsmarkt auf dem Brunnenplatz eines Orts: rein rechnerisch, der letzte Schritt des Ortsplans (layout.js planTown,
// opts.markt), nachdem Sichtlinien, Fluss, Stele und Masten freigeräumt sind. In welchen Orten und wann, steht in
// data-weihnachtsmarkt.js, die Bausteine baut weihnachtsmarkt.js.
//
// Marktstände, Café und der Baum der Mitte weichen; sonst bleibt der Ort Stück für Stück derselbe (der Markt zieht seinen
// eigenen Zufall, tools/weihnachtsmarkt-test.mjs vergleicht jeden Ort mit und ohne). Aufgestellt wird nur, wo Platz ist:
// nicht in Kronen, Laternen, Bänken, im Fluss oder auf dem Platz eines Masts, und nichts vor einem Brunnen.

/** Was dem Markt weicht: Obst, Blumen und Backwaren, das Café mit dem Sonnenschirm, der Maibaum */
const SOMMER = new Set(['stallFruit', 'stallFlowers', 'stallBakery', 'cafeSet', 'maypole']);
const HUETTEN = ['xmasGluehwein', 'xmasSterne', 'xmasLebkuchen', 'xmasMandeln'];
const HUETTENFARBEN = 4;
// Grundfläche einer Hütte (weihnachtsmarkt.js HUETTE samt Dachüberstand) und der Gang zwischen zweien
const BREIT = 3.9;
const TIEF = 3.46;
const GANG = 0.26;
const RASTER = BREIT + GANG;
const MAST_Z = 0.16; // so weit steht ein Mast hinter der Mitte des Schilds
// Lichterketten über der Straße: so viele vor und hinter dem Platz, so weit auseinander und so weit vom Bordstein die
// Masten (wie die Laternen); suche: so weit rückt eine, bis beide Masten Platz haben, rand: so nah am Ortsende keine mehr
const BOGEN = { davor: 3, dahinter: 2, abstand: 22, d: 0.45, suche: 14, rand: 16 };
// Parkschild: so weit vor dem ersten Auto und vom Bordstein (hinter der Reihe der Laternen, vor dem Gehweg)
const PARKEN = { vor: 0.5, d: 1.35, suche: 1.6 };
// Geparkte Autos auf dem Streifen am Bordstein. aussen: So weit hinter ihm ist ihre rechte Seite – weiter rechts geht, wer
// einen Hund an der Leine hat (layout.js planWalkers). Eines steht vor der Parklücke, noch am Platz, wo niemand geht:
// platz – dort etwas weiter rechts, so bleibt beim Einlenken mehr Luft, rand – so dicht an der Lücke, ab – sein Heck
// frühestens so weit hinter der Mitte des Platzes (davor steht noch eine Laterne des Brunnens). Dahinter eines gleich hinter
// ihr (höchstens nah Meter) und weitere, bis dort mit denen des Orts auf bis Metern wenigstens dahinter stehen. abstand:
// zwischen zweien, tor: so weit neben einer Einfahrt
const AUTOS = { aussen: 2.1, platz: 2.18, rand: 0.2, ab: 6.3, vor: ['carSmall', 'carCompact'], alle: ['carSmall', 'carCompact', 'carCompact', 'carEstate', 'carSedan', 'carVan'], nah: 3, dahinter: 2, bis: 30, abstand: [1, 2], tor: 0.5 };
const BODEN = /^(pavement|plaza|lawn)/;
const GAESTE = ['adventmann_tasse', 'adventfrau_stand', 'adventkind_stand', 'adventfrau_tasse', 'adventmann_stand', 'adventkind_wave'];
const AM_TISCH = ['adventmann_tasse', 'adventfrau_tasse'];
// (wo es im Dezember warm ist, kommt niemand mit Mütze und Schal)
const GAESTE_WARM = ['mann_stand', 'frau_stand', 'opa_stand', 'frau2_stand', 'oma_stand', 'kind_stand'];
const AM_TISCH_WARM = ['mann_stand', 'frau2_stand'];
const WIRTE = ['adventwirt_stand', 'adventwirt_stand', 'adventwirt_wave'];
const huetteVon = (name, markt) => name + (markt.schnee ? '' : 'Warm');
/**
 * Die Bausteine, nach deren Maßen planMarkt fragt. Der Ortsplan holt sie vorab, je Teil einen (layout.js planOrt): Sonst
 * entstünden am ersten Markt einer Fahrt zwei Dutzend neue auf einmal.
 */
export const marktBausteine = (markt) => [
  ...HUETTEN.map((name) => huetteVon(name, markt)), 'xmasTree', 'xmasTisch', markt.schild, 'xmasMast', 'xmasBogen', 'xmasLichtmast', 'xmasParken',
  ...WIRTE, ...(markt.warm ? [...GAESTE_WARM, ...AM_TISCH_WARM] : [...GAESTE, ...AM_TISCH]), ...(markt.bucht ? new Set(AUTOS.alle) : []), ...markt.extra,
];

/**
 * Stellt den Markt auf den Hauptplatz sq des Plans plan. markt: { schild (Baustein der Leuchtschrift), huetten (höchstens so
 * viele), warm (Gäste ohne Mütze und Schal), schnee (auf den Dächern), extra ([Baustein]: was dort noch liegt), bucht ({ u0, u1,
 * rand, sicht }: Parklücke am Bordstein rechts bis rand, world/xxl/marktbucht.js, sicht: davor parkt kein Auto; oder nichts) }.
 * h: was der Ortsplan weiß und kann: { sq, uc, centre (Baustein der Platzmitte oder null: Hauptbrunnen), md (Abstand der Mitte vom Bordstein), rnd, add, sx,
 *   toRoad, top, aabb, touches, frei(it) (Regeln des Orts: Brunnen, Fluss, Stele, Masten), fans() (hat die Fangruppe am
 *   Brunnen Platz?), infoOf, vorbau (m, so weit ragen Markisen von der Rückwand auf den Platz; ohne: gar nicht), strasse: { u0, u1 (dort weitet sich die Straße zur Insel oder beginnt der Platz), len,
 *   leer ([{ side, u0, u1 }]: dort steht nichts am Bordstein, Einfahrten und Querstraßen) } }.
 * Ergebnis: plan.markt = { u0, u1 (Platz, längs der Straße), baum, huetten: [{ name, x, z, ry }], schild, boegen: [u],
 *   bucht: { u0, u1, schild, autos: [{ name, u0, u1 }] } oder null }. An der ersten Hütte kauft Mini Adam ein (game/marktkauf.js): Ihre Gäste stehen
 *   an den Seiten, vor dem Tresen ist Platz für ihn und seine Kiste.
 */
export function planMarkt(plan, markt, h) {
  const { sq, uc, centre, md, rnd, add, sx, toRoad, top, aabb, touches, infoOf } = h;
  const mitFans = h.fans();
  const amPlatz = (it) => it.x > sx(1, sq.d0) && it.x < sx(1, sq.d1) && -it.z > sq.u0 && -it.z < sq.u1;
  const mitte = plan.items.find((it) => it.name === centre && amPlatz(it));
  plan.items = plan.items.filter((it) => it !== mitte && !(SOMMER.has(it.name) && amPlatz(it)));
  // Was im Weg steht, als Hüllen: eine Laterne nur mit ihrem Mast, der Arm hängt über den Dächern, ein Baum mit seiner Krone.
  // Jede nur einmal gerechnet und auf dem Platz nur, was dorthin reicht: Der Plan entsteht während der Fahrt in einem Bild
  const fest = (it) => it.fp.h > top + 0.3 && !BODEN.test(it.name);
  const istBaum = (it) => infoOf(it.name).kind === 'tree';
  const huelle = (it) => aabb(istBaum(it) ? it.fp : (it.fp.thin ?? it.fp));
  const hof = [sx(1, sq.d0), sx(1, sq.d1), -sq.u1, -sq.u0];
  const imWeg = new Map();
  const merke = (it) => fest(it) && imWeg.set(it, huelle(it));
  for (const it of plan.items) if (merke(it) && !touches(imWeg.get(it), hof)) imWeg.delete(it);
  const weg = (it) => {
    plan.items.splice(plan.items.lastIndexOf(it), 1);
    imWeg.delete(it);
  };
  const frei = (b) => {
    for (const q of imWeg.values()) if (touches(q, b)) return false;
    return true;
  };
  /** Baustein aufstellen, wenn er dort in nichts steht und die Regeln des Orts gelten; sonst null. */
  const stelle = (name, x, z, ry, o = {}) => {
    const it = add(name, x, top, z, ry, o);
    const b = aabb(it.fp);
    if (b[0] >= hof[0] && b[1] <= hof[1] && b[2] >= hof[2] && b[3] <= hof[3] && frei(b) && h.frei(it)) {
      merke(it);
      return it;
    }
    weg(it);
    return null;
  };
  // Die Parklücke am Bordstein: Was in ihr stünde (in Bad Hersfeld eine Laterne, in Köln ein Alleebaum), rückt auf den Gehweg
  // gleich dahinter (ein Baum zählt hier mit seinem Stamm: Unter der Krone parken Autos)
  const bucht = markt.bucht ?? null;
  if (bucht) {
    const flaeche = [sx(1, 0), bucht.rand, -bucht.u1, -bucht.u0];
    for (const it of [...plan.items].filter((q) => fest(q) && touches(aabb(q.fp.thin ?? q.fp), flaeche))) {
      weg(it);
      const { name, y, z, ry, tint } = it;
      merke(add(name, bucht.rand + BOGEN.d, y, z, ry, { tint }));
    }
  }
  // Bäume an den Ecken des Platzes, die einer Hütte oder dem großen Baum im Weg stehen, weichen ihm
  const weicht = (x, z, w, d) => {
    const b = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    for (const [it, q] of [...imWeg]) if (touches(q, b) && amPlatz(it) && istBaum(it)) weg(it);
  };

  // Der Baum: in die Mitte des Platzes; steht dort der Hauptbrunnen (Startort), in die Ecke hinten, dem Fahrer gegenüber
  const baumAn = centre ? [sx(1, md), -uc] : [sx(1, sq.d1 - 3.2), -(sq.u1 - 3.4)];
  if (!centre) weicht(baumAn[0], baumAn[1], 5.4, 5.4);
  // (gedreht nur um Viertel: Seine Grundfläche ist ein Quadrat, schräg gestellt bräuchte sie mehr Platz als er)
  const baum = stelle('xmasTree', baumAn[0], baumAn[1], (Math.floor(rnd() * 4) * Math.PI) / 2);

  // Hütten, die besten Plätze zuerst: am Ende des Platzes mit der Front zum heranfahrenden Wagen, dann vor der Rückwand mit
  // der Front zur Straße, erst rechts vom Baum, dann links von ihm
  const plaetze = [];
  const uEnde = sq.u1 - TIEF / 2 - 0.25;
  // (steht nur eine da, rückt sie ein Stück vom Gehweg weg: Ihr Schild ist breiter als sie)
  const dErste = sq.d0 + 0.9 + BREIT / 2 + (markt.huetten === 1 ? 1.2 : 0);
  for (let d = dErste; d + BREIT / 2 <= sq.d1 - 0.2; d += RASTER) plaetze.push([sx(1, d), -uEnde, 0]);
  // (hinter ihnen stehen in der Großstadt Läden: vorbau, so weit rücken sie vor deren Markisen)
  const dHinten = sq.d1 - TIEF / 2 - 0.35 - (h.vorbau ?? 0);
  for (let u = uc + 4.3; u + BREIT / 2 < uEnde - TIEF / 2 - 0.6; u += RASTER) plaetze.push([sx(1, dHinten), -u, toRoad(1)]);
  for (let u = uc - 4.3; u - BREIT / 2 > sq.u0 + 0.6; u -= RASTER) plaetze.push([sx(1, dHinten), -u, toRoad(1)]);
  const huetten = [];
  const erste = Math.floor(rnd() * HUETTEN.length);
  const farbe = Math.floor(rnd() * HUETTENFARBEN);
  const reihe = plaetze.filter((p) => p[2] === 0).length;
  plaetze.forEach(([x, z, ry], i) => {
    if (huetten.length >= (markt.huetten ?? 9)) return;
    if (i < reihe) weicht(x, z, BREIT, TIEF);
    const k = huetten.length;
    const name = huetteVon(HUETTEN[(erste + k) % HUETTEN.length], markt);
    const tints = infoOf(name).tints;
    const it = stelle(name, x, z, ry, { tint: tints[(farbe + k * 3 + (k >> 2)) % tints.length] });
    if (it) huetten.push(it);
  });

  // Das Schild über den Hütten am Ende des Platzes, zum heranfahrenden Wagen. Seine zwei Masten stehen in den Lücken
  // zwischen den Hütten (oder gleich neben der letzten), möglichst in der Mitte der Reihe
  const vorn = huetten.filter((it) => it.ry === 0);
  let schild = null;
  if (vorn.length) {
    const breit = infoOf(markt.schild).w;
    const mx = (vorn[0].x + vorn[vorn.length - 1].x) / 2;
    const luecken = [...new Set(vorn.flatMap((it) => [it.x - RASTER / 2, it.x + RASTER / 2]).map((x) => Math.round(x * 100) / 100))].sort((a, b) => a - b);
    const paare = luecken.flatMap((a) => luecken.filter((b) => b > a && b - a < breit - 0.4).map((b) => [a, b]));
    // (gleich weit von der Mitte: das weiter auseinander)
    const guete = ([a, b]) => Math.abs((a + b) / 2 - mx) - (b - a) * 0.01;
    for (const paar of paare.sort((p, q) => guete(p) - guete(q))) {
      const masten = paar.map((x) => stelle('xmasMast', x, -uEnde - MAST_Z, 0));
      if (masten.every(Boolean)) {
        schild = add(markt.schild, (paar[0] + paar[1]) / 2, top, -uEnde, 0);
        break;
      }
      masten.filter(Boolean).forEach(weg);
    }
  }

  // Menschen: hinter jedem Tresen jemand, davor Gäste, dazu Stehtische zwischen Baum und Hütten
  const vor = (it, dx, dz) => {
    const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
    return [it.x + dx * c + dz * s, it.z - dx * s + dz * c];
  };
  const gaeste = markt.warm ? GAESTE_WARM : GAESTE;
  const amTisch = markt.warm ? AM_TISCH_WARM : AM_TISCH;
  let g = Math.floor(rnd() * gaeste.length);
  const kleid = (name) => {
    const { tints } = infoOf(name);
    return { tint: tints[Math.floor(rnd() * tints.length)] };
  };
  const lose = []; // Gäste und Tische in der Reihenfolge, in der sie kamen
  const dazu = (it) => it && lose.push(it);
  for (const [i, it] of huetten.entries()) {
    // (steht in der Hütte: darum ohne Prüfung)
    const [wx, wz] = vor(it, -0.15 + rnd() * 0.5, -0.05);
    const wirt = WIRTE[(i + erste) % WIRTE.length];
    add(wirt, wx, top + 0.13, wz, it.ry, kleid(wirt));
    const n = i < 4 ? 1 + Math.floor(rnd() * 2) : 1;
    // (an der ersten kauft Mini Adam ein: Dort schauen sie von der Seite zu, und vor dem Tresen bleibt Platz)
    const kauf = bucht && i === 0;
    for (let k = 0; k < n; k++) {
      const q = (n === 1 ? 0 : k ? 0.75 : -0.75) + (rnd() - 0.5) * 0.5;
      const dz = 2.35 + rnd() * 0.35;
      const dreh = (rnd() - 0.5) * 0.7;
      const seite = k ? 1 : -1;
      const [x, z] = kauf ? vor(it, seite * (1.62 + q * seite * 0.1), dz - 0.45) : vor(it, q, dz);
      const name = gaeste[g++ % gaeste.length];
      dazu(stelle(name, x, z, it.ry + Math.PI + (kauf ? seite * 0.75 + dreh * 0.4 : dreh), kleid(name)));
    }
  }
  for (const it of huetten.filter((q) => q.name.startsWith('xmasGluehwein')).slice(0, 2)) {
    const [x, z] = vor(it, 2.3, 4.0);
    const tisch = stelle('xmasTisch', x, z, 0);
    if (!tisch) continue;
    dazu(tisch);
    for (const [i, a] of [0.6, 2.9].entries()) dazu(stelle(amTisch[i], x + Math.sin(a) * 0.85, z + Math.cos(a) * 0.85, a + Math.PI, kleid(amTisch[i])));
  }
  // Was dort sonst noch liegt (der Papphaufen in Timmendorfer Strand): am Fuß des Baums, wo noch Platz ist
  if (baum) for (const name of markt.extra) [[-2.2, 3.9], [-2.2, -3.9], [0.4, 4.4], [0.4, -4.4], [-3.9, 0]].some(([dx, dz]) => stelle(name, baum.x + dx, baum.z + dz, toRoad(1) + 0.4));
  // Die Fangruppe behält ihren Platz am Brunnen: Notfalls gehen die Gäste, die zuletzt kamen
  while (mitFans && lose.length && !h.fans()) weg(lose.pop());

  // Lichterketten quer über die Straße: Vom Fahrersitz verdecken Spiegel und geparkte Autos den Platz bis kurz davor, an
  // ihnen sieht man den Markt schon beim Heranfahren. Sie hängen hoch über Wagen und Kamera (weihnachtsmarkt.js BOGEN)
  const strasse = h.strasse;
  const boegen = [];
  const mx = [1, -1].map((side) => sx(side, BOGEN.d));
  // im Weg sind den Masten alle Hüllen am Bordstein, der Kette darüber die Kronen, Laternenarme und Dächer über 4 m
  const luft = 0.25;
  const raum = [mx[1] - 1, mx[0] + 1, -strasse.len, 0];
  const unten = plan.items.filter(fest).map(huelle).filter((b) => touches(b, raum));
  const oben = plan.items.filter((it) => fest(it) && it.fp.h > 4).map((it) => aabb(it.fp)).filter((b) => touches(b, raum));
  const um = (name, x, u) => {
    const { w, d } = infoOf(name);
    return [x - w / 2 - luft, x + w / 2 + luft, -u - d / 2 - luft, -u + d / 2 + luft];
  };
  /** Hat bei u eine Lichterkette Platz? Beide Masten frei, und oben hängt sie in keiner Krone und keinem Laternenarm. */
  const bogenBei = (u) => {
    if (u < BOGEN.rand || u > strasse.len - BOGEN.rand || boegen.some((v) => Math.abs(v - u) < BOGEN.abstand * 0.6)) return false;
    if (strasse.leer.some((q) => u > q.u0 - 1 && u < q.u1 + 1)) return false;
    const amBoden = mx.map((x) => um('xmasLichtmast', x, u));
    const darueber = um('xmasBogen', (mx[0] + mx[1]) / 2, u);
    if (unten.some((q) => amBoden.some((b) => touches(q, b))) || oben.some((q) => touches(q, darueber))) return false;
    const masten = mx.map((x) => add('xmasLichtmast', x, top, -u, 0));
    if (!masten.every((it) => h.frei(it))) {
      masten.forEach(weg);
      return false;
    }
    // (in Augenhöhe stehen nur die Masten: Darunter fahren Wagen durch, und der Fahrer sieht den Brunnen)
    add('xmasBogen', (mx[0] + mx[1]) / 2, top, -u, 0).fp.thin = masten[0].fp;
    boegen.push(u);
    return true;
  };
  // Geparkte Autos vor und hinter der Parklücke (der Besitzer am 22.12.2026: „Bei den Weihnachtsmärkten sollen einige Autos
  // parken. Für Mini Adam ist aber immer eine Lücke frei“). Vor einer Einfahrt oder Querstraße steht keines
  const autos = [];
  const amRand = bucht ? plan.items.filter(fest).map(huelle).filter((b) => touches(b, [sx(1, 0), bucht.rand, -strasse.len, 0])) : [];
  /** Auto name mit dem Heck bei u, seine rechte Seite aussen Meter hinter dem Bordstein; null: Dort ist kein Platz. */
  const parke = (name, u, aussen = AUTOS.aussen) => {
    const { w, d } = infoOf(name);
    const u1 = u + d;
    if (strasse.leer.some((q) => q.side > 0 && u < q.u1 + AUTOS.tor && u1 > q.u0 - AUTOS.tor)) return null;
    const it = add(name, sx(1, aussen - w / 2), top, -(u + u1) / 2, Math.PI, kleid(name));
    const b = aabb(it.fp);
    const rundum = [b[0], b[1], b[2] - luft, b[3] + luft];
    if (amRand.some((q) => touches(q, rundum)) || !h.frei(it)) {
      weg(it);
      return null;
    }
    amRand.push(b);
    unten.push(b);
    autos.push({ name, u0: u, u1 });
    return it;
  };
  if (bucht && !bucht.sicht) {
    const passt = AUTOS.vor.filter((name) => bucht.u0 - AUTOS.rand - infoOf(name).d >= uc + AUTOS.ab);
    const name = passt[Math.floor(rnd() * passt.length)];
    parke(name, bucht.u0 - AUTOS.rand - infoOf(name).d, AUTOS.platz);
  }
  if (bucht) {
    const bis = bucht.u1 + AUTOS.bis;
    const imOrt = plan.items.filter((it) => infoOf(it.name).kind === 'car' && it.x > sx(1, 0) && -it.z > bucht.u1 && -it.z < bis).length;
    let da = 0;
    for (let u = bucht.u1 + AUTOS.rand; u < (da + imOrt < AUTOS.dahinter ? bis : da ? 0 : bucht.u1 + AUTOS.nah); u += 0.1) {
      // (passt das ausgesuchte nicht, dann vielleicht ein kleines)
      if (!parke(AUTOS.alle[Math.floor(rnd() * AUTOS.alle.length)], u) && !parke('carSmall', u)) continue;
      da++;
      u = autos[autos.length - 1].u1 + AUTOS.abstand[0] + rnd() * (AUTOS.abstand[1] - AUTOS.abstand[0]);
    }
  }
  // Das Parkschild steht kurz vor dem ersten Auto, hinter der Reihe der Laternen; sein Platz am Bordstein geht vor
  let parkschild = null;
  const anfangP = bucht ? Math.min(bucht.u0, ...autos.map((a) => a.u0)) - PARKEN.vor : 0;
  for (let k = 0; bucht && !parkschild && k <= PARKEN.suche; k += 0.2) {
    const it = add('xmasParken', sx(1, PARKEN.d), top, -(anfangP - k), 0);
    const b = aabb(it.fp);
    if (unten.some((q) => touches(q, b)) || !h.frei(it)) weg(it);
    else {
      parkschild = it;
      unten.push(b);
    }
  }
  // (hinter der Bucht darf die erste weiter suchen: So hängt auch am Startort eine voraus)
  for (const [anfang, dir, n, suche] of [[strasse.u0 - 2, -1, BOGEN.davor, BOGEN.suche], [Math.max(strasse.u1 + 2, bucht ? bucht.u1 + 1.5 : 0), 1, BOGEN.dahinter, BOGEN.suche + (bucht ? 8 : 0)]]) {
    // (die nächste zählt von der vorigen weiter; findet eine keinen Platz, bleibt ihre Stelle leer)
    let u = anfang;
    for (let i = 0; i < n; i++, u += dir * BOGEN.abstand) {
      // (erst vom Platz weg; stehen dort überall Autos, dann ein Stück zurück zur vorigen hin)
      const zurueck = i ? BOGEN.abstand * 0.4 : 0;
      for (let k = 0; k <= suche + zurueck; k += 0.5) {
        const v = u + dir * (k <= suche ? k : suche - k);
        if (!bogenBei(v)) continue;
        u = v;
        break;
      }
    }
  }

  plan.markt = { u0: sq.u0, u1: sq.u1, baum: baum ? { x: baum.x, z: baum.z } : null, huetten: huetten.map(({ name, x, z, ry }) => ({ name, x, z, ry })), schild: schild ? { name: schild.name, x: schild.x, z: schild.z } : null, boegen, bucht: bucht ? { u0: bucht.u0, u1: bucht.u1, schild: parkschild ? { x: parkschild.x, z: parkschild.z } : null, autos } : null };
}
