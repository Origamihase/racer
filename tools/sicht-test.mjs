// Freie Sicht ohne Browser: die Geometrie aus src/ui/sicht.js auf allen Formaten, die gekauften Abdeckungen als
// einzige Ausnahme und die drei Sprachdurchsagen des 19.11. Aufruf: node tools/sicht-test.mjs (Teil von „npm test“).
// Der Browser-Teil (jede Einblendung gegen dasselbe Rechteck gemessen) ist tools/sicht-check.js.
import { gameSource } from './lib/main-source.mjs';
import { freeView, isNarrow, isCompact, chatBottom, infoBottom, chatWidth, infoWidth, stripWidth, cockpitParts, droneCar, overlap, COVERS, HOMES, NARROW_MID, portraitNarrow, facecamWidth, PORTRAIT_W, wertungPlatz, touchTop, NIEDRIG_H, KLEINSTE, seitenMass } from '../src/ui/sicht.js';
import { bindSeitenMass } from '../src/ui/seitenmass.js';
import { BOARD, STUDIO, MEGAFON_WUENSCHE, BRUNNEN_MEGAFON, BRUNNEN_NOMI, DURCHSAGEN, DURCHSAGEN_REGEN, DURCHSAGEN_SCHNEE, RAHMEN, RAHMEN_GAP } from '../src/data.js';
import { DAMAGE_LINES } from '../src/game/damage.js';
import { readFileSync, readdirSync } from 'node:fs';

let fails = 0;
const check = (ok, text) => {
  if (!ok) fails++;
  console.log((ok ? '  ✓ ' : '  ✗ ') + text);
};
const px = (r) => `${Math.round(r.left)}–${Math.round(r.right)} × ${Math.round(r.top)}–${Math.round(r.bottom)}`;

// Formate aus plan/SICHT.md Abschnitt 4: Name, Breite, Höhe, Touch, Streifen unter den Feldern?
const FORMATS = [
  ['Desktop 16:9', 1280, 720, false, false],
  ['Desktop 16:9', 1920, 1080, false, false],
  ['Desktop 4:3', 1024, 768, false, false],
  ['Desktop 21:9', 2560, 1080, false, false],
  // hohe Fenster: Die Rahmen-Streifen sind höher als der Streifen der Untertitel (Code-Audit 11, R6-L4)
  ['Desktop 16:10', 1920, 1200, false, false],
  ['Desktop 16:9 groß', 2560, 1440, false, false],
  ['Desktop 4:3 hoch', 1600, 1200, false, false],
  ['Handy quer', 844, 390, true, false],
  ['Handy quer', 667, 375, true, false],
  ['Handy hochkant', 390, 844, true, true],
  // Tablets hochkant: Zwischen Info-Feld und Chat bliebe nur eine Säule von gut 200 px – der Streifen steht darunter
  ['Tablet hochkant', 768, 1024, true, true],
  ['Tablet hochkant', 820, 1180, true, true],
  ['Tablet hochkant', 834, 1194, true, true],
  ['Tablet hochkant', 1024, 1366, true, false],
  // Fenster hochkant mit Tastatur über 480 px (Code-Audit 11, R6-L2): dieselben Plätze wie Touch hochkant
  ['Fenster hochkant', 481, 854, false, true],
  ['Fenster hochkant', 768, 1024, false, true],
  ['Fenster hochkant', 900, 1200, false, true],
  ['Fenster quadratisch', 800, 800, false, true],
];

