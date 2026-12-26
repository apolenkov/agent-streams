// The tips of the blocks: what a block is for, who does it, what comes out and what checks it.
{
  const { element, byId, put, clamp } = globalThis.PAGE;
  const { tips } = globalThis.NOTES;
  const tip = byId("tip");
  const state = {
    owner: /** @type {HTMLElement | SVGElement | null} */ (null),
    pinned: false,
    keyboard: false,
    restoring: false,
  };
  const EXPANDED = "aria-expanded";
  const hide = () => {
    tip.hidden = true;
    state.owner?.setAttribute(EXPANDED, "false");
    state.owner = null;
    state.pinned = false;
    state.keyboard = false;
    tip.classList.remove("pinned");
  };
  const hideTransient = () => {
    if (!state.pinned) hide();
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
    tip.setAttribute("aria-label", name);
    tip.scrollTop = 0;
    tip.hidden = false;
  };
  /** @param {Element} block */
  const placeTip = (block) => {
    const { left, width, top, bottom } = block.getBoundingClientRect();
    tip.classList.toggle("high", top + bottom > innerHeight);
    const x = Math.min(innerWidth - tip.offsetWidth - EDGE, left + (width - tip.offsetWidth) / 2);
    const under = bottom + GAP;
    const over = top - tip.offsetHeight - GAP;
    const y = under + tip.offsetHeight <= innerHeight - EDGE ? under : over;
    tip.style.setProperty("--x", `${Math.max(EDGE, x)}px`);
    tip.style.setProperty(
      "--y",
      `${clamp(y, EDGE, Math.max(EDGE, innerHeight - tip.offsetHeight - EDGE))}px`,
    );
  };
  /** @param {HTMLElement | SVGElement} block @param {TipId} id @param {string} title */
  const opener =
    (block, id, title) =>
    (pinned = false, keyboard = false) => {
      if (!pinned && (state.restoring || state.pinned)) return;
      state.owner?.setAttribute(EXPANDED, "false");
      state.owner = block;
      state.pinned = pinned;
      state.keyboard = keyboard;
      block.setAttribute(EXPANDED, "true");
      tip.classList.toggle("pinned", pinned);
      fillTip(id, title);
      placeTip(block);
      if (keyboard) tip.focus({ preventScroll: true });
    };
  /** @type {Tips["wireTip"]} */
  const wireTip = ({ id, title }) => {
    const block = /** @type {HTMLElement | SVGElement} */ (element(id));
    const open = opener(block, id, title);
    block.setAttribute("tabindex", "0");
    block.setAttribute("role", "button");
    block.setAttribute("aria-label", `${title}: ${tips[id].why}`);
    block.setAttribute("aria-controls", "tip");
    block.setAttribute(EXPANDED, "false");
    block.classList.add("tipped");
    block.addEventListener("click", () => {
      open(true);
    });
    block.addEventListener("keydown", (event) => {
      const { key } = /** @type {KeyboardEvent} */ (event);
      if (key !== "Enter" && key !== " ") return;
      event.preventDefault();
      open(true, true);
    });
    // A transient tip follows the mouse; activating a block keeps its details open for reading.
    if (hovers) {
      ["mouseenter", "focus"].forEach((event) => {
        block.addEventListener(event, () => {
          open();
        });
      });
      ["mouseleave", "blur"].forEach((event) => {
        block.addEventListener(event, hideTransient);
      });
    }
  };
  const resumeTips = () => {
    state.restoring = false;
  };
  /** @param {boolean} leavingTip */
  const dismissTip = (leavingTip) => {
    const owner = state.keyboard ? state.owner : null;
    hide();
    if (owner === null) return;
    state.restoring = true;
    owner.focus({ preventScroll: true });
    // Native Tab now moves from the owner in either direction. Suppress transient
    // tips through that focus change without blocking explicit activation.
    if (leavingTip) setTimeout(resumeTips, 0);
    else resumeTips();
  };
  addEventListener("keydown", (event) => {
    if (event.key === "Escape") dismissTip(false);
    if (event.key === "Tab" && state.keyboard) dismissTip(true);
  });
  tip.addEventListener("blur", hide);
  // A pinned tip stays while it is read; a transient mouse tip closes when the page scrolls.
  if (hovers) addEventListener("scroll", hideTransient, { passive: true });
  addEventListener("click", (event) => {
    const target = /** @type {Element} */ (event.target);
    if (target.closest(".tipped, #tip") === null) hide();
  });
  globalThis.TIPS = { wireTip };
}
