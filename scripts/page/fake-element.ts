// One element of the stand-in browser of page.ts: the part of the DOM that the scheme scripts ask for.

interface FakeEvent {
  readonly target?: FakeElement;
  readonly key?: string;
  readonly preventDefault?: () => void;
}
type Listener = (event: FakeEvent) => void;
type Self = () => FakeElement;

interface FakeStyle {
  readonly values: Record<string, string>;
  readonly setProperty: (name: string, value: string) => void;
  color?: string;
}

interface FakeClassList {
  readonly contains: (name: string) => boolean;
  readonly add: (name: string) => void;
  readonly remove: (...gone: string[]) => void;
  readonly toggle: (name: string, on: boolean) => void;
}

interface Box {
  readonly left: number;
  readonly top: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

interface Geometry {
  scrollLeft: number;
  scrollWidth: number;
  clientWidth: number;
  offsetWidth: number;
  offsetHeight: number;
  box: Box;
  readonly viewBox: { readonly baseVal: { readonly y: number; readonly height: number } };
}

interface Tree {
  readonly append: (...items: (FakeElement | string)[]) => void;
  readonly replaceChildren: (...items: (FakeElement | string)[]) => void;
  readonly all: () => FakeElement[];
  readonly matches: (selector: string) => boolean;
  readonly closest: (selector: string) => FakeElement | null;
}

interface Behavior {
  readonly addEventListener: (type: string, listener: Listener) => void;
  readonly emit: (type: string, event?: FakeEvent) => void;
  readonly focus: () => void;
  readonly getBoundingClientRect: () => Box;
  readonly getTotalLength: () => number;
  readonly getPointAtLength: (length: number) => { x: number; y: number };
  readonly pauseAnimations: () => void;
  readonly unpauseAnimations: () => void;
}

interface Accessors {
  className: string;
  textContent: string;
  readonly dataset: { readonly by: string | undefined };
}

export interface FakeElement extends Geometry, Tree, Behavior, Accessors {
  readonly tag: string;
  readonly attributes: Record<string, string>;
  readonly style: FakeStyle;
  readonly classList: FakeClassList;
  readonly setAttribute: (name: string, value: string | number) => void;
  readonly getAttribute: (name: string) => string | null;
  children: FakeElement[];
  parent: FakeElement | null;
  hidden: boolean;
  own: string;
  animating: boolean | null;
}

/** The height of the drawing, equal to the one in live.html. */
const DRAWING_HEIGHT = 890;
const TIP_WIDTH = 380;
const TIP_HEIGHT = 200;
const PATH_LENGTH = 100;
const BOX: Box = { left: 100, top: 100, bottom: 200, width: 200, height: DRAWING_HEIGHT };

function geometry(): Geometry {
  return {
    scrollLeft: 0,
    scrollWidth: 0,
    clientWidth: 0,
    offsetWidth: TIP_WIDTH,
    offsetHeight: TIP_HEIGHT,
    box: BOX,
    viewBox: { baseVal: { y: 0, height: DRAWING_HEIGHT } },
  };
}

function fakeStyle(): FakeStyle {
  const values: Record<string, string> = {};
  return {
    values,
    setProperty: (name, value) => {
      values[name] = value;
    },
  };
}

function fakeClassList(attributes: Record<string, string>): FakeClassList {
  const names = (): string[] => (attributes.class ?? "").split(" ").filter(Boolean);
  const write = (list: readonly string[]): void => {
    Object.assign(attributes, { class: list.join(" ") });
  };
  const add = (name: string): void => {
    write([...new Set([...names(), name])]);
  };
  const remove = (...gone: string[]): void => {
    write(names().filter((name) => !gone.includes(name)));
  };
  return {
    contains: (name) => names().includes(name),
    add,
    remove,
    toggle: (name, on) => {
      (on ? add : remove)(name);
    },
  };
}

/** One part of a selector: `#id`, `.class`, `[attribute]` or a tag. */
function matchesPart(element: FakeElement, part: string): boolean {
  if (part.startsWith("#")) return element.attributes.id === part.slice(1);
  if (part.startsWith(".")) return element.classList.contains(part.slice(1));
  if (part.startsWith("[")) return part.slice(1, -1) in element.attributes;
  return element.tag === part;
}

function tree(self: Self): Tree {
  const append = (...items: (FakeElement | string)[]): void => {
    for (const item of items) {
      const child = typeof item === "string" ? fakeElement("#text") : item;
      if (typeof item === "string") child.own = item;
      child.parent = self();
      self().children.push(child);
    }
  };
  const matches = (selector: string): boolean =>
    selector.split(",").some((part) => matchesPart(self(), part.trim()));
  return {
    append,
    replaceChildren: (...items) => {
      const element = self();
      element.textContent = "";
      append(...items);
    },
    all: () => self().children.flatMap((child) => [child, ...child.all()]),
    matches,
    closest: (selector) =>
      matches(selector) ? self() : (self().parent?.closest(selector) ?? null),
  };
}

function behavior(self: Self): Behavior {
  const listeners = new Map<string, Listener[]>();
  return {
    addEventListener: (type, listener) => {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    emit: (type, event = { target: self() }) => {
      for (const listener of listeners.get(type) ?? []) listener(event);
    },
    focus: () => {
      self().emit("focus");
    },
    getBoundingClientRect: () => self().box,
    getTotalLength: () => PATH_LENGTH,
    getPointAtLength: (length) => ({ x: length, y: length }),
    pauseAnimations: () => {
      Object.assign(self(), { animating: false });
    },
    unpauseAnimations: () => {
      Object.assign(self(), { animating: true });
    },
  };
}

function accessors(self: Self): Record<keyof Accessors, PropertyDescriptor> {
  return {
    className: {
      get: () => self().attributes.class ?? "",
      set: (value: string) => {
        Object.assign(self().attributes, { class: value });
      },
    },
    textContent: {
      get: () =>
        self().own +
        self()
          .children.map((child) => child.textContent)
          .join(""),
      set: (value: unknown) => {
        Object.assign(self(), { children: [], own: String(value) });
      },
    },
    dataset: { get: () => ({ by: self().attributes["data-by"] }) },
  };
}

export function fakeElement(tag: string): FakeElement {
  const attributes: Record<string, string> = {};
  const self: Self = () => element;
  const plain: Omit<FakeElement, keyof Accessors> = {
    tag,
    attributes,
    children: [],
    parent: null,
    hidden: false,
    own: "",
    animating: null,
    ...geometry(),
    ...tree(self),
    ...behavior(self),
    style: fakeStyle(),
    classList: fakeClassList(attributes),
    setAttribute: (name, value) => {
      attributes[name] = String(value);
    },
    getAttribute: (name) => attributes[name] ?? null,
  };
  const element = Object.defineProperties(plain, accessors(self)) as FakeElement;
  return element;
}
