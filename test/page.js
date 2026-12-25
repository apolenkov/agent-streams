// A small stand-in for the browser: enough of the DOM to run scheme/live.html in Node without packages.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const PAGE = path.join(__dirname, "..", "scheme");
const HTML = fs.readFileSync(path.join(PAGE, "live.html"), "utf8");
/** The scripts in the order of the page: the order is part of the contract between them. */
const SCRIPTS = [...HTML.matchAll(/<script src="([^"]+)"/g)].map((found) => found[1]);

class Element {
  constructor(tag) {
    this.tag = tag;
    this.attributes = {};
    this.children = [];
    this.parent = null;
    this.listeners = {};
    this.hidden = false;
    this.own = "";
    this.color = {};
    this.scrollLeft = 0;
    this.scrollWidth = 0;
    this.clientWidth = 0;
    this.offsetWidth = 380;
    this.offsetHeight = 200;
    this.box = { left: 100, top: 100, bottom: 200, width: 200, height: 890 };
    this.viewBox = { baseVal: { y: 0, height: 890 } };
    this.animating = null;
    const style = { values: {}, setProperty: (name, value) => (style.values[name] = value) };
    this.style = style;
    const names = () => (this.attributes.class ?? "").split(" ").filter(Boolean);
    const write = (list) => (this.attributes.class = list.join(" "));
    this.classList = {
      contains: (name) => names().includes(name),
      add: (name) => write([...new Set([...names(), name])]),
      remove: (...gone) => write(names().filter((name) => !gone.includes(name))),
      toggle: (name, on) => (on ? this.classList.add(name) : this.classList.remove(name)),
    };
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }
  getAttribute(name) {
    return this.attributes[name] ?? null;
  }
  get className() {
    return this.attributes.class ?? "";
  }
  set className(value) {
    this.attributes.class = value;
  }
  get dataset() {
    return { by: this.attributes["data-by"] };
  }
  get textContent() {
    return this.own + this.children.map((child) => child.textContent).join("");
  }
  set textContent(value) {
    this.children = [];
    this.own = String(value);
  }
  append(...items) {
    items.forEach((item) => {
      const child =
        typeof item === "string" ? Object.assign(new Element("#text"), { own: item }) : item;
      child.parent = this;
      this.children.push(child);
    });
  }
  replaceChildren(...items) {
    this.textContent = "";
    this.append(...items);
  }
  all() {
    return this.children.flatMap((child) => [child, ...child.all()]);
  }
  matches(selector) {
    return selector.split(",").some((one) => {
      const part = one.trim();
      if (part.startsWith("#")) return this.attributes.id === part.slice(1);
      if (part.startsWith(".")) return this.classList.contains(part.slice(1));
      if (part.startsWith("[")) return part.slice(1, -1) in this.attributes;
      return this.tag === part;
    });
  }
  closest(selector) {
    if (this.matches(selector)) return this;
    return this.parent === null ? null : this.parent.closest(selector);
  }
  addEventListener(type, listener) {
    (this.listeners[type] ??= []).push(listener);
  }
  emit(type, event = { target: this }) {
    (this.listeners[type] ?? []).forEach((listener) => listener(event));
  }
  getBoundingClientRect() {
    return this.box;
  }
  getTotalLength() {
    return 100;
  }
  getPointAtLength(length) {
    return { x: length, y: length };
  }
  pauseAnimations() {
    this.animating = false;
  }
  unpauseAnimations() {
    this.animating = true;
  }
}

/** The elements of live.html that carry an id or a data-by. */
const readMarkup = (body) => {
  [...HTML.matchAll(/<([a-z0-9]+)\s([^>]*)>/g)].forEach(([, tag, rest]) => {
    const attributes = Object.fromEntries(
      [...rest.matchAll(/([a-z-]+)="([^"]*)"/g)].map((found) => [found[1], found[2]]),
    );
    if (attributes.id === undefined && attributes["data-by"] === undefined) return;
    const element = new Element(tag);
    Object.assign(element.attributes, attributes);
    element.hidden = /(^|\s)hidden(\s|$)/.test(rest.replace(/="[^"]*"/g, ""));
    body.append(element);
  });
};

/** The names open() replaces, as they were before the first page. */
const real = new Map();

/** Puts the replaced globals back, so that real timers and clocks work again. */
const close = () => {
  real.forEach((descriptor, name) => {
    if (descriptor === undefined) delete globalThis[name];
    else Object.defineProperty(globalThis, name, descriptor);
  });
  real.clear();
};

/**
 * Opens the page. calm: the reader asked for less motion; hovers: there is a mouse;
 * hash: the address after #; change: (file name, source) => source, to spoil a script on purpose.
 */
const open = ({ calm = false, hovers = true, hash = "", change } = {}) => {
  const body = new Element("body");
  readMarkup(body);
  const page = new Element("#window");
  const timers = new Map();
  let next = 0;
  let clock = 0;
  const later = (kind, action, wait) => {
    next += 1;
    timers.set(next, { kind, action, due: clock + wait });
    return next;
  };
  const scrolls = [];
  const globals = {
    document: {
      createElement: (tag) => new Element(tag),
      createElementNS: (_, tag) => new Element(tag),
      querySelector: (selector) => body.all().find((one) => one.matches(selector)) ?? null,
      querySelectorAll: (selector) => body.all().filter((one) => one.matches(selector)),
    },
    matchMedia: (query) => ({ matches: query.includes("reduce") ? calm : hovers }),
    location: { hash },
    innerWidth: 1200,
    innerHeight: 800,
    scrollBy: (x, y) => scrolls.push([x, y]),
    addEventListener: (type, listener) => page.addEventListener(type, listener),
    setTimeout: (action, wait) => later("timeout", action, wait),
    clearTimeout: (id) => timers.delete(id),
    requestAnimationFrame: (action) => later("frame", action, 16),
    cancelAnimationFrame: (id) => timers.delete(id),
    performance: { now: () => clock },
    COLORS: undefined,
    STORY: undefined,
    LOOKS: undefined,
    NOTES: undefined,
    UPDATES: undefined,
    TIPS: undefined,
    DRAW: undefined,
  };
  Object.entries(globals).forEach(([name, value]) => {
    if (!real.has(name)) real.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  });
  SCRIPTS.forEach((name) => {
    const file = path.join(PAGE, name);
    if (change === undefined) {
      delete require.cache[file];
      require(file);
      return;
    }
    const source = change(name, fs.readFileSync(file, "utf8"));
    vm.runInThisContext(`(() => {${source}\n})()`);
  });
  const find = (id) => globals.document.querySelector(`#${id}`);
  /** Runs the earliest waiting timer or frame; false when nothing waits. */
  const tick = () => {
    const [first] = [...timers].sort((a, b) => a[1].due - b[1].due);
    if (first === undefined) return false;
    const [id, { kind, action, due }] = first;
    timers.delete(id);
    clock = due;
    action(kind === "frame" ? clock : undefined);
    return true;
  };
  const run = (most = 20_000) => {
    let count = 0;
    while (count < most && tick()) count += 1;
    return count;
  };
  return { find, page, body, tick, run, timers, scrolls, story: globalThis.STORY };
};

module.exports = { open, close, SCRIPTS, PAGE };
