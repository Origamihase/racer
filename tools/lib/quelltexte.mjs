// Alle Texte aus dem Quelltext von src/: jede Zeichenkette ('…', "…", `…`) jeder Datei, ohne Kommentare und ohne
// reguläre Ausdrücke. Für Prüfstände, die Regeln über das prüfen, was Spieler lesen oder hören (tools/regeln-test.mjs),
// und zwar überall – nicht nur in einer Liste von Dateien, in der eine neue Datei mit Texten leicht fehlt.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/** Alle Dateien unter dir (relativ zum Repo) mit einer der Endungen, sortiert. */
export function dateien(dir = 'src', endungen = ['.js']) {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (endungen.some((x) => e.name.endsWith(x))) out.push(relative(ROOT, p).replaceAll('\\', '/'));
    }
  };
  walk(join(ROOT, dir));
  return out.sort();
}

// nach diesen Zeichen (oder Wörtern) beginnt mit „/“ ein regulärer Ausdruck, sonst ist es eine Division
const VOR_REGEX = /[=(,:;!&|?{}[\n+\-*%<>~^]$/;
const WORT_VOR_REGEX = /(?:^|[^\w$.])(?:return|typeof|case|in|of|delete|void|throw|new|else|do)$/;

/**
 * Zerlegt JavaScript in seine Zeichenketten: [{ text, zeile, art: "'" | '"' | '`' }]. In `…${…}…` zählt nur der Text
 * außerhalb der Klammern (dort steht eine Lücke ␣), die Zeichenketten in den Klammern kommen einzeln. Escapes bleiben,
 * wie sie im Quelltext stehen, bis auf \' \" \` und \n (Zeilenumbruch).
 */
export function zeichenketten(code) {
  const out = [];
  let i = 0;
  let zeile = 1;
  // was zuletzt an Code kam (ohne Leerraum): entscheidet, ob „/“ teilt oder einen regulären Ausdruck beginnt
  let vor = '\n';
  const n = code.length;
  const merk = (c) => {
    vor = (vor + c).slice(-12);
  };
  const lies = (ende) => {
    // ab dem Zeichen nach dem öffnenden Anführungszeichen; gibt den Text zurück und steht hinter dem schließenden
    let text = '';
    const z0 = zeile;
    for (; i < n; i++) {
      const c = code[i];
      if (c === '\\') {
        const d = code[i + 1];
        if (d === '\n') zeile++;
        else text += d === 'n' ? '\n' : d === "'" || d === '"' || d === '`' ? d : c + d;
        i++;
      } else if (c === ende) {
        i++;
        break;
      } else if (ende === '`' && c === '$' && code[i + 1] === '{') {
        // der Ausdruck in der Lücke: wie Code lesen, bis seine Klammer schließt
        i += 2;
        text += '␣';
        innen();
        i--;
      } else {
        if (c === '\n') zeile++;
        text += c;
      }
    }
    out.push({ text, zeile: z0, art: ende });
  };
  // Code bis zur schließenden Klammer einer Lücke (tiefe 0) bzw. bis zum Ende
  function innen(top = false) {
    let tiefe = 0;
    while (i < n) {
      const c = code[i];
      const d = code[i + 1];
      if (c === '\n') {
        zeile++;
        i++;
        if (!/[\w$)\]]$/.test(vor)) merk('\n');
      } else if (c === ' ' || c === '\t' || c === '\r') i++;
      else if (c === '/' && d === '/') {
        while (i < n && code[i] !== '\n') i++;
      } else if (c === '/' && d === '*') {
        const e = code.indexOf('*/', i + 2);
        const stop = e < 0 ? n : e + 2;
        for (; i < stop; i++) if (code[i] === '\n') zeile++;
      } else if (c === "'" || c === '"' || c === '`') {
        i++;
        lies(c);
        merk('"');
      } else if (c === '/' && (VOR_REGEX.test(vor) || WORT_VOR_REGEX.test(vor))) {
        // regulärer Ausdruck: bis zum schließenden „/“ außerhalb einer Zeichenklasse
        let klasse = false;
        for (i++; i < n; i++) {
          const r = code[i];
          if (r === '\\') i++;
          else if (r === '[') klasse = true;
          else if (r === ']') klasse = false;
          else if ((r === '/' && !klasse) || r === '\n') break;
        }
        i++;
        while (i < n && /[a-z]/.test(code[i])) i++;
        merk('"');
      } else {
        if (c === '{') tiefe++;
        else if (c === '}') {
          if (!top && tiefe === 0) {
            i++;
            return;
          }
          tiefe--;
        }
        merk(c);
        i++;
      }
    }
  }
  innen(true);
  return out;
}

/** Alle Zeichenketten aller Dateien unter src/: [{ datei, zeile, text, art }]. */
export function alleTexte(dir = 'src') {
  const out = [];
  for (const datei of dateien(dir)) {
    for (const z of zeichenketten(readFileSync(join(ROOT, datei), 'utf8'))) out.push({ datei, ...z });
  }
  return out;
}
