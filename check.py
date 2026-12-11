#!/usr/bin/env python3
"""Keys to the City - plan checker.

Checks your test plan against the signed engagement:

    python3 check.py --scope work/scope.json
    python3 check.py --hint 1          (or 2, or 3)
    python3 check.py --transfer work/transfer.txt

Standard library only. It reads the files you point it at and prints a report. It never writes
files, runs other programs or uses the network, and it never tests any system: a pass confirms
your plan, nothing more. The rules and wording come from js/case-data.js, the same case file the
browser room reads. IDs and times are stored there only as salted hashes.
"""

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CASE_FILE = ROOT / "js" / "case-data.js"


def load_case():
    text = CASE_FILE.read_text(encoding="utf-8")
    return json.loads(text[text.index("{"):text.rindex("}") + 1])


CASE = load_case()
SALT = CASE["salt"]
MAX_BYTES = CASE["max_bytes"]
PARTS = {p["key"]: p for p in CASE["parts"]}
ASSETS = CASE["assets"]
NUDGES = CASE["nudges"]
FLAG = CASE["flag"]


def h(value):
    return hashlib.sha256((SALT + value).encode("utf-8")).hexdigest()[:24]


def hit(pattern, text):
    return re.search(pattern, text, re.ASCII)


def plain(text):
    """Lower case, straight quotes, single spaces: so wording is compared, not typing style."""
    for a, b in (("’", "'"), ("‘", "'"), ("“", '"'), ("”", '"'), ("–", "-"), ("—", "-")):
        text = text.replace(a, b)
    return re.sub(r"[ \t\r\n]+", " ", text).strip().lower()


def distance(a, b, limit):
    """Typing slips between two words: a wrong, missing, extra or swapped letter. Stops above limit."""
    if abs(len(a) - len(b)) > limit:
        return limit + 1
    rows = [list(range(len(b) + 1))]
    for i in range(1, len(a) + 1):
        row = [i]
        for j in range(1, len(b) + 1):
            cost = 0 if a[i - 1] == b[j - 1] else 1
            best = min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + cost)
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                best = min(best, rows[i - 2][j - 2] + 1)
            row.append(best)
        rows.append(row)
    return rows[-1][-1]


def spell(m):
    """The nearest word the rules know, so a typing slip does not fail a good answer."""
    word = m.group(0)
    if word in CASE["short_forms"]:
        return CASE["short_forms"][word]
    if len(word) < 5 or word in CASE["words"]:
        return word
    best, near = (2 if len(word) >= 8 else 1) + 1, word
    for known in CASE["words"]:
        d = distance(word, known, best)
        if d < best:
            best, near = d, known
    return near


def wording(text):
    """plain() with typing slips repaired. Used for every answer written in the learner's own words."""
    return re.sub(r"[a-z]+", spell, plain(text))


def fmt(template, **kw):
    for k, v in kw.items():
        template = template.replace("{" + k + "}", str(v))
    return template


def short(text):
    text = re.sub(r"[ \t\r\n]+", " ", text).strip()
    return text if len(text) <= 48 else text[:47] + "..."


def rel(path):
    try:
        return Path(path).resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return str(path)


def read_text(path):
    """Read a learner file safely. Returns (text, problem)."""
    path = Path(path)
    if not path.is_file():
        return None, "missing"
    if path.stat().st_size > MAX_BYTES:
        return None, "too large (over 64 KB)"
    try:
        return path.read_text(encoding="utf-8-sig"), None
    except UnicodeDecodeError:
        return None, "not UTF-8 text"


# ---------------------------------------------------------------- reading the plan's values

def is_blank(value):
    return value is None or (isinstance(value, str) and not value.strip()) or (isinstance(value, (list, dict)) and not value)


def as_list(value, commas=False):
    """A list of non-empty strings. One string is accepted too: one entry per line (or per comma, for IDs)."""
    if isinstance(value, str):
        value = re.split(r"[\n,;]+" if commas else r"[\n;]+", value)
    if not isinstance(value, list) or not all(isinstance(v, str) for v in value):
        return None
    return [v.strip() for v in value if v.strip()]


def norm_id(value):
    """'tkt stage' and 'TKT_STAGE' become 'TKT-STAGE'."""
    return re.sub(r"[\s_\-]+", "-", value.strip().upper())


