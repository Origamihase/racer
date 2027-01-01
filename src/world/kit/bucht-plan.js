// Die Parklücke hinter dem Brunnenplatz (world/xxl/marktbucht.js) im Ortsplan: was auf dem Platz im Weg steht, was in der
// Lücke stünde, die geparkten Autos davor und dahinter und das Parkschild. Rein rechnerisch und für beide gleich, die dort
// stehen können: im Advent der Weihnachtsmarkt (weihnachtsmarkt-plan.js), sonst ein Laden (platzladen-plan.js).
import { aehnlich } from './parkreihe.js';

/** Boden: Darauf darf alles stehen */
export const BODEN = /^(pavement|plaza|lawn)/;
/** Grundfläche dessen, woran Mini Adam einkauft (Hütte und Laden, samt Dachüberstand). */
export const BREIT = 3.9;
export const TIEF = 3.46;
/** So weit bleibt es um einen Mast und zwischen zwei Autos frei. */
export const LUFT = 0.25;
/** So weit hinter dem Bordstein stehen die Laternen eines Orts. */
export const LATERNEN = 0.45;
// Parkschild: so weit vor dem ersten Auto und vom Bordstein (hinter der Reihe der Laternen, vor dem Gehweg). drohne: Steht vor
// der Lücke kein Auto, dann wenigstens so weit vor ihr. Die Drohne folgt dem geparkten Wagen 1,3 m vor der Lücke, genau in
// der Höhe des P (main/kameras.js): Bei 0,5 m stand es 80 cm vor ihr und verdeckte beim Ein- und Ausparken alles.
const PARKEN = { vor: 0.5, d: 1.35, suche: 1.6, drohne: 1.9 };
// Geparkte Autos auf dem Streifen am Bordstein. aussen: So weit hinter ihm ist ihre rechte Seite – weiter rechts geht, wer
// einen Hund an der Leine hat (layout.js planWalkers). Eines steht vor der Parklücke, noch am Platz, wo niemand geht:
// platz – dort etwas weiter rechts, so bleibt beim Einlenken mehr Luft (weiter als 2,16 m steht im Ort keines), rand – so dicht an der Lücke, ab – sein Heck
// frühestens so weit hinter der Mitte des Platzes (davor steht noch eine Laterne des Brunnens). Dahinter eines gleich hinter
// ihr (höchstens nah Meter) und weitere, bis dort mit denen des Orts auf bis Metern wenigstens dahinter stehen. abstand:
// zwischen zweien, tor: so weit neben einer Einfahrt, luft: so weit bis
// zu einem Auto des Orts, bunt: So viele Meter weit steht unter den zwei nächsten auf jeder Seite keines in einem ähnlichen Lack
const AUTOS = { aussen: 2.1, platz: 2.15, rand: 0.2, ab: 6.3, vor: ['carSmall', 'carCompact'], alle: ['carSmall', 'carCompact', 'carCompact', 'carEstate', 'carSedan', 'carVan'], nah: 3, dahinter: 2, bis: 30, abstand: [1, 2], tor: 0.5, luft: 0.75, bunt: 40 };
/** Die Autos, nach deren Maßen buchtPlan fragt (für den Vorlauf in layout.js planOrt). */
export const BUCHT_AUTOS = new Set(AUTOS.alle);

/**
 * Der Hauptplatz sq des Plans plan, wie ihn Markt und Laden brauchen (h: siehe weihnachtsmarkt-plan.js planMarkt): Was dort
 * im Weg steht, als Hüllen – eine Laterne nur mit ihrem Mast, der Arm hängt über den Dächern, ein Baum mit seiner Krone.
 * Jede ist nur einmal gerechnet, und auf dem Platz zählt nur, was dorthin reicht: Der Plan entsteht während der Fahrt in
 * einem Bild. Was von plan.items weichen soll, bevor der Platz gefragt wird, muss vorher weg sein.
 */
