// Ein vorhandener Platzbaum wechselt sein Kleid. Erst nach der ganzen Ortsplanung,
// damit auch die Fußgänger, Parkplätze und späteren Häuser dieselben bleiben.
const ANZAHL = { dorf: 6, klein: 12, stadt: 16, gross: 24 };
const LATERNE = new Set(['lampOld', 'lampModern', 'lampDdr', 'lampGas']);

export function planSchmuck(plan, { add, infoOf, frei, abstand, footprint }) {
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

  // Vom Platz aus in beide Richtungen. Die Fahnen in den Stadtfarben bleiben frei.
  const fahnen = plan.items.filter((it) => it.name === 'lampBanner');
  const lampen = plan.items.filter((it) => LATERNE.has(it.name) && Math.abs(it.ry) === Math.PI / 2);
  lampen.sort((a, b) => Math.abs(a.z + u) - Math.abs(b.z + u));
  let n = 0;
  for (const mast of lampen) {
    if (fahnen.some((f) => f.x === mast.x && f.z === mast.z)) continue;
    const seitlich = mast.x - 0.6 * Math.sin(mast.ry);
    const y = mast.y + 2.37;
    if (plan.items.some((p) => p !== mast && p.y + p.fp.h > y && abstand(p.fp, seitlich, mast.z) < 0.66)) continue;
    const it = add('adventsStern', seitlich, y, mast.z, mast.ry);
    if (!frei(it)) plan.items.pop();
    else if (++n === ANZAHL[plan.size]) break;
  }
}