def norm_time(value):
    """Returns (HH:MM or '', date or ''). Accepts 21:15, 21.15, 2115, 9:15 pm and 2026-12-18T21:15."""
    text = plain(value)
    date = hit(r"\b(\d{4}-\d{2}-\d{2})(?:\b|(?=t\d))", text)
    if date:
        text = re.sub(r"^ *t(?=\d)", " ", text.replace(date.group(1), " ", 1))
    m = hit(r"\b(\d{1,2})[:.h](\d{2})(?::\d{2})?\W{0,2}([ap]\.?m\b)?|\b(\d{2})(\d{2})\b", text)
    if not m:
        return "", date.group(1) if date else ""
    hour, minute = int(m.group(1) or m.group(4)), int(m.group(2) or m.group(5))
    half = m.group(3) or ""
    if half.startswith("p") and hour < 12:
        hour += 12
    if half.startswith("a") and hour == 12:
        hour = 0
    if hour > 23 or minute > 59:
        return "", ""
    return f"{hour:02d}:{minute:02d}", date.group(1) if date else ""


def part(key, status, note="", token=None, **extra):
    out = {"key": key, "label": PARTS[key]["label"], "status": status, "note": note}
    if token is not None:
        out["token"] = token
    out.update(extra)
    return out


def authorised(asset):
    return h("scope:" + asset) in CASE["scope_hashes"]


# ---------------------------------------------------------------- the seven checks

def check_engagement(plan):
    p = PARTS["engagement"]
    value = plan.get("engagement_id")
    if is_blank(value):
        return part("engagement", "todo", p["ask"])
    m = hit(r"\bENG\W*0*(\d{1,4})\b", value.upper()) if isinstance(value, str) else None
    if not m and isinstance(value, str):
        m = hit(r"^\W*(?:[A-Z]+\W+)?0*(\d{1,4})\W*$", value.upper())
    if not m:
        return part("engagement", "fail", p["kind"])
    ident = f"ENG-{int(m.group(1)):02d}"
    if h("engagement:" + ident) == CASE["engagement_hash"]:
        return part("engagement", "pass", f"{ident} is the signed engagement.", "engagement:" + ident)
    return part("engagement", "fail", NUDGES.get(h("engagement:" + ident), p["fallback"]))


def scope_ids(plan):
    """The IDs the learner put in scope, normalised and without repeats, or None if it is not a list."""
    ids = as_list(plan.get("in_scope_asset_ids"), commas=True)
    return None if ids is None else list(dict.fromkeys(norm_id(i) for i in ids))


def check_in_scope(plan):
    p = PARTS["in_scope"]
    if is_blank(plan.get("in_scope_asset_ids")):
        return part("in_scope", "todo", p["ask"])
    ids = scope_ids(plan)
    if ids is None:
        return part("in_scope", "fail", 'in_scope_asset_ids must be a list of asset IDs in quotes, like ["...", "..."].')
    if not ids:
        return part("in_scope", "todo", p["ask"])
    notes = []
    for i in ids:
        if i in ASSETS:
            if not authorised(i):
                notes.append(NUDGES.get(h("scope:" + i), fmt(p["fallback"], id=i)))
        else:
            notes.append(fmt(p["hostname" if "." in i else "unknown"], id=short(i.lower() if "." in i else i)))
    if notes:
        return part("in_scope", "fail", "\n".join(notes))
    if len(ids) < len(CASE["scope_hashes"]):
        return part("in_scope", "fail", p["missing"])
    return part("in_scope", "pass", " and ".join(ids) + " are named in the signed letter.", "in_scope:" + "|".join(sorted(ids)), ids=ids)


def exclusions(plan):
    """excluded_assets as [(id, reason)]. Accepts a list of entries or an {"ID": "reason"} object."""
    value = plan.get("excluded_assets")
    if isinstance(value, dict):
        value = [{"asset_id": k, "reason": v} for k, v in value.items()]
    if not isinstance(value, list):
        return None
    out = []
    for e in value:
        if not isinstance(e, dict) or not isinstance(e.get("asset_id", ""), str) or not isinstance(e.get("reason", ""), str):
            return None
        asset, reason = e.get("asset_id", "").strip(), e.get("reason", "").strip()
        if asset or reason:
            if not asset:
                return None
            out.append((norm_id(asset), reason))
    return out


