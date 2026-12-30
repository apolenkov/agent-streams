// Keep the task view and the four detail tabs on a single local snapshot.
{
  const LABEL = "aria-label";
  const THEME = "pult-theme";
  const data = globalThis.STREAMS;
  const tasks = data?.tasks ?? [];
  const agents = data?.agents ?? [];
  const PAGE_COLORS = { light: "#f5f6fa", dark: "#11141c" };
  const $ = (id) => document.getElementById(id);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const icon = (name) => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(ns, "use");
    use.setAttribute("href", "#" + name);
    svg.append(use);
    return svg;
  };
  const TABS = [
    ["board", "Overview", "tiles", null, "Overview"],
    ["live", "Flow and roles", "network", "live-local.html", "Flow"],
    ["scores", "Scores and benchmarks", "bars", "scores.html", "Scores"],
    ["garbage", "Cleanup", "bin", "garbage.html", "Cleanup"],
    ["journal", "Journal", "book", "journal.html", "Journal"],
  ];
  const board = $("panel-board");
  const frame = $("view");
  const reply = $("response");
  const preference = matchMedia("(prefers-color-scheme: dark)");
  // file: pages have opaque origins. Only a public theme preference crosses the frame.
  const shareTheme = () => {
    if (!frame.parentElement.hidden)
      frame.contentWindow?.postMessage(
        "pult-theme:" + document.documentElement.style.colorScheme,
        "*",
      );
  };
  frame.addEventListener("load", shareTheme);
  const setTheme = (dark) => {
    const style = dark ? "dark" : "light";
    document.documentElement.style.colorScheme = style;
    shareTheme();
    document.querySelector('meta[name="theme-color"]').content = PAGE_COLORS[style];
    $("theme").title = dark ? "Light theme" : "Dark theme";
    $("theme").setAttribute(LABEL, $("theme").title);
    $("theme").replaceChildren(icon(dark ? "sun" : "moon"));
  };
  const usePreference = () => {
    let theme;
    try {
      theme = globalThis.localStorage.getItem(THEME);
    } catch {
      /* system theme */
    }
    setTheme(theme ? theme === "dark" : preference.matches);
  };
  usePreference();
  preference.addEventListener("change", usePreference);
  $("theme").onclick = () => {
    setTheme(document.documentElement.style.colorScheme !== "dark");
    try {
      globalThis.localStorage.setItem(THEME, document.documentElement.style.colorScheme);
    } catch {
      /* this view only */
    }
  };

  // One editor. A draft never silently moves from one card to a different recipient.
  const subject = $("subject");
  const draft = { context: "", returnTo: null };
  const placeholder = (target) =>
    target.startsWith("Reply") ? "Your reply…" : "What needs to change?";
  const clearContext = () => {
    subject.hidden = true;
    draft.context = "";
    reply.placeholder = globalThis.hasReceiver()
      ? "Write to the coordinator…"
      : "Write a local note…";
    reply.setAttribute(LABEL, "Local note");
  };
  const compose = (target, source) => {
    if (reply.readOnly) return;
    if (reply.value.trim() && target !== draft.context) {
      $("delivery").textContent = "Save or clear the current draft first.";
    } else {
      draft.returnTo = source;
      draft.context = target;
      subject.hidden = false;
      subject.querySelector("span").textContent = target;
      reply.placeholder = placeholder(target);
      reply.setAttribute(LABEL, target);
      $("delivery").textContent = "";
    }
    reply.focus({ preventScroll: true });
    $("owner-box").scrollIntoView({ block: "nearest" });
  };
  $("cancel").onclick = () => {
    if (reply.value.trim()) {
      $("delivery").textContent = "Clear the text before cancelling this note.";
      reply.focus();
      return;
    }
    clearContext();
    if (draft.returnTo?.isConnected) draft.returnTo.focus();
    else reply.focus();
  };
  const mark = (where) => {
    const label = "Note · " + where;
    const button = el("button", "remark-btn");
    button.type = "button";
    button.title = label;
    button.setAttribute(LABEL, label);
    button.append(icon("note-icon"));
    button.onclick = () => compose(label, button);
    return button;
  };
  document.querySelectorAll(".heading .remark").forEach((box) => {
    box.append(mark(box.closest(".heading").querySelector("h1,h2,h3").textContent.trim()));
  });
  $("page-note").onclick = () => compose("Note · Overview", $("page-note"));
  const delivery = $("delivery");
  const submit = $("send");
  const connected = globalThis.hasReceiver();
  if (connected) {
    submit.querySelector("span").textContent = "Send";
    submit.setAttribute(LABEL, "Send to coordinator");
    $("chat-only").textContent =
      "Send to the configured coordinator. Notes do not grant permissions.";
    reply.placeholder = "Write to the coordinator…";
  }
  const savedContext = globalThis.readDraft("subject");
  if (savedContext) compose(savedContext, $("page-note"));
  reply.value = globalThis.readDraft("response");
  const storeDraft = () => {
    const context = reply.value ? draft.context : "";
    if (!globalThis.keepDraft("subject", context) || !globalThis.keepDraft("response", reply.value))
      delivery.textContent = "Local storage unavailable. Copy your draft before leaving.";
  };
  reply.oninput = storeDraft;
  const confirmation = connected ? "Delivered to the coordinator." : "Note saved locally.";
  const warning = connected
    ? "No delivery confirmation. Your draft is still here."
    : "Could not save the note. Keep a local copy before leaving.";
  $("reply").onsubmit = async (event) => {
    event.preventDefault();
    const text = reply.value.trim();
    if (!text || submit.disabled) return reply.focus();
    submit.disabled = reply.readOnly = $("cancel").disabled = true;
    try {
      const message = (draft.context || "Overview") + "\n" + text;
      const saved = connected
        ? await globalThis.deliverNote(message)
        : globalThis.saveNote(message);
      if (!saved) throw new Error("Storage unavailable");
      delivery.textContent = confirmation;
      reply.value = "";
      storeDraft();
      clearContext();
    } catch {
      delivery.textContent = warning;
      reply.select();
    } finally {
      submit.disabled = reply.readOnly = $("cancel").disabled = false;
    }
  };
  reply.onkeydown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") $("reply").requestSubmit();
  };
  globalThis.addEventListener("beforeunload", (event) => {
    if (reply.value.trim()) event.preventDefault();
  });
  const renderOwner = () => {
    const pending = tasks.filter((task) => task.hold);
    const list = $("owner-actions");
    list.replaceChildren();
    $("owner-count").textContent = data?.updated ? String(pending.length) : "No snapshot";
    for (const task of pending) {
      const item = el("li");
      const detail = el("div", "", task.title);
      const details = el("details", "options");
      details.append(el("summary", "", "Why this is on hold"), el("small", "", task.hold));
      detail.append(details);
      const action = el("button", "answer", "Reply");
      action.onclick = () => compose("Reply · " + task.id + " · " + task.title, action);
      item.append(detail, action);
      list.append(item);
    }
  };

  const drawTasks = globalThis.mountTasks({ el, mark });
  const active = (task) => !task.hold && ["active", "changes"].includes(task.phase);
  const drawWorker = (agent) => {
    const assigned = tasks.filter((task) => task.assignee === agent.name && active(task));
    const line = el("div", "worker");
    const status = el("span", "presence", assigned.length ? "Assigned" : agent.role);
    status.dataset.state = assigned.length ? "go" : "unknown";
    const info = el("div", "worker-info");
    const work = assigned.map((task) => task.id).join(", ");
    info.append(el("b", "", agent.name), el("span", "", work || agent.role));
    line.append(info, el("span", "pane", agent.family), status);
    $("workers").append(line);
  };
  const drawWorkers = () => {
    $("workers-meta").textContent = String(agents.length);
    $("workers").replaceChildren();
    for (const agent of agents) drawWorker(agent);
    if (!agents.length) $("workers").append(el("p", "empty", "No team information"));
  };
  const drawQuota = (row) => {
    const line = el("div", "quota");
    const maximum = 100;
    line.title = [row.text, row.renews].filter(Boolean).join(" · ");
    line.append(el("span", "", row.name));
    if (Number.isFinite(row.used)) {
      const bar = el("progress");
      bar.setAttribute(LABEL, row.name + " · usage");
      bar.max = maximum;
      bar.value = row.used;
      line.append(bar, el("b", "", row.used + "%"));
    } else line.append(el("span", "free", row.text));
    $("quotas").append(line);
  };
  const count = (phase) => tasks.filter((task) => !task.hold && task.phase === phase).length;
  const drawHealth = () => {
    const health = $("health");
    health.replaceChildren();
    const waiting = tasks.filter((task) => task.hold).length;
    for (const [label, value] of [
      ["Active", count("active")],
      ["Queued", count("queued")],
      ["In review", count("review")],
      ["On hold", waiting],
      ["Verified", count("verified")],
      ["Complete", count("done")],
    ]) {
      const metric = el("div", "");
      metric.append(el("span", "", label), el("strong", "", data ? value : "—"));
      health.append(metric);
    }
  };
  const drawFactory = () => {
    drawWorkers();
    const quotas = data?.quotas ?? [];
    $("quotas").replaceChildren();
    quotas.forEach(drawQuota);
    if (!quotas.length) $("quotas").append(el("p", "empty", "No usage report"));
    drawHealth();
    globalThis.paintCloud($("cloud"));
    const alerts = $("alerts-btn");
    alerts.textContent = "On hold · " + tasks.filter((task) => task.hold).length;
    alerts.href = "#board";
    alerts.onclick = () => listHolds();
    $("garbage-btn").textContent = "Cleanup";
  };
  const listHolds = () => {
    $("owner-box").scrollIntoView({ block: "nearest" });
    $("owner-actions").querySelector("summary")?.focus();
  };
  const tabs = $("tabs");
  for (const [id, label, symbol, , short] of TABS) {
    const tab = el("a", "tab");
    tab.href = "#" + id;
    tab.id = "tab-" + id;
    tab.setAttribute(LABEL, label);
    tab.append(icon(symbol), el("span", "wide", label), el("span", "brief", short));
    tabs.append(tab);
  }
  tabs.onkeydown = (event) => {
    const index = [...tabs.children].indexOf(event.target);
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: TABS.length - 1 }[
      event.key
    ];
    if (next === undefined) return;
    event.preventDefault();
    const tab = tabs.children[(next + TABS.length) % TABS.length];
    tab.focus();
    tab.click();
  };
  const showPanel = (id, label, main) => {
    for (const tab of tabs.children) {
      if (tab.id === "tab-" + id) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    }
    document.title = label + " · Streams";
    board.hidden = !main;
    frame.parentElement.hidden = main;
    $("open-raw").hidden = main;
    $("page-note").hidden = !main;
  };
  const activate = () => {
    const [raw, sub = ""] = location.hash.slice(1).split(":");
    const alias = { pult: "board", how: "live" }[raw] || raw;
    const [id, label, , file] = TABS.find((t) => t[0] === alias) || TABS[0];
    const main = !file;
    showPanel(id, label, main);
    if (main) {
      if (sub.startsWith("card-")) globalThis.revealTask(sub);
      return;
    }
    const suffix = sub ? "#" + sub : "";
    const url = file + "?embed=1" + suffix;
    $("open-raw").href = file + suffix;
    frame.title = label;
    if (frame.getAttribute("src") !== url) frame.src = url;
  };
  // Re-read only the local export. Let an editor, a detail tab or a pending reply finish first.
  const minute = 60_000;
  const idle = () =>
    !document.hidden &&
    !board.hidden &&
    !reply.value &&
    !reply.readOnly &&
    document.activeElement === document.body;
  const probe = "snapshot-refresh";
  const refresh = () => {
    if (!idle() || $(probe)) return;
    const file = document.createElement("script");
    file.src = "data.js?refresh=" + Date.now();
    file.id = probe;
    const finish = () => file.remove();
    file.onerror = finish;
    file.onload = () => {
      finish();
      const next = globalThis.STREAMS;
      globalThis.STREAMS = data;
      if (idle() && next?.updated && JSON.stringify(next) !== JSON.stringify(data))
        location.reload();
    };
    document.head.append(file);
  };
  if (location.protocol === "file:" && data?.updated) globalThis.setInterval(refresh, minute);
  globalThis.watchTime($("fresh"), data?.updated);
  $("reload").onclick = () => location.reload();
  globalThis.addEventListener("hashchange", activate);
  renderOwner();
  drawTasks();
  drawFactory();
  activate();
}
