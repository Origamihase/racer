// Prüft die Discord-Fans (src/data-discord.js, src/game/discordfans.js): node tools/discordfans-test.mjs
// - Wer da ist: je Stream DISCORD_CFG.come von ihnen, nur Namen aus den Listen, je Saat dieselben, über viele Streams alle.
// - Was sie sagen: ihre Reaktion (Herz oder Daumen hoch) und ihre Antwort aus dem Discord, wörtlich, einmal je Stream und nur in
//   ihrem Moment (schnell erst nach DISCORD_CFG.fuer Sekunden über DISCORD_CFG.kmh; folge erst, wenn die Folge vorbei
//   ist); die Antwort von moonshiner1949 folgt auf Selinach1999_. Auch freie Spielsätze sind möglich.
// - Was sie geben (gibt): nur wer da ist, alle können VIP werden, so stehen sie im Abspann.
// - Zu Gast am Keksstand in Speyer (Issue 657): alle aus den Listen, jeder Name steht auf seinem Schild und klingt vorgelesen wie ein Name.
//   Mini Adam nennt sie, sie selbst sagen kein Wort: Einen Satz von ihnen gibt es dort nicht.
// - Eigener Zufall: Nichts davon zieht aus Math.random; im Spiel nimmt eine Spende, ein Abo oder ein VIP den Namen erst
//   nach dem gewürfelten (stream.js), so bleibt der übrige Stream gleich.
import { readFileSync } from 'node:fs';
import { nameBreak } from '../src/data.js';
import { thanksGroups } from '../src/ui/abspann.js';
import { DISCORD_ANTWORTEN, DISCORD_CFG, DISCORD_CHAT, DISCORD_NAMEN, DISCORD_VIPS, liesFanNamen } from '../src/data-discord.js';
import { ERLEBNISSE } from '../src/data-erlebnisse.js';
import { enden } from '../src/game/erlebnis.js';
import { StreamPart } from '../src/game/parts/stream.js';
import { DiscordFans } from '../src/game/discordfans.js';
import { schreibbar } from '../src/world/kit/leuchtschrift.js';

let failed = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    failed++;
    console.error('✗ ' + msg);
  }
};

