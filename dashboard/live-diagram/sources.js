// Each node carries a title, role, explanation, count, detail rows and tone.
// A handoff record proves a queue transition, not a live connection to a remote agent.
{
  const item = (labels, rows, tone = "go") => [
    ...labels,
    String(rows.length),
    rows,
    rows.length ? tone : "standby",
  ];

  const describe = (task) => [task.id, task.title, task.assignee].filter(Boolean).join(" · ");
  const teamRows = ({ agents, tasks }) =>
    agents.map(({ role, name, family }) => {
      const open = tasks.filter((task) => task.assignee === name && task.phase !== "done");
      const approvals = tasks.filter((task) => task.approvals.includes(name));
      const status = role === "worker" ? open.length + " open" : approvals.length + " approvals";
      return [role, name, family, status];
    });

  const roles = (rows) => ({
    name: "Team",
    items: [
      item(
        [
          "Workers",
          "Assignment",
          "Workers claim tasks from the queue. Held tasks cannot be claimed.",
        ],
        rows.filter(([role]) => role === "worker").map((row) => row.slice(1).join(" · ")),
      ),
      item(
        [
          "Reviewers",
          "Independent review",
          "Only reviewers outside every author family can approve a revision.",
        ],
        rows.filter(([role]) => role === "reviewer").map((row) => row.slice(1).join(" · ")),
      ),
    ],
  });

  const queue = (tasks) => ({
    name: "Queue",
    items: [
      item(
        [
          "Available",
          "Ready to claim",
          "The oldest available task is next unless a worker requests a specific task.",
        ],
        tasks.filter((t) => t.phase === "queued" && !t.hold).map(describe),
      ),
      item(
        ["In progress", "Worker", "The worker is responsible for the next candidate."],
        tasks.filter((t) => t.phase === "active" && !t.hold).map(describe),
      ),
      item(
        ["On hold", "Resume condition", "Work stays paused until the recorded condition is met."],
        tasks.filter((t) => t.hold).map((t) => describe(t) + " · " + t.hold),
        "warn",
      ),
    ],
  });

  const decisions = (tasks) => ({
    name: "Decisions",
    items: [
      item(
        [
          "In review",
          "Reviewer",
          "Check the current revision, its evidence and the remaining approvals.",
        ],
        tasks.filter((t) => t.phase === "review" && !t.hold).map(describe),
      ),
      item(
        ["Changes requested", "Worker", "Submit a new revision after addressing the finding."],
        tasks
          .filter((t) => t.phase === "changes" && !t.hold)
          .map((t) => describe(t) + " · " + t.evidence),
        "warn",
      ),
      item(
        [
          "Verified",
          "Release operator",
          "The checks and reviews passed. Confirm delivery and cleanup before closing.",
        ],
        tasks.filter((t) => t.phase === "verified" && !t.hold).map(describe),
      ),
    ],
  });

  const evidence = ({ tasks, reviews }) => {
    const submitted = tasks.filter((t) => t.revision);
    return {
      name: "Version and checks",
      items: [
        item(
          ["Revision", "Base, head and tree", "Changes invalidate earlier checks and approvals."],
          submitted.map((t) => describe(t) + " · " + t.revision),
        ),
        item(
          ["Passing checks", "Evidence", "Check results belong to the submitted revision."],
          tasks.filter((t) => t.check).map((t) => describe(t) + " · " + t.check),
        ),
        item(
          [
            "Approved tasks",
            "Independent families",
            "Required families per revision: " + reviews + ". Only current approvals count.",
          ],
          submitted
            .filter((t) => t.approvals.length >= reviews)
            .map((t) => describe(t) + " · " + t.approvals.join(", ")),
        ),
      ],
    };
  };

  const delivery = (tasks) => ({
    name: "Delivery",
    items: [
      item(
        [
          "Closed tasks",
          "Verified delivery",
          "The reviewer recorded delivery and cleanup evidence.",
        ],
        tasks.filter((t) => t.phase === "done").map((t) => describe(t) + " · " + t.evidence),
      ),
    ],
  });

  const path = [
    [
      "take",
      "Assignment",
      "Scope and recipient",
      "Share only authorized material. A claim does not prove a remote connection.",
    ],
    [
      "submit",
      "Submission",
      "Candidate returned",
      "Check the candidate locally, including all contributing authors.",
    ],
    [
      "review",
      "Assessment",
      "Review decision",
      "A finding returns the task to the worker. Each revision requires fresh evidence.",
    ],
    [
      "finish",
      "Delivery",
      "Confirmation",
      "Check delivery and cleanup. A response alone does not close the task.",
    ],
  ];

  const handoffs = (events) => ({
    name: "Handoff history",
    items: path.map(([action, ...labels]) =>
      item(
        labels,
        events.filter((e) => e.input[0] === action).map((e) => e.id + " · " + e.updated),
      ),
    ),
  });

  globalThis.factorySections = (snapshot) => {
    if (
      !snapshot ||
      !Array.isArray(snapshot.agents) ||
      !Array.isArray(snapshot.tasks) ||
      !Array.isArray(snapshot.events)
    )
      return undefined;
    const rows = teamRows(snapshot);
    return {
      rows,
      layers: {
        flow: [roles(rows), queue(snapshot.tasks), decisions(snapshot.tasks)],
        data: [evidence(snapshot), delivery(snapshot.tasks)],
        dot: [handoffs(snapshot.events)],
      },
    };
  };
}
