// What the page has to do. scheme.test.js runs these on the real scripts, mutants.test.js on spoiled ones.
const assert = require("node:assert/strict");

const caption = (page) => page.find("num").textContent;

const data = (page) => {
  const { blocks, arrows, labels, steps, windows } = page.story;
  const arrowIds = new Set(arrows.map(({ id }) => id));
  const blockIds = new Set([...blocks.map(({ id }) => id), "all", "themes"]);
  const ids = [...blocks, ...arrows, ...labels].map(({ id }) => id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, "ids repeat");
  steps.forEach((step) => {
    [step.at, ...(step.also ?? [])].forEach((id) => assert.ok(blockIds.has(id), `no block ${id}`));
    (step.via ?? "")
      .split(" ")
      .filter(Boolean)
      .forEach((id) => assert.ok(arrowIds.has(id), `no arrow ${id}`));
    assert.equal(step.says.length, 2);
  });
  const { tips } = globalThis.NOTES;
  [...blocks.map(({ id }) => id), "themes"].forEach((id) =>
    assert.ok(tips[id]?.why, `no tip ${id}`),
  );
  // live.js has a place for every window of a theme.
  const chips = page.find("themes").children.filter((one) => one.tag === "g");
  assert.equal(chips.length, windows.length);
  chips.forEach((chip) => assert.doesNotMatch(chip.getAttribute("transform"), /undefined/));
};

const navigation = (page) => {
  const total = page.story.steps.length;
  assert.equal(caption(page), `1 из ${total}`);
  page.find("prev").emit("click");
  assert.equal(caption(page), `${total} из ${total}`);
  assert.equal(page.find("play").textContent, "Пуск");
  page.find("next").emit("click");
  page.run();
  assert.equal(caption(page), `1 из ${total}`);
  page.find("next").emit("click");
  page.run();
  assert.equal(caption(page), `2 из ${total}`);
  assert.ok(page.find("phone").classList.contains("on"));
  assert.equal(page.find("you").classList.contains("on"), false);
  assert.equal(page.find("feed").children.length, 2);
};

const playing = (page) => {
  const total = page.story.steps.length;
  assert.equal(page.find("play").textContent, "Пауза");
  page.run();
  assert.equal(caption(page), `${total} из ${total}`);
  assert.equal(page.find("play").textContent, "Пуск");
  assert.equal(page.find("feed").children.length, 3);
  page.find("play").emit("click");
  assert.equal(caption(page), `1 из ${total}`);
  assert.equal(page.find("play").textContent, "Пауза");
};

const tips = (page) => {
  const tip = page.find("tip");
  const block = page.find("dis");
  block.emit("click");
  assert.equal(tip.hidden, false);
  assert.match(tip.textContent, /Диспетчер.*Кто: .*На выходе: /);
  page.page.emit("keydown", { key: "Escape" });
  assert.equal(tip.hidden, true);
  block.emit("focus");
  assert.equal(tip.hidden, false);
  block.emit("blur");
  assert.equal(tip.hidden, true);
  block.emit("mouseenter");
  assert.equal(tip.hidden, false);
  page.page.emit("click", { target: page.body });
  assert.equal(tip.hidden, true);
};

module.exports = { data, navigation, playing, tips };
