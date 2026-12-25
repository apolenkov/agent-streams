// The tips of the blocks: what a block is for, who does it, what comes out and what checks it.
{
  const { element, byId, put } = globalThis.PAGE;
  const { tips } = globalThis.NOTES;
  const tip = byId("tip");
  const hide = () => {
    tip.hidden = true;
  };
  const GAP = 14;
  const hovers = matchMedia("(hover: hover)").matches;
  const EDGE = 8;
  /** @param {TipId} id @param {string} name */
  const fillTip = (id, name) => {
    const { why, who, out, program, check, eye, rules = [] } = tips[id];
    tip.replaceChildren();
    put(tip, "b", name);
    put(tip, "p", why);
    [
      ["Who", who],
      ["Result", out],
      ["A program checks", program],
      ["Who checks", check],
      ["Not checked by a program", eye],
    ].forEach(([label, text]) => {
      if (text !== undefined) put(tip, "p", `${label}: ${text}`);
    });
    const list = put(tip, "ul");
    rules.forEach((rule) => put(list, "li", rule));
    list.hidden = rules.length === 0;
    tip.hidden = false;
  };
  /** @param {Element} block */
  const placeTip = (block) => {
    const { left, width, top, bottom } = block.getBoundingClientRect();
    tip.classList.toggle("high", top + bottom > innerHeight);
    const x = Math.min(innerWidth - tip.offsetWidth - EDGE, left + (width - tip.offsetWidth) / 2);
    const under = bottom + GAP;
    const over = Math.max(EDGE, top - tip.offsetHeight - GAP);
    tip.style.setProperty("--x", `${Math.max(EDGE, x)}px`);
    tip.style.setProperty("--y", `${under + tip.offsetHeight < innerHeight ? under : over}px`);
  };
  /** @type {Tips["wireTip"]} */
  const wireTip = ({ id, title }) => {
    const block = element(id);
    const open = () => {
      fillTip(id, title);
      placeTip(block);
    };
    block.setAttribute("tabindex", "0");
    block.setAttribute("role", "button");
    block.setAttribute("aria-label", `${title}: ${tips[id].why}`);
    block.classList.add("tipped");
    // Under a finger only a touch counts: a tip that covers the block would close itself.
    (hovers ? ["mouseenter", "focus", "click"] : ["click"]).forEach((event) => {
      block.addEventListener(event, open);
    });
    if (hovers) {
      ["mouseleave", "blur"].forEach((event) => {
        block.addEventListener(event, hide);
      });
    }
  };
  addEventListener("keydown", (event) => {
    if (event.key === "Escape") hide();
  });
  // A tip under the finger stays while the page scrolls and closes with a touch beside it.
  if (hovers) addEventListener("scroll", hide, { passive: true });
  addEventListener("click", (event) => {
    const target = /** @type {Element} */ (event.target);
    if (target.closest(".tipped, #tip") === null) hide();
  });
  globalThis.TIPS = { wireTip };
}
