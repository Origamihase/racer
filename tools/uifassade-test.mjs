// Wächter der UI-Fassade: Das Spiel (src/game) ruft seine Anzeigen über g.ui / this.ui auf, im Browser ist das die
// Fassade uiFacade in src/main.js. Die Prüfstände geben dem Game eigene Attrappen mit allen Methoden – fehlt eine
// in der Fassade, fällt das erst im echten Spiel auf. So brach seit dem 29.11. jedes Streamende ohne neues Gebot mit
// „ui.studioDurchsage is not a function“ ab (studio.announce, „Keine Gebote mehr“), gefunden bei der Messfahrt zu
// Audit 4, Befund 5. Hier muss jede aufgerufene Methode in der Fassade stehen.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as espree from 'espree';

const HIER = dirname(fileURLToPath(import.meta.url));
const SRC = join(HIER, '..', 'src');
const fehler = [];

const dateien = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? dateien(p) : p.endsWith('.js') ? [p] : [];
  });

/** Namen der Methoden, die ein Quelltext über g.ui / this.ui / game.ui aufruft (auch mit ?.). */
export const aufrufe = (text) => {
  const out = new Set();
  for (const m of text.matchAll(/\b(?:g|this|game)\.ui\.([A-Za-z_$][\w$]*)\s*(?:\?\.)?\(/g)) out.add(m[1]);
  return out;
};

/** Schlüssel des Objekts uiFacade in main.js. */
export const fassade = (text) => {
  const start = text.indexOf('const uiFacade = {');
  if (start < 0) return null;
  const ende = text.indexOf('\n};', start);
  const körper = text.slice(start, ende);
  return new Set([...körper.matchAll(/^\s{2}([A-Za-z_$][\w$]*)\s*:/gm)].map((m) => m[1]));
};

const gerufen = new Map();
for (const f of dateien(join(SRC, 'game'))) {
  for (const name of aufrufe(readFileSync(f, 'utf8'))) if (!gerufen.has(name)) gerufen.set(name, f.slice(SRC.length + 1));
}
const keys = fassade(readFileSync(join(SRC, 'main.js'), 'utf8'));
if (!keys) fehler.push('const uiFacade = { … } in src/main.js nicht gefunden');
else {
  for (const [name, wo] of gerufen) if (!keys.has(name)) fehler.push(`${wo} ruft ui.${name}(…), die Fassade uiFacade in src/main.js hat es nicht`);
}
if (gerufen.size < 15) fehler.push(`nur ${gerufen.size} UI-Methoden gefunden – sucht das Muster noch richtig?`);

/** Parameter einer Liste, nur auf oberster Ebene getrennt (ein zerlegtes Objekt { a, b } ist einer). */
export const parameter = (liste) => {
  const out = [];
  let tiefe = 0;
  let cur = '';
  for (const c of liste) {
    if ('([{'.includes(c)) tiefe++;
    else if (')]}'.includes(c)) tiefe--;
    if (c === ',' && tiefe === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
};

/**
 * Weiterleitungen der Fassade, die weniger Werte weiterreichen, als die Anzeige in src/ui/ui.js annimmt: [Schlüssel,
 * weitergereicht, angenommen]. (Code-Audit 11 R37-B1, 20.12.2026: brunnenTV: (n, name, rubrik) => ui.brunnenTV(n, name,
 * rubrik) ließ das Logo der Sprachversion fallen – die Bauchbinde sagte nie „FountainTV“; die Attrappen der Prüfstände
 * nehmen jedes Argument an, so fiel es nur im echten Spiel auf.)
 */
export const zuKurz = (mainText, uiText) => {
  const start = mainText.indexOf('const uiFacade = {');
  if (start < 0) return [];
  const körper = mainText.slice(start, mainText.indexOf('\n};', start));
  const out = [];
  for (const m of körper.matchAll(/^\s{2}([A-Za-z_$][\w$]*):\s*\(([^)]*)\)\s*=>\s*ui\.([A-Za-z_$][\w$]*)\((.*)\),?\s*$/gm)) {
    const sig = new RegExp('^  ' + m[3].replace(/\$/g, '\\$') + '\\(([^\\n]*)\\)\\s*\\{', 'm').exec(uiText);
    if (!sig) continue;
    const will = parameter(sig[1]).length;
    const gibt = parameter(m[4]).length;
    if (gibt < will) out.push([m[1], gibt, will]);
  }
  return out;
};
const uiText = readFileSync(join(SRC, 'ui', 'ui.js'), 'utf8');
for (const [k, gibt, will] of zuKurz(readFileSync(join(SRC, 'main.js'), 'utf8'), uiText)) {
  fehler.push(`uiFacade.${k} reicht ${gibt} Werte weiter, ui.${k} in src/ui/ui.js nimmt ${will} – der Rest geht verloren`);
}
// (Gegenprobe: die alte Weiterleitung der Bauchbinde fällt auf, eine vollständige nicht)
{
  const ui = '  brunnenTV(n, name = \'\', rubrik = \'\', logo = \'\') {\n  chat({ name, text, bot }) {\n';
  const alt = zuKurz('const uiFacade = {\n  brunnenTV: (n, name, rubrik) => ui.brunnenTV(n, name, rubrik),\n  chat: (m) => ui.chat(m),\n};', ui);
  const neu = zuKurz('const uiFacade = {\n  brunnenTV: (n, name, rubrik, logo) => ui.brunnenTV(n, name, rubrik, logo),\n};', ui);
  if (!(alt.length === 1 && alt[0][0] === 'brunnenTV' && !neu.length)) fehler.push('Gegenprobe: die verkürzte Weiterleitung fiel nicht auf');
}

// Gegenprobe: eine gerufene Methode, die der Fassade fehlt, fällt auf
const probeAufrufe = aufrufe('g.ui.studio(a); this.ui.studioDurchsage?.(b, c);');
const probeFassade = fassade('const uiFacade = {\n  studio: (t, d) => ui.studio(t, d),\n};');
if (!(probeAufrufe.has('studioDurchsage') && probeFassade.has('studio') && !probeFassade.has('studioDurchsage'))) fehler.push('Gegenprobe: die fehlende Methode fiel nicht auf');

// --- der Szenen-Kontext (src/scenes/context.js) --------------------------------------------------------------------------
// Dasselbe eine Tür weiter: Die Szenen, Kameras und die Prüfschnittstelle lesen aus m, was main.js mit setSceneContext
// hineinlegt. Fehlt dort ein Name, ist er still undefined. (Gefunden von Codex, 23.12.2026: window.__MA.road war bei ?debug
// immer undefined; Code-Audit 11 R71-A17)

/** Geht durch einen Syntaxbaum; f(n) === false lässt aus, was darunter liegt. */
const gehe = (n, f) => {
  if (!n || typeof n.type !== 'string' || f(n) === false) return;
  for (const k in n) for (const c of Array.isArray(n[k]) ? n[k] : [n[k]]) if (c && typeof c.type === 'string') gehe(c, f);
};
const baum = (text) => espree.parse(text, { ecmaVersion: 'latest', sourceType: 'module', loc: true });

/** Namen, die ein Modul aus m liest (m.name und const { name } = m) → Zeile. Ein eigenes m einer Funktion zählt nicht. */
export const ausKontext = (text) => {
  const out = new Map();
  const ast = baum(text);
  if (!ast.body.some((n) => n.type === 'ImportDeclaration' && /\bcontext\.js$/.test(n.source.value) && n.specifiers.some((s) => s.local.name === 'm'))) return out;
  const merke = (key) => !out.has(key.name) && out.set(key.name, key.loc.start.line);
  gehe(ast, (n) => {
    if (n.params && n.params.some((p) => p.type === 'Identifier' && p.name === 'm')) return false;
    if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && n.object.name === 'm') merke(n.property);
    if (n.type === 'VariableDeclarator' && n.init && n.init.type === 'Identifier' && n.init.name === 'm' && n.id.type === 'ObjectPattern') for (const p of n.id.properties) if (p.key) merke(p.key);
    return true;
  });
  return out;
};

/** Namen, die main.js in den Kontext legt. */
export const imKontext = (text) => {
  const out = new Set();
  gehe(baum(text), (n) => {
    if (n.type === 'CallExpression' && n.callee.name === 'setSceneContext') for (const p of n.arguments[0].properties) if (p.key) out.add(p.key.name);
  });
  return out;
};

const kontext = imKontext(readFileSync(join(SRC, 'main.js'), 'utf8'));
let gelesen = 0;
for (const f of dateien(SRC)) {
  for (const [name, zeile] of ausKontext(readFileSync(f, 'utf8'))) {
    gelesen++;
    if (!kontext.has(name)) fehler.push(`${f.slice(SRC.length + 1)}:${zeile} liest m.${name}, setSceneContext in src/main.js gibt es nicht hinein`);
  }
}
if (gelesen < 200) fehler.push(`nur ${gelesen} Namen aus dem Szenen-Kontext gefunden – sucht das Muster noch richtig?`);
// (Gegenprobe: ein fehlender Name fällt auf, das m einer Pfeilfunktion nicht)
{
  const gibt = imKontext('setSceneContext({ game, get state() { return state; } });');
  const liest = [...ausKontext("import { m } from '../scenes/context.js';\nconst { game, road } = m;\nif (m.state) list.map((m) => m.text);").keys()];
  if (liest.filter((k) => !gibt.has(k)).join() !== 'road') fehler.push(`Gegenprobe: aus dem Kontext fehlen „${liest.filter((k) => !gibt.has(k)).join()}“ statt „road“`);
}

for (const f of fehler) console.log(`FEHLER: ${f}`);
if (fehler.length) process.exit(1);
console.log(`uifassade-test: ${gerufen.size} UI-Methoden aus src/game, alle in der Fassade; ${gelesen} Namen aus dem Szenen-Kontext, alle darin`);
