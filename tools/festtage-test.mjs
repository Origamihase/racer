// Prüfstand für alles Festliche zur falschen Zeit. Der Besitzer am 24.12.2026: „Osterdeko soll es zu Ostern geben. Weihnachtsdeko
// zu Weihnachten.“ festschmuck-test, weihnachtsschmuck-test und modellstadt-test prüfen, wovon wir wissen, dass es eine Zeit hat.
// Etwas Festliches, dem niemand eine Zeit gegeben hat, fand bis zum 29.12.2026 keiner (Aufgabe 537). Hier werden alle Orte so
// geplant wie im Spiel (xxl/towns.js townPlan) und verglichen:
//
//   1. Der Kalender: An 17 Tagen rund um die Feste gilt genau, was hier steht.
//   2. Was sich im Ort von Tag zu Tag ändert, steht in ZEITLICH, mit der Zeit, in der es da sein darf. Etwas anderes, das nur an
//      manchen Tagen dasteht, fällt auf, wie immer es heißt.
//   3. Was festlich heißt und am 15. Juli dasteht, steht mit Grund in JULI: Bausteine, Brunnen, Wahrzeichen, dazu Läden,
//      Speditionen, Planen, Plakate und Aufkleber, und was in Mysteryboxen und Paketen liegt.
//   4. Gegenproben: Ein Adventskranz ohne Zeit fällt in beiden Prüfungen auf.
//
// Aufruf: node tools/festtage-test.mjs, rund 30 s (drei Tage mit allen Orten, die übrigen mit einer Auswahl).
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { isModellstadt } = await import('../src/world/kit/layout.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { places, townLen } = await import('../src/map/graph.js');
const { istZeit, stelleTag } = await import('../src/game/festzeit.js');
const { MARKT_ORTE, marktzeit } = await import('../src/data-weihnachtsmarkt.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { kalender } = await import('../src/world/jahreszeit.js');
const aufschriften = await import('../src/data-aufschriften.js');
const funde = await import('../src/data-funde.js');
const { LADEN_ORTE } = await import('../src/data-platzladen.js');
const { BESTAENDE } = await import('../src/world/xxl/bestand.js');

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 40) console.log('FEHLER: ' + msg);
  }
};
const kurz = (L, n = 5) => (L.length > n ? `${L.slice(0, n).join('; ')} … (${L.length})` : L.join('; ')) || 'keine';

// --- 1. Kalender ------------------------------------------------------------------------------------------------------
// [Tag, was an ihm gilt, alle Orte?]. markt: die Weihnachtsmärkte vom 1. November bis zum 6. Januar (der Besitzer am 22.12.2026)
const TAGE = [
  ['2026-12-24', 'advent markt', true],
  ['2027-01-06', 'advent markt'], ['2027-01-07', ''],
  ['2027-03-13', ''], ['2027-03-14', 'ostern'], ['2027-03-28', 'ostern'], ['2027-04-11', 'ostern'], ['2027-04-12', ''],
  ['2027-04-29', ''], ['2027-04-30', 'mai', true], ['2027-05-31', 'mai'], ['2027-06-01', ''],
  ['2027-07-15', '', true],
  ['2027-10-31', 'halloween'], ['2027-11-01', 'markt'], ['2027-11-27', 'markt'], ['2027-11-28', 'advent markt'],
].map(([tag, zeiten, alle = false]) => ({ tag, t: new Date(`${tag}T12:00`).getTime(), zeiten: zeiten.split(' ').filter(Boolean), alle }));
for (const T of TAGE) {
  stelleTag(T.t, 'datum');
  const da = [...['ostern', 'advent', 'mai', 'halloween'].filter((z) => istZeit(z)), ...(marktzeit(T.t, 'datum') ? ['markt'] : [])];
  ok(da.sort().join() === T.zeiten.slice().sort().join(), `${T.tag}: Es gilt „${da}“ statt „${T.zeiten}“`);
}

