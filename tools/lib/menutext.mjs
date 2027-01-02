// Text der Menüs im Browser (Code-Audit 11, Runde 26, R26-B1/B2): Steht jeder Text des offenen Menüs ganz auf seiner
// Fläche, und liegt kein schwebendes Schild darauf? Gefunden mit der Schrift der CI (DejaVu Sans): In der großen Karte
// lief hochkant (360 und 390 px breit) der Zähler „0 Folgen · noch 427 Brunnen fehlen“ aus dem Kopf über die Landkarte,
// im Titel lag quer (844 × 390) „Start Erlensee“ unter dem Schild „Beta“. Keine der Proben maß Text gegen seine Fläche.
// tools/lib/speicherzeile.mjs ruft das in jedem Menü und Format, das sie besucht (Browser-Probe, Schritt „Speicher voll
// auf Touch“).

/**
 * In der Seite: Liste der Befunde (leer = gut) für das offene Menü.
 * - Fläche: Jeder Kasten mit eigenem Grund (Hintergrund, Rand) und jede Textzeile liegt waagrecht im nächsten Vorfahren
 *   mit eigenem Grund (bis zum ersten, der abschneidet oder rollt – was dort hinausragt, schneidet er ab oder rollt er).
 * - Schilder: Kein Text liegt unter einem Kasten, der frei über dem Menü schwebt (absolut oder fest gesetzt, mit eigenem
 *   Grund: „Beta“, Vollbild in der Ecke, Knöpfe der Karte).
 * - Rollen: Kein Kasten rollt waagrecht, denn was rechts neben dem Bild liegt, findet niemand (R64-A13, 22.12.2026: Auf
 *   dem iPhone SE lagen „BrunnenTV-Folgen“ und „Über das Spiel“ 220 px weiter rechts). Und wo einer rollt, ist sein
 *   Balken schmal und dunkel (R64-A11: Unter Windows stand am Rand jedes Menüs ein weißer Streifen).
 * - Titel: Er steht auf dem Bild des Spiels, dunkler ist es nur links (hochkant oben). Text ohne eigene Fläche, die deckt,
 *   trägt dort einen Schatten (Code-Audit 11 R63-A1, 22.12.2026: „Start Erlensee“ stand quer hellgrau auf dem hellen
 *   Ladeplatz und war kaum zu lesen).
 */
