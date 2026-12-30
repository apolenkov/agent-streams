// Use only the snapshot. No browser requests to team services or machine accounts.
{
  const warningClass = "pool-warning";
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
      issue.className = warningClass;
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

  const minute = 60_000;
  const staleMinutes = 10;
  const staleAfter = staleMinutes * minute;
  const sessionStates = new Map([
    ["idle", "Idle"],
    ["active", "Active"],
    ["done", "Done"],
    ["blocked", "Blocked"],
  ]);
  const overlaps = (sessions) => {
    const active = sessions.filter((row) => row.state === "active" && row.resource);
    return Map.groupBy(active, (row) => row.resource);
  };
  const ageLabel = (time) => {
    const age = Date.now() - Date.parse(time);
    if (age < 0) return "Future report";
    return age > staleAfter ? "Stale report" : "";
  };
  const updateAge = (time) => {
    const warning = ageLabel(time.dateTime);
    const badge = time.querySelector("span");
    if (!warning) badge?.remove();
    else if (!badge) el(time, "span", warning).className = warningClass;
    else badge.replaceChildren(warning);
  };
  const watchSessions = (body) => {
    const times = body.querySelectorAll("time");
    if (!times.length) return;
    const timer = globalThis.setInterval(() => {
      if (!body.isConnected) {
        globalThis.clearInterval(timer);
        return;
      }
      times.forEach(updateAge);
    }, minute);
  };
  const freshness = (source, time) => {
    if (!time) return;
    const clock = el(el(source, "p"), "time", new Date(time).toLocaleString() + " ");
    clock.dateTime = time;
    updateAge(clock);
  };
  const sessionSource = (tr, row) => {
    const source = el(tr, "td", row.name);
    const label = sessionStates.get(row.state);
    if (label) {
      const state = el(source, "p", label);
      if (row.state === "blocked") state.className = warningClass;
    }
    freshness(source, row.updated);
  };
  const sessionRow = (body, row, peers) => {
    const tr = el(body, "tr");
    tr.dataset.state = row.state ?? "unknown";
    sessionSource(tr, row);
    const report = el(tr, "td", row.text);
    if (row.task) el(report, "p", "Task · " + row.task);
    if (row.resource) el(report, "p", "Resource · " + row.resource);
    if (row.state === "active" && peers?.length > 1)
      el(report, "p", "Resource overlap · " + peers.length + " active sessions").className =
        warningClass;
  };
  const drawSessions = (block, rows) => {
    if (!rows?.length) return;
    const section = el(block, "section");
    section.id = "sessions";
    el(section, "h2", "Sessions");
    const body = makeTable(section, ["Source", "Report"]);
    const resources = overlaps(rows);
    for (const row of rows) sessionRow(body, row, resources.get(row.resource));
    watchSessions(body);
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
    drawSessions(block, data.sessions);
    if (data.alerts?.length) {
      const section = el(block, "section");
      el(section, "h2", "Alerts");
      const body = makeTable(section, ["Source", "Report"]);
      for (const row of data.alerts) appendRow(body, [row.name, row.text]);
    }
  };
}
