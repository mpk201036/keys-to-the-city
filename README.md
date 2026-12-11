# Keys to the City

**The client gave you a map. Who gave you permission?**

A beginner security training room about **penetration-testing scope, rules of engagement and written authorisation**. It takes 15–20 minutes and runs entirely on your own computer, offline, with no account, API key or paid service. You need no pentest experience.

![The welcome page: Gullwing House at night, seen through the rain from the service van](docs/screenshots/welcome.png)

## The story

It's 21:10 in **Greyharbour**, a fictional coastal city. A sold-out rooftop show is about to open its doors. Promoter **Vale Mercer** hired you to assess the event's ticketing setup, and you're in the back of a service van across the road with a map of six systems on your tablet. Then a text arrives:

> *"Anything in the picture is probably ours. Check the whole thing before doors."*

On the radio, venue coordinator **Noor Halden** has a different question:

> *"Before you do anything, tell me whose systems you're about to touch."*

The signed engagement letter is narrower than the map. Check the paperwork, settle the mismatch and hand over a test plan you can defend. Nobody is timing you.

![The room: the step guide, the live view from the van and the practice terminal](docs/screenshots/room.png)

## What makes it fun

| Hook | What happens |
| --- | --- |
| **Live view from the van** | A moving night scene beside your terminal: rain, wipers, the queue and the coordinator at the service entrance. The tablet on your lap shows Vale's texts and every command as you type it, and the radio talks back. |
| **A city map you can inspect** | Pan, zoom and select six systems. See who claims each one and whether it's live. The map never says what you may test, because it doesn't know. |
| **A real terminal workflow** | Type `less`, `rg`, `grep`, `cat` and `cp` in a practice terminal built into the page. It has history, **Tab** completion, pipes and redirection, and it can't touch your computer. |
| **Guided, step by step** | The step guide always says what to do next, with the exact commands to type and a breakdown of every part of each one. A **New to the terminal?** box explains the basics. |
| **A plan form** | Fill in your plan with a simple form. It writes `work/scope.json` for you, and you can see the JSON change as you type. |
| **The assessment console** | Load a plan that passes and your systems light up, with a route drawn from the van. Then rehearse the evening: before the window, inside it, and the moment something goes wrong. |
| **Nothing to launch** | The room checks a plan. It has no scan button, on purpose. |
| **Flag strip** | Your flag `KC{····-····}` sits at the top of the screen. Every check you pass lights one more character. |
| **No game over** | The checker explains every mistake and you can try again. Three hints are there if you need them. |
| **Sound effects** | Optional, synthesised cues. Muted until you turn them on. There is no music. |

![The city map: six systems with their claimed owners, before any plan exists](docs/screenshots/city-map.png)

---

## Quick start

Choose **one** option.

A one-page [QUICK-START-GUIDE.pdf](QUICK-START-GUIDE.pdf) covers the same steps for students and instructors.

### Option A: one-click launcher (Windows, macOS, Linux)

