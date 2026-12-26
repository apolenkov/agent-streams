// The words that several files say: a rule, an hour or a role that the drawing, the steps, the tips and
// the list of changes repeat stands here once.
{
  const VENDOR = "a model from another vendor";
  const LAST_LINE = "the last line of an answer";
  const EVENING = "once in the evening";
  const REVIEW_TIME = "21:00 MSK";
  const RETRO_LINES = [`Daily at ${REVIEW_TIME}`, "and on request"];
  const DIGEST = { morning: "10:20", evening: "20:20" };
  /** @type {Rules} */
  const RULES = {
    cloud: "Cloud agent",
    issue: "issue + label",
    result: "version or patch",
    statuses: "ready → wip → review",
    merger: "Only the designated agent for each repository merges into main.",
    vendor: VENDOR,
    reviewers: `Opus that did not write it, and ${VENDOR}`,
    writers: "Opus and Sonnet write, the rest — a low-cost worker",
    score: "a score out of 1000",
    mergeNeeds: "without “passed” from review and green tests",
    whoMerges: "only the home window merges",
    yourYes: "first publish, letters to people, money, access",
    lastLine: LAST_LINE,
    lastLineOnly: `${LAST_LINE}, not the window icon`,
    phoneQuiet: "Mac asleep or no network — the phone stays quiet",
    ownGoal: "window works toward its own goal",
    evening: EVENING,
    eveningTests: `${EVENING}, all finished work at once`,
    hourlyCheck: "An optional script checks each stream hourly without a model",
    alert: "It alerts the Dispatcher only if work deviates from the plan",
    reviewTime: REVIEW_TIME,
    retroLines: RETRO_LINES,
    retro: RETRO_LINES.join(" "),
    digest: DIGEST,
    digestTimes: `${DIGEST.morning} and ${DIGEST.evening} MSK`,
    noFullChecks: "02:15 MSK we schedule no full checks",
  };
  globalThis.RULES = RULES;
}