export function menuTextMessen() {
  const scr = document.querySelector('.screens.active .screen:not(.hidden)');
  if (!scr) return [];
  for (const a of scr.getAnimations({ subtree: true })) {
    try {
      if (a.effect && a.effect.getComputedTiming().endTime < Infinity) a.finish();
    } catch (e) {
      /* läuft schon nicht mehr */
    }
  }
  const menu = scr.className.replace(/.*screen-(\w+).*/, '$1');
  const shown = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && Number(getComputedStyle(e).opacity) > 0.05;
  const grund = (cs) => cs.backgroundImage !== 'none' || !/^(transparent|rgba\(.*,\s*0\))$/.test(cs.backgroundColor) || parseFloat(cs.borderLeftWidth) > 0;
  const fmt = (b) => [b.left, b.top, b.right, b.bottom].map(Math.round).join(',');
  const name = (e) => `${e.tagName.toLowerCase()}.${String(e.className).trim().split(/\s+/)[0] || ''} „${(e.textContent || '').trim().slice(0, 40)}“`;
  const flaeche = (e) => {
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') return null;
      if (grund(cs)) return p;
    }
    return null;
  };
  const probleme = [];
  const aussen = (r, b) => r.left < b.left - 1 || r.right > b.right + 1;
  // Textzeilen
  const zeilen = [];
  const tw = document.createTreeWalker(scr, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode()); ) {
    const e = n.parentElement;
    if (!n.nodeValue.trim() || !e || !shown(e)) continue;
    const rg = document.createRange();
    rg.selectNodeContents(n);
    for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 1) zeilen.push({ e, r });
  }
  for (const { e, r } of zeilen) {
    const p = flaeche({ parentElement: e });
    if (p && aussen(r, p.getBoundingClientRect())) probleme.push(`${menu}: Text ${name(e)} ${fmt(r)} ragt aus ${name(p)} ${fmt(p.getBoundingClientRect())}`);
  }
  // Kästen mit eigenem Grund
  for (const e of scr.querySelectorAll('*')) {
    if (e.tagName === 'CANVAS' || !shown(e) || !grund(getComputedStyle(e))) continue;
    const p = flaeche(e);
    const r = e.getBoundingClientRect();
    if (p && r.width > 1 && aussen(r, p.getBoundingClientRect())) probleme.push(`${menu}: ${name(e)} ${fmt(r)} ragt aus ${name(p)} ${fmt(p.getBoundingClientRect())}`);
  }
  // Kästen, die rollen
  for (const e of [scr, ...scr.querySelectorAll('*')]) {
    const cs = getComputedStyle(e);
    if (!shown(e) || ![cs.overflowX, cs.overflowY].some((o) => o === 'auto' || o === 'scroll')) continue;
    if (e.scrollWidth > e.clientWidth + 1) probleme.push(`${menu}: ${name(e)} rollt ${e.scrollWidth - e.clientWidth} px nach rechts`);
    if (cs.scrollbarColor === 'auto' || cs.scrollbarWidth === 'auto') probleme.push(`${menu}: ${name(e)} rollt mit dem hellen Balken des Browsers`);
  }
  // Das Band der Buchstaben einer Zeile, ohne den Zeilenabstand darüber und darunter. Bei großen Überschriften kommt es aus
  // der Schrift selbst, denn ihr Kasten reicht weit über die Buchstaben (Code-Audit 11 R68-A4, 23.12.2026: Bis dahin ließ
  // die Probe sie aus, und auf Handys lag der Knopf „Vollbild“ auf dem oberen Rand von „Adam“ im Titel)
  const stift = document.createElement('canvas').getContext('2d');
  const band = (e, r) => {
    const cs = getComputedStyle(e);
    if (parseFloat(cs.fontSize) <= 24) return [r.top + r.height * 0.3, r.bottom - r.height * 0.2];
    stift.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = stift.measureText(e.textContent);
    const grundlinie = r.top + (r.height * m.fontBoundingBoxAscent) / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
    return [grundlinie - m.actualBoundingBoxAscent, grundlinie + m.actualBoundingBoxDescent];
  };
  // schwebende Schilder über Text
  const schilder = [...scr.querySelectorAll('*')].filter((e) => shown(e) && ['absolute', 'fixed'].includes(getComputedStyle(e).position) && grund(getComputedStyle(e)));
  // (ihre Höhe darf nicht an der Ersatzschrift hängen, aus der ein Zeichen wie ⛶ kommt: Mit Noto Sans Symbols war der Knopf
  // „Vollbild“ 57 statt 42 px hoch und lag auf „Mini Adam“, mit der Schrift der CI nicht. Code-Audit 11 R69-H1, 23.12.2026)
  for (const s of schilder) {
    const sonder = [...s.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && /[^\s!-\u024f\u2010-\u2026\u20ac]/.test(n.textContent));
    if (sonder && getComputedStyle(s).lineHeight === 'normal') probleme.push(`${menu}: Die Höhe von ${name(s)} hängt an der Schrift, aus der sein Zeichen kommt (line-height: normal)`);
  }
  for (const s of schilder) {
    const b = s.getBoundingClientRect();
    for (const { e, r } of zeilen) {
      if (s.contains(e) || e.contains(s)) continue;
      const [oben, unten] = band(e, r);
      const ix = Math.min(r.right, b.right) - Math.max(r.left, b.left);
      const iy = Math.min(unten, b.bottom) - Math.max(oben, b.top);
      if (ix > 1 && iy > 1) probleme.push(`${menu}: ${name(s)} ${fmt(b)} liegt auf dem Text ${name(e)} ${fmt(r)}`);
    }
  }
  // Titel: Text, unter dem nur das Bild des Spiels liegt
  if (menu === 'title') {
    // „Beta“ ist ein Knopf. Auch sein Rand bleibt frei, nicht nur der Text darunter (568 × 320, „Losfahren“).
    const beta = scr.querySelector('.btn.title-beta');
    const r = beta?.getBoundingClientRect();
    if (!r || r.height < 44 || r.width < 44) probleme.push('Titel: Beta fehlt oder ist kleiner als 44 × 44 Pixel');
    else for (const e of scr.querySelectorAll('.btn:not(.title-beta)')) {
      if (!shown(e)) continue;
      const k = e.getBoundingClientRect();
      if (r.left < k.right && k.left < r.right && r.top < k.bottom && k.top < r.bottom) probleme.push(`Titel: Beta ${fmt(r)} liegt auf ${name(e)} ${fmt(k)}`);
    }
    const deckt = (e) => {
      for (let p = e; p !== scr; p = p.parentElement) {
        const cs = getComputedStyle(p);
        const a = cs.backgroundColor.match(/^rgba\(.*,\s*([\d.]+)\)$/);
        if (cs.backgroundImage !== 'none' || !a || Number(a[1]) >= 0.6) return true;
      }
      return false;
    };
    for (const { e } of zeilen) if (getComputedStyle(e).textShadow === 'none' && !deckt(e)) probleme.push(`${menu}: Text ${name(e)} steht ohne Schatten auf dem Bild des Spiels`);
  }
  return [...new Set(probleme)];
}

