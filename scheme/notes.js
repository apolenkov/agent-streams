// What the blocks of story.js mean. The scheme shows it in tips.
{
  const SMART = "main agent, strong model";
  const SECOND = "second opinion, a model from another vendor";
  const NO_MODEL = "a program, no model";

  /** @type {{ tips: Record<string, Tip> }} */
  const NOTES = {
    // why, who, out; program: what a program checks here; rules: what the owner asked for.
    tips: {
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
          "Takes care of your requests, due dates and the queue. Writes no code and merges nothing.",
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
        why: "Wakes the Dispatcher by the clock so nothing gets forgotten. Decides nothing itself.",
        who: NO_MODEL,
        out: "the “time to” signal",
        rules: [
          "Every minute: windows and workers. Trusts the last line of an answer, not the window icon.",
          "Every 5 minutes: refresh the dashboard, the page with all topics. A mismatch with reality shows in red.",
          "Retro every hour: sessions, work, plan, corrections.",
          "Every 3 hours: remind the windows of their task and rules.",
          "The deep review at 02:35, 08:35, 14:35, 20:30 MSK: no more than one fix for the Mechanic.",
          "A digest to you at 09:20 and 20:30 MSK.",
          "At night: long measurements, the Dispatcher decides. After 02:15 MSK we schedule no full checks.",
          "Every window works toward its own goal with an end hour.",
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
          "Mac asleep or no network — the phone stays quiet.",
        ],
      },
      list: {
        why: "So that not one idea gets lost. Every window has its own project.",
        who: "the dispatcher or the window itself",
        out: "a task card: what to do, how we check it, the due date",
        program: "a sweep finds requests without work on its own",
        rules: [
          "Every card has a due date.",
          "No cap on the number of cards, topics start right away.",
          "Split the big: the main part now, the rest with a later due date.",
          "Once a day we check that nothing was lost.",
        ],
      },
      plan: {
        why: "Fixing a plan is cheaper than fixing finished work.",
        who: SMART,
        out: "steps, a check, a due date by the hour; a picture for a new screen",
        program: "something big without a plan never merges",
        rules: [
          "You give the meaning, we work out the rest.",
          "A new look is made one page at a time: the next one after your “yes”.",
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
          "A new look opens on your screen.",
        ],
      },
      rev: {
        why: "Fresh eyes notice what the author missed: Opus that did not write it, and a model from another vendor.",
        who: "Opus, not the author, and a model from another vendor",
        out: "a score out of 1000 and the exact places",
        check: "both “passed” are needed",
        program: "without “passed” the merge is refused",
        rules: [
          "After the fixes it looks again, in the same tab.",
          "The author always answers: read, fixing, back by such-and-such an hour.",
        ],
      },
      full: {
        why: "The long full check. One queue, or the computer freezes.",
        who: NO_MODEL,
        out: "a green result on exactly what we publish",
        check: "the third is the shared check",
        program: "the queue admits one check at a time and writes its result",
        rules: [
          "High priority goes first. Low — once in the evening, all finished work at once.",
          "Into the queue only after green fast checks on the same set of changes.",
          "Retrying reds only with a reason. Long measurements at night.",
          "Over 20 minutes: only with your consent.",
        ],
      },
      pub: {
        why: "We publish it and try it like a user: sign in, open, come back.",
        who: "the window; your “yes” — first publish, letters to people, money, access",
        out: "a live link, checked on the computer and on a phone",
        check: "the fourth is the merge: only the home window merges",
        eye: "no program will force opening the live page",
        program: "no merge without “passed” from review and green tests",
        rules: [
          "Only you send letters to people.",
          "At night the dispatcher decides, in the morning the digest.",
        ],
      },
      clean: {
        why: "So that branches, tabs and old cards do not pile up.",
        who: "the window that did the work",
        out: "card in the archive, leftovers gone",
        program: "a card cannot be closed without proof",
        rules: [
          "Leftovers go to the trash with a list. Meeting recordings stay untouched.",
          "A topic is finished: its window closes right away.",
        ],
      },
      goal: {
        why: "The “done” condition for a window. After every step a separate model checks whether it is met.",
        who: "the main agent's /goal command",
        out: "the window never drops work halfway",
        rules: ["While one thing waits, it does the next.", "A day closes no less than it starts."],
      },
      ret: {
        why: "Every hour, in detail every six hours, and after any failure: we look at where we went wrong and what you did not like.",
        who: "the dispatcher",
        out: "one or two causes, no more",
        rules: ["Numbers decide whether the fix helped."],
      },
      mech: {
        why: "The Mechanic answers for the rules, the skills and the Mac's network. Takes no one else's topics.",
        who: "the main agent, a window of its own",
        out: "a new rule in place of the old one",
        rules: [
          "Agreed: written into the skill, it works on any computer.",
          "The whole way of working fits on one page.",
          "Our own scripts in one language, and only when needed.",
        ],
      },
      rr: {
        why: "A rule acts on every window, so the rule gets checked too.",
        who: SECOND,
        out: "“accepted” or “dropped”, a score out of 1000",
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