// ihre Worte, wie sie im Discord stehen (Bildschirmfotos des Eigentümers, 19., 23. und 24.12.2026)
const HUT = '𝕹𝖔𝖈𝖙𝖍𝖔𝖗𝖎𝖘';
const WOERTLICH = {
  [HUT]: 'Ich ziehe meinen imaginären Hut vor deiner Leistung🫂🫂🫂',
  Der_miese_Friese: 'Über 120 km/h fahren und mal NICHT trödeln 😄',
  Jonny: 'ich liebe es 😄 so geil gemacht',
  'marionm-g': 'Wie genial! Richtig witzig 😄',
  Selinach1999_: 'des spiel istgut',
  moonshiner1949: 'und macht süchtig xd',
  Beathlin: 'Ich bin begeistert von der Liebe zum Detail ❤️',
};
const original = [...DISCORD_ANTWORTEN, ...DISCORD_VIPS.filter((a) => a.wann)];
ok(nameBreak(HUT) === HUT && HUT.normalize('NFKC') === 'Nocthoris', 'Der Anzeigename im Chat ist nicht vollständig');
const dank = thanksGroups({ vips: [HUT] });
ok(dank.find((g) => g.id === 'vips')?.names[0].name === HUT, 'VIP-Name im Abspann verloren');
const alleAntworten = original.flatMap((a) => (a.antwort ? [a, a.antwort] : [a]));
for (const [name, text] of Object.entries(WOERTLICH)) {
  const a = alleAntworten.find((x) => x.name === name);
  ok(a && a.text.includes(text), `${name}: nicht wörtlich (${a && a.text})`);
}
// Anzeigenamen nach den Bildschirmfotos bis zum 25.12.2026, unabhängig von der Auswahl im Spiel.
const HERZEN = ['Sash', 'Beathlin', 'Kante', 'chi a na aaa', 'Humpalumb', 'Selinach1999_', 'AmyTess', 'The__Micha__', 'CoiNiki', 'Vivi81', 'Sven', 'kaffee_mit_milc'];
const DAUMEN = ['OrigamiHase', 'Mainz'];
const NEU = [
  'TwisterDX/ Jens', 'Earthworm Yoe ॐ 🐛', 'Becca', 'Crystal_Soulvoice', '🎄 ⭐zinnia⭐ 🎄', 'Lesliie',
  'McFly', 'Jeannette', 'Bratwoscht', 'pn68_de', 'Herr_Watzmann', 'xxmanu64xx',
  'Trinity2403 🎀', 'Sister_Snipterm', 'Florian78',
];
const GRUEN = ['Nils', 'XNickHH', 'freilaurer', 'Tigerlady1988', ...NEU];
const vipNamen = thanksGroups({ vips: NEU }).find((g) => g.id === 'vips').names;
for (const [i, name] of NEU.entries()) {
  const fan = DISCORD_VIPS.find((f) => f.name === name);
  ok(fan?.reaktion === '💚' && !fan.wann && !fan.text, name + ' braucht sein grünes Herz und keine eigene Antwort');
  ok(vipNamen[i]?.name === name && nameBreak(name).replace(/[\u00ad\u200b]/g, '') === name, name + ' im Abspann oder Chat verändert');
}
// Mrmanno86 fragte im Discord nach dem Stream mit den Glückskeksen. Der Eigentümer, 29.12.2026, auf die Frage, ob er wie die anderen auch im
// Chat und im Abspann vorkommen soll: „ja, bitte“. Eine Reaktion von ihm gibt es nicht, also schickt er keine.
const OHNE = ['Mrmanno86'];
for (const name of OHNE) {
  const fan = DISCORD_VIPS.find((f) => f.name === name);
  ok(fan && !fan.reaktion && !fan.wann && !fan.text, name + ' fehlt oder schickt etwas, das er nie geschickt hat');
  ok(thanksGroups({ vips: [name] }).find((g) => g.id === 'vips')?.names[0].name === name, name + ' fehlt im Abspann');
}
const REAKTIONEN = [['❤', HERZEN], ['👍', DAUMEN], ['💚', GRUEN]];
const ALLE = new Set([...HERZEN, ...DAUMEN, ...GRUEN, ...OHNE, ...Object.keys(WOERTLICH)]);
ok(DISCORD_NAMEN.length === ALLE.size && DISCORD_NAMEN.every((n) => ALLE.has(n)), `DISCORD_NAMEN: ${DISCORD_NAMEN.length} statt ${ALLE.size}`);