/**
 * Die Menüs, die menuTextProbe öffnet (aus dem Titel), und die Formate: Handys hoch und quer, Tablet quer, Desktop.
 * 375 × 553 ist das iPhone SE (auch 6, 7 und 8) in Safari: Dessen Leisten bleiben stehen, weil die Seite nicht rollt.
 * 320 × 568 ist ein iPhone mit vergrößerter Anzeige, und 260 × 563 bleibt von 390 × 844, wenn der Browser jede Seite auf 150
 * Prozent vergrößert; dazwischen 280 × 653, so führen die Entwicklerwerkzeuge von Chrome ein Falthandy von außen (Code-Audit 11
 * R84-A221, 2.1.2027: Im Album stand „Uhr“ neben der Karte, im Titel, im Shop und im Abspann waren Knöpfe und Kästen rechts
 * abgeschnitten). Diese beiden legt der Browser seit R84-A223 in gut 320 px Breite aus (src/ui/seitenmass.js); gemessen
 * werden sie so und wie in einem Browser, der den Maßstab nicht annimmt (inFenstern).
 */
export const MENUS = ['title', 'update', 'karte', 'shop', 'about', 'settings', 'controls', 'album'];
export const FORMATE = [[260, 563], [280, 653], [320, 568], [360, 640], [375, 553], [390, 844], [667, 375], [844, 390], [1024, 768], [1366, 768]];

/**
 * Ohne den Maßstab aus src/ui/seitenmass.js (an = false) wird ein kleines Fenster ausgelegt, wie es ist, wie in einem Browser,
 * der ihn nicht annimmt: Die Angabe steht dann auf 1, und die, die seitenmass.js stellt, ist nicht mehr in der Seite.
 */
const massstab = (page, an) =>
  page.evaluate((an) => {
    const da = document.querySelector('meta[name="viewport"]');
    if (!an && !window.__massstab) {
      window.__massstab = da;
      const fest = da.cloneNode();
      fest.content = 'width=device-width, initial-scale=1';
      da.replaceWith(fest);
    } else if (an && window.__massstab) {
      da.replaceWith(window.__massstab);
      delete window.__massstab;
    }
    window.dispatchEvent(new Event('resize'));
  }, an);

/**
 * Jedes Format aus FORMATE, schmaler als 320 px auch ohne Maßstab: stellt das Fenster und sagt, welches es ist. Ist es nicht so
 * breit ausgelegt, wie es soll, steht das in den Befunden.
 */
async function* inFenstern(page, befunde) {
  for (const [width, height] of FORMATE) {
    for (const mass of width < 320 ? [true, false] : [true]) {
      await page.setViewportSize({ width, height });
      await massstab(page, mass);
      await page.waitForTimeout(300);
      const wo = `${width} × ${height}${mass ? '' : ' ohne Maßstab'}`;
      const breit = await page.evaluate(() => innerWidth);
      if (mass && width < 320 ? breit < 320 || breit > 326 : breit !== width) befunde.push(`${wo}: ausgelegt in ${breit} px Breite`);
      yield wo;
    }
  }
  await massstab(page, true);
}

/**
 * Was der Abspann im längsten Fall trägt (Code-Audit 11 R47-E1/E2, 20.12.2026: Mit der Schrift der CI ragte
 * „Heinzelmännchenbrunnen“ – eine Folge in Köln – aus seiner Kachel unter „Folgen dieses Streams“, und in 360 px ragte
 * das Geld eines Streams von 40 Minuten, „+27.496,45 €“, rechts aus seinem Kasten): je eine Folge an den Orten mit
 * den längsten Namen und den längsten Brunnen, das Geld mit fünf Stellen vor dem Komma, die längsten Namen des Chats
 * unter „Danke an“ (einer hat viermal geraidet und bekommt den Pokal), Schäden und Ladestrom mit ihren Zahlen.
 * Liefert { marks, over } für Menus.render_over.
 */
