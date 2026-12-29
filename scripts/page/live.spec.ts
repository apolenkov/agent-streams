// Opens scheme/live.html from the disk in Google Chrome, as a reader does, on a computer and on a phone.
// It needs Chrome on the machine, so it is not a part of npm test. On GitHub it is started by hand.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";

import { type Browser, chromium, type Locator, type Page } from "playwright-core";

import { ROOT } from "../files.ts";
import { SCHEME } from "./page.ts";

const ADDRESS = pathToFileURL(join(ROOT, SCHEME, "live.html")).href;
/** Not in Git: the run on GitHub keeps the pictures for a week. */
const PICTURES = join(ROOT, "screenshots");
const WIDTHS = [1440, 360];
/** Narrower than this the reader holds a phone: a finger instead of a mouse. */
const PHONE = 760;

const shared: { browser?: Browser } = {};

before(async () => {
  mkdirSync(PICTURES, { recursive: true });
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if (executablePath === "")
    throw new Error("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH must not be empty");
  shared.browser = await chromium.launch(
    executablePath === undefined ? { channel: "chrome" } : { executablePath },
  );
});

after(async () => {
  await shared.browser?.close();
});

interface Opened {
  readonly page: Page;
  /** Errors and warnings of the console, uncaught errors and files that did not load. */
  readonly problems: string[];
}

async function openPage(
  width: number,
  reducedMotion: "reduce" | "no-preference",
  height = 900,
): Promise<Opened> {
  assert.ok(shared.browser, "Chrome did not start");
  const phone = width < PHONE;
  const viewport = { width, height };
  const page = await shared.browser.newPage({
    viewport,
    reducedMotion,
    hasTouch: phone,
    isMobile: phone,
  });
  const problems: string[] = [];
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("requestfailed", (request) => problems.push(`not loaded: ${request.url()}`));
  await page.goto(ADDRESS);
  return { page, problems };
}

/** By how many pixels the page is wider than the window. */
async function sideways(page: Page): Promise<number> {
  const taken = await page.evaluate(() => document.documentElement.scrollWidth);
  return taken - (page.viewportSize()?.width ?? 0);
}

/** CSS pixels allowed at an edge for subpixel rounding. */
const EDGE_TOLERANCE = 1;

interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface PositionedText {
  readonly text: string;
  readonly mark: string;
  readonly rect: Rect;
  readonly circle: Rect | null;
}

interface BlockGeometry {
  readonly id: string;
  readonly box: Rect;
  readonly texts: readonly PositionedText[];
}

interface SchemeGeometry {
  readonly view: Rect;
  readonly blocks: readonly BlockGeometry[];
  readonly texts: readonly { id: string; text: string; rect: Rect }[];
}

/** Geometry in viewport CSS pixels. */
async function schemeGeometry(page: Page): Promise<SchemeGeometry> {
  return page.evaluate(() => {
    const svg = document.querySelector<SVGSVGElement>("#scheme");
    if (svg === null) throw new Error("#scheme is missing");
    const plain = ({ left, top, right, bottom }: DOMRect): Rect => ({ left, top, right, bottom });
    const box = svg.viewBox.baseVal;
    const area = svg.getBoundingClientRect();
    const scale = Math.min(area.width / box.width, area.height / box.height);
    const width = box.width * scale;
    const height = box.height * scale;
    // Default xMidYMid meet.
    const view = plain(
      new DOMRect(
        area.left + (area.width - width) / 2,
        area.top + (area.height - height) / 2,
        width,
        height,
      ),
    );
    const opaque = (element: Element | null): boolean =>
      element === null ||
      (Number(getComputedStyle(element).opacity) > 0 && opaque(element.parentElement));
    const visible = (element: Element): boolean =>
      getComputedStyle(element).visibility === "visible" &&
      element.getClientRects().length > 0 &&
      opaque(element);
    const markOf = (text: SVGTextElement): string => {
      const marks = ["check", "eye"];
      return marks.find((mark) => text.classList.contains(`${mark}-text`)) ?? "";
    };
    const owner = "g:has(> rect.box)";
    const visibleTexts = [...svg.querySelectorAll<SVGTextElement>("text")].filter(visible);
    const circleOf = (text: SVGTextElement, mark: string): SVGCircleElement | null => {
      if (mark === "") return null;
      const parent = text.parentElement;
      const circles = (group: Element | null): SVGCircleElement[] => [
        ...(group?.querySelectorAll<SVGCircleElement>(`:scope > circle.${mark}`) ?? []),
      ];
      const local = circles(parent);
      // A marker uses only its own group.
      const candidates = (local.length > 0 ? local : circles(parent?.closest("g") ?? null)).filter(
        visible,
      );
      return candidates.length === 1 ? (candidates[0] ?? null) : null;
    };
    const blocks = [...svg.querySelectorAll<SVGGElement>(owner)].flatMap((block) => {
      const box = block.querySelector<SVGRectElement>(":scope > rect.box");
      if (box === null || !visible(box)) return [];
      const texts = visibleTexts
        .filter((text) => text.closest(owner) === block)
        .map((text) => {
          const mark = markOf(text);
          const circle = circleOf(text, mark);
          return {
            text: text.textContent,
            mark,
            rect: plain(text.getBoundingClientRect()),
            circle: circle === null ? null : plain(circle.getBoundingClientRect()),
          };
        });
      return [{ id: block.id, box: plain(box.getBoundingClientRect()), texts }];
    });
    const texts = visibleTexts.map((text) => ({
      id: text.id || (text.closest('g[id]:not([id=""])')?.id ?? text.textContent),
      text: text.textContent,
      rect: plain(text.getBoundingClientRect()),
    }));
    return { view, blocks, texts };
  });
}

