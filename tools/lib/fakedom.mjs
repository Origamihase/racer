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
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return (...a) => (num(...a), grad);
      return (...a) => num(...a);
    },
    set: (t, k, v) => ((t[k] = v), true),
  });
}

export function node(tag) {
  const n = { tag, kids: [], dataset: {}, style: {}, className: '', disabled: false, own: '', attrs: {}, clientWidth: 0, clientHeight: 0 };
  const has = (c) => n.className.split(/\s+/).includes(c);
  n.classList = { contains: has, add: (c) => !has(c) && (n.className = (n.className + ' ' + c).trim()), remove: () => {}, toggle: () => {} };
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
