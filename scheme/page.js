// What every script of the page needs: to find an element, to add one and to name a color.
// The colors themselves are in :root of live.css, and only there.
{
  /**
   * An element that live.html or draw.js puts on the page: without it nothing can be drawn.
   * @type {PageTools["element"]}
   */
  const element = (id) => {
    const found = document.querySelector(`#${id}`);
    if (found === null) throw new Error(`no element ${id}`);
    return found;
  };
  /** An element of live.html beside the drawing. @type {PageTools["byId"]} */
  const byId = (id) => /** @type {HTMLElement} */ (element(id));
  /** Adds a child element with this tag and text to a parent, and returns it. @type {PageTools["put"]} */
  const put = (parent, name, content = "") => {
    const child = document.createElement(name);
    child.textContent = content;
    parent.append(child);
    return child;
  };
  /** @type {PageTools["paint"]} */
  const paint = (color) => `var(--${color})`;
  /** The nearest number between the two ends. @type {PageTools["clamp"]} */
  const clamp = (value, least, most) => Math.max(least, Math.min(most, value));
  globalThis.PAGE = { element, byId, put, paint, clamp };
}
