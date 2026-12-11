/*
 * Keys to the City - the view from the van, the sign board and the finale
 * Purely visual: original vector artwork built with createElement/createElementNS only.
 * The van scene is live: it shows what you type, what the checker says, who is talking and the
 * state of the engagement (planning, approved, window, pause, ready).
 * With reduced motion every change is instant and nothing loops.
 */
window.KCScene = (() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const calmQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const calm = () => calmQuery.matches;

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
  // Deterministic "random" so the artwork is identical on every load.
  const rnd = (i, salt = 1) => { const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); };

  // ---------- the sign board (dot matrix) ----------
  const FACES = {
    muted: {top: "ENG-17 · PLANNING", main: "FIELD WORK ON HOLD", icon: "hold", stamp: "HOLD", status: "held"},
    reviewing: {top: "ENG-17 · PLAN CHECK", main: "FIX THE PLAN", icon: "search", stamp: "REVIEW", status: "held"},
    before: {top: "PLAN APPROVED", main: "ASSESSMENT ON HOLD", icon: "hold", stamp: "HOLD", status: "held"},
    inside: {top: "WINDOW OPEN", main: "APPROVED CHECKS MAY PROCEED", icon: "check", stamp: "OPEN", status: "published"},
    stop: {top: "PAUSE WORK", main: "CONTACT THE COORDINATOR", icon: "stop", stamp: "PAUSE", status: "held"},
    ready: {top: "ENG-17 · HANDED OVER", main: "READY FOR APPROVED CHECKS", icon: "key", stamp: "READY", status: "published"},
  };
  const ICONS = {
    hold: "M13 8v24M27 8v24",
    search: "M17 7a10 10 0 1 0 0 20a10 10 0 0 0 0-20zM24 24l9 9",
    check: "M8 21l8 8 16-17",
    stop: "M14 6h12l8 8v12l-8 8H14l-8-8V14zM20 13v9M20 27v.5",
    key: "M13 13a7 7 0 1 0 .1 14a7 7 0 0 0 0-14zM20 20h15M29 20v7M35 20v5",
  };
  function board(root) {
    root.replaceChildren();
    const frame = el("div", "board-frame", root);
    const head = el("div", "board-head", frame);
    el("span", "board-id", head, "GREYHARBOUR · GULLWING HOUSE");
    el("span", "board-clock", head, "21:10");
    const face = el("div", "board-face", frame);
    const iconBox = el("span", "board-arrow", face);
    const iconPath = svg("path", {d: ICONS.hold}, svg("svg", {viewBox: "0 0 40 40", "aria-hidden": "true"}, iconBox));
    const lines = el("div", "board-lines", face);
    const top = el("div", "board-line board-top", lines);
    const main = el("div", "board-line board-main", lines);
    const stamp = el("span", "board-stamp", frame);
    el("span", "board-scan", frame);
    let current = null;
    function write(line, text, animate) {
      line.replaceChildren();
      let i = 0;
      text.split(" ").forEach((word, w) => {
        if (w) { el("span", "cell gap", line, " "); i += 1; }
        const group = el("span", "word", line);
        [...word].forEach((ch) => {
          const cell = el("span", "cell", group, ch);
          cell.style.setProperty("--i", String(i));
          if (animate) cell.classList.add("flip");
          i += 1;
        });
      });
    }
    return {
      set(state, animate = true) { this.show(Object.assign({key: state}, FACES[state] || FACES.muted), animate); },
      show(f, animate = true) {
        const key = f.key || f.main;
        if (key === current) return;
        const go = animate && !calm() && current !== null;
        root.dataset.status = f.status || "held";
        write(top, f.top, go);
        write(main, f.main, go);
        iconPath.setAttribute("d", ICONS[f.icon] || ICONS.hold);
        stamp.textContent = f.stamp;
        if (go) { root.classList.remove("changed"); void root.offsetWidth; root.classList.add("changed"); }
        current = key;
      },
      clock(text) { head.querySelector(".board-clock").textContent = text; },
      text() { return `${top.textContent}. ${main.textContent}. ${stamp.textContent}.`; },
    };
  }

  // ====================================================================================
  // The live scene: Gullwing House through the windshield of the service van
  // ====================================================================================
  const W = 1200;
  const H = 700;
  let instances = 0;

  function grad(defs, id, stops, attrs = {x1: 0, y1: 0, x2: 0, y2: 1}, kind = "linearGradient") {
    const g = svg(kind, Object.assign({id}, attrs), defs);
    stops.forEach(([offset, color, opacity]) => svg("stop", Object.assign({offset, "stop-color": color}, opacity != null ? {"stop-opacity": opacity} : {}), g));
  }

  function person(parent, x, y, scale, i) {
    // A guest in the queue: coat, head and an umbrella. Outer group places it, inner group moves.
    const g = svg("g", {class: "v-guest"}, svg("g", {transform: `translate(${x} ${y}) scale(${scale})`}, parent));
    g.style.setProperty("--d", `${(-rnd(i, 5) * 4).toFixed(2)}s`);
    const coats = ["#26323b", "#39302a", "#2c3a30", "#41303a", "#2b2f45"];
    svg("path", {d: "M-9 0V-22M9 0V-22", stroke: "#10151a", "stroke-width": 8, "stroke-linecap": "round"}, g);
    svg("path", {d: "M-15 -18C-17 -48 -12 -58 0 -58S17 -48 15 -18Z", fill: coats[i % coats.length]}, g);
    svg("circle", {cx: 0, cy: -67, r: 9, fill: ["#c99a78", "#8d5f44", "#e0b592", "#6f4a35"][i % 4]}, g);
    svg("path", {d: "M-10 -68C-10 -80 10 -80 10 -68C6 -73 -6 -73 -10 -68Z", fill: ["#1b1714", "#4a2e1c", "#2a2320"][i % 3]}, g);
    if (i % 3 !== 2) {
      svg("path", {d: "M12 -46V-96", stroke: "#6d7a80", "stroke-width": 2.5}, g);
      svg("path", {d: "M-24 -90C-20 -116 44 -116 48 -90C40 -96 32 -96 28 -90C22 -96 4 -96 0 -90C-6 -96 -16 -96 -24 -90Z", fill: ["#7b2f3a", "#2f5a6b", "#8a6a2c", "#3d4f5c"][i % 4]}, g);
    }
  }

  function coordinator(parent) {
    const at = svg("g", {transform: "translate(846 566) scale(1.22)"}, parent);
    svg("ellipse", {cx: 0, cy: 2, rx: 34, ry: 6, fill: "#000", opacity: 0.45}, at);
    const g = svg("g", {class: "v-noor"}, at);
    svg("path", {d: "M-10 0L-8 -46M11 0L8 -46", stroke: "#161c22", "stroke-width": 12, "stroke-linecap": "round"}, g);
    // Coat with a hi-vis vest over it.
    svg("path", {d: "M-22 -38C-25 -78 -21 -106 0 -108C21 -106 25 -78 22 -38Z", fill: "#1f2a33"}, g);
    svg("path", {d: "M-17 -42C-19 -76 -16 -102 0 -104C16 -102 19 -76 17 -42Z", class: "v-vest"}, g);
    svg("path", {d: "M-18 -62H18M-18 -78H18", stroke: "#f2f6ee", "stroke-width": 4.5, opacity: 0.85}, g);
    svg("path", {d: "M0 -103V-42", stroke: "#2b3a12", "stroke-width": 1.5}, g);
    // Head: hood down, short hair, calm face.
    const head = svg("g", {class: "v-head"}, g);
    svg("path", {d: "M-6 -112H6V-102H-6Z", fill: "#a8754f"}, head);
    svg("ellipse", {cx: 0, cy: -122, rx: 12.5, ry: 14.5, fill: "#b98359"}, head);
    svg("path", {d: "M-14 -122C-16 -142 16 -142 14 -121C12 -130 4 -133 -3 -132C-9 -131 -12 -128 -14 -122Z", fill: "#221a17"}, head);
    svg("path", {d: "M-7 -126H-3M3 -126H7", stroke: "#221a17", "stroke-width": 1.8, "stroke-linecap": "round"}, head);
    const eyes = svg("g", {class: "v-eyes"}, head);
    svg("circle", {cx: -5, cy: -121.5, r: 1.6, fill: "#16100d"}, eyes);
    svg("circle", {cx: 5, cy: -121.5, r: 1.6, fill: "#16100d"}, eyes);
    svg("ellipse", {cx: 0, cy: -114, rx: 3.6, ry: 1.2, fill: "#5d2f25", class: "v-mouth"}, head);
    // Radio hand, raised when talking.
    const arm = svg("g", {class: "v-arm"}, g);
    svg("path", {d: "M-17 -92C-32 -84 -33 -74 -24 -70", fill: "none", stroke: "#1f2a33", "stroke-width": 10, "stroke-linecap": "round"}, arm);
    svg("path", {d: "M-24 -71L-17 -98", fill: "none", stroke: "#1f2a33", "stroke-width": 9, "stroke-linecap": "round"}, arm);
    svg("rect", {x: -22, y: -116, width: 9, height: 19, rx: 2, fill: "#0c0f11", stroke: "#4a565c"}, arm);
    svg("path", {d: "M-19 -116V-130", stroke: "#4a565c", "stroke-width": 2}, arm);
    svg("circle", {cx: -17.5, cy: -111, r: 1.8, class: "v-radio-led"}, arm);
    // Other arm holds the umbrella.
    svg("path", {d: "M17 -90C29 -84 28 -78 26 -90", fill: "none", stroke: "#1f2a33", "stroke-width": 10, "stroke-linecap": "round"}, g);
    svg("path", {d: "M27 -84V-172", stroke: "#89969c", "stroke-width": 3}, g);
    svg("path", {d: "M-36 -160C-30 -202 80 -202 88 -160C78 -169 62 -169 54 -160C44 -169 12 -169 2 -160C-8 -169 -26 -169 -36 -160Z", class: "v-brolly"}, g);
    svg("path", {d: "M27 -192C10 -186 2 -174 2 -160M27 -192C44 -186 54 -174 54 -160", fill: "none", stroke: "#0b1006", "stroke-width": 1.2, opacity: 0.5}, g);
    return at;
  }

  function buildWorld(root, id) {
    const s = svg("svg", {viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid slice", class: "v-svg", "aria-hidden": "true", focusable: "false"}, root);
    const defs = svg("defs", {}, s);
    const u = (name) => `${id}-${name}`;
    const url = (name) => `url(#${u(name)})`;
    grad(defs, u("sky"), [[0, "#05080d"], [0.45, "#0c1620"], [0.8, "#1b2a30"], [1, "#2a3a35"]]);
    grad(defs, u("road"), [[0, "#141a1c"], [1, "#07090a"]]);
    grad(defs, u("facade"), [[0, "#232b30"], [1, "#151b1e"]]);
    grad(defs, u("warm"), [[0, "#ffd79a"], [1, "#e88d3a"]]);
    grad(defs, u("beam"), [[0, "#a9ff42", 0.55], [1, "#a9ff42", 0]], {x1: 0, y1: 1, x2: 0, y2: 0});
    grad(defs, u("beam2"), [[0, "#9fc2dc", 0.5], [1, "#9fc2dc", 0]], {x1: 0, y1: 1, x2: 0, y2: 0});
    grad(defs, u("house"), [[0, "#fff3c9", 0.75], [1, "#fff3c9", 0]], {x1: 0, y1: 0, x2: 1, y2: 0});
    grad(defs, u("glow"), [[0, "#ffb45c", 0.75], [1, "#ffb45c", 0]], {cx: 0.5, cy: 0.5, r: 0.5}, "radialGradient");
    grad(defs, u("lamp"), [[0, "currentColor", 0.85], [1, "currentColor", 0]], {cx: 0.5, cy: 0.5, r: 0.5}, "radialGradient");
    grad(defs, u("cone"), [[0, "#ffd79a", 0.4], [1, "#ffd79a", 0]]);
    grad(defs, u("refl"), [[0, "#ffffff", 0.9], [1, "#ffffff", 0]]);
    grad(defs, u("dash"), [[0, "#14191b"], [0.25, "#0c1011"], [1, "#050606"]]);
    grad(defs, u("glass"), [[0, "#0a1216", 0.45], [0.4, "#0a1216", 0], [1, "#0a1216", 0.2]]);
    const mask = svg("mask", {id: u("fade")}, defs);
    svg("rect", {x: 0, y: 520, width: W, height: 120, fill: url("refl")}, mask);

    const far = svg("g", {class: "v-far"}, s);
    const mid = svg("g", {class: "v-mid"}, s);
    const near = svg("g", {class: "v-near"}, s);
    const cab = svg("g", {class: "v-cab"}, s);

    // ----- sky, clouds, skyline, harbour -----
    svg("rect", {x: -60, y: -60, width: W + 120, height: 640, fill: url("sky")}, far);
    svg("rect", {x: -60, y: -60, width: W + 120, height: 640, class: "v-flash"}, far);
    const clouds = svg("g", {class: "v-clouds"}, far);
    for (let i = 0; i < 9; i += 1) {
      svg("ellipse", {cx: (i * 190 - 120).toFixed(0), cy: (50 + rnd(i, 3) * 120).toFixed(0), rx: (130 + rnd(i, 7) * 90).toFixed(0), ry: (20 + rnd(i, 9) * 20).toFixed(0), fill: i % 2 ? "#1a262d" : "#131d24", opacity: 0.55}, clouds);
    }
    svg("rect", {x: -60, y: 396, width: 420, height: 130, fill: "#0d171c"}, far);      // the harbour
    for (let i = 0; i < 16; i += 1) {
      const g = svg("path", {d: `M${(-40 + rnd(i, 11) * 380).toFixed(0)} ${(404 + rnd(i, 13) * 100).toFixed(0)}h${(14 + rnd(i, 17) * 34).toFixed(0)}`, class: "v-glint"}, far);
      g.style.setProperty("--d", `${(-rnd(i, 19) * 5).toFixed(2)}s`);
    }
    // The lighthouse and its sweeping beam.
    const lh = svg("g", {transform: "translate(122 398)"}, far);
    const sweep = svg("g", {transform: "translate(0 -152)"}, lh);
    svg("path", {d: "M0 0L760 -58V58Z", class: "v-sweep", fill: url("house")}, sweep);
    svg("path", {d: "M-40 8C-24 -8 26 -8 46 8Z", fill: "#111a1e"}, lh);
    svg("path", {d: "M-15 2L-9 -138H9L15 2Z", fill: "#c8d0cf"}, lh);
    svg("path", {d: "M-13.6 -32H13.6L12.4 -62H-12.4ZM-11.4 -90H11.4L10.2 -118H-10.2Z", fill: "#8f3b36"}, lh);
    svg("rect", {x: -13, y: -142, width: 26, height: 5, fill: "#27323a"}, lh);
    svg("rect", {x: -8, y: -161, width: 16, height: 19, fill: "#fff3c9", class: "v-lantern"}, lh);
    svg("path", {d: "M-11 -161L0 -174L11 -161Z", fill: "#27323a"}, lh);
    // A distant skyline on both sides.
    for (let i = 0; i < 20; i += 1) {
      const x = i < 6 ? 170 + i * 34 : 830 + (i - 6) * 30;
      const h = 70 + rnd(i, 23) * 130;
      svg("rect", {x, y: 420 - h, width: 32, height: h + 100, fill: i % 2 ? "#0e171c" : "#101b21"}, far);
      for (let k = 0; k < 6; k += 1) {
        if (rnd(i * 7 + k, 29) < 0.42) continue;
        const win = svg("rect", {x: x + 6 + (k % 2) * 13, y: 432 - h + Math.floor(k / 2) * 24, width: 6, height: 8, class: `v-win${rnd(i + k, 31) > 0.8 ? " flick" : ""}`}, far);
        win.style.setProperty("--d", `${(-rnd(k + i, 37) * 6).toFixed(2)}s`);
      }
    }

    // ----- Gullwing House -----
    const venue = svg("g", {class: "v-venue"}, mid);
    // Rooftop show: beams first, behind the building.
    [[470, -16, 0], [560, 8, 1], [650, -6, 0], [742, 18, 1]].forEach(([x, a, alt], i) => {
      const b = svg("path", {d: "M-5 0L-44 -330H44L5 0Z", class: "v-beam", fill: url(alt ? "beam2" : "beam")}, svg("g", {transform: `translate(${x} 208) rotate(${a})`}, venue));
      b.style.setProperty("--d", `${-i * 1.7}s`);
      b.style.setProperty("--a", `${i % 2 ? 16 : -18}deg`);
    });
    svg("path", {d: "M430 210V158H782V210M430 158L452 178L474 158L496 178L518 158L540 178L562 158L584 178L606 158L628 178L650 158L672 178L694 158L716 178L738 158L760 178L782 158", fill: "none", stroke: "#48555c", "stroke-width": 3}, venue);
    for (let i = 0; i < 9; i += 1) {
      const l = svg("circle", {cx: 446 + i * 40, cy: 164, r: 4.5, class: `v-spot s${i % 3}`}, venue);
      l.style.setProperty("--d", `${-i * 0.23}s`);
    }
    for (let i = 0; i < 22; i += 1) svg("circle", {cx: 440 + i * 16, cy: 206 - rnd(i, 41) * 7, r: 6, fill: "#0a0f11", class: "v-crowd"}, venue).style.setProperty("--d", `${(-rnd(i, 43) * 0.9).toFixed(2)}s`);
    // The wings of the roof.
    svg("path", {d: "M340 262C420 236 520 200 606 224C692 200 792 236 872 262L862 284H350Z", fill: "#2e393f"}, venue);
    svg("path", {d: "M340 262C420 236 520 200 606 224C692 200 792 236 872 262", fill: "none", stroke: "#56656c", "stroke-width": 3}, venue);
    svg("rect", {x: 356, y: 282, width: 500, height: 246, fill: url("facade")}, venue);
    for (let i = 0; i < 11; i += 1) svg("path", {d: `M${376 + i * 46} 286V400`, stroke: "#2d373c", "stroke-width": 2}, venue);
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 10; c += 1) {
        const lit = rnd(c + r * 10, 47) > 0.35;
        const w = svg("rect", {x: 386 + c * 46, y: 340 + r * 36, width: 22, height: 24, rx: 2, class: `v-room${lit ? " lit" : ""}${lit && c % 4 === 1 ? " flick" : ""}`}, venue);
        w.style.setProperty("--d", `${(-rnd(c + r, 53) * 7).toFixed(2)}s`);
      }
    }
    // The neon sign.
    const sign = svg("g", {class: "v-neon"}, venue);
    svg("rect", {x: 424, y: 290, width: 364, height: 40, rx: 7, fill: "#0b1012", stroke: "#3b474d", "stroke-width": 2}, sign);
    svg("text", {x: 606, y: 319, "text-anchor": "middle", class: "v-neon-t"}, sign, "GULLWING HOUSE");
    // Box office.
    const box = svg("g", {}, venue);
    svg("rect", {x: 376, y: 418, width: 132, height: 110, fill: "#101618", stroke: "#39454b", "stroke-width": 2}, box);
    svg("rect", {x: 388, y: 446, width: 108, height: 46, fill: url("warm"), class: "v-lit"}, box);
    svg("path", {d: "M442 446V492M388 470H496", stroke: "#8a5520", "stroke-width": 2}, box);
    svg("circle", {cx: 418, cy: 470, r: 8, fill: "#3b2413"}, box);
    svg("path", {d: "M405 492C405 478 431 478 431 492Z", fill: "#3b2413"}, box);
    svg("rect", {x: 382, y: 422, width: 120, height: 19, rx: 3, fill: "#ffb545"}, box);
    svg("text", {x: 442, y: 436.5, "text-anchor": "middle", class: "v-sign-t dark"}, box, "BOX OFFICE");
    // The main doors, with the poster for tonight's show.
    svg("rect", {x: 524, y: 424, width: 76, height: 104, fill: "#0c1113", stroke: "#39454b", "stroke-width": 2}, venue);
    svg("rect", {x: 530, y: 430, width: 31, height: 98, class: "v-door"}, venue);
    svg("rect", {x: 563, y: 430, width: 31, height: 98, class: "v-door"}, venue);
    svg("rect", {x: 608, y: 416, width: 44, height: 62, rx: 2, fill: "#16262a", stroke: "#a9ff42", "stroke-width": 1.5}, venue);
    svg("path", {d: "M612 452C620 440 626 460 634 448S646 452 649 446", fill: "none", stroke: "#9fc2dc", "stroke-width": 2.4}, venue);
    svg("text", {x: 630, y: 432, "text-anchor": "middle", class: "v-sign-t tiny"}, venue, "TIDELINE");
    svg("text", {x: 630, y: 471, "text-anchor": "middle", class: "v-sign-t tiny amber"}, venue, "SOLD OUT");
    // Payment kiosks.
    [672, 722].forEach((x, i) => {
      const k = svg("g", {transform: `translate(${x} 0)`}, venue);
      svg("path", {d: "M0 528V440C0 432 34 432 34 440V528Z", fill: "#1c2529", stroke: "#4c5a60", "stroke-width": 2}, k);
      const scr = svg("rect", {x: 5, y: 446, width: 24, height: 30, rx: 2, class: "v-kiosk"}, k);
      scr.style.setProperty("--d", `${-i * 1.3}s`);
      svg("rect", {x: 8, y: 484, width: 18, height: 4, fill: "#050707"}, k);
      svg("text", {x: 17, y: 464, "text-anchor": "middle", class: "v-sign-t micro"}, k, "PAY");
    });
    svg("rect", {x: 664, y: 414, width: 100, height: 14, rx: 3, fill: "#1a2c38"}, venue);
    svg("text", {x: 714, y: 425, "text-anchor": "middle", class: "v-sign-t steel"}, venue, "FABLEPAY");
    svg("ellipse", {cx: 442, cy: 486, rx: 130, ry: 70, fill: url("glow"), opacity: 0.45}, venue);

    // ----- service entrance, fenced -----
    const svc = svg("g", {class: "v-service"}, mid);
    svg("rect", {x: 872, y: 356, width: 250, height: 172, fill: "#12191c"}, svc);
    svg("path", {d: "M872 356H1122", stroke: "#3b474d", "stroke-width": 4}, svc);
    svg("rect", {x: 958, y: 404, width: 104, height: 124, fill: "#0a0e10", stroke: "#39454b", "stroke-width": 2}, svc);
    for (let i = 1; i < 8; i += 1) svg("path", {d: `M960 ${404 + i * 15}H1060`, stroke: "#1e272b", "stroke-width": 2}, svc);
    svg("rect", {x: 934, y: 372, width: 152, height: 22, rx: 3, fill: "#0d1214", stroke: "#4c5a60"}, svc);
    svg("text", {x: 1010, y: 387.5, "text-anchor": "middle", class: "v-sign-t"}, svc, "SERVICE ENTRANCE");
    const lamp = svg("g", {class: "v-gatelamp"}, svc);
    svg("circle", {cx: 1104, cy: 386, r: 62, fill: url("lamp"), class: "v-lampglow"}, lamp);
    svg("circle", {cx: 1104, cy: 386, r: 8, fill: "currentColor"}, lamp);
    const fence = svg("g", {class: "v-fence"}, mid);
    for (let i = 0; i < 13; i += 1) svg("path", {d: `M${886 + i * 21} 452V536`, stroke: "#3f4c52", "stroke-width": 2.5}, fence);
    svg("path", {d: "M880 452H1150M880 494H1150M880 534H1150", stroke: "#4c5a60", "stroke-width": 3}, fence);
    for (let i = 0; i < 12; i += 1) svg("path", {d: `M${886 + i * 21} 452l21 42M${907 + i * 21} 452l-21 42M${886 + i * 21} 494l21 40M${907 + i * 21} 494l-21 40`, stroke: "#2c363b", "stroke-width": 1}, fence);

    // ----- street -----
    svg("rect", {x: -60, y: 526, width: W + 120, height: 240, fill: url("road")}, mid);
    svg("rect", {x: -60, y: 524, width: W + 120, height: 9, fill: "#303b40"}, mid);
    const refl = svg("g", {class: "v-refl", mask: url("fade")}, mid);
    [[388, 108, "#ffb45c"], [530, 64, "#e8d7b0"], [676, 26, "#9fc2dc"], [726, 26, "#9fc2dc"], [470, 12, "#a9ff42"], [596, 14, "#a9ff42"], [690, 12, "#a9ff42"]].forEach(([x, w, c], i) => {
      const r = svg("path", {d: `M${x} 534H${x + w}L${x + w + 10} 640H${x - 10}Z`, fill: c, opacity: 0.34}, refl);
      r.style.setProperty("--d", `${-i * 0.7}s`);
    });
    svg("path", {d: "M1092 534H1116L1132 640H1076Z", class: "v-lampref", mask: url("fade")}, mid);
    svg("path", {d: "M-40 604H1240", stroke: "#5c5a44", "stroke-width": 4, "stroke-dasharray": "58 44", opacity: 0.55}, mid);

    // The approved route: from the van to the service entrance. Hidden until the plan is verified.
    svg("path", {d: "M600 690C640 620 800 590 960 560C1000 552 1010 540 1010 520", class: "v-route-glow"}, mid);
    svg("path", {d: "M600 690C640 620 800 590 960 560C1000 552 1010 540 1010 520", class: "v-route", pathLength: 100}, mid);

    const queue = svg("g", {class: "v-queue"}, mid);
    [[300, 0.98], [336, 1.02], [372, 0.94], [408, 1.04], [444, 0.96], [486, 1]].forEach(([x, k], i) => person(queue, x, 548 + (i % 2) * 5, k, i));
    const noor = coordinator(mid);

    // Passing traffic.
    const car = svg("g", {class: "v-car"}, near);
    svg("path", {d: "M232 -8L620 26V60L232 14Z", fill: "#fff3c9", opacity: 0.16}, car);
    svg("path", {d: "M0 12C4 -8 40 -12 62 -14C82 -42 160 -44 184 -14C214 -12 236 -6 238 12V22H0Z", fill: "#0a0e10"}, car);
    svg("path", {d: "M74 -15C88 -35 116 -36 118 -36V-15ZM126 -36C150 -36 164 -28 172 -15H126Z", fill: "#22333c"}, car);
    svg("circle", {cx: 50, cy: 22, r: 16, fill: "#050708"}, car);
    svg("circle", {cx: 188, cy: 22, r: 16, fill: "#050708"}, car);
    svg("rect", {x: 226, y: -4, width: 12, height: 8, rx: 3, fill: "#fff3c9"}, car);
    svg("rect", {x: 0, y: -2, width: 8, height: 9, rx: 2, fill: "#e0473b"}, car);

    // Rain: two tiles that loop by exactly one tile height.
    const rain = svg("g", {class: "v-rain"}, near);
    for (let t = 0; t < 2; t += 1) {
      const tile = svg("g", {transform: `translate(0 ${-t * H})`}, rain);
      for (let i = 0; i < 90; i += 1) {
        const x = rnd(i, 61) * (W + 120) - 40;
        const y = rnd(i, 67) * H;
        const l = 12 + rnd(i, 71) * 22;
        svg("path", {d: `M${x.toFixed(0)} ${y.toFixed(0)}l${(-l * 0.16).toFixed(1)} ${l.toFixed(0)}`, stroke: "#bcd3df", "stroke-width": rnd(i, 73) > 0.7 ? 1.8 : 1, opacity: (0.16 + rnd(i, 79) * 0.26).toFixed(2)}, tile);
      }
    }

    // ----- the windshield and the van -----
    svg("rect", {x: -60, y: -60, width: W + 120, height: 720, fill: url("glass")}, cab);
    const drops = svg("g", {class: "v-drops"}, cab);
    for (let i = 0; i < 58; i += 1) {
      const d = svg("ellipse", {cx: (60 + rnd(i, 83) * 1080).toFixed(0), cy: (70 + rnd(i, 89) * 520).toFixed(0), rx: (1.6 + rnd(i, 97) * 3.2).toFixed(1), ry: (2.4 + rnd(i, 101) * 4.4).toFixed(1), class: i % 9 === 0 ? "v-drop run" : "v-drop"}, drops);
      d.style.setProperty("--d", `${(-rnd(i, 103) * 9).toFixed(2)}s`);
    }
    const wiper = svg("g", {transform: "translate(660 640)"}, cab);
    svg("path", {d: "M0 0L-18 -300M-38 -372L2 -232", class: "v-wiper"}, wiper);
    const wash = svg("rect", {x: -60, y: -60, width: W + 120, height: 820, class: "v-wash"}, cab);
    // Roof, pillars, mirror.
    svg("path", {d: "M-60 -60H1260V64C1000 26 200 26 -60 64Z", fill: "#07090a"}, cab);
    svg("path", {d: "M-60 -60H96L34 640H-60Z", fill: "#080b0c"}, cab);
    svg("path", {d: "M1260 -60H1104L1166 640H1260Z", fill: "#080b0c"}, cab);
    svg("path", {d: "M96 60L38 600M1104 60L1162 600", stroke: "#1e2629", "stroke-width": 4}, cab);
    svg("path", {d: "M600 40V72", stroke: "#15191b", "stroke-width": 10}, cab);
    svg("rect", {x: 508, y: 66, width: 184, height: 46, rx: 16, fill: "#0b0e0f", stroke: "#242c30", "stroke-width": 3}, cab);
    svg("rect", {x: 518, y: 73, width: 164, height: 32, rx: 11, fill: "#141f26"}, cab);
    svg("path", {d: "M560 73L540 105M600 73L580 105", stroke: "#22343f", "stroke-width": 9, opacity: 0.6}, cab);
    const charm = svg("g", {class: "v-charm"}, svg("g", {transform: "translate(600 110)"}, cab));
    svg("path", {d: "M0 0V30", stroke: "#59666c", "stroke-width": 1.5}, charm);
    svg("path", {d: "M-17 40C-10 28 -3 32 0 38C3 32 10 28 17 40C9 37 4 41 0 46C-4 41 -9 37 -17 40Z", fill: "#dfe8e2"}, charm);   // a paper gull
    // Dash.
    svg("path", {d: "M-60 640C200 600 1000 600 1260 640V780H-60Z", fill: url("dash")}, cab);
    svg("path", {d: "M-60 640C200 600 1000 600 1260 640", fill: "none", stroke: "#262f33", "stroke-width": 3}, cab);
    const unit = svg("g", {transform: "translate(556 632)"}, cab);
    svg("rect", {x: 0, y: 0, width: 190, height: 46, rx: 7, fill: "#060808", stroke: "#2b3438", "stroke-width": 2}, unit);
    svg("text", {x: 14, y: 20, class: "v-dash-t dim"}, unit, "RADIO CH 4");
    svg("text", {x: 14, y: 37, class: "v-dash-t"}, unit, "VENUE CONTROL");
    for (let i = 0; i < 7; i += 1) { const b = svg("rect", {x: 136 + i * 6.5, y: 14, width: 4, height: 22, class: "v-vu"}, unit); b.style.setProperty("--d", `${-i * 0.13}s`); }
    // Seats in front: the view is from the back of the van.
    svg("path", {d: "M150 760C150 640 158 596 182 586C206 576 262 576 286 586C310 596 318 640 318 760Z", fill: "#0a0d0e", stroke: "#1a2124", "stroke-width": 3}, cab);
    svg("path", {d: "M892 760C892 640 900 596 924 586C948 576 1004 576 1028 586C1052 596 1060 640 1060 760Z", fill: "#0a0d0e", stroke: "#1a2124", "stroke-width": 3}, cab);
    return {s, noor, wash};
  }

  const PILLS = {
    planning: ["Planning · field work on hold", "hold"],
    fix: ["Plan needs fixing · on hold", "hold"],
    approved: ["Plan approved · on hold", "ok"],
    window: ["Window open · checks may proceed", "ok"],
    pause: ["Pause work · call the coordinator", "stop"],
    ready: ["Ready for approved checks", "ok"],
  };

  function van(root, opts = {}) {
    instances += 1;
    const id = `van${instances}`;
    root.classList.add("van");
    root.dataset.state = "planning";
    root.replaceChildren();
    const world = el("div", "v-world", root);
    buildWorld(world, id);
    el("div", "v-vignette", root);

    // HUD, status, speech and the tablet are HTML so the text stays sharp and wraps by itself.
    const hud = el("div", "v-hud", root);
    el("i", null, hud);
    el("b", null, hud, "LIVE · VAN CAM");
    const hudTime = el("span", null, hud, "GREYHARBOUR 21:10");
    const pill = el("div", "v-pill", root);
    const say = el("div", "v-say", root);
    const sayWho = el("small", null, say, "");
    const sayText = el("p", null, say);
    say.hidden = true;

    const tab = el("div", "v-tab", root);
    const tabHead = el("div", "v-tab-head", tab);
    el("span", null, tabHead, "Tablet · ENG-17");
    const tabBadge = el("b", null, tabHead, "PLAN");
    const thread = el("ol", "v-thread", tab);
    const draft = el("div", "v-draft", tab);
    el("span", "v-dollar", draft, "$");
    const draftText = el("code", null, draft, "");
    el("i", "v-caret", draft);

    if (opts.bare) { tab.hidden = true; hud.hidden = true; pill.hidden = true; }
    if (opts.noTablet) tab.hidden = true;

    let timers = [];
    const later = (fn, ms) => { const t = window.setTimeout(fn, ms); timers.push(t); return t; };
    let visible = true;
    let current = "planning";

    function setPill(key) {
      const [text, tone] = PILLS[key];
      pill.textContent = text;
      pill.dataset.tone = tone;
    }
    function bubble(kind, text, meta) {
      const li = el("li", `v-b v-b-${kind}`, thread);
      if (meta) el("small", null, li, meta);
      el("span", null, li, text);
      while (thread.children.length > 4) thread.firstChild.remove();
      if (!calm()) li.classList.add("in");
      return li;
    }
    // Speech from outside (the coordinator) or from the radio. Typed out, then it stays for a while.
    let sayTimer = 0;
    function speak(who, text, hold = 9000) {
      window.clearInterval(sayTimer);
      say.hidden = false;
      sayWho.textContent = who;
      say.classList.remove("in");
      void say.offsetWidth;
      say.classList.add("in");
      root.classList.add("talking");
      if (calm()) { sayText.textContent = text; root.classList.remove("talking"); }
      else {
        let n = 0;
        sayText.textContent = "";
        sayTimer = window.setInterval(() => {
          n += 2;
          sayText.textContent = text.slice(0, n);
          if (n >= text.length) { window.clearInterval(sayTimer); root.classList.remove("talking"); }
        }, 34);
      }
      window.clearTimeout(speak.off);
      if (hold) speak.off = later(() => { say.hidden = true; }, hold + text.length * 34);
    }

    // A quiet street still has something going on: an idle line now and then, only while planning.
    const IDLE = opts.idle || [];
    let idleAt = 0;
    let idleTimer = 0;
    function armIdle() {
      window.clearInterval(idleTimer);
      if (!IDLE.length || calm()) return;
      idleTimer = window.setInterval(() => {
        if (!visible || document.hidden || !say.hidden || !["planning", "fix"].includes(current)) return;
        speak("Noor Halden · radio", IDLE[idleAt % IDLE.length], 6000);
        idleAt += 1;
      }, 32000);
    }

    // Depth: the layers follow the pointer a little.
    if (!opts.bare) {
      root.addEventListener("pointermove", (e) => {
        if (calm()) return;
        const r = root.getBoundingClientRect();
        root.style.setProperty("--mx", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
        root.style.setProperty("--my", (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
      });
      root.addEventListener("pointerleave", () => { root.style.setProperty("--mx", "0"); root.style.setProperty("--my", "0"); });
    }
    if (typeof IntersectionObserver === "function") {
      new IntersectionObserver((list) => {
        visible = list[list.length - 1].isIntersecting;
        root.classList.toggle("paused", !visible);
      }).observe(root);
    }
    setPill("planning");

    const api = {
      root,
      typing(text) {
        draftText.textContent = text.length > 60 ? "…" + text.slice(-58) : text;
        tab.classList.toggle("busy", Boolean(text));
      },
      ran(line) {
        draftText.textContent = "";
        tab.classList.remove("busy");
        if (line.trim()) bubble("me", line.length > 70 ? line.slice(0, 68) + "…" : line, "you typed");
      },
      text(from, text) { bubble("in", text, from); if (!calm()) { root.classList.remove("buzz"); void root.offsetWidth; root.classList.add("buzz"); } },
      note(tone, text) { const li = bubble("sys", text); li.dataset.tone = tone; },
      speak,
      state(key) {
        if (!PILLS[key]) return;
        const changed = key !== current;
        current = key;
        root.dataset.state = key;
        setPill(key);
        tabBadge.textContent = {planning: "PLAN", fix: "FIX", approved: "APPROVED", window: "OPEN", pause: "PAUSE", ready: "READY"}[key];
        if (changed && !calm()) { pill.classList.remove("pop"); void pill.offsetWidth; pill.classList.add("pop"); }
      },
      clock(text) { hudTime.textContent = `GREYHARBOUR ${text}`; },
      describe() {
        return `Gullwing House seen through a rainy windshield. ${pill.textContent}.`;
      },
      reset() {
        timers.forEach(window.clearTimeout);
        timers = [];
        window.clearInterval(sayTimer);
        thread.replaceChildren();
        draftText.textContent = "";
        say.hidden = true;
        root.classList.remove("talking", "buzz");
        idleAt = 0;
        api.state("planning");
        armIdle();
      },
      play() { root.classList.remove("stopped"); },
      stop() { root.classList.add("stopped"); },
    };
    armIdle();
    return api;
  }

  // The finale: the same street, cleared for approved work.
  function finale(root) {
    const v = van(root, {bare: true});
    v.state("ready");
    v.stop();
    return {play: () => v.play(), stop: () => v.stop()};
  }

  function confetti(root, count = 60) {
    root.replaceChildren();
    if (calm()) return;
    const colours = ["g", "a", "s", "w"];
    for (let i = 0; i < count; i += 1) {
      const c = el("i", `confetti c-${colours[i % 4]}`, root);
      c.style.setProperty("--x", `${(i * 37) % 100}%`);
      c.style.setProperty("--d", `${((i * 7) % 20) / 10}s`);
      c.style.setProperty("--t", `${2.4 + (i % 5) * 0.5}s`);
      c.style.setProperty("--r", `${(i * 53) % 360}deg`);
      c.style.setProperty("--s", `${(i % 2 ? 1 : -1) * (40 + (i % 7) * 12)}px`);
    }
  }

  function decode(node, text, done, glyphs = "ABCDEF0123456789#%$") {
    if (calm()) { node.textContent = text; if (done) done(); return; }
    let frame = 0;
    const timer = window.setInterval(() => {
      frame += 1;
      const settled = Math.floor(frame / 2);
      node.textContent = [...text].map((ch, i) => (i < settled || "{}- ?".includes(ch) ? ch : glyphs[(frame * 7 + i * 13) % glyphs.length])).join("");
      if (settled >= text.length) { window.clearInterval(timer); node.textContent = text; if (done) done(); }
    }, 45);
  }

  // Type text into a node one character at a time (instant with reduced motion).
  function typeOut(node, text, done, speed = 28) {
    window.clearInterval(node._typer);
    if (calm()) { node.textContent = text; if (done) done(); return; }
    let i = 0;
    node.textContent = "";
    node._typer = window.setInterval(() => {
      i += 1;
      node.textContent = text.slice(0, i);
      if (i >= text.length) { window.clearInterval(node._typer); if (done) done(); }
    }, speed);
  }

  return {board, van, finale, confetti, decode, typeOut, calm};
})();
