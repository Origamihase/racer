// Ein kleines DOM für Prüfstände ohne Browser (Audit 3, Befund 10: Verhalten prüfen statt Quelltext): genug, damit die
// Menüs (src/ui/menus.js) ihre Seiten aufbauen, und eine Zeichenfläche, die ihre Aufrufe zählt und ungültige Zahlen
// meldet. installDom() setzt document und ResizeObserver, all(n) liefert einen Knoten samt allen Kindern.
export const calls = { fill: 0, stroke: 0, text: 0, bad: 0 };

export function ctx2d() {
  const num = (...a) => a.every((x) => typeof x !== 'number' || Number.isFinite(x)) || calls.bad++;
  const grad = { addColorStop: () => {} };
  return new Proxy({}, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'fill') return () => calls.fill++;
      if (k === 'fillRect') return (...a) => (num(...a), calls.fill++);
      if (k === 'stroke' || k === 'strokeRect') return () => calls.stroke++;
      if (k === 'fillText') return (s, ...a) => (num(...a), calls.text++);
      if (k === 'measureText') return (s) => ({ width: String(s).length * 7 });
      if (k === 'getImageData') return (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return (...a) => (num(...a), grad);
      return (...a) => num(...a);
    },
    set: (t, k, v) => ((t[k] = v), true),
  });
}

export function node(tag) {
  const n = { tag, kids: [], dataset: {}, style: {}, className: '', disabled: false, own: '', attrs: {}, clientWidth: 0, clientHeight: 0 };
  // classList wie im Browser (Gemini-Prüfauftrag 29.11.2026: remove und toggle taten vorher nichts – ein Prüfstand, der
  // nach „hidden“ fragt, hätte nie bemerkt, dass eine Seite wieder sichtbar wird)
  const list = () => n.className.split(/\s+/).filter(Boolean);
  const has = (c) => list().includes(c);
  const add = (...cs) => {
    for (const c of cs) if (!has(c)) n.className = [...list(), c].join(' ');
  };
  const remove = (...cs) => {
    n.className = list().filter((c) => !cs.includes(c)).join(' ');
  };
  const toggle = (c, force) => {
    const on = force === undefined ? !has(c) : !!force;
    if (on) add(c);
    else remove(c);
    return on;
  };
  n.classList = { contains: has, add, remove, toggle };
  n.appendChild = (c) => (n.kids.push(c), c);
  n.append = (...cs) => cs.forEach((c) => n.kids.push(typeof c === 'string' ? Object.assign(node('#text'), { own: c }) : c));
  Object.defineProperty(n, 'textContent', {
    get: () => n.own + n.kids.map((c) => c.textContent || '').join(''),
    set: (v) => {
      n.own = String(v);
      n.kids = [];
    },
  });
  n.querySelector = () => null;
  n.querySelectorAll = () => [];
  n.addEventListener = n.removeEventListener = () => {};
  n.setAttribute = (k, v) => (n.attrs[k] = v);
  if (tag === 'canvas') {
    const c = ctx2d();
    n.getContext = () => c;
  }
  return n;
}

export const all = (n) => [n, ...n.kids.flatMap(all)];

export function installDom() {
  globalThis.document = globalThis.document || { createElement: node, fullscreenEnabled: false };
  globalThis.ResizeObserver = globalThis.ResizeObserver || class {
    observe() {}
    disconnect() {}
  };
}

// --- Ein Seiten-DOM für das echte HUD (ui.js) ----------------------------------------------------------------------
// (Audit 8, Befund C2, 16.12.2026: Ob das HUD nach dem Ende eines Streams alles ausblendet, lässt sich nur am echten
// HUD prüfen – dafür braucht es Eltern, Kinder, remove() und Wähler wie '.strip:not(.lego)' oder '.top-row > *'.)
// Ohne Layout: Jede Größe und Lage ist 0, Messungen im HUD finden also nie zu wenig Platz.

const NULL_RECT = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 };

