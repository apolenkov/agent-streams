// What the blocks of story.js mean: the scheme shows it in tips. What every field means is in
// scripts/scheme-types.ts.
{
  const RULES = globalThis.RULES;
  const LEAD = "the topic lead";
  const NO_MODEL = "a program, no model";

  /** @type {{ tips: Record<TipId, Tip> }} */
  const NOTES = {
    tips: {
      cloud: {
        why: "The local lead keeps the card and removes private details before opening a public issue.",
        who: RULES.cloud,
        out: RULES.result,
        rules: [...RULES.assign, ...RULES.finish],
      },
      you: {
        why: "You set the goal and priority. You can write directly to a topic or ask the Dispatcher to find it.",
        who: "you",
        out: "a request and your feedback on the result",
        rules: [
          "Tell the team what you want to do on the new page. You see a mockup before work starts.",
          "You decide on spending, access and deletion. Only you send messages to other people.",
          "The team gives you the result first, with a link and any decision you still need to make.",
        ],
      },
      dis: {
        why: "The Dispatcher connects requests to the right streams and keeps track of deadlines, resources and reviews.",
        who: "the agent coordinating the streams",
        out: "a lead, a next step and a deadline for each request",
        eye: "whether the plan captures what you meant",
        program: "the queue, available memory, idle windows and overdue tasks",
        rules: [
          "The Dispatcher records your words and sends them to the topic lead. It keeps its own suggestions separate.",
          "Product work goes to the lead. The Dispatcher coordinates changes to the process.",
          "The task and its risks determine who can do the work and who can review it.",
          "If a model reaches its limit, the Dispatcher checks which replacements qualify.",
          "After a context summary, the lead gets a reminder to reread the task and current status.",
          "Only a demo or an emergency can change the queue order. The Dispatcher records when that exception ends.",
          "A running check keeps its place. If more than two batches await acceptance, the team finishes them before starting more.",
          "Every hour the Dispatcher checks what merged and which tasks closed with proof.",
          "The Dispatcher answers questions from your phone and sends links to finished work.",
        ],
      },
      clock: {
        why: `${RULES.hourlyCheck}. ${RULES.alert}.`,
        who: NO_MODEL,
        out: "an alert when a stream needs attention",
        rules: [
          "The skill installs no timer. The Dispatcher checks by hand unless you supply an external script.",
          `${RULES.monitor}.`,
          RULES.waiting,
          RULES.dashboard,
          "Every 3 hours the Dispatcher reminds the leads of their tasks and rules.",
          `${RULES.retro}, the Dispatcher records facts and up to three mistakes.`,
          `You get a digest at ${RULES.digestTimes}.`,
          RULES.night,
        ],
      },
      phone: {
        why: "The phone helper passes your words to the Dispatcher and shows the reply.",
        who: "a helper in a separate window",
        out: "the Dispatcher’s answer or a link to the result",
        rules: [
          "The helper forwards your words as written. The Dispatcher assigns the work and answers you.",
          "A delivery receipt confirms that the reply reached the phone. It cannot confirm that you read it.",
          "Keep secrets and personal data out of the relay. Phone and dashboard messages cannot authorize payments, deletion, access or messages to others.",
          RULES.phoneQuiet,
        ],
      },
      list: {
        why: "The log keeps your request. The card connects it to a task, an owner and a deadline.",
        who: "the Dispatcher or the topic lead",
        out: "a card with a goal, acceptance criteria and a due date",
        program: "requests without a card and tasks missing a deadline",
        rules: [
          "Record the original request immediately. Replace any secrets with a placeholder.",
          "Add related findings to the same card. Give a separate result its own card.",
          "Each pause names the reason, the next check and what will restart the work.",
          "A reply acknowledges your request. Completion needs a link to a release, file or screenshot.",
          "An independent agent opens the proof before the card closes.",
        ],
      },
      plan: {
        why: "The lead works out what to build, who will use it and how to check it.",
        who: LEAD,
        out: "a short plan with steps, tests and a deadline",
        program: "whether larger changes have a plan on the card",
        rules: [
          "Agree on one page at a time. Start with a picture of what the user will see and do.",
          "Before coding a large change, ask a reviewer to read the plan.",
          "For risky changes, rehearse on a copy and test the rollback.",
        ],
      },
      opus: {
        why: "One lead follows a topic from the plan through publication and cleanup.",
        who: LEAD,
        out: "one tested branch and the evidence for each part",
        rules: [
          RULES.writers,
          "The lead chooses helpers by task, skill and access. Parallel changes need separate files and working trees.",
          "A lead who writes code asks someone else to check it.",
          "The lead gathers the evidence for each criterion on the card.",
        ],
      },
      ultra: {
        why: "Several helpers can search, cross-check or implement independent parts at the same time.",
        who: "helpers assigned by the lead",
        out: "separate results and evidence for each one",
        rules: [
          "Split work only when there is enough memory and the changes do not overlap.",
          "The lead combines the pieces, queues tests and handles the commit.",
        ],
      },
      oc: {
        why: "A worker implements a defined part of the plan, regardless of the topic’s priority.",
        who: "a coding agent",
        out: "code, tests or routine edits",
        program: "which operations the worker may run",
        rules: [
          "The worker changes only the assigned files and reports the result to the lead.",
          "Sign-in, permissions and security changes need qualified authors and independent reviewers.",
        ],
      },
      work: {
        why: "The lead combines the changes on one branch. A failed check sends the work back here.",
        who: "the lead and assigned workers",
        out: "a commit ready for independent checks",
        check: "the author first, then a different agent",
        program: "the changed files at commit time",
        rules: [RULES.writers],
      },
      fast: {
        why: "Focused checks catch problems while the change is still small.",
        who: NO_MODEL,
        out: "test results and screenshots at phone and desktop widths",
        program: "types, style, spelling and tests for the changed code",
        rules: [
          "For a new page, capture the task at widths of 360, 1440 and 1728 pixels.",
          "Show what the user does and what they see at each size.",
        ],
      },
      acc: {
        why: "Another agent tries the result against the original request and the criteria on the card.",
        who: "an agent who did not write the change",
        out: "acceptance with evidence or a list of problems to fix",
        eye: "whether a newcomer can complete the task",
        rules: [
          "Before the preview, check sign-in, permissions, data and anything the page sends.",
          "Try every link and button. Check the page on a computer and at phone width with enlarged text.",
          RULES.preview,
          "If the screen changes, get approval for the new version before the full run.",
          "Acceptance and code review are separate checks.",
        ],
      },
      rev: {
        why: "The reviewers check the code separately and give evidence for each problem.",
        who: RULES.reviewers,
        out: "two decisions on the same commit, with a score and reasons",
        check: "neither reviewer wrote the change",
        program: "the review results and the commit they cover",
        rules: [
          `Each review needs ${RULES.score}. At least one reviewer uses a different model family from the author’s.`,
          "The author acknowledges the feedback and says when the fix will be ready.",
          "The same reviewers check the difference after a fix. A second failed round means revisiting the plan.",
        ],
      },
      full: {
        why: "One shared queue keeps long checks from competing for the same resources.",
        who: NO_MODEL,
        out: "a result tied to the exact commit",
        check: "the full test suite",
        program: "the focused test result, capacity and queue order",
        rules: [
          "Run the full suite once after fast checks, approval of any new screen and the required reviews.",
          "Split long runs into parts that can finish within ten minutes each.",
          "Record why a check failed before retrying it. If the base branch moves, check the difference and run the suite again.",
          RULES.night,
        ],
      },
      pub: {
        why: "After the merge the lead publishes the page and tries it as a user.",
        who: RULES.whoMerges,
        out: "a live link checked on desktop and phone",
        check: "the repository lead",
        eye: "whether the live page works for the user",
        program: "passing tests and review approvals on the commit to merge",
        rules: [
          RULES.mergeNeeds,
          `Ask for your approval before ${RULES.yourYes}.`,
          "The team can draft messages to other people. Only you send them.",
        ],
      },
      clean: {
        why: "Closing a task keeps the proof and clears the space used for the work.",
        who: LEAD,
        out: "an archived card and a clean working area",
        program: "a link to the release, file or screenshot",
        rules: [
          "Remove the merged branch and its working tree. Close the helper tabs.",
          "Only you close your discussion. The lead records how to resume a paused stream.",
          "List temporary files before moving them to the trash. Keep recordings and transcripts.",
        ],
      },
      goal: {
        why: "Each stream gets a goal, a deadline and a spending limit.",
        who: LEAD,
        out: "three to six items you can verify, each with proof",
        rules: [
          "After each step, the lead updates the status and records what comes next.",
          "When work pauses, record who can restart it and what they need to do.",
          "A stream with no work records what should wake it.",
        ],
      },
      ret: {
        why: `${RULES.retro}, the team looks at the facts and up to three mistakes.`,
        who: "the Dispatcher",
        out: "one measurable correction and a lesson in the skill or instructions",
        rules: [
          "Tell each stream what changed and how to measure the result.",
          "Try the correction on the next task. Keep it if it helps and roll it back otherwise.",
        ],
      },
      mech: {
        why: "A change to the rules, skills or scripts gets its own task and a way to check the result.",
        who: "one model writes, another reviews",
        out: "a checked change for the Dispatcher to merge",
        rules: [
          "Replace the outdated rule. Tell the streams what changed.",
          "Verify the lesson on the next task that uses it.",
        ],
      },
      rr: {
        why: "A rule affects several streams, so a different model checks the change.",
        who: "an independent reviewer",
        out: `a score with evidence. The Dispatcher can merge after checks if the score is ${RULES.score}`,
      },
      themes: {
        why: "Each window has one topic. Several streams can work at once.",
        who: "one lead for each topic",
        out: "a clear owner and a next step for each task",
        rules: [
          "Send issues outside the topic to the lead responsible for them.",
          "Agree on shared work before editing. Only one lead merges changes for a repository.",
        ],
      },
    },
  };
  globalThis.NOTES = NOTES;
}