export async function abspannLang() {
  const { places } = await import('../../src/map/graph.js');
  const { fountainName } = await import('../../src/world/kit/layout.js');
  const { nickZu } = await import('../../src/data-nicks.js');
  const { DISCORD_HERZEN } = await import('../../src/data-discord.js');
  const orte = places.map((p, i) => (p && p.name ? i : -1)).filter((i) => i >= 0);
  const laengste = (f, n) => [...orte].sort((a, b) => f(places[b]).length - f(places[a]).length).slice(0, n);
  // (je Brunnen der Ort mit dem längsten Namen: verschiedene Brunnen, nicht viermal derselbe)
  const brunnen = new Map();
  for (const i of laengste((p) => p.name, orte.length)) if (!brunnen.has(fountainName(places[i]))) brunnen.set(fountainName(places[i]), i);
  const ids = [...new Set([...laengste((p) => p.name, 4), ...[...brunnen].sort((a, b) => b[0].length - a[0].length).slice(0, 4).map((x) => x[1])])];
  const marks = ids.map((place, i) => ({ type: 'brunnen', n: 1000 + i, place, way: i % 2 === 0, km: 10 * i }));
  const nicks = new Set();
  for (let n = 0; n < 200_000; n += 7) nicks.add(nickZu(n));
  const namen = [...[...nicks].sort((a, b) => b.length - a.length).slice(0, 6), ...[...DISCORD_HERZEN].sort((a, b) => b.length - a.length).slice(0, 2)];
  const fans = { donors: namen.map((name, i) => ({ name, sum: 9999.99 - i, n: 3 })), bidders: namen.map((name, i) => ({ name, sum: 9999.99 - i, n: 3 })), gifters: namen.map((name, i) => ({ name, count: 99 - i })), vips: namen, raids: [{ name: namen[0], sum: 9999, n: 4 }], verein: null };
  const over = {
    money: 99999.99, wallet: 999999.99, distance: 999_999, best: 999_999, fans,
    breakdown: { Spenden: 49999.99, 'Navi-Gebote': 49999.99, Abos: 9999.99, 'VIP-Abos': 9999.99, Schäden: -9999.99, Ladestrom: -999.99 },
    damage: { hits: 99, marks: 99, front: 9 }, laden: { n: 9, kwh: 999.9, amount: 999.99, preis: '' },
    stats: { brunnenTV: marks.length, donations: 9999, subs: 999, vips: 999, naviChanges: 999, topBid: 9999.99 },
    troedel: { n: 99, titel: true },
  };
  return { marks, over };
}

/**
 * Ein Spielstand mit den längsten Texten, die Album und große Karte tragen (Code-Audit 11 R48-T1/T2, 20.12.2026: Mit der
 * Schrift der CI ragte im Folgen-Album „Folge 4.978 · unterwegs“ rechts aus seiner Karte, „Heinzelmännchenbrunnen“
 * daneben ebenso; die Ortskarte von „Krausnick (Tropical Islands)“ lag in 360 × 640 auf den Zoomknöpfen): Folgen mit
 * vierstelliger Nummer an den Orten mit den längsten Namen und den längsten Brunnen, unterwegs, Staffelfinale,
 * Comeback in Valletta, jeder Zustand, Fanclub und Kaugummi-Heft mit großen Zahlen. Liefert { save, lang } (lang:
 * Ortsindex mit dem längsten Namen, für die Ortskarte).
 */
export async function albumLang() {
  const { places } = await import('../../src/map/graph.js');
  const { fountainName } = await import('../../src/world/kit/layout.js');
  const { DEFAULT_SAVE } = await import('../../src/save.js');
  const { addEpisode } = await import('../../src/game/album.js');
  const orte = places.map((p, i) => (p && p.name ? i : -1)).filter((i) => i >= 0);
  const laengste = (f, n) => [...orte].sort((a, b) => f(places[b]).length - f(places[a]).length).slice(0, n);
  const brunnen = new Map();
  for (const i of laengste((p) => p.name, orte.length)) if (!brunnen.has(fountainName(places[i]))) brunnen.set(fountainName(places[i]), i);
  const ids = [...new Set([...laengste((p) => p.name, 4), ...[...brunnen].sort((a, b) => b[0].length - a[0].length).slice(0, 4).map((x) => x[1])])];
  const save = structuredClone(DEFAULT_SAVE);
  // (vierstellige Nummern: das Album behält die jüngsten 1.000, gezählt wird weiter)
  save.album.n = 9989;
  const zustaende = ['aus', 'leer', 'gefroren', 'kaputt', 'zaun', 'an'];
  const t = new Date(2026, 11, 20, 18, 0).getTime();
  ids.forEach((place, i) => {
    const e = addEpisode(save, { place, t, clock: 23 * 60 + 59.5, way: i % 2 === 0, zustand: zustaende[i % zustaende.length], finale: i === 1, roll: 0 });
    if (i === 2) e.v = 1;
  });
  save.stats.reiseKm = 999_999;
  save.fanclub = { m: 99_999, seit: 9_999, namen: [] };
  save.kaugummi = { z: 99_999, s: 9_999, r: 999, w: 9_999, d: 99, f: {}, o: {} };
  return { save, lang: laengste((p) => p.name, 1)[0] };
}