console.log('Freie Sicht: Rechteck, Streifen und Instrumente je Format');
for (const [name, W, H, touch, narrow] of FORMATS) {
  const f = freeView(W, H, { touch });
  const tag = `${name} ${W} × ${H}`;
  console.log(`  ${tag}: frei ${px(f)} (${Math.round((100 * f.top) / H)} % bis ${Math.round((100 * f.bottom) / H)} % der Höhe), Streifen oben ${f.top} px, unten ${H - f.bottom} px`);
  check(isNarrow(W, H) === narrow, `${tag}: Streifen ${narrow ? 'unter' : 'zwischen'} den Feldern`);
  check(f.right - f.left >= 0.3 * W && f.bottom - f.top >= H / 3, `${tag}: die freie Sicht ist mindestens 30 % breit und ein Drittel hoch`);
  // (schmal beginnt sie unter den Feldern, darum dort nur unten)
  if (!touch) check((narrow || f.top <= 0.2 * H) && f.bottom >= 0.88 * H - 0.5, `${tag}: frei ${narrow ? '' : 'von höchstens 20 % '}bis mindestens 88 % der Höhe`);
  if (W / H > 1.7 && !touch) check(f.top <= 0.162 * H, `${tag}: auf 16:9 und breiter beginnt die freie Sicht bei höchstens 16 %`);
  if (!narrow) {
    check(f.left >= 14 + infoWidth(W, H) && f.right <= W - 14 - chatWidth(W, H), `${tag}: Info-Feld und Chat liegen neben der freien Sicht`);
    check(stripWidth(W, H) >= NARROW_MID, `${tag}: der Streifen oben ist mindestens ${NARROW_MID} px breit (${Math.round(stripWidth(W, H))} px)`);
  } else check(f.top >= chatBottom(H), `${tag}: die freie Sicht beginnt unter dem Chat`);
  // sie reicht höchstens bis an die Rahmen-Streifen der Ränder (7,5 % der Höhe), nicht darüber – auch oben und unten:
  // In hohen Fenstern ist der Streifen höher als der der Untertitel (900 × 1200 und 1920 × 1200: 90 px, 2560 × 1440:
  // 108 px; Code-Audit 11, R6-L2 und R6-L4)
  const rand = 0.075 * H;
  check(f.left >= rand && f.right <= W - rand && f.top >= rand && f.bottom <= H - rand, `${tag}: die freie Sicht lässt die Rahmen-Streifen der Ränder frei (${Math.round(rand)} px)`);
  // hochkant bis PORTRAIT_W keine Facecam, wie auf Touch hochkant (ui.js facecamTarget; Code-Audit 11, R6-L2)
  if (portraitNarrow(W, H)) check(facecamWidth(W, H) === 0, `${tag}: hochkant keine Facecam`);
  // Drohne: Der eigene Wagen liegt in der freien Sicht. Auf dem Handy ist dafür kein Platz: Quer reicht der Wagen bis
  // 92 % der Höhe, hochkant stehen darunter gleich die Knöpfe – dort liegt sein unterster Rand (Stoßstange, Schatten)
  // im Streifen unten, wenn ein Untertitel drei Zeilen braucht. Mehr als ein Drittel des Wagens darf es nie sein.
  const car = droneCar(W, H);
  const out = Math.max(0, car.bottom - f.bottom);
  if (touch) check(out <= (car.bottom - car.top) / 3 && car.top >= f.top, `${tag}: der Wagen der Drohnenansicht ragt höchstens ein Drittel in den Streifen unten (${Math.round(out)} px von ${Math.round(car.bottom - car.top)})`);
  else check(car.top >= f.top && car.bottom <= f.bottom + 0.5 && car.left >= f.left && car.right <= f.right, `${tag}: der Wagen der Drohnenansicht liegt ganz in der freien Sicht (${px(car)})`);
  // Cockpit: Der Streifen unten liegt unter dem Mittelbildschirm. Der Streifen oben (zwischen den Feldern, von der
  // Oberkante bis zur freien Sicht) bleibt über dem Innenspiegel. Auf dem Handy quer beginnt der Spiegel gleich
  // unter dem Chat: Dort reicht die dritte Reihe, wenn sie die volle Breite braucht, in seine linke obere Ecke –
  // höchstens ein Zehntel der Spiegelfläche.
  const { mirror, screen } = cockpitParts(W, H);
  check(screen.bottom <= f.bottom, `${tag}: der Mittelbildschirm endet über dem Streifen unten (${Math.round(screen.bottom)} ≤ ${f.bottom})`);
  if (!narrow) {
    const strip = { left: f.left, right: f.right, top: 0, bottom: f.top };
    const cut = overlap(strip, mirror) ? ((Math.min(strip.right, mirror.right) - mirror.left) * (strip.bottom - mirror.top)) / ((mirror.right - mirror.left) * (mirror.bottom - mirror.top)) : 0;
    if (isCompact(W, H)) check(cut <= 0.1, `${tag}: der Streifen oben reicht höchstens in ein Zehntel des Innenspiegels (${Math.round(cut * 100)} %)`);
    else check(cut === 0, `${tag}: der Streifen oben bleibt über dem Innenspiegel (Spiegel ab ${Math.round(mirror.left)} × ${Math.round(mirror.top)})`);
  }
}
// Steht der Streifen oben unter den Feldern, beginnt er unter dem tieferen von Info-Feld und Chat (ui.js layout: a.bottom
// und die Höchsthöhe des Chats) – die freie Sicht darunter, in jedem Format mit und ohne Touch. (Code-Audit 11, R8-E2:
// Sie rechnete nur mit dem Chat; in niedrigen, schmalen Fenstern liegt das Info-Feld tiefer – 481 × 481: der Streifen
// 7 px in der freien Sicht, 640 × 600 mit Jobliste 100 px.) Die Browser-Prüfung (__sichtCheck) misst die echten Felder.
{
  let n = 0;
  const falsch = [];
  // (die Höhe des Streifens unter den Feldern, wo der Chat das tiefere ist: Handy hochkant)
  const streifen = freeView(390, 844).top - (chatBottom(844) + 10) - 1;
  for (let W = 320; W <= 1000; W += 7) {
    for (let H = 320; H <= 1400; H += 9) {
      for (const touch of [false, true]) {
        if (!isNarrow(W, H)) continue;
        n++;
        const f = freeView(W, H, { touch });
        if (f.top < Math.max(chatBottom(H), infoBottom(W, H)) + 10 + streifen) falsch.push(`${W} × ${H}${touch ? ' Touch' : ''}: ab ${f.top}`);
      }
    }
  }
  check(n > 1000 && streifen > 100 && !falsch.length, `schmal: die freie Sicht beginnt unter Info-Feld und Chat (${n} Formate${falsch.length ? '; nicht in ' + falsch.length + ': ' + falsch.slice(0, 4).join(', ') : ''})`);
  check(infoBottom(481, 481) === 150 && infoBottom(640, 600) === 255 && infoBottom(800, 800) === 193, 'infoBottom: die im Browser gemessenen Unterkanten (481 × 481: 150, 640 × 600 mit Jobliste: 255, 800 × 800: 193)');
}
check(!overlap({ left: 0, top: 0, right: 10, bottom: 10 }, { left: 10, top: 0, right: 20, bottom: 10 }) && overlap({ left: 0, top: 0, right: 10, bottom: 10 }, { left: 9, top: 9, right: 20, bottom: 20 }), 'overlap(): Berührung zählt nicht, Überschneidung schon');
check(Object.keys(HOMES).length >= 10, `jede Einblendung hat einen Platz (${Object.keys(HOMES).length} Plätze)`);

// Quer endet das Info-Feld über den kleinen Knöpfen, auch im Browser mit seiner Leiste: Auf iPhone X, 12 mini und 13 mini
// (325 px hoch) und auf vielen Handys mit Android (308 bis 356 px) lagen Kamera, Pause und Megafon auf Akku und Schaden
// (Code-Audit 11, R64-A7). Und die Seite bleibt neben der Kerbe eines iPhones (R64-A8): Mit viewport-fit=cover reichte sie
// darunter, und nichts im HUD hielt Abstand
console.log('Handy quer: Info-Feld, Knöpfe und Kerbe');
{
  const drauf = [];
  for (let H = 290; H <= 500; H += 1) for (let W = Math.max(600, H + 1); W <= 1000; W += 4) if (infoBottom(W, H) > H - touchTop(W, H) + 8 && drauf.length < 4) drauf.push(`${W} × ${H}: Info-Feld bis ${Math.round(infoBottom(W, H))}, Knöpfe ab ${H - touchTop(W, H) + 8}`);
  check(!drauf.length, `das Info-Feld endet über den kleinen Knöpfen${drauf.length ? ' – ' + drauf.join('; ') : ''}`);
  const css = readFileSync(new URL('../docs/style.css', import.meta.url), 'utf8');
  check(css.includes(`@media (max-width: 760px), (max-height: ${NIEDRIG_H}px) {`) && css.includes(`(orientation: landscape) and (max-height: ${NIEDRIG_H}px) {`), `style.css: Info-Feld und Knöpfe werden bis ${NIEDRIG_H} px Höhe kleiner, wie sicht.js rechnet`);
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  check(/name="viewport"/.test(html) && !/viewport-fit\s*=\s*cover/.test(html), 'index.html: ohne viewport-fit=cover, die Seite reicht nicht unter die Kerbe');
}

