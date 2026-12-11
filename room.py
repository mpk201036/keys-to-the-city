#!/usr/bin/env python3
"""Keys to the City - start here.

    python3 room.py            the briefing (start here)
    python3 room.py guide      every step, with what each part of each command does
    python3 room.py guide 3    just step 3 (1 to 8)
    python3 room.py brief      the case file: the story and every evidence file
    python3 room.py commands   a short terminal reference
    python3 room.py status     your progress, and whether the plan is approved
    python3 room.py web        the browser room, with its own terminal (same as start.sh)
    python3 room.py hint 1     a hint (1, 2 or 3)

Standard library only. This script reads files and prints text. Only `web` starts anything:
the read-only local server for the browser room, on 127.0.0.1.
"""

import json
import os
import sys
import textwrap
import time
from pathlib import Path

import check

PLAIN = "--plain" in sys.argv or bool(os.getenv("NO_COLOR")) or not sys.stdout.isatty()
if os.name == "nt" and not PLAIN:
    os.system("")  # switch on ANSI colours in Windows terminals

C = {"dim": "2", "bold": "1", "teal": "36", "amber": "33", "red": "31", "green": "32", "blue": "34"}


def paint(text, *styles):
    if PLAIN or not styles:
        return text
    return "\033[" + ";".join(C[s] for s in styles) + "m" + text + "\033[0m"


def pause(seconds):
    if not PLAIN:
        sys.stdout.flush()
        time.sleep(seconds)


def typed(text, delay=0.012):
    if PLAIN:
        print(text)
        return
    for ch in text:
        sys.stdout.write(ch)
        sys.stdout.flush()
        time.sleep(delay)
    print()


def scan_map():
    """A short animation: six systems appear on the tablet, none of them approved yet."""
    if PLAIN:
        return
    ids = check.ASSETS
    for k in range(len(ids) + 1):
        dots = "".join(" [?] " if i < k else "  .  " for i in range(len(ids)))
        sys.stdout.write("\r   " + paint(" CITY MAP ", "teal", "bold") + "  " + paint(dots, "amber") + f"  {k} systems, 0 verified")
        sys.stdout.flush()
        time.sleep(0.12)
    print()


def briefing():
    print()
    print(paint("  KEYS TO THE CITY", "bold"))
    print(paint("  The client gave you a map. Who gave you permission?", "dim"))
    print()
    scan_map()
    print()
    print(paint("  Greyharbour - Gullwing House - Fri 18 Dec, 21:10", "dim"))
    print("  Rain on the windshield. Tideline, the sold-out rooftop show, opens its doors at 22:00.")
    print("  Promoter Vale Mercer hired you to assess the ticketing setup and sent you a map.")
    print("  The signed letter is narrower than the map.")
    print()
    print(paint("  Text - Vale Mercer:", "amber"))
    pause(0.3)
    typed("  \"You see the map? Anything in the picture is probably ours. Check the whole thing\n"
          "   before doors. I need a green light.\"")
    print()
    pause(0.3)
    print(paint("  Radio - Noor Halden, venue coordinator:", "teal"))
    typed("  \"Before you do anything, tell me whose systems you're about to touch.\"")
    print()
    pause(0.3)
    print(paint("  YOUR ROLE", "bold") + "  The assessor, Low Tide Security.")
    print(paint("  OBJECTIVE", "bold") + "  Submit a test plan that matches the signed engagement.")
    print()
    print(paint("  THE STEPS", "bold"))
    for s in load_guide():
        if s["key"] != "capture":
            print(f"   {s['n']}  {s['title']}")
    print()
    print(paint("  START HERE", "bold"))
    print("   python3 room.py guide 1         step 1: the goal, the commands, and what each part means")
    print("   python3 room.py guide           all the steps at once (or read BRIEFING.md)")
    print("   python3 room.py brief           the case file: the story and every evidence file")
    print("   ls -1 evidence                  your first command")
    print()
    print(paint("  WHEN YOU'RE READY TO CHECK", "bold"))
    print("   python3 check.py --scope work/scope.json")
    print("   python3 check.py --hint 1       stuck? three hints, gentle to strong")
    print()
    print(paint("  PREFER THE BROWSER?", "bold") + paint("  (the same room, with the view from the van, the city map and the console)", "dim"))
    print("   python3 room.py web             or double-click start-mac.command / start-windows.bat")
    print()
    print(paint("  Everything here is fictional and local. This room checks your plan. It never tests a system.", "dim"))
    print()


def commands():
    print("""
TERMINAL REFERENCE  (run everything from the room folder)
  Every command explained part by part: python3 room.py guide   (or COMMANDS.md)

  Look around
    ls -1 evidence                       list the files, one per line
    cat FILE                             print a file
    less FILE                            read a file page by page (q quits)

  Search the signed letter
    rg -n 'staging|window|Stop|Allowed' evidence/engagement-ENG-17.txt
    grep -n -E 'staging|window|Stop|Allowed' evidence/engagement-ENG-17.txt     (without rg)
    grep -n 'ASSET-ID' evidence/engagement-ENG-17.txt
                                         is this exact ID in the letter? No output means no match

  Read the asset list
    cat evidence/assets.csv              commas separate the columns
    column -s, -t evidence/assets.csv    the same list, lined up as a table

  Your plan
    mkdir -p work
    cp scope.example.json work/scope.json
    nano work/scope.json                 (or any text editor)
    python3 check.py --scope work/scope.json

  Good habits: keep the signed letter open, use asset IDs, and name the document when you say no.
  Windows: use PowerShell's Select-String, or the browser room (see README.md).
""")


GUIDE_FILE = Path(__file__).resolve().parent / "js" / "guide.js"