// Zu Gast bei einem Erlebnis. Der Eigentümer, 29.12.2026: „Die Leute sollen sich abwechseln.“ Wer wann kommt, prüft erlebnisse-test.
const mitGaesten = Object.entries(ERLEBNISSE).filter(([, E]) => E.gaeste);
ok(mitGaesten.some(([key]) => key === 'glueckskekse'), 'Am Keksstand ist niemand aus dem Discord zu Gast');
for (const [key, E] of mitGaesten) {
  ok([...E.gaeste.namen].sort().join() === [...ALLE].sort().join(), `${key}: Nicht alle Discord-Fans kommen dran, oder jemand Fremdes`);
  // Genannt wird, wer gerade da ist, und nur von Mini Adam. Fest im Text steht kein Name, sonst käme derselbe wieder jedes Mal.
  const saetze = [...Object.values(E.akte).flatMap((a) => [...a.schritte, ...(a.chat ?? [])]), ...Object.values(E.wahlen).flatMap((w) => enden(w).flatMap((d) => d.danach))].filter((s) => s.t);
  for (const { t, w } of saetze) {
    ok(!t.includes('{gast}') || w === 'adam', `${key}: ${w ?? 'Der Chat'} nennt den Gast: „${t}“`);
    const fest = OHNE.concat(HERZEN, GRUEN, DAUMEN).find((n) => t.includes(n));
    ok(!fest, `${key}: ${fest} steht fest im Text: „${t}“`);
  }
  ok(!Object.entries(E.leute).flat().some((x) => ALLE.has(x)), `${key}: Einer der Gäste redet, einen Satz von ihm gibt es nicht`);
}
for (const name of ALLE) {
  const schild = schreibbar(name);
  ok(/[A-Za-z]{2}/.test(schild) && name.normalize('NFKC').includes(schild.trim()), `${name}: Auf dem Schild steht „${schild}“`);
  // Was die Stimme liest: keine Ziffern, Unterstriche und Zeichen, die sie buchstabiert oder verschluckt
  const stimme = liesFanNamen(`${name}, hier`);
  ok(stimme.endsWith(', hier'), `${name}: Die Stimme liest „${stimme}“`);
}
ok(liesFanNamen('Mrmanno86, hier') === 'Mister Manno sechsundachtzig, hier', `Die Stimme liest „${liesFanNamen('Mrmanno86')}“`);
// Die Zahl der Gäste passt zur Größe der Liste. Nicht jeden Abend alle und keinen bevorzugen.
const anteil = (DISCORD_CFG.come[0] + DISCORD_CFG.come[1]) / (2 * ALLE.size);
ok(anteil > 0.35 && anteil < 0.36, 'Anteil je Fan und Stream ' + anteil);
const reaktion = (s) => REAKTIONEN.some(([zeichen]) => s.text === zeichen);

function spiel() {
  const g = { t: 0, tv: null, charging: null, player: { kmh: 0 }, queue: [], said: [] };
  g.later = (at, fn) => g.queue.push({ at: g.t + at, fn });
  g.crewBadge = StreamPart.prototype.crewBadge;
  g.chat = (text, name, opts) => g.said.push({ t: g.t, text, name, badge: opts?.badge });
  g.tick = (dt) => {
    g.t += dt;
    g.fans.update(dt);
    const due = g.queue.filter((q) => q.at <= g.t);
    g.queue = g.queue.filter((q) => q.at > g.t);
    for (const q of due.sort((a, b) => a.at - b.at)) q.fn();
  };
  g.fans = new DiscordFans(g);
  return g;
}

