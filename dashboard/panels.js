// Shared controls for the detail tabs. Queue text is never parsed as markup.
{
  const { tasks, events, updated } = globalThis.STREAMS;
  const byId = (id) => document.getElementById(id);
  const el = (parent, spec, text) => {
    const [tag, ...classes] = spec.split(".");
    const node = document.createElement(tag);
    if (classes.length) node.classList.add(...classes);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  };

  const stamp = (date) => new Date(date).toLocaleString();
  const day = (date) => new Date(date).toLocaleDateString();
  const split = (parent, [title, options], onChange) => {
    const pick = el(el(parent, "label.pick", title + " "), "select");
    for (const [value, text] of options) el(pick, "option", text).value = value;
    pick.onchange = () => onChange(pick.value);
    return pick;
  };
  const taskLink = (parent, id) => {
    const link = el(parent, "a", id);
    link.href = "index.html#board:card-" + encodeURIComponent(id);
    link.target = "_top";
  };

  const tabs = [
    ["board", "Overview"],
    ["live", "Flow"],
    ["scores", "Scores"],
    ["garbage", "Cleanup"],
    ["journal", "Journal"],
  ];
  function pageBar() {
    const bar = el(document.body, "header.pagebar");
    const nav = el(bar, "nav");
    nav.setAttribute("aria-label", "Dashboard tabs");
    for (const [id, title] of tabs) {
      const link = el(nav, "a", title);
      link.href = "index.html#" + id;
      if (document.body.dataset.store === id + "-notes") link.setAttribute("aria-current", "page");
    }
    document.body.prepend(bar);
    const tools = el(bar, "div");
    tools.id = "does";
    const button = el(tools, "button.foldall");
    const folds = () => Array.from(document.querySelectorAll("main details"));
    const isOpen = () => folds().some((d) => d.open);
    const paint = () => {
      button.textContent = isOpen() ? "Collapse all" : "Expand all";
      button.hidden = !folds().length;
    };
    button.onclick = () => {
      const open = !isOpen();
      for (const detail of folds()) detail.toggleAttribute("open", open);
    };
    document.addEventListener("toggle", paint, true);
    document.addEventListener("DOMContentLoaded", paint);
  }
  pageBar();
  const expanded = "aria-expanded";
  const connected = globalThis.hasReceiver();
  const warning = connected
    ? "No delivery confirmation. Your draft is still here."
    : "Local storage unavailable. Copy your note before leaving.";
  const confirmation = connected ? "Delivered to the coordinator · " : "Note saved locally for ";
  const save = async (input, key, status) => {
    const note = input.value.trim();
    if (!note) {
      status.replaceChildren("Enter a note.");
      return false;
    }
    const text = key + " · " + note;
    const saved = connected ? await globalThis.deliverNote(text) : globalThis.saveNote(text);
    if (!saved) {
      status.replaceChildren(warning);
      return false;
    }
    globalThis.keepDraft(key, "");
    byId("sent-status").hidden = false;
    byId("sent-status").textContent = confirmation + key;
    return true;
  };
  const editor = (form, key) => {
    const label = (connected ? "Send a note about " : "Local note for ") + key;
    const input = el(el(form, "label", label), "textarea");
    input.required = true;
    input.value = globalThis.readDraft(key);
    const cancel = el(form, "button", "Cancel");
    cancel.type = "button";
    const submit = el(form, "button.do", connected ? "Send" : "Save locally");
    submit.type = "submit";
    const status = el(form, "p");
    status.setAttribute("role", "status");
    input.oninput = () => {
      if (!globalThis.keepDraft(key, input.value))
        status.textContent = "Local storage unavailable. Copy your draft before leaving.";
    };
    return { input, cancel, submit, status };
  };
  const noteForm = (parent, button, key) => {
    const form = el(parent, "form.nf");
    const { input, cancel, submit, status } = editor(form, key);
    const close = () => {
      form.remove();
      button.setAttribute(expanded, "false");
      button.focus();
    };
    cancel.onclick = close;
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = input.readOnly = cancel.disabled = true;
      const ok = await save(input, key, status);
      submit.disabled = input.readOnly = cancel.disabled = false;
      if (ok) {
        close();
        button.classList.add("has");
        globalThis.dispatchEvent(new Event("panel-note"));
      }
    };
    input.focus();
  };
  const noteButton = (parent, key) => {
    parent.setAttribute("data-key", key);
    const button = el(parent, "button.note", "Note");
    button.type = "button";
    button.setAttribute("aria-label", "Add a note for " + key);
    button.setAttribute(expanded, "false");
    if (matchMedia("(hover: none)").matches) button.classList.add("reply");
    parent.addEventListener("pointerenter", () => parent.classList.add("hover"));
    parent.addEventListener("pointerleave", () => parent.classList.remove("hover"));
    button.onclick = () => {
      const input = parent.querySelector(":scope > .nf textarea");
      if (input) return input.focus();
      button.setAttribute(expanded, "true");
      noteForm(parent, button, key);
    };
  };
  const cardMap = new Map(tasks.map((card) => [card.id, card]));
  const history = Map.groupBy(events, (event) => event.id);
  globalThis.watchTime(byId("fresh"), updated);
  globalThis.PANELS = { byId, el, stamp, day, split, taskLink, noteButton, cardMap, history };
}
