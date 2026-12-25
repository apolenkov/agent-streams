// The contract of the scheme page in one place: what the data files (colors.js, story.js, steps.js,
// notes.js, looks.js, updates.js) may hold, and what the page (draw.js, play.js, live-tips.js) may ask
// of the browser. This file runs nothing and is not on the page: only `npm run types` reads it (tsc with
// checkJs and strict), and it turns red on a misspelled or missing field in any data file.
//
// The page also opens from the disk, so its scripts stay plain: the order of the script tags in
// live.html is the load order and is part of this contract:
// colors, story, steps, notes, looks, updates, live-tips, draw, play.

/**
 * Who does the work of a block: a harness of the main agent, of another vendor, a low-cost worker,
 * or a program with no model in it.
 * @typedef {"main" | "second" | "helper" | "program"} Harness
 */

/**
 * One block of the drawing. at: "x y width height". kind: the look (dark, main, program or goal).
 * by: the harness that does it, beside: one more that does it too, guard: a program stops an error
 * here, check: which of the four checks it is, eye: holds only on attention, soon: does not work
 * everywhere yet.
 * @typedef {Object} Block
 * @property {string} id
 * @property {string} at
 * @property {string} title
 * @property {string[]} lines
 * @property {string} [kind]
 * @property {Harness} [by]
 * @property {Harness} [beside]
 * @property {boolean} [guard]
 * @property {boolean} [soon]
 * @property {number} [check]
 * @property {boolean} [eye]
 */

/**
 * One arrow of the drawing: id, the SVG path, and the kind of line (path, err, msg or gain).
 * @typedef {Object} Arrow
 * @property {string} id
 * @property {string} d
 * @property {string} [kind]
 */

/**
 * One word or phrase beside an arrow.
 * @typedef {Object} Label
 * @property {string} [id]
 * @property {string} at
 * @property {string} text
 * @property {string} [kind]
 */

/**
 * One window of a theme on the panel: its name, the colour of its priority, and the stages its chip
 * shows as the show goes on (the window without stages is the task on the scheme).
 * @typedef {Object} Theme
 * @property {string} name
 * @property {string} color
 * @property {string[]} [stages]
 */

/**
 * One step of the show. at: the block the ball stops at; via: the arrows the ball takes; also: blocks
 * that light together; tone: bad or good; errands: the helpers take and return small tasks; by: who
 * does it when not the block; says: who and what for the feed; state: the badge of the block on this
 * step and later; soon: does not work everywhere yet.
 * @typedef {Object} Step
 * @property {string} at
 * @property {string} [via]
 * @property {string} title
 * @property {string} note
 * @property {[string, string]} says
 * @property {[string, string]} [state]
 * @property {string[]} [also]
 * @property {"bad" | "good"} [tone]
 * @property {boolean} [errands]
 * @property {boolean} [soon]
 * @property {Harness} [by]
 */

/**
 * Everything the page is made of: story.js fills the first four fields, steps.js fills steps.
 * @typedef {Object} Story
 * @property {Block[]} blocks
 * @property {Arrow[]} arrows
 * @property {Label[]} labels
 * @property {Theme[]} windows
 * @property {Step[]} steps
 */

/**
 * The whole palette: colors.js names them, live.css repeats the ones the CSS needs, and
 * test/scheme.test.js checks that the two agree.
 * @typedef {Object} Palette
 * @property {string} ink
 * @property {string} red
 * @property {string} green
 * @property {string} amber
 * @property {string} brown
 * @property {string} grey
 * @property {string} blue
 * @property {string} violet
 * @property {string} ochre
 * @property {string} slate
 * @property {string} white
 */

/**
 * What the tip of a block says: why it is there, who does it, what comes out; program: what a program
 * checks here; check: who checks; eye: what no program checks; rules: what the owner asked for.
 * @typedef {Object} Tip
 * @property {string} why
 * @property {string} who
 * @property {string} out
 * @property {string} [program]
 * @property {string} [check]
 * @property {string} [eye]
 * @property {string[]} [rules]
 */

/**
 * When the scheme last changed and what changed, in short lines.
 * @typedef {Object} Updates
 * @property {string} at
 * @property {string[]} lines
 */

// A sign is a list of SVG paths, drawn one over the next; a panel is a titled box of the drawing.
// Both are anonymous types on purpose: a sign goes into shape(), which takes attributes by name.
/** @typedef {{ d: string, fill?: string, stroke?: string, "stroke-width"?: string }} SignPath */
/** @typedef {{ id: string, at: string, title?: string, name?: string }} Panel */