// Kleiner als jedes Fenster, für das Anzeigen, Knöpfe und Menüs gezeichnet sind: Auf einem Handy legt der Browser die Seite
// in der kleinsten solchen Größe aus (sicht.js KLEINSTE) und verkleinert sie als Ganzes (src/ui/seitenmass.js). Code-Audit 11
// R84-A222, quer: Kamera, Pause und Megafon lagen auf dem Info-Feld. R84-A223, hochkant und fast quadratisch: Herrn
// Schönnbruns Wertung lag auf Navi-Zeile und Info-Feld, ein Untertitel lief als Säule aus Buchstaben durchs ganze Bild.
console.log('Sehr kleine Fenster am Handy: Der Browser verkleinert die Seite');
{
  const aussen = { document: globalThis.document, window: globalThis.window, matchMedia: globalThis.matchMedia };
  // Ein Handy: Es legt die Seite nach der Angabe „viewport“ aus, auf ganze Pixel gerundet, und meldet jede neue Größe.
  // sofort: Chrome, die Maße gelten gleich nach dem Setzen. Sonst wie Safari, erst wenn das Ereignis vorbei ist.
  const geraet = ({ sofort, touch = true }) => {
    const hoert = [];
    const g = { w: 390, h: 844, gilt: 1, text: 'width=device-width, initial-scale=1', gesetzt: 0 };
    const verlangt = () => Number(/^width=device-width, initial-scale=([\d.]+)$/.exec(g.text)[1]);
    const breite = () => Math.floor(g.w / g.gilt);
    globalThis.window = { addEventListener: (was, f) => was === 'resize' && hoert.push(f) };
    globalThis.matchMedia = (q) => ({ matches: q === '(pointer: coarse)' && touch });
    globalThis.document = {
      querySelector: (q) => (q === 'meta[name="viewport"]' ? {
        get content() { return g.text; },
        set content(t) { g.text = t; g.gesetzt++; if (sofort) g.gilt = verlangt(); },
      } : null),
      documentElement: { get clientWidth() { return breite(); }, get clientHeight() { return Math.floor((g.h * breite()) / g.w); } },
    };
    g.mass = verlangt;
    g.W = breite;
    g.H = () => document.documentElement.clientHeight;
    // (bis nichts mehr neu ausgelegt wird; die Runden zählen)
    g.stelle = (w, h) => {
      Object.assign(g, { w, h });
      for (g.runden = 1; g.runden < 20; g.runden++) {
        const vor = [g.gilt, g.text].join();
        for (const f of hoert) f();
        g.gilt = verlangt();
        if ([g.gilt, g.text].join() === vor) break;
      }
      return g;
    };
    bindSeitenMass();
    return g;
  };
  // (wie Handys sie melden. Quer: Pixel 9 und 10, Pixel 5, iPhone SE vergrößert, 390, 412 und 360 px breite Handys auf 125
  // und 150 Prozent, im Vollbild und mit Leiste. Hochkant: iPhone SE vergrößert in Safari, 360 × 640 mit Leiste, 390 × 844
  // auf 125, 150 und 200 Prozent. Und die halbe Höhe eines geteilten Bildschirms, auch genau quadratisch)
  const klein = [
    [756, 308], [802, 293], [568, 270], [605, 272], [563, 260], [610, 275], [533, 240], [698, 270], [582, 225], [499, 205],
    [320, 454], [360, 512], [260, 563], [260, 443], [312, 531], [195, 332], [280, 653],
    [412, 390], [390, 350], [360, 330], [320, 300], [480, 400], [392, 388], [390, 390], [388, 392], [411, 411], [300, 300], [390, 420],
  ];
  const genug = [[568, 320], [712, 325], [844, 390], [1180, 820], [390, 844], [360, 560], [320, 568], [375, 553], [360, 640], [700, 700], [1024, 1366]];
  const auf = ([w, h]) => infoBottom(w, h) > h - touchTop(w, h) + 8;
  for (const sofort of [true, false]) {
    const wo = sofort ? 'Maße gleich neu (Chrome)' : 'Maße erst später neu (Safari)';
    const g = geraet({ sofort });
    const falsch = [];
    let most = 0;
    // (jede Größe nach jeder anderen: gedreht, Leiste auf und zu, Vollbild, der Bildschirm geteilt)
    for (const von of [...klein, ...genug]) for (const nach of [...klein, ...genug]) {
      g.stelle(...von);
      g.stelle(...nach);
      most = Math.max(most, g.runden);
      const [w, h] = [g.W(), g.H()];
      const wird = `${von} → ${nach}: ausgelegt in ${w} × ${h}, Maßstab ${g.mass()}`;
      if (g.runden > 6) falsch.push(`${von} → ${nach}: kommt nicht zur Ruhe`);
      else if (!klein.includes(nach)) { if (g.mass() !== 1 || w !== nach[0] || h !== nach[1]) falsch.push(wird); continue; }
      // (groß genug, und nicht größer als nötig: An einer Seite ist es knapp; halb so groß ist das Kleinste)
      const [b, t] = nach[1] >= nach[0] ? KLEINSTE.hoch : KLEINSTE.quer;
      if (g.mass() >= 1 || (g.mass() > 0.5 && (w < b || h < t || (w > b + 8 && h > t + 8)))) falsch.push(wird);
      else if (w > h && w >= 600 && auf([w, h])) falsch.push(`${nach}: in ${w} × ${h} liegen Knöpfe auf dem Info-Feld`);
    }
    check(!falsch.length, `${wo}: ${klein.length} kleine Fenster werden wenigstens ${KLEINSTE.quer.join(' × ')} oder ${KLEINSTE.hoch.join(' × ')} groß ausgelegt, ${genug.length} andere bleiben, wie sie sind, nach höchstens ${most} Runden${falsch.length ? ' – ' + falsch.slice(0, 5).join('; ') : ''}`);
    // (derselbe Bescheid noch einmal, etwa weil eine andere Leiste kommt: Die Angabe bleibt, sonst legte der Browser die
    // Seite mitten in der Fahrt neu aus)
    for (const f of [[563, 260], [390, 390], [260, 563]]) {
      g.stelle(...f);
      const vorher = g.gesetzt;
      for (let i = 0; i < 5; i++) g.stelle(...f);
      check(g.gesetzt === vorher, `${wo}, ${f.join(' × ')}: ohne neue Größe wird nichts neu ausgelegt`);
    }
  }
  // (Gegenprobe: unverkleinert lägen sie dort auf dem Info-Feld)
  const ohne = klein.filter((f) => f[0] >= 560 && f[1] < 290);
  check(ohne.length > 4 && ohne.every(auf), `unverkleinert lägen die Knöpfe in ${ohne.length} dieser Fenster auf dem Info-Feld`);
  const maus = geraet({ sofort: true, touch: false }).stelle(700, 250).stelle(260, 443);
  check(maus.gesetzt === 0, 'ohne Touch bleibt die Angabe unberührt');
  const masse = [];
  for (let b = 100; b <= 1400; b += 7) for (let h = 100; h <= 1400; h += 7) {
    const m = seitenMass(b, h);
    const [w0, h0] = h >= b ? KLEINSTE.hoch : KLEINSTE.quer;
    if (b > w0 - 2 && h > h0 - 2 ? m !== 1 : !(m < 1 && m >= 0.5)) masse.push(`${b} × ${h}: ${m}`);
  }
  check(!masse.length, `der Maßstab liegt in zu kleinen Fenstern zwischen 0,5 und 1, sonst ist er 1${masse.length ? ' – ' + masse.slice(0, 4).join(', ') : ''}`);
  // (fast quadratisch: Höher als 560 px gälten große Knöpfe und die Liste der Aufträge, für die es dort zu schmal ist; gemessen
  // in 562 × 561: 48 Befunde statt keinem)
  const hoch = [];
  for (let b = 280; b < KLEINSTE.quer[0] - 1; b++) for (const h of [b - 1, b - 2, b - 5]) {
    const m = seitenMass(b, h);
    if (Math.floor(h / m) > 560) hoch.push(`${b} × ${h}: ausgelegt in ${Math.floor(b / m)} × ${Math.floor(h / m)}`);
  }
  check(!hoch.length, `fast quadratische Fenster werden höchstens 560 px hoch ausgelegt${hoch.length ? ' – ' + hoch.slice(0, 4).join(', ') : ''}`);
  // main.js stellt ihn, bevor es die Größe des Fensters das erste Mal liest: Das erste Bild hat gleich die richtige
  const haupt = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const ruf = haupt.indexOf('\nbindSeitenMass();');
  check(ruf > 0 && ruf < haupt.indexOf('renderer.setSize(') && ruf < haupt.indexOf('new UI('), 'main.js stellt den Maßstab vor dem ersten Bild und vor dem HUD');
  Object.assign(globalThis, aussen);
}