// --- 2. Was sich ändert -------------------------------------------------------------------------------------------------
/** Heißt es nach einem Fest? (Dazu die Namen der Bausteine auf Englisch; Osterburg, Österreich und Klosterhof nicht.) */
const FESTLICH = /(?<![a-zäöü])oster(?!burg|holz|wald|hof)|(?<![a-zäöüß])eier(?![a-zäöüß])|advent|weihnacht|xmas|christ(?:baum|kind|mas)|krippe|nikolaus|santa ?claus|lichterb[oö]g|maib[aä]um|maypole|kranz|kürbis|pumpkin|silvester|feuerwerk|halloween|karneval|fasching|fastnacht|glühwein|lebkuchen|zimtstern|tannen$/i;
const inMarktort = (p) => p.key in MARKT_ORTE;
const advent = (z, p) => z.includes('advent') || (z.includes('markt') && inMarktort(p));
/**
 * Was nur zu einer Zeit im Ort steht: [Name, wann es dort stehen darf (Zeiten, Ort), Beleg]. In den Marktorten beginnt der Schmuck mit
 * dem Markt, in allen anderen am ersten Advent.
 */
const ZEITLICH = [
  [/^(adventsStern|xmasTree|xmasBogen|xmasLichtmast)$/, advent, 'Schmuck der Orte, „Weihnachtsdeko zu Weihnachten“'],
  [/^(xmas|advent(wirt|frau|mann|kind)_)/, (z, p) => z.includes('markt') && inMarktort(p), 'Weihnachtsmarkt, „von November bis 6. Januar“'],
  [/^msTannen$/, (z) => z.includes('advent'), 'der allerletzte Weihnachtsbaum in der SkylineTV-LIVE-Stadt'],
  [/^maypole$/, (z, p) => z.includes('mai') || ['Schwangau', 'Ismaning'].includes(p.key), 'Maibaum; in Schwangau und Ismaning steht er wirklich das ganze Jahr'],
  [/^Brunnen: .*(Oster|Rosenbrunnen)/, (z) => z.includes('ostern'), 'Osterbrunnen (plan/BRUNNEN.md)'],
  [/^Brunnen: .*Advent/, (z) => z.includes('advent'), 'Lichterbögen in Sosberg'],
];
/** Was dafür Platz macht oder mit dem Wetter kommt: Es darf fehlen, festlich ist es nicht. */
const WEICHT = /^(tree|streetTree|stall|platz|car|cafeSet$|lawn|msPlatzhalter$|(mann|frau|frau2|kind|oma|opa|markt)_|bench|lamp|planter|flower|bollard|papphaufen$|Brunnen: )/;