export function platzPlan(plan, { sq, add, sx, top, aabb, touches, infoOf, frei: nachRegeln }) {
  const fest = (it) => it.fp.h > top + 0.3 && !BODEN.test(it.name);
  const istBaum = (it) => infoOf(it.name).kind === 'tree';
  const huelle = (it) => aabb(istBaum(it) ? it.fp : (it.fp.thin ?? it.fp));
  const amPlatz = (it) => it.x > sx(1, sq.d0) && it.x < sx(1, sq.d1) && -it.z > sq.u0 && -it.z < sq.u1;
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
    if (b[0] >= hof[0] && b[1] <= hof[1] && b[2] >= hof[2] && b[3] <= hof[3] && frei(b) && nachRegeln(it)) {
      merke(it);
      return it;
    }
    weg(it);
    return null;
  };
  /** Was auf dem Platz in das Rechteck w × d um (x, z) ragt und gut(it) erfüllt, weicht. */
  const weicht = (x, z, w, d, gut) => {
    const b = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    for (const [it, q] of [...imWeg]) if (touches(q, b) && amPlatz(it) && gut(it)) weg(it);
  };
  /**
   * Was in der Parklücke stünde: Eine Laterne (in Bad Hersfeld) rückt auf den Gehweg gleich dahinter. Alles andere kommt weg:
   * ein geparktes Auto des Orts, ein Blumenkübel (in Mdina), ein Alleebaum (in Köln) – hinter der Lücke ragte seine Krone in
   * die Häuser (kronen-test, Frankfurt), und er verdeckte, was dort steht. Er zählt mit seinem Stamm: Unter der Krone parken
   * Autos.
   */
  const raeume = (bucht) => {
    const flaeche = [sx(1, 0), bucht.rand, -bucht.u1, -bucht.u0];
    for (const it of plan.items.filter((q) => q.fp.h > top + 0.05 && !BODEN.test(q.name) && touches(aabb(q.fp.thin ?? q.fp), flaeche))) {
      weg(it);
      if (infoOf(it.name).kind !== 'lamp') continue;
      const { name, y, z, ry, tint } = it;
      merke(add(name, bucht.rand + LATERNEN, y, z, ry, { tint }));
    }
  };
  return { fest, istBaum, huelle, amPlatz, imWeg, weg, stelle, weicht, raeume };
}

/** Kleidung oder Lack für den Baustein name, nach dem Zufall rnd. */
export const kleidung = (infoOf, rnd) => (name) => {
  const { tints } = infoOf(name);
  return { tint: tints[Math.floor(rnd() * tints.length)] };
};
/** Der Punkt dx neben und dz vor dem Baustein it. */
export const davor = (it, dx, dz) => {
  const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
  return [it.x + dx * c + dz * s, it.z - dx * s + dz * c];
};

/**
 * Autos und Parkschild an der Parklücke bucht ({ u0, u1, rand, sicht: davor parkt kein Auto }). „Bei den Weihnachtsmärkten
 * sollen einige Autos parken. Für Mini Adam ist aber immer eine Lücke frei“ (der Besitzer am 22.12.2026). Vor einer Einfahrt
 * oder Querstraße steht keines.
 * platz: platzPlan; h: wie dort; schild: Baustein des Parkschilds; kleid: kleidung; unten: Hüllen dessen, was am Bordstein
 * steht (die Autos und das Schild kommen dazu), gehalten: Hüllen der Stellen, die der Ort in einer Allee für Lichterketten
 * freihält (sonst null).
 * Ergebnis: { u0, u1, schild: { x, z } oder null, autos: [{ name, u0, u1 }] }.
 */