// In der Folge BrunnenTV gehört das Bild dem Brunnen: Herrn Schönnbruns Wertung steht nur unter dem Chat, wo sie dort über
// dem Streifen unten endet (Code-Audit 11, R64-A6: in 30 von 45 Fenstern lagen Knöpfe, Bauchbinde oder Untertitel auf ihr).
// Ob sie frei liegt, misst sicht-check.js im Browser („Folge mit Wertung“)
console.log('BrunnenTV: Wo die Wertung steht');
for (const [platz, formate] of Object.entries({
  chat: [[1280, 720], [1366, 657], [1920, 1080], [2560, 1080], [1024, 768], [1024, 1366]],
  ecke: [[568, 320], [667, 375], [844, 390], [932, 430], [683, 625], [700, 600], [701, 661], [761, 700], [900, 600], [1024, 600], [1068, 571], [1280, 480]],
  streifen: [[360, 740], [390, 844], [481, 854], [768, 1024], [800, 800], [900, 1200]],
})) {
  const falsch = formate.filter(([W, H]) => wertungPlatz(W, H) !== platz).map(([W, H]) => `${W} × ${H}: ${wertungPlatz(W, H)}`);
  check(!falsch.length, `Platz „${platz}“ in ${formate.length} Formaten${falsch.length ? ' – ' + falsch.join(', ') : ''}`);
}

console.log('Die gekauften Abdeckungen sind die einzige Ausnahme');
const DUR = { haelfte: 3.5, elsa: 6, pappkarton: 8 };
check(COVERS.length === 3 && COVERS.every((id) => id in DUR), `Ausnahmen mit Namen: ${COVERS.join(', ')}`);
for (const id of COVERS) {
  const r = RAHMEN.find((x) => x.id === id);
  check(!!r && r.dur === DUR[id], `${id}: „${r && r.name}“ dauert ${DUR[id]} s`);
}
// Die Ereignis-Uhr läuft mit einem gut gelaunten Publikum bis zu 1,8-mal so schnell (Game.updateEvents)
const longest = Math.max(...RAHMEN.map((r) => r.dur));
check(RAHMEN_GAP.min === 75 && RAHMEN_GAP.max > RAHMEN_GAP.min, `zwischen zwei Rahmen liegen mindestens ${RAHMEN_GAP.min} s der Ereignis-Uhr`);
check(RAHMEN_GAP.min / 1.8 > longest, `nie zwei zugleich: Der längste Rahmen dauert ${longest} s, der nächste kommt frühestens nach ${(RAHMEN_GAP.min / 1.8).toFixed(1)} s`);

