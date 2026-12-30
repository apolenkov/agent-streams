{
  const $ = (id) => document.getElementById(id);
  const ui = {};
  const data = globalThis.STREAMS;
  const labels = new Map([
    ["active", "Active"],
    ["queued", "Queued"],
    ["review", "In review"],
    ["changes", "Changes"],
    ["held", "On hold"],
    ["verified", "Verified"],
    ["done", "Done"],
  ]);
  const statuses = [...labels.keys()];
  const order = $("task-sort");
  const mode = $("group-mode");
  const statusFilter = $("statuses");
  const streamFilter = $("stream-filter");
  const selected = new globalThis.URLSearchParams(location.search);
  const tasks = (data?.tasks ?? []).map((task) => ({
    ...task,
    status: task.hold ? "held" : task.phase,
    stream: task.stream || task.assignee || "Unassigned",
  }));
  const nonDefault = (control) => (control.value === control.options[0].value ? "" : control.value);
  function filter(status, stream, hash = "board") {
    const url = new globalThis.URL(location.href);
    url.hash = hash;
    for (const [name, value] of [
      ["sort", nonDefault(order)],
      ["status", status],
      ["stream", stream],
      ["group", nonDefault(mode)],
    ]) {
      if (value) selected.set(name, value);
      else selected.delete(name);
    }
    url.search = selected.toString();
    try {
      globalThis.history.replaceState(null, "", url);
    } catch {
      // Some browsers disallow changing the query string at a file URL.
    }
    drawTasks();
  }
  const displayTime = (time) => {
    const at = new Date(time);
    return Number.isFinite(at.getTime()) ? at.toLocaleString() : "";
  };
  const timing = (meta, task) => {
    if (task.deadline && task.phase !== "done") {
      const late = new Date(task.deadline).getTime() < Date.now();
      meta.append(ui.el("span", late ? "late" : "eta", "Due " + displayTime(task.deadline)));
    }
    if (task.updated) meta.append(ui.el("span", "", displayTime(task.updated)));
  };
  const restoreChoices = () => {
    for (const control of [mode, streamFilter, order]) {
      control.value = selected.get(control.name) || "";
      if (control.selectedIndex < 0) control.selectedIndex = 0;
    }
  };
  const setOptions = () => {
    const streams = [...new Set(tasks.map((t) => t.stream))].sort();
    for (const name of streams) streamFilter.add(new globalThis.Option(name, name));
    for (const key of ["deadline", "priority"]) {
      if (!tasks.some((t) => t[key])) order.querySelector('[value="' + key + '"]').remove();
    }
    restoreChoices();
  };
  const foldAll = $("fold-tree");
  const updateFold = () => {
    foldAll.disabled = !$("tasks").querySelector("details");
    foldAll.textContent = $("tasks").querySelector(".task-group[open]")
      ? "Collapse all"
      : "Expand all";
  };
  const remember = (node) => {
    node.setAttribute("data-saved", String(node.open));
    try {
      globalThis.localStorage.setItem(node.dataset.fold, node.dataset.saved);
    } catch {
      /* Native disclosure remains usable with storage disabled. */
    }
  };
  const fold = (className, key, initial) => {
    const node = ui.el("details", className);
    node.dataset.fold = "pult-tree:" + key;
    node.open = initial;
    try {
      const saved = globalThis.localStorage.getItem(node.dataset.fold);
      if (saved !== null) node.open = saved === "true";
    } catch {
      /* Fall back to the default in private windows. */
    }
    node.setAttribute("data-saved", String(node.open));
    node.ontoggle = () => {
      if (!node.isConnected || String(node.open) === node.dataset.saved) return;
      remember(node);
      updateFold();
    };
    return node;
  };
  foldAll.onclick = () => {
    const open = !$("tasks").querySelector(".task-group[open]");
    for (const node of $("tasks").querySelectorAll("details")) {
      node.open = open;
      remember(node);
    }
    updateFold();
  };
  const taskHeading = (task) => {
    const head = ui.el("summary", "task-heading");
    head.append(ui.el("span", "task-title", task.title));
    if (task.status === "active")
      head.append(
        ui.el("span", task.assignee ? "live" : "unassigned", task.assignee || "Unassigned"),
      );
    return head;
  };
  const taskMeta = (task) => {
    const meta = ui.el("div", "task-meta");
    meta.append(
      ui.el("span", "stream", mode.value === "stream" ? labels.get(task.status) : task.stream),
    );
    if (task.priority) meta.append(ui.el("span", "", task.priority));
    if (task.assignee && task.assignee !== task.stream)
      meta.append(ui.el("span", "pane", task.assignee));
    if (task.revision)
      meta.append(
        ui.el("span", "criteria", task.approvals.length + " / " + data.reviews + " reviews"),
      );
    timing(meta, task);
    return meta;
  };
  const taskRow = (task) => {
    const row = ui.el("article", "task-row");
    row.tabIndex = -1;
    row.dataset.card = "card-" + task.id;
    const body = fold("task-body", row.dataset.card, task.status !== "done");
    body.append(taskHeading(task));
    body.append(taskMeta(task));
    if (task.hold) body.append(ui.el("p", "reason", task.hold));
    for (const text of [task.criteria, task.evidence].filter(Boolean))
      body.append(ui.el("p", "detail", text));
    if (task.revision) body.append(ui.el("code", "detail", task.revision));
    row.append(ui.el("span", "task-id", task.id), body, ui.mark(task.id + " · " + task.title));
    return row;
  };
  const activeStatus = () => {
    const selectedStatus = selected.get("status");
    return labels.has(selectedStatus) ? selectedStatus : "";
  };
  const statusButtons = (get) => {
    statusFilter.replaceChildren();
    for (const status of ["", ...statuses]) {
      const btn = ui.el("button", "", labels.get(status) || "All open");
      if (status === "done") {
        btn.className = "archive-filter";
        btn.title = "Archive";
      }
      btn.setAttribute("aria-pressed", String(activeStatus() === status));
      btn.append(ui.el("span", "", get(status).length));
      btn.onclick = () => {
        filter(status, streamFilter.value);
        statusFilter.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      };
      statusFilter.append(btn);
    }
  };
  const groupStats = (matches) => {
    const working = matches.filter((t) => t.status === "active");
    const agents = new Set(working.map((t) => t.assignee).filter(Boolean));
    return ui.el(
      "span",
      "group-stats",
      "Active " + working.length + " · Assigned agents " + agents.size,
    );
  };
  const tones = new Map([
    ["active", "active"],
    ["queued", "queued"],
    ["held", "waiting"],
    ["changes", "waiting"],
  ]);
  const appendGroup = (root, key, matches) => {
    const archived = matches[0].status === "done";
    const byStream = mode.value === "stream";
    const group = fold("task-group", (archived ? "archive-" : "") + mode.value + "-" + key, true);
    group.dataset.tone = tones.get(key) || "later";
    const head = ui.el("summary", "group-title", byStream ? key : labels.get(key));
    head.append(ui.el("span", "", matches.length));
    if (byStream && !archived) {
      head.append(groupStats(matches));
      group.dataset.tone = "queued";
    }
    group.append(head);
    for (const task of matches) group.append(taskRow(task));
    root.append(group);
  };
  const levels = new Map([
    ["high", 0],
    ["medium", 1],
    ["low", 2],
  ]);
  const rank = (task) => statuses.indexOf(task.status);
  const byDate = (task) => new Date(task.deadline).getTime() || Number.MAX_SAFE_INTEGER;
  const sortValue = (task) => {
    switch (order.value) {
      case "priority":
        return levels.get(task.priority) ?? levels.size;
      case "deadline":
        return byDate(task);
      case "recent":
        return -new Date(task.updated).getTime();
      default:
        return rank(task);
    }
  };
  const compare = (a, b) =>
    order.value === "title"
      ? a.title.localeCompare(b.title)
      : sortValue(a) - sortValue(b) || rank(a) - rank(b);
  function drawTasks() {
    const stream = streamFilter.value;
    const rows = tasks.filter((t) => !stream || t.stream === stream).sort(compare);
    const get = (status) =>
      rows.filter((t) => (status ? t.status === status : t.status !== "done"));
    const current = get(activeStatus());
    $("tasks-meta").textContent = String(current.length);
    statusButtons(get);
    const root = $("tasks");
    root.replaceChildren();
    if (!current.length)
      root.append(ui.el("p", "empty", data ? "No matching tasks" : "Snapshot unavailable"));
    const by = mode.value;
    const keys = by === "status" ? statuses : [...new Set(current.map((t) => t.stream))];
    keys.forEach((key) => {
      const matches = current.filter((row) => row[by] === key);
      if (matches.length) appendGroup(root, key, matches);
    });
    updateFold();
  }
  globalThis.revealTask = (sub) => {
    const id = sub.slice("card-".length);
    const find = () => $("tasks").querySelector('[data-card="' + globalThis.CSS.escape(sub) + '"]');
    const card = tasks.find((t) => t.id === id);
    if (!find() && card) {
      streamFilter.value = "";
      filter(card.status, "", location.hash);
    }
    const row = find();
    if (!row) return;
    row.closest("details")?.setAttribute("open", "");
    row.querySelector("details")?.setAttribute("open", "");
    row.focus();
  };
  streamFilter.onchange = () => filter(activeStatus(), streamFilter.value);
  mode.onchange = streamFilter.onchange;
  order.onchange = streamFilter.onchange;
  globalThis.mountTasks = (helpers) => {
    Object.assign(ui, helpers);
    setOptions();
    return drawTasks;
  };
}