/** Ein Glied eines Wählers ('div', '#a', '.a.b', '*', mit :not(…), [attr], [data-x="v"], [type=range]) als { tag, id, cls, not, attr }. */
function glied(s) {
  const g = { tag: '', id: '', cls: [], not: [], attr: [] };
  const rest = s
    .replace(/:not\(([^)]*)\)/g, (m, innen) => (g.not.push(glied(innen)), ''))
    .replace(/\[([\w-]+)(?:=("?)([^"\]]*)\2)?\]/g, (m, name, q, v) => (g.attr.push({ name, v }), ''))
    .replace(/#([\w-]+)/, (m, id) => ((g.id = id), ''));
  const m = /^([a-z*][a-z0-9]*)?((?:\.[\w-]+)*)$/i.exec(rest);
  if (!m) throw new Error('fakedom: Wähler nicht verstanden: ' + s);
  g.tag = m[1] || '';
  g.cls = m[2].split('.').filter(Boolean);
  return g;
}
/** Wert eines Attributs am Knoten: disabled als Eigenschaft, data-… aus dataset, sonst aus attrs (undefined: fehlt). */
const attrWert = (n, name) => {
  if (name === 'disabled') return n.disabled ? '' : undefined;
  if (name === 'type' && n.type !== undefined) return n.type;
  if (name.startsWith('data-')) return n.dataset[name.slice(5).replace(/-(\w)/g, (m, c) => c.toUpperCase())];
  return n.attrs[name];
};
const passt = (n, g) => (!g.tag || g.tag === '*' || g.tag === n.tag) && (!g.id || g.id === n.id) && g.cls.every((c) => n.classList.contains(c)) && !g.not.some((x) => passt(n, x))
  && g.attr.every(({ name, v }) => (v === undefined ? attrWert(n, name) !== undefined : String(attrWert(n, name)) === v));
/** Wählerliste ('a, b > c, d e') als Listen von Schritten { comb: ' ' | '>', g }. */
function waehler(sel) {
  return sel.split(',').map((eins) => {
    const schritte = [];
    let comb = ' ';
    for (const t of eins.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/)) {
      if (t === '>') {
        comb = '>';
        continue;
      }
      schritte.push({ comb, g: glied(t) });
      comb = ' ';
    }
    return schritte;
  });
}
/** Trifft Schritt i (und die davor, an den Vorfahren bis unter oben) den Knoten n? */
function trifft(n, schritte, i, oben) {
  if (!passt(n, schritte[i].g)) return false;
  if (i === 0) return true;
  let p = n.parentNode;
  if (schritte[i].comb === '>') return !!p && p !== oben && trifft(p, schritte, i - 1, oben);
  for (; p && p !== oben; p = p.parentNode) if (trifft(p, schritte, i - 1, oben)) return true;
  return false;
}

/** Ein Element (oder mit tag '#text' ein Textknoten) mit Eltern, Kindern, classList, style und Wählern. */
export class Knoten {
  constructor(tag, text = '') {
    this.tag = tag;
    this.kids = [];
    this.parentNode = null;
    this.className = '';
    this.own = text;
    this.dataset = {};
    this.attrs = {};
    const props = {};
    this.style = { setProperty: (k, v) => (props[k] = v), getPropertyValue: (k) => props[k] ?? '', removeProperty: (k) => delete props[k] };
    this.offsetWidth = this.offsetHeight = this.offsetTop = this.offsetLeft = 0;
    this.clientWidth = this.clientHeight = this.scrollWidth = this.scrollHeight = this.scrollTop = 0;
    this.offsetParent = null;
    if (tag === 'canvas') {
      const c = ctx2d();
      this.getContext = () => c;
    }
  }

