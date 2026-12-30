// Kleine Gasse hinter dem Ladepark. Sie gehört zum Ortsplan wie die übrige Stadttiefe,
// auch beim Ausparken und wenn der Wagen hier zum Nachladen hält.
import { hashString, mulberry32 } from '../../util.js';
import { weighted } from './steckbrief.js';

// Wie viel vom Blick über den Hof ist schon belegt? In der Großstadt stehen hinter
// der Nachbarbucht schon Türme, auf dem Dorf oft nur ein Baum. Eine schmale Fassade
// in einer Lücke genügt dort, wo eine ganze Reihe den letzten Himmel verdecken würde.
// 32 Richtungen im freien Teil des Titelbilds (CHARGE_TITLE in scenes/start.js, 16:9).
export function hofblick(park) {
  const x = park.x - 1.3;
  const z = -park.u + 1.35;
  const grenze = (dx, dz) => Math.round(32 * (0.18 + (5.5 * dz + 2.55 * dx) / Math.max(0.01, 5.5 * dx - 2.55 * dz) / 1.44) / 0.67);
  return ([l, r, a, b]) => {
    if (l < park.park[1] || Math.hypot((l + r) / 2 - x, (a + b) / 2 - z) > 130) return 0;
    const von = Math.max(0, grenze((a < z ? l : r) - x, a - z));
    const bis = Math.min(32, grenze((b > z ? l : r) - x, b - z));
    return bis > von ? (-1 << von) & (-1 >>> (32 - bis)) : 0;
  };
}

function breite(mask) {
  let n = 0;
  for (; mask; mask &= mask - 1) n++;
  return n;
}

const HAUS = {
  dorf: ['hinterDorf1', 'hinterDorf2', 'hinterDorf3'],
  klein: ['hinterStadt4', 'hinterDorf2', 'hinterAlt'],
  stadt: ['hinterStadt2', 'hinterAlt', 'hinterStadt1', 'hinterStadt3'],
  gross: ['hinterStadt3', 'hinterStadt1', 'hinterStadt2'],
};

export function* ladeviertel({ plan, prof, infoOf, aabb, frei, stellen, hund, size }) {
  const { charge: park, place } = plan;
  const rnd = mulberry32(hashString('Ladepark ' + (place.key ?? place.name)));
  const wahl = (a) => a[Math.floor(rnd() * a.length)];
  const bild = hofblick(park);
  let belegt = 0;
  for (const it of plan.items) {
    if (it.fp?.h > 3 && it.fp.cx > park.park[1]) belegt |= bild(aabb(it.fp));
  }
  const ziel = 20 + Math.floor(rnd() * 3);
  const x0 = park.park[1];
  const richtung = -Math.PI / 2;
  const bau = (name, x, u, ry = richtung, y = 0) => {
    const info = infoOf(name);
    const farben = info.hinter && prof.walls.length ? prof.walls : info.tints;
    const tint = farben?.length ? wahl(farben) : null;
    const roof = info.roofCol !== undefined && prof.roofs.length ? weighted(prof.roofs, rnd()) : null;
    return stellen(name, x, y, -u, ry, { tint, roof, ladehof: true });
  };

  // Erst eine regionale Fassade, dann versetzt eine zweite Reihe. Unter mehreren
  // freien Parzellen die wählen, die den schönsten Durchblick lässt.
  const ort = prof.looks[0][0];
  const vorn = {
    gruenderzeit: 'hinterGruender', fachwerk: 'hinterBalken', alpine: 'hinterAlm', brick: 'hinterBackstein',
  }[ort] ?? wahl(HAUS[size]);
  const hinten = size === 'gross' ? wahl(['hinterHoch1', 'hinterHoch2', 'hinterBuero']) : wahl(HAUS[size]);
  const links = rnd() < 0.5 ? -1 : 1;
  for (const [i, name] of [vorn, hinten, 'hinterAlt'].entries()) {
    if (i > 1 && breite(belegt) >= 20) break;
    const { w, d } = infoOf(name);
    const reihe = x0 + (i === 0 ? 11 : i === 1 ? 24 : 9) + rnd() * 2;
    const mitte = park.u + 4 + (i === 0 ? links : -links) * (3 + rnd() * 2);
    const soll = i ? ziel : Math.min(ziel - 3, breite(belegt) + 12);
    let beste;
    // Ein Hochhaus kann weiter hinten stehen. Bleibt es zu dicht am Park,
    // verschwindet hinter der breiten Fassade die ganze Lücke zum Nachbarn.
    for (const x of i === 1 && size === 'gross' ? [reihe, reihe + 9] : [reihe]) {
      for (let j = -10; j <= 10; j++) {
        const u = mitte + j * 2;
        const b = [x, x + d, -u - w / 2, -u + w / 2];
        const maske = bild(b);
        if (!maske) continue;
        const n = breite(belegt | maske);
        const note = Math.max(0, n - 23) * 5 + Math.abs(n - soll) + Math.abs(j) * 0.24 + (x - reihe) * 0.12;
        if ((!beste || note < beste.note) && frei(b)) beste = { x, u, note, maske };
      }
    }
    if (beste && (breite(belegt | beste.maske) <= 24 || breite(belegt) < 18)) {
      bau(name, beste.x, beste.u);
      belegt |= beste.maske;
    }
    yield;
  }

  // Gärtchen und Spazierweg an der Rückseite des Ladeparks. Der Hund sitzt wie
  // bei den Spaziergängern am Gehweg am Ende der Leine, auch in der Fernform.
  const x = x0 + 2;
  const u = park.u + rnd() * 2 - 1;
  if (frei([x - 1.5, x + 1.5, -u - 10, -u + 10])) {
    bau('gartenPfad', x, u);
    const spaziert = rnd() < 0.55;
    const person = spaziert ? 'gassi_stand' : wahl(['frau_wave', 'mann_wave', 'fan_wave']);
    const ry = richtung - rnd() * 0.6;
    const mensch = bau(person, x - 0.3, u + 1 + rnd() * 5, ry, 0.06);
    if (spaziert) bau('dog', mensch.x + hund[0] * Math.cos(ry) + hund[2] * Math.sin(ry),
      -mensch.z + hund[0] * Math.sin(ry) - hund[2] * Math.cos(ry), ry, 0.06);
  }
  yield;
  const baum = wahl(prof.trees.length ? prof.trees : ['streetTree', 'streetTreeTall', 'streetTree2']);
  const info = infoOf(baum);
  const r = Math.max(info.w, info.d) / 2;
  for (const seite of [links, -links]) {
    const bx = x0 + 7;
    const bu = park.u + seite * 5;
    const b = [bx - r, bx + r, -bu - r, -bu + r];
    if (frei(b) && breite(belegt | bild(b)) <= 23) {
      bau(baum, bx, bu, rnd() * 2 * Math.PI);
      belegt |= bild(b);
    } else {
      const h = [bx - 0.4, bx + 0.4, -bu - 4, -bu + 4];
      if (frei(h)) bau('gartenHecke', bx, bu);
    }
  }
}
