{
  const { tasks, updated } = globalThis.STREAMS;
  const { byId, el, stamp, split, taskLink, noteButton, history } = globalThis.PANELS;
  const detailId = "junk-detail";
  const dayMs = 86_400_000;
  const root = byId("garbage");
  const options = new Map([
    ["check", "Check before cleanup"],
    ["live", "Keep active"],
    ["done", "Cleanup recorded"],
  ]);
  const classify = (task) => {
    if (task.phase === "done") return "done";
    if (task.phase === "verified" && !task.hold) return "check";
    return "live";
  };
  const record = (task) => {
    const receipt = history.get(task.id)?.findLast((event) => event.input[0] === "finish");
    const owner = task.assignee || "Unassigned";
    const elapsed = new Date(updated) - new Date(task.updated);
    const age = Number.isFinite(elapsed) ? Math.max(0, Math.floor(elapsed / dayMs)) : undefined;
    return { task, owner, age, receipt, verdict: classify(task) };
  };
  const items = tasks.map(record);
  const count = (rows, key) => rows.filter((row) => row.verdict === key).length;
  const reason = ({ task, receipt, verdict }) => {
    if (receipt) return receipt.input.at(-1);
    if (task.hold) return "On hold · " + task.hold;
    if (verdict === "check")
      return "Confirm delivery and ownership before removing temporary work.";
    return "Keep work in progress · " + task.phase;
  };

  const bar = el(root, "div.part");
  el(bar, "h2", "Cleanup review");
  const waiting = count(items, "check");
  el(bar, "p.verdict", waiting + " awaiting a delivery and cleanup check");
  const { inventory = [], alerts = [] } = globalThis.STREAMS;
  for (const [label, rows] of [
    ["File inventory", inventory],
    ["Alerts", alerts],
  ]) {
    const section = el(bar, "details");
    el(section, "summary", label + " · " + (rows.length || "No entries supplied"));
    for (const row of rows) el(section, "p", row.name + " · " + row.text);
  }
  const strip = el(bar, "div.kpi-strip");
  const controls = el(bar, "div.switch");
  const ownerOptions = Array.from(new Set(items.map((item) => item.owner)))
    .toSorted()
    .map((name) => [name, name]);
  const owner = split(root, ["Assignee", [["", "All"], ...ownerOptions]], () => draw());
  const sort = split(
    root,
    [
      "Order",
      [
        ["new", "Recently updated"],
        ["old", "Oldest first"],
        ["name", "Task title"],
      ],
    ],
    () => draw(),
  );
  const body = el(root, "div");
  const state = { view: [...options.keys()].find((key) => count(items, key) > 0) ?? "check" };

  const filter = (key, title) => {
    const tile = el(strip, "button.kpi-tile");
    const total = count(items, key);
    el(tile, key === "check" ? "b.warn" : "b.ok", total);
    el(tile, "span", title);
    const button = el(controls, "button", title + " · " + total);
    for (const control of [tile, button]) {
      control.type = "button";
      control.dataset.view = key;
      control.onclick = () => {
        state.view = key;
        draw();
      };
    }
  };

  const columns = ["Task", "Phase", "Evidence or next step", "Assignee", "Days"];
  const itemRow = (list, item) => {
    const row = el(list, "div.entry.junk");
    const { task } = item;
    const title = el(row, "span.jn", task.title + " ");
    taskLink(el(title, "small"), task.id);
    el(row, "span.jl", task.phase);
    const action = el(row, "span.jw");
    el(action, "b", options.get(item.verdict));
    el(action, "small", reason(item));
    el(row, "span", item.owner);
    el(row, "span.jd", item.age ?? "—");
  };
  const totals = (parent, rows) => {
    const table = el(parent, "table.grid-table.counts");
    const header = el(el(table, "thead"), "tr");
    for (const head of ["Assignee", ...options.values()]) el(header, "th", head).scope = "col";
    const list = el(table, "tbody");
    for (const [name, entries] of [...Map.groupBy(rows, (row) => row.owner), ["Total", rows]]) {
      const row = el(list, "tr");
      el(row, "th", name).scope = "row";
      for (const [key, title] of options) {
        el(row, "td", count(entries, key)).dataset.head = title;
      }
    }
  };
  const detail = (rows, current) => {
    const fold = el(body, "details.fold");
    fold.id = detailId;
    el(fold, "summary", "Details by assignee");
    el(fold, "p.grey", "Days since the last task update, measured at the snapshot.");
    totals(fold, rows);
    const group = el(fold, "details.fold." + state.view);
    group.id = "junk-" + state.view;
    group.open = true;
    el(group, "summary", options.get(state.view) + " · " + current.length);
    const heads = el(group, "div.junk.heads");
    for (const label of columns) el(heads, "span", label);
    for (const item of current) itemRow(group, item);
  };
  const project = (parent, [name, entries]) => {
    const row = el(parent, "div.project");
    const head = el(row, "div.phead");
    el(head, "b.pname", name);
    el(head, "b", String(entries.length));
    noteButton(row, "Cleanup · " + name);
    for (const item of entries) {
      const { task, receipt } = item;
      const line = el(row, "p.jline");
      taskLink(line, task.id);
      line.append(" · " + task.title + " · " + reason(item));
      if (receipt) el(row, "small", receipt.input[2] + " · " + stamp(receipt.updated));
    }
  };
  function compare(a, b) {
    if (sort.value === "name") return a.task.title.localeCompare(b.task.title);
    const delta = a.task.updated.localeCompare(b.task.updated);
    return sort.value === "old" ? delta : -delta;
  }
  function draw() {
    const wasOpen = byId(detailId)?.open;
    body.replaceChildren();
    for (const button of bar.querySelectorAll("[data-view]")) {
      button.setAttribute("aria-pressed", String(button.dataset.view === state.view));
    }
    const rows = items.filter((row) => !owner.value || row.owner === owner.value);
    const current = rows.filter((row) => row.verdict === state.view).toSorted(compare);
    if (!current.length) el(body, "p.grey", "No matching tasks.");
    const list = el(body, "div.projects");
    for (const group of Map.groupBy(current, (row) => row.owner)) project(list, group);
    detail(rows, current);
    byId(detailId).open = Boolean(wasOpen);
  }
  for (const [key, title] of options) filter(key, title);
  draw();
}
