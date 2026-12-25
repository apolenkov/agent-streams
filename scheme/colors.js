// The whole palette of the page in one place: every other file takes colours from here.
// The CSS cannot read a script, so live.css repeats these values in :root by hand,
// and scheme.test.js checks that the two agree.
globalThis.COLORS = {
  ink: "#233645", // text, and the high-priority themes
  red: "#d6102a", // errors
  green: "#2e7d5b", // done
  amber: "#e0a100", // the ball and the small helpers on the way
  brown: "#8a5a00", // waiting
  grey: "#8496a1", // the arrows of messages
  blue: "#2f6f9f", // the middle-priority themes, the program sign
  violet: "#6b4fa0", // the second opinion sign
  ochre: "#a85f00", // the helper sign
  slate: "#75858f", // the low-priority themes
  white: "#fff",
};
