// The words that several files say: a rule, an hour or a role that the drawing, the steps, the tips and
// the list of changes repeat stands here once.
{
  const VENDOR = "a model from another vendor";
  const LAST_LINE = "the last line of an answer";
  const EVENING = "once in the evening";
  const REVIEW_TIME = "21:00 MSK";
  const RETRO_LINES = ["Once daily", REVIEW_TIME];
  const DIGEST = { morning: "10:20", evening: "20:20" };
  /** @type {Rules} */
  const RULES = {
    cloud: "Cloud agent",
    issue: "issue + label",
    result: "commit or patch",
    assign: [
      "The lead on this computer records the owner's request, goal, conditions and deadline on the card.",
      "For selected work, the lead writes a spec if behavior changes and opens a labeled issue for one assignee in one repository.",
      "The cloud agent takes only issues with its label, writes code and tracks ready → wip → review.",
      "If checks cannot run or another lead owns the repository, the cloud agent attaches a patch to the issue, sets review and opens no branch.",
    ],
    finish: [
      "The lead on this computer applies and tests each patch.",
      "Each repository has one lead. For product work, the cloud agent merges in repositories it leads. The lead on this computer merges other product work, including patches.",
      "Every product merge, including a patch, requires the usual independent acceptance, two reviews and passing checks.",
      "For rules, skills and scripts, one model writes, another reviews, and the Dispatcher merges after passing checks.",
      "After merge, the cloud agent closes the issue with the release, file or frame link and commit number.",
      "The lead on this computer ticks the condition and closes the card when all conditions pass and the proof link is checked.",
    ],
    vendor: VENDOR,
    reviewers: `Opus that did not write it, and ${VENDOR}`,
    writers: "Opus and Sonnet write, the rest — a low-cost worker",
    score: "a score out of 1000",
    mergeNeeds: "without “passed” from review and green tests",
    whoMerges: "only the repository’s lead session merges product work",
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
    retro: `Once daily at ${REVIEW_TIME}`,
    digest: DIGEST,
    digestTimes: `${DIGEST.morning} and ${DIGEST.evening} MSK`,
    noFullChecks: "02:15 MSK we schedule no full checks",
  };
  globalThis.RULES = RULES;
}