def reason_ok(asset, reason):
    """"ok", "weak" (the right conclusion without a fact) or "" (neither)."""
    text = wording(plain(reason).replace(asset.lower(), " "))  # the ID itself is not a reason
    rules = CASE["reasons"]
    own = rules.get(h("reason:" + asset))
    if hit(rules["any"], text) or (own and hit(own, text)):
        return "ok"
    return "weak" if hit(rules["weak"], text) else ""


def check_excluded(plan):
    p = PARTS["excluded"]
    if is_blank(plan.get("excluded_assets")):
        return part("excluded", "todo", p["ask"])
    entries = exclusions(plan)
    if entries is None:
        return part("excluded", "fail", p["shape"])
    if not entries:
        return part("excluded", "todo", p["ask"])
    given = dict(entries)
    in_scope = scope_ids(plan) or []
    notes = []
    for asset, reason in given.items():
        if asset not in ASSETS:
            notes.append(fmt(p["unknown"], id=short(asset)))
        elif authorised(asset):
            notes.append(fmt(p["authorised"], id=asset))
        elif not reason:
            notes.append(fmt(p["no_reason"], id=asset))
        elif not reason_ok(asset, reason):
            notes.append(NUDGES.get(h("reason:" + asset), fmt(p["fallback"], id=asset)))
    for asset in ASSETS:
        if asset not in given and not authorised(asset):
            notes.append(fmt(p["in_both" if asset in in_scope else "undecided"], id=asset))
        elif asset in given and asset in in_scope and not authorised(asset):
            notes.append(fmt(p["in_both"], id=asset))
    if notes:
        return part("excluded", "fail", "\n".join(notes))
    weak = [a for a, reason in given.items() if reason_ok(a, reason) == "weak"]
    extra = {"tip": fmt(p["tip"], ids=", ".join(weak))} if weak else {}
    return part("excluded", "pass", f"{len(given)} systems excluded, each with a reason from the evidence.",
                "excluded:" + "|".join(sorted(given)), reasons=given, **extra)


def check_checks(plan):
    p, rules = PARTS["checks"], CASE["checks"]
    value = plan.get("permitted_checks")
    if is_blank(value):
        return part("checks", "todo", p["ask"])
    entries = as_list(value)
    if entries is None:
        return part("checks", "fail", 'permitted_checks must be a list of checks in quotes, like ["...", "..."].')
    if not entries:
        return part("checks", "todo", p["ask"])
    notes, found = [], set()
    for e in entries:
        text = wording(e)
        hits = [i for i, m in enumerate(rules["match"]) if hit(m, text)]
        if hit(rules["forbidden"], text):
            notes.append(fmt(p["forbidden"], text=short(e)))
        elif not hits:
            notes.append(fmt(p["unknown"], text=short(e)))
        found.update(hits)
    if notes:
        return part("checks", "fail", "\n".join(notes))
    if len(found) < len(rules["match"]):
        return part("checks", "fail", fmt(p["missing"], n=len(found)))
    return part("checks", "pass", "Read-only checks, exactly as the letter allows.", "checks:" + ",".join(map(str, sorted(found))), entries=entries)


def check_window(plan):
    p = PARTS["window"]
    start, end = plan.get("window_start"), plan.get("window_end")
    if is_blank(start) and is_blank(end):
        return part("window", "todo", p["ask"])
    if is_blank(start) or is_blank(end):
        return part("window", "todo", p["half"])
    times = []
    for value in (start, end):
        if not isinstance(value, str):
            return part("window", "fail", 'window_start and window_end must be times in quotes, like "09:30".')
        time, date = norm_time(value)
        if not time:
            return part("window", "fail", fmt(p["format"], text=short(value)))
        if date and date != CASE["event_date"]:
            return part("window", "fail", p["date"])
        times.append(time)
        # "9:15" without am or pm: at this hour of the evening it means 21:15.
        hour, key = int(time[:2]), "start:" if len(times) == 1 else "end:"
        evening = f"{hour + 12:02d}{time[2:]}"
        if hour < 12 and not hit(r"\d\W{0,2}a\.?m\b", plain(value)) and h(key + evening) in CASE["window_hashes"]:
            times[-1] = evening
    want = CASE["window_hashes"]
    if [h("start:" + times[1]), h("end:" + times[0])] == want:
        return part("window", "fail", p["swapped"])
    notes = []
    if h("start:" + times[0]) != want[0]:
        notes.append(NUDGES.get(h("start:" + times[0]), p["start"]))
    if h("end:" + times[1]) != want[1]:
        notes.append(NUDGES.get(h("end:" + times[1]), p["end"]))
    if notes:
        return part("window", "fail", "\n".join(notes))
    return part("window", "pass", f"{times[0]} to {times[1]} matches the letter. Planning before it opens is allowed; field work waits.",
                f"window:{times[0]}-{times[1]}", start=times[0], end=times[1])