const kit = createCityKit(W);
/** Was am Tag T im Ort p steht: Name → Anzahl. */
function ortAm(p, T) {
  stelleTag(T.t, 'datum');
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
  const plan = townPlan(kit, sec, marktzeit(T.t, 'datum'), kalender(T.t, 'datum', 3));
  const da = new Map();
  const zähle = (name) => da.set(name, (da.get(name) ?? 0) + 1);
  for (const it of plan.items) zähle(it.name);
  for (const l of plan.landmarks) zähle(`Wahrzeichen: ${l.name ?? l}`);
  for (const t of plan.texts) zähle(`Schrift: ${t.text ?? t.t ?? t}`);
  const pass = passOf(p);
  zähle(`Brunnen: ${pass.name ?? pass.kind} ${pass.fig ?? ''} ${pass.extra ?? ''}`);
  return da;
}
/** Was an einem der Tage falsch steht: tage = [[T, Bestand]] eines Orts p. */
function falsches(p, tage) {
  const out = [];
  const namen = new Set(tage.flatMap(([, da]) => [...da.keys()]));
  for (const name of namen) {
    const zahlen = tage.map(([, da]) => da.get(name) ?? 0);
    const regel = ZEITLICH.find(([re]) => re.test(name));
    if (regel) {
      const zuviel = tage.filter(([T], i) => zahlen[i] && !regel[1](T.zeiten, p)).map(([T]) => T.tag);
      if (zuviel.length) out.push(`${p.name}: ${name} steht außerhalb seiner Zeit da (${kurz(zuviel, 4)})`);
    } else if (new Set(zahlen).size > 1 && !WEICHT.test(name)) {
      out.push(`${p.name}: ${name} steht nur an manchen Tagen (${tage.filter((_, i) => zahlen[i] === Math.max(...zahlen)).map(([T]) => T.tag).slice(0, 4).join(', ')}) und fehlt in ZEITLICH`);
    }
  }
  return out;
}
const SOMMER = TAGE.find((T) => T.tag === '2027-07-15');
/** Name → Orte, in denen er am 15. Juli steht (nur, was festlich heißt). */
const imJuli = new Map();
const merke = (name, wo) => FESTLICH.test(name) && imJuli.set(name, [...(imJuli.get(name) ?? []), wo]);
const gesehen = new Map(ZEITLICH.map(([, , was]) => [was, 0]));
const alt = [];
// (die übrigen Tage nur in jedem dritten Marktort, in jedem zwölften anderen und in denen, die etwas Eigenes haben)
const eigen = new Set(['Schwangau', 'Ismaning', 'Hilpoltstein', 'Auerswalde', 'Birx', 'Zürich', 'Sosberg', 'Alfeld', 'Bochum', 'Gifhorn', 'Krakau', 'Lissabon', 'Speyer', 'Rovaniemi']);
places.forEach((p, i) => {
  const jeder = (inMarktort(p) && i % 3 === 0) || i % 12 === 5 || eigen.has(p.key) || isModellstadt(p);
  const tage = TAGE.filter((T) => T.alle || jeder).map((T) => [T, ortAm(p, T)]);
  alt.push(...falsches(p, tage));
  for (const [T, da] of tage) for (const name of da.keys()) {
    const regel = ZEITLICH.find(([re]) => re.test(name));
    if (regel && T !== SOMMER) gesehen.set(regel[2], gesehen.get(regel[2]) + 1);
    if (T === SOMMER) merke(name, p.name);
  }
});
stelleTag(null);
checks += places.length;
for (const f of alt) ok(false, f);
for (const [was, n] of gesehen) ok(n > 0, `${was}: an keinem der Tage zu sehen – prüft die Zeile in ZEITLICH noch etwas?`);