  get classList() {
    const list = () => this.className.split(/\s+/).filter(Boolean);
    const has = (c) => list().includes(c);
    const add = (...cs) => {
      for (const c of cs) if (!has(c)) this.className = [...list(), c].join(' ');
    };
    const remove = (...cs) => {
      this.className = list().filter((c) => !cs.includes(c)).join(' ');
    };
    const toggle = (c, force) => {
      const on = force === undefined ? !has(c) : !!force;
      if (on) add(c);
      else remove(c);
      return on;
    };
    return { contains: has, add, remove, toggle };
  }

  get children() {
    return this.kids.filter((k) => k.tag !== '#text');
  }

  get childNodes() {
    return this.kids.slice();
  }

  /** Ist n dieser Knoten oder einer darunter? (Menus.refresh: liegt der Fokus im Bildschirm) */
  contains(n) {
    for (let p = n; p; p = p.parentNode) if (p === this) return true;
    return false;
  }

  get firstChild() {
    return this.kids[0] || null;
  }

  get firstElementChild() {
    return this.children[0] || null;
  }

  get lastElementChild() {
    return this.children.at(-1) || null;
  }

  get childElementCount() {
    return this.children.length;
  }

  get parentElement() {
    return this.parentNode;
  }

  get nodeValue() {
    return this.tag === '#text' ? this.own : null;
  }

  set nodeValue(v) {
    if (this.tag === '#text') this.own = String(v);
  }

  get textContent() {
    return this.tag === '#text' ? this.own : this.kids.map((k) => k.textContent).join('');
  }

  set textContent(v) {
    for (const k of this.kids) k.parentNode = null;
    this.kids = [];
    if (this.tag === '#text') this.own = String(v);
    else if (String(v) !== '') this.appendChild(new Knoten('#text', String(v)));
  }

  appendChild(c) {
    c.remove();
    c.parentNode = this;
    this.kids.push(c);
    return c;
  }

  append(...cs) {
    for (const c of cs) this.appendChild(typeof c === 'string' ? new Knoten('#text', c) : c);
  }

  /** c vor ref einhängen (ref null: ans Ende) – Menus.speicherPlatz setzt die Zeile so zwischen die Teile einer Karte. */
  insertBefore(c, ref) {
    if (!ref) return this.appendChild(c);
    c.remove();
    c.parentNode = this;
    this.kids.splice(this.kids.indexOf(ref), 0, c);
    return c;
  }

  remove() {
    const p = this.parentNode;
    if (!p) return;
    p.kids.splice(p.kids.indexOf(this), 1);
    this.parentNode = null;
  }

  querySelectorAll(sel) {
    const listen = waehler(sel);
    const out = [];
    const walk = (n) => {
      for (const k of n.children) {
        if (listen.some((s) => trifft(k, s, s.length - 1, this))) out.push(k);
        walk(k);
      }
    };
    walk(this);
    return out;
  }

  querySelector(sel) {
    return this.querySelectorAll(sel)[0] || null;
  }

  getBoundingClientRect() {
    return { ...NULL_RECT };
  }

  addEventListener() {}

  removeEventListener() {}

  setAttribute(k, v) {
    this.attrs[k] = String(v);
  }

  getAttribute(k) {
    return this.attrs[k] ?? null;
  }
}

/**
 * Setzt document, window, getComputedStyle und ResizeObserver für das echte HUD (new UI(document.body)), auch wo
 * installDom() sie schon gesetzt hat. Rückgabe: document.body.
 */
export function installHud({ width = 1280, height = 720 } = {}) {
  const body = new Knoten('body');
  globalThis.document = {
    body,
    documentElement: new Knoten('html'),
    createElement: (t) => new Knoten(t),
    createElementNS: (ns, t) => new Knoten(t),
    querySelectorAll: (s) => body.querySelectorAll(s),
    querySelector: (s) => body.querySelector(s),
    fullscreenEnabled: false,
  };
  globalThis.window = { innerWidth: width, innerHeight: height, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} };
  globalThis.getComputedStyle = () => ({ maxHeight: '', paddingTop: '0', paddingBottom: '0', lineHeight: '16px' });
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  return body;
}