/** Sides of inner that cross outer by more than the tolerance. */
function overshoots(inner: Rect, outer: Rect, tolerance: number): string[] {
  const distances = [
    ["left", outer.left - inner.left],
    ["top", outer.top - inner.top],
    ["right", inner.right - outer.right],
    ["bottom", inner.bottom - outer.bottom],
  ] as const;
  return distances
    .filter(([, distance]) => distance > tolerance)
    .map(([side, distance]) => `${side} by ${distance.toFixed(1)}px`);
}

function edgeProblems(inner: Rect, outer: Rect, message: string): string[] {
  const edges = overshoots(inner, outer, EDGE_TOLERANCE);
  return edges.length === 0 ? [] : [`${message} on ${edges.join(", ")}`];
}

function textProblems(block: BlockGeometry, text: PositionedText, width: number): string[] {
  const where = `#${block.id} at ${width}px:`;
  if (text.mark === "")
    return edgeProblems(text.rect, block.box, `${where} text "${text.text}" leaves its box`);
  const label = `${where} mark "${text.text}"`;
  if (text.circle === null) return [`${label} has no visible paired circle.${text.mark}`];
  return edgeProblems(text.rect, text.circle, `${label} leaves its circle.${text.mark}`);
}

function layoutProblems(geometry: SchemeGeometry, width: number): string[] {
  const boxes = geometry.blocks.flatMap((block) =>
    edgeProblems(
      block.box,
      geometry.view,
      `#${block.id} at ${width}px: box leaves the SVG viewBox`,
    ),
  );
  const texts = geometry.blocks.flatMap((block) =>
    block.texts.flatMap((text) => textProblems(block, text, width)),
  );
  const drawing = geometry.texts.flatMap((text) =>
    edgeProblems(
      text.rect,
      geometry.view,
      `#${text.id} at ${width}px: text "${text.text}" leaves the SVG viewBox`,
    ),
  );
  return [...boxes, ...texts, ...drawing];
}

async function problemsAt(page: Page, width: number): Promise<string[]> {
  return layoutProblems(await schemeGeometry(page), width);
}

async function assertClean(page: Page, width: number, message?: string): Promise<void> {
  assert.deepEqual(await problemsAt(page, width), [], message);
}

async function move(element: Locator, axis: "x" | "y", value: string | number): Promise<void> {
  await element.evaluate(
    (node, position) => {
      node.setAttribute(position.axis, String(position.value));
    },
    { axis, value },
  );
}

async function expectProblem(
  page: Page,
  width: number,
  fragments: readonly string[],
): Promise<void> {
  const errors = await problemsAt(page, width);
  assert.ok(
    errors.some((message) => fragments.every((part) => message.includes(part))),
    errors.join("\n"),
  );
}

/** Drawn elements whose color is not the one their variable names. */
const wrongColors = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    const wrong = [...document.querySelectorAll('#scheme [fill^="var("]')].filter((element) => {
      probe.style.color = element.getAttribute("fill") ?? "";
      return getComputedStyle(element).fill !== getComputedStyle(probe).color;
    });
    probe.remove();
    return wrong.map((element) => element.outerHTML);
  });

/** The entire visible detail panel must fit, even when its content needs scrolling. */
async function tipInside(page: Page): Promise<void> {
  const tip = await page.locator("#tip").boundingBox();
  const viewport = page.viewportSize();
  assert.ok(tip && viewport, "the tip or viewport is missing");
  assert.ok(
    tip.x >= 0 &&
      tip.x + tip.width <= viewport.width &&
      tip.y >= 0 &&
      tip.y + tip.height <= viewport.height,
    `the tip is at ${tip.x}, ${tip.y}, ${tip.width} by ${tip.height}`,
  );
}

async function waitForTipEnd(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const detail = document.querySelector("#tip");
    return detail !== null && detail.scrollTop + detail.clientHeight >= detail.scrollHeight - 1;
  });
}