export function buchtPlan(plan, bucht, { platz, h, schild, kleid, unten, gehalten }) {
  const { uc, add, sx, top, aabb, touches, infoOf, rnd, strasse } = h;
  const autos = [];
  // (in der Allee der Großstadt parken sie unter den Kronen, zwischen den Stämmen)
  const stehtAmRand = gehalten ? (it) => aabb(it.fp.thin ?? it.fp) : platz.huelle;
  const amRand = [...plan.items.filter(platz.fest).map(stehtAmRand), ...(gehalten ?? [])].filter((b) => touches(b, [sx(1, 0), bucht.rand, -strasse.len, 0]));
  // Die Autos auf dieser Seite, in der Reihenfolge des Plans: einmal gesucht, denn gefragt wird für jede Stelle, alle 10 cm eine
  // (Code-Audit 11, R84-A189, 1.1.2027: Dafür ging jedes Mal der ganze Ort durch, bis zu 37 ms in einem Bild)
  const wagen = plan.items.filter((q) => infoOf(q.name).kind === 'car' && q.x > sx(1, 0));
  /** Auto name mit dem Heck bei u, seine rechte Seite aussen Meter hinter dem Bordstein; null: Dort ist kein Platz. */
  const parke = (name, u, aussen = AUTOS.aussen) => {
    const { w, d } = infoOf(name);
    const u1 = u + d;
    if (strasse.leer.some((q) => q.side > 0 && u < q.u1 + AUTOS.tor && u1 > q.u0 - AUTOS.tor)) return null;
    const lack = kleid(name);
    const [z, weit] = [-(u + u1) / 2, (q) => Math.abs(q.z + (u + u1) / 2)];
    const reihe = wagen.filter((q) => weit(q) < AUTOS.bunt).sort((p, q) => weit(p) - weit(q));
    if (reihe.some((q) => weit(q) < (infoOf(q.name).d + d) / 2 + AUTOS.luft)) return null;
    const bunt = reihe.filter((q) => q.name !== 'carDelivery');
    const nahe = [...bunt.filter((q) => q.z > z).slice(0, 2), ...bunt.filter((q) => q.z <= z).slice(0, 2)];
    const { tints } = infoOf(name);
    const ab = tints.indexOf(lack.tint);
    const tint = [...tints.slice(ab), ...tints.slice(0, ab)].find((t) => !nahe.some((q) => aehnlich(q.tint, t))) ?? lack.tint;
    const it = add(name, sx(1, aussen - w / 2), top, z, Math.PI, { ...lack, tint });
    const b = aabb(it.fp);
    const rundum = [b[0], b[1], b[2] - LUFT, b[3] + LUFT];
    if (amRand.some((q) => touches(q, rundum)) || !h.frei(it)) {
      platz.weg(it);
      return null;
    }
    wagen.push(it);
    amRand.push(b);
    unten.push(b);
    autos.push({ name, u0: u, u1 });
    return it;
  };
  if (!bucht.sicht) {
    const passt = AUTOS.vor.filter((name) => bucht.u0 - AUTOS.rand - infoOf(name).d >= uc + AUTOS.ab);
    const name = passt[Math.floor(rnd() * passt.length)];
    if (name) parke(name, bucht.u0 - AUTOS.rand - infoOf(name).d, AUTOS.platz);
  }
  const bis = bucht.u1 + AUTOS.bis;
  const imOrt = plan.items.filter((it) => infoOf(it.name).kind === 'car' && it.x > sx(1, 0) && -it.z > bucht.u1 && -it.z < bis).length;
  let da = 0;
  for (let u = bucht.u1 + AUTOS.rand; u < (da + imOrt < AUTOS.dahinter ? bis : da ? 0 : bucht.u1 + AUTOS.nah); u += 0.1) {
    // (passt das ausgesuchte nicht, dann vielleicht ein kleines)
    if (!parke(AUTOS.alle[Math.floor(rnd() * AUTOS.alle.length)], u) && !parke('carSmall', u)) continue;
    da++;
    u = autos[autos.length - 1].u1 + AUTOS.abstand[0] + rnd() * (AUTOS.abstand[1] - AUTOS.abstand[0]);
  }
  // Das Parkschild steht kurz vor dem ersten Auto, hinter der Reihe der Laternen; sein Platz am Bordstein geht vor
  let parkschild = null;
  const anfang = Math.min(bucht.u0 - PARKEN.drohne, ...autos.map((a) => a.u0 - PARKEN.vor));
  for (let k = 0; !parkschild && k <= PARKEN.suche; k += 0.2) {
    const it = add(schild, sx(1, PARKEN.d), top, -(anfang - k), 0);
    const b = aabb(it.fp);
    if (unten.some((q) => touches(q, b)) || !h.frei(it)) platz.weg(it);
    else {
      parkschild = it;
      unten.push(b);
    }
  }
  return { u0: bucht.u0, u1: bucht.u1, schild: parkschild ? { x: parkschild.x, z: parkschild.z } : null, autos };
}