/**
 * Attributes for shape(): text goes inside the element, every other name becomes an attribute.
 * @typedef {{ text?: string | number } & Record<string, string | number | undefined>} More
 */

/**
 * The part of the browser's DOM that these scripts use. querySelector only ever asks for the ids and
 * classes that live.html and draw.js put there, so here it gives an element, never null.
 * @typedef {Object} El
 * @property {(name: string, value: string | number) => void} setAttribute
 * @property {{ add: (name: string) => void, remove: (...names: string[]) => void,
 *   toggle: (name: string, on?: boolean) => void, contains: (name: string) => boolean }} classList
 * @property {string} textContent
 * @property {string} className
 * @property {boolean} hidden
 * @property {(...items: (El | string)[]) => void} append
 * @property {(...items: (El | string)[]) => void} replaceChildren
 * @property {(selector: string) => El | null} closest
 * @property {(type: string, listener: (event: PageEvent) => void) => void} addEventListener
 * @property {() => { left: number, top: number, bottom: number, width: number, height: number }}
 *   getBoundingClientRect
 * @property {() => number} getTotalLength
 * @property {(length: number) => { x: number, y: number }} getPointAtLength
 * @property {() => void} pauseAnimations
 * @property {() => void} unpauseAnimations
 * @property {{ baseVal: { y: number, height: number } }} viewBox
 * @property {{ color: string, setProperty: (name: string, value: string) => void }} style
 * @property {number} scrollLeft
 * @property {number} scrollWidth
 * @property {number} clientWidth
 * @property {number} offsetWidth
 * @property {number} offsetHeight
 * @property {{ by: string }} dataset
 */

/**
 * An event the page listens to: a click names its target, a key names its key.
 * @typedef {Object} PageEvent
 * @property {El} target
 * @property {string} [key]
 */

/**
 * What draw.js hands to play.js, and only to it: the groups a step moves or fills, and the geometry
 * of the way along the arrows.
 * @typedef {Object} Drawing
 * @property {El} svg
 * @property {El} wrap
 * @property {boolean} calm
 * @property {number} WIDTH
 * @property {Panel[]} PANELS
 * @property {{ own: string[] | undefined, word: El }[]} stages
 * @property {El} badges
 * @property {El} messages
 * @property {El} errands
 * @property {El} ball
 * @property {(id: string) => El} byId
 * @property {(line: string, parent: El, more?: More) => El} shape
 * @property {(id: string) => number[]} boxOf
 * @property {(id: string) => number[]} middleOf
 * @property {(at: (behind: number) => number[]) => void} placeBall
 * @property {(from: number[], arrows: string, to: number[]) => number[][]} wayTo
 * @property {(way: number[][], position: number) => number[]} pointAt
 */

// The shared globals of the page. The data files fill COLORS, STORY, NOTES, UPDATES and LOOKS;
// live-tips.js fills TIPS and draw.js fills DRAW; a script reads only what earlier files filled.

/** @type {Palette} */
var COLORS;
/** @type {Story} */
var STORY;
/** @type {{ tips: Record<string, Tip> }} */
var NOTES;
/** @type {Updates | undefined} */
var UPDATES;
/**
 * @type {{ SIGNS: Record<string, SignPath[]>,
 *   HARNESSES: Record<string, string | undefined>, INK: string }}
 */
var LOOKS;
/**
 * @type {{ wireTip: (block: { id: string, title: string }) => void,
 *   put: (parent: El, name: string, content?: string) => El }}
 */
var TIPS;
/** @type {Drawing} */
var DRAW;

// The parts of the browser the scripts touch. matchMedia and the timers are exactly what the page calls.

/**
 * @type {{ createElement: (tag: string) => El, createElementNS: (namespace: string, tag: string) => El,
 *   querySelector: (selector: string) => El, querySelectorAll: (selector: string) => El[] }}
 */
var document;
/** @type {(query: string) => { matches: boolean }} */
var matchMedia;
/** @type {{ hash: string }} */
var location;
/** @type {number} */
var innerWidth;
/** @type {number} */
var innerHeight;
/** @type {(x: number, y: number) => void} */
var scrollBy;
/**
 * @type {(type: string, listener: (event: PageEvent) => void, options?: { passive?: boolean }) => void}
 */
var addEventListener;
/** @type {(handler: () => void, ms: number) => number} */
var setTimeout;
/** @type {(id: number) => void} */
var clearTimeout;
/** @type {(callback: (time: number) => void) => number} */
var requestAnimationFrame;
/** @type {(id: number) => void} */
var cancelAnimationFrame;
/** @type {{ now: () => number }} */
var performance;
