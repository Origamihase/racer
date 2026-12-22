// Die fünf Reisegebiete der Weltansicht. Die Anker bleiben auch dann an ihrem Platz,
// wenn ein weiterer Ort hinzukommt. Anzahlen und Besuchsstand kommen aus dem Spiel.
import { places, edges, nodes } from '../map/graph.js';
import { project, PLACE_BY_INDEX } from '../map/mapview.js';
import { FONT, fit, rrect } from '../map/symbols.js';
import { fountainName } from '../world/kit/layout.js';

const AREAS = [
  { title: 'Europa', ...project(50, 9), dx: -1, dy: -4 },
  { title: 'Nordamerika', ...project(42, -88), dx: -0.5, dy: -3.5, countries: ['US', 'CA', 'DO', 'MX'] },
  { title: 'Vorderasien', ...project(32, 36), dx: 3.5, dy: 2.5, countries: ['AM', 'JO'] },
  { title: 'Afrika', ...project(-34, 18), dx: 1, dy: 3, countries: ['ZA', 'CV'] },
  { title: 'Japan', ...project(36, 140), dx: -1, dy: -3.4, countries: ['JP'] },
];

export function travelAreas(visited) {
  const seen = new Set(visited);
  const areas = AREAS.map((a) => ({ ...a, count: 0, visited: 0, flights: new Set() }));
  const areaFor = (cc) => areas.find((a) => a.countries?.includes(cc)) || areas[0];
  // Die Frachtflüge gehen ab Frankfurt. Beim Öffnen eines Gebiets werden
  // nur die Verbindungen zu dessen Zielen eingeblendet.
  for (const e of edges) {
    if (e.kind === 'flug') areaFor(nodes[e.b].cc).flights.add(e.i);
  }
  for (const p of places) {
    const area = areaFor(p.cc);
    area.count++;
    if (seen.has(p.i)) area.visited++;
  }
  for (const a of areas) {
    a.sub = a.visited + ' von ' + a.count + ' Orten';
    a.active = a.visited > 0;
  }
  return areas;
}

