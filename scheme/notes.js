// What the blocks of story.js mean: the scheme shows it in tips. What every field means is in
// scripts/scheme-types.ts.
{
  const RULES = globalThis.RULES;
  const SMART = "main agent, strong model";
  const SECOND = `second opinion, ${RULES.vendor}`;
  const NO_MODEL = "a program, no model";

  /** @type {{ tips: Record<TipId, Tip> }} */
  const NOTES = {
    tips: {
      cloud: {
        why: "The lead on this computer keeps the card. The cloud agent works on the issue.",
        who: RULES.cloud,
        out: RULES.result,
        rules: [...RULES.assign, ...RULES.finish],
      },
      you: {
        why: "Say the idea, look at the finished thing. You set the goal, the priority and the look of the screen.",
        who: "you",
        out: "an idea, then “like it” or “not that”",
        rules: [
          "Only you: sending to people, money, access.",
          "We answer short, in plain words, and show plans as a tree or a picture.",
          "While you are at the computer we write in chat; once you leave, to your phone.",
        ],
      },
      dis: {
        why: "The one place you write to. It hands out work and watches due dates and limits.",
        who: SMART,
        out: "a window, a due date and a model for every idea",
        eye: "no program can check your words against anything",
        program: "The Scheduler looks at windows, workers, memory and the queue every minute",
        rules: [
          "Takes care of your requests, due dates and the queue. Writes no code; merges process tasks only.",
          "Runs the process; the windows decide the content.",
          "Picks the model by how hard the work is.",
          "Limit out: takes the next in line; back: the previous one.",
          "Context compacted: sends the window its reminder.",
          "A review tab is stuck: reminds the author.",
          "In the queue the important goes first; running work is never interrupted.",
          "A window finishes: its limit goes to another.",
          "You leave: it writes to your phone, short and with a picture.",
          "After updates it restarts the windows one by one.",
        ],
      },
      clock: {
        why: `${RULES.hourlyCheck}. ${RULES.alert}.`,
        who: NO_MODEL,
        out: "an alert when a stream needs attention",
        rules: [
          "The skill installs no timer. The Dispatcher checks by hand unless you supply an external script.",
          `Every minute: windows and workers. Trusts ${RULES.lastLineOnly}.`,
          "Every 5 minutes: refresh the dashboard, the page with all topics. A mismatch with reality shows in red.",
          "Every 3 hours: remind the windows of their task and rules.",
          `${RULES.retro}, the Dispatcher records facts and up to three mistakes.`,
          `You get a digest at ${RULES.digestTimes}.`,
          `At night: long measurements, the Dispatcher decides. After ${RULES.noFullChecks}.`,
          `Every ${RULES.ownGoal} with an end hour.`,
          "Runs while the Dispatcher window is open. Missed an hour: it catches up on the next.",
        ],
      },
      phone: {
        why: "The second path of your word: the “Dispatcher · phone” window.",
        who: "a helper in its own window",
        out: "a status answer at once, the job to the Dispatcher",
        rules: [
          "The path of a word: you → helper → Dispatcher → topic window → the answer back to your phone.",
          "The helper answers status questions at once.",
          `${RULES.phoneQuiet}.`,
        ],
      },
      list: {
        why: "So that not one idea gets lost. Every window has its own project.",
        who: "the dispatcher or the window itself",
        out: "a task card: what to do, how we check it, the due date",
        program: "a sweep finds requests without work on its own",
        rules: [
          "Every card has a due date.",
          "A reply is not done; a release, file or frame link is needed.",
          "Every pause names the event that ends it.",
          "No cap on the number of cards, topics start right away.",
          "Split the big: the main part now, the rest with a later due date.",
          "Once a day we check that nothing was lost.",
        ],
      },
      plan: {
        why: "Fixing a plan is cheaper than fixing finished work.",
        who: SMART,
        out: "steps, a check, a due date by the hour; a new screen on the test stand",
        program: "something big without a plan never merges",
        rules: [
          "You give the meaning, we work out the rest.",
          "A new look is shown on the test stand one page at a time: the next one after your “yes”.",
        ],
      },
      opus: {
        why: "The lead session in the window. Splits the work, accepts the pieces, answers for the whole.",
        who: SMART,
        out: "tasks with a clear check, and the pieces it accepted",
        rules: [
          "The whole loop runs in one window: plan, work, acceptance, review.",
          "High-priority topic: Opus and Sonnet write, many helpers at once.",
          "Medium and low: a low-cost worker writes, Opus and Sonnet accept.",
        ],
      },
      ultra: {
        why: "Many workers at once, when the pieces do not get in each other's way.",
        who: "helpers of the main agent: they search and cross-check",
        out: "finished pieces and the proof behind them",
        rules: [
          "They work in pairs: one does, the other checks.",
          "We cut nothing back while the limit and memory hold.",
        ],
      },
      oc: {
        why: "Writes medium and low priority topics from the plan, saves the main agent's limit.",
        who: "a low-cost model",
        out: "code, lists, cross-checks, repetitive edits",
        program: "banned work and dangerous commands are closed to it",
        rules: ["Never touches the rules or the access."],
      },
      work: {
        why: "The pieces come together into one whole. Every mistake comes back here.",
        who: "the important — Opus and Sonnet, the rest — a low-cost worker",
        out: "one branch that is ready to check",
        check: "the author checks first",
        program: "a check on save catches the mistakes",
        rules: ["We run models with a ready program in a visible window."],
      },
      fast: {
        why: "They catch small mistakes in minutes, before the long checks.",
        who: NO_MODEL,
        out: "green checks and a screenshot from a phone",
        program: "types, style, duplicates, spelling, tests of what changed",
      },
      acc: {
        why: "The author cannot see their own mistakes. Someone who did not make it looks.",
        who: "a different agent, not the author",
        out: "“accepted” or a list of remarks",
        eye: "no program demands a separate acceptance",
        rules: [
          "Before showing you, Sonnet — which did not make the page — walks it as a newcomer:",
          "is every button clear, does nothing jump, is it visible who does it and by what hour.",
          "A remark of yours on one page gets checked, within the hour, on every similar page.",
          "On an important plan and at acceptance we call in a second opinion too.",
          "Read sign-in, permissions, data and sending before showing the screen.",
          "The owner approves the shown version on the test stand before the full run. If the screen changes, get fresh agreement.",
        ],
      },
      rev: {
        why: `Fresh eyes notice what the author missed: ${RULES.reviewers}.`,
        who: `Opus, not the author, and ${RULES.vendor}`,
        out: `${RULES.score} and the exact places`,
        check: "both “passed” are needed",
        program: "without “passed” the merge is refused",
        rules: [
          "After the fixes it looks again, in the same tab.",
          "The author answers: read, fixing, back by such-and-such an hour. A reply is not completion.",
        ],
      },
      full: {
        why: "The long full check. One queue, or the computer freezes.",
        who: NO_MODEL,
        out: "a green result on exactly what we publish",
        check: "the third is the shared check",
        program: "the queue admits one check at a time and writes its result",
        rules: [
          `High priority goes first. Low — ${RULES.eveningTests}.`,
          "One full run after fast checks, both reviews, and owner approval of any new screen, on the same changes.",
          "Retrying reds only with a reason. Long measurements at night.",
          "Over 20 minutes: only with your consent.",
        ],
      },
      pub: {
        why: "We publish it and try it like a user: sign in, open, come back.",
        who: `the window; your “yes” — ${RULES.yourYes}`,
        out: "a live link, checked on the computer and on a phone",
        check: `the fourth is the merge: ${RULES.whoMerges}`,
        eye: "no program will force opening the live page",
        program: `no merge ${RULES.mergeNeeds}`,
        rules: [
          "Only you send letters to people.",
          "At night the dispatcher decides, in the morning the digest.",
        ],
      },
      clean: {
        why: "So that branches, tabs and old cards do not pile up.",
        who: "the window that did the work",
        out: "card in the archive, leftovers gone",
        program: "a card cannot be closed without a release, file or frame link",
        rules: [
          "Leftovers go to the trash with a list. Meeting recordings stay untouched.",
          "A topic is finished: its window closes right away.",
        ],
      },
      goal: {
        why: "The “done” condition for a window. After every step a separate model checks whether it is met.",
        who: "the main agent's /goal command",
        out: "the window never drops work halfway",
        rules: [
          "Each pause names its resume event; while waiting, do the next task.",
          "A day closes no less than it starts.",
        ],
      },
      ret: {
        why: `${RULES.retro}, facts first, up to three mistakes.`,
        who: "the dispatcher",
        out: "one correction and a lesson in the skill or instructions",
        rules: [
          "Message the streams about the lesson.",
          "Check on the next task; numbers decide whether the fix helped.",
        ],
      },
      mech: {
        why: "A change to the rules, skills or scripts is a task.",
        who: "one model writes, another reviews",
        out: "a checked change for the Dispatcher to merge",
        rules: [
          "Agreed: written into the skill, it works on any computer.",
          "The whole way of working fits on one page.",
          "Our own scripts in one language, and only when needed.",
        ],
      },
      rr: {
        why: "A rule acts on every window, so the rule gets checked too.",
        who: SECOND,
        out: `“accepted” or “dropped”, ${RULES.score}; the Dispatcher merges the accepted change after checks`,
      },
      themes: {
        why: "The topic windows carry the work from plan to the end. One window, one topic.",
        who: "the lead of each window, repositories of their own",
        out: "topics never mix",
        rules: [
          "Windows are named by word and stand in priority order.",
          "Neighbors come to terms between themselves; related topics merge together.",
        ],
      },
    },
  };
  globalThis.NOTES = NOTES;
}
