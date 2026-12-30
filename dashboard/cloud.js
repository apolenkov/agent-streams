// Use only the snapshot. No browser requests to team services or machine accounts.
{
  const el = (host, tag, label) => {
    const node = document.createElement(tag);
    if (label !== undefined) node.textContent = label;
    host.append(node);
    return node;
  };
  const makeTable = (host, headers) => {
    const table = el(host, "table");
    table.className = "cloud-table";
    const head = el(el(table, "thead"), "tr");
    for (const label of headers) el(head, "th", label);
    return el(table, "tbody");
  };
  const appendRow = (body, cells, style) => {
    const tr = el(body, "tr");
    if (style) tr.className = style;
    for (const text of cells) el(tr, "td", text);
  };
  const drawAlerts = (view, tasks) => {
    const issues = el(view, "section");
    el(issues, "h2", "Needs attention");
    const blocked = tasks.filter((task) => task.hold || task.phase === "changes");
    if (!blocked.length) el(issues, "p", "No holds or changes requested");
    for (const task of blocked) {
      const line = el(issues, "p", task.id);
      const issue = el(line, "span", task.hold || task.evidence || "Changes requested");
      issue.className = "pool-warning";
    }
  };

  const drawPulse = (root, events) => {
    if (!events.length) return;
    const box = el(root, "section");
    box.className = "cloud-pulse";
    el(box, "h2", "Recent activity");
    const row = el(box, "div");
    row.className = "pulse-row";
    const visible = 5;
    for (const item of events.slice(-visible).reverse()) {
      const chip = el(row, "span");
      chip.className = "pulse-chip";
      const [action] = item.input;
      chip.dataset.state = action === "hold" ? "warn" : "idle";
      chip.textContent = [item.id, action].join(" · ");
      chip.title = new Date(item.updated).toLocaleString();
    }
  };

  const drawReviews = (host, tasks) => {
    const pending = tasks.filter((task) => task.phase === "review" && !task.hold);
    const section = el(host, "section");
    section.className = "cloud-span";
    const fold = el(section, "details");
    fold.open = pending.length > 0;
    el(fold, "summary", "Pending reviews (" + pending.length + ")");
    if (!pending.length) {
      el(fold, "p", "No tasks under review");
      return;
    }
    const body = makeTable(fold, ["Task", "Checks", "Approved by"]);
    for (const task of pending) {
      appendRow(
        body,
        [task.id, task.check || "Pending", task.approvals.join(", ") || "—"],
        "is-active",
      );
    }
  };

  const drawCapacity = (root, data) => {
    const view = el(root, "div");
    view.className = "cloud-view capacity";
    const box = el(view, "section");
    el(box, "h2", "Team capacity");
    if (!data?.updated) {
      el(box, "p", "No snapshot available");
      return;
    }
    const workers = data.agents.filter((agent) => agent.role === "worker");
    const reviewers = data.agents.filter((agent) => agent.role === "reviewer");
    const families = new Set(reviewers.map((agent) => agent.family));
    for (const [label, value] of [
      ["Workers", workers.length],
      ["Reviewers", reviewers.length],
      ["Reviewer families", families.size],
      ["Required approvals", data.reviews],
    ])
      el(el(box, "p", label), "span", value);
    drawAlerts(view, data.tasks);
    drawPulse(root, data.events);
  };

  globalThis.paintCloud = (root) => {
    if (!root) return;
    root.replaceChildren();
    const data = globalThis.STREAMS;
    const pools = document.getElementById("capacity") || root;
    pools.replaceChildren();
    drawCapacity(pools, data);
    if (!data?.updated) return;
    const block = el(root, "div");
    block.className = "cloud-view";
    drawReviews(block, data.tasks);
    for (const [label, rows] of [
      ["Sessions", data.sessions],
      ["Alerts", data.alerts],
    ]) {
      if (rows?.length) {
        const section = el(block, "section");
        el(section, "h2", label);
        const body = makeTable(section, ["Source", "Report"]);
        rows.forEach((row) => appendRow(body, [row.name, row.text]));
      }
    }
  };
}
