// Ein Spieler für die Spieler-Probe (tools/spieler-probe.mjs): läuft in der Seite und bedient das Spiel nur über das, was ein
// Mensch hat – Tasten (keydown und keyup am Fenster) und Knöpfe (Klicks). Er lenkt mit dem Autopiloten (__MA.xxl.auto =
// 'lenken': nur die Spur), Strom und Bremse tritt er selbst. Was er tut, zieht aus einer eigenen Zufallsfolge.
//
// spieler([typ, keim]) wird als Text in die Seite gegeben: keine Verweise nach außen.

/**
 * Die vier Spieler. tempo: so viel vom Tempolimit fährt er · quote: so oft (0…1) hält er am Navi-Ziel, an einem Brunnen, einem
 * Automaten oder einer Parklücke am Weg · akku: ab so viel Prozent plant er einen Ladestopp · patzer: im Mittel alle so viele
 * Sekunden ein Fahrfehler · pause: ebenso Pause, verborgener Tab, Einstellungen · spiel: Tasten ohne Anlass.
 */
export const SPIELER = {
  troedler: { name: 'Trödler', tempo: 0.6, quote: { ziel: 0.9, brunnen: 0.5, automat: 0.6, luecke: 0.6 }, akku: 50, patzer: 400, pause: 600, spiel: 120, bremst: 1 },
  gemuetlich: { name: 'Gemütlicher', tempo: 1, quote: { ziel: 1, brunnen: 0.25, automat: 0.35, luecke: 0.4 }, akku: 35, patzer: 240, pause: 900, spiel: 90, bremst: 1 },
  zuegig: { name: 'Zügiger', tempo: 1.7, quote: { ziel: 0.8, brunnen: 0.05, automat: 0.1, luecke: 0.15 }, akku: 15, patzer: 60, pause: 1200, spiel: 60, bremst: 0.6 },
  kind: { name: 'Kind', tempo: 1.2, quote: { ziel: 0.6, brunnen: 0.3, automat: 0.8, luecke: 0.8 }, akku: 10, patzer: 25, pause: 200, spiel: 6, bremst: 0.5 },
};

/**
 * Genau so viele Schritte spielen, auch wenn der Tab dazwischen verborgen liegt: Dann hört spiele(schritte) früher auf und meldet
 * { schritte, verborgen }, verstecke(Sekunden) legt den Tab nach hinten und holt ihn wieder, und der Rest wird nachgeholt.
 */
export async function ganz(schritte, spiele, verstecke) {
  let r;
  for (let offen = schritte; offen > 0; offen -= r.schritte) {
    r = await spiele(offen);
    if (!(r.schritte > 0)) throw new Error('der Spieler kommt nicht weiter');
    if (r.verborgen) await verstecke(r.verborgen);
  }
  return r;
}

/** Zwei Beträge in Euro sind auf den Cent gleich. Was keine Zahl ist, ist nie gleich. */
export const centgleich = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 0.005;

/** Startzeit für das Menü: volle Stunde 0 bis 23 in Minuten seit Mitternacht (save.js startzeit), sonst null. */
export function startMinuten(uhr) {
  const h = typeof uhr === 'string' && /^\d+$/.test(uhr) ? Number(uhr) : uhr;
  return Number.isInteger(h) && h >= 0 && h < 24 ? h * 60 : null;
}

/**
 * Mitten im Stream neu geladen: Was stimmt danach nicht? vor kurz nach pagehide: wallet, offen (was das Spiel selbst als Stand des
 * Streams nennt, game.interim), gemerkt (was davon im Spielstand liegt), streams und visits; nach dem Neuladen wallet, streams,
 * visits und offen (steht der alte Stream noch da?).
 */