/** Nested right-edge probe within the viewBox. */
async function proveRightText(page: Page, width: number): Promise<void> {
  const context = `#you at ${width}px`;
  const right = await page.locator("#you").evaluate((block) => {
    const box = block.querySelector<SVGRectElement>(":scope > rect.box");
    if (box === null) throw new Error("#you has no box");
    const group = document.createElementNS(block.namespaceURI, "g");
    const text = document.createElementNS(block.namespaceURI, "text");
    group.id = "right-probe";
    text.setAttribute("x", String(box.x.baseVal.value + 10));
    text.setAttribute("y", "360");
    text.textContent = "LabelProbe";
    group.append(text);
    block.append(group);
    return box.x.baseVal.value + box.width.baseVal.value + 5;
  });
  const group = page.locator("#right-probe");
  try {
    await assertClean(page, width, `${context}: probe must fit before movement`);
    await move(group.locator("text"), "x", right);
    const geometry = await schemeGeometry(page);
    const matches = geometry.blocks.flatMap((block) =>
      block.texts.filter((text) => text.text === "LabelProbe").map((text) => ({ block, text })),
    );
    assert.equal(matches.length, 1, `${context}: the nested probe must be counted exactly once`);
    const [match] = matches;
    assert.ok(match?.block.id === "you", `${context}: probe has the wrong owner`);
    const edges = overshoots(match.text.rect, match.block.box, EDGE_TOLERANCE);
    assert.equal(edges.length, 1, `${context}: ${edges.join(", ")}`);
    assert.match(edges[0] ?? "", /^right by /u, `${context}: expected right-edge overflow`);
    assert.deepEqual(
      overshoots(match.text.rect, geometry.view, EDGE_TOLERANCE),
      [],
      `${context}: probe should stay inside the viewBox`,
    );
    assert.deepEqual(layoutProblems(geometry, width), [
      `${context}: text "LabelProbe" leaves its box on ${edges.join(", ")}`,
    ]);
  } finally {
    await group.evaluate((element) => {
      element.remove();
    });
  }
  await assertClean(page, width, `${context}: diagram must be clean after probe removal`);
}

for (const width of WIDTHS) {
  test(`at ${width} px every block and step fits the window, in its colors and with a clean console`, async () => {
    const { page, problems } = await openPage(width, "reduce");
    const count = Number((await page.locator("#num").innerText()).split(" of ")[1]);
    assert.ok(count > 1, "the page shows no steps");
    const schedule = page.locator("#clock, #ret");
    assert.equal(await schedule.count(), 2);
    const overflow = await schedule.evaluateAll((blocks) =>
      blocks.flatMap((block) => {
        const box = block.querySelector("rect.box")?.getBoundingClientRect();
        if (!box) return [block.id];
        return [...block.querySelectorAll("text")].flatMap((label) => {
          const rect = label.getBoundingClientRect();
          return rect.left < box.left || rect.right > box.right ? [label.textContent] : [];
        });
      }),
    );
    assert.deepEqual(overflow, [], "schedule labels must fit their blocks");
    await assertClean(page, width, `labels and boxes must fit at ${width}px`);
    await proveRightText(page, width);
    await proveText(page, page.locator("#scheme"), {
      text: "Standalone label",
      x: "50",
      y: "30",
      owner: "probe-label",
      axis: "x",
      shift: "4000",
      width,
      extra: ["viewBox", "right by"],
    });
    await page.screenshot({ path: join(PICTURES, `live-${width}.png`), fullPage: true });
    for (let step = 1; step <= count; step += 1) {
      assert.equal(await page.locator("#num").innerText(), `${step} of ${count}`);
      assert.equal(await sideways(page), 0, `step ${step} is wider than the window`);
      assert.deepEqual(await wrongColors(page), [], `step ${step}`);
      await assertClean(page, width, `step ${step}`);
      if (await page.locator("#cloud.on").count()) {
        await page.screenshot({ path: join(PICTURES, `cloud-${width}.png`), fullPage: true });
      }
      await page.locator("#next").click();
    }
    assert.deepEqual(problems, []);
    await page.close();
  });

  test(`at ${width} px the ball rolls to the next block and a tip stays inside the window`, async () => {
    const { page, problems } = await openPage(width, "no-preference");
    await page.locator("#next").click();
    await page.locator("#phone.on").waitFor();
    const block = page.locator("#you");
    await (width < PHONE ? block.tap() : block.click());
    await page.locator("#tip").waitFor();
    await tipInside(page);
    assert.equal(await sideways(page), 0);
    assert.deepEqual(problems, []);
    await page.close();
  });
}

