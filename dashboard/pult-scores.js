{
  const { byId, el, stamp, day, split, taskLink, noteButton, cardMap, history } = globalThis.PANELS;
  const { events, agents } = globalThis.STREAMS;
  const root = byId("scores");
  const roleBox = byId("retro-scores");
  const max = 1000;
  const benchmark = 950;
  const revise = 900;
  const percent = 100;
  const tone = (score) => {
    if (score === undefined) return "muted";
    if (score >= benchmark) return "ok";
    return score >= revise ? "warn" : "red";
  };
  const previous = new Map();
  const assessment = ({ id, updated, input }) => {
    const [, , by, revision, verdict, proof] = input;
    const match = /(?:^|\s)(1000|\d{1,3})\s*\/\s*1000\b/u.exec(proof);
    const score = match ? Number(match[1]) : undefined;
    const task = cardMap.get(id);
    const key = id + ":" + by;
    const prior = previous.get(key);
    if (score !== undefined) previous.set(key, score);
    return {
      id,
      title: task.title,
      prior,
      current: task.revision === revision,
      by,
      revision,
      verdict,
      proof,
      score,
      updated,
    };
  };
  const reviews = events
    .filter(({ input }) => input[0] === "review")
    .map(assessment)
    .toReversed();
  const days = Array.from(new Set(reviews.map((r) => day(r.updated))));
  const gauge = (parent, score) => {
    const wrap = el(parent, "span.score-gauge");
    const level = tone(score);
    el(wrap, "b.ui-pill." + level, score ?? "—");
    if (score === undefined) return;
    const track = el(wrap, "span.score-track");
    const fill = el(track, "i." + level);
    fill.style.width = (score / max) * percent + "%";
    wrap.title = String(score) + " / " + max;
  };

  const ratings = globalThis.STREAMS.ratings ?? [];
  if (ratings.length) {
    const box = el(root, "section");
    el(box, "h2", "Repository assessments");
    for (const entry of ratings) {
      const panel = el(box, "details.entry");
      const summary = el(panel, "summary.score", entry.name + " ");
      gauge(summary, entry.score);
      el(panel, "p", entry.text);
    }
  }

  const roles = (rows) => {
    roleBox.replaceChildren();
    if (!rows.length) el(roleBox, "p.grey", "No reviews recorded yet.");
    for (const [name, entries] of Map.groupBy(rows, (r) => r.by)) {
      const row = el(roleBox, "div.rating");
      const title = el(row, "strong", name);
      const reviewer = agents.find((a) => a.name === name);
      el(title, "small", [reviewer?.role, reviewer?.family].filter(Boolean).join(" · "));
      el(title, "small", "Latest verdict given · " + entries[0].verdict);
      gauge(row, entries[0].score);
    }
  };

  const breakdown = (body, review) => {
    const { id, revision, proof, updated, score } = review;
    taskLink(body, id);
    el(body, "p.sub", stamp(updated));
    el(body, "p", proof);
    el(body, "p.grey", revision);
    const checks = (history.get(id) ?? []).filter(
      ({ input }) => input[0] === "check" && input[2] === revision,
    );
    for (const { input, updated: time } of checks) {
      const [, , , result, report] = input;
      el(body, "p", "Check · " + stamp(time) + " · " + result + " · " + report);
    }
    if (score !== undefined) el(body, "p.grey", String(max - score) + " points below the maximum");
  };
  const change = ({ score, prior }) => {
    if (prior === undefined || score === undefined) return "";
    const delta = score - prior;
    return (
      "Previous score by this reviewer · " +
      prior +
      " → " +
      score +
      " (" +
      (delta > 0 ? "+" : "") +
      delta +
      ")"
    );
  };
  const entry = (parent, review) => {
    const row = el(parent, "div.entry");
    const { title, by, score, verdict, current, updated } = review;
    const details = el(row, "details");
    const summary = el(details, "summary.score");
    const name = el(summary, "span.repo", title);
    el(name, "small", by + " · " + verdict);
    gauge(summary, score);
    const when = stamp(updated);
    el(summary, "span.seen", when);
    if (!current) el(summary, "span.back", "Superseded revision");
    const trend = change(review);
    if (trend) el(summary, "span.build", trend);
    breakdown(el(details, "div.kids"), review);
    noteButton(row, "Review of " + review.id + " by " + by + " · " + updated);
  };

  const metrics = (parent, rows) => {
    const strip = el(parent, "div.kpi-strip");
    const thresholds = [
      ["ok", "950 and above"],
      ["warn", "900–949"],
      ["red", "Below 900"],
      ["muted", "Unscored"],
    ];
    for (const [level, label] of thresholds) {
      const tile = el(strip, "div.kpi-tile");
      el(tile, "b." + level, rows.filter((row) => tone(row.score) === level).length);
      el(tile, "span", label);
    }
    const audit = el(parent, "details.audit");
    audit.id = "audit-summary";
    el(audit, "summary", "Benchmark and review scope");
    el(
      audit,
      "p.sub",
      rows.filter((row) => row.verdict === "fix").length +
        " change requests · " +
        rows.filter((row) => !row.current).length +
        " reviews on older revisions",
    );
    el(
      audit,
      "p.grey",
      "The marker shows the example benchmark of 950. The recorded verdict and required checks decide whether to release. Each row is one independent review.",
    );
  };
  const date = split(root, ["Review date", [["", "All dates"], ...days.map((d) => [d, d])]], () =>
    draw(),
  );
  const order = split(
    root,
    [
      "Sort by",
      [
        ["recent", "Newest first"],
        ["highest", "Highest score"],
        ["lowest", "Lowest score"],
      ],
    ],
    () => draw(),
  );
  const list = el(root, "div");
  function draw() {
    list.replaceChildren();
    const selected = reviews.filter((r) => !date.value || day(r.updated) === date.value);
    roles(selected);
    el(list, "h2", "Review scores");
    if (!selected.length) {
      el(list, "p.box", "Submit a revision and collect its reviews to see scores here.");
      return;
    }
    metrics(list, selected);
    const visible =
      order.value === "recent" ? selected : selected.toSorted((a, b) => compare(a.score, b.score));
    const table = el(list, "div.table");
    for (const review of visible) entry(table, review);
  }
  function compare(a, b) {
    if (a === undefined || b === undefined)
      return Number(a === undefined) - Number(b === undefined);
    return order.value === "highest" ? b - a : a - b;
  }
  draw();
}
