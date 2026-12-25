// The signs of the scheme: who does the work of a block, in form, color and words.
{
  const INK = globalThis.COLORS.ink;
  const BLUE = globalThis.COLORS.blue;
  const VIOLET = globalThis.COLORS.violet;
  const OCHRE = globalThis.COLORS.ochre;
  const WHITE = globalThis.COLORS.white;
  // A sign of every kind of harness: the form differs as well as the color.
  const thick = { fill: "none", stroke: WHITE, "stroke-width": "3" };
  /** @type {Record<Harness, SignPath[]>} */
  const SIGNS = {
    main: [
      { d: "M16 1a15 15 0 1 0 .1 0z", fill: INK },
      { d: "M16 6l3 6.5 7 .8-5.2 4.8 1.4 7-6.2-3.5-6.2 3.5 1.4-7L6 13.3l7-.8z", fill: WHITE },
    ],
    second: [
      { d: "M16 0l16 16-16 16L0 16z", fill: VIOLET },
      { d: "M7 16q9-10 18 0-9 10-18 0z", fill: WHITE },
      { d: "M16 13a3 3 0 1 0 .1 0z", fill: VIOLET },
    ],
    helper: [
      { d: "M9 2h14l8 14-8 14H9L1 16z", fill: OCHRE },
      { d: "M10 11h12M10 16h12M10 21h12", ...thick },
    ],
    program: [
      { d: "M7 2h18a5 5 0 0 1 5 5v18a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z", fill: BLUE },
      { d: "M9 16l5 6 10-12", ...thick },
    ],
  };
  /** @type {Record<Harness, string>} */
  const HARNESSES = {
    main: "main agent",
    second: "second opinion",
    helper: "low-cost worker",
    program: "program, no AI",
  };
  globalThis.LOOKS = { SIGNS, HARNESSES, INK };
}