/** Nur für die angehaltene Fahrt. Der Entfernungswert ist derselbe wie unten im Navi. */
export function tripLabels(nav) {
  const i = nav?.trip?.target;
  if (!nav?.route || !places[i]) return [];
  const dist = nav.instruction().toTarget;
  const sub = [dist, fountainName(places[i])].filter(Boolean).join(' · ');
  return [
    { ...nav.pose, title: 'Du bist hier', dx: 0, dy: -3 },
    { ...PLACE_BY_INDEX[i], title: places[i].name, sub, dx: 2, dy: 3, active: true },
  ];
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Beschriftungen in Bildschirmkoordinaten, die beim Zoomen lesbar bleiben.
 * Alternative Seiten freihalten, wenn zwei Anker nah beieinander liegen. */
export function drawMapLabels(ctx, v, labels, world, header = 0) {
  const small = v.h - header < (world ? 240 : 200);
  const size = Math.round(clamp(Math.min(v.w / 1920, v.h / 1080) * (world ? 33 : 26), small ? 12 : 14, 33));
  const titleFont = `700 ${size}px ${FONT}`;
  const subFont = `600 ${Math.max(12, size - 4)}px ${FONT}`;
  const top = header || (v.w < 600 ? 112 : 90);
  const right = v.w - 8;
  const bottom = v.h - 10;
  const maxText = Math.max(50, Math.min(20 * size, v.w * 0.8 - size, v.w - 78 - 1.5 * size));
  // Passt der Zieltext neben die Fahne, bleibt auch bei kurzen Nord-Süd-Fahrten
  // Platz für beide Schilder. Nur die zweite Zeile darf dafür kürzer werden.
  const subWidth = small && !world ? Math.min(maxText, (v.w - 70) / 2 - 4 * size) : maxText;
  const boxes = [];
  const pins = [];
  for (const a of labels) {
    const [x, y] = v.toScreen(a.x, a.y, [0, 0]);
    if (x >= 0 && x <= v.w && y >= 0 && y <= v.h) pins.push({ x, y, a });
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const { x, y, a } of pins) {
    ctx.font = titleFont;
    const name = fit(ctx, a.title, maxText);
    const tw = ctx.measureText(name).width;
    ctx.font = subFont;
    const sub = a.sub && fit(ctx, a.sub, subWidth);
    const w = Math.ceil(Math.max(tw, sub ? ctx.measureText(sub).width : 0) + 1.5 * size);
    const h = Math.ceil((sub ? 3 : 2) * size);
    const color = a.active ? '#006c6d' : '#102e40';
    const gap = size * 0.8;
    const side = w / (2 * size) + 1.6;
    const offsets = [[a.dx, a.dy], [0, -3], [0, 3], [side, 0], [-side, 0], [side, 3], [-side, -3]];
    if (world) offsets.push([0, -7], [0, 7], [side, -5], [-side, 5], [-side, -8], [-side, 8], [0, -11], [0, 11], [-2 * side, 5], [2 * side, 5], [-2 * side, -5], [2 * side, -5]);
    else {
      const nah = (h / 2 + gap + 1) / size;
      const oben = (h / 2 + 31) / size;
      // Oben am Kartenkopf die Lücke zur Fahne für das längere Zielschild lassen.
      if (!a.active && small && y - top < 3 * size) offsets.unshift([side, 0], [-side, 0]);
      offsets.push([0, -nah], [0, nah], [0, -oben], [-side, -oben], [side, -oben], [0, -5], [0, 5], [0, -7], [0, 7]);
    }
    for (const [dx, dy] of offsets) {
      let l = clamp(x + size * dx - w / 2, 8, right - w);
      const t = clamp(y + size * dy - h / 2, top, bottom - h);
      const b = t + h;
      const controlsY = v.h <= 500 ? v.h - 84 : v.h / 2;
      if (t < controlsY + 84 && b > controlsY - 84) {
        l = Math.min(l, v.w - 70 - w);
      }
      const r = l + w;
      if (t < top || l < 0) continue;
      if (boxes.some((q) => l < q.r + 5 && r > q.l - 5 && t < q.b + 5 && b > q.t - 5)) continue;
      if (pins.some((p) => p.x > l - gap && p.x < r + gap && p.y > t - gap && p.y < b + gap)) continue;
      // Nicht nur den Fußpunkt freihalten, sondern auch den Mast samt Tuch
      // (drawFlag in MapScreen.drawTrip mit Maßstab 0,75).
      if (!world && pins.some((p) => p.a.active && l < p.x + 18 && r > p.x - 2 && t < p.y && b > p.y - 29)) continue;
      boxes.push({ l, t, r, b, x, y, area: a });
      const cx = l + w / 2;
      const cy = t + h / 2;
      ctx.beginPath();
      // Der Richtungszeiger des Wagens und die Fahne bleiben vor der Linie sichtbar.
      const inset = world ? 0 : Math.min(0.5, 18 / Math.hypot(cx - x, cy - y));
      ctx.moveTo(x + (cx - x) * inset, y + (cy - y) * inset);
      ctx.lineTo(cx, cy);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(4, size * 0.2);
      ctx.stroke();
      ctx.lineWidth *= 0.55;
      ctx.strokeStyle = color;
      ctx.stroke();
      if (world) {
        ctx.beginPath();
        ctx.arc(x, y, Math.max(5, size * 0.3), 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
      ctx.fillStyle = color;
      ctx.shadowColor = '#14293938';
      ctx.shadowBlur = size / 3;
      ctx.shadowOffsetY = size / 6;
      rrect(ctx, l, t, w, h, size * 0.53);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff73';
      ctx.stroke();
      ctx.font = titleFont;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(name, cx, cy + 1 - (sub ? size * 0.53 : 0));
      if (sub) {
        ctx.font = subFont;
        ctx.fillStyle = '#a2f9ef';
        ctx.fillText(sub, cx, cy + size * 0.6 + 1);
      }
      break;
    }
  }
  ctx.restore();
  return boxes;
}