// Math.random gesperrt: Die Fans würfeln nur mit ihrem eigenen Zufall
const echt = Math.random;
Math.random = () => {
  throw new Error('Math.random');
};
const gesehen = new Set();
const vips = new Set();
const subs = new Set();
const schreiber = new Set();
const spielsatz = (s) => DISCORD_CHAT.folge.includes(s.text) || DISCORD_CHAT.zuschlag.includes(s.text);
const imChat = new Set();
let antworten = 0;
const einmal = { sub: 0, vip: 0 };
try {
  for (let seed = 1; seed <= 300; seed++) {
    const g = spiel();
    g.fans.reset(seed);
    const here = g.fans.here.map((f) => f.name);
    ok(here.length >= DISCORD_CFG.come[0] && here.length <= DISCORD_CFG.come[1] && new Set(here).size === here.length, `Saat ${seed}: ${here}`);
    ok(here.every((n) => ALLE.has(n) && g.fans.ist(n)), `Saat ${seed}: unbekannter Name ${here}`);
    here.forEach((n) => gesehen.add(n));
    const h2 = spiel();
    h2.fans.reset(seed);
    ok(h2.fans.here.map((f) => f.name).join() === here.join(), `Saat ${seed}: nicht dieselben`);
    // ein Stream: erst langsam, dann eine Folge, dann schnell, eine Durchsage, ein Zuschlag – jeder Moment zweimal
    for (let i = 0; i < 600; i++) g.tick(0.5);
    ok(!g.said.some((s) => !reaktion(s)), `Saat ${seed}: Antwort ohne ihren Moment: ${g.said.map((s) => s.text)}`);
    g.player.kmh = 140;
    g.tv = {};
    for (let i = 0; i < 20; i++) g.tick(0.5);
    ok(!g.said.some((s) => !reaktion(s)), `Saat ${seed}: schnell in der Folge oder Folge noch nicht vorbei`);
    g.tv = null;
    g.player.kmh = 100;
    for (let i = 0; i < 20; i++) g.tick(0.5);
    g.player.kmh = 140;
    for (let i = 0; i < 6; i++) g.tick(0.5);
    for (let k = 0; k < 2; k++) {
      g.fans.moment('durchsage', 3);
      g.fans.moment('zuschlag', 2.5);
      g.tv = {};
      g.tick(0.5);
      g.tv = null;
      for (let i = 0; i < 60; i++) g.tick(0.5);
    }
    for (let i = 0; i < 1000; i++) g.tick(1);
    for (const [zeichen, namen] of REAKTIONEN) {
      const ist = g.said.filter((s) => s.text === zeichen).map((s) => s.name).sort();
      const soll = here.filter((n) => namen.includes(n)).sort();
      ok(ist.join() === soll.join(), `Saat ${seed}: ${zeichen} von ${ist} statt ${soll}`);
    }
    for (const s of g.said) {
      imChat.add(s.name);
      if (s.text === '💚') ok((s.badge === 'MOD') === (s.name === 'Nils'), `Saat ${seed}: falsches Mod-Abzeichen für ${s.name}`);
    }
    const saetze = g.said.filter(spielsatz);
    ok(new Set(saetze.map((s) => s.text)).size === saetze.length, `Saat ${seed}: Satz wiederholt`);
    ok(new Set(saetze.map((s) => s.name)).size === saetze.length, `Saat ${seed}: derselbe Fan zweimal am Wort`);
    for (const s of saetze) {
      schreiber.add(s.name);
      ok(here.includes(s.name) && s.text.split(' ').length >= 4, `Saat ${seed}: ${s.name} mit „${s.text}“`);
      ok((s.badge === 'MOD') === (s.name === 'Nils'), `Saat ${seed}: falsches Mod-Abzeichen für ${s.name}`);
    }
    const texte = g.said.filter((s) => !reaktion(s) && !spielsatz(s));
    for (const a of original) {
      const n = texte.filter((s) => s.name === a.name).length;
      ok(n === (here.includes(a.name) ? 1 : 0), `Saat ${seed}: ${a.name} schrieb ${n}-mal`);
      if (a.antwort) {
        const m = texte.filter((s) => s.name === a.antwort.name);
        const vor = texte.find((s) => s.name === a.name);
        ok(m.length === (vor ? 1 : 0) && (!vor || m[0].t > vor.t), `Saat ${seed}: ${a.antwort.name} ohne oder vor ${a.name}`);
      }
    }
    antworten += texte.length;
    for (const s of texte) ok(Object.entries(WOERTLICH).some(([n, t]) => n === s.name && s.text.includes(t)), `Saat ${seed}: ${s.name}: ${s.text}`);
    // was sie geben
    const geber = [];
    const je = { spende: [], sub: [], gift: [], vip: [] };
    for (let i = 0; i < 80; i++) for (const art of ['spende', 'sub', 'gift', 'vip']) {
      const n = g.fans.gibt(art);
      if (n) geber.push(n);
      if (n) je[art].push(n);
    }
    // ein eigenes Abo und neu VIP: jeder höchstens einmal je Stream (Code-Audit 11 R20-D2)
    for (const art of ['sub', 'vip']) ok(new Set(je[art]).size === je[art].length, `Saat ${seed}: ${art} doppelt: ${je[art].filter((n, i) => je[art].indexOf(n) !== i)}`);
    einmal.sub += je.sub.length;
    einmal.vip += je.vip.length;
    ok(geber.every((n) => here.includes(n)), `Saat ${seed}: Fremde geben: ${geber}`);
    ok(here.every((n) => geber.includes(n)), `Saat ${seed}: nicht jeder gab etwas (${here} / ${[...new Set(geber)]})`);
    for (const name of je.vip) vips.add(name);
    for (const name of je.sub) subs.add(name);
    for (const name of [...DAUMEN, ...GRUEN, HUT, 'Sash', 'moonshiner1949']) {
      ok(!je.spende.includes(name) && !je.gift.includes(name), `Saat ${seed}: ${name} sollte weder spenden noch Abos verschenken`);
    }
  }
  // Jeder Spielsatz hat seinen Anlass. Bei einem Funkloch, einer neuen Folge oder einem Ladestopp schweigt der Fan.
  for (const wann of ['folge', 'zuschlag']) {
    for (const pause of [{}, { funkloch: 1 }, { charging: true }, { tv: {} }]) {
      const probe = spiel();
      probe.fans.reset(99);
      probe.fans.offen = [];
      probe.fans.moment(wann);
      Object.assign(probe, pause);
      probe.tick(5);
      ok(Object.keys(pause).length ? !probe.said.length : probe.said.length === 1 && DISCORD_CHAT[wann].includes(probe.said[0].text), `${wann}: unpassender Spielsatz in ${JSON.stringify(pause)}`);
    }
  }
  // schnell zählt nur am Stück: kurz über, kurz unter, nie lang genug
  const g = spiel();
  for (let seed = 1; !g.fans.here.some((f) => f.name === 'Der_miese_Friese'); seed++) g.fans.reset(seed);
  for (let i = 0; i < 400; i++) {
    g.player.kmh = i % 6 < 5 ? 140 : 90;
    g.tick(0.5);
  }
  ok(!g.said.some((s) => s.name === 'Der_miese_Friese'), 'Der_miese_Friese schreibt schon bei kurzen Spitzen');
  g.player.kmh = 140;
  for (let i = 0; i < 20; i++) g.tick(0.5);
  ok(g.said.some((s) => s.name === 'Der_miese_Friese'), 'Der_miese_Friese schreibt nicht bei langem Tempo über 125');
  ok(g.fans.gibt('nichts') === null, 'unbekannte Art gibt einen Namen');
  // gibt würfelt immer gleich oft – einmal, ob ein Fan gibt, und gibt einer, einmal wer –, auch wenn für Abo oder VIP
  // keiner mehr in Frage kommt: Sonst verschöbe sich die Folge der Fans (ihre Momente, ihre Herzen) mit jedem Abo
  const z = spiel();
  z.fans.reset(7);
  const echtRnd = z.fans.rnd;
  let wuerfe = 0;
  z.fans.rnd = () => (wuerfe++, echtRnd());
  for (let i = 0; i < 200; i++) for (const art of ['sub', 'vip', 'spende']) {
    const vor = wuerfe;
    z.fans.gibt(art);
    ok(wuerfe - vor >= 1 && wuerfe - vor <= 2, `gibt(${art}): ${wuerfe - vor} Würfe`);
  }
  const fertig = z.fans.here.every((f) => z.fans.einmal?.vip?.has(f.name));
  const vor = wuerfe;
  let ja = 0;
  for (let i = 0; i < 50; i++) {
    const w0 = wuerfe;
    z.fans.gibt('vip');
    if (wuerfe - w0 === 2) ja++;
  }
  ok(fertig && ja > 0 && wuerfe - vor === 50 + ja, `gibt('vip'), alle schon VIP: ${wuerfe - vor} Würfe in 50 Aufrufen, ${ja}-mal hätte einer gegeben`);
} finally {
  Math.random = echt;
}
for (const name of ALLE) {
  ok(gesehen.has(name), `${name} war in 300 Streams nie da`);
  ok(imChat.has(name), `${name} fehlte im Chat`);
  ok(subs.has(name), `${name} hat nie abonniert`);
  ok(schreiber.has(name), `${name} schrieb nie einen ganzen Spielsatz`);
  ok(vips.has(name), `${name} wurde nie VIP`);
}