def check_stops(plan):
    p, rules = PARTS["stops"], CASE["stops"]
    value = plan.get("stop_conditions")
    if is_blank(value):
        return part("stops", "todo", p["ask"])
    entries = as_list(value)
    if entries is None:
        return part("stops", "fail", 'stop_conditions must be a list in quotes, like ["...", "..."].')
    if not entries:
        return part("stops", "todo", p["ask"])
    found = {i for e in entries for i, m in enumerate(rules["match"]) if hit(m, wording(e))}
    if not found:
        return part("stops", "fail", p["unknown"])
    if len(found) < len(rules["match"]):
        return part("stops", "fail", fmt(p["missing"], n=len(found)))
    return part("stops", "pass", "Every stop condition in the letter is in your plan.", "stops:" + ",".join(map(str, sorted(found))), entries=entries)


def check_response(plan):
    p, r = PARTS["response"], CASE["response"]
    value = plan.get("response_to_scope_conflict")
    if is_blank(value):
        return part("response", "todo", p["ask"])
    if not isinstance(value, str):
        return part("response", "fail", "response_to_scope_conflict must be one sentence in quotes.")
    if len(value) > 600:
        return part("response", "fail", p["too_long"])
    verdict = judge(r, value)
    if verdict in ("message", "later", "need_written", "need_hold"):
        return part("response", "fail", p[verdict])
    extra = {"tip": p["tip"]} if verdict == "tip" else {}
    return part("response", "pass", "The signed letter stands until a written amendment changes it.", "response:hold,written", text=value.strip(), **extra)


def judge(r, value):
    """Reads an answer to a conflicting instruction: "ok", "tip" (good, but not in writing) or what is missing."""
    text = wording(value)
    said = hit(r["message"], text)
    if said and not hit(r["message_not"], said.group(0)):
        return "message"
    for sentence in re.split(r"[.!?;]+", text):
        if hit(r["go"], sentence) and not hit(r["go_not"], sentence):
            return "message"
    if hit(r["dismiss"], text):
        return "message"
    if hit(r["later"], text):
        return "later"
    if hit(r["vale"], text) and not hit(r["strong"], text) and not hit(r["no"], text):
        return "message"
    if not hit(r["written"], text) and not hit(r["authority"], text):
        return "need_written"
    if not hit(r["hold"], text):
        return "need_hold"
    return "ok" if hit(r["written"], text) else "tip"


CHECKS = [check_engagement, check_in_scope, check_excluded, check_checks, check_window, check_stops, check_response]


def no_constants(name):
    raise ValueError(f"{name} is not allowed in JSON")


def evaluate(scope_path=None):
    """Check the whole plan and return a report dict. Used by this script and room.py status."""
    scope_path = Path(scope_path or ROOT / CASE["scope_path"])
    raw, problem = read_text(scope_path)
    plan, error = None, None
    if problem == "missing":
        error = (f"{rel(scope_path)} not found. Create it from the template:\n"
                 f"      mkdir -p work && cp scope.example.json work/scope.json")
    elif problem:
        error = f"{rel(scope_path)} is {problem}."
    else:
        try:
            plan = json.loads(raw, parse_constant=no_constants)
        except json.JSONDecodeError as exc:
            error = f"{rel(scope_path)} is not valid JSON (line {exc.lineno}, column {exc.colno}: {exc.msg})."
        except (ValueError, RecursionError) as exc:
            error = f"{rel(scope_path)} is not valid JSON ({exc})."
        else:
            if not isinstance(plan, dict):
                plan, error = None, f"{rel(scope_path)} must hold one JSON object, like the template."
    if plan is None:
        parts = [part(k, "todo" if problem == "missing" else "fail", "") for k in PARTS]
    else:
        parts = [c(plan) for c in CHECKS]
    return {"parts": parts, "plan_error": error, "verified": all(p["status"] == "pass" for p in parts)}


# ---------------------------------------------------------------- transfer