/**
 * In der Seite: Der Knopf „📻 Radio“ macht den Titel nicht höher, und seine Zeile lässt nichts springen (Liste der Befunde,
 * leer = gut). Gemessen wird die Karte mit und ohne den Knopf und mit dem längsten, was unter „Radio“ steht. (Der
 * Eigentümer, 24.12.2026: ein Knopf fürs Radio im Hauptmenü. In einer eigenen Zeile macht er den Titel 60 px höher, und in
 * 280 von 1.680 Lagen kleiner Fenster rollt, was vorher ganz ins Bild passte, etwa in 360 × 800.)
 */
export function radioImTitel(s) {
  const karte = s.querySelector('.title-card');
  const knopf = s.querySelector('.btn.radio');
  const zeile = s.querySelector('.radio-stand');
  if (!karte || !knopf || !zeile) return ['der Knopf „📻 Radio“ fehlt'];
  const hoch = () => karte.getBoundingClientRect().height;
  const out = [];
  const mit = hoch();
  knopf.style.display = 'none';
  const ohne = hoch();
  knopf.style.display = '';
  if (mit > ohne + 1) out.push(`„📻 Radio“ macht den Titel ${Math.round(mit - ohne)} px höher`);
  const vorher = [zeile.textContent, zeile.className];
  for (const an of [true, false]) {
    zeile.textContent = 'Push Don’t Blush · kein Empfang';
    zeile.classList.toggle('an', an);
    if (Math.abs(hoch() - mit) > 1) out.push(`der längste Text unter „Radio“ macht den Titel ${Math.round(hoch() - mit)} px höher`);
    const [z, k] = [zeile.getBoundingClientRect(), knopf.getBoundingClientRect()];
    if (z.left < k.left || z.right > k.right + 0.5) out.push(`der Text unter „Radio“ ragt aus dem Knopf (${Math.round(z.right)} statt höchstens ${Math.round(k.right)})`);
  }
  [zeile.textContent, zeile.className] = vorher;
  return out;
}

/**
 * Der Titel in kleinen Fenstern mit Touch, jede Breite mit jeder Höhe: Handys hochkant und quer im Browser, mit geteiltem
 * Bildschirm, ein Klapphandy von außen (344 px), eine Seite auf 150 Prozent (260 px), dazu die Ränder in style.css. In fünf
 * Lagen, die wechseln, was in ihm steht: Der Knopf in der Ecke heißt „Vollbild“ oder „Vollbild beenden“, auf dem iPhone fehlt
 * er, und unter den Zahlen steht „Ohne Leisten spielen“. Die Zahlen sind kurz wie am Anfang oder so lang, wie sie werden, mit
 * dem Startort des längsten Namens, dazu die Zeile „Voriger Stream …“.
 * (Code-Audit 11 R69-H3 bis H5, 23.12.2026: Gemessen waren elf Handys in der ersten Lage. Codex fand „Vollbild beenden“ auf
 * „Mini Adam“ in 500 × 550. Auf dem iPhone SE lag „Beta“ auf „Ohne Leisten spielen“, auf vielen anderen Handys auf „Voriger
 * Stream …“.)
 * Ergebnis: Liste der Befunde (leer = gut) und wie viele Lagen es waren.
 */
