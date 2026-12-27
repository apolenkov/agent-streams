import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import { chromium } from "playwright-core";

import { ROOT } from "../files.ts";
import { SCHEME } from "./page.ts";

test("Tab and Shift+Tab leave a keyboard tip at the adjacent diagram block", async () => {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  const browser = await chromium.launch(
    executablePath === undefined ? { channel: "chrome" } : { executablePath },
  );
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.goto(pathToFileURL(join(ROOT, SCHEME, "live.html")).href);
    const owner = page.locator("#dis");
    const focused = () => page.evaluate(() => document.activeElement?.id);
    for (const [open, tab, next] of [
      ["Enter", "Tab", "clock"],
      ["Space", "Shift+Tab", "you"],
    ] as const) {
      await owner.focus();
      await page.keyboard.press(open);
      assert.equal(await focused(), "tip");
      await page.keyboard.press(tab);
      assert.equal(await focused(), next);
      assert.equal(await owner.getAttribute("aria-expanded"), "false");
      assert.equal(await page.locator("#tip").isVisible(), false);
    }
  } finally {
    await browser.close();
  }
});