Needs [Python 3.10 or newer](https://www.python.org/downloads/). On Windows, tick **"Add python.exe to PATH"** during installation.

| System | In the `keys-to-the-city` folder |
| --- | --- |
| **Windows 10 / 11** | Double-click **`start-windows.bat`** |
| **macOS** | Double-click **`start-mac.command`**. The first time, macOS may ask you to confirm: right-click (or Control-click) it and choose **Open**. Or run `bash start.sh` in Terminal. |
| **Linux** | Open a terminal in the folder and run `bash start.sh` |
| **ChromeOS, iPad, Android** | Use Option B, or open a copy hosted on the web (see *Hosting it for a class*). |

Your browser opens the room at **http://127.0.0.1:8085**. Nothing is installed or downloaded, because the launcher uses Python's built-in web server. Keep the window open while you play, and press **Ctrl+C** in it to stop.

If port 8085 is busy, the launcher uses the next free port. If Python isn't installed, it opens the room straight from its file instead (Option B).

### Option B: just open the file

Double-click **`index.html`**. The room, including its practice terminal, runs completely in the browser, so this works with nothing else installed.

### Option C: play in your own terminal

Prefer a real shell? The same case works with real tools: run `python3 room.py` for the briefing and follow [BRIEFING.md](BRIEFING.md). [COMMANDS.md](COMMANDS.md) is the command reference. You'll need Python 3.8+. `rg` is optional, because every search also has a `grep` version. When your plan passes, press **Load your file** on the console in the browser room to see the same `scope.json` on the map.

The **Download the evidence** button on the briefing page gives you the same files as a ZIP: the evidence, the blank template, the checker, the brief and the command reference.

### Hosting it for a class

The browser room is plain HTML, CSS and JavaScript with no build step. Upload `index.html`, `favicon.svg`, `css/`, `js/` and `downloads/` to any static host, such as GitHub Pages, Netlify or an internal web server. No server code or environment variables are needed. To try it as a static site first, run `python3 -m http.server 8000 --bind 127.0.0.1` in the folder and open `http://127.0.0.1:8000`.

---

## How to play (no spoilers)

1. **Get in the van.** The briefing shows the two messages and your objective: *submit a test plan that matches the signed engagement*.
2. **Read Vale's text**, then **the signed letter**. What kind of document is each one?
3. **Compare the map with the letter**, one asset ID at a time.
4. **Read the contact note.** How does a new system get added?
5. **Write your plan** in `work/scope.json`: the engagement, what's in, what's out and why, the checks, the window, when to stop, and your answer to Vale.
6. **Run the checker.** Every part that passes lights a character of your flag.
7. **Load it into the console**, rehearse the three moments and hand the plan to the coordinator.
8. **One last question**, then type your whole flag (`KC{XXXX-XXXX}`) to finish.

Commands are typed by hand, the way you'd use a real terminal. Typos are fine: you get an error, fix it and try again. Plan answers are in your own words: the checker looks for the idea, not an exact sentence, and once you have run it, saving the form checks your plan again.

![A first check with the blank template: seven parts still to do](docs/screenshots/first-check.png)

**Built for learning by doing.** Each step shows its goal, the commands to type in order (each one ticks off when you've run it), what to look for in the output, and when you're done. Every command has a **What does this command do?** button that explains each part of it and why it's used there.

![On a phone the terminal docks along the bottom of the screen](docs/screenshots/mobile.png)

Your progress is saved in this browser, so you can close the tab and come back. **Reset room** clears your progress and starts again from the welcome page.

> **No spoilers, please.** If you post about the room, share your flag, rank and time, not the answers.

## Is it safe to run?

Yes. Nothing in the room can reach outside your browser, and the launcher's server is locked down.

| Concern | What the room does |
| --- | --- |
| **It's a simulation** | Greyharbour, the van, the map and the console are drawn on the page. The room checks what you wrote. It never tests, scans or contacts any system. |
| **The hostnames** | They're inert labels that end in `.test`, a domain reserved for examples that never resolves on the internet. They're shown as plain text, never as links, and nothing in the room looks them up. |
| **The practice terminal** | It's JavaScript running over a copy of the evidence. It can't run programs, read or write files on your computer, or reach the network. `nmap`, `ping`, `curl`, `sudo` and package installers are refused. |
| **Loading your files** | **Load your file** on the console reads the files you pick inside the page. Nothing is uploaded. |
| **Network** | No telemetry, analytics, CDNs, fonts or third-party requests. The page's Content Security Policy sets `connect-src 'none'`, so the browser itself blocks any connection attempt. |
| **Who can reach it** | The launcher's server listens on `127.0.0.1` only and **refuses to start on any other address**. A `Host` allow-list blocks DNS-rebinding attacks from web pages. |
| **What it can touch** | The server only reads the room's own page, styles, scripts, icon and the evidence ZIP. Every other path, including its own code and `work/`, returns 404. It accepts only GET and HEAD, writes nothing to disk and runs no commands. |
| **Install** | Nothing to install. The launchers use Python's standard library and never run `pip` or download anything. |
| **XSS and injection** | All text is inserted with `textContent`, never parsed as HTML. There is no `eval` or inline script. **Trusted Types** makes the browser refuse any HTML injection. |
| **Your data** | No accounts, keys or credentials. Your progress and sound preference are kept in this browser's local storage only, and **Reset room** clears them. Every person, place and system is fictional. |

Automated tests cover these properties. See [SECURITY.md](SECURITY.md) to report a problem.

This room teaches the paperwork that comes before a test. It isn't legal advice. In real work, follow your own contract and your local law.

## Accessibility

- The room works with a keyboard alone, and every control shows a visible focus ring. The map moves with the arrow keys (**+**, **-** and **0** zoom, **Enter** selects the system in the ring), and the rehearsal slider takes the arrow keys. The terminal supports **Tab** completion, **↑** history, **Ctrl+L** and **Ctrl+C**. **Esc** then **Tab** leaves it.
- Every system on the map is also a button in a list with the same details, so nothing depends on seeing the map.
- New objectives, checker results, rehearsal moments and console messages are announced to screen readers.
- States are shown with text (*In scope*, *Excluded*, *Awaiting approval*, *Pause work*) and icons, never colour alone.
- With **reduce motion** turned on in your operating system, the rain, the wipers, the welcome animation and the confetti stop. Every change happens instantly, with the same text. **Hide view** folds the van scene away at any time.
- On narrow screens every panel stacks in order, the mission stays pinned at the top, and the terminal docks along the bottom (**Hide** folds it away).
- The **Case file** panel is not modal: the terminal keeps working while it is open, and **Esc** closes it.

## Sound

The room has **no music**. Short sound effects mark the key moments. They are **synthesised live in your browser** with the Web Audio API: there are no audio files, samples or downloads. Sound is **off by default**. Turn it on with the **Sound** button in the header.

## Playing in your own terminal

| Command | What it does |
|---|---|
| `python3 room.py` | The briefing (start here) |
| `python3 room.py guide 1` | Step 1: the goal, the commands, and what each part of each command means (1 to 8; no number shows all) |
| `python3 room.py brief` | The case file: the story, every evidence file, and where to look for each part of the plan |
| `python3 room.py commands` | A short terminal reference (every command explained is in [COMMANDS.md](COMMANDS.md)) |
| `python3 room.py status` | Your progress, and whether the plan is approved |
| `python3 room.py web` | The browser room on 127.0.0.1 (same as `bash start.sh`) |
| `python3 check.py --scope work/scope.json` | Check your plan |
| `python3 check.py --hint 1` / `2` / `3` | Three progressive hints |
| `python3 check.py --transfer work/transfer.txt` | The final transfer question (after you pass) |

Everything you write goes in `work/`. To start again, delete the `work/` folder.

### Prerequisites

| Tool | Needed? | Install |
|---|---|---|
| Python 3.8+ | Yes, for the checker | [python.org](https://www.python.org/downloads/) |
| `rg` (ripgrep) | Optional | macOS `brew install ripgrep` · Debian/Ubuntu `sudo apt install ripgrep` · Windows `winget install BurntSushi.ripgrep.MSVC` |
| `less`, `grep`, `cat`, `cp`, `mkdir` | Built in on macOS and Linux | Windows: use WSL, or the browser room |

#### Windows: use WSL

1. Open PowerShell **as administrator** and run `wsl --install`, then restart when asked.
2. Open **Ubuntu** from the Start menu and create your Linux user.
3. Install the tools: `sudo apt update && sudo apt install -y ripgrep python3`
4. Go to the room folder. Your Windows drives are under `/mnt/`, for example
   `cd "/mnt/c/Users/<you>/Downloads/keys-to-the-city"`.
5. Follow the room exactly as written: `python3 room.py`

Or skip WSL and play in the browser: double-click `start-windows.bat`.

## How it works

| Part | What it does |
| --- | --- |
| `index.html` | The page: welcome, briefing, objective bar, city map, terminal, editor, console, debrief and flag. |
| `js/scene.js` | The live view from the van, the console's board and the finale, all drawn as SVG in code. |
| `js/map.js` | The city map: pan, zoom, selection, the three views and the route. |
| `js/terminal.js` | The practice terminal: a small shell over a read-only copy of the evidence, with a writable `work/` folder. |
| `js/checker.js` | The browser checker. It applies the same rules as `check.py`. |
| `js/case-data.js` | The case rules used by both checkers: checks, hints and messages. Exact answers are stored only as salted hashes. |
| `js/evidence.js` | The paperwork, generated from `evidence/` by `tools/make_web_evidence.py`. |
| `js/guide.js` | The step guide, generated with COMMANDS.md and BRIEFING.md by `tools/make_guide.py`. |
| `js/app.js` | Connects everything, saves progress on this device and handles focus and announcements. |
| `js/sound.js` · `js/sha256.js` | The optional synthesised sound effects, and the hash used by the checker. |
| `room.py` · `check.py` | The briefing, status, hints and checker for playing in your own terminal. |
| `evidence/` · `scope.example.json` | The letter, the asset list, the text message and the contact note, and the blank plan. |
| `downloads/` | The evidence ZIP, built by `tools/make_bundle.py`. |
| `server.py` | The optional local server used by the launchers (Python standard library only). |
| `start-windows.bat` · `start-mac.command` · `start.sh` | One-click launchers for Windows, macOS and Linux. |

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `KC_PORT` | `8085` | First port to try. The launcher moves to the next free one automatically. |
| `KC_NO_BROWSER` | not set | Set to `1` to start the server without opening a browser. |

## Tests

```sh
python3 -m unittest discover -s tests -v
```

On Windows use `py -3` instead of `python3`. If [Node.js](https://nodejs.org) is installed, the suite also checks that the browser checker matches `check.py` and drives the browser terminal. The GitHub Actions workflow runs the suite, the launcher self-check and the terminal briefing on Windows, macOS and Linux.

## Troubleshooting

- **The launcher says Python wasn't found.** The room opens straight from `index.html` instead, which works just as well.
- **macOS says `start-mac.command` can't be opened.** Right-click (or Control-click) it, choose **Open**, then **Open** again. Or run `bash start.sh` in Terminal, or simply open `index.html`.
- **Windows shows "Windows protected your PC".** Click **More info**, then **Run anyway**. The launcher is a short, readable text file that only starts `server.py`.
- **The page is blank when opened from the file.** A browser policy may be blocking local files. Use the launcher (Option A) instead.
- **A command doesn't work in the browser.** Type `help` to see what the practice terminal supports, and check the objective bar for the exact command.
- **I want to start again.** Click **Reset room** in the header.

## Credits and licence

**Designed by Miaad Salehinezamabadi.** Concept, room design, artwork, code and sound. © 2026 Miaad Salehinezamabadi. Released under [CC BY-NC-ND 4.0](LICENSE): free to download, play and share unchanged with credit; no commercial use, no modified or rebranded versions.

Greyharbour, Gullwing House, FablePay, Low Tide Security and every person, place and system in the room are fictional.

Instructors: contact the designer for the answer key. · [Security policy](SECURITY.md)