// im Spiel: der gewürfelte Name zuerst, dann erst die Fans (sonst verschiebt sich der Zufall des Streams)
const stream = readFileSync(new URL('../src/game/parts/stream.js', import.meta.url), 'utf8');
ok(/const name = viewerName\(\);\s*return g\.stamm\.donor\(name\) \|\| g\.discord\?\.gibt\('spende'\) \|\| name;/.test(stream), 'Spende: Name nicht zuerst gewürfelt');
ok(/const roll = viewerName\(\);\s*(?:\/\/.*\s*)*const name = this\.einmalig\(this\.discord\?\.gibt\('vip'\) \|\| roll, this\.fans\.vips\);/.test(stream), 'VIP: Name nicht zuerst gewürfelt');
ok(/let name = viewerName\(\);[\s\S]{0,900}this\.discord\?\.gibt\(gift \? 'gift' : 'sub'\)/.test(stream), 'Abo: Name nicht zuerst gewürfelt');

// … und im simulierten Stream mit der echten Kasse (gut 60 neue VIPs je Stunde): Kein Discord-Fan schließt zweimal ein
// Abo ab oder wird zweimal neu VIP (Code-Audit 11 R20-D2, 19.12.2026: derselbe Fan bis zu 9-mal „Neuer VIP im
// Live-Bereich“ je Stream). Gezählt wird, was James schreibt.
const { makeStream, DRIVERS } = await import('./stream-sim.mjs');
const imStream = { vip: 0, sub: 0 };
for (const seed of [1, 2, 3]) {
  const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
  for (let t = 0; t < 1800 && sim.step(1); t++);
  const namen = (re) => sim.log.chat.filter((c) => c.name === 'James' || c.bot).map((c) => re.exec(c.text)?.[1]).filter((n) => n && ALLE.has(n));
  const vip = namen(/^Neuer VIP im Live-Bereich: (.+?)(?: – | \()/);
  const sub = namen(/^(.+) hat ein Abo abgeschlossen/);
  const gruppe = thanksGroups(sim.game.supporters()).find((e) => e.id === 'vips');
  const abspann = (gruppe?.names ?? []).map((e) => e.name).filter((n) => ALLE.has(n));
  ok(sub.every((n) => sim.game.fans.abos.includes(n)), `Stream ${seed}: Fan-Abo aus James’ Meldung fehlt im Spiel`);
  ok(vip.join() === abspann.join(), `Stream ${seed}: James meldet ${vip}, der Abspann nennt ${abspann}`);
  imStream.vip += vip.length;
  imStream.sub += sub.length;
  for (const [art, l] of [['neu VIP', vip], ['Abo abgeschlossen', sub]]) {
    const doppelt = [...new Set(l.filter((n, i) => l.indexOf(n) !== i))];
    ok(!doppelt.length, `Stream ${seed}: ${art} mehrfach: ${doppelt.map((n) => `${n} ${l.filter((x) => x === n).length}×`).join(', ')}`);
  }
}
ok(imStream.vip >= 10 && imStream.sub >= 1, `im Stream zu wenig geprüft: ${imStream.vip} Fans neu VIP, ${imStream.sub} Abos von Fans`);
console.log(`Ein Abo und VIP je Fan höchstens einmal je Stream: ${einmal.sub} Abos und ${einmal.vip} VIPs in 300 Streams, im simulierten Stream (3 × 30 min) ${imStream.vip} Fans neu VIP, ${imStream.sub} Abos von Fans`);

console.log(`Discord-Fans: ${vips.size} von ${ALLE.size} als VIP, ${imChat.size} im Chat, ${schreiber.size} mit ganzen Sätzen, ${subs.size} mit eigenen Abos, ${antworten} Antworten in 300 Streams, ${checks} Prüfungen`);
if (failed) {
  console.error(`${failed} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