export function nachNeuladen(vor, nach) {
  const rot = [];
  if (!Number.isFinite(vor.offen)) return [`vor dem Neuladen nennt der laufende Stream keinen Betrag (${vor.offen})`];
  if (!centgleich(vor.gemerkt, vor.offen)) rot.push(`beim Schließen der Seite sind ${vor.gemerkt} € gemerkt, der Stream steht bei ${vor.offen} €`);
  const soll = Math.round((vor.wallet + vor.offen) * 100) / 100;
  if (!centgleich(nach.wallet, soll)) rot.push(`nach dem Neuladen ${nach.wallet} € statt ${soll} € (vorher ${vor.wallet}, offen ${vor.offen})`);
  if (nach.streams !== vor.streams + 1) rot.push(`nach dem Neuladen ${nach.streams} gezählte Streams statt ${vor.streams + 1}`);
  if (!(nach.visits >= vor.visits)) rot.push(`nach dem Neuladen nur noch ${nach.visits} statt ${vor.visits} besuchte Orte`);
  if (nach.offen) rot.push('nach dem Neuladen steht der alte Stream noch offen');
  return rot;
}

/**
 * Was der Spieler aufschrieb, als Zeilen für Buch, Texte und Fehler. ab: so viele Sekunden waren schon gespielt, als seine Seite
 * lud – nach dem Neuladen zählt er wieder von vorn, das Buch zählt weiter.
 */
export function zeilen(r, ab = 0) {
  return {
    buch: [...r.buch.map((b) => `${uhrzeit(b[0] + ab)}  ${b[1]}  ${b[2]}`), ...r.leer.map((l) => `        ohne Folge: ${l}`)],
    texte: r.texte.map(([t, wer, was]) => `${uhrzeit(t + ab)}  ${wer}: ${was}`),
    rot: r.maengel.map((m) => `${m.art} (${m.t + ab} s, ${m.wo}): ${m.text}`),
  };
}

/** Spielzeit in Sekunden als h:mm:ss. */
export const uhrzeit = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/**
 * Was der Spieler Nummer i (Reihenfolge in SPIELER) in einer Nacht spielt. nacht: Jahr und Tag im Jahr (26363, date +%y%j). Jede
 * Nacht ein anderer Tag im Jahr, eine andere Uhrzeit und ein anderer Zufall, abwechselnd am Rechner und am Handy. In 365 Nächten
 * kommt jeder Tag dran, in 48 jede Stunde an beiden Geräten. (Codex, 29.12.2026: Nach der Zahl allein spielte jeder Spieler je Gerät
 * immer zu denselben drei Stunden. Und nach Jahr und Tag statt der fortlaufenden Nacht kam über Neujahr mancher Tag doppelt.)
 */
export function nachtPlan(nacht, i) {
  const keim = nacht * 4 + i;
  const n = Math.round(Date.UTC(2000 + Math.floor(nacht / 1000), 0, nacht % 1000) / 864e5);
  return { keim, handy: (n + i) % 2 === 1, datum: Date.UTC(2027, 0, 1 + (((n * 4 + i) * 97) % 365), 12), uhr: (7 * Math.floor(n / 2) + 13 * (n % 2) + 6 * i) % 24 };
}

