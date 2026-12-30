import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

import { type Browser, chromium, type Locator, type Page } from "playwright-core";

import { read, ROOT } from "../files.ts";

const home = mkdtempSync(join(tmpdir(), "dashboard-"));
const literal = 'Example <em id="injected">label</em> ' + "x".repeat(84);
const shared: { browser?: Browser; address: string } = { address: "" };
const cli = (...args: string[]): string =>
  execFileSync(process.execPath, [join(ROOT, "orchestrator/cli.ts"), ...args], {
    cwd: home,
    env: { PATH: process.env.PATH, HOME: home, STREAMS_HOME: home },
    input: read("examples/team.json"),
    encoding: "utf8",
  }).trim();

function exportBoard(): string {
  const revision = "a".repeat(40) + ".." + "b".repeat(40) + ":" + "c".repeat(40);
  cli("init");
  cli("add", "guide", "Guide title", "Check policies");
  cli("take", "builder");
  cli("submit", "guide", "builder", revision);
  cli("check", "guide", revision, "pass", "Passed suite");
  cli("review", "guide", "reader", revision, "pass", "970/1000 accepted");
  cli("finish", "guide", "reader", revision, "Published", "Workspace cleared");
  cli("add", "example", literal, "Show input");
  return cli("board");
}

before(async () => {
  shared.address = exportBoard();
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  assert.notEqual(executablePath, "");
  shared.browser = await chromium.launch(
    executablePath === undefined ? { channel: "chrome" } : { executablePath },
  );
});
after(async () => {
  try {
    await shared.browser?.close();
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

async function fits(root: Locator): Promise<void> {
  assert.ok(
    await root.evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
    "No horizontal page overflow",
  );
}
async function enlarged(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "160%";
  });
  await fits(page.locator("html"));
  const tabs = page.locator("#tabs a.tab");
  const clipped = await tabs.evaluateAll((links) =>
    links.filter((link) => link.scrollWidth > link.clientWidth + 1).map((link) => link.id),
  );
  assert.deepEqual(clipped, []);
  await page.evaluate(() => {
    document.documentElement.style.removeProperty("font-size");
  });
}

async function selectTab(page: Page, name: string): Promise<void> {
  await page.locator("#tab-" + name).click();
  await page.locator("#tab-" + name + '[aria-current="page"]').waitFor();
  assert.equal(new URL(page.url()).hash, "#" + name);
}
async function overview(page: Page): Promise<void> {
  assert.equal(await page.locator("#tabs a.tab").count(), 5);
  assert.equal(await page.locator("#tasks .task-title").textContent(), literal);
  assert.equal(await page.locator("#injected").count(), 0);
  await fits(page.locator("html"));
  await page.locator("#theme").click();
  await page.locator("#response").fill("Please check the guide");
  await page.locator("#send").click();
  await page.locator("#delivery").filter({ hasText: "Note saved locally" }).waitFor();
  assert.equal(await page.inputValue("#response"), "");
}
async function openNote(page: Page): Promise<void> {
  const panel = page.frameLocator("#view");
  await panel.locator("#shift").hover();
  await panel.locator("#shift button.note").click();
}

async function controls(page: Page): Promise<void> {
  await selectTab(page, "live");
  const frame = page.frameLocator("#view");
  await frame.locator('html[style*="dark"] #map .node-box').first().waitFor();
  const stage = frame.locator("#stage");
  const initial = await stage.textContent();
  await frame.locator("#next").click();
  assert.notEqual(await stage.textContent(), initial);
  await frame.locator("#prev").click();
  assert.equal(await stage.textContent(), initial);
  await fits(frame.locator("html"));
  await openNote(page);
  const draft = frame.locator(".nf textarea");
  await draft.fill("Hold for review");
  await selectTab(page, "journal");
  await frame.locator("#find").waitFor();
  await selectTab(page, "live");
  await openNote(page);
  assert.equal(await draft.inputValue(), "Hold for review");
}
async function results(page: Page): Promise<void> {
  const frame = page.frameLocator("#view");
  await selectTab(page, "scores");
  await frame.locator("#scores .entry summary.score").first().click();
  await frame.locator(".entry .kids").filter({ hasText: "970/1000 accepted" }).first().waitFor();
  await fits(frame.locator("html"));
  await selectTab(page, "garbage");
  await frame.locator('#garbage .switch button[data-view="done"]').click();
  await frame.locator(".project .jline").filter({ hasText: "Workspace cleared" }).first().waitFor();
  await fits(frame.locator("html"));
}
async function search(page: Page): Promise<void> {
  await selectTab(page, "journal");
  const frame = page.frameLocator("#view");
  const query = frame.locator("#find");
  await query.fill("Please check");
  assert.equal(
    await frame.locator("#local-notes article p").textContent(),
    "Overview\nPlease check the guide",
  );
  await query.fill("example");
  await frame.locator("#journal .remark .ask").filter({ hasText: literal }).first().waitFor();
  assert.equal(await frame.locator("#injected").count(), 0);
  await fits(frame.locator("html"));
  await query.fill("missing phrase");
  assert.equal(await frame.locator("#journal .remark").count(), 0);
  await selectTab(page, "board");
  await page.locator("#tasks .task-title").waitFor();
}
async function offline(page: Page, errors: string[]): Promise<void> {
  const timeout = 5_000;
  page.setDefaultTimeout(timeout);
  const folder = new URL(".", shared.address).href;
  assert.ok(folder.startsWith("file:"));
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("requestfailed", (request) => errors.push(request.url()));
  await page.route("**/*", (route) =>
    route.request().url().startsWith(folder) ? route.continue() : route.abort(),
  );
}
for (const width of [1440, 360]) {
  test(`Exported dashboard at ${width}`, async () => {
    assert.ok(shared.browser);
    const phone = width === 360;
    const page = await shared.browser.newPage({
      viewport: { width, height: 900 },
      hasTouch: phone,
      isMobile: phone,
      colorScheme: "light",
      reducedMotion: "reduce",
    });
    const errors: string[] = [];
    try {
      await offline(page, errors);
      await page.goto(shared.address);
      await overview(page);
      await enlarged(page);
      await controls(page);
      await results(page);
      await search(page);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  });
}

test("A configured receiver must acknowledge each delivery before clearing the draft", async () => {
  assert.ok(shared.browser);
  const page = await shared.browser.newPage();
  const errors: string[] = [];
  try {
    await offline(page, errors);
    await page.addInitScript(() => {
      let attempts = 0;
      Object.assign(globalThis, {
        DOOR: {
          ready: () => true,
          send(text: string) {
            document.body.dataset.message = text;
            attempts += 1;
            return attempts === 1 ? false : "receipt";
          },
        },
      });
    });
    await page.goto(shared.address);
    const note = "Review the example";
    await page.locator("#response").fill(note);
    const send = page.getByRole("button", { name: "Send to coordinator" });
    await send.click();
    await page.getByText("No delivery confirmation", { exact: false }).waitFor();
    assert.equal(await page.inputValue("#response"), note);
    await send.click();
    await page.locator("#delivery").filter({ hasText: "Delivered" }).waitFor();
    assert.equal(await page.inputValue("#response"), "");
    assert.equal(await page.locator("body").getAttribute("data-message"), "Overview\n" + note);
    await selectTab(page, "live");
    const panel = page.frameLocator("#view");
    await openNote(page);
    const draft = panel.locator(".nf textarea");
    await draft.fill(note);
    const action = panel.locator(".nf button.do");
    await action.click();
    await panel
      .locator(".nf [role=status]")
      .filter({ hasText: "No delivery confirmation" })
      .waitFor();
    assert.equal(await draft.inputValue(), note);
    await action.click();
    await panel.locator("#sent-status").filter({ hasText: "Delivered" }).waitFor();
    assert.equal(
      await panel.locator("body").getAttribute("data-message"),
      "Flow and roles · " + note,
    );
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
