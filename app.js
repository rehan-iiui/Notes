/* ============================================================
   Keep Notes — app logic
   Vanilla JS · localStorage persistence · no dependencies
   ============================================================ */
(() => {
  "use strict";

  const STORAGE_KEY = "keepnotes.v1";
  const META_KEY = "keepnotes.meta";
  const STORAGE_BUDGET = 5 * 1024 * 1024; // ~5MB typical localStorage quota

  /* ---------- Color palette (light / dark variants) ---------- */
  const PALETTE = [
    { id: "default", name: "Default", light: { bg: "#ffffff", fg: "#171a24" },  dark: { bg: "#1b1f2a", fg: "#eef1f8" } },
    { id: "coral",   name: "Coral",   light: { bg: "#f8b4ac", fg: "#5a130c" },  dark: { bg: "#5a231d", fg: "#ffd9d2" } },
    { id: "amber",   name: "Amber",   light: { bg: "#ffd479", fg: "#5a3a00" },  dark: { bg: "#503a12", fg: "#ffe8b8" } },
    { id: "yellow",  name: "Yellow",  light: { bg: "#fff3a3", fg: "#5a4d00" },  dark: { bg: "#4a4218", fg: "#fff3b0" } },
    { id: "mint",    name: "Mint",    light: { bg: "#b6f0c8", fg: "#0d4a25" },  dark: { bg: "#1c3f2a", fg: "#c9f7d8" } },
    { id: "teal",    name: "Teal",    light: { bg: "#a9f0ea", fg: "#0c4a45" },  dark: { bg: "#153b38", fg: "#bff5f0" } },
    { id: "sky",     name: "Sky",     light: { bg: "#bfe4fb", fg: "#0b3d57" },  dark: { bg: "#16333f", fg: "#cbeaff" } },
    { id: "indigo",  name: "Indigo",  light: { bg: "#c3cdfb", fg: "#1f2a63" },  dark: { bg: "#1c2c4d", fg: "#d3dbff" } },
    { id: "violet",  name: "Violet",  light: { bg: "#ddc6fb", fg: "#3d1d63" },  dark: { bg: "#35244d", fg: "#e9d8ff" } },
    { id: "rose",    name: "Rose",    light: { bg: "#fbc6e0", fg: "#63123d" },  dark: { bg: "#4a2438", fg: "#ffd9ec" } },
    { id: "sand",    name: "Sand",    light: { bg: "#ecd9bd", fg: "#4a3a1e" },  dark: { bg: "#3d2f21", fg: "#f0e0c8" } },
    { id: "slate",   name: "Slate",   light: { bg: "#e2e6f0", fg: "#2a2f3d" },  dark: { bg: "#2a2f39", fg: "#e4e8f2" } },
  ];

  /* ---------- State ---------- */
  let state = { notes: [] };
  let ui = { view: "notes", query: "", theme: "light", density: "grid" };
  let editingId = null;

  /* ---------- Elements ---------- */
  const $ = (sel) => document.querySelector(sel);
  const el = {
    html: document.documentElement,
    menuBtn: $("#menuBtn"),
    sidebar: $("#sidebar"),
    backdrop: $("#backdrop"),
    search: $("#searchInput"),
    clearSearch: $("#clearSearch"),
    viewToggle: $("#viewToggle"),
    themeToggle: $("#themeToggle"),
    grid: $("#notesGrid"),
    viewTitle: $("#viewTitle"),
    viewSub: $("#viewSub"),
    empty: $("#emptyState"),
    emptyTitle: $("#emptyTitle"),
    emptyText: $("#emptyText"),
    composer: $("#composer"),
    composerClosed: $("#composerClosed"),
    composerForm: $("#composerForm"),
    cTitle: $("#cTitle"),
    cBody: $("#cBody"),
    cPin: $("#cPinBtn"),
    cPalette: $("#cPalette"),
    cCancel: $("#cCancel"),
    editor: $("#editor"),
    editorCard: $("#editorCard"),
    eTitle: $("#eTitle"),
    eBody: $("#eBody"),
    eMeta: $("#eMeta"),
    ePalette: $("#ePalette"),
    ePin: $("#ePinBtn"),
    eArchive: $("#eArchiveBtn"),
    eTrash: $("#eTrashBtn"),
    eClose: $("#eClose"),
    toasts: $("#toasts"),
    storageBar: $("#storageBar"),
    storagePct: $("#storagePct"),
  };

  /* ============ Persistence ============ */
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) state.notes = JSON.parse(raw);
    } catch (e) { console.warn("Failed to load notes", e); }

    try {
      const meta = JSON.parse(localStorage.getItem(META_KEY) || "null");
      if (meta) {
        ui.theme = meta.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
        ui.density = meta.density || "grid";
        if (!raw) seed();
      } else {
        ui.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        if (!raw) seed();
      }
    } catch (e) { /* ignore */ }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.notes));
    localStorage.setItem(META_KEY, JSON.stringify({ theme: ui.theme, density: ui.density }));
    updateStorage();
  }

  function seed() {
    const now = Date.now();
    state.notes = [
      { id: uid(), title: "Welcome to Keep Notes ✨", body: "A premium, offline-first notes app inspired by Google Keep.\n\n• Click any card to edit it\n• Hover a card to pin, recolor, archive or delete\n• Use the search bar to find anything instantly\n• Toggle light / dark mode from the top bar", color: "violet", pinned: true, archived: false, trashed: false, createdAt: now, updatedAt: now },
      { id: uid(), title: "Shopping list", body: "Oat milk\nBlueberries\nSourdough\nOlive oil", color: "mint", pinned: true, archived: false, trashed: false, createdAt: now - 6e4, updatedAt: now - 6e4 },
      { id: uid(), title: "Product idea", body: "A calm workspace for writing. Distraction-free, instant sync, beautiful typography.", color: "sky", pinned: false, archived: false, trashed: false, createdAt: now - 12e4, updatedAt: now - 12e4 },
      { id: uid(), title: "Reading", body: "The Design of Everyday Things\nThe Mom Test\nRefactoring UI", color: "amber", pinned: false, archived: false, trashed: false, createdAt: now - 24e4, updatedAt: now - 24e4 },
      { id: uid(), title: "Remember", body: "Call the bank about the transfer before 5pm.", color: "default", pinned: false, archived: false, trashed: false, createdAt: now - 36e4, updatedAt: now - 36e4 },
    ];
    save();
  }

  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  /* ============ Helpers ============ */
  function colorFor(id, theme = ui.theme) {
    const c = PALETTE.find((p) => p.id === id) || PALETTE[0];
    return c[theme] || c.light;
  }
  function noteById(id) { return state.notes.find((n) => n.id === id); }

  function timeAgo(ts) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 45) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    const d = new Date(ts);
    const sameYear = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: sameYear ? undefined : "numeric" });
  }

  function visibleNotes() {
    const q = ui.query.trim().toLowerCase();
    return state.notes.filter((n) => {
      if (ui.view === "trash") { if (!n.trashed) return false; }
      else if (ui.view === "archive") { if (!n.archived || n.trashed) return false; }
      else if (ui.view === "pinned") { if (!n.pinned || n.archived || n.trashed) return false; }
      else { if (n.archived || n.trashed) return false; }
      if (q) {
        const hay = (n.title + " " + n.body).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  /* ============ Rendering ============ */
  const VIEW_META = {
    notes: { title: "Notes", empty: ["Notes you add appear here", "Capture an idea, jot a list, or pin something important. Everything is saved instantly."] },
    pinned: { title: "Pinned", empty: ["No pinned notes", "Pin important notes so they always stay at the top of your board."] },
    archive: { title: "Archive", empty: ["Your archive is empty", "Archived notes are tucked away here, out of sight but never lost."] },
    trash: { title: "Trash", empty: ["Trash is empty", "Deleted notes rest here. You can restore them anytime."] },
  };

  function render() {
    // apply theming / density
    el.html.dataset.theme = ui.theme;
    el.html.dataset.view = ui.density;
    document.querySelector("meta[name=theme-color]").setAttribute("content", ui.theme === "dark" ? "#0b0d12" : "#ffffff");

    const list = visibleNotes();
    const meta = VIEW_META[ui.view] || VIEW_META.notes;
    el.viewTitle.textContent = ui.query ? `Results for “${ui.query}”` : meta.title;
    el.viewSub.textContent = `${list.length} ${list.length === 1 ? "note" : "notes"}`;

    // grid
    el.grid.innerHTML = "";
    el.empty.hidden = list.length > 0;
    if (list.length === 0) {
      const isSearch = !!ui.query;
      el.emptyTitle.textContent = isSearch ? "No matching notes" : meta.empty[0];
      el.emptyText.textContent = isSearch ? "Try a different keyword or clear the search." : meta.empty[1];
      updateNavCounts();
      return;
    }

    const pinned = list.filter((n) => n.pinned && ui.view !== "trash");
    const others = list.filter((n) => !(n.pinned && ui.view !== "trash"));

    if (pinned.length && others.length) {
      el.grid.append(divider("Pinned"), notesContainer(pinned), divider("Others"), notesContainer(others));
    } else {
      el.grid.append(notesContainer(list));
    }
    updateNavCounts();
  }

  function divider(text) {
    const d = document.createElement("div");
    d.className = "pinned-divider";
    const s = document.createElement("span");
    s.textContent = text;
    d.append(s);
    return d;
  }

  function notesContainer(notes) {
    const wrap = document.createElement("div");
    wrap.className = "notes";
    notes.forEach((n, i) => wrap.append(noteCard(n, i)));
    return wrap;
  }

  function svgIcon(paths, extra = "") {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    if (extra) svg.setAttribute("class", extra);
    paths.forEach(({ d, fill }) => {
      const p = document.createElementNS(ns, "path");
      p.setAttribute("d", d);
      if (fill) { p.setAttribute("fill", fill); p.removeAttribute("stroke"); }
      svg.append(p);
    });
    return svg;
  }

  const ICON = {
    pin: [{ d: "M9.5 3.5 14 8l-1.2 1.2 4.6 4.6.9-.5 1.4 1.4-3.5 1.8-3.4 3.4-1.4-1.4.5-.9-4.6-4.6L6.1 14 3.5 9.5z" }],
    palette: [{ d: "M12 3.5a8.5 8.5 0 1 0 0 17c1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.4-.7-.4-1.1 0-1 .8-1.8 1.8-1.8h1.9A4.9 4.9 0 0 0 21.5 9C20.6 5.7 16.8 3.5 12 3.5Z" }, { d: "M7.5 10.5h.01M11 8h.01M15 9h.01M8 14h.01" }],
    archive: [{ d: "M3.5 4.5h17v4.5h-17z" }, { d: "M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 12.5h4" }],
    unarchive: [{ d: "M3.5 4.5h17v4.5h-17z" }, { d: "M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M9 13.5l3-3 3 3" }],
    trash: [{ d: "M5 7h14M10 7V5.5A1.5 1.5 0 0 1 11.5 4h1A1.5 1.5 0 0 1 14 5.5V7M6.5 7l.8 11.6A1.5 1.5 0 0 0 8.8 20h6.4a1.5 1.5 0 0 0 1.5-1.4L17.5 7" }],
    restore: [{ d: "M4 10a8 8 0 1 1 2.3 5.6" }, { d: "M4 4v6h6" }],
    check: [{ d: "M5 13l4 4L19 7" }],
  };

  function toolBtn(icon, title, cls, onClick, ariaLabel) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "note__tool" + (cls ? " " + cls : "");
    b.title = title;
    b.setAttribute("aria-label", ariaLabel || title);
    b.append(svgIcon(icon));
    b.addEventListener("click", (e) => { e.stopPropagation(); onClick(e, b); });
    return b;
  }

  function noteCard(note, index) {
    const { bg, fg } = colorFor(note.color);
    const card = document.createElement("article");
    card.className = "note";
    card.dataset.id = note.id;
    card.dataset.color = note.color;
    card.style.setProperty("--note-bg", bg);
    card.style.setProperty("--note-fg", fg);
    card.style.animationDelay = Math.min(index * 45, 360) + "ms";

    // pin toggle (top-right)
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "note__pin" + (note.pinned ? " is-pinned" : "");
    pin.title = note.pinned ? "Unpin note" : "Pin note";
    pin.setAttribute("aria-label", pin.title);
    pin.append(svgIcon(ICON.pin));
    pin.addEventListener("click", (e) => { e.stopPropagation(); togglePin(note.id); });
    card.append(pin);

    // click target to open editor
    const open = document.createElement("button");
    open.className = "note__btn";
    open.type = "button";
    open.setAttribute("aria-label", "Open note");
    open.addEventListener("click", () => openEditor(note.id));
    card.append(open);

    // content
    const inner = document.createElement("div");
    inner.className = "note__inner";
    if (note.title) {
      const t = document.createElement("h3");
      t.className = "note__title";
      t.textContent = note.title;
      inner.append(t);
    }
    if (note.body) {
      const b = document.createElement("p");
      b.className = "note__body";
      b.textContent = note.body;
      inner.append(b);
    }
    card.append(inner);

    // toolbar
    const bar = document.createElement("div");
    bar.className = "note__toolbar";

    if (ui.view === "trash") {
      bar.append(
        toolBtn(ICON.restore, "Restore", "", () => restoreNote(note.id)),
        toolBtn(ICON.trash, "Delete forever", "danger", () => deleteForever(note.id))
      );
    } else {
      bar.append(
        toolBtn(ICON.palette, "Background color", "", (e, btn) => openCardPalette(btn, note.id)),
        toolBtn(ICON.pin, note.pinned ? "Unpin" : "Pin", "", () => togglePin(note.id)),
        toolBtn(note.archived ? ICON.unarchive : ICON.archive, note.archived ? "Unarchive" : "Archive", "", () => toggleArchive(note.id)),
        toolBtn(ICON.trash, "Delete", "danger", () => trashNote(note.id))
      );
    }
    card.append(bar);
    return card;
  }

  /* ============ Palette widgets ============ */
  function buildSwatches(container, currentId, onPick) {
    container.innerHTML = "";
    PALETTE.forEach((p) => {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = "swatch" + (p.id === "default" ? " swatch--default" : "") + (p.id === currentId ? " is-selected" : "");
      sw.title = p.name;
      sw.setAttribute("aria-label", p.name);
      if (p.id !== "default") sw.style.background = colorFor(p.id).bg;
      sw.addEventListener("click", () => onPick(p.id));
      container.append(sw);
    });
    container._setCurrent = (id) => {
      container.querySelectorAll(".swatch").forEach((s, i) => s.classList.toggle("is-selected", PALETTE[i].id === id));
    };
  }

  function selectColor(container, id) { if (container._setCurrent) container._setCurrent(id); }

  /* Floating card palette */
  let cardPaletteEl = null;
  function openCardPalette(anchor, noteId) {
    closeCardPalette();
    const note = noteById(noteId);
    if (!note) return;
    const pop = document.createElement("div");
    pop.className = "card-palette is-open";
    buildSwatches(pop, note.color, (colorId) => {
      updateNote(noteId, { color: colorId });
      closeCardPalette();
    });
    document.body.append(pop);
    const r = anchor.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = r.left + r.width / 2 - pw / 2;
    let top = r.top - ph - 10;
    left = Math.max(12, Math.min(left, innerWidth - pw - 12));
    if (top < 8) top = r.bottom + 10;
    pop.style.left = left + "px";
    pop.style.top = top + "px";
    cardPaletteEl = pop;
  }
  function closeCardPalette() { if (cardPaletteEl) { cardPaletteEl.remove(); cardPaletteEl = null; } }

  /* ============ Actions ============ */
  function createNote({ title, body, color, pinned }) {
    const now = Date.now();
    const note = { id: uid(), title: title.trim(), body: body.trim(), color: color || "default", pinned: !!pinned, archived: false, trashed: false, createdAt: now, updatedAt: now };
    state.notes.unshift(note);
    save(); render();
    return note;
  }
  function updateNote(id, patch) {
    const n = noteById(id); if (!n) return;
    Object.assign(n, patch, { updatedAt: Date.now() });
    save(); render();
  }
  function togglePin(id) { const n = noteById(id); if (n) { updateNote(id, { pinned: !n.pinned, updatedAt: Date.now() }); } }
  function toggleArchive(id) {
    const n = noteById(id); if (!n) return;
    const toArchived = !n.archived;
    updateNote(id, { archived: toArchived, pinned: toArchived ? false : n.pinned });
    toast(toArchived ? "Note archived" : "Note restored", { action: "Undo", onAction: () => updateNote(id, { archived: !toArchived }) });
  }
  function trashNote(id) {
    const n = noteById(id); if (!n) return;
    const prevArchived = n.archived;
    updateNote(id, { trashed: true, archived: true, pinned: false });
    toast("Note moved to trash", { action: "Undo", onAction: () => updateNote(id, { trashed: false, archived: prevArchived }) });
  }
  function restoreNote(id) { updateNote(id, { trashed: false, archived: false }); toast("Note restored"); }
  function deleteForever(id) {
    const n = noteById(id); if (!n) return;
    state.notes = state.notes.filter((x) => x.id !== id);
    save(); render();
    toast("Note deleted");
  }

  /* ============ Toasts ============ */
  function toast(message, opts = {}) {
    const t = document.createElement("div");
    t.className = "toast";
    const span = document.createElement("span");
    span.textContent = message;
    t.append(span);
    let timer;
    if (opts.action) {
      const a = document.createElement("button");
      a.className = "toast__action";
      a.textContent = opts.action;
      a.addEventListener("click", () => { opts.onAction && opts.onAction(); dismiss(); });
      t.append(a);
    }
    el.toasts.append(t);
    timer = setTimeout(dismiss, opts.action ? 6000 : 2600);
    function dismiss() {
      clearTimeout(timer);
      t.classList.add("is-out");
      t.addEventListener("animationend", () => t.remove(), { once: true });
    }
  }

  /* ============ Composer ============ */
  let composerColor = "default";
  let composerPinned = false;

  function openComposer() {
    el.composerClosed.hidden = true;
    el.composerForm.hidden = false;
    composerColor = "default"; composerPinned = false;
    el.cTitle.value = ""; el.cBody.value = "";
    selectColor(el.cPalette, "default");
    applyComposerColor();
    el.cPin.classList.remove("is-pinned");
    autoGrow(el.cBody);
    el.cTitle.focus();
  }
  function closeComposer() {
    el.composerForm.hidden = true;
    el.composerClosed.hidden = false;
  }
  function applyComposerColor() {
    if (composerColor === "default") {
      el.composerForm.style.background = "";
      el.composerForm.style.color = "";
      el.composerForm.style.borderColor = "";
      return;
    }
    const { bg, fg } = colorFor(composerColor);
    el.composerForm.style.background = bg;
    el.composerForm.style.color = fg;
    el.composerForm.style.borderColor = "transparent";
  }

  /* ============ Editor ============ */
  function openEditor(id) {
    const n = noteById(id); if (!n) return;
    editingId = id;
    el.eTitle.value = n.title;
    el.eBody.value = n.body;
    selectColor(el.ePalette, n.color);
    applyEditorColor(n.color);
    el.ePin.classList.toggle("is-pinned", n.pinned);
    el.eArchive.style.display = n.archived ? "none" : "";
    el.eMeta.textContent = "Edited " + timeAgo(n.updatedAt) + " · Created " + new Date(n.createdAt).toLocaleDateString();
    el.editor.hidden = false;
    requestAnimationFrame(() => autoGrow(el.eBody));
    el.eTitle.focus();
  }
  function applyEditorColor(color) {
    if (color === "default") {
      el.editorCard.style.background = "";
      el.editorCard.style.color = "";
      el.editorCard.style.borderColor = "";
      return;
    }
    const { bg, fg } = colorFor(color);
    el.editorCard.style.background = bg;
    el.editorCard.style.color = fg;
    el.editorCard.style.borderColor = "transparent";
  }
  function saveEditor() {
    if (!editingId) return;
    const n = noteById(editingId); if (!n) return;
    const title = el.eTitle.value.trim();
    const body = el.eBody.value.trim();
    if (!title && !body) { trashNote(editingId); closeEditor(); return; }
    updateNote(editingId, { title, body });
    closeEditor();
  }
  function closeEditor() { el.editor.hidden = true; editingId = null; }

  /* ============ Storage meter ============ */
  function updateStorage() {
    let bytes = 0;
    try { bytes = new Blob([JSON.stringify(state.notes)]).size; } catch (e) {}
    const pct = Math.min(100, Math.round((bytes / STORAGE_BUDGET) * 1000) / 10);
    el.storageBar.style.width = pct + "%";
    el.storagePct.textContent = pct + "%";
  }

  function updateNavCounts() {
    const c = { notes: 0, pinned: 0, archive: 0, trash: 0 };
    state.notes.forEach((n) => {
      if (n.trashed) c.trash++;
      else if (n.archived) c.archive++;
      else { c.notes++; if (n.pinned) c.pinned++; }
    });
    document.querySelectorAll("[data-count]").forEach((node) => {
      node.textContent = c[node.dataset.count] || 0;
    });
  }

  /* ============ Misc UI ============ */
  function autoGrow(ta) { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, window.innerHeight * 0.46) + "px"; }

  function setView(view) {
    ui.view = view;
    closeComposer();
    document.querySelectorAll(".nav__item").forEach((b) => b.classList.toggle("is-active", b.dataset.view === view));
    if (view === "archive" || view === "trash") { el.composer.hidden = true; } else { el.composer.hidden = false; }
    closeSidebar();
    render();
  }
  function openSidebar() { el.sidebar.classList.add("is-open"); el.backdrop.hidden = false; }
  function closeSidebar() { el.sidebar.classList.remove("is-open"); el.backdrop.hidden = true; }

  /* ============ Event wiring ============ */
  function bind() {
    // nav
    document.querySelectorAll(".nav__item").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));

    // menu / backdrop
    el.menuBtn.addEventListener("click", () => {
      if (innerWidth <= 1024) { el.sidebar.classList.contains("is-open") ? closeSidebar() : openSidebar(); }
      else { el.sidebar.style.display = el.sidebar.style.display === "none" ? "" : "none"; }
    });
    el.backdrop.addEventListener("click", closeSidebar);

    // search
    el.search.addEventListener("input", () => {
      ui.query = el.search.value;
      el.clearSearch.hidden = !ui.query;
      render();
    });
    el.clearSearch.addEventListener("click", () => { el.search.value = ""; ui.query = ""; el.clearSearch.hidden = true; el.search.focus(); render(); });

    // view density
    el.viewToggle.addEventListener("click", () => {
      ui.density = ui.density === "grid" ? "list" : "grid";
      const g = el.viewToggle.querySelector(".ic-grid");
      const l = el.viewToggle.querySelector(".ic-list");
      g.hidden = ui.density === "list";
      l.hidden = ui.density === "grid";
      save();
      render();
    });

    // theme
    el.themeToggle.addEventListener("click", () => {
      ui.theme = ui.theme === "light" ? "dark" : "light";
      const sun = el.themeToggle.querySelector(".ic-sun");
      const moon = el.themeToggle.querySelector(".ic-moon");
      sun.hidden = ui.theme === "dark";
      moon.hidden = ui.theme === "light";
      save();
      render(); // re-render so colored cards pick the right variants
      if (!el.editor.hidden && editingId) applyEditorColor(noteById(editingId).color);
    });

    // composer
    el.composerClosed.addEventListener("click", openComposer);
    document.querySelectorAll("[data-quick]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      openComposer();
      if (b.dataset.quick === "color") { composerColor = "violet"; selectColor(el.cPalette, "violet"); applyComposerColor(); }
    }));
    el.cCancel.addEventListener("click", closeComposer);
    el.composerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = el.cTitle.value.trim(), body = el.cBody.value.trim();
      if (!title && !body) { closeComposer(); return; }
      createNote({ title, body, color: composerColor, pinned: composerPinned });
      toast("Note added");
      closeComposer();
    });
    el.cPin.addEventListener("click", () => { composerPinned = !composerPinned; el.cPin.classList.toggle("is-pinned", composerPinned); });
    el.cBody.addEventListener("input", () => autoGrow(el.cBody));
    el.cBody.addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") el.composerForm.requestSubmit(); });
    buildSwatches(el.cPalette, composerColor, (id) => { composerColor = id; selectColor(el.cPalette, id); applyComposerColor(); });

    // editor
    el.eClose.addEventListener("click", saveEditor);
    el.editor.querySelector(".modal__scrim").addEventListener("click", saveEditor);
    el.ePin.addEventListener("click", () => {
      const n = noteById(editingId); if (!n) return;
      const pinned = !n.pinned; n.pinned = pinned; el.ePin.classList.toggle("is-pinned", pinned);
    });
    el.eArchive.addEventListener("click", () => { if (editingId) { const id = editingId; saveEditor(); toggleArchive(id); } });
    el.eTrash.addEventListener("click", () => { if (editingId) { const id = editingId; closeEditor(); trashNote(id); } });
    el.eBody.addEventListener("input", () => autoGrow(el.eBody));
    el.eTitle.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); el.eBody.focus(); } });
    el.eBody.addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") saveEditor(); });
    buildSwatches(el.ePalette, "default", (id) => {
      const n = noteById(editingId); if (!n) return;
      n.color = id; el.editorCard.dataset.pendingColor = id;
      selectColor(el.ePalette, id); applyEditorColor(id);
    });
    // persist color edits from palette immediately on editor close via saveEditor (color already applied above)

    // global keys + click-away
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!el.editor.hidden) saveEditor();
        else if (!el.composerForm.hidden) closeComposer();
        else closeCardPalette();
      }
      if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
        e.preventDefault(); el.search.focus();
      }
    });
    document.addEventListener("click", (e) => {
      if (cardPaletteEl && !cardPaletteEl.contains(e.target)) closeCardPalette();
    });
    window.addEventListener("resize", closeCardPalette);
  }

  /* ============ Init ============ */
  function init() {
    load();
    bind();

    // reflect restored theme/density in chrome
    const sun = el.themeToggle.querySelector(".ic-sun");
    const moon = el.themeToggle.querySelector(".ic-moon");
    sun.hidden = ui.theme === "dark";
    moon.hidden = ui.theme === "light";
    const g = el.viewToggle.querySelector(".ic-grid");
    const l = el.viewToggle.querySelector(".ic-list");
    g.hidden = ui.density === "list";
    l.hidden = ui.density === "grid";

    setView("notes");
    updateStorage();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