export const KLEIN = {
  breit: [260, 280, 319, 320, 344, 360, 375, 390, 412, 430, 480, 500, 520, 568, 640, 667, 844],
  hoch: [300, 320, 331, 360, 390, 414, 454, 485, 512, 553, 568, 576, 600, 640, 664, 700, 760, 761, 800, 860, 882, 915],
};
export async function titelInFenstern(page) {
  const { places } = await import('../../src/map/graph.js');
  const { startList, startName } = await import('../../src/game/starts.js');
  const lang = {
    besucht: Object.fromEntries(places.map((p) => [p.key, 1])),
    start: startList().sort((a, b) => startName(b).length - startName(a).length)[0],
  };
  const vorher = page.viewportSize();
  // (gemessen wird nur die Oberfläche, wie in titelAmRechner; menuTextMessen steht für jedes Fenster bereit)
  await page.evaluate(`window.__menuTextMessen = ${menuTextMessen}; window.__radioImTitel = ${radioImTitel}`);
  await page.evaluate((lang) => {
    const r = __MA.renderer;
    const d = __MA.menus.data;
    const zahlen = { ...d, wallet: -12345.67, best: { ...d.best, reise: 999_999_000 }, stats: { ...d.stats, reiseKm: 99_999.9 }, visits: lang.besucht, startNext: lang.start };
    const gebucht = { ...zahlen, streamNote: { distance: 1_234_567, money: -12345.67 } };
    const T = (window.__titelProbe = { zeichnen: r.render, daten: d, art: '', agent: navigator.userAgent });
    T.lagen = [
      ['', d],
      ['vollbild', zahlen],
      ['', gebucht],
      ['iphone', d],
      ['iphone', gebucht],
    ];
    r.render = () => {};
    // (was src/ui/fullscreen.js den Browser fragt)
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => T.art !== 'iphone' });
    Object.defineProperty(document, 'webkitFullscreenEnabled', { configurable: true, get: () => T.art !== 'iphone' });
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => (T.art === 'vollbild' ? document.documentElement : null) });
    Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => (T.art === 'iphone' ? 'iPhone' : T.agent) });
  }, lang);
  const befunde = [];
  let n = 0;
  // (alle so ausgelegt, wie sie sind: Mit dem Maßstab wären die kleinsten nur andere aus derselben Liste)
  await massstab(page, false);
  for (const width of KLEIN.breit) {
    for (const height of KLEIN.hoch) {
      await page.setViewportSize({ width, height });
      const p = await page.evaluate(() => {
        const T = window.__titelProbe;
        const out = [];
        for (const [art, daten] of T.lagen) {
          T.art = art;
          __MA.menus.show('title', daten);
          const s = document.querySelector('.screens.active .screen-title:not(.hidden)');
          const lage = `${art === 'iphone' ? 'auf dem iPhone' : art ? 'im Vollbild' : 'im Browser'}${daten === T.daten ? '' : daten.streamNote ? ', lange Zahlen und „Voriger Stream“' : ', lange Zahlen'}`;
          const knopf = s.querySelector('.fs-corner')?.textContent ?? '';
          if ((art === 'iphone') !== !!s.querySelector('.fs-hint') || /beenden/.test(knopf) !== (art === 'vollbild') || !!knopf === (art === 'iphone')) out.push(`${lage}: Die Lage steht nicht (Knopf „${knopf}“)`);
          out.push(...[...window.__menuTextMessen(), ...window.__radioImTitel(s)].map((x) => `${lage}: ${x}`));
        }
        return out;
      });
      n += 5;
      for (const x of p) befunde.push(`${width} × ${height} ${x}`);
    }
  }
  await page.evaluate(() => {
    const T = window.__titelProbe;
    for (const k of ['fullscreenEnabled', 'webkitFullscreenEnabled', 'fullscreenElement']) delete document[k];
    delete navigator.userAgent;
    __MA.menus.show('title', T.daten);
    __MA.renderer.render = T.zeichnen;
    delete window.__titelProbe;
    delete window.__menuTextMessen;
    delete window.__radioImTitel;
  });
  if (vorher) await page.setViewportSize(vorher);
  await massstab(page, true);
  return { befunde, n };
}

/**
 * Browser-Probe: jedes Menü aus MENUS in jedem Format aus FORMATE, mit Touch (die Steuerung zeigt dann die Spalte der Touch-Knöpfe, der Titel
 * steht wie auf dem Handy), der Titel dazu in vielen kleinen Fenstern (titelInFenstern); Ergebnis: Liste der Befunde (leer = gut) und was
 * gemessen wurde. Danach in allen Formaten der Abspann eines Streams mit den längsten Texten (abspannLang).
 */