test("a long desktop tip fits a short window and can be read to the end with the mouse", async () => {
  const { page, problems } = await openPage(1280, "reduce", 800);
  try {
    const block = page.locator("#dis");
    const tip = page.locator("#tip");
    await block.click();
    await tip.waitFor();
    await tipInside(page);
    assert.ok(await tip.evaluate((element) => element.scrollHeight > element.clientHeight));
    await tip.hover();
    await page.mouse.wheel(0, 2000);
    await waitForTipEnd(page);
    assert.equal(await tip.isVisible(), true);
    await page.mouse.click(0, 0);
    assert.equal(await tip.isVisible(), false);
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
  }
});

test("Enter and Space reopen a dismissed tip, allow keyboard scrolling, and Escape returns focus", async () => {
  const { page, problems } = await openPage(1280, "reduce", 800);
  try {
    const block = page.locator("#dis");
    const tip = page.locator("#tip");
    await block.focus();
    await page.keyboard.press("Escape");
    for (const key of ["Enter", "Space"]) {
      assert.equal(await tip.isVisible(), false);
      const scrollY = await page.evaluate(() => globalThis.scrollY);
      await page.keyboard.press(key);
      assert.equal(await tip.isVisible(), true, "the key must reopen the tip");
      assert.equal(await block.getAttribute("aria-expanded"), "true");
      assert.ok(await tip.evaluate((element) => element.ownerDocument.activeElement === element));
      assert.equal(await page.evaluate(() => globalThis.scrollY), scrollY);
      await tipInside(page);
      await page.keyboard.press("End");
      await waitForTipEnd(page);
      await page.keyboard.press("Escape");
      assert.equal(await tip.isVisible(), false);
      assert.equal(await block.getAttribute("aria-expanded"), "false");
      assert.ok(await block.evaluate((element) => element.ownerDocument.activeElement === element));
    }
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
  }
});

interface Probe {
  readonly text: string;
  readonly x: string;
  readonly y: string;
  readonly owner: string;
  readonly axis: "x" | "y";
  readonly shift: string;
  readonly beforeMessage?: string;
  readonly width?: number;
  readonly extra?: readonly string[];
}

/** Insert, shift and remove a probe. */
async function proveText(page: Page, parent: Locator, probe: Probe): Promise<void> {
  const width = probe.width ?? 360;
  const fresh = await parent.evaluate((group, input) => {
    const text = document.createElementNS(group.namespaceURI, "text");
    text.id = "probe-label";
    text.setAttribute("x", input.x);
    text.setAttribute("y", input.y);
    text.textContent = input.text;
    group.append(text);
    return text.textContent;
  }, probe);
  const text = page.locator("#probe-label");
  try {
    assert.equal(fresh, probe.text);
    await assertClean(page, width, probe.beforeMessage);
    await move(text, probe.axis, probe.shift);
    await expectProblem(page, width, [
      `#${probe.owner} at ${width}px`,
      probe.text,
      ...(probe.extra ?? ["leaves its box"]),
    ]);
  } finally {
    await text.evaluate((element) => {
      element.remove();
    });
    await assertClean(page, width);
  }
}

test("the checks above notice a wide page, wrong colors, displaced labels, an outside box and an error", async () => {
  const { page, problems } = await openPage(360, "reduce");
  try {
    await assertClean(page, 360);
    const label = page.locator("#you text.t");
    const box = page.locator("#you rect.box");
    const labelX = await label.getAttribute("x");
    const boxX = await box.getAttribute("x");
    assert.ok(labelX !== null && boxX !== null);
    await move(label, "x", "4000");
    await expectProblem(page, 360, ["#you at 360px", "text", "leaves its box"]);
    await move(label, "x", labelX);
    await assertClean(page, 360);
    await move(box, "x", "-200");
    await expectProblem(page, 360, ["#you at 360px", "box leaves the SVG viewBox"]);
    await move(box, "x", boxX);
    await assertClean(page, 360);
    await proveText(page, page.locator("#you"), {
      text: "New ordinary label",
      x: "50",
      y: "360",
      owner: "you",
      axis: "x",
      shift: "4000",
    });
    await proveText(page, page.locator("#themes > g").first(), {
      text: "Nested label",
      x: "10",
      y: "22",
      owner: "themes",
      axis: "y",
      shift: "-2000",
      beforeMessage: "nested text fits before movement",
    });
    await page.evaluate(() => {
      document.body.appendChild(document.createElement("div")).style.cssText =
        "width: 2000px; height: 1px";
      document.querySelector("#scheme [fill]")?.setAttribute("fill", "var(--no-such-color)");
      console.error("spoiled on purpose");
    });
    assert.ok((await sideways(page)) > 0);
    assert.equal((await wrongColors(page)).length, 1);
    assert.deepEqual(problems, ["spoiled on purpose"]);
  } finally {
    await page.close();
  }
});
