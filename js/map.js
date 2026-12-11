/*
 * Keys to the City - the city map
 * Draws evidence/assets.csv on a picture of Greyharbour. The map is an inventory: it shows who
 * claims to own each system and where it runs. It shows a scope decision only after the learner's
 * own plan has been verified, and it never contacts anything.
 */
window.KCMap = (() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const calm = () => window.KCScene.calm();
  const W = 1000;
  const H = 620;

  function el(tag, cls, parent, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    if (parent) parent.append(node);
    return node;
  }
  function svg(tag, attrs, parent, text) {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
    if (text != null) node.textContent = text;
    if (parent) parent.append(node);
    return node;
  }

  // evidence/assets.csv has no quoted commas, so one split per line is enough.
  function parseAssets(text) {
    const [head, ...rows] = text.trim().split(/\r?\n/).map((l) => l.split(","));
    return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] || ""])));
  }
  const ASSETS = parseAssets(window.KC_FILES["evidence/assets.csv"].text);

  // The system named in the simulated stop report: the ticketing web application.
  const SITE = (ASSETS.find((a) => /web application/i.test(a.description)) || {}).asset_id;

  const AT = {
    "TKT-STAGE": [560, 150, "screen"], "API-STAGE": [716, 246, "api"], "TKT-PROD": [330, 146, "ticket"],
    "PAY-PARTNER": [858, 414, "card"], "GATE-CTRL": [636, 470, "gate"], "SIGN-DEMO": [872, 128, "sign"],
  };
  const VAN = [130, 498];
  const CONSOLE = [420, 338];
  const GLYPH = {
    screen: "M-11 -8H11V6H-11ZM-5 11H5M0 6V11", api: "M-4 -9L-11 0L-4 9M4 -9L11 0L4 9", ticket: "M-12 -7H12V-2A3 3 0 0 0 12 4V8H-12V4A3 3 0 0 0 -12 -2ZM3 -7V8",
    card: "M-12 -8H12V8H-12ZM-12 -3H12M-8 4H-2", gate: "M-11 9V-8M11 9V-8M-11 -4H11M-11 3H11M-4 -8V9M4 -8V9", sign: "M-12 -9H12V4H-12ZM0 4V11M-7 -2H7",
  };

  function drawCity(world) {
    svg("rect", {x: -400, y: -300, width: 1800, height: 1220, class: "m-land"}, world);
    // Sea, quay and piers.
    svg("path", {d: "M-400 560C-200 552 -60 590 40 596S260 566 380 590S640 640 780 606S1080 560 1400 590V1000H-400Z", class: "m-sea"}, world);
    svg("path", {d: "M-400 560C-200 552 -60 590 40 596S260 566 380 590S640 640 780 606S1080 560 1400 590", class: "m-shore"}, world);
    svg("path", {d: "M250 578L230 660M470 600L486 690M900 590L930 668", class: "m-pier"}, world);
    // Streets: a few wide ones, many small ones.
    const streets = svg("g", {class: "m-streets"}, world);
    ["M-400 250C-100 230 160 290 420 338S860 350 1400 250", "M130 -300C150 -60 110 220 130 498", "M420 -300C400 0 440 200 420 338S520 520 520 596", "M-400 498C-100 480 40 500 130 498S420 440 636 470S1000 480 1400 430",
      "M716 -300C700 -60 740 110 716 246S770 420 780 606", "M-400 60C0 40 260 100 560 150S1000 60 1400 110"].forEach((d) => svg("path", {d, class: "m-road wide"}, streets));
    ["M-400 380C-60 370 60 392 270 400S380 372 420 338", "M270 -300C250 -40 290 250 270 590", "M560 150C590 240 600 350 636 470", "M872 -300C880 -60 856 300 858 600", "M560 150C640 196 680 210 716 246", "M716 246C780 300 820 360 858 414",
      "M330 -300V146C350 230 400 280 420 338", "M-40 -300V590", "M1010 -300C990 40 1030 300 1000 590", "M560 -300V150", "M130 150C240 120 300 150 330 146"].forEach((d) => svg("path", {d, class: "m-road"}, streets));
    // Blocks of buildings, tucked between the streets.
    const blocks = svg("g", {class: "m-blocks"}, world);
    const rnd = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < 120; i += 1) {
      const x = -300 + (i % 20) * 80 + rnd(i, 2) * 26;
      const y = -240 + Math.floor(i / 20) * 130 + rnd(i, 3) * 50;
      if (y > 530) continue;
      svg("rect", {x: x.toFixed(0), y: y.toFixed(0), width: (20 + rnd(i, 5) * 34).toFixed(0), height: (16 + rnd(i, 7) * 34).toFixed(0), rx: 2, transform: `rotate(${(rnd(i, 11) * 14 - 7).toFixed(1)} ${x.toFixed(0)} ${y.toFixed(0)})`}, blocks);
    }
    svg("text", {x: 70, y: 648, class: "m-name sea"}, world, "GREY HARBOUR");
    svg("text", {x: 172, y: 66, class: "m-name"}, world, "OLD TOWN");
    svg("text", {x: 842, y: 528, class: "m-name"}, world, "EAST QUAY");
    // Gullwing House.
    const v = svg("g", {class: "m-venue", transform: "translate(520 404)"}, world);
    svg("path", {d: "M-84 -12C-52 -34 -22 -38 0 -24C22 -38 52 -34 84 -12L78 34H-78Z"}, v);
    svg("text", {x: 0, y: 14, "text-anchor": "middle"}, v, "GULLWING HOUSE");
  }

  /*
   * opts: interactive (pan, zoom, select), onSelect(id)
   * api:  select(id), view("owner"|"environment"|"scope"), plan(plan or null), moment(0|1|2), describe()
   */
  function create(root, opts = {}) {
    root.classList.add("citymap");
    root.replaceChildren();
    const s = svg("svg", {viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true", focusable: "false", class: "m-svg"}, root);
    const world = svg("g", {class: "m-world"}, s);
    drawCity(world);

    const route = svg("g", {class: "m-routes"}, world);
    svg("path", {d: `M${VAN[0]} ${VAN[1]}C230 482 260 440 270 400S380 372 ${CONSOLE[0]} ${CONSOLE[1]}`, class: "m-route", pathLength: 100}, route);
    const legNodes = [];

    const vanG = svg("g", {class: "m-van", transform: `translate(${VAN[0]} ${VAN[1]})`}, world);
    svg("circle", {r: 24, class: "m-ping"}, vanG);
    svg("circle", {r: 17, class: "m-disc"}, vanG);
    svg("path", {d: "M-10 5V-5H4L10 0V5ZM4 -5V0H10", class: "m-ico"}, vanG);
    svg("text", {y: 38, "text-anchor": "middle", class: "m-lab"}, vanG, "YOU · VAN");
    const conG = svg("g", {class: "m-console", transform: `translate(${CONSOLE[0]} ${CONSOLE[1]})`}, world);
    svg("rect", {x: -15, y: -15, width: 30, height: 30, rx: 6, class: "m-disc"}, conG);
    svg("path", {d: "M-8 -7H8V5H-8ZM-4 9H4", class: "m-ico"}, conG);
    svg("text", {y: -23, "text-anchor": "middle", class: "m-lab"}, conG, "ASSESSMENT CONSOLE");

    const pins = {};
    ASSETS.forEach((a) => {
      const [x, y, icon] = AT[a.asset_id];
      const g = svg("g", {class: "m-pin", transform: `translate(${x} ${y})`, "data-asset": a.asset_id}, world);
      svg("circle", {r: 34, class: "m-halo"}, g);
      svg("circle", {r: 21, class: "m-disc"}, g);
      svg("path", {d: GLYPH[icon], class: "m-ico"}, g);
      const tagG = svg("g", {class: "m-tag", transform: "translate(0 50)"}, g);
      const w = 128;
      svg("rect", {x: -w / 2, y: -15, width: w, height: 38, rx: 7, class: "m-tagbox"}, tagG);
      svg("text", {y: 0, "text-anchor": "middle", class: "m-id"}, tagG, a.asset_id);
      const sub = svg("text", {y: 15, "text-anchor": "middle", class: "m-sub"}, tagG, "");
      pins[a.asset_id] = {g, sub, a, x, y};
    });

    let selected = null;
    let view = "owner";
    let plan = null;     // {ids: [...], reasons: {id: reason}} from the learner's own verified plan
    let moment = 0;      // 0 before the window, 1 inside it, 2 stop condition reported
    const cam = {x: 0, y: 0, z: 1};
    const MAX_Z = 3;

    const scopeOf = (id) => {
      if (!plan) return {key: "unknown", text: "Not verified"};
      if (!plan.ids.includes(id)) return {key: "out", text: "Excluded"};
      if (moment === 2 && id === SITE) return {key: "pause", text: "In scope · paused"};
      return {key: "in", text: "In scope"};
    };
    function paint() {
      root.dataset.view = view;
      root.dataset.plan = plan ? "yes" : "no";
      root.dataset.moment = String(moment);
      Object.entries(pins).forEach(([id, p]) => {
        const scope = scopeOf(id);
        p.g.dataset.owner = p.a.owner === "Promoter Ticketing" ? "promoter" : p.a.owner === "FablePay" ? "partner" : "venue";
        p.g.dataset.env = p.a.environment;
        p.g.dataset.scope = scope.key;
        p.g.classList.toggle("is-selected", id === selected);
        p.sub.textContent = {owner: p.a.owner, environment: p.a.environment === "staging" ? "staging" : "production · live", scope: scope.text}[view];
      });
      if (plan && !legNodes.length) {
        plan.ids.filter((id) => pins[id]).forEach((id, i) => {
          const {x, y} = pins[id];
          const d = `M${CONSOLE[0]} ${CONSOLE[1]}C${(CONSOLE[0] + (x - CONSOLE[0]) * 0.45).toFixed(0)} ${(CONSOLE[1] + 8).toFixed(0)} ${x - 18} ${(y + (CONSOLE[1] - y) * 0.55).toFixed(0)} ${x} ${y}`;
          const n = svg("path", {d, class: "m-route leg", pathLength: 100}, route);
          n.dataset.asset = id;
          n.style.setProperty("--i", String(i + 1));
          legNodes.push(n);
        });
      }
      if (!plan) legNodes.splice(0).forEach((n) => n.remove());
    }

    function place() {
      const maxX = (W * (cam.z - 1)) / 2 + 130;
      const maxY = (H * (cam.z - 1)) / 2 + 90;
      cam.x = Math.max(-maxX, Math.min(maxX, cam.x));
      cam.y = Math.max(-maxY, Math.min(maxY, cam.y));
      world.setAttribute("transform", `translate(${(W / 2 + cam.x).toFixed(1)} ${(H / 2 + cam.y).toFixed(1)}) scale(${cam.z.toFixed(3)}) translate(${-W / 2} ${-H / 2})`);
      world.style.setProperty("--iz", (1 / Math.sqrt(cam.z)).toFixed(3));
      if (opts.interactive) aim();
    }
    // The system nearest to the middle of the view, if it is close enough to be "under" the reticle.
    let under = null;
    let reticle = null;
    let readout = null;
    function aim() {
      const cx = W / 2 - cam.x / cam.z;
      const cy = H / 2 - cam.y / cam.z;
      let best = null;
      let dist = 70 / Math.sqrt(cam.z);
      Object.entries(pins).forEach(([id, p]) => { const d = Math.hypot(p.x - cx, p.y - cy); if (d < dist) { dist = d; best = id; } });
      under = best;
      if (reticle) reticle.classList.toggle("on", Boolean(best));
      if (readout) readout.textContent = best ? `Centre: ${best}. Press Enter to inspect it.` : "Centre: no system";
    }
    function centreOn(id) {
      const p = pins[id];
      if (!p || cam.z === 1) return;
      cam.x = -(p.x - W / 2) * cam.z;
      cam.y = -(p.y - H / 2) * cam.z;
      place();
    }
    function select(id, tell = true) {
      selected = id;
      paint();
      if (tell && opts.onSelect) opts.onSelect(id);
    }

    if (opts.interactive) {
      root.tabIndex = 0;
      root.setAttribute("role", "application");
      root.setAttribute("aria-roledescription", "map");
      root.setAttribute("aria-label", "City map with six systems. Arrow keys move the map, plus and minus zoom, Enter inspects the system in the centre. The same systems are in the list beside the map.");
      reticle = el("span", "m-reticle", root);
      reticle.setAttribute("aria-hidden", "true");
      const tools = el("div", "m-tools", root);
      const btn = (text, label, fn) => { const b = el("button", "m-tool", tools, text); b.type = "button"; b.setAttribute("aria-label", label); b.addEventListener("click", fn); return b; };
      const zoom = (f) => { const z = Math.max(1, Math.min(MAX_Z, cam.z * f)); cam.x *= z / cam.z; cam.y *= z / cam.z; cam.z = z; place(); };
      btn("+", "Zoom in", () => zoom(1.35));
      btn("−", "Zoom out", () => zoom(1 / 1.35));
      btn("⤢", "Show the whole map", () => { cam.x = 0; cam.y = 0; cam.z = 1; place(); });
      readout = el("p", "m-readout", root, "");
      readout.setAttribute("role", "status");
      root.addEventListener("keydown", (e) => {
        if (e.target !== root) return;
        const step = e.shiftKey ? 120 : 42;
        const move = {ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step]}[e.key];
        if (move) { e.preventDefault(); cam.x += move[0]; cam.y += move[1]; place(); } else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoom(1.35); } else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoom(1 / 1.35); } else if (e.key === "0") { e.preventDefault(); cam.x = 0; cam.y = 0; cam.z = 1; place(); } else if ((e.key === "Enter" || e.key === " ") && under) { e.preventDefault(); select(under); }
      });
      // Drag to pan. A short press without movement selects a system.
      let drag = null;
      s.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        const pin = e.target.closest("[data-asset]");
        drag = {x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, pin: pin ? pin.dataset.asset : null, moved: false, id: e.pointerId};
      });
      s.addEventListener("pointermove", (e) => {
        if (!drag || drag.id !== e.pointerId) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        if (!drag.moved) { drag.moved = true; s.setPointerCapture(e.pointerId); root.classList.add("dragging"); }
        const r = root.getBoundingClientRect();
        const k = Math.min(W / r.width, H / r.height);
        cam.x = drag.cx + dx * k;
        cam.y = drag.cy + dy * k;
        place();
      });
      const end = () => { if (drag && !drag.moved && drag.pin) select(drag.pin); drag = null; root.classList.remove("dragging"); };
      s.addEventListener("pointerup", end);
      s.addEventListener("pointercancel", () => { drag = null; root.classList.remove("dragging"); });
    }

    place();
    paint();
    return {
      ASSETS,
      select: (id, tell) => { select(id, tell); centreOn(id); },
      view(v) { view = v; paint(); },
      plan(p) { plan = p; paint(); if (!calm() && p) { root.classList.remove("draw"); void root.offsetWidth; root.classList.add("draw"); } },
      moment(m) { moment = m; paint(); },
      scopeOf,
      reset() { selected = null; plan = null; moment = 0; view = "owner"; cam.x = 0; cam.y = 0; cam.z = 1; place(); paint(); },
      describe() {
        return ASSETS.map((a) => `${a.asset_id}: ${scopeOf(a.asset_id).text}`).join(". ") + ".";
      },
    };
  }

  return {create, ASSETS, SITE};
})();