export async function menuTextProbe(browser, seite, { NAV = { waitUntil: 'commit', timeout: 90_000 }, fehler = [] } = {}) {
  const befunde = [];
  const gemessen = [];
  const ctx = await browser.newContext({ viewport: { width: FORMATE[0][0], height: FORMATE[0][1] }, isMobile: true, hasTouch: true });
  try {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => fehler.push(`Seitenfehler (Text der Menüs): ${e.message}`));
    await page.goto(seite, NAV);
    await page.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 240_000, polling: 500 });
    // Was der Browser selbst zeichnet, bleibt dunkel (R64-A11), und quer vergrößert das iPhone keinen Text (R64-A12)
    const seitenstil = await page.evaluate(() => {
      const { colorScheme, textSizeAdjust } = getComputedStyle(document.documentElement);
      return { colorScheme, textSizeAdjust };
    });
    if (seitenstil.colorScheme !== 'dark') befunde.push(`die Seite trägt color-scheme „${seitenstil.colorScheme}“ statt „dark“: Rollbalken und erzwungener Dunkelmodus`);
    if (seitenstil.textSizeAdjust !== '100%') befunde.push(`die Seite trägt text-size-adjust „${seitenstil.textSizeAdjust}“ statt „100%“: Das iPhone vergrößert quer den Text`);
    for (const m of MENUS) {
      if (m !== 'title') await page.evaluate((m) => __MA.menus.action(m, null), m);
      await page.waitForFunction((m) => __MA.menus.current === m, m, { timeout: 30_000 });
      for await (const wo of inFenstern(page, befunde)) {
        const p = await page.evaluate(menuTextMessen);
        gemessen.push(`${m} ${wo}`);
        for (const x of p) befunde.push(`${wo} ${x}`);
      }
      if (m === 'title') {
        const klein = await titelInFenstern(page);
        befunde.push(...klein.befunde);
        gemessen.push(`title in ${klein.n} Lagen kleiner Fenster`);
      } else await page.evaluate(() => __MA.menus.back());
      await page.waitForFunction(() => __MA.menus.current === 'title', null, { timeout: 30_000 });
    }
    // das Album mit den längsten Texten in jedem Reiter, die Ortskarte des Orts mit dem längsten Namen (albumLang)
    const al = await albumLang();
    for (const tab of ['folgen', 'fehlen', 'kaugummi']) {
      await page.evaluate(([save, tab]) => __MA.menus.push('album', { save, pics: new Map(), tab }), [al.save, tab]);
      await page.waitForFunction(() => __MA.menus.current === 'album', null, { timeout: 30_000 });
      for await (const wo of inFenstern(page, befunde)) {
        const p = await page.evaluate(menuTextMessen);
        gemessen.push(`album/${tab} (lang) ${wo}`);
        for (const x of p) befunde.push(`${wo} ${x}`);
      }
      await page.evaluate(() => __MA.menus.back());
      await page.waitForFunction(() => __MA.menus.current === 'title', null, { timeout: 30_000 });
    }
    await page.evaluate(() => __MA.menus.action('karte', null));
    await page.waitForFunction(() => __MA.menus.current === 'karte', null, { timeout: 30_000 });
    for await (const wo of inFenstern(page, befunde)) {
      await page.evaluate((i) => __MA.menus.mapScreen.select(i, true), al.lang);
      const p = await page.evaluate(menuTextMessen);
      gemessen.push(`karte (Ortskarte) ${wo}`);
      for (const x of p) befunde.push(`${wo} ${x}`);
    }
    await page.evaluate(() => __MA.menus.back());
    await page.waitForFunction(() => __MA.menus.current === 'title', null, { timeout: 30_000 });
    // der Abspann eines Streams mit den längsten Texten, die er tragen muss (abspannLang)
    const lang = await abspannLang();
    await page.evaluate(() => __MA.menus.action('start', null));
    await page.evaluate(() => __MA.skipIntro());
    for (let i = 0; i < 120 && (await page.evaluate(() => __MA.state)) !== 'drive'; i++) await page.evaluate(() => __MA.step(0.2));
    await page.evaluate(() => __MA.game.end('quit'));
    for (let i = 0; i < 120 && (await page.evaluate(() => __MA.menus.current)) !== 'over'; i++) await page.evaluate(() => __MA.step(0.2));
    await page.evaluate((L) => {
      const d = { ...__MA.menus.data, ...L.over, stats: { ...__MA.menus.data.stats, ...L.over.stats } };
      d.route = { ...d.route, marks: L.marks };
      __MA.menus.show('over', d);
    }, lang);
    await page.waitForFunction(() => __MA.menus.current === 'over', null, { timeout: 30_000 });
    for await (const wo of inFenstern(page, befunde)) {
      const p = await page.evaluate(menuTextMessen);
      gemessen.push(`over ${wo}`);
      for (const x of p) befunde.push(`${wo} ${x}`);
    }
  } finally {
    await ctx.close();
  }
  return { befunde, gemessen };
}

/**
 * Fenster am Rechner für den Titel: 1366 × 768 und 1536 × 864 (davon nimmt der Browser gut 130 Zeilen, mit der
 * Lesezeichenleiste mehr), 1280 × 720, die Ränder der Formate in style.css (561, 640, 930) und halbe Bildschirme, dazu
 * ein kleines Fenster (560 × 560: Dort rollte die Karte 46 px nach rechts, Code-Audit 11 R64-A13; nach unten darf sie).
 */
export const RECHNER = [[1280, 561], [1366, 640], [1366, 641], [1366, 657], [1280, 720], [1536, 730], [1440, 789], [1600, 930], [1600, 931], [683, 625], [768, 730], [960, 947], [560, 560]];

/**
 * Titel am Rechner (Code-Audit 11 R63-A6, 22.12.2026): Er passt in jedes Fenster aus RECHNER, ohne zu rollen, und die Karte
 * mit den Knöpfen und Zahlen endet über dem Tastenhinweis am unteren Rand. `page` steht im Titel eines Geräts ohne Touch
 * (mit Touch gibt es den Hinweis nicht, deshalb sah ihn menuTextProbe nie).
 * Zweimal je Fenster: mit der Schrift der Maschine – und wie unter Windows: Segoe UI setzt eine Zeile 1,33-mal so hoch wie
 * die Schrift (DejaVu Sans in der CI 1,16-mal), ist aber schmaler. Die Zahlen passen dort in eine Zeile, und der Hinweis
 * steht da; mit DejaVu Sans brechen sie um, und der Titel blendet ihn aus (has-note). Dazu beide Male radioImTitel.
 * Ergebnis: Liste der Befunde (leer = gut).
 */
