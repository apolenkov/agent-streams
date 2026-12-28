// The words that several files say: a rule, an hour or a role that the drawing, the steps, the tips and
// the list of changes repeat stands here once.
{
  const REVIEW_TIME = "21:02 MSK";
  const RETRO_LINES = ["On request and", "at " + REVIEW_TIME];
  const DIGEST = { morning: "10:20", evening: "20:20" };
  /** @type {Rules} */
  const RULES = {
    process: "Process",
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
      "On this computer, every product merge, including a patch, requires the usual independent acceptance, two reviews and passing checks.",
      "Only in designated repositories may the cloud agent merge routine changes after a successful full run on the exact commit. An independent reviewer checks them after the merge.",
      "Sign-in, permissions, secrets and safeguards always need review by another model family before merging. The cloud agent leaves these changes to the lead on this computer.",
      "For rules, skills and scripts, one model writes, another reviews, and the Dispatcher merges after passing checks.",
      "After merge, the cloud agent closes the issue with the release, file or frame link and commit number.",
      "The lead on this computer ticks the condition and closes the card when all conditions pass and the proof link is checked.",
    ],
    reviewers: "two independent reviewers from different model families",
    writers: "The lead can write code or assign a worker a specific part of the plan.",
    score: "at least 950 out of 1000",
    mergeNeeds: "The lead checks that the reviews and the full run cover the exact commit.",
    whoMerges: "only the repository’s lead session merges product work",
    yourYes: "first publication, spending, access and irreversible actions",
    phoneQuiet: "Replies wait while the computer is offline.",
    monitor: "A separate monitor checks for stalled work each minute",
    dashboard: "The main dashboard and the log refresh every minute.",
    waiting: "Sleeping streams and those waiting for you or a quota reset get no idle warnings.",
    preview: "You approve the preview on the test site. The Dispatcher can do this overnight.",
    night: "The Dispatcher schedules heavy checks around the night plan and available capacity.",
    hourlyCheck: "An optional script checks each stream hourly without a model",
    alert: "It alerts the Dispatcher only if work deviates from the plan",
    reviewTime: REVIEW_TIME,
    retroLines: RETRO_LINES,
    retro: `Once daily at ${REVIEW_TIME} and at the owner's request`,
    digest: DIGEST,
    digestTimes: `${DIGEST.morning} and ${DIGEST.evening} MSK`,
  };
  globalThis.RULES = RULES;
}