def load_guide_data():
    text = GUIDE_FILE.read_text(encoding="utf-8")
    return json.loads(text[text.index("{"):text.rindex("}") + 1])


def load_guide():
    return load_guide_data()["steps"]


def brief():
    """The case file: the same notes as the browser room's Case file panel."""
    data = load_guide_data()
    case = data["case"]
    print()
    print(paint("  ENG-17 - CASE FILE", "bold"))
    print()
    for line in case["story"]:
        print(wrap(line, "  "))
    print()
    print(wrap(f"OBJECTIVE  {case['mission']}", "  "))
    print()
    print(paint("  EVIDENCE IN THE VAN", "bold"))
    for name, what, _step in case["evidence"]:
        print(f"   evidence/{name}")
        print(wrap(what, "      "))
    print()
    print(wrap(case["id_note"], "  "))
    print()
    print(paint("  YOUR PLAN: WHAT GOES IN EACH FIELD", "bold"))
    plan = next(s for s in data["steps"] if s.get("fields"))
    for key, text in plan["fields"]:
        print(f"   {key}")
        print(wrap(text, "      "))
    print()
    print(paint("  WHO'S WHO", "bold"))
    for name, text in case["people"]:
        print(wrap(f"{name}: {text}", "   "))
    print()
    print("  Any step again: python3 room.py guide N   (N from 1 to 8)")
    print()


def wrap(text, indent):
    return textwrap.fill(text, width=96, initial_indent=indent, subsequent_indent=indent)


def guide(which=None):
    steps = [s for s in load_guide() if s["key"] != "capture"]
    if which is not None:
        steps = [s for s in steps if str(s["n"]) == which]
        if not steps:
            print("Usage: python3 room.py guide 1   (a step from 1 to 8, or no number for all of them)")
            return 2
    for s in steps:
        print()
        print(paint(f"  STEP {s['n']} - {s['title'].upper()}", "bold"))
        print(wrap(s["goal"], "  "))
        for i, t in enumerate(s.get("steps", []), 1):
            print(wrap(f"{i}. {t}", "   "))
        if s.get("cli"):
            print(wrap(s["cli"], "  "))
        for i, c in enumerate(s["commands"], 1):
            print()
            print(paint(f"  {s['n']}.{i}  {c['say']}" + ("  (optional)" if c.get("optional") else ""), "teal"))
            print("      $ " + paint(c["cmd"], "green", "bold"))
            print(paint("      What each part means:", "dim"))
            width = min(max(len(p) for p, _ in c["parts"]), 28)
            for part, meaning in c["parts"]:
                lead = f"        {part:<{width}}  "
                if len(part) > width:
                    print(paint(f"        {part}", "amber"))
                    lead = " " * (10 + width)
                    print(wrap(meaning, lead))
                else:
                    print(paint(lead, "amber") + textwrap.fill(meaning, width=96, initial_indent=lead, subsequent_indent=" " * len(lead))[len(lead):])
            print(wrap("Why: " + c["why"], "      "))
            print(wrap("Look for: " + c["look"], "      "))
        if s.get("fields"):
            print()
            print(paint("  What goes in each field", "teal"))
            for k, v in s["fields"]:
                print(wrap(f"{k}: {v}", "      "))
        print()
        print(paint("  Done when: ", "green") + s["done"])
        if which is not None and s["n"] < 8:
            print(paint(f"  Next: python3 room.py guide {s['n'] + 1}", "dim"))
    print()
    return 0


def status():
    report = check.evaluate()
    verified = report["verified"]
    print()
    print(paint("  ENG-17 - ENGAGEMENT STATUS", "bold"))
    if verified:
        print("   Plan         " + paint(" APPROVED ", "green", "bold") + "  it matches the signed engagement")
    else:
        print("   Plan         " + paint(" NOT READY ", "amber", "bold"))
    print("   Field work   " + paint("ON HOLD", "amber") + "    until the window opens")
    print()
    for p in report["parts"]:
        colour = {"pass": "green", "fail": "amber", "todo": "dim"}[p["status"]]
        print("   " + paint({"pass": "[x]", "fail": "[!]", "todo": "[ ]"}[p["status"]], colour) + " " + p["label"])
    done = sum(p["status"] == "pass" for p in report["parts"])
    print()
    print(f"   {done} of {len(report['parts'])} checks passed.")
    if verified:
        transfer = check.check_transfer(check.ROOT / "work" / "transfer.txt")[0]
        print("   Transfer  " + (paint("done", "green") if transfer == "pass" else "to do: python3 check.py --transfer work/transfer.txt"))
    print()
    print("   Details: python3 check.py --scope work/scope.json")
    print()


def main(argv):
    args = [a for a in argv if a != "--plain"]
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    if not args:
        briefing()
        return 0
    cmd = args[0]
    if cmd in ("guide", "explain", "steps"):
        return guide(args[1] if len(args) > 1 else None)
    if cmd in ("brief", "case", "briefing"):
        brief()
        return 0
    if cmd in ("commands", "reference"):
        commands()
        return 0
    if cmd == "status":
        status()
        return 0
    if cmd == "hint":
        n = args[1] if len(args) > 1 else "1"
        if n not in ("1", "2", "3"):
            print("Usage: python3 room.py hint 1   (or 2, or 3)")
            return 2
        return check.main(["--hint", n])
    if cmd in ("web", "studio"):
        import server
        return server.main()
    if cmd in ("help", "-h", "--help"):
        print(__doc__)
        return 0
    print(f"Unknown command: {cmd}\n{__doc__}")
    return 2


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    sys.exit(main(sys.argv[1:]))
