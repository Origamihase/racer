// Flussnamen in der großen Karte (View) und im Überblick des Navis (TiltView).
import { waterAlong, waterLabelOk } from './navroute.js';
import { drawRiverName, FONT } from './symbols.js';

/** Neben der Brücke zuerst beide Richtungen versuchen, bei belegtem Platz etwas weiter flussauf oder -ab.
 * In avoid stehen die Grenzen der Ortsnamen, Schilder und schon gesetzten Flussnamen in Bildpunkten. */
export function drawWaterLabel(ctx, view, theme, r, style, avoid, top = 0) {
  if (!waterLabelOk(r, view.scale)) return;
  ctx.font = `italic 600 ${style.size}px ${FONT}`;
  const half = ctx.measureText(r.name).width / 2;
  const room = (style.room + half) / view.scale;
  const river = r.ri >= 0;
  const reach = half + style.size / 2 + 3;
  let crowded = false;
  for (const dir of river ? [1, -1, 2, -2] : [1]) {
    if (dir === 2 && !crowded) break;
    const p = river ? waterAlong(r, dir * room) : { x: r.x, y: r.y + room * 0.6, dx: 1, dy: 0 };
    if (!p) continue;
    // In der flachen Karte gilt überall der Maßstab 1, im Navi ändert er sich mit der Tiefe.
    const [x, y, scale] = view.toScreen(p.x, p.y, [0, 0, 1]);
    if (!(scale > 0) || x < -reach || x > view.w + reach || y < (top || -reach) || y > view.h + reach) continue;
    const [tx, ty, depth] = view.toScreen(p.x + p.dx * room * 0.2, p.y + p.dy * room * 0.2, [0, 0, 1]);
    if (!(depth > 0)) continue;
    const angle = Math.atan2(ty - y, tx - x);
    const size = style.upright ? Math.round(style.size * style.upright(scale)) : style.size;
    const s = Math.abs(Math.sin(angle));
    const c = Math.abs(Math.cos(angle));
    const rx = c * half + s * size / 2 + 3;
    const ry = s * half + c * size / 2 + 3;
    if (avoid.some(([x0, y0, x1, y1]) => x0 < x + rx && x1 > x - rx && y0 < y + ry && y1 > y - ry)) {
      crowded = true;
      continue;
    }
    avoid.push([x - rx, y - ry, x + rx, y + ry]);
    drawRiverName(ctx, r.name, x, y, angle, size, theme.seaText, theme.sea);
    return;
  }
}
