// The contract of the scheme page in one place: what the data files (rules.js, story.js, steps.js,
// notes.js, looks.js, updates.js) may hold, and what page.js, live-tips.js and draw.js give to the others.
// The page never loads this file: only the type check reads it, and it turns red on a misspelled or
// missing field.
//
// The page also opens from the disk, so its scripts stay plain and share globals. A data file reads
// nothing but rules.js, so below it the data files may stand in any order. live-tips.js, draw.js and play.js
// read what the scripts above them fill: scheme.test.ts checks the order of their tags in live.html.

declare global {
  /**
   * Who does the work of a block: a harness of the main agent, of another vendor, a low-cost worker,
   * or a program with no model in it.
   */
  type Harness = "main" | "second" | "helper" | "program";

  /** The blocks of the drawing: story.js draws each of them, notes.js has a tip for each. */
  type BlockId =
    | ("you" | "dis" | "clock" | "phone" | "list" | "cloud")
    | ("ultra" | "opus" | "oc" | "plan" | "work" | "fast")
    | ("acc" | "rev" | "full" | "pub" | "clean" | "goal")
    | ("ret" | "mech" | "rr");
  /** Where a step may stop: a block, every window at once or the panel of the topics. */
  type Place = BlockId | "all" | "themes";
  /** An arrow is named by the two places it joins. */
  type ArrowId = `${Place}-${Place}`;

  /** x and y in one line. */
  type PointText = `${number} ${number}`;
  /** x, y, width and height in one line. */
  type BoxText = `${number} ${number} ${number} ${number}`;

  /** One block of the drawing. */
  interface Block {
    id: BlockId;
    at: BoxText;
    title: string;
    lines: string[];
    /** The look. */
    kind?: "dark" | "main" | "program" | "goal";
    /** The harness that does it. */
    by?: Harness;
    /** One more that does it too. */
    beside?: Harness;
    /** A program stops an error here. */
    guard?: boolean;
    /** Does not work everywhere yet. */
    soon?: boolean;
    /** Which of the four checks it is. */
    check?: "1" | "2" | "3" | "4";
    /** Holds only on attention. */
    eye?: boolean;
  }

  /** The line of an arrow: the way of a task, an error, a message or an improvement. */
  type ArrowKind = "path" | "err" | "msg" | "gain";

  /** One arrow of the drawing. */
  interface Arrow {
    id: ArrowId;
    /** The SVG path. */
    d: string;
    /** The way of a task when it is not named. */
    kind?: ArrowKind;
  }

  /** One word or phrase beside an arrow. */
  interface Label {
    id?: string;
    at: PointText;
    text: string;
    /** The color of the words: an error, a message or an improvement. */
    kind?: "r" | "g" | "gain-text";
  }

  /**
   * One window of a theme on the panel. Its chip shows the stages as the show goes on;
   * the window without stages is the task on the scheme.
   */
  interface Theme {
    name: string;
    /** The priority: ink high, blue middle, slate low. */
    color: ColorName;
    stages?: string[];
  }

  /** One step of the show. */
  interface Step {
    /** Where the ball stops. */
    at: Place;
    /** The arrows the ball takes; without them it does not roll. */
    via?: ArrowId[];
    title: string;
    note: string;
    /** Who and what for the feed. */
    says: [string, string];
    /** The badge of the block on this step and later. */
    state?: [string, string];
    /** Blocks that light together. */
    also?: Place[];
    tone?: "bad" | "good";
    /** The helpers take and return small tasks. */
    errands?: boolean;
    /** Does not work everywhere yet. */
    soon?: boolean;
    /** Who does it when not the block. The cloud agent has no legend sign. */
    by?: Harness | "cloud";
  }

  /** What the picture is made of; steps.js holds the steps of the show. */
  interface Story {
    blocks: Block[];
    arrows: Arrow[];
    labels: Label[];
    windows: Theme[];
  }

  /** The colors that the data and the scripts name: variables of :root in live.css. */
  type ColorName =
    | ("ink" | "paper" | "blue" | "violet" | "ochre" | "slate")
    | ("red" | "ok" | "amber" | "brown" | "msg");

  /** The words that several data files say. */
  interface Rules {
    cloud: string;
    issue: string;
    result: string;
    assign: string[];
    finish: string[];
    vendor: string;
    reviewers: string;
    writers: string;
    score: string;
    /** What a merge does not happen without. */
    mergeNeeds: string;
    whoMerges: string;
    /** What waits for the word of the owner. */
    yourYes: string;
    /** What tells that a worker has finished. */
    lastLine: string;
    lastLineOnly: string;
    phoneQuiet: string;
    ownGoal: string;
    evening: string;
    eveningTests: string;
    hourlyCheck: string;
    alert: string;
    /** Short clock label for the daily review. */
    reviewTime: string;
    /** The two lines on the review block. */
    retroLines: string[];
    /** Full schedule, including requests. */
    retro: string;
    digest: { morning: string; evening: string };
    digestTimes: string;
    noFullChecks: string;
  }

  /** What the tip of a block says. */
  interface Tip {
    /** Why the block is there. */
    why: string;
    who: string;
    /** What comes out. */
    out: string;
    /** What a program checks here. */
    program?: string;
    /** Who checks. */
    check?: string;
    /** What no program checks. */
    eye?: string;
    /** What the owner asked for. */
    rules?: string[];
  }

  /** When the scheme last changed and what changed, in short lines. */
  interface Updates {
    at: string;
    lines: string[];
  }

  /** One path of a sign; a sign is a list of them, drawn one over the next. */
  interface SignPath {
    d: string;
    color: ColorName;
    /** The width of a line; without it the path is filled. */
    width?: string;
  }

  /** A titled box of the drawing. */
  interface Panel {
    id: "all" | "themes" | "talk";
    at: BoxText;
    title?: string;
    /** Where the title stands. */
    name?: PointText;
  }

  /** The signs of the harnesses and their names in words. */
  interface Looks {
    SIGNS: Record<Harness, SignPath[]>;
    HARNESSES: Record<Harness, string>;
  }

  /** The elements of live.html that the scripts fill. */
  type PageId =
    | ("scheme" | "wrap" | "tip" | "feed" | "later")
    | ("updates" | "updated" | "changes")
    | ("now" | "num" | "cap" | "by" | "sign" | "harness")
    | ("play" | "next" | "prev" | "speed");

  /** A block or a panel that can tell what it is for. */
  type TipId = BlockId | "themes";

  /** What page.js gives to every script below it. */
  interface PageTools {
    /** Any element of the page by its id; an error when it is missing. */
    element: (id: PageId | Place | `go-${ArrowId}`) => Element;
    /** The same for an element beside the drawing. */
    byId: (id: PageId) => HTMLElement;
    put: (parent: Element, name: string, content?: string) => HTMLElement;
    /** The value of a color for an attribute or a style. */
    paint: (color: ColorName) => string;
    clamp: (value: number, least: number, most: number) => number;
  }

  /** What live-tips.js gives to play.js. */
  interface Tips {
    wireTip: (block: { id: TipId; title: string }) => void;
  }

  /** The attributes that the drawing uses. */
  type AttributeName =
    | ("id" | "class" | "d" | "href" | "transform" | "viewBox")
    | ("x" | "y" | "width" | "height" | "cx" | "cy" | "r" | "rx" | "dy" | "refX" | "refY")
    | ("fill" | "stroke" | "stroke-width" | "opacity" | "color" | "text-anchor")
    | ("marker-end" | "markerWidth" | "markerHeight" | "markerUnits" | "orient")
    | ("dur" | "begin" | "repeatCount" | "calcMode" | "keyTimes" | "keySplines");

  /** For shape(): text goes inside the element, every other name becomes an attribute. */
  type More = Partial<Record<AttributeName | "text", string | number | undefined>>;

  /** A point of the drawing: x and y. */
  type Point = readonly [x: number, y: number];
  /** x, y, width and height. */
  type Box = readonly [x: number, y: number, width: number, height: number];

  /** An SVG element from a line such as "rect.box 10 20 30 40". */
  type Shape = (line: string, parent: Element, more?: More) => SVGElement;

  /** The chip of a window: the stages it goes through and the word that names the current one. */
  interface Chip {
    own: string[] | undefined;
    word: SVGElement;
  }

  /**
   * What draw.js hands to play.js, and only to it: the groups a step moves or fills, and the geometry
   * of the way along the arrows.
   */
  interface Drawing {
    svg: SVGSVGElement;
    wrap: HTMLElement;
    calm: boolean;
    WIDTH: number;
    PANELS: Panel[];
    stages: Chip[];
    badges: SVGElement;
    messages: SVGElement;
    errands: SVGElement;
    ball: SVGElement;
    shape: Shape;
    boxOf: (id: Place) => Box;
    middleOf: (id: Place) => Point;
    placeBall: (at: (behind: number) => Point) => void;
    wayTo: (from: Point, arrows: ArrowId[], to: Point) => Point[];
    pointAt: (way: readonly Point[], position: number) => Point;
  }

  // The shared globals of the page: every file but play.js fills one.
  var PAGE: PageTools;
  var RULES: Rules;
  var STORY: Story;
  var STEPS: Step[];
  var NOTES: { tips: Record<TipId, Tip> };
  var UPDATES: Updates | undefined;
  var LOOKS: Looks;
  var TIPS: Tips;
  var DRAW: Drawing;
}

export {};