export function spieler([typ, keim]) {
  let a = keim >>> 0;
  const z = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const M = window.__MA;
  const g = M.game;
  const p = g.player;
  const centgleich = (x, y) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) < 0.005; // (wie oben: Diese Funktion läuft in der Seite)
  // was geschah (Buch der Ereignisse) und was nicht stimmt
  const S = (window.__SPIELER = { t: 0, buch: [], maengel: [], zahl: {}, texte: [], hoch: {}, unten: new Map() });
  const zaehle = (was) => (S.zahl[was] = (S.zahl[was] || 0) + 1);
  const mangel = (art, text) => {
    if (S.maengel.filter((m) => m.art === art).length < 3) S.maengel.push({ art, t: Math.round(S.t), text, wo: wo() });
    zaehle('Mangel ' + art);
  };
  const wo = () => {
    const sec = M.trip?.section;
    return `${M.state} ${sec?.kind ?? ''} ${sec?.kind === 'stadt' ? M.orte[sec.place]?.name : ''} s ${Math.round(p.s)}, ${Math.round(p.speed * 3.6)} km/h`;
  };

  // --- Geld: Mit welchem Guthaben begann der laufende Stream (S.guthaben)? Beginnt er aus der Pause heraus neu, ist der alte
  // da schon gebucht (main.js startRun)
  S.guthaben = null;
  const starte = g.start;
  g.start = (save) => {
    if (S.guthaben !== null && g.running && !g.over) {
      const soll = Math.round((S.guthaben + g.interim().money) * 100) / 100;
      if (!centgleich(soll, save.wallet)) mangel('Geld', `Neustart: am Guthaben stehen ${save.wallet} € statt ${soll} €`);
      S.buch.push([Math.round(S.t), 'Neustart', `${S.guthaben} € + ${g.interim().money} € = ${save.wallet} €`]);
    }
    S.guthaben = save.wallet;
    S.gebucht = null;
    return starte.call(g, save);
  };
  /** Der Stream ist zu Ende und gebucht: stimmt das Guthaben? Gleich im nächsten Bild, denn im Abspann führt ein Knopf in den Shop. */
  const abrechnung = () => {
    const o = g.over;
    if (S.guthaben === null || S.gebucht === o || !o?.booked) return;
    S.gebucht = o;
    const soll = Math.round((S.guthaben + o.money) * 100) / 100;
    if (!centgleich(soll, M.save.wallet)) mangel('Geld', `Der Stream endete (${o.reason}) mit ${o.money} €, am Guthaben stehen ${M.save.wallet} € statt ${soll} €`);
    S.buch.push([Math.round(S.t), 'Stream zu Ende', `(${o.reason}) ${o.money} €, Guthaben ${M.save.wallet} €`]);
  };

  // --- Ohren und Augen: jede Zeile im Chat, jeder Hinweis und jeder gesprochene Satz, zum Lesen und auf kaputte Stellen geprüft
  const KAPUTT = /undefined|\bNaN\b|\[object|\bInfinity\b|\{[a-zA-Z]+\}|\$\{/;
  const hoere = (was, wer) => {
    const fn = M.ui[was];
    if (typeof fn !== 'function') return;
    M.ui[was] = (...a) => {
      const text = was === 'chat' ? a[0].text : was === 'durchsage' ? a[1] : a[0];
      if (typeof text === 'string') {
        S.texte.push([Math.round(S.t), wer(a), text]);
        if (KAPUTT.test(text)) mangel('Text', `${wer(a)}: ${text}`);
      }
      return fn.apply(M.ui, a);
    };
  };
  hoere('chat', (a) => a[0].bot || a[0].name);
  hoere('toast', () => 'Hinweis');
  hoere('nomi', () => 'OMI');
  hoere('naviDurchsage', () => 'Navi-Durchsage');
  hoere('adam', (a) => a[2] || 'Mini Adam');
  hoere('studio', () => 'Sprachstudio');
  hoere('studioDurchsage', () => 'Sprachstudio-Durchsage');
  hoere('megafon', (a) => 'Megafon ' + (a[2] || ''));
  hoere('durchsage', (a) => 'Durchsage ' + a[0]);
  hoere('brunnenAntwort', (a) => a[2] || 'Brunnen');

  // --- Hände: Tasten und Knöpfe ---------------------------------------------------------------------------------------
  const ereignis = (art, code) => window.dispatchEvent(new KeyboardEvent(art, { code, key: code.replace(/^Key/, '').toLowerCase(), bubbles: true, cancelable: true }));
  const druecke = (code, sek = 0.12) => {
    if (!S.unten.has(code)) ereignis('keydown', code);
    S.unten.set(code, S.t + sek);
  };
  const lass = (code) => {
    if (S.unten.delete(code)) ereignis('keyup', code);
  };
  const halte = (code, an) => (an ? druecke(code, 1e9) : lass(code));
  const klicke = (wahl) => {
    const b = typeof wahl === 'string' ? document.querySelector(wahl) : wahl;
    if (!b || b.disabled || !b.getClientRects().length) return false;
    b.click();
    zaehle('Klick ' + (b.dataset.action || b.className || b.tagName));
    return true;
  };

  // --- Fahren ---------------------------------------------------------------------------------------------------------
  const entscheid = new WeakMap(); // Abschnitt → { ziel, brunnen, automat, luecke }: einmal je Durchfahrt gewürfelt
  const will = (sec, was) => {
    if (!entscheid.has(sec)) entscheid.set(sec, {});
    const e = entscheid.get(sec);
    return (e[was] ??= z() < typ.quote[was]);
  };
  /** Der nächste Halt, den er will: { s, was } oder null. */
  function halt() {
    const T = M.trip;
    const sec = T?.section;
    if (!sec) return null;
    const out = [];
    const o = M.welt.arrival.stop(T);
    if (o && (o.place < 0 || will(o.sec, 'ziel'))) out.push({ s: o.s, was: o.place >= 0 ? 'ziel' : 'laden' });
    for (const c of T.cur.sections) {
      if (c.kind !== 'stadt' || c.start || c.s1 < p.s || c.s0 > p.s + 600) continue;
      const am = M.automatOf(c);
      if (am && !g.kaugummi.done.has(c) && will(c, 'automat')) out.push({ s: am.s - 2.5, was: 'automat' });
      if (c.place !== T.target && !g.wayDone.has(c) && will(c, 'brunnen')) {
        const q = M.welt.square(c);
        if (q?.stop) out.push({ s: q.stop.s, was: 'brunnen' });
      }
    }
    const l = g.markt.ahead(400);
    if (l && will(l.sec, 'luecke')) out.push({ s: Math.min(l.b.s0 + 1.5, (l.b.s0 + l.b.s1) / 2), was: 'luecke' });
    // (was dicht hinter ihm liegt, ist verpasst; ein Halt gilt bis 3 m dahinter)
    return out.filter((h) => h.s > p.s - 3 && !S.vorbei?.has(h.was + Math.round(h.s))).sort((x, y) => x.s - y.s)[0] || null;
  }
  // Überholen: Der Autopilot hält die rechte Spur und fädelt sich durch Baustellen (Baustelle.steer). Der Spieler gibt ihm die
  // Spur vor: links vorbei, wenn dort Platz ist, und wieder nach rechts. Die linke Spur nimmt er nur, wenn der Chat sie freigab.
  const SPUREN = [5.625, 1.875, -1.875];
  let spur = 0;
  let spurT = 0;
  const steer = g.bau.steer;
  g.bau.steer = (want, s) => {
    const x = steer.call(g.bau, want, s);
    return x === SPUREN[0] ? SPUREN[spur] : x;
  };
  const frei = (x, hinten, vorn) => !M.traffic.cars.some((c) => Math.abs(c.x - x) < 2.4 && c.s > p.s - hinten && c.s < p.s + vorn);
  function spurwahl(dt, soll) {
    if (M.trip.section.kind !== 'ab') return void (spur = 0);
    if ((spurT -= dt) > 0) return;
    spurT = 1.2;
    const vor = M.traffic.cars.some((c) => Math.abs(c.x - SPUREN[spur]) < 2 && c.s > p.s && c.s < p.s + 20 + p.speed * 1.6 && (c.speed ?? 0) < soll - 2);
    if (vor && spur < SPUREN.length - 1 && frei(SPUREN[spur + 1], 30, 45)) {
      spur++;
      spurT = 3;
      zaehle('Überholt');
    } else if (!vor && spur > 0 && frei(SPUREN[spur - 1], 18, 30 + p.speed * 1.5)) {
      spur--;
      spurT = 2;
    }
  }
  S.vorbei = new Set();
  let steht = 0; // Sekunden im Stand am gewählten Halt
  let patzer = null; // { bis, tasten } ein Fahrfehler läuft
  function fahre(dt) {
    const T = M.trip;
    if (!T?.section) return;
    const v = p.speed;
    if (!patzer && z() < dt / typ.patzer) {
      // verreißen, Vollgas, Vollbremsung, falscher Gang
      const art = ['links', 'rechts', 'gas', 'bremse', 'rueckwaerts'][Math.floor(z() * 5)];
      patzer = { art, bis: S.t + 0.4 + z() * 2.2 };
      zaehle('Patzer ' + art);
    }
    if (patzer) {
      const { art } = patzer;
      M.xxl.auto = art === 'links' || art === 'rechts' || art === 'rueckwaerts' ? false : 'lenken';
      halte('ArrowLeft', art === 'links');
      halte('ArrowRight', art === 'rechts');
      halte('ArrowUp', art === 'gas');
      halte('ArrowDown', art === 'bremse' || art === 'rueckwaerts');
      if (S.t >= patzer.bis) {
        patzer = null;
        for (const c of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) lass(c);
        M.xxl.auto = 'lenken';
      }
      return;
    }
    M.xxl.auto = 'lenken';
    // Akku: rechtzeitig einen Ladestopp planen
    if (p.battery < typ.akku && T.post < 0 && T.stop < 0 && !g.charging && S.t - (S.lade ?? -99) > 30) {
      S.lade = S.t;
      druecke('KeyL');
      zaehle('Taste L');
    }
    let soll = Math.max(20, (p.limits?.posted || 100) * typ.tempo) / 3.6;
    const h = halt();
    if (h) {
      const d = h.s - p.s;
      soll = Math.min(soll, d > 0.3 ? Math.sqrt(2 * 2.6 * (d - 0.2)) : 0);
      if (v < 0.1 && Math.abs(d) < 6) {
        steht += dt;
        // steht er: die Aktionstaste, wenn das Spiel sie anbietet; tut sich nichts, fährt er nach einer Weile weiter
        if (steht > 1.2 && z() < dt * 1.5) druecke(z() < 0.8 ? 'KeyE' : h.was === 'automat' ? 'KeyK' : h.was === 'brunnen' ? 'KeyB' : 'KeyL');
        if (steht > 14) {
          S.vorbei.add(h.was + Math.round(h.s));
          zaehle('Halt ohne Folge: ' + h.was);
          (S.leer ??= []).push(`${h.was} bei ${wo()}, ${d.toFixed(1)} m vom Halt, x ${p.x.toFixed(1)}`);
          steht = 0;
        }
      }
    } else steht = 0;
    spurwahl(dt, soll);
    // Verkehr voraus in der eigenen Spur
    if (z() < typ.bremst || v < 8) {
      for (const c of M.traffic.cars) {
        const d = c.s - p.s;
        if (d > 0 && d < 90 && Math.abs(c.x - p.x) < 2) soll = Math.min(soll, Math.max(0, (c.speed ?? 0) + (d - 12) * 0.35));
      }
    }
    const bremsen = v > soll + 0.6 || (soll === 0 && v > 0.03);
    halte('ArrowDown', bremsen && v > 0.03 && p.gear !== 'R');
    halte('ArrowUp', !bremsen && v < soll - 0.4);
    if (p.gear === 'R' && v <= 0.03) druecke('ArrowUp', 0.3);
  }

  // --- in den Szenen, ohne Anlass, in den Menüs -------------------------------------------------------------------------
  const TASTEN = ['Space', 'KeyX', 'KeyH', 'KeyV', 'KeyC', 'KeyE', 'KeyL', 'KeyB', 'KeyK', 'KeyR', 'Enter', 'ArrowLeft', 'ArrowRight'];
  const spielen = (dt) => {
    if (z() >= dt / typ.spiel) return;
    const k = TASTEN[Math.floor(z() * TASTEN.length)];
    druecke(k, 0.05 + z() * 0.4);
    zaehle('Taste ' + k);
  };
  const szene = (dt) => {
    if (z() >= dt * 0.7) return;
    druecke(['KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Space', 'KeyK'][Math.floor(z() * 8)], 0.1);
  };
  let menuT = 0;
  function menue(dt) {
    menuT += dt;
    if (menuT < 0.8) return;
    menuT = 0;
    const cur = M.menus.current;
    if (!cur) return;
    // aus dem Titel und dem Abspann fährt er los, aus der Pause weiter; vorher sieht er sich manchmal um
    const los = { title: 'start', over: 'restart', pause: 'resume' }[cur];
    const box = document.querySelector('.screen-' + cur);
    const knoepfe = [...box.querySelectorAll('[data-action], input[type=checkbox], input[type=range], select')].filter((b) => b.getClientRects().length && !b.disabled);
    S.menuN = (S.menuN || 0) + 1;
    if (los && (S.menuN > 6 || z() < 0.4)) {
      S.menuN = 0;
      if (klicke(box.querySelector(`[data-action="${los}"]`))) return;
      if (cur === 'over' && klicke(box.querySelector('[data-action="menu"]'))) return;
    }
    if (!los && (S.menuN > 5 || z() < 0.3)) return void (klicke(box.querySelector('[data-action="back"]')) || ereignis('keydown', 'Escape'));
    const b = knoepfe[Math.floor(z() * knoepfe.length)];
    // (nicht den Spielstand löschen, nicht die Seite verlassen, nicht den Stream aus der Pause beenden – das zählt die Probe selbst)
    if (!b || /reset|vollbild|feedback|quit|restart|update|neuladen/i.test(b.dataset.action || '') || b.tagName === 'A' || b.closest('a')) return;
    if (b.tagName === 'SELECT') {
      if (/jahr|zeit|start/i.test(b.name + b.dataset.key + b.id)) return;
      b.selectedIndex = Math.floor(z() * b.options.length);
      b.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (b.type === 'range') {
      b.value = Number(b.min || 0) + z() * (Number(b.max || 1) - Number(b.min || 0));
      b.dispatchEvent(new Event('input', { bubbles: true }));
      b.dispatchEvent(new Event('change', { bubbles: true }));
    } else klicke(b);
  }

  // --- Regeln, die immer gelten -----------------------------------------------------------------------------------------
  const rund = (x) => Math.round(x * 100) / 100;
  let still = 0; // Sekunden ohne Vorankommen, obwohl er Strom gibt
  let szeneT = 0; // Sekunden in derselben Szene
  let szeneArt = '';
  let stand = null;
  let hier = null; // die letzte Ortsdurchfahrt
  function pruefe(dt) {
    const T = M.trip;
    // Geld: Die Summe der Posten ist der Stand der Kasse, und jede Zahl ist eine
    const summe = Object.values(g.breakdown ?? {}).reduce((x, y) => x + y, 0);
    if (g.running && !centgleich(summe, g.money)) mangel('Geld', `Kasse ${rund(g.money)} €, Summe der Posten ${rund(summe)} €: ${JSON.stringify(g.breakdown)}`);
    // Stillstand: Er gibt Strom, und der Wagen kommt nicht voran
    const inSzene = M.tv.on ? 'BrunnenTV' : M.stop.on ? 'Ladestopp' : M.markt.on ? 'Parklücke' : M.kaugummi.on ? 'Automat' : g.halt ? 'Halt' : '';
    if (M.state === 'drive' && !M.paused && !inSzene && S.unten.has('ArrowUp') && Math.abs(p.speed) < 0.2) still += dt;
    else still = 0;
    if (still > 20) {
      mangel('Stillstand', `20 s Strom, der Wagen steht (Gang ${p.gear}, Akku ${p.battery.toFixed(0)} %, ${T?.section?.kind})`);
      still = 0;
    }
    if (inSzene && inSzene === szeneArt) szeneT += dt;
    else szeneT = 0;
    if (inSzene && inSzene !== szeneArt) {
      zaehle('Szene ' + inSzene);
      S.buch.push([Math.round(S.t), 'Szene', `${inSzene}, ${wo()}`]);
    }
    szeneArt = inSzene;
    if (szeneT > 240) {
      mangel('Szene hängt', `${inSzene} läuft seit vier Minuten`);
      szeneT = 0;
    }
    // Texte auf dem Schirm: die Anzeigen beim Fahren und das offene Menü
    for (const el of document.querySelectorAll('.hud, .screen:not(.hidden)')) {
      const k = KAPUTT.exec(el.textContent);
      if (k) mangel('Text', `„${el.textContent.slice(Math.max(0, k.index - 70), k.index + 50)}“`);
    }
    const ort = T?.section?.kind === 'stadt' ? T.section : null;
    if (ort && ort !== hier) {
      S.buch.push([Math.round(S.t), 'Ort', `${M.orte[ort.place]?.name}${ort.place === T.target ? ' (Ziel)' : ''}, Akku ${p.battery.toFixed(0)} %, Kasse ${rund(g.money || 0)} €`]);
      zaehle('Orte');
    }
    if (ort) hier = ort;
    for (const [k, v] of Object.entries({ s: p.s, x: p.x, tempo: p.speed, akku: p.battery, km: g.odometer, ...(g.running ? { zuschauer: g.viewers } : {}) })) if (!Number.isFinite(v)) mangel('Zahl', `${k} = ${v}`);
    // Zustände fürs Buch
    if (M.state !== stand) {
      S.buch.push([Math.round(S.t), M.state, wo()]);
      stand = M.state;
      zaehle('Zustand ' + stand);
    }
    const R = M.renderer.info;
    // (ohne den Inhalt der Menüs: Der Shop allein hat über tausend Elemente, wächst aber nicht)
    const knoten = document.getElementsByTagName('*').length - document.querySelectorAll('.screen *').length;
    for (const [k, v] of Object.entries({ geometrien: R.memory.geometries, texturen: R.memory.textures, programme: R.programs?.length ?? 0, knoten })) S.hoch[k] = Math.max(S.hoch[k] || 0, v);
  }

  let takt = 0;
  /** Vor jedem Bild: dt Sekunden Spielzeit. */
  S.vor = (dt) => {
    S.t += dt;
    for (const [code, bis] of S.unten) if (S.t >= bis) lass(code);
    abrechnung();
    if (M.menus.open) {
      for (const c of ['ArrowUp', 'ArrowDown']) lass(c);
      menue(dt);
    } else if (M.state === 'charge') {
      if (z() < dt * 0.1) M.skipIntro();
    } else if (M.state === 'drive' && !g.over) {
      if (M.tv.on || M.stop.on || M.markt.on || M.kaugummi.on) {
        for (const c of ['ArrowUp', 'ArrowDown']) if (S.unten.get(c) > 1e8) lass(c);
        szene(dt);
        steht = 0;
      } else fahre(dt);
      spielen(dt);
      if (z() < dt / typ.pause) {
        if (z() < 0.5) druecke('KeyP');
        else S.verborgen = 3 + z() * 60; // (die Probe versteckt den Tab: spieler-probe.mjs)
        zaehle('Pause');
      }
    }
    if ((takt += dt) >= 0.5) {
      pruefe(takt);
      takt = 0;
    }
  };
  /** n Bilder zu dt spielen, nur das letzte zeichnen (bild). Liegt der Tab dabei verborgen, hört er früher auf (schritte). */
  S.spiele = (n, dt, bild) => {
    let schritte = 0;
    for (let i = 0; i < n; i++) {
      S.vor(dt);
      window.__UHR.vor(dt * 1000);
      M.step(dt, dt, bild && i === n - 1);
      schritte++;
      if (S.verborgen) break;
    }
    return { schritte, t: S.t, verborgen: S.verborgen || 0, state: M.state, km: g.odometer / 1000 };
  };
  return Object.keys(typ).length;
}