export async function titelAmRechner(page) {
  const befunde = [];
  const vorher = page.viewportSize();
  await page.evaluate(`window.__radioImTitel = ${radioImTitel}`);
  // (gemessen wird nur die Oberfläche: Das Bild der Welt dahinter in zwölf Größen zu zeichnen kostet ohne GPU fast alle Zeit)
  await page.evaluate(() => {
    const r = __MA.renderer;
    window.__titelZeichnen = r.render;
    r.render = () => {};
  });
  for (const [width, height] of RECHNER) {
    await page.setViewportSize({ width, height });
    const p = await page.evaluate(() => {
      const s = document.querySelector('.screens.active .screen-title:not(.hidden)');
      if (!s) return ['der Titel steht nicht da'];
      for (const a of s.getAnimations({ subtree: true })) if (a.effect && a.effect.getComputedTiming().endTime < Infinity) a.finish();
      // (unter der Karte kann eine Zeile stehen, „Dein letzter Stream …“: Dann blendet der Titel den Hinweis ohnehin aus, und
      // sie darf bis an den Rand reichen, muss aber ganz zu sehen sein)
      const zeile = s.querySelector('.refund-note');
      const messen = (wie) => {
        const out = [];
        const hinweis = s.querySelector('.title-hint');
        const karte = s.querySelector('.title-card').getBoundingClientRect();
        out.push(...window.__radioImTitel(s).map((x) => `${wie}: ${x}`));
        if (s.scrollWidth > s.clientWidth + 1) out.push(`${wie} rollt der Titel ${s.scrollWidth - s.clientWidth} px nach rechts`);
        if (s.clientHeight <= 560) return out;
        if (zeile ? karte.bottom > s.clientHeight : s.scrollHeight > s.clientHeight + 1) out.push(`${wie} rollt der Titel: ${s.scrollHeight} px in ${s.clientHeight}, die Karte endet bei ${Math.round(karte.bottom)}`);
        if (hinweis.getClientRects().length && karte.bottom > hinweis.getBoundingClientRect().top) out.push(`${wie} liegt der Tastenhinweis auf der Karte: sie endet bei ${Math.round(karte.bottom)}, er beginnt bei ${Math.round(hinweis.getBoundingClientRect().top)}`);
        return out;
      };
      const out = messen('mit der Schrift hier');
      const note = s.classList.contains('has-note');
      const windows = document.createElement('style');
      windows.textContent = ':where(html) { line-height: 1.33; } .screen-title .title-stats { flex-wrap: nowrap; }';
      document.head.append(windows);
      s.classList.toggle('has-note', !!zeile);
      out.push(...messen('mit der Schrift von Windows'));
      s.classList.toggle('has-note', note);
      windows.remove();
      return out;
    });
    for (const x of p) befunde.push(`${width} × ${height}: ${x}`);
  }
  if (vorher) await page.setViewportSize(vorher);
  await page.evaluate(() => {
    __MA.renderer.render = window.__titelZeichnen;
    delete window.__titelZeichnen;
    delete window.__radioImTitel;
  });
  return befunde;
}

// für sich: node tools/lib/menutext.mjs
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { join, dirname } = await import('node:path');
  const { fileURLToPath, pathToFileURL } = await import('node:url');
  const seite = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'docs', 'index.html')).href + '?debug';
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const fehler = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => fehler.push(`Seitenfehler (Titel am Rechner): ${e.message}`));
    await page.goto(seite, { waitUntil: 'commit', timeout: 90_000 });
    await page.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 240_000, polling: 500 });
    const titel = await titelAmRechner(page);
    await page.close();
    const r = await menuTextProbe(browser, seite, { fehler });
    for (const b of [...titel, ...r.befunde, ...fehler]) console.log('✗ ' + b);
    if (!titel.length) console.log(`✓ Titel am Rechner: ${RECHNER.length} Fenster ohne Rollen, der Tastenhinweis steht frei`);
    if (!r.befunde.length && !fehler.length) console.log(`✓ Text der Menüs: ${r.gemessen.length} Menüs und Formate, jeder Text auf seiner Fläche, kein Schild darauf`);
    process.exitCode = titel.length || r.befunde.length || fehler.length ? 1 : 0;
  } finally {
    await browser.close();
  }
}
