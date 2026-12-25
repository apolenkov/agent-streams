// The steps of the one show, in order: from a word of the owner to the finished thing, then what keeps it going.
// at: block; via: arrow the ball takes; also: blocks lit together; tone: bad or good; errands: helpers get and
// return small tasks; by: who does it, if not the block; says: who and what for the feed; state: the badge of the
// block on this step and later.
{
  const WORKS = "working";
  const DONE = "done";
  const CHIEF = "Lead";
  const DISPATCHER = "Dispatcher";
  const REVIEW = "Review";
  /**
   * One step from its parts, in order: at, via, title, note, says, state.
   * Without a state the badge is the usual one, null is no badge.
   * @param {string} at
   * @param {string | undefined} via
   * @param {string} title
   * @param {string} note
   * @param {[string, string]} says
   * @param {[string, string] | null} [state]
   * @returns {Step}
   */
  const step = (at, via, title, note, says, state = [WORKS, DONE]) => ({
    at,
    via,
    title,
    note,
    says,
    state: state ?? undefined,
  });
  globalThis.STORY.steps = [
    step(
      "you",
      undefined,
      "You say an idea",
      "in chat, right in the topic window, or from a phone; typos are fine",
      ["You", "“Build me a new page”"],
      null,
    ),
    step(
      "phone",
      "you-phone",
      "From a phone: status answers come at once",
      "the job goes to the Dispatcher; Mac asleep or no network — the phone stays quiet",
      ["Phone → Dispatcher", "new job"],
      null,
    ),
    step(
      "dis",
      "phone-dis",
      "The Dispatcher decides: which window, when, and what model",
      "your words reach the window without retelling; the Dispatcher itself writes no code",
      [DISPATCHER, "window “Topic B”, due today"],
    ),
    step(
      "list",
      "dis-list",
      "Your words land in the log word for word",
      "we check the log: not one request was lost",
      ["Word log", "recorded with the hour"],
    ),
    step(
      "list",
      undefined,
      "The idea becomes a task card with a due date",
      "found something along the way: a line in the same card",
      ["Task list", "card created"],
    ),
    step(
      "plan",
      "list-plan",
      "Plan: the goal, how we check it, the due date",
      "a new screen we first show you as a picture",
      ["Plan", "goal, check, picture"],
    ),
    {
      ...step(
        "opus",
        "plan-opus",
        "The Lead splits the work and hands it out",
        "important topics: Opus and Sonnet write, the rest — a low-cost worker",
        [CHIEF, "handed out the tasks"],
      ),
      errands: true,
      also: ["ultra", "oc"],
    },
    {
      ...step(
        "work",
        "opus-work",
        "Whoever got the work writes it, another accepts it",
        "first everything planned, then the checks: the long one only once",
        [CHIEF, "accepted the parts, sending for checks"],
      ),
      errands: true,
    },
    step(
      "fast",
      "work-fast",
      "Fast tests and the look on a phone",
      "small mistakes get caught here, while it is cheap",
      ["Fast tests", "passed"],
    ),
    step(
      "acc",
      "fast-acc",
      "Another agent accepts it, not the author",
      "before you see the page, Sonnet tries it as a first-time user",
      ["Acceptance", "accepted, sending to review"],
    ),
    {
      ...step(
        "rev",
        "acc-rev",
        "Two reviews: one found a mistake",
        "Opus that did not write it, and a model from another vendor: both are needed",
        [REVIEW, "1 mistake, waiting till 14:00"],
        ["error", "waiting"],
      ),
      tone: "bad",
      soon: true,
    },
    {
      ...step(
        "work",
        "rev-work",
        "The author answers “read” and fixes",
        "the checks run all over again",
        ["Author → Review", "READ: fixing it"],
        ["fixing", DONE],
      ),
      tone: "bad",
      soon: true,
    },
    {
      ...step(
        "rev",
        "work-fast fast-acc acc-rev",
        "Review again: both passed",
        "a score out of 1000, below 950 we do not let through",
        [REVIEW, "PASSED, 960 out of 1000"],
        ["passed", DONE],
      ),
      tone: "good",
    },
    step(
      "full",
      "rev-full",
      "All tests: only after the fast ones are green",
      "low-priority topics: once in the evening, all finished work at once",
      ["Full tests", "green"],
    ),
    step(
      "pub",
      "full-pub",
      "Merge: only the home window merges",
      "the program lets nothing through without “passed” from review and green tests",
      ["Merge", "merged"],
    ),
    step(
      "pub",
      undefined,
      "Publishing: we walk the page the way you would",
      "your “yes”: first publish, letters to people, money, access, anything irreversible",
      ["Publishing", "the page opens"],
    ),
    step("clean", "pub-clean", "We clean up after ourselves", "card archived, branch and tabs closed", [
      "Cleanup",
      "nothing left behind",
    ]),
    {
      ...step(
        "you",
        "clean-you",
        "Done: you get the link and what to look at",
        "when we need you — one request in a single “FROM YOU” box",
        ["Window → You", "done, here is the link"],
        null,
      ),
      tone: "good",
    },
    step(
      "clock",
      undefined,
      "Retro every hour",
      "sessions, work, plan, corrections",
      ["Scheduler", "time to go: sessions, work, plan"],
      ["wakes", DONE],
    ),
    {
      ...step(
        "themes",
        "clock-themes",
        "Every minute it checks the windows and the workers",
        "it trusts the last line of an answer, not the window icon",
        ["Scheduler", "all windows are moving"],
        null,
      ),
      by: "program",
    },
    {
      ...step(
        "dis",
        "all-dis",
        "The status doesn't match reality: red, and the Dispatcher wakes",
        "the dashboard refreshes every 5 minutes",
        ["Scheduler → Dispatcher", "this card has no due date"],
        ["error", DONE],
      ),
      by: "program",
      tone: "bad",
    },
    step(
      "dis",
      undefined,
      "Trouble: the limit ran out or the context compacted",
      "the next in line takes the role; the window re-reads its reminder",
      [DISPATCHER, "taking the next one, sending a reminder"],
      ["swapping", DONE],
    ),
    step(
      "ret",
      "dis-ret",
      "Your remark is logged word for word, retro hunts the cause",
      "the deep review at 02:35, 08:35, 14:35 and 20:30 MSK",
      ["Retro", "one fix, handing it to the Mechanic"],
    ),
    step("mech", "ret-mech", "The Mechanic changes a rule", "a new one only in place of an old one", [
      "Mechanic",
      "sending to review",
    ]),
    {
      ...step(
        "all",
        "mech-rr rr-all",
        "A second opinion accepts it, the rule reaches every window",
        "at the next retro we measure: it helped, or we drop it",
        ["Rule review", "accepted"],
        null,
      ),
      also: ["rr"],
    },
    step(
      "goal",
      undefined,
      "Night: every window works toward its own goal",
      "long measurements run; after 02:15 MSK we schedule no full checks",
      ["Windows", "working at night, the Dispatcher decides"],
    ),
    {
      ...step(
        "you",
        "dis-you",
        "Morning and evening you get a digest",
        "at 09:20 and 20:30 MSK: what closed, what started, what we need from you",
        ["Dispatcher → You", "closed 6, started 4"],
        null,
      ),
      tone: "good",
    },
  ];
}
