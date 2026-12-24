// Die kleinen Anzeigen der Fahrt (src/ui/drive-hud.js) ohne Browser (Audit 5, Befund 6: die Datei hatte keinen
// Prüfstand): node tools/drivehud-test.mjs
// Schadensanzeige: Herzen, Farbe je Zone, Pflaster nach einer Reparatur, Kratzer der Leitplanke, Hüpfen beim Rempler,
// grünes Leuchten bei der Reparatur, Warnung beim letzten Herz, Beschriftung; sie fasst das DOM nur an, wenn sich etwas
// geändert hat. Tempomat-Schild: „Tempomat 130“, solange er ein Tempo hält, sonst versteckt.
import { node, installDom } from './lib/fakedom.mjs';
import { Damage, ZONES } from '../src/game/damage.js';

installDom();
// SVG-Knoten wie normale Knoten (das kleine DOM kennt keine Namensräume)
document.createElementNS = (ns, tag) => node(tag);
const { DamageBadge, CruiseBadge, ZONE_COLORS } = await import('../src/ui/drive-hud.js');

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

// ---------- Schadensanzeige ----------
const row = node('div');
const icon = node('span');
icon.className = 'stat-icon';
row.querySelector = (sel) => (sel === '.stat-icon' ? icon : null);
const value = node('span');
const badge = new DamageBadge(row, value);
ok(row.classList.contains('dmg-row') && icon.classList.contains('dmg-icon'), 'Zeile oder Symbol ohne ihre Klassen');
ok(icon.kids.length === 1 && icon.kids[0].tag === 'svg', 'kein Wagen von oben im Symbol');
for (const z of ZONES) ok(badge.zone[z] && badge.plaster[z], `Zone ${z} fehlt in der Zeichnung`);

const d = new Damage(3);
badge.update(d);
ok(value.textContent === '♥♥♥', `heil: Herzen „${value.textContent}“`);
for (const z of ZONES) ok(badge.zone[z].attrs.fill === ZONE_COLORS[0], `heil: Zone ${z} in ${badge.zone[z].attrs.fill}`);
for (const z of ZONES) ok(badge.plaster[z].style.display === 'none', `heil: Pflaster auf ${z}`);
ok(row.title === 'Karosserie: alles heil', `heil: Beschriftung „${row.title}“`);
ok(!row.classList.contains('dmg-pop'), 'heil: Symbol hüpft schon');

// nichts geändert: das DOM bleibt unberührt
value.textContent = 'unberührt';
badge.update(d);
ok(value.textContent === 'unberührt', 'ohne Änderung schreibt die Anzeige trotzdem neu');

// ein Rempler vorn
d.hit('front');
badge.update(d);
ok(value.textContent === '♥♥♡', `nach dem Rempler: Herzen „${value.textContent}“`);
ok(badge.zone.front.attrs.fill !== ZONE_COLORS[0], 'nach dem Rempler: Front noch heil gefärbt');
ok(badge.zone.rear.attrs.fill === ZONE_COLORS[0], 'nach dem Rempler vorn: Heck mitgefärbt');
ok(row.classList.contains('dmg-pop'), 'nach dem Rempler: Symbol hüpft nicht');
ok(row.title.startsWith('Karosserie: ') && row.title !== 'Karosserie: alles heil', `nach dem Rempler: Beschriftung „${row.title}“`);

// Kratzer der Leitplanke links: nur sichtbar, solange die Zone sonst heil ist
ok(d.scrape('left') === 1, 'Leitplanke: kein Kratzer links gezählt');
badge.update(d);
ok(badge.scratch.left.style.display === '', 'Kratzer links nicht zu sehen');
ok(badge.scratch.right.style.display === 'none', 'Kratzer rechts zu sehen, obwohl dort nichts war');

// Reparatur: Pflaster und grünes Leuchten
d.repair(1);
badge.update(d);
ok(d.repairs === 1 && d.patches.length === 1, `Reparatur nicht gezählt (${d.repairs}, ${d.patches.length} Pflaster)`);
ok(d.patches.length === 1 && badge.plaster[d.patches[0].zone].style.display === '', 'nach der Reparatur kein Pflaster');
ok(row.classList.contains('dmg-heal') && !row.classList.contains('dmg-pop'), 'nach der Reparatur kein grünes Leuchten');

// Die Beschriftung sagt „alles heil“ nur zu einem Wagen, an dem das Symbol weder Kratzer noch Pflaster zeigt. (Der
// Eigentümer, 24.12.2026: „Das Sprachstudio meldet „kein Kratzer“, aber das Auto hat definitiv Kratzer abbekommen.“
// Beim Nachsehen gefunden: Hier stand mit Kratzern der Leitplanke dasselbe)
{
  const titel = (tun) => {
    const w = new Damage(3);
    tun(w);
    badge.update(w);
    return row.title;
  };
  const kratzer = titel((w) => w.scrape('left'));
  const pflaster = titel((w) => (w.hit('front'), w.repair(1)));
  const beides = titel((w) => (w.hit('front'), w.repair(1), w.scrape('right')));
  const heil = titel(() => {});
  ok(kratzer === 'Karosserie: nur Kratzer' && beides === kratzer, `mit Kratzern: Beschriftung „${kratzer}“, repariert und mit Kratzern „${beides}“`);
  ok(pflaster === 'Karosserie: repariert, mit Pflaster', `repariert: Beschriftung „${pflaster}“`);
  ok(heil === 'Karosserie: alles heil', `wieder ein heiler Wagen: Beschriftung „${heil}“`);
}

// letztes Herz
const d2 = new Damage(3);
d2.hit('front');
d2.hit('rear');
badge.update(d2);
ok(value.textContent === '♥♡♡', `zwei Rempler: Herzen „${value.textContent}“`);
ok(row.classList.contains('dmg-last'), 'beim letzten Herz keine Warnung');
ok(!row.classList.contains('dmg-pop'), 'Wechsel auf einen anderen Schaden (neue Fahrt) lässt das Symbol hüpfen');
badge.update(null);
ok(value.textContent === '♥♡♡', 'update(null) ändert die Anzeige');

// ---------- Tempomat ----------
const trow = node('div');
const cruise = new CruiseBadge(trow);
ok(trow.kids.includes(cruise.el), 'Tempomat-Schild nicht in der Zeile');
cruise.update({ cruiseSet: null });
ok(cruise.el.classList.contains('hidden') && cruise.el.textContent === '', 'Tempomat aus: Schild sichtbar');
cruise.update({ cruiseSet: 130 / 3.6 });
ok(!cruise.el.classList.contains('hidden') && cruise.el.textContent === 'Tempomat 130', `Tempomat 130: Schild „${cruise.el.textContent}“`);
cruise.update({ cruiseSet: undefined });
ok(cruise.el.classList.contains('hidden'), 'Tempomat wieder aus: Schild bleibt sichtbar');

console.log(`drivehud-test: ${checks - fails}/${checks} Prüfungen gut`);
if (fails) process.exit(1);
