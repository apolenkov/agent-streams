// Opens scheme/live.html from the disk in Google Chrome, as a reader does, on a computer and on a phone.
// It needs Chrome on the machine, so it is not a part of npm test. On GitHub it is started by hand.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";

import { type Browser, chromium, type Page } from "playwright-core";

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

for (const width of WIDTHS) {
  test(`at ${width} px every step fits the window, in its colors and with a clean console`, async () => {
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
    await page.screenshot({ path: join(PICTURES, `live-${width}.png`), fullPage: true });
    for (let step = 1; step <= count; step += 1) {
      assert.equal(await page.locator("#num").innerText(), `${step} of ${count}`);
      assert.equal(await sideways(page), 0, `step ${step} is wider than the window`);
      assert.deepEqual(await wrongColors(page), [], `step ${step}`);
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

test("the checks above notice a wide page, a wrong color and an error", async () => {
  const { page, problems } = await openPage(360, "reduce");
  await page.evaluate(() => {
    document.body.appendChild(document.createElement("div")).style.cssText =
      "width: 2000px; height: 1px";
    document.querySelector("#scheme [fill]")?.setAttribute("fill", "var(--no-such-color)");
    console.error("spoiled on purpose");
  });
  assert.ok((await sideways(page)) > 0);
  assert.equal((await wrongColors(page)).length, 1);
  assert.deepEqual(problems, ["spoiled on purpose"]);
  await page.close();
});
