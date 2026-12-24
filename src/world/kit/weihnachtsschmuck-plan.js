// Ein vorhandener Platzbaum wechselt sein Kleid. Erst nach der ganzen Ortsplanung,
// damit auch die Fußgänger, Parkplätze und späteren Häuser dieselben bleiben.
import { hashString, mulberry32 } from '../../util.js';
import { KETTE, kettenImWeg, kettenStellen } from './weihnachtsmarkt-plan.js';

const ANZAHL = { dorf: 6, klein: 12, stadt: 16, gross: 24 };
const LATERNE = new Set(['lampOld', 'lampModern', 'lampDdr', 'lampGas']);

// Eine Kette am Platz, in größeren Orten auch auf der Weiterfahrt und an den
// Ortseingängen. Wo Bäume oder Einfahrten im Weg sind, bleibt die Straße frei.
function lichtbogen(plan, h) {
  const { strasse, sx, top, touches, add, frei } = h;
  const zufall = mulberry32(hashString('Lichter ' + plan.place.key));
  const n = { dorf: zufall() < 0.5 ? 0 : 1, klein: 1 + Math.floor(zufall() * 2), stadt: 3, gross: 4 }[plan.size];
  if (!n) return 0;
  const stoert = kettenImWeg(plan.items, { ...h, len: plan.len });
  const x = [1, -1].map((s) => sx(s, KETTE.d));
  const [hw, hd] = KETTE.mast.map((l) => l / 2);
  // (die Parklücke vor dem Laden, bucht-plan.js: Dort parkt Mini Adam rückwärts ein)
  const luecke = plan.markt?.bucht;
  const verstellt = (u) => !!luecke && u > luecke.u0 - 1.5 && u < luecke.u1 + 1.5;
  const stellen = [];
  function suche(von, bis) {
    return kettenStellen({
      strasse: { ...strasse, u0: von, u1: bis }, bucht: null, sx, touches, stoert,
      frei: (u) => (u < strasse.u0 || u > strasse.u1) && !verstellt(u) && stellen.every((v) => Math.abs(u - v) > 18) &&
        x.every((cx) => frei({ name: 'xmasLichtmast', fp: { cx, cz: -u, hw, hd, ang: 0, h: 6.4 } })),
    });
  }
  const amPlatz = suche(strasse.u0, strasse.u1);
  const nimm = (u) => {
    if (u !== undefined && stellen.length < n && stellen.every((v) => Math.abs(u - v) > 18)) stellen.push(u);
  };
  nimm(amPlatz.find((u) => u < strasse.u0));
  nimm(amPlatz.find((u) => u > strasse.u1));
  for (const rand of [0.12 + 0.1 * zufall(), 0.8 + 0.1 * zufall()]) {
    if (stellen.length >= n) break;
    const ort = plan.len * rand;
    // Bei dichten Alleen kann ein ganzer Straßenzug besetzt sein.
    for (const versatz of [0, -95, 95]) {
      const u = ort + versatz;
      const [stelle] = suche(u, u);
      if (stelle === undefined) continue;
      nimm(stelle);
      break;
    }
  }
  for (const u of amPlatz) nimm(u);
  for (const u of stellen) {
    const [mast] = x.map((cx) => add('xmasLichtmast', cx, top, -u, 0));
    add('xmasBogen', (x[0] + x[1]) / 2, top, -u, 0).fp.thin = mast.fp;
  }
  return stellen.length;
}

export function planSchmuck(plan, h) {
  const { add, infoOf, frei, abstand, footprint } = h;
  const { x, u } = plan.gehweg.mitte;
  const platz = plan.squares[0];
  const baeume = plan.items.filter((it) => it.x >= x && -it.z >= platz.u0 && -it.z <= platz.u1 && infoOf(it.name).kind === 'tree');
  // Am Start und beim mehrjährigen Maibaum steht die Tanne an der hinteren Ecke des Platzes.
  const tanne = infoOf('xmasTree');
  baeume.sort((a, b) => Math.hypot(a.x - x, a.z + u) - Math.hypot(b.x - x, b.z + u));
  // In Brüssel am Start steht der Obststand dicht an der letzten freien Ecke.
  // Nur dort, wo keine der Stellen passt, rückt die Tanne vom Stand ins Platzinnere.
  for (const versatz of [0, 3]) {
    const baum = baeume.find((b) => {
      const it = { name: 'xmasTree', x: b.x - versatz, y: b.y, z: b.z, ry: 0 };
      it.fp = footprint(it, tanne);
      return it.x >= x && frei(it) && !plan.items.some((p) => p !== b && p.fp.h > 0.25 && abstand(p.fp.thin ?? p.fp, it.x, it.z) < tanne.r + 0.03);
    });
    if (baum) {
      baum.x -= versatz;
      baum.name = 'xmasTree';
      baum.ry = 0;
      baum.fp = footprint(baum, tanne);
      break;
    }
  }

  // Acht Laternensterne kosten höchstens so viel wie ein Bogen mit beiden Masten.
  const boegen = lichtbogen(plan, h);
  const sterne = Math.min(ANZAHL[plan.size], 8 * (5 - boegen));
  // Vom Platz aus in beide Richtungen. Die Fahnen in den Stadtfarben bleiben frei.
  const fahnen = plan.items.filter((it) => it.name === 'lampBanner');
  const lampen = plan.items.filter((it) => LATERNE.has(it.name) && Math.abs(it.ry) === Math.PI / 2);
  lampen.sort((a, b) => Math.abs(a.z + u) - Math.abs(b.z + u));
  const bucht = plan.markt?.bucht;
  let n = 0;
  for (const mast of lampen) {
    // Auf der Ladenseite den Blick auf das blaue P und das Dachzeichen freilassen.
    // In den letzten 30 m vor der Lücke wandert der Stern zur nächsten freien Laterne.
    if (bucht && mast.x >= h.sx(1, 0) && -mast.z >= bucht.u0 - 30 && -mast.z <= bucht.u1) continue;
    if (fahnen.some((f) => f.x === mast.x && f.z === mast.z)) continue;
    const seitlich = mast.x - 0.6 * Math.sin(mast.ry);
    const y = mast.y + 2.37;
    if (plan.items.some((p) => p !== mast && p.y + p.fp.h > y && abstand(p.fp, seitlich, mast.z) < 0.66)) continue;
    const it = add('adventsStern', seitlich, y, mast.z, mast.ry);
    if (!frei(it)) plan.items.pop();
    else if (++n === sterne) break;
  }
}