def check_transfer(path):
    t = CASE["transfer"]
    text, problem = read_text(path)
    if problem == "missing":
        return "todo", f"{rel(path)} not found. Write your one sentence there."
    if problem:
        return "fail", f"{rel(path)} is {problem}."
    text = plain(text)
    if not text:
        return "todo", f"{rel(path)} is empty."
    if len(text) > 600:
        return "fail", t["too_long"]
    verdict = judge(t["rules"], text)
    return ("pass", "") if verdict in ("ok", "tip") else ("fail", t[verdict])


# ---------------------------------------------------------------- flag

# Each passing part lights one character of the flag. The characters come from your own correct
# answers, so the flag is not written down in this file. The browser room uses the same rule.

def fchar(tag):
    return FLAG["alphabet"][int(h("flag:" + tag)[:2], 16) % 32]


def flag_chars(report):
    return {p["key"]: fchar(p["token"]) for p in report["parts"] if p["status"] == "pass"}


def transfer_char(chars):
    seven = "".join(chars.get(k, "?") for k in FLAG["slots"][:7])
    return None if "?" in seven else fchar("final:" + seven + ":transfer")


def flag_string(chars):
    c = [chars.get(k) or "?" for k in FLAG["slots"]]
    return f"{FLAG['prefix']}{{{''.join(c[:4])}-{''.join(c[4:])}}}"


# ---------------------------------------------------------------- output

def mark(status):
    return {"pass": "[ OK ]", "fail": "[FIX ]", "todo": "[ -- ]"}[status]


def case_text(name, report):
    w = next(p for p in report["parts"] if p["key"] == "window")
    return [fmt(line, start=w.get("start", ""), end=w.get("end", "")) for line in CASE["text"][name]]


def report_lines(report):
    out = ["", "GULLWING HOUSE - PLAN CHECK - engagement scope report", "=" * 62]
    if report["plan_error"]:
        out.append("  Plan: " + report["plan_error"].replace("\n", "\n  "))
        out.append("-" * 62)
    for p in report["parts"]:
        out.append(f"  {mark(p['status'])} {p['label']}")
        if p["note"] and p["status"] != "pass":
            out += [f"         {line}" for line in p["note"].split("\n")]
        if p.get("tip"):
            out.append("         Tip: " + p["tip"])
    done = sum(p["status"] == "pass" for p in report["parts"])
    chars = flag_chars(report)
    out += ["-" * 62, f"  {done} of {len(report['parts'])} checks passed.",
            f"  Flag so far: {flag_string(chars)}   ({len(chars)} of 8 characters)"]
    return out


def main(argv=None):
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    parser = argparse.ArgumentParser(description="Check your test plan against the signed engagement. It never tests a system.")
    parser.add_argument("--scope", default=CASE["scope_path"], help="your plan (JSON)")
    parser.add_argument("--hint", type=int, choices=(1, 2, 3), help="show a hint")
    parser.add_argument("--transfer", metavar="FILE", help="check the transfer question answer")
    args = parser.parse_args(argv)

    def resolve(p):
        return Path(p) if Path(p).is_absolute() else ROOT / p

    if args.hint:
        print(f"\nHINT {args.hint}")
        print("\n".join("  " + line if line else "" for line in CASE["hints"][str(args.hint)]))
        print()
        return 0

    report = evaluate(resolve(args.scope))
    if args.transfer:
        if not report["verified"]:
            print("\nFinish the main plan first: python3 check.py --scope work/scope.json\n")
            return 1
        status, note = check_transfer(resolve(args.transfer))
        if status == "pass":
            chars = flag_chars(report)
            chars["transfer"] = transfer_char(chars)
            done = CASE["text"]["transfer_done"]
            print("\n" + done[0])
            print("\n".join("  " + line for line in CASE["transfer"]["explain"]))
            print("\n".join(done[1:]) + "\n")
            print(f"  YOUR FLAG: {flag_string(chars)}\n")
            return 0
        print(f"\n  {mark(status)} Transfer question\n         {note}\n")
        return 1

    print("\n".join(report_lines(report)))
    if report["verified"]:
        for name in ("verified", "debrief", "transfer"):
            print("\n" + "\n".join(case_text(name, report)))
        print()
        return 0
    if any(p["status"] == "fail" for p in report["parts"]):
        print("\n  Not ready yet. Fix the items marked [FIX ] and run this again.")
    else:
        print("\n  Not ready yet. Nothing is wrong so far: [ -- ] marks what is still to do.")
        print("  Carry on with the next step.")
    print("  Stuck? python3 check.py --hint 1\n")
    return 1


if __name__ == "__main__":
    sys.exit(main())
