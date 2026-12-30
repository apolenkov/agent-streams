// Selectable SVG stages, arrows and return paths following the interactive streams diagram.
{
  const DESKTOP_COLS = 3;
  const COLUMN_WIDTH = 276;
  const ROW_HEIGHT = 112;
  const BOX_WIDTH = 252;
  const BOX_HEIGHT = 88;
  const CENTER_X = 126;
  const CENTER_Y = 44;
  const EDGE_LENGTH = 22;
  const id = (key) => document.getElementById(key);

  const state = { layer: "flow", index: 0, items: [], layers: undefined };

  const shape = (tag, attrs, { parent = id("map"), text } = {}) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  };

  const showRow = (row) => {
    const li = document.createElement("li");
    li.textContent = row;
    id("rows").append(li);
  };

  const select = (target) => {
    if (!state.items.length) return;
    state.index = (target + state.items.length) % state.items.length;
    const [title, role, note, status, rows = []] = state.items[state.index];
    id("count").textContent = `${state.index + 1} of ${state.items.length}`;
    id("stage").textContent = title;
    id("note").textContent = note;
    id("source").textContent = [role, status].filter(Boolean).join(" · ");
    id("rows").replaceChildren();
    rows.forEach(showRow);
    id("map")
      .querySelectorAll("[role=button]")
      .forEach((node, i) => node.setAttribute("aria-pressed", String(i === state.index)));
    id("back").textContent = state.layer === "flow" ? "Start over" : "Back to roles";
  };

  const addLabels = (box, row, fallback) => {
    const titleY = 25;
    const subtitleY = 48;
    const stateY = 71;
    const maxWidth = 228;
    const label = (text, yy, type) => {
      if (!text) return;
      const part = shape("text", { class: type, x: CENTER_X, y: yy }, { parent: box, text });
      if (part.getComputedTextLength() > maxWidth) {
        part.setAttribute("textLength", String(maxWidth));
        part.setAttribute("lengthAdjust", "spacingAndGlyphs");
      }
    };
    label(row[0], titleY, "title");
    label(row[1], subtitleY, "subtitle");
    label(row[3] || fallback, stateY, "state");
  };

  const bindBox = (box, position) => {
    const activate = () => {
      select(position);
      id("stage").focus({ preventScroll: true });
      id("stage").closest("section").scrollIntoView({ block: "nearest" });
    };
    box.addEventListener("click", activate);
    box.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  };

  const addBox = (row, position, { left, top, fallback }) => {
    const labelFields = 4;
    const tone = row[5] || "standby";
    const box = shape("g", {
      role: "button",
      tabindex: 0,
      class: `node-box tone-${tone}`,
      transform: `translate(${left} ${top})`,
      "aria-label": row.slice(0, labelFields).filter(Boolean).join(". "),
    });
    shape(
      "rect",
      { class: "card-bg", width: BOX_WIDTH, height: BOX_HEIGHT, rx: 12 },
      { parent: box },
    );
    addLabels(box, row, fallback);
    bindBox(box, position);
  };

  const addEdge = ({ left, top, direction }, { n, cols, total, y }) => {
    if (n + 1 === total) {
      shape("path", {
        class: "edge return",
        d: `M${left + CENTER_X} ${top + BOX_HEIGHT}v15H12V${y + CENTER_Y}H29`,
      });
      return;
    }
    const d =
      n % cols === cols - 1
        ? `M${left + CENTER_X} ${top + BOX_HEIGHT}v24`
        : `M${left + (direction === 1 ? BOX_WIDTH : 0)} ${top + CENTER_Y}h${direction * EDGE_LENGTH}`;
    shape("path", { class: "edge", d });
  };

  const drawGroup = (group, y, { cols, chain }) => {
    const margin = 32;
    const headingY = 28;
    const headingHeight = 48;
    const total = group.items.length;
    const lines = Math.ceil(total / cols);
    shape("text", { x: 26, y: y + headingY, class: "group" }, { text: `${group.name} · ${total}` });
    const origin = y + headingHeight;
    const chained = Boolean(chain && group.chain !== false);
    group.items.forEach((row, n) => {
      const position = state.items.push(row) - 1;
      const line = Math.floor(n / cols);
      const direction = chained && line % 2 ? -1 : 1;
      const col = direction === 1 ? n % cols : cols - 1 - (n % cols);
      const left = margin + col * COLUMN_WIDTH;
      const top = origin + line * ROW_HEIGHT;
      if (chained) addEdge({ left, top, direction }, { n, cols, total, y: origin });
      const fallback = chained ? `Step ${n + 1}` : "Details";
      addBox(row, position, { left, top, fallback });
    });
    return origin + lines * ROW_HEIGHT;
  };

  const columns = () => (globalThis.matchMedia("(max-width: 640px)").matches ? 1 : DESKTOP_COLS);

  const drawGroups = (groups, { key, cols, width }) => {
    let y = 0;
    for (const group of groups) {
      y = drawGroup(group, y, { cols, chain: key === "dot" });
      if (group !== groups.at(-1))
        shape("path", { class: "edge", d: `M${width / 2} ${y - EDGE_LENGTH}v21` });
    }
    return y;
  };

  const draw = (key, position = 0) => {
    if (!state.layers) return;
    state.layer = key;
    id("map").replaceChildren();
    state.items = [];
    for (const name of Object.keys(state.layers))
      id(name).setAttribute("aria-pressed", String(name === key));
    const padding = 40;
    const bottom = 5;
    const cols = columns();
    const width = COLUMN_WIDTH * cols + padding;
    const y = drawGroups(state.layers[key], { key, cols, width });
    id("scheme").setAttribute("viewBox", `0 0 ${width} ${y + bottom}`);
    id("intro").textContent =
      key === "dot"
        ? "Follow a handoff from the initial brief to confirmed delivery."
        : "Select a step to see related work in the latest snapshot.";
    select(position);
  };

  const drawShift = (rows) => {
    const body = id("shift-rows");
    body.replaceChildren();
    for (const row of rows) {
      const tr = document.createElement("tr");
      for (const text of row) {
        const td = document.createElement("td");
        td.textContent = text;
        tr.append(td);
      }
      body.append(tr);
    }
  };

  const mount = () => {
    globalThis.PANELS.noteButton(id("shift"), "Flow and roles");
    id("refresh").onclick = () => location.reload();
    const report = globalThis.factorySections(globalThis.STREAMS);
    if (!report) {
      id("intro").textContent = "No queue data. Export the board and refresh this page.";
      id("intro").classList.add("bad");
      document
        .querySelectorAll("main button:not(#refresh)")
        .forEach((button) => button.setAttribute("disabled", ""));
      return;
    }
    drawShift(report.rows);
    globalThis.paintCloud(id("cloud"));
    state.layers = report.layers;
    for (const key of Object.keys(state.layers)) id(key).onclick = () => draw(key);
    id("prev").onclick = () => select(state.index - 1);
    id("next").onclick = () => select(state.index + 1);
    id("locate").onclick = () => id("map").querySelector('[aria-pressed="true"]')?.focus();
    id("back").onclick = () => {
      draw("flow");
      id("flow").focus();
    };
    globalThis
      .matchMedia("(max-width: 640px)")
      .addEventListener("change", () => draw(state.layer, state.index));
    draw(state.layer);
  };

  mount();
}
