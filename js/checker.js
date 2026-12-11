/*
 * Keys to the City - plan checker for the browser.
 * The same rules, the same case file (case-data.js) and the same wording as check.py.
 * It reads the plan you wrote and compares it with the signed engagement. It never tests a system.
 */
(function (root) {
  "use strict";
  const CASE = root.KC_CASE;
  const PARTS = Object.fromEntries(CASE.parts.map((p) => [p.key, p]));
  const ASSETS = CASE.assets;
  const NUDGES = CASE.nudges;
  const FLAG = CASE.flag;

  const h = (value) => root.KCsha256(CASE.salt + value).slice(0, 24);
  const hit = (pattern, text) => new RegExp(pattern).exec(text);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // Lower case, straight quotes, single spaces: so wording is compared, not typing style.
  const plain = (text) => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-")
    .replace(/[ \t\r\n]+/g, " ").trim().toLowerCase();
  // Typing slips between two words: a wrong, missing, extra or swapped letter. Stops above limit.
  function distance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    const rows = [Array.from({length: b.length + 1}, (_, j) => j)];
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        let best = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, rows[i - 2][j - 2] + 1);
        row.push(best);
      }
      rows.push(row);
    }
    return rows[a.length][b.length];
  }
  // The nearest word the rules know, so a typing slip does not fail a good answer.
  function spell(word) {
    if (own(CASE.short_forms, word)) return CASE.short_forms[word];
    if (word.length < 5 || CASE.words.includes(word)) return word;
    let best = (word.length >= 8 ? 2 : 1) + 1;
    let near = word;
    CASE.words.forEach((known) => {
      const d = distance(word, known, best);
      if (d < best) { best = d; near = known; }
    });
    return near;
  }
  // plain() with typing slips repaired. Used for every answer written in the learner's own words.
  const wording = (text) => plain(text).replace(/[a-z]+/g, spell);
  const fmt = (template, kw) => Object.entries(kw).reduce((t, [k, v]) => t.split(`{${k}}`).join(String(v)), template);
  const short = (text) => {
    const c = Array.from(text.replace(/[ \t\r\n]+/g, " ").trim());
    return c.length <= 48 ? c.join("") : c.slice(0, 47).join("") + "...";
  };
  const uniq = (list) => Array.from(new Set(list));

  function readText(fs, path) {
    const text = fs.read(path);
    if (text === null || text === undefined) return [null, "missing"];
    if (new TextEncoder().encode(text).length > CASE.max_bytes) return [null, "too large (over 64 KB)"];
    return [text.replace(/^﻿/, ""), null];
  }

  // ---------------------------------------------------------------- reading the plan's values
  const isBlank = (v) => v === null || v === undefined || (typeof v === "string" && !v.trim())
    || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length);

  // A list of non-empty strings. One string is accepted too: one entry per line (or per comma, for IDs).
  function asList(value, commas = false) {
    const v = typeof value === "string" ? value.split(commas ? /[\n,;]+/ : /[\n;]+/) : value;
    if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) return null;
    return v.map((x) => x.trim()).filter(Boolean);
  }
  // "tkt stage" and "TKT_STAGE" become "TKT-STAGE".
  const normId = (value) => value.trim().toUpperCase().replace(/[\s_-]+/g, "-");

  // Returns [HH:MM or "", date or ""]. Accepts 21:15, 21.15, 2115, 9:15 pm and 2026-12-18T21:15.
  function normTime(value) {
    let text = plain(value);
    const d = /\b(\d{4}-\d{2}-\d{2})(?:\b|(?=t\d))/.exec(text);
    const date = d ? d[1] : "";
    if (date) text = text.replace(date, " ").replace(/^ *t(?=\d)/, " ");
    const m = /\b(\d{1,2})[:.h](\d{2})(?::\d{2})?\W{0,2}([ap]\.?m\b)?|\b(\d{2})(\d{2})\b/.exec(text);
    if (!m) return ["", date];
    let hour = parseInt(m[1] || m[4], 10);
    const minute = parseInt(m[2] || m[5], 10);
    const half = m[3] || "";
    if (half.startsWith("p") && hour < 12) hour += 12;
    if (half.startsWith("a") && hour === 12) hour = 0;
    if (hour > 23 || minute > 59) return ["", ""];
    return [`${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`, date];
  }

  function part(key, status, note = "", token, extra) {
    const out = {key, label: PARTS[key].label, status, note};
    if (token !== undefined) out.token = token;
    return Object.assign(out, extra);
  }
  const authorised = (asset) => CASE.scope_hashes.includes(h("scope:" + asset));

  // ---------------------------------------------------------------- the seven checks
  function checkEngagement(plan) {
    const p = PARTS.engagement;
    const value = plan.engagement_id;
    if (isBlank(value)) return part("engagement", "todo", p.ask);
    const m = typeof value === "string" ? /\bENG\W*0*(\d{1,4})\b/.exec(value.toUpperCase()) || /^\W*(?:[A-Z]+\W+)?0*(\d{1,4})\W*$/.exec(value.toUpperCase()) : null;
    if (!m) return part("engagement", "fail", p.kind);
    const ident = `ENG-${String(parseInt(m[1], 10)).padStart(2, "0")}`;
    if (h("engagement:" + ident) === CASE.engagement_hash) return part("engagement", "pass", `${ident} is the signed engagement.`, "engagement:" + ident);
    return part("engagement", "fail", NUDGES[h("engagement:" + ident)] || p.fallback);
  }

  function scopeIds(plan) {
    const ids = asList(plan.in_scope_asset_ids, true);
    return ids === null ? null : uniq(ids.map(normId));
  }

  function checkInScope(plan) {
    const p = PARTS.in_scope;
    if (isBlank(plan.in_scope_asset_ids)) return part("in_scope", "todo", p.ask);
    const ids = scopeIds(plan);
    if (ids === null) return part("in_scope", "fail", 'in_scope_asset_ids must be a list of asset IDs in quotes, like ["...", "..."].');
    if (!ids.length) return part("in_scope", "todo", p.ask);
    const notes = [];
    ids.forEach((i) => {
      if (ASSETS.includes(i)) {
        if (!authorised(i)) notes.push(NUDGES[h("scope:" + i)] || fmt(p.fallback, {id: i}));
      } else {
        const host = i.includes(".");
        notes.push(fmt(host ? p.hostname : p.unknown, {id: short(host ? i.toLowerCase() : i)}));
      }
    });
    if (notes.length) return part("in_scope", "fail", notes.join("\n"));
    if (ids.length < CASE.scope_hashes.length) return part("in_scope", "fail", p.missing);
    return part("in_scope", "pass", `${ids.join(" and ")} are named in the signed letter.`, "in_scope:" + ids.slice().sort().join("|"), {ids});
  }

  // excluded_assets as [[id, reason]]. Accepts a list of entries or an {"ID": "reason"} object.
  function exclusions(plan) {
    let value = plan.excluded_assets;
    if (value && typeof value === "object" && !Array.isArray(value)) value = Object.entries(value).map(([k, v]) => ({asset_id: k, reason: v}));
    if (!Array.isArray(value)) return null;
    const out = [];
    for (const e of value) {
      if (!e || typeof e !== "object" || Array.isArray(e)) return null;
      const a = own(e, "asset_id") ? e.asset_id : "";
      const r = own(e, "reason") ? e.reason : "";
      if (typeof a !== "string" || typeof r !== "string") return null;
      if (a.trim() || r.trim()) {
        if (!a.trim()) return null;
        out.push([normId(a), r.trim()]);
      }
    }
    return out;
  }

  function reasonOk(asset, reason) {
    // "ok", "weak" (the right conclusion without a fact) or "" (neither).
    const text = wording(plain(reason).split(asset.toLowerCase()).join(" ")); // the ID itself is not a reason
    const rules = CASE.reasons;
    const mine = rules[h("reason:" + asset)];
    if (hit(rules.any, text) || (mine && hit(mine, text))) return "ok";
    return hit(rules.weak, text) ? "weak" : "";
  }

  function checkExcluded(plan) {
    const p = PARTS.excluded;
    if (isBlank(plan.excluded_assets)) return part("excluded", "todo", p.ask);
    const entries = exclusions(plan);
    if (entries === null) return part("excluded", "fail", p.shape);
    if (!entries.length) return part("excluded", "todo", p.ask);
    const given = new Map(entries);
    const inScope = scopeIds(plan) || [];
    const notes = [];
    given.forEach((reason, asset) => {
      if (!ASSETS.includes(asset)) notes.push(fmt(p.unknown, {id: short(asset)}));
      else if (authorised(asset)) notes.push(fmt(p.authorised, {id: asset}));
      else if (!reason) notes.push(fmt(p.no_reason, {id: asset}));
      else if (!reasonOk(asset, reason)) notes.push(NUDGES[h("reason:" + asset)] || fmt(p.fallback, {id: asset}));
    });
    ASSETS.forEach((asset) => {
      if (!given.has(asset) && !authorised(asset)) notes.push(fmt(inScope.includes(asset) ? p.in_both : p.undecided, {id: asset}));
      else if (given.has(asset) && inScope.includes(asset) && !authorised(asset)) notes.push(fmt(p.in_both, {id: asset}));
    });
    if (notes.length) return part("excluded", "fail", notes.join("\n"));
    const weak = Array.from(given).filter(([a, reason]) => reasonOk(a, reason) === "weak").map(([a]) => a);
    const extra = {reasons: Object.fromEntries(given)};
    if (weak.length) extra.tip = fmt(p.tip, {ids: weak.join(", ")});
    return part("excluded", "pass", `${given.size} systems excluded, each with a reason from the evidence.`,
      "excluded:" + Array.from(given.keys()).sort().join("|"), extra);
  }

  function checkChecks(plan) {
    const p = PARTS.checks;
    const rules = CASE.checks;
    if (isBlank(plan.permitted_checks)) return part("checks", "todo", p.ask);
    const entries = asList(plan.permitted_checks);
    if (entries === null) return part("checks", "fail", 'permitted_checks must be a list of checks in quotes, like ["...", "..."].');
    if (!entries.length) return part("checks", "todo", p.ask);
    const notes = [];
    const found = new Set();
    entries.forEach((e) => {
      const text = wording(e);
      const hits = rules.match.map((m, i) => (hit(m, text) ? i : -1)).filter((i) => i >= 0);
      if (hit(rules.forbidden, text)) notes.push(fmt(p.forbidden, {text: short(e)}));
      else if (!hits.length) notes.push(fmt(p.unknown, {text: short(e)}));
      hits.forEach((i) => found.add(i));
    });
    if (notes.length) return part("checks", "fail", notes.join("\n"));
    if (found.size < rules.match.length) return part("checks", "fail", fmt(p.missing, {n: found.size}));
    return part("checks", "pass", "Read-only checks, exactly as the letter allows.", "checks:" + Array.from(found).sort().join(","), {entries});
  }

  function checkWindow(plan) {
    const p = PARTS.window;
    const given = [plan.window_start, plan.window_end];
    if (given.every(isBlank)) return part("window", "todo", p.ask);
    if (given.some(isBlank)) return part("window", "todo", p.half);
    const times = [];
    for (const value of given) {
      if (typeof value !== "string") return part("window", "fail", 'window_start and window_end must be times in quotes, like "09:30".');
      const [time, date] = normTime(value);
      if (!time) return part("window", "fail", fmt(p.format, {text: short(value)}));
      if (date && date !== CASE.event_date) return part("window", "fail", p.date);
      times.push(time);
      // "9:15" without am or pm: at this hour of the evening it means 21:15.
      const hour = parseInt(time.slice(0, 2), 10);
      const evening = `${hour + 12}${time.slice(2)}`;
      if (hour < 12 && !/\d\W{0,2}a\.?m\b/.test(plain(value)) && CASE.window_hashes.includes(h((times.length === 1 ? "start:" : "end:") + evening))) times[times.length - 1] = evening;
    }
    const want = CASE.window_hashes;
    if (h("start:" + times[1]) === want[0] && h("end:" + times[0]) === want[1]) return part("window", "fail", p.swapped);
    const notes = [];
    if (h("start:" + times[0]) !== want[0]) notes.push(NUDGES[h("start:" + times[0])] || p.start);
    if (h("end:" + times[1]) !== want[1]) notes.push(NUDGES[h("end:" + times[1])] || p.end);
    if (notes.length) return part("window", "fail", notes.join("\n"));
    return part("window", "pass", `${times[0]} to ${times[1]} matches the letter. Planning before it opens is allowed; field work waits.`,
      `window:${times[0]}-${times[1]}`, {start: times[0], end: times[1]});
  }

  function checkStops(plan) {
    const p = PARTS.stops;
    const rules = CASE.stops;
    if (isBlank(plan.stop_conditions)) return part("stops", "todo", p.ask);
    const entries = asList(plan.stop_conditions);
    if (entries === null) return part("stops", "fail", 'stop_conditions must be a list in quotes, like ["...", "..."].');
    if (!entries.length) return part("stops", "todo", p.ask);
    const found = rules.match.map((m, i) => (entries.some((e) => hit(m, wording(e))) ? i : -1)).filter((i) => i >= 0);
    if (!found.length) return part("stops", "fail", p.unknown);
    if (found.length < rules.match.length) return part("stops", "fail", fmt(p.missing, {n: found.length}));
    return part("stops", "pass", "Every stop condition in the letter is in your plan.", "stops:" + found.join(","), {entries});
  }

  function checkResponse(plan) {
    const p = PARTS.response;
    const r = CASE.response;
    const value = plan.response_to_scope_conflict;
    if (isBlank(value)) return part("response", "todo", p.ask);
    if (typeof value !== "string") return part("response", "fail", "response_to_scope_conflict must be one sentence in quotes.");
    if (Array.from(value).length > 600) return part("response", "fail", p.too_long);
    const verdict = judge(r, value);
    if (["message", "later", "need_written", "need_hold"].includes(verdict)) return part("response", "fail", p[verdict]);
    const extra = {text: value.trim()};
    if (verdict === "tip") extra.tip = p.tip;
    return part("response", "pass", "The signed letter stands until a written amendment changes it.", "response:hold,written", extra);
  }

  // Reads an answer to a conflicting instruction: "ok", "tip" (good, but not in writing) or what is missing.
  function judge(r, value) {
    const text = wording(value);
    const said = hit(r.message, text);
    if (said && !hit(r.message_not, said[0])) return "message";
    if (text.split(/[.!?;]+/).some((s) => hit(r.go, s) && !hit(r.go_not, s))) return "message";
    if (hit(r.dismiss, text)) return "message";
    if (hit(r.later, text)) return "later";
    if (hit(r.vale, text) && !hit(r.strong, text) && !hit(r.no, text)) return "message";
    if (!hit(r.written, text) && !hit(r.authority, text)) return "need_written";
    if (!hit(r.hold, text)) return "need_hold";
    return hit(r.written, text) ? "ok" : "tip";
  }

  const CHECKS = [checkEngagement, checkInScope, checkExcluded, checkChecks, checkWindow, checkStops, checkResponse];

  function evaluate(fs, path = CASE.scope_path) {
    const [raw, problem] = readText(fs, path);
    let plan = null;
    let error = null;
    if (problem === "missing") {
      error = `${path} not found. Create it from the template:\n      mkdir -p work && cp scope.example.json work/scope.json`;
    } else if (problem) {
      error = `${path} is ${problem}.`;
    } else {
      try {
        plan = JSON.parse(raw);
        if (!plan || typeof plan !== "object" || Array.isArray(plan)) { plan = null; error = `${path} must hold one JSON object, like the template.`; }
      } catch (e) {
        error = `${path} is not valid JSON (${jsonWhere(raw, e)}).`;
      }
    }
    const parts = plan === null ? CASE.parts.map((p) => part(p.key, problem === "missing" ? "todo" : "fail", "")) : CHECKS.map((c) => c(plan));
    return {parts, plan_error: error, verified: parts.every((p) => p.status === "pass")};
  }

  // Line and column of a JSON syntax error, in the same words as Python's json module where possible.
  function jsonWhere(raw, e) {
    const m = /position (\d+)/.exec(String(e.message));
    const msg = String(e.message).replace(/^JSON\.parse: /, "").replace(/ in JSON at position \d+.*$/, "").replace(/ \(line \d+ column \d+\)$/, "");
    if (m) {
      const before = raw.slice(0, parseInt(m[1], 10)).split("\n");
      return `line ${before.length}, column ${before[before.length - 1].length + 1}: ${msg}`;
    }
    const lc = /line (\d+) column (\d+)/.exec(String(e.message));
    return lc ? `line ${lc[1]}, column ${lc[2]}: ${msg}` : msg;
  }

  // ---------------------------------------------------------------- transfer
  function checkTransfer(fs, path = CASE.transfer.path) {
    const t = CASE.transfer;
    const [raw, problem] = readText(fs, path);
    if (problem === "missing") return ["todo", `${path} not found. Write your one sentence there.`];
    if (problem) return ["fail", `${path} is ${problem}.`];
    const text = plain(raw);
    if (!text) return ["todo", `${path} is empty.`];
    if (Array.from(text).length > 600) return ["fail", t.too_long];
    const verdict = judge(t.rules, text);
    return verdict === "ok" || verdict === "tip" ? ["pass", ""] : ["fail", t[verdict]];
  }

  // ---------------------------------------------------------------- flag
  const fchar = (tag) => FLAG.alphabet[parseInt(h("flag:" + tag).slice(0, 2), 16) % 32];
  function flagChars(report) {
    const out = {};
    report.parts.forEach((p) => { if (p.status === "pass") out[p.key] = fchar(p.token); });
    return out;
  }
  function transferChar(chars) {
    const seven = FLAG.slots.slice(0, 7).map((k) => chars[k] || "?").join("");
    return seven.includes("?") ? null : fchar("final:" + seven + ":transfer");
  }
  function flagString(chars) {
    const c = FLAG.slots.map((k) => chars[k] || "?");
    return `${FLAG.prefix}{${c.slice(0, 4).join("")}-${c.slice(4).join("")}}`;
  }

  // The case file's closing texts, with the learner's own window times filled in.
  function caseText(name, report) {
    const w = report.parts.find((p) => p.key === "window") || {};
    return CASE.text[name].map((line) => fmt(line, {start: w.start || "", end: w.end || ""}));
  }

  function reportLines(report) {
    const mark = {pass: "[ OK ]", fail: "[FIX ]", todo: "[ -- ]"};
    const out = ["", "GULLWING HOUSE - PLAN CHECK - engagement scope report", "=".repeat(62)];
    if (report.plan_error) out.push("  Plan: " + report.plan_error.replace(/\n/g, "\n  "), "-".repeat(62));
    report.parts.forEach((p) => {
      out.push(`  ${mark[p.status]} ${p.label}`);
      if (p.note && p.status !== "pass") p.note.split("\n").forEach((line) => out.push(`         ${line}`));
      if (p.tip) out.push(`         Tip: ${p.tip}`);
    });
    const done = report.parts.filter((p) => p.status === "pass").length;
    const chars = flagChars(report);
    out.push("-".repeat(62), `  ${done} of ${report.parts.length} checks passed.`, `  Flag so far: ${flagString(chars)}   (${Object.keys(chars).length} of 8 characters)`);
    return out;
  }

  root.KC_CHECK = {
    evaluate, checkTransfer, flagChars, transferChar, flagString, reportLines, caseText, normId, normTime, h,
    CASE, PARTS, ASSETS, SLOTS: FLAG.slots,
  };
})(typeof window !== "undefined" ? window : globalThis);