/** Aus 30 m soll kein Mast vor dem P oder dem Dachzeichen stehen. Der schmale Mast
 * trifft in der Höhe alle drei Zeilen, deshalb genügt im Plan die Sichtachse von oben.
 * Das P steht immer mit der Vorderseite (+z) zur Anfahrt. Im Advent zählt
 * das Zeichen der ersten Markthütte, auch wenn sie seitlich am Platz steht. */
export function sichtAufLaden(plan, haus, bucht, platz, h) {
  const { infoOf, segHitsBox, auge, aabb, touches, strasse } = h;
  const schild = plan.markt.bucht.schild;
  // EYE im Cockpit sitzt 37 cm links der Spurmitte und 27 cm hinter der Wagenmitte.
  const von = 30.27 - bucht.u0;
  // (bei Ed Debbie’s ist es die hohe rote Fahne an der Ecke, bei allen anderen sitzt es in der Mitte)
  const { zeichenZ: offset, zeichenX: quer = 0 } = infoOf(haus.name);
  const [sin, cos] = [Math.sin(haus.ry), Math.cos(haus.ry)];
  const x = haus.x + sin * offset + cos * quer;
  const dach = haus.z + cos * offset - sin * quer;
  // Das Dachzeichen hat Tiefe. Zum Mittelpunkt des Modells etwas Spiel lassen.
  const vorP = (fp, z) => schild && segHitsBox(auge, z, schild.x, schild.z + 0.05, fp);
  const verdeckt = (fp) => segHitsBox(auge, von, x, dach, fp, 0.1) || vorP(fp, von);
  for (const it of plan.items) {
    if (!it.fp.thin || it.x < auge || it.x > x || it.z > von || it.z < haus.z - 1 ||
        infoOf(it.name).kind !== 'lamp' || !verdeckt(it.fp.thin)) continue;
    const fest = plan.items.filter((q) => q !== it && platz.fest(q)).map(platz.huelle);
    const start = it.z;
    // Ist das P aus 15 m frei, muss es auch nach dem Versetzen frei sein (Gifhorn).
    const nahFrei = !vorP(it.fp.thin, von - 15);
    const passt = (dz) => {
      const z = start + dz;
      const thin = { ...it.fp.thin, cz: z };
      if (verdeckt(thin) || (nahFrei && vorP(thin, von - 15))) return false;
      if (strasse.leer.some((q) => q.side > 0 && -z + thin.hd > q.u0 && -z - thin.hd < q.u1)) return false;
      const b = aabb(thin);
      if (b[0] < bucht.rand && b[3] > -bucht.u1 && b[2] < -bucht.u0) return false;
      if (fest.some((q) => touches(b, q))) return false;
      const fp = { ...it.fp, cz: it.fp.cz + dz, thin };
      if (!h.frei({ ...it, z, fp })) return false;
      it.z = z;
      it.fp = fp;
      return true;
    };
    for (let d = 0.5; d <= 3; d += 0.5) if (passt(-d) || passt(d)) break;
  }
}
