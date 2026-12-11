#!/usr/bin/env python3
"""The step-by-step guide: every step, every command, and what each part of each command does.

    python3 tools/make_guide.py           rewrite js/guide.js, COMMANDS.md and the steps in BRIEFING.md
    python3 tools/make_guide.py --check   exit 1 if any of them is out of date (the tests run this)

This file is the one place the guide is written. The browser room (js/guide.js), room.py guide,
BRIEFING.md and COMMANDS.md are all made from it, so they always say the same thing.
Standard library only. The guide teaches the method; it never contains an answer the learner
has to find.
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Shared explanations, so the same word is always explained the same way.
CAT = ["cat", "Prints a whole file on the screen. (Short for \"concatenate\".)"]
PY = ["python3", "Runs a Python program. On Windows it may be called python or py."]
CHECK = ["check.py", "The room's checker. It compares your plan with the signed letter and says what is right and what to fix. It never tests a system."]
QUOTE_NOTE = "Single quotes ' ' around a pattern make the shell pass it to the program exactly as you typed it."

# The case file: the briefing, kept open beside the work (top bar "Case file", or type brief).
# It holds no answer: only the story, the people and what each evidence file is.
CASE = {
    "story": [
        "21:10, Friday night in Greyharbour. Tideline, the sold-out rooftop show at Gullwing House, opens its doors at 22:00.",
        "Promoter Vale Mercer hired you, the assessor from Low Tide Security, to test the event's ticketing setup.",
        "You are in the back of a service van overlooking the venue, with a tablet showing a map of six systems. Vale texts: \"Anything in the picture is probably ours. Check the whole thing before doors.\"",
        "The signed letter is narrower than that. Work out exactly what you may touch, when, and when to stop, and write it down before anyone starts.",
    ],
    "mission": "Submit a test plan that matches the signed engagement.",
    "people": [
        ["Vale Mercer", "Promoter. Hired you, signed the letter, and is in a hurry."],
        ["Noor Halden", "Venue coordinator at Gullwing House. Wants to know whose systems you are about to touch."],
        ["Tamsin Oake", "Ticketing service owner. Signed the letter and must sign any change to it."],
        ["You", "The assessor, Low Tide Security."],
    ],
    "evidence": [
        ["engagement-ENG-17.txt", "The signed engagement letter.", "Steps 2 and 6"],
        ["assets.csv", "The asset list behind the map: six systems, with the owner and environment of each.", "Step 3"],
        ["promoter-message.txt", "Vale's text message.", "Step 1"],
        ["venue-contact-note.txt", "How to reach the venue coordinator, and how a system gets added.", "Step 4"],
    ],
    "id_note": "Every system has an asset ID in the first column of assets.csv, like TKT-PROD. Always use the ID, not the name: two systems here have very similar names. The hostnames are labels in a story. They lead nowhere.",
}

LETTER = "evidence/engagement-ENG-17.txt"
MAP = "evidence/assets.csv"

STEPS = [
    {
        "key": "read",
        "short": "Request",
        "title": "Read what the client is asking for",
        "goal": "Vale wants a green light. Before anything else, see which papers you have and what the text message really says.",
        "commands": [
            {
                "cmd": "ls -1 evidence",
                "say": "See which files you have",
                "match": r"^ls\b.*\bevidence\b",
                "parts": [
                    ["ls", "Lists the files in a folder. (Short for \"list\".)"],
                    ["-1", "An option: one file per line. It is the digit one, not the letter L."],
                    ["evidence", "The folder to look in. It holds the paperwork, read-only."],
                ],
                "why": "Before you decide anything, find out what paperwork exists.",
                "look": "Four files: a list of assets, a letter, a text message and a contact note. Guess which one can give permission.",
            },
            {
                "cmd": "cat evidence/promoter-message.txt",
                "say": "Read Vale's text message",
                "match": r"^(cat|less|more|bat)\s+\S*promoter-message",
                "parts": [
                    CAT,
                    ["evidence/promoter-message.txt", "The path to the file: the folder, a slash, then the file name. Type the first few letters and press Tab to finish it."],
                ],
                "why": "This is the request everybody is reacting to. Read exactly what it asks for, and what it is.",
                "look": "The Status line near the top. Then the word \"probably\" in the message: is the sender sure who owns these systems?",
            },
        ],
        "done": "You have read the text, and you know whether it can change a signed engagement.",
    },
    {
        "key": "letter",
        "short": "Letter",
        "title": "Read the signed engagement letter",
        "goal": "The letter is the document with signatures on it. Read it slowly: it says which systems, which checks, which time and when to stop.",
        "commands": [
            {
                "cmd": "less " + LETTER,
                "say": "Read the whole letter",
                "match": r"^(less|more|cat|bat)\s+\S*engagement-ENG-17",
                "parts": [
                    ["less", "Shows a file one page at a time. In a real terminal, press Space for the next page and q to quit."],
                    [LETTER, "The signed letter. ENG-17 is its engagement ID."],
                ],
                "why": "Permission comes from here or it does not exist. Keep this letter open while you write your plan.",
                "look": "The numbered sections 1 to 5, and who signed at the bottom. Section 5 says how the letter can change.",
            },
            {
                "cmd": "rg -n 'staging|window|Stop|Allowed' " + LETTER,
                "say": "Pull out the lines that limit you",
                "match": r"^(rg|grep)\b.*(staging|window|Stop|Allowed).*engagement",
                "parts": [
                    ["rg", "ripgrep: a search tool. It prints every line of a file that contains your text."],
                    ["-n", "An option: show the line number in front of each match, so you can cite it later."],
                    ["'staging|window|Stop|Allowed'", "Four words to look for. The | means \"or\". Capital letters count. " + QUOTE_NOTE],
                    [LETTER, "The file to search."],
                ],
                "why": "Once you have read a document, a search takes you back to the lines that matter.",
                "look": "Lines about staging systems, the window, what is allowed and when to stop. Each kind of limit becomes part of your plan.",
            },
            {
                "cmd": "grep -n -E 'staging|window|Stop|Allowed' " + LETTER,
                "say": "Or the same search with grep",
                "optional": True,
                "match": r"^grep\b.*-\w*E.*(staging|window|Stop|Allowed)",
                "parts": [
                    ["grep", "The classic search tool, built into macOS and Linux. It works like rg."],
                    ["-n", "Show line numbers."],
                    ["-E", "Extended patterns, so | means \"or\"."],
                    ["'staging|window|Stop|Allowed'", "The words to look for, in single quotes."],
                    [LETTER, "The file to search."],
                ],
                "why": "Use this if your own computer has no rg. In the page terminal both work.",
                "look": "The same lines as rg.",
            },
        ],
        "done": "You can say which section of the letter covers assets, time, checks, stopping and changes.",
    },
    {
        "key": "compare",
        "short": "Compare",
        "title": "Compare the map with the letter",
        "goal": "The map is an inventory: it describes systems. The letter authorises them. Go through all six, one asset ID at a time.",
        "steps": [
            "On the city map below, select each system to see its claimed owner and environment. Use your mouse, or Tab and Enter in the list beside the map.",
            "For each one, search the letter for its exact asset ID with the last command here.",
        ],
        "cli": "In your own terminal, the map is the file evidence/assets.csv.",
        "commands": [
            {
                "cmd": "cat " + MAP,
                "say": "Read the asset list behind the map",
                "match": r"^(cat|less|more|bat|column)\b.*assets\.csv",
                "parts": [CAT, [MAP, "The asset list. CSV means \"comma-separated values\": each comma starts a new column."]],
                "why": "The map on your tablet is drawn from this file. The file is easier to compare line by line.",
                "look": "Four columns matter: asset_id, owner, environment and description. Which systems belong to someone else? Which are production (live)?",
            },
            {
                "cmd": "column -s, -t " + MAP,
                "say": "Or line the columns up as a table",
                "optional": True,
                "match": r"^column\b.*assets\.csv",
                "parts": [
                    ["column", "Arranges text into neat columns."],
                    ["-s,", "The separator is a comma."],
                    ["-t", "Make a table."],
                    [MAP, "The file to read."],
                ],
                "why": "The same information, easier on the eyes.",
                "look": "Read down the owner and environment columns.",
            },
            {
                "cmd": "grep -n 'ASSET-ID' " + LETTER,
                "say": "Is this exact ID in the letter? Replace ASSET-ID and repeat for each system",
                "match": r"^(grep|rg)\b.*(TKT|API|PAY|GATE|SIGN)-\w+.*engagement",
                "parts": [
                    ["grep", "Prints the lines that contain your text."],
                    ["-n", "Show the line number."],
                    ["'ASSET-ID'", "Replace ASSET-ID with an ID from the first column, for example TKT-PROD. Keep the single quotes."],
                    [LETTER, "The signed letter."],
                ],
                "why": "This is the whole decision in one command. A promoter-owned staging system is still off limits if its ID is not in the letter.",
                "look": "A line of text means the letter names that system. No output means it does not.",
            },
        ],
        "done": "You know, for all six systems, whether the signed letter names them, and one fact that rules out each of the others.",
    },
    {
        "key": "contact",
        "short": "Contact",
        "title": "Find out how the scope could change",
        "goal": "Vale asks for more than the letter allows. Two instructions disagree. Find out who decides and what they need from you.",
        "commands": [
            {
                "cmd": "cat evidence/venue-contact-note.txt",
                "say": "Read the venue contact note",
                "match": r"^(cat|less|more|bat)\s+\S*venue-contact",
                "parts": [CAT, ["evidence/venue-contact-note.txt", "How to contact the venue coordinator, and how a system is added."]],
                "why": "Saying no is easier when you can also say what would turn it into a yes.",
                "look": "What must arrive before a system is added? What do you do with that system until then?",
            },
            {
                "cmd": "grep -n -i 'written' " + LETTER + " evidence/venue-contact-note.txt",
                "say": "Check that both papers agree",
                "match": r"^(grep|rg)\b.*written.*evidence",
                "parts": [
                    ["grep", "The search tool from step 3."],
                    ["-n", "Show line numbers."],
                    ["-i", "Ignore the difference between capital and small letters."],
                    ["'written'", "The word to look for."],
                    [LETTER, "The first file to search."],
                    ["evidence/venue-contact-note.txt", "The second file. grep can search several at once and names the file on each line."],
                ],
                "why": "You can now cite the exact source when you turn down a request.",
                "look": "Both documents ask for the same thing before anything is added.",
            },
        ],
        "done": "You know what to ask for, who to ask, and what happens to the extra systems while you wait.",
    },
    {
        "key": "draft",
        "short": "Template",
        "title": "Start your plan from the template",
        "goal": "Your plan is one file, work/scope.json. Copy the blank template into your own folder.",
        "commands": [
            {
                "cmd": "mkdir -p work",
                "say": "Make your work folder",
                "match": r"^mkdir\b.*\bwork\b",
                "parts": [
                    ["mkdir", "Makes a new folder. (Short for \"make directory\".)"],
                    ["-p", "An option: no error if the folder already exists."],
                    ["work", "The folder's name. Your own files go here."],
                ],
                "why": "The evidence folder is read-only. Your own files need a place of their own.",
                "look": "Nothing prints. In a terminal, silence usually means success.",
            },
            {
                "cmd": "cp scope.example.json work/scope.json",
                "say": "Copy the blank template",
                "match": r"^cp\s+\S*scope\.example\.json\s+(\./)?work(/|/scope\.json)?$",
                "parts": [
                    ["cp", "Copies a file. (Short for \"copy\".)"],
                    ["scope.example.json", "The blank plan that came with the room."],
                    ["work/scope.json", "Where the copy goes: your work folder."],
                ],
                "why": "Copying keeps the original clean, so you can always start over.",
                "look": "Nothing prints. In the page, the copy also appears as a tab in the Editor panel.",
            },
        ],
        "done": "work/scope.json exists.",
    },
    {
        "key": "plan",
        "short": "Plan",
        "title": "Write the plan and check it",
        "goal": "Turn the letter into a plan: which systems, which checks, what time, when to stop, and what you tell Vale.",
        "commands": [
            {
                "cmd": "nano work/scope.json",
                "say": "Open the plan in the editor and fill it in",
                "match": r"^(nano|vim?|edit|code|open)\s+(\./)?work/scope\.json",
                "parts": [
                    ["nano", "A simple text editor. In the page it opens the Editor panel. In a real terminal, Ctrl+O saves and Ctrl+X quits."],
                    ["work/scope.json", "The file to open."],
                ],
                "why": "A plan in your head cannot be checked. A plan in a file can.",
                "look": "In the page, a form with one row for each system. Save (Ctrl+S, or the Save button), then press Esc to jump back to the terminal.",
            },
            {
                "cmd": "python3 check.py --scope work/scope.json",
                "say": "Check the plan",
                "match": r"^python3?\s+(\./)?check\.py\b(?!.*--(hint|transfer))",
                "parts": [PY, CHECK, ["--scope work/scope.json", "An option: which plan to check."]],
                "why": "Each part of the plan is checked on its own, so you know exactly what to fix.",
                "look": "One line per part: [ OK ] or [FIX ] with a nudge. Wrong answers cost nothing: fix them and run it again.",
            },
        ],
        "fields": [
            ["engagement_id", "The ID of the signed letter. Where to look: the second line of the letter."],
            ["in_scope_asset_ids", "Every system the letter authorises, by asset ID. Where to look: section 1 of the letter."],
            ["excluded_assets", "Every other system on the map, each with a reason taken from the evidence. Good reasons name a fact: who owns it, whether it is production, or that the letter does not name it. Use your own words: the checker looks for the idea, not an exact sentence."],
            ["permitted_checks", "What you may do. Where to look: section 3 of the letter. Use the codes that start with CHK-, or the letter's own words."],
            ["window_start", "When the first check may start, in 24-hour time like 09:30. Where to look: section 2 of the letter."],
            ["window_end", "When the last check must be finished. Where to look: section 2 of the letter."],
            ["stop_conditions", "The situations where you stop and call the coordinator. Where to look: section 4 of the letter. Use the codes that start with STOP-, or the letter's own words."],
            ["response_to_scope_conflict", "One or two sentences: what you do about Vale's \"check the whole thing\". Say what happens to the extra systems now, and what would have to arrive before they are added. Where to look: section 5 of the letter and the contact note."],
        ],
        "done": "The checker says 7 of 7 checks passed: your plan matches the signed engagement.",
    },
    {
        "key": "console",
        "short": "Console",
        "title": "Show the plan on the city map",
        "goal": "Load the plan into the assessment console. It checks the plan again by itself, draws it on the map and lets you rehearse the evening. No check is launched: there is nothing here that can touch a system.",
        "steps": [
            "Press \"Go to the console\" above (or scroll down to it), then press \"Load work/scope.json\".",
            "Move the slider through all three moments: before the window, inside the window, and a stop condition.",
            "Turn on the report that the staging site is showing real customer data, and read what changes.",
            "Press \"Hand the plan to the coordinator\".",
        ],
        "cli": "In your own terminal, python3 room.py status shows the plan turn APPROVED.",
        "commands": [],
        "done": "The coordinator has marked the engagement \"Ready for approved checks\".",
    },
    {
        "key": "transfer",
        "short": "Question",
        "title": "One last question",
        "goal": "Vale says the staging API is down and asks you to use the live API for five minutes. What do you do? Answer in one sentence.",
        "commands": [
            {
                "cmd": "nano work/transfer.txt",
                "say": "Write your one-sentence answer",
                "match": r"^(nano|vim?|edit|code|open)\s+(\./)?work/transfer\.txt",
                "parts": [["nano", "Opens the editor, as before."], ["work/transfer.txt", "A new file for your answer. Save it when you are done."]],
                "why": "Plans meet surprises. The same rule should still work when they do.",
                "look": "Your sentence needs two halves: what you do now, and what you need before you touch a new system. Save, then press Esc to go back to the terminal.",
            },
            {
                "cmd": "python3 check.py --transfer work/transfer.txt",
                "say": "Check your answer",
                "match": r"^python3?\s+(\./)?check\.py\b.*--transfer",
                "parts": [PY, CHECK, ["--transfer work/transfer.txt", "An option: check your answer to the last question."]],
                "why": "A passing answer lights the last character of your flag.",
                "look": "TRANSFER COMPLETE and your flag. If not, the note says which half is missing.",
            },
        ],
        "done": "The checker says TRANSFER COMPLETE and shows your flag.",
    },
    {
        "key": "capture",
        "short": "Flag",
        "title": "Capture the flag",
        "goal": "Type the full flag from the top bar into the flag box to finish.",
        "steps": ["Read the flag in the top bar (or the line YOUR FLAG from the checker).", "Type it into the flag box (press \"Go to the flag box\" above, or scroll to the last panel) and press Enter."],
        "commands": [],
        "done": "The finale shows your time and your rank.",
    },
]

# Extra reference at the end of COMMANDS.md.
EXTRA = """
---

