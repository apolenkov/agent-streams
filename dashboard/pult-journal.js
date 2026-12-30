{
  const { tasks, events, archive: requests = [] } = globalThis.STREAMS;
  const { byId, el, stamp, day, taskLink, noteButton, cardMap, history } = globalThis.PANELS;
  const root = byId("journal");
  const archive = byId("journal-archive");
  const search = byId("find");
  const views = ["open", "done", "all", "session", "day"];
  const state = { view: "open" };
  const percent = 100;

  function sessionStart() {
    const key = "streams-journal:" + new URL(".", location.href).pathname;
    try {
      if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, new Date().toISOString());
      return sessionStorage.getItem(key);
    } catch {
      return new Date(performance.timeOrigin).toISOString();
    }
  }
  const since = sessionStart();
  const byTime = (a, b) => Date.parse(b.updated) - Date.parse(a.updated);
  const inSession = (row) => Date.parse(row.updated) >= Date.parse(since);
  const today = (row) => day(row.updated) === day(Date.now());
  const records = events.toSorted(byTime);
  const slices = {
    open: tasks.filter((t) => t.phase !== "done"),
    all: tasks,
    done: tasks.filter((t) => t.phase === "done"),
    session: records.filter(inSession),
    day: records.filter(today),
  };
  const phrase = () => search.value.trim().toLocaleLowerCase();
  const includes = (parts) => parts.join(" ").toLocaleLowerCase().includes(phrase());
  const matches = (task) =>
    includes([
      task.id,
      task.title,
      task.criteria,
      task.assignee,
      task.phase,
      task.hold,
      ...(history.get(task.id) ?? []).flatMap((e) => e.input),
    ]);
  const matchesEvent = (event) =>
    includes([event.id, cardMap.get(event.id)?.title, ...event.input]);
  const archived = requests.toSorted(byTime);
  const past = {
    open: [],
    done: archived.filter((item) => cardMap.get(item.task)?.phase === "done"),
    all: archived,
    day: archived.filter(today),
    session: archived.filter(inSession),
    archive: archived,
  };
  if (archived.length) {
    const button = el(archive.querySelector(".switch"), "button", "Archived requests ");
    button.type = "button";
    button.id = "only-archive";
    el(button, "b").id = "num-archive";
    views.push("archive");
    slices.archive = [];
  }
  const matchesRequest = ({ name, text, updated, reply, proof, deadline, task }) =>
    includes([
      name,
      text,
      updated,
      stamp(updated),
      reply,
      proof,
      deadline,
      deadline && stamp(deadline),
      task,
      cardMap.get(task)?.title,
    ]);
  const request = (parent, item) => {
    const row = el(parent, "div.remark.p-own.archived");
    const meta = el(el(row, "div.top"), "small", stamp(item.updated) + " · " + item.name);
    if (cardMap.has(item.task)) {
      meta.append(" · ");
      taskLink(meta, item.task);
    } else if (item.task) meta.append(" · " + item.task);
    el(row, "b.ask", item.text);
    if (item.reply) el(row, "div.answer", item.reply);
    if (item.proof) el(row, "div.proof", "Evidence · " + item.proof);
    if (item.deadline) el(el(row, "div.chips"), "span.due", "Due · " + stamp(item.deadline));
  };
  const requestView = () => {
    const rows = state.view === "open" && phrase() ? archived : past[state.view];
    const matching = rows.filter(matchesRequest);
    if (!matching.length && state.view !== "archive") return;
    el(root, "h3.rank.own", "Archived requests · " + matching.length);
    const list = el(root, "div.remarks");
    for (const item of matching) request(list, item);
  };
  const phase = (task) => (task.hold ? "paused" : task.phase);

  const palette = new Map([
    ["paused", "red"],
    ["changes", "red"],
    ["done", "ok"],
    ["verified", "ok"],
    ["review", "go"],
    ["active", "go"],
  ]);
  const line = (parent, event) => {
    const row = el(parent, "article.day-item");
    const [verb, ...values] = event.input;
    const heading = el(row, "small", stamp(event.updated) + " · ");
    taskLink(heading, event.id);
    const action = el(row, "p");
    el(action, "b", verb + " · ");
    action.append((verb === "take" ? values.slice(0, 1) : values.slice(1)).join(" · "));
  };
  const entry = (parent, task) => {
    const row = el(parent, "div.remark.p-own");
    noteButton(row, "Task " + task.id);
    const top = el(row, "div.top");
    const source = el(
      top,
      "small",
      [stamp(task.updated), task.assignee || "Unassigned", ""].join(" · "),
    );
    taskLink(source, task.id);
    el(row, "b.ask", task.title);
    el(row, "div.answer", task.hold || task.evidence || task.criteria);
    const chips = el(row, "div.chips");
    const name = phase(task);
    el(chips, "span.st." + (palette.get(name) ?? "grey"), name);
    const fold = el(row, "details");
    const changes = history.get(task.id) ?? [];
    el(fold, "summary", "History · " + changes.length);
    for (const event of changes.toReversed()) line(fold, event);
  };
  const eventView = () => {
    const recordsShown = slices[state.view].filter(matchesEvent);
    const label =
      state.view === "session" ? "Since this journal opened in this browser tab" : "Today";
    el(root, "p.grey", label + " · " + recordsShown.length + " events");
    for (const [id, group] of Map.groupBy(recordsShown, (event) => event.id)) {
      const fold = el(root, "details.day-topic");
      el(fold, "summary", cardMap.get(id).title + " · " + group.length);
      fold.open = Boolean(phrase()) || state.view === "session";
      for (const event of group) line(fold, event);
    }
  };
  const taskView = () => {
    const rows = slices[state.view].filter(matches).toSorted(byTime);
    if (!rows.length) el(root, "p.grey", "No matching tasks.");
    for (const [name, group] of Map.groupBy(rows, phase)) {
      el(root, "h3.rank.own", name + " · " + group.length);
      const list = el(root, "div.remarks");
      for (const task of group) entry(list, task);
    }
  };
  function notes() {
    if (!["open", "all"].includes(state.view)) {
      byId("collector-state").textContent =
        globalThis.readNotes().length + " local notes · see All";
      return;
    }
    const previous = byId("local-notes");
    const open = previous?.open;
    previous?.remove();
    const items = globalThis.readNotes().filter((item) => includes([item.text]));
    byId("collector-state").textContent = items.length + " matching local notes";
    if (!items.length) return;
    const fold = el(root, "details.changes");
    fold.id = "local-notes";
    fold.open = Boolean(phrase() || open);
    el(fold, "summary", "Notes saved in this browser · " + items.length);
    for (const item of items.toReversed()) {
      const row = el(fold, "article.day-item");
      el(row, "small", stamp(item.updated));
      el(row, "p", item.text);
    }
  }
  const progress = () => {
    const share = byId("jshare");
    share.hidden = !tasks.length || ["day", "session", "archive"].includes(state.view);
    const value = tasks.length ? Math.round((slices.done.length * percent) / tasks.length) : 0;
    share.setAttribute("aria-valuenow", String(value));
    byId("jshare-fill").style.width = value + "%";
    for (const view of views) {
      byId("num-" + view).textContent = slices[view].length + past[view].length;
      byId("only-" + view).setAttribute("aria-pressed", String(state.view === view));
    }
  };
  function draw() {
    root.replaceChildren();
    progress();
    if (["day", "session"].includes(state.view)) eventView();
    else if (state.view !== "archive") taskView();
    requestView();
    notes();
  }
  function choose(view) {
    state.view = view;
    if (view === "open") archive.before(root);
    else archive.append(root);
    archive.open = view !== "open";
    draw();
  }
  const fromHash = () => {
    const name = location.hash.slice(1);
    choose(views.includes(name) ? name : "open");
  };
  for (const view of views) byId("only-" + view).onclick = () => choose(view);
  archive.ontoggle = () => {
    if (!archive.open && state.view !== "open") choose("open");
    if (archive.open && state.view === "open" && archived.length) choose("archive");
  };
  search.oninput = draw;
  globalThis.addEventListener("hashchange", fromHash);
  globalThis.addEventListener("storage", notes);
  globalThis.addEventListener("panel-note", notes);
  fromHash();
}