console.log('Sprachdurchsagen');
const has = (list, voice, text) => list.filter((d) => d.voice === voice && d.text === text).length === 1;
check(DURCHSAGEN[0].voice === 'kassandra' && DURCHSAGEN[0].text === 'Treffen sich zwei Unterhosen. Fragt die eine: Warst du im Urlaub? Du bist so braun.', 'der Unterhosen-Witz steht wieder vorn, Wort für Wort');
check(has(DURCHSAGEN, 'william', 'Mein Sack ist nass!'), '„Mein Sack ist nass!“ (Brüll-William)');
check(has(DURCHSAGEN, 'kassandra', 'Achtung, Achtung. Das Tralala bitte nicht anfassen.'), '„Achtung, Achtung. Das Tralala bitte nicht anfassen.“ (Fräulein Kassandra)');
check(DURCHSAGEN_REGEN.some((d) => d.text.startsWith('Treffen sich zwei Scheibenwischer.')) && !DURCHSAGEN.some((d) => d.text.includes('Scheibenwischer')), 'der Scheibenwischer-Witz bleibt, in der Regenliste');
const all = [...DURCHSAGEN, ...DURCHSAGEN_REGEN, ...DURCHSAGEN_SCHNEE].map((d) => d.text);
check(new Set(all).size === all.length, `keine Durchsage doppelt (${all.length} Zeilen)`);