// --- 3. Was im Juli festlich heißt --------------------------------------------------------------------------------------
/** Steht oder kommt das ganze Jahr, obwohl es nach einem Fest klingt: [Name, Grund]. */
const JULI = [
  [/^maypole$/, ['Schwangau', 'Ismaning'], 'Dort steht der Maibaum das ganze Jahr'],
  [/^Brunnen: Karnevalsbrunnen/, ['Alsdorf'], 'Der Brunnen heißt so, die Figuren sind aus Bronze'],
  [/^Brunnen: .* radkranz/, ['Prien am Chiemsee'], 'Der Kranz ist der eines Rads'],
  [/^Brunnen: .* duesenkranz/, ['Magdeburg'], 'Ein Kranz aus Düsen'],
  [/^Wald: Weihnachtsbaumkultur$/, ['christbaeume'], 'Im Sauerland wachsen sie das ganze Jahr auf den Feldern'],
  [/^Laden: ein Lebkuchenherz$/, null, 'Lebkuchenherzen gibt es auf jedem Volksfest'],
  [/^(Spedition: Kürbis-Express|Heckzeile: Ladung: 33\.333 Kürbisse)/, null, 'Kürbisse wachsen auch ohne Halloween'],
];
for (const [name, B] of Object.entries(BESTAENDE)) merke(`Wald: ${B.name}`, name);
/** Alle Einträge einer Liste, die im Juli kommen: ohne zeit. */
const ganzesJahr = (liste) => liste.filter((e) => !e.zeit);
const LISTEN = {
  Spedition: ganzesJahr(aufschriften.SPEDITIONEN).map((e) => `${e.n} ${e.s ?? ''}`),
  Heckzeile: aufschriften.HECKZEILEN, Transporter: aufschriften.TRANSPORTER, Wohnmobil: aufschriften.WOHNMOBILE, Aufkleber: aufschriften.AUFKLEBER,
  Ladenschild: aufschriften.LAEDEN, Film: aufschriften.FILME, Plakat: aufschriften.PLAKATE, Fanschild: aufschriften.FANSCHILDER, Banner: aufschriften.BANNER,
  Mysterybox: funde.MYSTERYBOX, Paket: funde.PAKET_INHALT, Scamtüte: funde.SCAMTUETE,
  Laden: [...funde.EINKAEUFE.filter((e) => e.laden !== 'weihnachtsmarkt'), ...Object.values(LADEN_ORTE).flatMap((l) => l.t ?? [])],
};
const text = (e) => (typeof e === 'string' ? e : [e.t, e.n, e.s].flat().filter((x) => typeof x === 'string').join(' '));
for (const [art, liste] of Object.entries(LISTEN)) {
  ok(liste?.length > 0 && liste.every((e) => text(e)), `${art}: leere Liste oder Einträge ohne Text`);
  for (const e of liste ?? []) if (typeof e === 'string' || !e.zeit) merke(`${art}: ${text(e)}`, art);
}
/** Was davon ohne Grund dasteht. */
const ohneGrund = (da) => [...da].flatMap(([name, orte]) => {
  const grund = JULI.find(([re]) => re.test(name));
  const fremd = grund ? orte.filter((o) => grund[1] && !grund[1].includes(o)) : orte;
  return fremd.length ? [`${name} (${kurz([...new Set(fremd)], 3)})`] : [];
});
for (const f of ohneGrund(imJuli)) ok(false, `Am 15. Juli: ${f}`);
for (const [re, , grund] of JULI) ok([...imJuli.keys()].some((n) => re.test(n)), `JULI nennt „${grund}“, im Juli ist davon nichts mehr da`);

// --- 4. Gegenproben -----------------------------------------------------------------------------------------------------
{
  const p = places.find((q) => q.key === 'Schlitz');
  const [juli, winter] = [SOMMER, TAGE[0]].map((T) => [T, ortAm(p, T)]);
  const mit = ([T, da], name) => [T, new Map([...da, [name, 1]])];
  ok(!falsches(p, [juli, winter]).length, 'Gegenprobe: Schlitz ist schon ohne Zutun falsch');
  ok(ohneGrund(new Map([['adventskranz', [p.name]]])).length === 1 && FESTLICH.test('adventskranz'), 'Ein Adventskranz, der das ganze Jahr dasteht, fällt nicht auf');
  ok(falsches(p, [juli, mit(winter, 'kerzenrad')]).length === 1, 'Etwas Unbekanntes, das nur im Advent dasteht, fällt nicht auf');
  ok(falsches(p, [mit(juli, 'xmasTree'), winter]).length === 1 && falsches(p, [mit(juli, 'maypole'), winter]).length === 1, 'Ein Weihnachtsbaum oder ein Maibaum im Juli fällt nicht auf');
  for (const gut of ['Klosterhofbrunnen', 'Osterholz-Scharmbeck', 'Österreich', 'Osterburg', 'kostet', 'Santa Monica', 'treeTanne']) ok(!FESTLICH.test(gut), `„${gut}“ gilt als festlich`);
  for (const fest of ['Birxer Osterbrunnen', 'osterkrone', 'eine Weihnachtskugel', 'maypole', 'msTannen', 'Lichterbögen', 'Der Kürbiskopf']) ok(FESTLICH.test(fest), `„${fest}“ gilt nicht als festlich`);
}
stelleTag(null);

console.log(`Festtage: ${places.length} Orte, ${TAGE.length} Tage`);
for (const [re, , was] of ZEITLICH) console.log(`  ${String(re).slice(1, -1)}: ${was}`);
console.log(fails ? `${fails} Fehler (${checks} Prüfungen)` : `✓ ${checks} Prüfungen`);
process.exit(fails ? 1 : 0);
