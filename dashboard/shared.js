// Local notes are the default. A host may supply an explicit delivery action.
{
  const embedded = new URLSearchParams(location.search).get("embed") === "1";
  if (embedded) {
    document.body.classList.add("is-embed");
    globalThis.addEventListener("message", (event) => {
      if (event.source !== globalThis.parent) return;
      if (event.data === "pult-theme:dark") document.documentElement.style.colorScheme = "dark";
      if (event.data === "pult-theme:light") document.documentElement.style.colorScheme = "light";
    });
  }
  // Only a deployment with a local receiver can offer explicit delivery.
  globalThis.hasReceiver = () =>
    typeof globalThis.DOOR?.send === "function" && globalThis.DOOR.ready?.() === true;
  globalThis.deliverNote = async (text) => {
    if (!globalThis.hasReceiver()) return false;
    try {
      const id = await globalThis.DOOR.send(text);
      return id === true || (typeof id === "string" && id.trim().length > 0);
    } catch {
      return false;
    }
  };
  const scope = new URL(".", location.href).pathname.replace(/board-[a-f0-9]{16}\/$/u, "");
  const key = "streams-notes:" + scope;
  const draftKey = (id) => JSON.stringify([scope, document.body.dataset.store ?? "overview", id]);
  globalThis.readDraft = (id) => {
    try {
      return globalThis.localStorage.getItem(draftKey(id)) ?? "";
    } catch {
      return "";
    }
  };
  globalThis.keepDraft = (id, text) => {
    try {
      if (text) globalThis.localStorage.setItem(draftKey(id), text);
      else globalThis.localStorage.removeItem(draftKey(id));
      return true;
    } catch {
      return false;
    }
  };
  const minute = 60_000;
  const staleMinutes = 10;
  const maxAge = staleMinutes * minute;
  globalThis.watchTime = (label, time) => {
    const instant = new Date(time);
    const valid = Number.isFinite(instant.getTime());
    const stamp = valid
      ? instant.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
      : "No snapshot";
    const update = () => {
      const age = Date.now() - instant.getTime();
      const stale = !valid || age < 0 || age > maxAge;
      label.classList.toggle("stale", stale);
      label.replaceChildren(stale && valid ? "Stale · " + stamp : stamp);
      label.setAttribute("title", "Local snapshot · " + (time || "Unknown"));
    };
    update();
    globalThis.setInterval(update, minute);
  };
  const notes = () => {
    const rows = JSON.parse(globalThis.localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(rows)) throw new Error("Unexpected note format");
    return rows.filter((row) => typeof row?.text === "string" && typeof row.updated === "string");
  };
  globalThis.readNotes = () => {
    try {
      return notes();
    } catch {
      return [];
    }
  };
  globalThis.saveNote = (text) => {
    if (!text.trim()) return false;
    try {
      const updated = new Date().toISOString();
      globalThis.localStorage.setItem(key, JSON.stringify([...notes(), { text, updated }]));
      return true;
    } catch {
      return false;
    }
  };
}
