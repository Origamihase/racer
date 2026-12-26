// Dropdown der Einstellungen. Der Fokus bleibt auf dem Knopf. Die Pfeile bewegen nur die Markierung,
// erst ein Klick, Enter oder A übernimmt sie. So erreicht auch das Gamepad die eingeklappte Zeile wie jede andere.
import { fmtClock } from '../util.js';

export const JAHRESWAHL = { label: 'Jahreszeit', id: 'jahreszeiten', prefix: 'wahl-', key: 'jahr', eintraege: [
  ['datum', 'Nach dem Datum'], ['fruehling', 'Frühling'], ['sommer', 'Sommer'], ['herbst', 'Herbst'], ['winter', 'Winter'],
] };
export const ZEITWAHL = {
  label: 'Startzeit', id: 'startzeiten', prefix: 'zeit-', key: 'zeit',
  eintraege: Array.from({ length: 24 }, (_, h) => [h * 60, fmtClock(h * 60) + ' Uhr']),
};

export function auswahlliste(zeile, { label, id, prefix, key, eintraege }, bisher, uebernehmen) {
  const feld = document.createElement('div');
  feld.className = 'listenwahl';
  zeile.appendChild(feld);
  const knopf = document.createElement('button');
  knopf.className = 'btn listenknopf';
  knopf.type = 'button';
  knopf.dataset.action = 'liste';
  knopf.dataset.liste = key;
  knopf.setAttribute('role', 'combobox');
  knopf.setAttribute('aria-haspopup', 'listbox');
  knopf.setAttribute('aria-controls', id);
  feld.appendChild(knopf);
  const liste = document.createElement('div');
  liste.id = id;
  liste.className = 'wahlliste';
  liste.setAttribute('role', 'listbox');
  liste.setAttribute('aria-label', label);
  feld.appendChild(liste);
  const optionen = eintraege.map(([wert, name]) => {
    const o = document.createElement('div');
    o.id = prefix + wert;
    o.textContent = name;
    o.dataset.action = 'listenwert';
    o.dataset.liste = key;
    o.dataset.value = String(wert);
    o.setAttribute('role', 'option');
    liste.appendChild(o);
    return o;
  });
  let gewaehlt = Math.max(0, eintraege.findIndex(([k]) => k === bisher));
  let aktiv = gewaehlt;

  function markiere(i) {
    aktiv = Math.max(0, Math.min(i, optionen.length - 1));
    for (let j = 0; j < optionen.length; j++) {
      optionen[j].setAttribute('aria-selected', String(j === aktiv));
      optionen[j].classList.toggle('gewaehlt', j === gewaehlt);
    }
    knopf.setAttribute('aria-activedescendant', liste.hidden ? '' : optionen[aktiv].id);
    if (!liste.hidden) optionen[aktiv].scrollIntoView?.({ block: 'nearest' });
  }
  function schliesse(fokus = true) {
    liste.hidden = true;
    knopf.setAttribute('aria-expanded', 'false');
    knopf.textContent = eintraege[gewaehlt][1];
    knopf.setAttribute('aria-label', label + ', ' + knopf.textContent);
    markiere(gewaehlt);
    if (fokus) knopf.focus();
  }
  function oeffne() {
    knopf.focus({ preventScroll: true });
    liste.hidden = false;
    knopf.setAttribute('aria-expanded', 'true');
    feld.scrollIntoView?.({ block: 'nearest' });
    markiere(gewaehlt);
    // Beim Öffnen auch die Stunden davor und danach zeigen. Nur die Liste
    // verschieben, damit der Knopf im kleinen Querformat im Bild bleibt.
    if (liste.scrollHeight > liste.clientHeight) {
      const o = optionen[aktiv].getBoundingClientRect();
      const l = liste.getBoundingClientRect();
      liste.scrollTop += (o.top + o.bottom - l.top - l.bottom) / 2;
    }
  }
  function waehle(i = aktiv) {
    const vorher = gewaehlt;
    gewaehlt = i;
    schliesse();
    if (i !== vorher) uebernehmen(eintraege[i][0]);
  }
  schliesse(false);

  return {
    get offen() { return !liste.hidden; },
    schliesse,
    key,
    klick(b) {
      if (b === knopf) {
        if (liste.hidden) oeffne();
        else schliesse();
      } else if (optionen.includes(b)) waehle(optionen.indexOf(b));
      else if (!liste.hidden) schliesse(false);
    },
    taste(code) {
      if (liste.hidden) return false;
      switch (code) {
        case 'Escape': case 'Backspace': schliesse(); break;
        case 'ArrowDown': case 'ArrowRight': case 'KeyS': case 'KeyD': markiere(aktiv + 1); break;
        case 'ArrowUp': case 'ArrowLeft': case 'KeyW': case 'KeyA': markiere(aktiv - 1); break;
        case 'Home': markiere(0); break;
        case 'End': markiere(optionen.length - 1); break;
        case 'Space': case 'Enter': case 'NumpadEnter': waehle(); break;
        case 'Tab': schliesse(false); return false;
        default: return false;
      }
      return true;
    },
    pad(dir, confirm, cancel) {
      if (cancel) schliesse();
      else if (confirm) waehle();
      else if (dir) markiere(aktiv + dir);
    },
  };
}
