// A small stand-in for the browser: enough of the DOM to run scheme/live.html in Node without packages.
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { runInThisContext } from "node:vm";

import { read, ROOT } from "../files.ts";
import { type FakeElement, fakeElement } from "./fake-element.ts";

/** The folder of the page, from the root. */
export const SCHEME = "scheme";
const HTML = read(join(SCHEME, "live.html"));
/** The scripts in the order of the page. */
export const SCRIPTS = [...HTML.matchAll(/<script src="(?<name>[^"]+)"/gu)].map(
  ({ groups }) => groups?.name ?? "",
);
const FRAME = 16;
const WINDOW = { innerWidth: 1200, innerHeight: 800 };
/** More timers than the whole show has: a show that never stops ends here. */
const MOST_TICKS = 20_000;

/** (file name, source) => source, to spoil a script on purpose. */
type Change = (name: string, source: string) => string;

interface OpenOptions {
  /** The reader asked for less motion. */
  readonly calm?: boolean;
  /** There is a mouse. */
  readonly hovers?: boolean;
  /** The address after #. */
  readonly hash?: string;
  readonly change?: Change;
  /** The order of the scripts, when it is not the one of the page. */
  readonly order?: readonly string[];
}

type Action = (time?: number) => void;
interface Timer {
  readonly frame: boolean;
  readonly action: Action;
  readonly due: number;
}

interface Clock {
  readonly now: () => number;
  readonly timers: ReadonlyMap<number, Timer>;
  readonly later: (frame: boolean, action: Action, wait: number) => number;
  readonly cancel: (id: number) => void;
  /** Runs the earliest waiting timer or frame; false when nothing waits. */
  readonly tick: () => boolean;
}

export interface OpenPage {
  readonly find: (id: string) => FakeElement;
  /** The window: it hears keys, scrolling and clicks beside the blocks. */
  readonly page: FakeElement;
  readonly body: FakeElement;
  readonly tick: () => boolean;
  readonly run: () => number;
  readonly timers: ReadonlyMap<number, Timer>;
  readonly scrolls: readonly (readonly [number, number])[];
  readonly story: Story;
  readonly steps: readonly Step[];
}

type Attributes = Readonly<Record<string, string>>;

function attributesOf(tagText: string): Attributes {
  return Object.fromEntries(
    [...tagText.matchAll(/([a-z-]+)="([^"]*)"/gu)].map(([, name = "", value = ""]) => [
      name,
      value,
    ]),
  );
}

/** The elements of live.html that carry an id or a data-by. */
function readMarkup(body: FakeElement): void {
  const tags = [...HTML.matchAll(/<([a-z0-9]+)\s([^>]*)>/gu)]
    .map(([, tag = "", rest = ""]) => ({ tag, rest, attributes: attributesOf(rest) }))
    .filter(({ attributes }) => "id" in attributes || "data-by" in attributes);
  for (const { tag, rest, attributes } of tags) {
    const element = fakeElement(tag);
    Object.assign(element.attributes, attributes);
    element.hidden = /(?:^|\s)hidden(?:\s|$)/u.test(rest.replaceAll(/="[^"]*"/gu, ""));
    body.append(element);
  }
}

/** The names open() replaces, as they were before the first page. */
const real = new Map<string, PropertyDescriptor | undefined>();

/** Puts the replaced globals back, so that real timers and clocks work again. */
export function close(): void {
  real.forEach((descriptor, name) => {
    if (descriptor === undefined) Reflect.deleteProperty(globalThis, name);
    else Object.defineProperty(globalThis, name, descriptor);
  });
  real.clear();
}

function replaceGlobals(globals: Readonly<Record<string, unknown>>): void {
  for (const [name, value] of Object.entries(globals)) {
    if (!real.has(name)) real.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
}

function fakeClock(): Clock {
  const timers = new Map<number, Timer>();
  const state = { next: 0, now: 0 };
  return {
    timers,
    now: () => state.now,
    later: (frame, action, wait) => {
      state.next += 1;
      timers.set(state.next, { frame, action, due: state.now + wait });
      return state.next;
    },
    cancel: (id) => {
      timers.delete(id);
    },
    tick: () => {
      const [first] = [...timers].sort(([, one], [, other]) => one.due - other.due);
      if (first === undefined) return false;
      const [id, { frame, action, due }] = first;
      timers.delete(id);
      state.now = due;
      action(frame ? due : undefined);
      return true;
    },
  };
}

function clockGlobals({ later, cancel, now }: Clock): Readonly<Record<string, unknown>> {
  return {
    setTimeout: (action: Action, wait: number) => later(false, action, wait),
    clearTimeout: cancel,
    requestAnimationFrame: (action: Action) => later(true, action, FRAME),
    cancelAnimationFrame: cancel,
    performance: { now },
  };
}

function fakeDocument(body: FakeElement): Readonly<Record<string, unknown>> {
  return {
    createElement: fakeElement,
    createElementNS: (_: string, tag: string) => fakeElement(tag),
    querySelector: (selector: string) => body.all().find((one) => one.matches(selector)) ?? null,
    querySelectorAll: (selector: string) => body.all().filter((one) => one.matches(selector)),
  };
}

/** What the scripts of the page share: empty before the first of them runs. */
const SHARED = ["PAGE", "RULES", "STORY", "STEPS", "LOOKS", "NOTES", "UPDATES", "TIPS", "DRAW"];

function runScripts(order: readonly string[], change: Change | undefined): void {
  for (const name of order) {
    const file = join(SCHEME, name);
    const source = read(file);
    // A real script runs under its address, so that the coverage of the tests sees it; a spoiled one does not.
    if (change === undefined)
      runInThisContext(source, { filename: pathToFileURL(join(ROOT, file)).href });
    else runInThisContext(change(name, source));
  }
}

function finder(body: FakeElement): (id: string) => FakeElement {
  return (id) => {
    const found = body.all().find((one) => one.matches(`#${id}`));
    assert.ok(found, `no element ${id}`);
    return found;
  };
}

/** Opens the page in the stand-in browser. */
export function open(options: OpenOptions = {}): OpenPage {
  const { calm = false, hovers = true, hash = "", change, order = SCRIPTS } = options;
  const body = fakeElement("body");
  readMarkup(body);
  const page = fakeElement("#window");
  const clock = fakeClock();
  const scrolls: [number, number][] = [];
  replaceGlobals({
    ...Object.fromEntries(SHARED.map((name) => [name, undefined])),
    ...clockGlobals(clock),
    ...WINDOW,
    document: fakeDocument(body),
    matchMedia: (query: string) => ({ matches: query.includes("reduce") ? calm : hovers }),
    location: { hash },
    scrollBy: (x: number, y: number) => scrolls.push([x, y]),
    addEventListener: page.addEventListener,
  });
  runScripts(order, change);
  const { tick, timers } = clock;
  const run = (): number => {
    let count = 0;
    while (count < MOST_TICKS && tick()) count += 1;
    return count;
  };
  const { STORY: story, STEPS: steps } = globalThis;
  return { find: finder(body), page, body, tick, run, timers, scrolls, story, steps };
}