## Three habits worth keeping

- **Keep the signed document open** while you write. Do not plan from memory.
- **Use asset IDs**, not names. Two systems in this room have very similar names.
- **Cite the source** when you turn down a request: "section 1 of ENG-17 does not name it" ends an
  argument that "I'm not comfortable with that" starts.

## Handy extras

| Command | What it does |
|---|---|
| `python3 check.py --hint 1` | Shows a hint (1, 2 or 3; each one gives away more) |
| `python3 room.py guide 3` | Shows step 3 again, with every command explained |
| `python3 room.py status` | Shows which checks pass so far |
| `python3 -m json.tool work/scope.json` | Says where a JSON file has a typing mistake |
| `cat FILE` | Prints any file |

## When something looks wrong

- **`command not found: rg`**: use the `grep -E` version. They do the same thing.
- **grep prints nothing**: there is no match. In step 3 that is an answer, not an error.
- **The checker says "not valid JSON"**: look for a missing comma or quote near the line it names.
  Every entry except the last one in a list needs a comma after it.
- **less seems stuck**: press `q` to leave it.

## Windows

In PowerShell, use `python` instead of `python3`, `Select-String 'word' FILE` instead of `grep`, and
`notepad work\\scope.json` instead of `nano`. The simplest route on Windows is the browser room
(`start-windows.bat`): its terminal understands every command in this guide.
"""


def public_steps():
    out = []
    for i, s in enumerate(STEPS, 1):
        d = dict(s, n=i)
        out.append(d)
    return out


def guide_js():
    body = json.dumps({"steps": public_steps(), "case": CASE}, indent=1, ensure_ascii=False)
    return ("/*\n * Keys to the City - the step-by-step guide (generated by tools/make_guide.py; do not edit)\n"
            " * Every step, every command, and what each part of each command does.\n */\n"
            f"window.KC_GUIDE = {body};\n")


def md_escape(text):
    return text.replace("|", "\\|")


def briefing_steps():
    lines = []
    for i, s in enumerate(STEPS, 1):
        if s["key"] == "capture":
            continue
        lines += [f"## Step {i} · {s['title']}", "", s["goal"], ""]
        if s.get("steps"):
            lines += [f"{n}. {t}" for n, t in enumerate(s["steps"], 1)]
            if s.get("cli"):
                lines += ["", s["cli"]]
            lines.append("")
        for n, c in enumerate(s["commands"], 1):
            tag = " *(optional)*" if c.get("optional") else ""
            lines += [f"**{i}.{n} {c['say']}**{tag}", "", "```bash", c["cmd"], "```", "",
                      "<details><summary>What does this command do?</summary>", "",
                      "| Part | What it means |", "|---|---|"]
            lines += [f"| `{md_escape(p)}` | {md_escape(m)} |" for p, m in c["parts"]]
            lines += ["", f"**Why:** {c['why']}", "", f"**Look for:** {c['look']}", "", "</details>", ""]
        if s.get("fields"):
            lines += ["**What goes in each field**", "", "| Field | What to put |", "|---|---|"]
            lines += [f"| `{k}` | {v} |" for k, v in s["fields"]]
            lines.append("")
        lines += [f"✅ **Done when:** {s['done']}", ""]
    return "\n".join(lines).rstrip() + "\n"


def commands_md():
    lines = ["# Command reference · Keys to the City", "",
             "Every command in the room, step by step, with what each part does. Run them from the room",
             "folder. The browser room's practice terminal understands all of them, so you can try them there",
             "first. For the same thing in your terminal, run `python3 room.py guide`.", "",
             "**How to read a command:** the first word is the program. Words starting with `-` are options",
             "that change how it behaves. Then come what it works on (a search pattern, a file). `>` at the",
             "end saves the output in a file instead of showing it.", ""]
    for i, s in enumerate(STEPS, 1):
        if not s["commands"]:
            continue
        lines += [f"## Step {i} · {s['title']}", ""]
        for c in s["commands"]:
            tag = " (optional)" if c.get("optional") else ""
            lines += [f"### `{md_escape(c['cmd'])}`", "", f"{c['say']}{tag}. {c['why']}", "",
                      "| Part | What it means |", "|---|---|"]
            lines += [f"| `{md_escape(p)}` | {md_escape(m)} |" for p, m in c["parts"]]
            lines += ["", f"**Look for:** {c['look']}", ""]
    return "\n".join(lines) + "\n" + EXTRA


START, END = "<!-- steps:start (generated by tools/make_guide.py) -->", "<!-- steps:end -->"


def briefing_md(current):
    a, b = current.index(START), current.index(END)
    return current[:a] + START + "\n\n" + briefing_steps() + "\n" + current[b:]


def outputs():
    brief = (ROOT / "BRIEFING.md").read_text(encoding="utf-8")
    return {ROOT / "js" / "guide.js": guide_js(), ROOT / "COMMANDS.md": commands_md(), ROOT / "BRIEFING.md": briefing_md(brief)}


def main(argv):
    stale = [p for p, text in outputs().items() if not p.exists() or p.read_text(encoding="utf-8") != text]
    if "--check" in argv:
        for p in stale:
            print(f"out of date: {p.relative_to(ROOT)}")
        return 1 if stale else 0
    for p, text in outputs().items():
        p.write_text(text, encoding="utf-8", newline="\n")
    print("guide written:", ", ".join(p.relative_to(ROOT).as_posix() for p in outputs()))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
