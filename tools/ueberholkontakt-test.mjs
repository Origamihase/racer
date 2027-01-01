// Beim Ausscheren zählt der schräg stehende Spieler auch neben einem Wagen,
// der stur auf seiner Spur bleibt (#541). Echter Tempomat, Lenkung und Verkehr.
import assert from 'node:assert/strict';
import { buehne, LANE, KMH } from './lib/verkehrslabor.mjs';
import { Player } from '../src/game/player.js';
import { CAR_TYPES } from '../src/models/autotypen.js';
import { form, L } from '../src/models/teslaForm.js';

// Gegenrechnung für einen geraden Nachbarn. Ein freier Streifen quer oder
// längs eines der Wagen schließt einen Kontakt aus.
function luft(p, c) {
  const x = Math.abs(c.x - p.x) - c.w / 2;
  const s = Math.abs(c.s - p.s) - c.len / 2;
  const cos = Math.abs(Math.cos(p.yaw)), sin = Math.abs(Math.sin(p.yaw));
  const dx = c.x - p.x, ds = c.s - p.s;
  const quer = dx * Math.cos(p.yaw) - ds * Math.sin(p.yaw);
  const laengs = ds * Math.cos(p.yaw) + dx * Math.sin(p.yaw);
  return Math.max(
    x - (p.w * cos + p.len * sin) / 2,
    s - (p.len * cos + p.w * sin) / 2,
    Math.abs(quer) - (p.w + c.w * cos + c.len * sin) / 2,
    Math.abs(laengs) - (p.len + c.len * cos + c.w * sin) / 2
  );
}

// Ein Punkt auf der geraden Flanke 1,25 m vor dem Heck des Transporters
// liegt beim Streifer in Mini Adams vorderem Kotflügel, auch ohne Spiegel.
function streifer(p, e) {
  const x = e.dx - Math.sign(e.dx) * CAR_TYPES.transporter.half;
  const s = e.ds - CAR_TYPES.transporter.L / 2 + 1.25;
  const u = L / 2 - s * Math.cos(p.yaw) - x * Math.sin(p.yaw);
  const quer = x * Math.cos(p.yaw) - s * Math.sin(p.yaw);
  assert.ok(u > 0 && u < L / 2 && form(u, quer, 0.55) < -0.01, 'Streifer ohne Berührung an der Flanke');
}

function fahrt(kind, hz, tempo, davor, hin, zurueck, rechts, zaehlt) {
  const p = new Player();
  p.reset({});
  p.configure({ laneAssist: 'aus', curveAssist: 'aus', cruise: true });
  p.s = p.sFar = 1000;
  p.x = LANE(rechts ? 2 : 3);
  p.speed = p.cruiseSet = tempo * KMH;
  const b = buehne({ spieler: p, keim: 4 });
  const c = b.auto(p.s + 40, rechts ? 3 : 2, davor, { kind, bleibt: true });
  let gerade;
  for (let i = 1; i <= 8 * hz; i++) {
    const d = c.s - p.s;
    if (d < -10) break;
    const steer = (rechts ? 1 : -1) * (d <= zurueck ? -1 : d <= hin ? 1 : 0);
    p.update(1 / hz, { steer, throttle: 0, brake: 0 });
    const e = b.tr.update(1 / hz, i / hz, p, b.env).find(ev => ev.type === 'crash');
    assert.equal(c.gier, 0);
    if (gerade === undefined && Math.abs(c.s - p.s) < (p.len + c.len) / 2 - 0.05
        && Math.abs(c.x - p.x) < (p.w + c.w) / 2 - 0.08) gerade = luft(p, c);
    if (e) {
      if (kind === 'transporter') streifer(p, e);
      assert.equal(p.collide(e, zaehlt), zaehlt);
      assert.ok(luft(p, c) > 0.04, 'Die Wagen stecken nach dem Stoß noch ineinander');
      return { gerade, zone: e.zone };
    }
  }
  assert.ok(c.s - p.s < -10, 'Das Überholen ist noch nicht abgeschlossen');
  return { gerade };
}

for (const rechts of [false, true]) for (const zaehlt of [false, true]) {
  const lage = [rechts ? 'rechts' : 'links', zaehlt ? 'mit' : 'ohne', 'Wertung'].join(' ');
  for (const [art, hz, v, davor, hin, zurueck, frei] of [
    ['kompakt', 20, 60, 30, 0.5, -3, 0.14],
    ['kompakt', 20, 140, 80, 5.25, -Infinity, 0.02],
    ['suv', 60, 60, 30, 14.5, -Infinity, 0.38],
  ]) {
    const r = fahrt(art, hz, v, davor, hin, zurueck, rechts, zaehlt);
    assert.ok(r.gerade > frei, art + ' ' + v + ' erreicht die enge Stelle nicht mehr, Abstand ' + r.gerade);
    assert.ok(!r.zone, art + ' ' + lage + ' meldet Schaden bei freier Fahrt');
  }
  // Umgekehrt übersehen die Straßenachsen den echten seitlichen Streifer.
  const r = fahrt('transporter', 60, 50, 30, 5.5, 19 / 6, rechts, zaehlt);
  assert.equal(r.gerade, undefined, 'Streifer auch ohne Lenkwinkel erfasst');
  assert.equal(r.zone, rechts ? 'right' : 'left', 'Transporter ' + lage);
}
console.log('16 Überholfahrten mit Tempomat, je Seite mit und ohne Wertung');