// Der Browser-Teil misst den Untertitel mit dem längsten Satz jedes Sprechers: In den Daten ist keiner länger
console.log('Die längsten Sätze der Browser-Prüfung');
const browser = readFileSync(new URL('./sicht-check.js', import.meta.url), 'utf8');
const LONG = Function('return ' + browser.match(/const LONG = (\{[\s\S]*?\});/)[1])();
const flat = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(flat) : []);
// (ein Stichwort vorn – „[rekord] …“ – wird vor dem Sprechen abgeschnitten, gags.js; es zählt nicht mit, Audit 9)
const maxLen = (x) => Math.max(...flat(x).map((t) => t.replace(/^\[[^\]]*\] /, '').length));
// ({city} in einer Durchsage und {ort} in BrunnenTV werden ein Ortsname: dafür 20 Zeichen Luft; {n} ist die Folge)
const town = (list, key) => list.map((t) => t.replace('{' + key + '}', 'x'.repeat(20)));
// die Sätze, die eine Folge über ihren Brunnen sagt (brunnentexte.js), an jedem Ort mit seinen Namen eingesetzt
const { folgeTexte, fuelle } = await import('../src/game/brunnentexte.js');
const { INTERVIEW, WUNSCHBRUNNEN, WUENSCHE, WUNSCH, wunschTexte } = await import('../src/game/rubriken.js');
const { RAIDER } = await import('../src/game/grosse.js');
const { places: allPlaces } = await import('../src/map/graph.js');
const { jedesKleid } = await import('./lib/festkleider.mjs');
const ortTexte = { omi: [], mega: [] };
for (const p of jedesKleid(allPlaces)) {
  const T = folgeTexte(p);
  ortTexte.omi.push(...T.omi.map((l) => fuelle(l, T, '9.999')));
  ortTexte.mega.push(...T.mega.map((l) => fuelle(l, T, 1)).filter((l) => l.length <= 40));
  // die Rubrik Brunnen-Interview (rubriken.js): Fragen durchs Megafon, OMIs Übersetzung
  for (const f of INTERVIEW.fragen) {
    ortTexte.mega.push(fuelle(f.q, T, 1));
    ortTexte.omi.push(...f.a.map((l) => fuelle(l, T, '9.999')));
  }
  // der Wunschbrunnen: OMIs Regel und ihr Satz, wenn sich ein Wunsch erfüllt (mit dem längsten Wunsch)
  const kurz = Object.keys(WUENSCHE).flatMap((k) => RAIDER.map((gast) => wunschTexte(k, gast).kurz)).reduce((x, y) => (y.length > x.length ? y : x));
  for (const l of [...WUNSCHBRUNNEN.omi, ...WUNSCH.omi]) ortTexte.omi.push(fuelle(l, T, '9.999').replace('{wunsch}', kurz).replaceAll('{ort}', T.ort));
}
const spoken = {
  nomi: [BOARD, DAMAGE_LINES, BRUNNEN_NOMI.map((t) => t.replace('{n}', '9.999')), ortTexte.omi],
  studio: [STUDIO],
  durchsage: [town(all, 'city')],
  megafon: [MEGAFON_WUENSCHE, town(BRUNNEN_MEGAFON, 'ort'), ortTexte.mega, WUNSCHBRUNNEN.aufruf],
};
for (const [who, lists] of Object.entries(spoken)) check(maxLen(lists) <= LONG[who].length, `${who}: längster Satz ${maxLen(lists)} Zeichen, gemessen wird mit ${LONG[who].length}`);
check(all.includes(browser.match(/const BREIT = '([^']+)';/)[1]), 'die Sprachdurchsage mit den meisten Zeilen (BREIT) steht so in den Daten');
// (beim Mitleidskauf, am Weihnachtsmarkt und in den Läden, sprechen Mini Adam und jemand am Stand, im Stand gemessen: AM_STAND)
const { MARKT_SZENE } = await import('../src/data-weihnachtsmarkt.js');
const { LADEN_SZENE } = await import('../src/data-platzladen.js');
const amStand = [...Object.values(MARKT_SZENE), ...Object.values(LADEN_SZENE)].flatMap((z) => [...z.rede.map(([, t]) => t), z.dazu]).reduce((x, y) => (y.length > x.length ? y : x));
check(browser.match(/const AM_STAND = '([^']+)';/)?.[1].length >= amStand.length, `beim Mitleidskauf: der längste Satz ist „${amStand}“, gemessen wird mit einem kürzeren`);

// Elsa am rechten Rand (scenery.js ELSA_STATUE, 4,3 m × Maßstab mit Krone) ist aus Mini Adams Sicht zu sehen, bis sie
// ELSA_VIEW rechts der Blickrichtung steht (game.js elsaView; danach verdeckt sie der Innenspiegel) – die Action-Cam an
// der Scheibe (rig.js) liegt auf keinem Strahl vom Auge zu ihrer Figur, aus keiner Spur und in keinem Abstand.
{
  const { ACTION_CAM: C, CAM_HULL } = await import('../src/cockpit/rig.js');
  const { EYE } = await import('../src/cockpit/cockpit.js');
  const { ELSA_STATUE } = await import('../src/world/scenery.js');
  const { ROAD } = await import('../src/textures.js');
  const view = +gameSource().match(/const ELSA_VIEW = \((\d+) \* Math\.PI\) \/ 180;/)[1];
  const boxes = CAM_HULL.map((b) => [C.x + b[0], C.y + b[1], C.z + b[2], C.x + b[3], C.y + b[4], C.z + b[5]]);
  // Strahl o + t·d (t von 0 bis 1) gegen einen Kasten (Slab-Verfahren)
  const hits = (o, d, b) => {
    let t0 = 0;
    let t1 = 1;
    for (let k = 0; k < 3; k++) {
      const [ok, dk] = [[o.x, d.x], [o.y, d.y], [o.z, d.z]][k];
      if (Math.abs(dk) < 1e-12) {
        if (ok < b[k] || ok > b[k + 3]) return false;
        continue;
      }
      const u = (b[k] - ok) / dk;
      const v = (b[k + 3] - ok) / dk;
      t0 = Math.max(t0, Math.min(u, v));
      t1 = Math.min(t1, Math.max(u, v));
      if (t0 > t1) return false;
    }
    return true;
  };
  const top = 4.3 * ELSA_STATUE.scale;
  let seen = 0;
  for (let lane = 0; lane < ROAD.lanes; lane++) {
    const x = ROAD.laneCenter(lane);
    const hidden = [];
    for (let d = 150; d >= 1; d -= 0.5) {
      const side = ELSA_STATUE.x - (x + EYE.x);
      if (Math.atan2(side, d + EYE.z) >= (view * Math.PI) / 180) continue;
      seen++;
      for (const dx of [-0.5, 0, 0.5]) {
        for (const y of [0.3, 1.5, 3, 4.5, top - 0.6, top]) {
          const d3 = { x: ELSA_STATUE.x - x + dx - EYE.x, y: y - EYE.y, z: -d - EYE.z };
          if (boxes.some((b) => hits(EYE, d3, b))) hidden.push(d);
        }
      }
    }
    const at = [...new Set(hidden)];
    check(!at.length, `Spur ${lane + 1}: Elsa am Rand frei von der Action-Cam` + (at.length ? ` – verdeckt in ${at[0]} bis ${at[at.length - 1]} m Abstand` : ''));
  }
  check(seen > 200, `Elsa am Rand: ${seen} Stellungen geprüft`);
}

// Der Browser-Teil legt das HUD auf das Fenster, bevor er liest, wie es liegt (Code-Audit 11 R3-W2): Gleich nach einem
// Wechsel der Fenstergröße (setViewportSize in Browser- und Welt-Probe) kam resize oft noch nicht an, und die freie
// Sicht galt für das vorige Format – in der CI stand „So steuerst du“ 1280 × 720 so „in der freien Sicht“ von 360 × 740.
{
  const src = readFileSync(new URL('./sicht-check.js', import.meta.url), 'utf8');
  // (ohne Kommentare: Gelesen wird im Code)
  const lauf = src.slice(src.indexOf('window.__sichtCheck = (')).replace(/^\s*\/\/.*$/gm, '');
  const layout = lauf.indexOf('ui.layout()');
  const leser = [...lauf.matchAll(/hud-narrow|ui\.hud\.class(Name|List)/g)].map((m) => m.index);
  check(lauf.length < src.length && layout > 0 && leser.length > 0 && leser.every((i) => i > layout), 'sicht-check.js: __sichtCheck liest die Lage des HUD (hud-narrow …), bevor es ui.layout() ruft');
}

// Die Bildrate (F8) steht im Rand über dem Info-Feld: Sie ist flacher als die 14 px, unter denen jedes Teil des HUD
// beginnt, darum liegt sie auf keinem (Code-Audit 11 R72-A3, 24.12.2026: Unten in der Mitte lag sie in Auto und Drohne auf
// jedem Untertitel). Im Browser misst sie sicht-check.js mit jeder Einblendung zusammen.
console.log('Bildrate (F8)');
{
  const css = readFileSync(new URL('../docs/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const block = (sel) => css.match(new RegExp(`\\n${sel} \\{([^}]*)\\}`))?.[1] || '';
  const f8 = block('#bildrate');
  const hoch = +f8.match(/font: \d+ [\d.]+px\/([\d.]+)px/)?.[1];
  check(/\btop: 0;/.test(f8) && /\bpadding: 0 /.test(f8) && !/bottom:|height:/.test(f8) && hoch > 0 && hoch < 14, `style.css: die Bildrate steht oben im Rand und ist ${hoch} px hoch`);
  for (const sel of ['.hud-info', '.chat', '.top-strip']) check(+block(`\\${sel}`).match(/\btop: (?:var\(--top, )?(\d+)px/)?.[1] >= 14, `style.css: ${sel} beginnt nicht über 14 px`);
}

// style.css und sicht.js rechnen mit denselben Grenzen (Code-Audit 11, R6-L2): Die Regeln, die mit Tastatur in schmalen
// Fenstern Untertitel, Blitzerfoto, Rahmen-Hinweis und Kürbis an die Plätze von Touch hochkant legen, gelten genau dort,
// wo sicht.js die freie Sicht bis an die Ränder rechnet (W ≤ 480 oder portraitNarrow). Bis Runde 6 galten sie nur bis
// 480 px; hochkant darüber (481 × 854 bis 900 × 1200) lagen 11 bis 16 Einblendungen je Format in der freien Sicht.
console.log('style.css und sicht.js: dieselben Grenzen');
{
  const css = readFileSync(new URL('../docs/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  /** Gilt die Media-Query q in einem Fenster W × H? (nur die Formen, die style.css nutzt) */
  const gilt = (q, W, H, pointer = 'fine') =>
    q.split(',').some((teil) =>
      [...teil.matchAll(/\(([a-z-]+):\s*([^)]+)\)/g)].every(([, k, v]) => {
        const n = parseFloat(v);
        if (k === 'max-width') return W <= n;
        if (k === 'min-width') return W >= n;
        if (k === 'max-height') return H <= n;
        if (k === 'min-height') return H >= n;
        if (k === 'orientation') return (H >= W) === (v.trim() === 'portrait');
        if (k === 'pointer') return v.trim() === pointer;
        if (k === 'max-aspect-ratio') return W / H <= eval(v);
        if (k === 'min-aspect-ratio') return W / H >= eval(v);
        throw new Error('sicht-test: unbekannte Media-Query ' + k);
      }),
    );
  const bloecke = [];
  for (let i = css.indexOf('@media'); i >= 0; i = css.indexOf('@media', i + 1)) {
    const auf = css.indexOf('{', i);
    let tiefe = 1;
    let j = auf + 1;
    for (; j < css.length && tiefe; j++) tiefe += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0;
    bloecke.push({ q: css.slice(i + 6, auf).trim(), body: css.slice(auf + 1, j - 1) });
  }
  // #541, während der Fahrt. Im ungünstigsten Umbruch stehen Uhr, Rekord,
  // Tempomat und Guthaben jeweils in einer zweiten Zeile (sicht-check.js).
  // Die Änderung der Tastenhöhe bei 666 px betrifft auch breitere Handys.
  const kollision = [];
  for (const H of [320, 321, 359, 360, 375, 384, 385, 393, 414, 430]) for (const W of [540, 567, 568, 632, 633, 640, 665, 666, 740, 760, 761, 800, 852, 932, 1024]) {
    const regeln = bloecke.filter(b => /\.(hud-info|stat-rows)\b/.test(b.body) && gilt(b.q, W, H, 'coarse')).map(b => b.body).join('\n');
    const feld = [...regeln.matchAll(/(?:^|})\s*\.hud-info\s*\{([^}]+)/g)].map(m => m[1]).join(' ');
    const padding = Number(feld.match(/padding-block:\s*([\d.]+)px/)?.[1] ?? 10);
    const zeile = Number(feld.match(/line-height:\s*([\d.]+)/)?.[1] ?? 1.2);
    const gap = Number(regeln.match(/(?:^|})\s*\.stat-rows\s*\{\s*gap:\s*([\d.]+)px/)?.[1] ?? 3);
    // LIVE samt Innenabstand und Uhr, darunter fünf Zeilen mit drei Umbrüchen.
    // Rekord und Kontobeschriftung sind 12 px groß, das Tempomatschild ist 16 px hoch.
    const live = (13 + 14) * zeile + 4 + 2 + 6;
    const werte = 5 * 16 * zeile + 4 * gap + 3 * 2 + 2 * 12 * zeile + 16;
    const zoom = Number(feld.match(/transform:\s*scale\(([\d.]+)\)/)?.[1] ?? 1);
    const unten = 14 + (2 + 2 * padding + live + werte) * zoom;
    if (unten > H - touchTop(W, H) + 8) kollision.push(W + ' × ' + H);
  }
  check(!kollision.length, 'Platz über den Touch-Tasten bei Fahrt mit Rekord, Tempomat und langem Guthaben' + (kollision.length ? ' fehlt bei ' + kollision.join(', ') : ''));

  const PLATZ = /\.photo\b|\.rahmen-caption|\.bottom-strip|\.strip-bottom/;
  const schmal = bloecke.filter((b) => PLATZ.test(b.body) && /\(max-width: 480px\)/.test(b.q) && !/height|pointer/.test(b.q));
  check(schmal.length >= 4, `style.css: ${schmal.length} Blöcke legen Untertitel, Foto, Rahmen-Hinweis und Kürbis in schmalen Fenstern um`);
  const falsch = [];
  for (const b of schmal) {
    for (let W = 300; W <= 1300; W += 20) {
      for (let H = 300; H <= 1500; H += 25) {
        const soll = W <= 480 || portraitNarrow(W, H);
        if (gilt(b.q, W, H) !== soll && falsch.length < 4) falsch.push(`@media ${b.q} in ${W} × ${H}: ${soll ? 'gilt nicht' : 'gilt'}`);
      }
    }
  }
  check(!falsch.length, `style.css: diese Blöcke gelten genau, wo sicht.js schmal rechnet (W ≤ 480 oder hochkant bis ${PORTRAIT_W} px)${falsch.length ? ' – ' + falsch.join('; ') : ''}`);

  // Das Info-Feld endet in jedem Format vor dem Chat: Breite nach den Regeln für .hud-info in style.css (CSS: die
  // Mindestbreite schlägt die Höchstbreite, das Feld wird also höchstens max(min-width, max-width) breit), mal seiner
  // Verkleinerung (transform: scale), gegen den linken Rand des Chats (chatWidth wie style.css .chat). (Code-Audit 11,
  // R9-D1: Hochkant bis 760 px schlug min-width 210 px die Höchstbreite, die das Feld vor dem Chat enden lässt – unter
  // 356 px Breite lag es auf dem Chat: 344 × 882 7 px, 320 × 568 21 px.)
  const regeln = [];
  const sammle = (text, q) => {
    for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (m[1].split(',').some((s) => s.trim() === '.hud-info')) regeln.push({ q, body: m[2] });
  };
  // (in der Reihenfolge der Datei: Regeln außerhalb und innerhalb der Media-Blöcke)
  let rest = css;
  for (const b of bloecke) {
    const at = rest.indexOf('@media ' + b.q);
    sammle(rest.slice(0, at), null);
    sammle(b.body, b.q);
    rest = rest.slice(at + 6 + b.q.length + b.body.length);
  }
  sammle(rest, null);
  const laenge = (v, W, H) => {
    v = v.trim();
    if (v === 'none') return Infinity;
    if (v === 'auto' || v === '0') return 0;
    const js = v.replace(/calc\(/g, '(').replace(/\bmin\(/g, 'Math.min(').replace(/\bmax\(/g, 'Math.max(')
      .replace(/([\d.]+)vw/g, `($1 * ${W} / 100)`).replace(/([\d.]+)vh/g, `($1 * ${H} / 100)`).replace(/([\d.]+)px/g, '$1');
    if (!/^[\d\s.+\-*/(),Mathminax]+$/.test(js)) throw new Error('sicht-test: unbekannte Länge ' + v);
    return Function('return ' + js)();
  };
  const ueber = [];
  let n = 0;
  // (ab 320 px Breite wie die übrigen Raster hier; quer darunter – 306 × 300 – ist kein Gerät)
  for (let W = 320; W <= 1300; W += 2) {
    for (let H = 300; H <= 1500; H += 25) {
      const d = {};
      for (const r of regeln) {
        if (r.q && !gilt(r.q, W, H)) continue;
        for (const [, k, v] of r.body.matchAll(/(min-width|max-width|transform)\s*:\s*([^;]+)/g)) d[k] = v;
      }
      const scale = d.transform ? parseFloat(/scale\(([\d.]+)\)/.exec(d.transform)?.[1] ?? '1') : 1;
      const breit = Math.max(laenge(d['min-width'] || '0', W, H), laenge(d['max-width'] || 'none', W, H));
      const rechts = 14 + scale * breit;
      const chatLinks = W - 14 - chatWidth(W, H);
      n++;
      if (rechts > chatLinks + 0.01 && ueber.length < 4) ueber.push(`${W} × ${H}: bis ${rechts.toFixed(1)}, Chat ab ${chatLinks.toFixed(1)}`);
    }
  }
  check(regeln.length >= 3 && n > 10000 && !ueber.length, `style.css: das Info-Feld (${regeln.length} Regeln) endet in ${n} Formaten vor dem Chat${ueber.length ? ' – nicht in ' + ueber.join('; ') : ''}`);
}

// Hochkant ist, was style.css (orientation: portrait) hochkant nennt: auch ein quadratisches Fenster (H ≥ W). Wer im
// Code Höhe und Breite vergleicht, darf das Quadrat nicht anders zählen (sicht.js portrait) – Touch 1024 × 1024 legte
// Knöpfe und Untertitel hochkant, die Facecam (ui.js facecamTarget, H > W) aber wie quer (Code-Audit 11, R7-O1; die
// Klasse von R6-L2: 800 × 800 in sicht.js quer, in style.css hochkant)
{
  console.log('Hochkant überall wie style.css');
  const HW = '(?:window\\.)?(?:H|h|innerHeight|height)';
  const WW = '(?:window\\.)?(?:W|w|innerWidth|width)';
  // H > W und W < H lassen das Quadrat aus dem Hochformat, W >= H und H <= W zählen es zum Querformat
  const quer = new RegExp(`\\b${HW}\\s*>(?!=)\\s*${WW}\\b|\\b${WW}\\s*<(?!=)\\s*${HW}\\b|\\b${WW}\\s*>=\\s*${HW}\\b|\\b${HW}\\s*<=\\s*${WW}\\b`);
  const treffer = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const f = dir + '/' + e.name;
      if (e.isDirectory()) walk(f);
      else if (f.endsWith('.js')) readFileSync(f, 'utf8').split('\n').forEach((z, i) => quer.test(z) && treffer.push(`${f.slice(f.indexOf('src/'))}:${i + 1}`));
    }
  };
  walk(new URL('../src', import.meta.url).pathname);
  check(!treffer.length, `kein Vergleich von Höhe und Breite, der das quadratische Fenster anders zählt als style.css${treffer.length ? ' – ' + treffer.join(', ') : ''}`);
}

// Die Facecam, wie das echte HUD sie stellt (ui.js facecamTarget), liegt in keinem Format in der freien Sicht: Ihre
// Spalte hält freeView nur frei, wo facecamWidth sie kennt (Code-Audit 11, R7-O2: 1280 × 540 mit Tastatur stand sie
// bei x 14–284, y 374–526, die freie Sicht begann bei x 248 und endete bei y 467 – sicht.js rechnete niedrige Fenster
// ohne Facecam)
{
  console.log('Facecam des HUD gegen die freie Sicht');
  const { installHud } = await import('./lib/fakedom.mjs');
  const ws = { touch: false };
  installHud();
  globalThis.matchMedia = () => ({
    get matches() {
      return ws.touch;
    },
  });
  const { UI } = await import('../src/ui/ui.js');
  const hud = new UI(document.createElement('div'));
  const drin = [];
  let gestellt = 0;
  // ohne Rahmen und mit jedem Rahmen, der sie verschiebt (Streifen links, Briefmarkenrand, Pappkartons): Unter einem
  // Rosenrahmen rückte sie mit voller Breite nach rechts, in 1366 × 768 bis x 368, die freie Sicht begann bei 329
  // (Code-Audit 11, R24-S1)
  const rahmenArten = [null, ...RAHMEN.filter((r) => r.id !== 'kuerbis')];
  for (const r of rahmenArten) {
    for (const old of hud.rahmenList) old.el.remove();
    hud.rahmenList.length = 0;
    if (r) hud.rahmen(r, 'Prüfstand');
    for (const touch of [false, true]) {
      ws.touch = touch;
      for (let W = 320; W <= 2600; W += 20) {
        for (let H = 300; H <= 1600; H += 20) {
          window.innerWidth = W;
          window.innerHeight = H;
          const fc = hud.facecamTarget();
          if (!fc) continue;
          gestellt++;
          const f = freeView(W, H, { touch });
          if (overlap({ left: fc.x, top: fc.y, right: fc.x + fc.w, bottom: fc.y + fc.h }, f) && drin.length < 4) drin.push(`${W} × ${H}${touch ? ' Touch' : ''}${r ? ' ' + r.id : ''}: x ${Math.round(fc.x)}–${Math.round(fc.x + fc.w)}, y ${Math.round(fc.y)}–${Math.round(fc.y + fc.h)}, freie Sicht ab x ${f.left} bis y ${f.bottom}`);
        }
      }
    }
  }
  delete globalThis.matchMedia;
  check(gestellt > 1000 * rahmenArten.length, `ui.js stellt die Facecam in ${gestellt} Formaten (ohne und mit ${rahmenArten.length - 1} Rahmen)`);
  check(!drin.length, `die Facecam liegt in keinem Format in der freien Sicht, auch unter keinem Rahmen${drin.length ? ' – ' + drin.join('; ') : ''}`);
}

if (fails) {
  console.error(`sicht-test: ${fails} FEHLER`);
  process.exit(1);
}
console.log('sicht-test: alles in Ordnung');
