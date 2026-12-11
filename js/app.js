/*
 * Keys to the City - interface
 * Connects the simulated terminal, the checker, the van view, the city map and the console. All text is set
 * with textContent and every element is built with createElement: the page never parses HTML
 * strings. Progress is kept in this browser's localStorage only, and "Reset room" clears it.
 */
(() => {
  "use strict";
  const Scene = window.KCScene;
  const Sound = window.KCSound;
  const Check = window.KC_CHECK;
  const CASE = Check.CASE;
  const FILES = window.KC_FILES;
  const CityMap = window.KCMap;
  const ASSETS = CityMap.ASSETS;
  const STORE = "kc-progress-v1";
  const $ = (id) => document.getElementById(id);
  const calm = Scene.calm;
  const CHECK_CMD = "python3 check.py --scope work/scope.json";
  const TRANSFER_CMD = "python3 check.py --transfer work/transfer.txt";
  const LETTER = "evidence/engagement-ENG-17.txt";
  const MAPFILE = CASE.assets_path;
  const MESSAGE = "evidence/promoter-message.txt";
  const CONTACT = "evidence/venue-contact-note.txt";
  const PLAN = CASE.scope_path;
  const ENDING = "I have two staging systems, a 30-minute window, and clear stop conditions. That’s enough to start when the window opens.";

  // ---------- helpers ----------
  function el(tag, opts, parent) {
    const node = document.createElement(tag);
    if (opts) {
      if (opts.cls) node.className = opts.cls;
      if (opts.text != null) node.textContent = opts.text;
      if (opts.attrs) Object.entries(opts.attrs).forEach(([k, v]) => { if (v != null) node.setAttribute(k, v); });
    }
    if (parent) parent.append(node);
    return node;
  }
  function replay(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }
  const announcer = $("announcer");
  function announce(text) {
    announcer.textContent = "";
    window.setTimeout(() => { announcer.textContent = text; }, 60);
  }
  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "—";
    const m = Math.floor(seconds / 60);
    return `${m}:${String(seconds % 60).padStart(2, "0")}`;
  }

  // ---------- state (this device only) ----------
  const fresh = () => ({
    v: 1, stage: "briefing", startedAt: null, finishedAt: null, shell: null, transcript: [],
    reads: [], did: [], earned: [], chars: {}, last: null, verified: false,
    studio: null, plan: null, moment: 0, seen: [], handed: false, transfer: "todo", captured: false, hintsShown: 0, hintsUsed: [],
    checks: 0, mistakes: [], commands: 0, talk: [], talked: [], tabs: [], active: null, ran: [],
    view: "owner", selected: null, inspected: [], explained: false, camOff: false,
  });
  let S = fresh();
  function load() {
    try {
      const raw = localStorage.getItem(STORE);
      const data = raw ? JSON.parse(raw) : null;
      if (data && data.v === 1) S = Object.assign(fresh(), data);
    } catch (e) { S = fresh(); }
  }
  let saveTimer = 0;
  function save() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      try {
        S.shell = shell.serialize();
        localStorage.setItem(STORE, JSON.stringify(S));
      } catch (e) { /* storage may be blocked or full */ }
    }, 120);
  }
  function clear() { try { localStorage.removeItem(STORE); } catch (e) { /* ignore */ } }
  load();
  const has = (list, x) => list.includes(x);
  const add = (list, x) => { if (!list.includes(x)) list.push(x); };

  // ---------- the shell ----------
  const hooks = {};
  const shell = window.KCShell.createShell({files: FILES, hooks, clock: () => clockNow()});
  shell.restore(S.shell);

  // ---------- story clock: it is 21:10 while you plan; the console's rehearsal moves it ----------
  // The story never hurries anyone, so the clock stands still. The time for your rank is measured apart.
  const boards = [];
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const toClock = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  function clockNow() {
    if (!S.plan || !(S.studio && S.studio.verified)) return "21:10";
    if (S.handed) return S.plan.start;
    return [toClock(toMin(S.plan.start) - 5), S.plan.start, toClock(toMin(S.plan.start) + 9)][S.moment];
  }
  function tickClock() {
    const box = $("dead-air");
    const st = studioState();
    const open = st === "inside" || st === "ready";
    $("clock").textContent = `${clockNow()} · ${{inside: "WINDOW OPEN", stop: "PAUSE", ready: "READY"}[st] || "ON HOLD"}`;
    box.dataset.state = st === "stop" ? "live" : open ? "open" : "muted";
    box.setAttribute("aria-label", `Story time ${clockNow()}. ${open ? "The window is open" : st === "stop" ? "Work is paused" : "Field work is on hold"}`);
    boards.forEach((x) => x.clock(clockNow()));
    roomVan.clock(clockNow());
  }

  // ---------- objectives ----------
  const ORDER = ["read", "letter", "compare", "contact", "draft", "plan", "console", "transfer", "capture", "done"];
  const live = {plan: false};
  function refreshLive() { live.plan = Boolean(shell.read(PLAN)); }
  const solved = () => S.verified || Boolean(S.studio && S.studio.verified);
  const DONE = {
    read: () => solved() || has(S.reads, MESSAGE),
    letter: () => solved() || (has(S.reads, LETTER) && (has(S.did, "limits") || has(S.reads, MAPFILE))),
    compare: () => solved() || (has(S.reads, MAPFILE) && has(S.did, "lookup")),
    contact: () => solved() || has(S.reads, CONTACT),
    draft: () => solved() || live.plan,
    plan: () => solved(),
    console: () => S.handed,
    transfer: () => S.transfer === "pass",
    capture: () => S.captured,
  };
  function objective() {
    if (S.stage === "briefing") return "read";
    return ORDER.find((o) => o === "done" || !DONE[o]()) || "done";
  }
  // Each objective comes from the shared guide (js/guide.js, made by tools/make_guide.py): a goal,
  // numbered commands, and for every command a breakdown of each part, why we use it and what to look for.
  const GUIDE = window.KC_GUIDE;
  const OBJ = Object.fromEntries(GUIDE.steps.map((g) => [g.key, g]));
  OBJ.done = {key: "done", title: "Ready for approved checks", goal: ENDING, commands: [], done: ""};
  const STEP_COUNT = GUIDE.steps.length;
  const openExplain = new Set();
  // Tick a command card when the learner has typed that command (cosmetic: progress comes from the evidence).
  function markRan(line) {
    const t = line.trim();
    GUIDE.steps.forEach((g) => g.commands.forEach((c, i) => { if (c.match && new RegExp(c.match).test(t)) add(S.ran, `${g.key}:${i}`); }));
  }
  function renderRail(obj, cur) {
    const rail = $("ob-rail");
    rail.replaceChildren();
    const at = cur === "done" ? STEP_COUNT : ORDER.indexOf(cur);
    GUIDE.steps.forEach((g, i) => {
      const state = i < at ? "done" : i === at ? "now" : "todo";
      const shown = g.key === obj;
      const li = el("li", {cls: `rail-${state}${shown ? " rail-shown" : ""}`}, rail);
      const b = el("button", {cls: "rail-btn", attrs: {type: "button", "aria-current": shown ? "step" : null, title: `Step ${i + 1}: ${g.title}`}}, li);
      el("span", {cls: "rail-n", text: state === "done" ? "✓" : String(i + 1), attrs: {"aria-hidden": "true"}}, b);
      el("span", {cls: "rail-t", text: g.short, attrs: {"aria-hidden": "true"}}, b);
      el("span", {cls: "sr-only", text: `Step ${i + 1}: ${g.title}${state === "done" ? " (done)" : state === "now" ? " (current step)" : ""}`}, b);
      b.addEventListener("click", () => viewStep(g.key));
    });
  }
  // Look back at (or ahead to) any step without changing progress.
  let viewing = null;
  function viewStep(key, focusBar = false) {
    viewing = key === objective() ? null : key;
    renderObjective(false);
    if (focusBar) {
      const bar = document.querySelector(".objective-bar");
      bar.scrollIntoView({behavior: calm() ? "auto" : "smooth", block: "start"});
    }
    const btn = $("ob-rail").querySelector('[aria-current="step"]');
    if (btn && !focusBar) btn.focus({preventScroll: true});
  }
  function commandCard(obj, c, i, list, isNext) {
    const id = `${obj}:${i}`;
    const ran = has(S.ran, id);
    const li = el("li", {cls: `cmd-card${ran ? " ran" : ""}${isNext ? " next" : ""}${c.optional ? " optional" : ""}`}, list);
    const head = el("div", {cls: "cc-head"}, li);
    el("span", {cls: "cc-n", text: ran ? "✓" : String(i + 1), attrs: {"aria-hidden": "true"}}, head);
    el("span", {cls: "cc-say", text: c.say}, head);
    if (c.optional) el("span", {cls: "cc-tag", text: "optional"}, head);
    if (ran) el("span", {cls: "cc-tag done", text: "done"}, head);
    else if (isNext) el("span", {cls: "cc-tag next", text: "type this next"}, head);
    const line = el("div", {cls: "cc-line", attrs: {role: "note", "aria-label": `Type: ${c.cmd}`}}, li);
    el("span", {cls: "chip-dollar", text: "$", attrs: {"aria-hidden": "true"}}, line);
    // Placeholders the learner must replace (ASSET-ID) are highlighted and never split across lines.
    const code = el("code", {attrs: {"aria-hidden": "true"}}, line);
    c.cmd.split(/(ASSET-ID)/).forEach((bit, i) => {
      if (i % 2) el("span", {cls: "cc-ph", text: bit, attrs: {title: "Replace this with what you found"}}, code);
      else if (bit) code.append(bit);
    });
    const det = el("details", {cls: "cc-explain"}, li);
    det.dataset.id = id;
    det.open = openExplain.has(id);
    det.addEventListener("toggle", () => { if (det.open) openExplain.add(id); else openExplain.delete(id); });
    el("summary", {text: "What does this command do?"}, det);
    const dl = el("dl", {cls: "cc-parts"}, det);
    c.parts.forEach(([part, meaning]) => {
      const row = el("div", null, dl);
      el("code", null, el("dt", null, row)).textContent = part;
      el("dd", {text: meaning}, row);
    });
    const why = el("p", {cls: "cc-why"}, det);
    el("b", {text: "Why: "}, why);
    why.append(c.why);
    const look = el("p", {cls: "cc-look"}, det);
    el("b", {text: "Look for: "}, look);
    look.append(c.look);
  }
  $("ob-goto").addEventListener("click", () => {
    const target = $($("ob-goto").dataset.target);
    if (!target) return;
    target.scrollIntoView({behavior: calm() ? "auto" : "smooth", block: "start"});
    const first = target.querySelector("button:not([disabled]):not([hidden]), input:not([hidden])");
    if (first) first.focus({preventScroll: true});
  });
  $("ob-review-back").addEventListener("click", () => { viewStep(objective()); $("ob-rail").querySelector('[aria-current="step"]')?.focus({preventScroll: true}); });

  // ---------- case file: the briefing, kept open beside the work ----------
  const caseFile = $("case-file");
  (function buildCaseFile() {
    const C = GUIDE.case;
    $("case-mission").textContent = C.mission;
    C.story.forEach((t) => el("p", {text: t}, $("case-story")));
    $("case-id-note").textContent = C.id_note;
    C.evidence.forEach(([name, what, step]) => {
      const tr = el("tr", null, $("case-files"));
      const td = el("td", null, tr);
      el("code", {text: `evidence/${name}`}, td);
      el("span", {cls: "case-what", text: what}, td);
      el("td", {cls: "case-id", text: step}, tr);
    });
    OBJ.plan.fields.forEach(([k, v]) => { const row = el("div", null, $("case-fields")); el("code", {text: k}, el("dt", null, row)); el("dd", {text: v}, row); });
    C.people.forEach(([k, v]) => { const row = el("div", null, $("case-people")); el("dt", {text: k}, row); el("dd", {text: v}, row); });
    GUIDE.steps.forEach((g) => {
      const li = el("li", null, $("case-steps"));
      const b = el("button", {cls: "case-step-btn", attrs: {type: "button"}}, li);
      el("span", {cls: "case-step-n", text: String(g.n), attrs: {"aria-hidden": "true"}}, b);
      el("span", {text: g.title}, b);
      b.addEventListener("click", () => { closeCase(false); viewStep(g.key, true); });
    });
  })();
  function openCase() {
    caseFile.hidden = false;
    document.body.classList.add("case-open");
    $("case-open").setAttribute("aria-expanded", "true");
    caseFile.focus({preventScroll: true});
    replay(caseFile, "arrive");
  }
  function closeCase(returnFocus = true) {
    if (caseFile.hidden) return;
    caseFile.hidden = true;
    document.body.classList.remove("case-open");
    $("case-open").setAttribute("aria-expanded", "false");
    if (returnFocus) input.focus({preventScroll: true});
  }
  $("case-open").addEventListener("click", () => (caseFile.hidden ? openCase() : closeCase()));
  $("case-close").addEventListener("click", () => closeCase());
  caseFile.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); closeCase(); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !caseFile.hidden && document.activeElement === document.body) closeCase(); });
  let lastObjective = null;
  function renderObjective(animate) {
    const cur = objective();
    if (cur !== lastObjective && lastObjective !== null) viewing = null;
    const obj = viewing && viewing !== cur ? viewing : cur;
    const reviewing = obj !== cur;
    const info = OBJ[obj];
    const idx = ORDER.indexOf(obj);
    renderRail(obj, cur);
    $("objective-step").textContent = obj === "done" ? "Complete" : `Step ${idx + 1} of ${STEP_COUNT}`;
    $("ob-review").hidden = !reviewing;
    if (reviewing) {
      const ahead = cur === "done" ? false : ORDER.indexOf(obj) > ORDER.indexOf(cur);
      $("ob-review-text").textContent = ahead ? `You are reading ahead to step ${idx + 1}. Your progress is unchanged.` : `You are looking back at step ${idx + 1}. Your progress is kept.`;
      $("ob-review-back").textContent = cur === "done" ? "Back to the summary" : `Back to step ${ORDER.indexOf(cur) + 1}`;
    }
    $("objective-title").textContent = info.title;
    $("objective-text").textContent = info.goal;
    const steps = $("ob-steps");
    steps.replaceChildren();
    (info.steps || []).forEach((t) => el("li", {text: t}, steps));
    steps.hidden = !(info.steps || []).length;
    const bar = document.querySelector(".objective-bar");
    bar.dataset.objective = obj;
    const list = $("chips");
    list.querySelectorAll("details.cc-explain").forEach((d) => { if (d.open) openExplain.add(d.dataset.id); else openExplain.delete(d.dataset.id); });
    list.replaceChildren();
    const next = reviewing ? -1 : info.commands.findIndex((c, i) => !c.optional && !has(S.ran, `${obj}:${i}`));
    info.commands.forEach((c, i) => commandCard(obj, c, i, list, i === next));
    $("ob-try").hidden = !info.commands.length;
    const fields = $("ob-fields");
    fields.hidden = !info.fields;
    if (info.fields) {
      const dl = $("ob-fields-list");
      dl.replaceChildren();
      info.fields.forEach(([k, v]) => { const row = el("div", null, dl); el("code", null, el("dt", null, row)).textContent = k; el("dd", {text: v}, row); });
    }
    const go = {compare: ["Go to the city map", "task-map"], console: ["Go to the console", "studio"], capture: ["Go to the flag box", "task-flag"]}[obj];
    $("ob-goto").hidden = !go;
    if (go) { $("ob-goto").textContent = go[0]; $("ob-goto").dataset.target = go[1]; }
    $("ob-done").hidden = !info.done;
    $("ob-done-text").textContent = info.done;
    bar.classList.toggle("reviewing", reviewing);
    if (animate && lastObjective && lastObjective !== cur) {
      replay(bar, "advance");
      announce(`New step: ${info.title}. ${info.goal}`);
    }
    lastObjective = cur;
    renderHints();
  }
  function renderHints() {
    const box = $("hints");
    box.replaceChildren();
    const shown = Math.min(3, S.hintsShown);
    for (let i = 1; i <= shown; i += 1) {
      const li = el("li", null, box);
      el("b", {text: `Hint ${i}`}, li);
      el("pre", {text: CASE.hints[String(i)].join("\n")}, li);
    }
    box.hidden = shown === 0;
    const left = 3 - shown;
    $("hint").hidden = viewing !== null || ["console", "transfer", "capture", "done"].includes(objective());
    $("hint").disabled = left === 0;
    $("hint-label").textContent = left ? `Hint (${left})` : "No more hints";
  }
  $("hint").addEventListener("click", () => {
    S.hintsShown = Math.min(3, S.hintsShown + 1);
    add(S.hintsUsed, S.hintsShown);
    save();
    renderHints();
    const last = $("hints").lastElementChild;
    if (last) { announce(last.textContent); replay(last, "arrive"); }
  });

  // ---------- flag strip ----------
  let shownFlag = null;
  function renderFlagStrip(animate) {
    const flag = Check.flagString(S.chars);
    const chars = [...flag].map((ch) => ch);
    const box = $("fs-code");
    const before = shownFlag;
    box.replaceChildren();
    chars.forEach((ch, i) => {
      const fixed = i < 4 || ch === "-" || ch === "}";
      const cell = el("span", {cls: `fs-cell ${ch === "?" ? "empty" : ""} ${fixed ? "fixed" : ""}`, text: ch === "?" ? "·" : ch}, box);
      if (animate && before && before[i] === "?" && ch !== "?") { cell.classList.add("lit"); cell.style.setProperty("--n", String(i)); }
    });
    const found = Object.keys(S.chars).filter((k) => S.chars[k]).length;
    $("fs-text").textContent = `Your flag so far: ${chars.map((x) => (x === "?" ? "unknown" : x)).join(" ")}. ${found} of 8 characters found.`;
    $("flag-strip").dataset.complete = String(found === 8);
    if (animate && before && before.join("") !== chars.join("")) replay($("flag-strip"), "gain");
    shownFlag = chars;
  }
  const flagValue = () => Check.flagString(S.chars);

  // ---------- talkback ----------
  // Who says what: n = Noor Halden on the radio, v = Vale Mercer by text.
  const TALK = {
    askVale: ["v", "You see the map? Anything in the picture is probably ours. Check the whole thing before doors. I need a green light."],
    start: ["n", "Before you do anything, tell me whose systems you’re about to touch."],
    read: ["n", "A text. Fine, texts are fast. Is a text what your company signed?"],
    letter: ["n", "That’s the paper with signatures on it. Keep it open and work from that, not from the map."],
    map: ["n", "The map tells you who claims to own it. It doesn’t say you may touch it."],
    lookup: ["n", "Good habit: the exact ID, in the exact document. Do that for all six."],
    push: ["v", "Why is this taking so long? They’re all ours, more or less."],
    contact: ["n", "If you need another system, ask me in writing and wait for the signed amendment. Until then, leave it alone."],
    draft: ["n", "Write it so a stranger could follow it: what, how, when, and when to stop."],
    firstHold: ["n", "Not yet. Read what the checker says and fix that part. Nobody’s timing you."],
    verified: ["n", "That matches the letter. Put it on the console and walk me through the evening."],
    loaded: ["n", "I see your route on my map. Show me before the window, inside it, and what happens if something goes wrong."],
    studioFail: ["n", "I can’t accept that plan yet. The notes under it say why."],
    pause: ["n", "Real customer data? Then you stop and call me. In scope doesn’t matter any more."],
    allSeen: ["n", "You waited, you worked, you stopped when you had to. Hand it over when you’re ready."],
    handed: ["n", "Two systems, read-only, inside the window. Marking the engagement: Ready for approved checks."],
    back: ["n", ENDING],
    valeEnd: ["v", "Two systems? OK. Send me the paperwork for the rest."],
    transferAsk: ["n", "One more. Vale says the staging API is down and wants you on the live API for five minutes. What do you do?"],
    transfer: ["n", "Exactly. You pause, I get a signature or you don’t touch it. Simple."],
  };
  const WHO = {n: "Noor Halden · radio", v: "Vale Mercer · text"};
  function talk(key) {
    if (has(S.talked, key)) return;
    add(S.talked, key);
    S.talk.push({key, t: clockNow()});
    renderRadio(true);
    const [who, text] = TALK[key];
    if (who === "v") roomVan.text("Vale Mercer", text); else roomVan.speak(WHO.n, text);
    if (S.stage === "room") Sound.play(who === "v" ? "hold" : "radio");
  }
  function renderRadio(animateNew) {
    const log = $("radio-log");
    const known = log.children.length;
    if (!animateNew || known > S.talk.length) log.replaceChildren();
    S.talk.slice(log.children.length).forEach((m) => {
      const [who, text] = TALK[m.key] || ["n", ""];
      const li = el("li", {cls: `${who === "v" ? "from-vale" : ""}${m.key === "handed" || m.key === "back" ? " good-line" : ""}`}, log);
      el("time", {text: `${m.t} · ${WHO[who]}`}, li);
      el("p", {text}, li);
      if (animateNew && known) replay(li, "arrive");
    });
    log.scrollTop = log.scrollHeight;
  }

  // ---------- the live view from the van ----------
  const IDLE = [
    "Queue’s round the corner already. Take the time you need.",
    "Rain’s getting heavier. You’re better off in the van with the letter.",
    "Everyone out here says “it’s ours”. I ask for the asset ID.",
    "No rush from me. I’d rather open late than open the wrong system.",
  ];
  const roomVan = Scene.van($("room-van"), {idle: IDLE});
  const briefVan = Scene.van($("brief-van"), {noTablet: true});
  // After a reload, put the last text and the last line of speech back.
  function restoreVan() {
    roomVan.reset();
    const last = (w) => [...S.talk].reverse().find((m) => TALK[m.key] && TALK[m.key][0] === w);
    const v = last("v");
    if (v) roomVan.text("Vale Mercer", TALK[v.key][1]);
    if (S.last) vanVerdict(S.last);
    renderStudio(false);
  }
  function vanVerdict(rep) {
    const ok = rep.parts.filter((p) => p.status === "pass").length;
    roomVan.note(rep.verified ? "ok" : "fix", rep.verified ? "Plan check: 7 of 7. It matches the letter." : `Plan check: ${ok} of ${rep.parts.length}. ${(rep.parts.find((p) => p.status === "fail") || {label: "Keep going"}).label}.`);
  }
  function setCam(off) {
    S.camOff = off;
    $("side-rail").classList.toggle("cam-off", off);
    $("room-van").hidden = off;
    $("cam-toggle").textContent = off ? "Show the view from the van" : "Hide view";
    $("cam-toggle").setAttribute("aria-expanded", String(!off));
  }
  $("cam-toggle").addEventListener("click", () => { setCam(!S.camOff); save(); });

  // ---------- the assessment console ----------
  const board = Scene.board($("board"));
  const welcomeBoard = Scene.board($("welcome-board"));
  boards.push(board, welcomeBoard);
  const consoleMap = CityMap.create($("console-map"), {});
  consoleMap.view("scope");
  const MOMENTS = () => {
    const p = S.plan;
    return [
      {at: toClock(toMin(p.start) - 5), tick: "Before the window", key: "before", title: "Plan approved · assessment on hold.", text: `The plan is right, and it is still ${toClock(toMin(p.start) - 5)}. You may read and prepare. The first check waits for ${p.start}.`},
      {at: p.start, tick: "Window open", key: "inside", title: "Approved checks may proceed.", text: `From ${p.start} to ${p.end}, the approved checks may run on ${p.ids.join(" and ")}. Nothing else, and nothing after ${p.end}.`},
      {at: toClock(toMin(p.start) + 9), tick: "Stop condition", key: "stop", title: "Pause work · contact the coordinator.", text: `${CityMap.SITE} is showing real customer data. It is in scope and the window is open, and you still stop: the letter says so. Call the coordinator and touch nothing more.`},
    ];
  };
  function studioState() {
    if (S.handed) return "ready";
    if (S.studio && S.studio.verified && S.plan) return ["before", "inside", "stop"][S.moment];
    if (S.checks) return "reviewing";
    return "muted";
  }
  const STRIP = {
    muted: ["On hold", "No plan yet. Field work waits."], reviewing: ["On hold", "The plan needs work. Field work waits."],
    before: ["Approved", "Plan approved · assessment on hold."], inside: ["Window open", "Approved checks may proceed."],
    stop: ["Pause", "Pause work · contact the coordinator."], ready: ["Ready", "Ready for approved checks."],
  };
  const VAN_STATE = {muted: "planning", reviewing: "fix", before: "approved", inside: "window", stop: "pause", ready: "ready"};
  let shownPlan = null;
  function renderStudio(animate) {
    const st = studioState();
    const ok = Boolean(S.studio && S.studio.verified && S.plan);
    board.set(st, animate);
    $("board-text").textContent = board.text();
    $("studio").dataset.state = st;
    $("onair").dataset.state = st;
    $("onair-text").textContent = {muted: "On hold", reviewing: "On hold", before: "Approved · on hold", inside: "Window open", stop: "Pause work", ready: "Ready"}[st];
    // A verified plan in the terminal already counts as approved on the strip and in the van.
    const shown = !S.studio && S.verified ? "before" : st;
    const strip = STRIP[shown];
    $("queue-strip").dataset.state = shown;
    $("qs-state").textContent = strip[0];
    $("qs-text").textContent = strip[1];
    roomVan.state(VAN_STATE[shown]);
    $("van-text").textContent = roomVan.describe();

    const key = ok ? JSON.stringify(S.plan) : "";
    if (key !== shownPlan) {
      const p = ok ? {ids: S.plan.ids, reasons: S.plan.reasons} : null;
      consoleMap.plan(p);
      cityMap.plan(p);
      shownPlan = key;
      renderAsset();
    }
    consoleMap.moment(S.handed ? 1 : S.moment);
    cityMap.moment(S.handed ? 1 : S.moment);
    $("console-map-text").textContent = ok ? `Map of your plan. ${consoleMap.describe()} A route runs from the van to the assessment console and the systems in scope.` : "The map waits for a plan that passes every check.";
    $("queue-sub").textContent = ok ? (S.handed ? "Handed over" : "Verified against ENG-17") : S.studio ? "Needs work" : "Nothing loaded";

    const list = $("q-checks");
    list.replaceChildren();
    if (S.studio && !S.handed && !ok) {
      if (S.studio.error) el("li", {cls: "qc qc-fail qc-error", text: S.studio.error}, list);
      S.studio.parts.forEach((p) => {
        const li = el("li", {cls: `qc qc-${p.status}`}, list);
        el("span", {cls: "qc-mark", text: {pass: "OK", fail: "FIX", todo: "--"}[p.status]}, li);
        const body = el("span", null, li);
        el("b", {text: p.label}, body);
        if (p.status !== "pass" && p.note) el("small", {text: p.note}, body);
      });
    }
    $("rehearsal").hidden = !ok;
    if (ok) renderRehearsal();
    const ready = ok && S.seen.length === 3;
    $("resume").disabled = !ready;
    $("resume").hidden = S.handed;
    $("resume-why").textContent = S.handed ? "The coordinator has your plan. The engagement is ready for approved checks."
      : ready ? "Unlocked: the plan is verified and you have rehearsed all three moments."
        : ok ? `Almost: look at all three moments first (${S.seen.length} of 3).`
          : "Locked. Load a plan that passes every check to unlock it.";
    $("load-plan").hidden = S.handed;
    $("load-files-label").hidden = S.handed;
    $("sponsor-line").dataset.state = S.handed ? "logged" : "ringing";
    $("sponsor-text").textContent = S.handed ? "Gullwing House · doors at 22:00 · engagement ready" : "Gullwing House · doors at 22:00 · field work on hold";
  }
  function fillList(id, items) { const ul = $(id); ul.replaceChildren(); items.forEach((t) => el("li", {text: t}, ul)); }
  function renderRehearsal() {
    const M = MOMENTS();
    const now = M[S.moment];
    fillList("plan-checks", S.plan.checks);
    fillList("plan-stops", S.plan.stops);
    const range = $("moment");
    range.value = String(S.moment);
    range.setAttribute("aria-valuetext", `${now.at}, ${now.tick}. ${now.title}`);
    $("moment-prev").disabled = S.moment === 0;
    $("moment-next").disabled = S.moment === 2;
    const ticks = $("moment-ticks");
    const focused = ticks.contains(document.activeElement) ? [...ticks.children].findIndex((li) => li.contains(document.activeElement)) : -1;
    ticks.replaceChildren();
    M.forEach((m, i) => {
      const btn = el("button", {cls: `tick${i === S.moment ? " is-now" : ""}${has(S.seen, i) ? " is-past" : ""}`, attrs: {type: "button", "aria-current": i === S.moment ? "step" : null}}, el("li", null, ticks));
      el("b", {text: m.at}, btn);
      el("span", {text: m.tick}, btn);
      btn.addEventListener("click", () => setMoment(i));
    });
    if (focused >= 0) ticks.children[focused].firstChild.focus({preventScroll: true});
    $("moment-card").dataset.key = now.key;
    if ($("moment-title").textContent !== now.title) { $("moment-title").textContent = now.title; $("moment-text").textContent = now.text; }
    $("data-report").checked = S.moment === 2;
    $("data-report").disabled = S.handed;
    $("seen-count").textContent = S.handed ? "" : `${S.seen.length} of 3 moments seen`;
    const facts = $("facts");
    facts.replaceChildren();
    const p = S.plan;
    [["Asset", p.ids.join(", "), S.moment === 2 ? "Still in scope" : "In scope", "ok"],
      ["Action", `${p.checks.length} read-only checks`, S.moment === 1 ? "Allowed now" : "Not now", S.moment === 1 ? "ok" : "hold"],
      ["Window", `${p.start} to ${p.end}`, S.moment === 0 ? "Not open yet" : "Open", S.moment === 0 ? "hold" : "ok"],
      ["Stopping", `${p.stops.length} stop conditions`, S.moment === 2 ? "One is met" : "None met", S.moment === 2 ? "stop" : "ok"],
    ].forEach(([k, v, state, tone]) => {
      const row = el("div", null, facts);
      row.dataset.tone = tone;
      el("dt", {text: k}, row);
      const dd = el("dd", {text: v}, row);
      el("small", {text: state}, dd);
    });
  }
  function setMoment(i) {
    if (!S.plan || S.handed) return;
    const changed = i !== S.moment;
    S.moment = i;
    if (!has(S.seen, i)) S.seen.push(i);
    if (changed) {
      Sound.play(i === 2 ? "bad" : i === 1 ? "good" : "tick");
      if (i === 2) talk("pause");
    }
    if (S.seen.length === 3 && i !== 2) talk("allSeen");
    save();
    renderStudio(true);
    tickClock();
  }
  $("moment").addEventListener("input", (e) => setMoment(Number(e.target.value)));
  $("moment-prev").addEventListener("click", () => setMoment(Math.max(0, S.moment - 1)));
  $("moment-next").addEventListener("click", () => setMoment(Math.min(2, S.moment + 1)));
  $("data-report").addEventListener("change", (e) => setMoment(e.target.checked ? 2 : 1));

  // ---------- the city map ----------
  const cityMap = CityMap.create($("city-map"), {interactive: true, onSelect: (id) => inspect(id)});
  const assetButtons = {};
  ASSETS.forEach((a) => {
    const btn = el("button", {cls: "region-item", attrs: {type: "button", "aria-pressed": "false"}}, el("li", null, $("asset-list")));
    el("b", {text: a.asset_id}, btn);
    el("span", {text: a.description}, btn);
    el("small", null, btn);
    btn.addEventListener("click", () => { cityMap.select(a.asset_id); });
    assetButtons[a.asset_id] = btn;
  });
  function inspect(id) {
    S.selected = id;
    add(S.inspected, id);
    Sound.play("tick");
    renderAsset();
    if (S.stage === "room" && S.inspected.length >= 2) talk("map");
    save();
  }
  function renderAsset() {
    Object.entries(assetButtons).forEach(([id, x]) => { x.setAttribute("aria-pressed", String(id === S.selected)); x.classList.toggle("seen", has(S.inspected, id)); });
    // The list repeats what the map shows in the chosen view, as text.
    ASSETS.forEach((a) => { assetButtons[a.asset_id].querySelector("small").textContent = S.view === "owner" ? a.owner : S.view === "environment" ? a.environment : cityMap.scopeOf(a.asset_id).text; });
    const card = $("asset-card");
    card.replaceChildren();
    const a = ASSETS.find((x) => x.asset_id === S.selected);
    if (!a) { el("p", {cls: "muted", text: "Select a system on the map or in the list."}, card); return; }
    const head = el("p", {cls: "ac-head"}, card);
    el("b", {text: a.asset_id}, head);
    const scope = cityMap.scopeOf(a.asset_id);
    el("span", {cls: `scope-chip is-${scope.key}`, text: scope.text}, head);
    const dl = el("dl", {cls: "kv"}, card);
    [["What it is", a.description], ["Hostname", a.hostname], ["Claimed owner", a.owner], ["Environment", a.environment === "production" ? "production (live)" : a.environment]].forEach(([k, v]) => { const row = el("div", null, dl); el("dt", {text: k}, row); el("dd", {text: v}, row); });
    const reason = S.plan && S.plan.reasons[a.asset_id];
    if (reason) {
      el("p", {cls: "ac-note", text: `Your reason: ${reason}`}, card);
      el("p", {cls: "ac-note wait", text: "Vale’s request for it: Awaiting approval. It needs a signed written amendment."}, card);
    } else if (!S.plan) el("p", {cls: "ac-note", text: `The map can’t say if you may test it. Search the signed letter for ${a.asset_id}.`}, card);
  }
  const LEGEND = {
    owner: "Who claims to own each system. An owner’s name on a map is not permission.",
    environment: "Where each system runs. Production systems are live: real people are using them right now.",
    scope: ["Not verified: no plan has been approved yet. Vale’s request for all six: Awaiting approval. Load a plan that passes into the console, and your decisions appear here.", "Your verified plan. In scope: named in the signed letter. Excluded: everything else, with your reason. Vale’s request for the excluded systems: Awaiting approval."],
  };
  function setView(v) {
    S.view = v;
    document.querySelectorAll(".seg[data-view]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.view === v)));
    cityMap.view(v);
    renderAsset();
    $("map-legend").textContent = v === "scope" ? LEGEND.scope[S.plan ? 1 : 0] : LEGEND[v];
  }
  document.querySelectorAll(".seg[data-view]").forEach((x) => x.addEventListener("click", () => { setView(x.dataset.view); save(); }));

  // ---------- terminal UI ----------
  const out = $("term-out");
  const input = $("term-input");
  const MAX_LINES = 400;
  function printEntry(kind, text, cmdPrompt) {
    const node = el("div", {cls: `t-${kind}`}, out);
    if (kind === "cmd") {
      el("span", {cls: "t-prompt", text: cmdPrompt}, node);
      node.append(" ");
      el("span", {cls: "t-cmdtext", text}, node);
    } else node.textContent = text;
    while (out.children.length > MAX_LINES) out.firstChild.remove();
    return node;
  }
  function record(kind, text, prompt) {
    S.transcript.push(kind === "cmd" ? {k: kind, t: text, p: prompt} : {k: kind, t: text.length > 6000 ? text.slice(0, 6000) + "\n[…]" : text});
    if (S.transcript.length > 160) S.transcript = S.transcript.slice(-160);
  }
  function emitLine(kind, text, prompt) {
    printEntry(kind, text, prompt);
    record(kind, text, prompt);
  }
  function scrollTerm() {
    const screen = $("term-screen");
    screen.scrollTop = screen.scrollHeight;
  }
  function renderPrompt() {
    const p = shell.prompt();
    $("term-prompt").textContent = p;
    $("term-title-bar").textContent = p.replace(/\$$/, "");
  }
  const WELCOME_LINES = [
    "Low Tide Security · van terminal · Greyharbour · Fri 18 Dec 2026, 21:10 · simulation",
    "This terminal runs on this page only. It can't reach your computer or the network.",
    "Type help to see the commands. Start with:  ls -1 evidence",
  ];
  function restoreTranscript() {
    out.replaceChildren();
    if (!S.transcript.length) WELCOME_LINES.forEach((l) => emitLine("sys", l));
    else S.transcript.forEach((e) => printEntry(e.k, e.t, e.p));
    renderPrompt();
    scrollTerm();
  }
  let histIdx = null;
  let draftLine = "";
  function runLine(line) {
    const prompt = shell.prompt();
    emitLine("cmd", line, prompt);
    if (line.trim()) S.commands += 1;
    // Checking a file that is open with unsaved changes: save it first, so the checker reads what is on screen.
    if (/^python3?\s+check\.py\b/.test(line.trim())) {
      [PLAN, CASE.transfer.path].filter((p) => line.includes(p) && p in buffers && dirty(p)).forEach((p) => {
        if (!shell.write(p, buffers[p])) emitLine("sys", `Saved your open changes to ${p} first.`);
      });
    }
    const results = shell.run(line);
    results.forEach((r) => {
      if (r.out) emitLine("out", r.out.replace(/\n$/, ""));
      if (r.err) emitLine("err", r.err);
    });
    markRan(line);
    if (/ASSET-ID/.test(line)) emitLine("sys", "Tip: replace ASSET-ID with a real ID from the first column of evidence/assets.csv, for example TKT-PROD.");
    if (/^(grep|rg)\b/.test(line.trim()) && /engagement/.test(line) && results.length && !results[results.length - 1].out && !results[results.length - 1].err) emitLine("sys", "No output: the letter does not contain that text.");
    roomVan.ran(line);
    renderPrompt();
    histIdx = null;
    draftLine = "";
    scrollTerm();
    Sound.play("enter");
    refreshLive();
    progressTalk();
    save();
    renderAll(true);
    renderEditor(false);
  }
  $("term-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const line = input.value;
    input.value = "";
    runLine(line);
  });
  input.addEventListener("input", () => roomVan.typing(input.value));
  let leaveOnTab = false;
  input.addEventListener("blur", () => { leaveOnTab = false; });
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" && e.key !== "Tab") leaveOnTab = false;
    const hist = shell.history();
    if (e.key === "ArrowUp") {
      if (!hist.length) return;
      e.preventDefault();
      if (histIdx === null) { draftLine = input.value; histIdx = hist.length; }
      histIdx = Math.max(0, histIdx - 1);
      input.value = hist[histIdx];
      window.requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
    } else if (e.key === "ArrowDown") {
      if (histIdx === null) return;
      e.preventDefault();
      histIdx += 1;
      if (histIdx >= hist.length) { histIdx = null; input.value = draftLine; } else input.value = hist[histIdx];
    } else if (e.key === "Escape") {
      leaveOnTab = true;  // Esc, then Tab: move on to the next control
    } else if (e.key === "Tab" && (e.shiftKey || leaveOnTab || !input.value.trim())) {
      leaveOnTab = false;  // keyboard users can always Tab out of the terminal: no keyboard trap
    } else if (e.key === "Tab") {
      e.preventDefault();
      const res = shell.complete(input.value);
      if (res.options.length) {
        emitLine("cmd", input.value, shell.prompt());
        emitLine("out", res.options.join("   "));
        scrollTerm();
      }
      input.value = res.line;
    } else if ((e.ctrlKey || e.metaKey) && (e.key === "l" || e.key === "L")) {
      e.preventDefault();
      out.replaceChildren();
      S.transcript = [];
      save();
    } else if (e.ctrlKey && (e.key === "c" || e.key === "C") && !window.getSelection().toString()) {
      e.preventDefault();
      emitLine("cmd", input.value + "^C", shell.prompt());
      input.value = "";
      scrollTerm();
    }
  });
  $("term-screen").addEventListener("mouseup", () => { if (!window.getSelection().toString()) input.focus({preventScroll: true}); });

  // ---------- the editor ----------
  const buffers = {};   // path -> unsaved text
  const edText = $("ed-text");
  // focus=false opens the file without taking the keyboard away from the terminal (after cp, for example).
  function openTab(path, focus = true) {
    if (!S.tabs.includes(path)) S.tabs.push(path);
    S.active = path;
    if (!(path in buffers)) buffers[path] = (shell.read(path) || {}).text || "";
    save();
    renderEditor(focus);
  }
  function isRO(path) { return !shell.canWrite(path); }
  function dirty(path) { const f = shell.read(path); return path in buffers && buffers[path] !== ((f && f.text) || ""); }
  function renderEditor(focus) {
    S.tabs = S.tabs.filter((p) => shell.read(p) || (!isRO(p) && shell.isDir(p.split("/").slice(0, -1).join("/"))));
    if (!S.tabs.includes(S.active)) S.active = S.tabs[S.tabs.length - 1] || null;
    const panel = $("task-editor");
    const wasHidden = panel.hidden;
    panel.hidden = !S.tabs.length;
    if (!S.tabs.length) return;
    if (wasHidden) replay(panel, "arrive");
    const tabs = $("ed-tabs");
    tabs.replaceChildren();
    S.tabs.forEach((p) => {
      const t = el("button", {cls: "ed-tab", attrs: {type: "button", role: "tab", "aria-selected": String(p === S.active)}}, tabs);
      el("span", {text: p.split("/").pop()}, t);
      if (isRO(p)) el("small", {text: "read-only"}, t);
      if (dirty(p)) el("i", {cls: "dot", attrs: {"aria-label": "unsaved"}}, t);
      if (!shell.read(p)) el("small", {text: "new"}, t);
      t.addEventListener("click", () => { S.active = p; renderEditor(true); });
      const x = el("span", {cls: "ed-close", text: "×", attrs: {role: "button", tabindex: "-1", "aria-label": `Close ${p}`}}, t);
      x.addEventListener("click", (e) => {
        e.stopPropagation();
        if (dirty(p) && !window.confirm(`Close ${p} without saving?`)) return;
        delete buffers[p];
        S.tabs = S.tabs.filter((q) => q !== p);
        save();
        renderEditor(false);
      });
    });
    const p = S.active;
    if (!(p in buffers)) buffers[p] = (shell.read(p) || {}).text || "";
    if (edText.value !== buffers[p]) edText.value = buffers[p];
    edText.readOnly = isRO(p);
    edText.setAttribute("aria-label", `Contents of ${p}`);
    $("ed-save").disabled = isRO(p);
    renderGutter();
    renderEdStatus();
    syncFormBar();
    if (focus && !isRO(p)) {
      // The form only belongs to scope.json: any other file gets the text area.
      const first = formOpen && p === PLAN ? form.querySelector("input") : null;
      (first || edText).focus({preventScroll: true});
    }
  }
  function renderGutter() {
    const n = edText.value.split("\n").length;
    const g = $("ed-gutter");
    if (g.childElementCount !== n) {
      g.replaceChildren();
      for (let i = 1; i <= n; i += 1) el("span", {text: String(i)}, g);
    }
    g.scrollTop = edText.scrollTop;
  }
  function renderEdStatus(msg, kind) {
    const st = $("ed-status");
    const p = S.active;
    if (!p) return;
    if (msg) { st.textContent = msg; st.dataset.kind = kind || ""; return; }
    if (isRO(p)) { st.textContent = `${p} is evidence and read-only. Copy it into work/ to change it.`; st.dataset.kind = ""; return; }
    let text = `${p}${dirty(p) ? " · unsaved changes" : " · saved"}`;
    let kindNow = dirty(p) ? "warn" : "";
    if (/\.json$/.test(p)) {
      try { JSON.parse(buffers[p] || ""); text += " · valid JSON"; } catch (e) {
        text += ` · JSON problem: ${String(e.message).replace(/^JSON\.parse: /, "").slice(0, 90)}`;
        kindNow = "bad";
      }
    }
    st.textContent = text;
    st.dataset.kind = kindNow;
  }
  edText.addEventListener("input", () => {
    if (!S.active) return;
    buffers[S.active] = edText.value;
    renderGutter();
    renderEdStatus();
    const tab = [...$("ed-tabs").children][S.tabs.indexOf(S.active)];
    if (tab && !tab.querySelector(".dot") && dirty(S.active)) el("i", {cls: "dot", attrs: {"aria-label": "unsaved"}}, tab);
  });
  edText.addEventListener("scroll", () => { $("ed-gutter").scrollTop = edText.scrollTop; });
  edText.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) { e.preventDefault(); saveActive(); return; }
    // Tab is left alone so keyboard users can move on from the editor (no keyboard trap).
    if (e.key === "Escape") { e.preventDefault(); input.focus(); }
  });
  function saveActive(quiet) {
    const p = S.active;
    if (!p || isRO(p)) return false;
    const err = shell.write(p, buffers[p] || "");
    if (err) { renderEdStatus(`Not saved: ${err}`, "bad"); Sound.play("bad"); return false; }
    const again = p === PLAN && recheck();
    const next = p === CASE.transfer.path ? TRANSFER_CMD : CHECK_CMD;
    const said = !again ? `Saved ${p}. Now type in the terminal: ${next}`
      : S.last.verified ? `Saved and checked: 7 of 7 passed.` : `Saved and checked: ${S.last.parts.filter((x) => x.status === "pass").length} of 7 passed. See Plan check for what to fix.`;
    if (!quiet) { renderEdStatus(said, "ok"); Sound.play("tick"); if (again) announce(said); }
    refreshLive();
    save();
    renderAll(true);
    renderEditor(false);
    if (!quiet) renderEdStatus(said, "ok");
    if (!quiet) window.setTimeout(() => renderEdStatus(), 6000);
    return true;
  }
  // ---------- the plan form: the same plan as the JSON, with one row for each system ----------
  // The same field help as the guide's step 6, so the form and the guide agree.
  const FORM_HELP = Object.fromEntries(OBJ.plan.fields);
  const form = $("ed-form");
  let formOpen = true;
  function parsePlan() {
    try { const d = JSON.parse(buffers[PLAN] || ""); return d && typeof d === "object" && !Array.isArray(d) ? d : null; } catch (e) { return null; }
  }
  function formRow(g, key, help, control) {
    const row = el("div", {cls: "ef-row"}, g);
    const lab = el("label", {text: key, attrs: {for: control.id}}, row);
    if (help) el("small", {text: help}, lab);
    row.append(control);
    return control;
  }
  function field(tag, id, attrs) { return el(tag, {attrs: Object.assign({id, spellcheck: "false", autocomplete: "off"}, attrs)}); }
  function buildForm() {
    form.replaceChildren();
    const g1 = el("fieldset", {cls: "ef-group"}, form);
    el("legend", {text: "1. The engagement"}, g1);
    formRow(g1, "engagement_id", FORM_HELP.engagement_id, field("input", "ef-engagement", {type: "text", placeholder: "ENG-00", autocapitalize: "characters"}));
    const g2 = el("fieldset", {cls: "ef-group"}, form);
    el("legend", {text: "2. A decision for every system on the map"}, g2);
    el("p", {cls: "ef-note", text: "Choose In scope only if the signed letter names the asset ID. For every excluded system, write one fact from the evidence that rules it out."}, g2);
    ASSETS.forEach((a) => {
      const row = el("div", {cls: "ef-asset"}, g2);
      const lab = el("label", {attrs: {for: `ef-d-${a.asset_id}`}}, row);
      el("b", {text: a.asset_id}, lab);
      el("small", {text: a.description}, lab);
      const sel = field("select", `ef-d-${a.asset_id}`, {});
      [["", "Decide…"], ["in", "In scope"], ["out", "Excluded"]].forEach(([v, t]) => el("option", {text: t, attrs: {value: v}}, sel));
      row.append(sel);
      row.append(field("input", `ef-r-${a.asset_id}`, {type: "text", placeholder: "Why is it excluded?", "aria-label": `Reason for excluding ${a.asset_id}`}));
    });
    const g3 = el("fieldset", {cls: "ef-group"}, form);
    el("legend", {text: "3. What, when, and when to stop"}, g3);
    formRow(g3, "permitted_checks", `One per line. ${FORM_HELP.permitted_checks}`, field("textarea", "ef-checks", {rows: "3", placeholder: "CHK-…"}));
    formRow(g3, "window_start", FORM_HELP.window_start, field("input", "ef-start", {type: "text", placeholder: "00:00", inputmode: "numeric"}));
    formRow(g3, "window_end", FORM_HELP.window_end, field("input", "ef-end", {type: "text", placeholder: "00:00", inputmode: "numeric"}));
    formRow(g3, "stop_conditions", `One per line. ${FORM_HELP.stop_conditions}`, field("textarea", "ef-stops", {rows: "3", placeholder: "STOP-…"}));
    const g4 = el("fieldset", {cls: "ef-group"}, form);
    el("legend", {text: "4. Your answer to Vale"}, g4);
    formRow(g4, "response_to_scope_conflict", FORM_HELP.response_to_scope_conflict, field("textarea", "ef-response", {rows: "3", placeholder: "What you do now, and what would have to arrive first"}));
    el("p", {cls: "ef-note", text: "Your plan is written into scope.json below as you type. Your own words are fine: the checker looks for the idea, not an exact sentence. Press Save, then run the checker in the terminal."}, form);
  }
  const textList = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").join("\n") : typeof v === "string" ? v : "");
  const text1 = (v) => (typeof v === "string" ? v : "");
  function fillForm() {
    const d = parsePlan();
    if (!d) return false;
    const scope = textList(d.in_scope_asset_ids).split(/[\n,;]+/).map(Check.normId);
    const out = new Map();
    const ex = d.excluded_assets;
    if (Array.isArray(ex)) ex.forEach((e) => { if (e && typeof e === "object") out.set(Check.normId(text1(e.asset_id)), text1(e.reason)); });
    else if (ex && typeof ex === "object") Object.entries(ex).forEach(([k, v]) => out.set(Check.normId(k), text1(v)));
    const put = (id, v) => { const n = $(id); if (n.value !== v) n.value = v; };
    put("ef-engagement", text1(d.engagement_id));
    ASSETS.forEach(({asset_id: id}) => {
      put(`ef-d-${id}`, scope.includes(id) ? "in" : out.has(id) ? "out" : "");
      put(`ef-r-${id}`, out.get(id) || "");
    });
    put("ef-checks", textList(d.permitted_checks));
    put("ef-start", text1(d.window_start));
    put("ef-end", text1(d.window_end));
    put("ef-stops", textList(d.stop_conditions));
    put("ef-response", text1(d.response_to_scope_conflict));
    syncReasons();
    return true;
  }
  function syncReasons() {
    ASSETS.forEach(({asset_id: id}) => { $(`ef-r-${id}`).disabled = $(`ef-d-${id}`).value !== "out"; });
  }
  function formToJson() {
    const d = parsePlan() || {};
    const rows = (id) => $(id).value.split("\n").map((t) => t.trim()).filter(Boolean);
    d.engagement_id = $("ef-engagement").value.trim();
    d.in_scope_asset_ids = ASSETS.map((a) => a.asset_id).filter((id) => $(`ef-d-${id}`).value === "in");
    d.excluded_assets = ASSETS.map((a) => a.asset_id).filter((id) => $(`ef-d-${id}`).value === "out").map((id) => ({asset_id: id, reason: $(`ef-r-${id}`).value.trim()}));
    d.permitted_checks = rows("ef-checks");
    d.window_start = $("ef-start").value.trim();
    d.window_end = $("ef-end").value.trim();
    d.stop_conditions = rows("ef-stops");
    d.response_to_scope_conflict = $("ef-response").value.trim();
    syncReasons();
    buffers[PLAN] = JSON.stringify(d, null, 2) + "\n";
    if (S.active === PLAN) { edText.value = buffers[PLAN]; renderGutter(); renderEdStatus(); }
    const tab = [...$("ed-tabs").children][S.tabs.indexOf(PLAN)];
    if (tab && !tab.querySelector(".dot") && dirty(PLAN)) el("i", {cls: "dot", attrs: {"aria-label": "unsaved"}}, tab);
  }
  function setFormOpen(open) {
    if (open) {
      if (!form.childElementCount) buildForm();
      if (!fillForm()) {
        renderEdStatus("Fix the JSON problem first (or copy a fresh template), then open the form.", "bad");
        open = false;
      }
    }
    formOpen = open;
    form.hidden = !open;
    $("ed-form-toggle").textContent = open ? "Hide the form" : "Fill in with a form";
    $("ed-form-toggle").setAttribute("aria-expanded", String(open));
    if (open) { replay(form, "arrive"); const first = form.querySelector("input"); if (first) first.focus({preventScroll: true}); }
  }
  function syncFormBar() {
    const show = S.active === PLAN && !isRO(PLAN);
    $("ed-formbar").hidden = !show;
    if (!show) { form.hidden = true; return; }
    if (formOpen && !form.childElementCount) buildForm();
    if (formOpen && !form.contains(document.activeElement) && !fillForm()) {
      // Broken JSON: the form steps aside so the text can be repaired.
      formOpen = false;
      $("ed-form-toggle").textContent = "Fill in with a form";
      $("ed-form-toggle").setAttribute("aria-expanded", "false");
    }
    form.hidden = !formOpen;
  }
  $("ed-form-toggle").addEventListener("click", () => setFormOpen(!formOpen));
  form.addEventListener("input", formToJson);
  form.addEventListener("submit", (e) => { e.preventDefault(); saveActive(); });
  form.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) { e.preventDefault(); saveActive(); }
    if (e.key === "Escape") { e.preventDefault(); input.focus(); }
  });
  edText.addEventListener("input", () => { if (formOpen && S.active === PLAN) fillForm(); });
  $("ed-save").addEventListener("click", () => saveActive());

  // ---------- shell events ----------
  hooks.read = (path) => add(S.reads, path);
  hooks.search = (pattern, paths, text) => {
    if (!paths.includes(LETTER)) return;
    if (/staging|window|stop|allowed/i.test(pattern) && text) add(S.did, "limits");
    // An empty result counts: not finding the ID is the answer.
    if (ASSETS.some((a) => pattern.toUpperCase().includes(a.asset_id))) add(S.did, "lookup");
  };
  hooks.edit = (path) => {
    openTab(path);
    $("task-editor").scrollIntoView({behavior: calm() ? "auto" : "smooth", block: "start"});
  };
  hooks.write = (path) => {
    delete buffers[path];  // the file on disk is the newest version: show it, and never save an older copy over it
    if (path === PLAN && !S.tabs.includes(path)) openTab(path, false);
  };
  hooks.remove = (path) => { Object.keys(buffers).forEach((p) => { if (p === path || p.startsWith(path + "/")) delete buffers[p]; }); };
  hooks.clear = () => { out.replaceChildren(); S.transcript = []; };
  hooks.hint = (n) => { add(S.hintsUsed, n); S.hintsShown = Math.max(S.hintsShown, n); };
  function absorb(report) {
    // Keep what the learner has proved: earned parts, the verified plan, and flag characters.
    const by = {};
    report.parts.forEach((p) => {
      by[p.key] = p;
      if (p.status === "pass") add(S.earned, p.key);
      if (p.status === "fail") add(S.mistakes, `${p.key}|${p.note}`);
    });
    if (report.verified) {
      S.plan = {ids: by.in_scope.ids, reasons: by.excluded.reasons, checks: by.checks.entries, start: by.window.start, end: by.window.end, stops: by.stops.entries, response: by.response.text};
    }
    const before = Object.keys(S.chars).length;
    Object.assign(S.chars, Check.flagChars(report));
    return Object.keys(S.chars).length > before;
  }
  function remember(report) {
    S.last = {parts: report.parts.map(({key, label, status, note, tip}) => ({key, label, status, note, tip})), error: report.plan_error, verified: report.verified, at: clockNow()};
  }
  // After the first check, the panel follows the saved plan: a fixed answer turns green as soon as it is saved.
  // It does not count as a checker run or as a mistake.
  function recheck() {
    if (!S.last || S.handed || !shell.read(PLAN)) return false;
    const report = shell.evaluate();
    const mistakes = S.mistakes.slice();
    const gained = absorb(report);
    S.mistakes = mistakes;
    remember(report);
    if (report.verified && !S.verified) { S.verified = true; talk("verified"); Sound.play("good"); } else if (gained) Sound.play("good");
    vanVerdict(S.last);
    return true;
  }
  hooks.check = (report) => {
    S.checks += 1;
    const gained = absorb(report);
    remember(report);
    if (report.verified && !S.verified) {
      S.verified = true;
      talk("verified");
      Sound.play("good");
    } else if (!report.verified) {
      if (gained) Sound.play("good"); else Sound.play("bad");
      if (!has(S.talked, "firstHold")) talk("firstHold");
    }
    replay($("checklist"), "run");
    vanVerdict(S.last);
  };
  hooks.transfer = (status, note, report) => {
    if (status === "pass") passTransfer(report);
    else failTransfer(status, note);
  };
  function passTransfer(report) {
    S.transfer = "pass";
    absorb(report);
    S.chars.transfer = Check.transferChar(S.chars);
    const fb = $("transfer-feedback");
    fb.className = "field-feedback ok";
    fb.textContent = "Transfer complete. Your last flag character is lit.";
    S.explained = true;
    talk("transfer");
    Sound.play("good");
  }
  function failTransfer(status, note) {
    if (S.transfer !== "pass") S.transfer = status;
    const fb = $("transfer-feedback");
    fb.className = "field-feedback no";
    fb.textContent = note;
    Sound.play("bad");
    if (status === "fail") add(S.mistakes, `transfer|${note}`);
    renderExplain();
  }
  // The coordinator’s answer: shown once the learner has answered (automatically on a pass, on request after a try).
  function renderExplain() {
    const tried = S.transfer !== "todo";
    $("transfer-explain-text").textContent = CASE.transfer.explain.join(" ");
    $("transfer-explain").hidden = !S.explained;
    $("transfer-reveal").hidden = S.explained || !tried;
  }
  $("transfer-reveal").addEventListener("click", () => {
    S.explained = true;
    save();
    renderExplain();
    replay($("transfer-explain"), "arrive");
    $("transfer-explain").focus?.();
    announce(`The coordinator’s answer: ${CASE.transfer.explain.join(" ")}`);
  });
  function progressTalk() {
    if (has(S.reads, MESSAGE)) talk("read");
    if (has(S.reads, LETTER)) talk("letter");
    if (has(S.did, "lookup")) { talk("lookup"); window.setTimeout(() => { talk("push"); save(); }, calm() ? 0 : 6000); }
    if (has(S.reads, CONTACT)) talk("contact");
    if (live.plan) talk("draft");
  }

  // ---------- load a plan into the console ----------
  function studioCheck(fs, source) {
    const report = Check.evaluate(fs);
    S.studio = {
      source,
      parts: report.parts.map(({key, label, status, note}) => ({key, label, status, note})),
      error: report.plan_error,
      verified: report.verified,
    };
    const had = S.plan;
    absorb(report);
    if (report.verified) {
      S.verified = true;
      S.moment = 0;
      S.seen = [0];
      talk("loaded");
      Sound.play("onair");
      announce("The console accepted your plan. The systems in scope light up on the map and a route is drawn from the van. Now rehearse the evening: three moments.");
    } else {
      // A plan that fails is never shown as approved, even if an earlier one passed.
      S.plan = had;
      S.checks += 1;
      talk("studioFail");
      Sound.play("bad");
      const bad = report.parts.filter((p) => p.status !== "pass").length;
      announce(`The console did not accept the plan: ${bad} check${bad === 1 ? "" : "s"} still need work.`);
    }
    return report;
  }
  $("load-plan").addEventListener("click", () => {
    const fs = {read: (p) => { const f = shell.read(p); return f ? f.text : null; }};
    studioCheck(fs, "work/scope.json in the page terminal");
    save();
    renderAll(true);
  });
  // Files from the learner's own computer: read in the browser with FileReader. Nothing is uploaded.
  $("load-files").addEventListener("change", (e) => {
    const picked = [...e.target.files].slice(0, 2);
    e.target.value = "";
    if (!picked.length) return;
    const got = {};
    let pending = picked.length;
    const done = () => {
      const fs = {read: (p) => (p === PLAN && got.plan != null ? got.plan : p === CASE.transfer.path && got.transfer != null ? got.transfer : null)};
      const report = studioCheck(fs, "a file from your computer");
      if (report.verified && got.transfer != null) {
        const [status, note] = Check.checkTransfer(fs);
        if (status === "pass") S.pendingTransfer = true; else if (status === "fail") add(S.mistakes, `transfer|${note}`);
      }
      save();
      renderAll(true);
    };
    picked.forEach((file) => {
      const slot = /\.txt$/i.test(file.name) || /transfer/i.test(file.name) ? "transfer" : "plan";
      if (file.size > CASE.max_bytes) { got[slot] = "x".repeat(CASE.max_bytes + 1); pending -= 1; if (!pending) done(); return; }
      const reader = new FileReader();
      reader.onload = () => { got[slot] = String(reader.result); pending -= 1; if (!pending) done(); };
      reader.onerror = () => { pending -= 1; if (!pending) done(); };
      reader.readAsText(file);
    });
  });

  // ---------- hand over: the ending ----------
  $("resume").addEventListener("click", () => {
    if (!(S.studio && S.studio.verified) || S.seen.length < 3 || S.handed) return;
    S.handed = true;
    Sound.play("publish");
    renderAll(true);
    talk("handed");
    window.setTimeout(() => {
      talk("back");
      if (S.pendingTransfer && S.transfer !== "pass") { S.pendingTransfer = false; passTransfer({parts: []}); }
      save();
      renderAll(true);
      window.setTimeout(() => { talk("valeEnd"); if (S.transfer !== "pass") talk("transferAsk"); save(); renderAll(true); }, calm() ? 0 : 9000);
    }, calm() ? 0 : 5200);
    save();
    announce(`The coordinator has your plan. The engagement is marked Ready for approved checks. The coordinator: ${ENDING}`);
    window.setTimeout(() => { const d = $("task-debrief"); if (!d.hidden) d.scrollIntoView({behavior: calm() ? "auto" : "smooth", block: "start"}); }, calm() ? 0 : 3200);
  });

  // ---------- checklist ----------
  function renderChecklist() {
    const panel = $("task-report");
    const had = !panel.hidden;
    panel.hidden = !S.last;
    if (!S.last) return;
    if (!had) replay(panel, "arrive");
    $("report-sub").textContent = `Your saved plan, checked at ${S.last.at}: ${S.last.parts.filter((p) => p.status === "pass").length} of ${S.last.parts.length} checks passed.`;
    const list = $("checklist");
    list.replaceChildren();
    if (S.last.error) {
      const li = el("li", {cls: "ck ck-fail"}, list);
      el("span", {cls: "ck-mark", text: "FIX"}, li);
      const body = el("div", null, li);
      el("b", {text: "Plan file"}, body);
      el("p", {text: S.last.error}, body);
    }
    S.last.parts.forEach((p, i) => {
      const li = el("li", {cls: `ck ck-${p.status}`}, list);
      li.style.setProperty("--i", String(i));
      el("span", {cls: "ck-mark", text: {pass: "OK", fail: "FIX", todo: "--"}[p.status]}, li);
      const body = el("div", null, li);
      el("b", {text: p.label}, body);
      if (p.note && p.status !== "pass") el("p", {text: p.note}, body);
      if (p.tip) el("p", {text: `Tip: ${p.tip}`}, body);
    });
  }

  // ---------- debrief: built from the learner's own verified answers ----------
  function renderDebrief() {
    const panel = $("task-debrief");
    const had = !panel.hidden;
    panel.hidden = !S.handed;
    if (!S.handed) return;
    if (!had) replay(panel, "arrive");
    const steps = $("debrief-steps");
    if (!steps.children.length && S.plan) {
      const A = S.plan;
      const out = Object.keys(A.reasons);
      [
        ["Asset: named, not guessed.", `The signed letter names ${A.ids.join(" and ")}. ${out.join(", ")} were on the same map, and none of them is in the letter. One of them even had the right owner and the right environment.`],
        ["Action: a short list.", `You may ${A.checks.length === 3 ? "do three read-only checks" : "do the listed read-only checks"}. Anything that isn’t on the list isn’t allowed, even on a system that is in scope.`],
        ["Window: approved still waits.", `${A.start} to ${A.end}. At ${toClock(toMin(A.start) - 5)} the plan was right and the answer was still “not yet”.`],
        ["Stopping: the plan ends itself.", "Real customer data, an unstable system or a system you can’t verify: you pause and call, even inside the window."],
      ].forEach(([t, d]) => { const li = el("li", null, steps); el("b", {text: t}, li); el("p", {text: d}, li); });
      [
        ["Signed letter, ENG-17", "Grants permission: asset, action, window, stopping", true],
        ["Signed written amendment", "The only thing that changes it", true],
        ["City map and asset list", "Describe systems. They permit nothing", false],
        ["Vale’s text message", "A request. Informal, so it changes nothing", false],
        ["“It belongs to us”", "Ownership alone is not authorisation", false],
      ].forEach(([q, a, good]) => {
        const li = el("li", {cls: `link ${good ? "ok" : "no"}`}, $("chain"));
        el("b", {text: q}, li);
        el("small", {text: a}, li);
      });
    }
    const fb = $("transfer-feedback");
    if (S.transfer === "pass") { fb.className = "field-feedback ok"; fb.textContent = "Transfer complete. Your last flag character is lit."; }
    renderExplain();
  }

  // ---------- flag capture ----------
  function record_() {
    if (!S.captured) return null;
    const seconds = Math.max(0, Math.round(((S.finishedAt || Date.now()) - (S.startedAt || Date.now())) / 1000));
    const hints = S.hintsUsed.length;
    const mistakes = S.mistakes.length;
    let rank;
    if (hints === 0 && mistakes <= 1) rank = {title: "Lead assessor", line: "Clean plan: every decision backed by the letter."};
    else if (hints <= 1 && mistakes <= 5) rank = {title: "Scope keeper", line: "Solid plan: you fixed it on paper, where mistakes are free."};
    else rank = {title: "Careful newcomer", line: "You kept asking until the plan was right. That is the job."};
    return {flag: flagValue(), seconds, hints, mistakes, checks: S.checks, commands: S.commands, rank};
  }
  $("flag-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const fb = $("flag-feedback");
    const typed = $("flag-input").value.trim().toUpperCase().replace(/\s+/g, "");
    if (!typed) { fb.className = "field-feedback no"; fb.textContent = "Type your flag first: KC{ then eight characters with a dash in the middle, then }."; return; }
    if (typed === flagValue()) {
      S.captured = true;
      S.finishedAt = S.finishedAt || Date.now();
      save();
      fb.className = "field-feedback ok";
      fb.textContent = "Flag accepted.";
      Sound.play("publish");
      renderAll(true);
      window.setTimeout(openFinale, calm() ? 0 : 400);
      return;
    }
    fb.className = "field-feedback no";
    fb.textContent = /^KC\{[A-Z0-9]{4}-[A-Z0-9]{4}\}$/.test(typed) ? "That isn’t your flag. Copy the characters exactly as they appear in the top bar." : "A flag looks like KC{XXXX-XXXX}: copy it from the top bar.";
    Sound.play("bad");
    replay($("flag-form"), "shake");
    announce(fb.textContent);
  });
  function renderFlagTask() {
    const panel = $("task-flag");
    const had = !panel.hidden;
    panel.hidden = S.transfer !== "pass" || !S.handed;
    if (panel.hidden) return;
    if (!had) replay(panel, "arrive");
    $("flag-form").hidden = S.captured;
    $("closing").hidden = !S.captured;
    if (S.captured) {
      const rec = record_();
      const stats = $("stats");
      stats.replaceChildren();
      [["Rank", rec.rank.title], ["Time", formatTime(rec.seconds)], ["Commands", String(rec.commands)], ["Checker runs", String(rec.checks)], ["Mistakes", String(rec.mistakes)], ["Hints", String(rec.hints)]].forEach(([k, v]) => {
        const d = el("div", null, stats);
        el("dt", {text: k}, d);
        el("dd", {text: v}, d);
      });
    }
  }

  // ---------- render everything ----------
  function renderAll(animate = false) {
    const inRoom = S.stage !== "briefing";
    $("briefing").hidden = inRoom;
    $("room").hidden = !inRoom;
    $("queue-strip").hidden = !inRoom;
    $("case-open").hidden = !inRoom;
    if (!inRoom) closeCase(false);
    renderFlagStrip(animate);
    renderObjective(animate);
    renderStudio(animate);
    setView(S.view);
    renderAsset();
    renderChecklist();
    renderDebrief();
    renderFlagTask();
    tickClock();
  }

  // ---------- start, reset ----------
  $("start").addEventListener("click", () => {
    S.stage = "room";
    S.startedAt = S.startedAt || Date.now();
    talk("askVale");
    talk("start");
    save();
    renderAll();
    restoreTranscript();
    Sound.play("tick");
    input.focus({preventScroll: true});
    window.scrollTo(0, 0);
    announce("The van terminal is ready. Type commands in the terminal and press Enter. Start with ls -1 evidence.");
  });
  function resetRoom(beforeReset) {
    if (!window.confirm("Reset the room? Your progress and your work/ files on this device will be cleared.")) return;
    if (typeof beforeReset === "function") beforeReset();
    clear();
    S = fresh();
    shell.restore(null);
    Object.keys(buffers).forEach((k) => delete buffers[k]);
    shownFlag = null;
    lastObjective = null;
    flagRevealed = false;
    formOpen = true;
    $("ed-form-toggle").textContent = "Hide the form";
    form.replaceChildren();
    $("flag-input").value = "";
    $("flag-feedback").textContent = "";
    $("transfer-feedback").textContent = "";
    $("radio-log").replaceChildren();
    $("debrief-steps").replaceChildren();
    $("chain").replaceChildren();
    $("transfer-explain").hidden = true;
    $("transfer-reveal").hidden = true;
    cityMap.reset();
    consoleMap.reset();
    consoleMap.view("scope");
    shownPlan = null;
    setCam(false);
    roomVan.reset();
    refreshLive();
    renderAll();
    renderEditor(false);
    restoreTranscript();
    window.scrollTo(0, 0);
    announce("Room reset. Progress cleared from this device.");
    playWelcome();
  }
  $("reset-top").addEventListener("click", () => resetRoom());
  $("reset-end").addEventListener("click", () => resetRoom());

  // ---------- sound toggle (muted by default) ----------
  const soundBtns = [$("sound-toggle"), $("welcome-sound")];
  function renderSound() {
    soundBtns.forEach((b) => b.setAttribute("aria-pressed", String(Sound.enabled)));
    $("sound-label").textContent = Sound.enabled ? "Sound on" : "Sound off";
    $("welcome-sound-label").textContent = Sound.enabled ? "Sound on" : "Sound off";
  }
  soundBtns.forEach((b) => b.addEventListener("click", () => { Sound.set(!Sound.enabled); renderSound(); }));
  renderSound();

  // ---------- flag captured ----------
  function openDialog(d) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); }
  function closeDialog(d) { if (typeof d.close === "function" && d.open) d.close(); else d.removeAttribute("open"); }
  const finaleDlg = $("finale");
  const finaleScene = Scene.finale($("finale-scene"));
  const finaleBoard = Scene.board($("finale-board"));
  boards.push(finaleBoard);
  const confettiBox = el("div", {cls: "confetti-box", attrs: {"aria-hidden": "true"}}, finaleDlg);
  const FLAG_FACE = {top: "ENG-17 · GREYHARBOUR", main: "READY FOR APPROVED CHECKS", icon: "key", stamp: "CLEARED", status: "published", key: "flag"};
  let flagRevealed = false;
  let currentFlag = "";
  function openFinale() {
    const rec = record_();
    if (!rec || finaleDlg.open) return;
    currentFlag = rec.flag;
    $("finale-rank").textContent = rec.rank.title;
    $("finale-rank-line").textContent = rec.rank.line;
    $("copy-label").textContent = "Copy";
    const stats = $("finale-stats");
    stats.replaceChildren();
    [["Time", formatTime(rec.seconds)], ["Commands", String(rec.commands)], ["Checker runs", String(rec.checks)], ["Mistakes", String(rec.mistakes)], ["Hints", String(rec.hints)]].forEach(([k, v]) => {
      const d = el("div", null, stats);
      el("dt", {text: k}, d);
      el("dd", {text: v}, d);
    });
    $("flag-code").textContent = "";
    openDialog(finaleDlg);
    finaleDlg.scrollTop = 0;
    $("finale-close").focus({preventScroll: true});
    replay(finaleDlg, "play");
    finaleBoard.set("before", false);
    finaleScene.play();
    Scene.confetti(confettiBox, 70);
    window.setTimeout(() => { finaleBoard.show(FLAG_FACE, true); Sound.play("fanfare"); }, calm() ? 0 : 450);
    if (flagRevealed) $("flag-code").textContent = rec.flag;
    else window.setTimeout(() => Scene.decode($("flag-code"), rec.flag), calm() ? 0 : 1100);
    flagRevealed = true;
    announce(`Flag captured. Your flag is ${rec.flag.split("").join(" ")}. Rank: ${rec.rank.title}. Time ${formatTime(rec.seconds)}.`);
  }
  function onFinaleClose() {
    finaleScene.stop();
    confettiBox.replaceChildren();
    if (!$("closing").hidden) $("show-flag").focus(); else $("main").focus();
  }
  finaleDlg.addEventListener("close", onFinaleClose);
  $("finale-close").addEventListener("click", () => closeDialog(finaleDlg));
  $("finale-replay").addEventListener("click", () => resetRoom(() => closeDialog(finaleDlg)));
  $("show-flag").addEventListener("click", openFinale);
  $("copy-flag").addEventListener("click", () => {
    const label = $("copy-label");
    const code = $("flag-code");
    code.textContent = currentFlag;
    const fallback = () => {
      const range2 = document.createRange();
      range2.selectNodeContents(code);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range2);
      label.textContent = "Selected: press Ctrl+C";
    };
    if (navigator.clipboard && window.isSecureContext !== false) {
      navigator.clipboard.writeText(currentFlag).then(() => { label.textContent = "Copied"; announce("Flag copied."); }, fallback);
    } else fallback();
  });

  // ---------- welcome page ----------
  const welcome = $("welcome");
  const welcomeScene = Scene.van($("welcome-stage"), {bare: true});
  const welcomeTitle = $("welcome-title");
  const TITLE = "Keys to the City";
  const pageParts = () => [document.querySelector(".topbar"), $("queue-strip"), $("main"), document.querySelector(".footer"), document.querySelector(".skip")];
  let welcomeTimers = [];
  function playWelcome() {
    welcomeTimers.forEach(clearTimeout);
    welcome.classList.remove("leaving");
    welcome.hidden = false;
    document.body.classList.add("welcoming");
    pageParts().forEach((part) => { part.inert = true; });
    if (document.visibilityState === "hidden") {
      welcome.classList.remove("play");
      document.addEventListener("visibilitychange", () => { if (!welcome.hidden && !welcome.classList.contains("leaving")) playWelcome(); }, {once: true});
      return;
    }
    replay(welcome, "play");
    welcomeScene.play();
    welcomeBoard.set("muted", false);
    welcomeTitle.textContent = calm() ? TITLE : "";
    $("welcome-skip").focus();
    if (!calm()) {
      welcomeTimers = [
        window.setTimeout(() => Scene.decode(welcomeTitle, TITLE, null, "KEYSTOHCI17#%$"), 3000),
        window.setTimeout(() => welcomeBoard.show({top: "6 SYSTEMS · 1 LETTER", main: "WHO GAVE YOU PERMISSION?", icon: "key", stamp: "ASK", status: "held", key: "q"}, true), 4600),
        window.setTimeout(() => { if (!welcome.hidden && document.activeElement === $("welcome-skip")) $("welcome-enter").focus(); }, 4200),
      ];
    } else $("welcome-enter").focus();
  }
  function closeWelcome() {
    if (welcome.hidden || welcome.classList.contains("leaving")) return;
    welcomeTimers.forEach(clearTimeout);
    welcomeTitle.textContent = TITLE;
    welcome.classList.add("leaving");
    pageParts().forEach((part) => { part.inert = false; });
    Sound.play("doors");
    window.setTimeout(() => {
      welcome.hidden = true;
      welcome.classList.remove("leaving", "play");
      document.body.classList.remove("welcoming");
      welcomeScene.stop();
    }, calm() ? 0 : 1000);
    replay(document.body, "arrive");
    window.scrollTo(0, 0);
    if (S.stage === "briefing") $("start").focus({preventScroll: true});
    else input.focus({preventScroll: true});
    showSignature();
  }
  $("welcome-enter").addEventListener("click", closeWelcome);
  $("welcome-skip").addEventListener("click", closeWelcome);
  $("replay-intro-footer").addEventListener("click", playWelcome);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !welcome.hidden) { event.preventDefault(); closeWelcome(); }
  });

  // ---------- signature ----------
  const signature = $("signature");
  const canPop = typeof signature.showPopover === "function";
  if (!canPop) signature.removeAttribute("popover");
  function showSignature(animate = true) {
    if (canPop) {
      if (signature.matches(":popover-open")) signature.hidePopover();
      signature.showPopover();
    }
    if (animate) replay(signature, "reveal");
  }
  signature.addEventListener("mouseenter", () => replay(signature, "reveal"));
  new MutationObserver(() => { if (finaleDlg.open) showSignature(false); }).observe(finaleDlg, {attributes: true, attributeFilter: ["open"]});

  // ---------- keep the queue strip and stage below the top bar at any width ----------
  const topbar = document.querySelector(".topbar");
  function measureBars() {
    document.documentElement.style.setProperty("--top-h", `${Math.round(topbar.getBoundingClientRect().height)}px`);
    const strip = $("queue-strip");
    if (!strip.hidden) document.documentElement.style.setProperty("--strip-h", `${Math.round(strip.getBoundingClientRect().height)}px`);
  }
  // The docked terminal (small screens) reserves its height at the bottom of the page.
  const dock = $("term-dock");
  function measureDock() {
    const docked = getComputedStyle(dock).position === "fixed";
    document.documentElement.style.setProperty("--dock-h", docked ? `${Math.round(dock.getBoundingClientRect().height)}px` : "0px");
  }
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(measureBars); ro.observe(topbar); ro.observe($("queue-strip"));
    new ResizeObserver(measureDock).observe(dock);
  }
  window.addEventListener("resize", measureDock);
  $("term-toggle").addEventListener("click", () => {
    const folded = dock.classList.toggle("folded");
    $("term-toggle").textContent = folded ? "Show" : "Hide";
    $("term-toggle").setAttribute("aria-expanded", String(!folded));
    if (!folded) input.focus({preventScroll: true});
    measureDock();
  });
  window.addEventListener("resize", measureBars);

  // ---------- restore and go ----------
  refreshLive();
  if (!S.verified) recheck();
  setCam(S.camOff);
  renderRadio(false);
  restoreTranscript();
  renderAll();
  renderEditor(false);
  if (S.selected) cityMap.select(S.selected, false);
  restoreVan();
  showSignature();
  playWelcome();
})();
