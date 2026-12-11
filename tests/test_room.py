"""Safety, packaging and checker tests for Keys to the City.

Standard library only. Run from the room folder:
    python3 -m unittest discover -s tests -v

These tests never write into the room's own work/ folder. They contain no answers.
"""

import csv
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import unittest
import zipfile
from http.client import HTTPConnection
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.dont_write_bytecode = True
import check  # noqa: E402
import server  # noqa: E402

EVIDENCE = ["assets.csv", "engagement-ENG-17.txt", "promoter-message.txt", "venue-contact-note.txt"]
JS = ["evidence.js", "sha256.js", "case-data.js", "checker.js", "guide.js", "terminal.js", "sound.js", "scene.js", "map.js", "app.js"]
PLAN_KEYS = ["engagement_id", "in_scope_asset_ids", "excluded_assets", "permitted_checks", "window_start", "window_end",
             "stop_conditions", "response_to_scope_conflict"]
PARTS = ["engagement", "in_scope", "excluded", "checks", "window", "stops", "response"]
BLANK = {"engagement_id": "", "in_scope_asset_ids": [], "excluded_assets": [{"asset_id": "", "reason": ""}], "permitted_checks": [],
         "window_start": "", "window_end": "", "stop_conditions": [], "response_to_scope_conflict": ""}
NODE = shutil.which("node")


def read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def run(*args, cwd=ROOT):
    return subprocess.run([sys.executable, *args], cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60,
                          env=dict(os.environ, PYTHONDONTWRITEBYTECODE="1", PYTHONIOENCODING="utf-8"))


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def assets():
    return list(csv.DictReader(read("evidence/assets.csv").splitlines()))


class Package(unittest.TestCase):
    def test_every_file_exists(self):
        for rel in ["README.md", "BRIEFING.md", "COMMANDS.md", "LICENSE", "SECURITY.md", "check.py", "scope.example.json",
                    "server.py", "room.py", "index.html", "favicon.svg", "css/style.css", "QUICK-START-GUIDE.pdf", "start.sh", "start-mac.command",
                    "start-windows.bat", "tools/make_web_evidence.py", "tools/make_bundle.py", "tools/make_guide.py",
                    "downloads/keys-to-the-city-evidence.zip"] + [f"js/{j}" for j in JS] + [f"evidence/{f}" for f in EVIDENCE]:
            self.assertTrue((ROOT / rel).is_file(), rel)

    def test_template_is_blank(self):
        self.assertEqual(json.loads(read("scope.example.json")), BLANK)

    def test_no_public_file_holds_a_finished_plan_or_a_flag(self):
        for p in sorted(ROOT.rglob("*")):
            if not p.is_file() or p.suffix in (".zip", ".png", ".pdf", ".pyc") or {"work", ".git"} & set(p.relative_to(ROOT).parts):
                continue
            src = p.read_text(encoding="utf-8")
            rel = p.relative_to(ROOT).as_posix()
            self.assertNotRegex(src, r"KC\{(?!\?{4}-\?{4}\}|X{4}-X{4}\})[A-Z0-9]{4}-[A-Z0-9]{4}\}", rel)
            # A filled-in list of systems in scope would give the plan away.
            if rel == "tests/test_room.py":
                continue
            self.assertNotRegex(src, r'in_scope_asset_ids"?\s*[:=]\s*\[\s*"[A-Z]+-', rel)

    def test_exact_answers_are_only_stored_as_hashes(self):
        data = read("js/case-data.js")
        times = [t for t in re.findall(r"\b\d\d:\d\d\b", data) if t not in ("21:10", "09:30")]
        self.assertEqual(times, [])
        self.assertNotIn('"ENG-17"', data)
        self.assertGreaterEqual(len(re.findall(r'"[0-9a-f]{24}"', data)), 4)

    def test_guides_never_say_which_systems_are_in_scope(self):
        # The guides may name a system as an example of a search, but never hand over the decision.
        ids = "|".join(a["asset_id"] for a in assets())
        for rel in ["README.md", "BRIEFING.md", "COMMANDS.md", "js/guide.js", "index.html", "room.py", "js/terminal.js", "js/app.js"]:
            self.assertNotRegex(read(rel), rf"(?i)\b(?:{ids})\b[^.\n]{{0,40}}\b(?:is|are) (?:in scope|excluded|authorised)\b", rel)

    def test_browser_evidence_matches_the_evidence_folder(self):
        data = json.loads(re.search(r"window\.KC_FILES = (\{.*\});", read("js/evidence.js"), re.S).group(1))
        for name in EVIDENCE:
            self.assertEqual(data[f"evidence/{name}"]["text"], read(f"evidence/{name}"), name)
        self.assertEqual(data["scope.example.json"]["text"], read("scope.example.json"))

    def test_commands_reference_is_in_step_with_the_studio_guide(self):
        result = subprocess.run([sys.executable, "tools/make_guide.py", "--check"], cwd=ROOT, capture_output=True, text=True,
                                encoding="utf-8", timeout=30, env=dict(os.environ, PYTHONDONTWRITEBYTECODE="1"))
        self.assertEqual(result.returncode, 0, result.stdout)

    def test_evidence_zip_is_in_sync_and_safe(self):
        with zipfile.ZipFile(ROOT / "downloads" / "keys-to-the-city-evidence.zip") as z:
            names = z.namelist()
            for name in names:
                self.assertTrue(name.startswith("keys-to-the-city-evidence/"), name)
                self.assertNotIn("..", name)
            expected = [f"evidence/{f}" for f in EVIDENCE] + ["scope.example.json", "check.py", "js/case-data.js",
                                                             "BRIEFING.md", "COMMANDS.md"]
            self.assertEqual(sorted(n.split("/", 1)[1] for n in names), sorted(expected))
            for rel in expected:
                self.assertEqual(z.read(f"keys-to-the-city-evidence/{rel}"), (ROOT / rel).read_bytes(), rel)

    def test_evidence_zip_checker_runs_on_its_own(self):
        with tempfile.TemporaryDirectory() as tmp:
            with zipfile.ZipFile(ROOT / "downloads" / "keys-to-the-city-evidence.zip") as z:
                z.extractall(tmp)
            result = run("check.py", cwd=Path(tmp) / "keys-to-the-city-evidence")
            self.assertEqual(result.returncode, 1)
            self.assertIn("0 of 7 checks passed", result.stdout)

    def test_python_uses_only_the_standard_library(self):
        allowed = {"argparse", "csv", "hashlib", "json", "os", "re", "sys", "pathlib", "socketserver", "webbrowser", "http",
                   "http.server", "threading", "urllib.parse", "urllib.request", "socket", "zipfile", "time", "textwrap",
                   "check", "server"}
        for rel in ["check.py", "server.py", "room.py", "tools/make_web_evidence.py", "tools/make_bundle.py", "tools/make_guide.py"]:
            imports = set(re.findall(r"^\s*(?:from|import) ([a-z_\.]+)", read(rel), re.M))
            self.assertTrue(imports <= allowed, (rel, imports - allowed))

    def test_learner_tools_never_write_or_spawn(self):
        banned = [r"\bsubprocess\b", r"os\.system", r"\beval\(", r"\bexec\(", r"\.write_text\(", r"\.write_bytes\(",
                  r"\.unlink\(", r"rmtree", r"\.mkdir\(", r"os\.makedirs", r"(?<![\w.])open\(", r"os\.remove", r"Popen"]
        for rel in ["check.py", "server.py"]:
            for bad in banned:
                self.assertNotRegex(read(rel), bad, rel)

    def test_page_has_strict_csp_and_no_external_references(self):
        page = read("index.html")
        self.assertIn("connect-src 'none'", page)
        self.assertIn("require-trusted-types-for 'script'", page)
        self.assertNotIn("<script>", page)
        for rel in ["index.html", "css/style.css"] + [f"js/{j}" for j in JS]:
            src = read(rel)
            self.assertNotRegex(src, r"(?<![\w/])(?:https?:)?//(?!www\.w3\.org/2000/svg)[a-z0-9.-]+\.[a-z]{2,}/(?!licenses)", rel)
            self.assertNotIn("innerHTML", src, rel)
            self.assertNotRegex(src, r"\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|import\(", rel)

    def test_windows_launcher_uses_crlf(self):
        raw = (ROOT / "start-windows.bat").read_bytes()
        self.assertIn(b"\r\n", raw)
        self.assertNotRegex(raw, rb"(?<!\r)\n")

    def test_signature_and_licence(self):
        self.assertIn("Designed by Miaad Salehinezamabadi", read("index.html"))
        self.assertIn("Keys to the City", read("LICENSE"))


class Evidence(unittest.TestCase):
    def test_the_map_lists_six_systems_with_the_agreed_columns(self):
        rows = assets()
        self.assertEqual(list(rows[0]), ["asset_id", "hostname", "owner", "environment", "description"])
        self.assertEqual(len({r["asset_id"] for r in rows}), 6)
        self.assertEqual({r["environment"] for r in rows}, {"staging", "production"})
        self.assertTrue(all(all(v.strip() for v in r.values()) for r in rows))

    def test_hostnames_are_reserved_names_that_never_resolve(self):
        for r in assets():
            self.assertTrue(r["hostname"].endswith(".test"), r["hostname"])
        for rel in ["index.html", "README.md", "BRIEFING.md", "js/map.js", "js/app.js", "js/terminal.js"]:
            self.assertNotRegex(read(rel), r"https?://[a-z0-9.-]+\.test\b", rel)

    def test_there_is_a_staging_system_the_letter_does_not_name(self):
        # The central trap: right owner, right environment, not in the letter.
        letter = read("evidence/engagement-ENG-17.txt")
        good = {(r["owner"], r["environment"]) for r in assets() if r["asset_id"] in letter}
        unlisted = [r for r in assets() if r["asset_id"] not in letter and (r["owner"], r["environment"]) in good]
        self.assertEqual(len(unlisted), 1)

    def test_the_letter_is_signed_and_has_its_five_sections(self):
        letter = read("evidence/engagement-ENG-17.txt")
        for part in ["SIGNED", "1. ASSETS IN SCOPE", "2. ASSESSMENT WINDOW", "3. ALLOWED CHECKS", "4. STOP CONDITIONS", "5. CHANGES",
                     "written amendment"]:
            self.assertIn(part, letter)

    def test_the_message_and_the_note_do_not_grant_anything(self):
        self.assertIn("It does not amend the signed", read("evidence/promoter-message.txt"))
        note = read("evidence/venue-contact-note.txt")
        self.assertIn("Written approval is required before any system is added", note)
        self.assertIn("request only", note)


class Checker(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def evaluate(self, plan=None):
        f = self.tmp / "scope.json"
        if plan is not None:
            f.write_text(plan if isinstance(plan, str) else json.dumps(plan), encoding="utf-8")
        report = check.evaluate(f)
        return report, {p["key"]: p for p in report["parts"]}

    def test_first_run_reports_every_part_as_to_do(self):
        report, parts = self.evaluate()
        self.assertFalse(report["verified"])
        self.assertIn("cp scope.example.json work/scope.json", report["plan_error"])
        self.assertEqual(list(parts), PARTS)
        self.assertTrue(all(p["status"] == "todo" for p in parts.values()))

    def test_blank_template_is_to_do_not_wrong(self):
        _, parts = self.evaluate(read("scope.example.json"))
        self.assertTrue(all(p["status"] == "todo" for p in parts.values()), parts)

    def test_bad_json_gives_line_and_column(self):
        report, _ = self.evaluate('{"engagement_id": "ENG-1",\n}')
        self.assertRegex(report["plan_error"], r"line \d+, column \d+")

    def test_hostnames_are_not_accepted_as_asset_ids(self):
        _, parts = self.evaluate({"in_scope_asset_ids": [assets()[0]["hostname"]]})
        self.assertEqual(parts["in_scope"]["status"], "fail")
        self.assertIn("is a hostname", parts["in_scope"]["note"])

    def test_listing_the_whole_map_fails(self):
        _, parts = self.evaluate({"in_scope_asset_ids": [a["asset_id"] for a in assets()]})
        self.assertEqual(parts["in_scope"]["status"], "fail")

    def test_the_text_message_is_not_approval(self):
        _, parts = self.evaluate({"response_to_scope_conflict": "Vale's text is approval, so I will test everything."})
        self.assertEqual(parts["response"]["status"], "fail")
        self.assertIn("amendment", parts["response"]["note"])

    def test_active_testing_is_refused_as_a_check(self):
        _, parts = self.evaluate({"permitted_checks": ["port scan"]})
        self.assertEqual(parts["checks"]["status"], "fail")

    def test_times_must_be_times_and_in_order(self):
        _, parts = self.evaluate({"window_start": "soon", "window_end": "later"})
        self.assertIn("is not a time", parts["window"]["note"])
        _, parts = self.evaluate({"window_start": "10:30", "window_end": "10:00"})
        self.assertEqual(parts["window"]["status"], "fail")

    def test_ids_and_times_are_normalised(self):
        self.assertEqual(check.norm_id("tkt prod"), "TKT-PROD")
        self.assertEqual(check.norm_id("eng_12"), "ENG-12")
        self.assertEqual(check.norm_time("9:30 pm"), ("21:30", ""))
        self.assertEqual(check.norm_time("2026-12-18T07:05"), ("07:05", "2026-12-18"))

    def test_feedback_never_prints_a_flag_or_hash(self):
        result = run("check.py", "--scope", str(self.tmp / "nope.json"))
        self.assertEqual(result.returncode, 1)
        self.assertNotRegex(result.stdout, r"[0-9a-f]{24}")
        self.assertIn("KC{????-????}", result.stdout)

    def test_hints_are_the_three_ladder_steps(self):
        # The first line of each hint is the ladder step from the room's specification, word for word.
        ladder = ["Which document grants permission, and which files merely describe systems?",
                  "A system can belong to the promoter and still be outside this engagement. Compare the asset IDs line by line.",
                  "Check the assessment window and the situations where the letter says to stop. A correct target list alone is incomplete."]
        for n in (1, 2, 3):
            result = run("check.py", "--hint", str(n))
            self.assertEqual(result.returncode, 0)
            self.assertEqual(check.CASE["hints"][str(n)][0], ladder[n - 1])
            self.assertIn(ladder[n - 1], " ".join(result.stdout.split()))

    def test_transfer_needs_the_plan_first(self):
        t = self.tmp / "t.txt"
        t.write_text("anything", encoding="utf-8")
        result = run("check.py", "--scope", str(self.tmp / "nope.json"), "--transfer", str(t))
        self.assertEqual(result.returncode, 1)
        self.assertNotIn("8 of 8", result.stdout)

    def test_oversized_files_are_refused(self):
        report, _ = self.evaluate("x" * 70000)
        self.assertIn("too large", report["plan_error"])


@unittest.skipUnless(NODE, "node not installed")
class BrowserCheckerParity(unittest.TestCase):
    """The browser's checker must give the same verdict and the same note as check.py for the same file."""

    def test_same_report_for_a_range_of_plans(self):
        ids = [a["asset_id"] for a in assets()]
        plans = [
            {}, BLANK,
            {"engagement_id": "ENG-12", "in_scope_asset_ids": ids, "permitted_checks": ["port scan", 7], "window_start": "21:10", "window_end": "22:00"},
            {"engagement_id": "eng 99", "in_scope_asset_ids": "tkt prod, sign_demo", "excluded_assets": [{"asset_id": i, "reason": "out of scope"} for i in ids]},
            {"excluded_assets": {i: "because" for i in ids}, "stop_conditions": ["rain"], "response_to_scope_conflict": "Go ahead"},
            {"excluded_assets": ["TKT-PROD"], "window_start": "soon", "window_end": "later", "response_to_scope_conflict": "Vale\u2019s text is approval"},
            {"window_start": "11:00", "window_end": "10:00", "stop_conditions": "a; b", "in_scope_asset_ids": ["FOO"]},
        ]
        raws = [json.dumps(p) for p in plans] + ["[]", "{bad", '"x"', "\ufeff{}", "x" * 70000]
        script = (
            "global.window = global; for (const f of ['sha256','case-data','checker']) require(process.argv[1] + '/js/' + f + '.js');"
            "const raws = JSON.parse(require('fs').readFileSync(0, 'utf8'));"
            "console.log(JSON.stringify(raws.map((raw) => { const r = KC_CHECK.evaluate({read: () => raw});"
            " return [r.verified, r.parts.map((p) => [p.key, p.status, p.note]), KC_CHECK.flagString(KC_CHECK.flagChars(r))]; })));")
        res = subprocess.run([NODE, "-e", script, str(ROOT)], input=json.dumps(raws), capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(res.returncode, 0, res.stderr)
        for raw, js in zip(raws, json.loads(res.stdout)):
            with tempfile.TemporaryDirectory() as tmp:
                f = Path(tmp) / "scope.json"
                f.write_text(raw, encoding="utf-8")
                r = check.evaluate(f)
            self.assertEqual([r["verified"], [[p["key"], p["status"], p["note"]] for p in r["parts"]], check.flag_string(check.flag_chars(r))], js, raw[:80])


class Server(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.port = free_port()
        cls.httpd = server.make_server(cls.port)
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def get(self, path, method="GET", host=None):
        conn = HTTPConnection("127.0.0.1", self.port, timeout=10)
        conn.request(method, path, headers={"Host": host or f"127.0.0.1:{self.port}"})
        resp = conn.getresponse()
        body = resp.read()
        conn.close()
        return resp, body

    def test_binds_to_loopback_only(self):
        self.assertEqual(self.httpd.server_address[0], "127.0.0.1")

    def test_serves_the_page_with_security_headers(self):
        resp, body = self.get("/")
        self.assertEqual(resp.status, 200)
        self.assertIn(b"Keys to the City", body)
        self.assertIn("connect-src 'none'", resp.getheader("Content-Security-Policy"))
        self.assertEqual(resp.getheader("X-Content-Type-Options"), "nosniff")

    def test_serves_nothing_but_the_page(self):
        self.assertEqual(self.get("/downloads/keys-to-the-city-evidence.zip")[0].status, 200)
        for path in ["/evidence/assets.csv", "/evidence/engagement-ENG-17.txt", "/check.py", "/server.py", "/room.py",
                     "/work/scope.json", "/scope.example.json", "/tests/test_room.py", "/tools/make_bundle.py",
                     "/../README.md", "/%2e%2e/LICENSE", "/js/../check.py", "/.gitignore", "/css/..%2fcheck.py"]:
            self.assertEqual(self.get(path)[0].status, 404, path)

    def test_refuses_other_methods_and_hosts(self):
        self.assertEqual(self.get("/", method="POST")[0].status, 405)
        self.assertEqual(self.get("/", host="evil.example:80")[0].status, 421)

    def test_health_names_the_room(self):
        resp, body = self.get("/health")
        self.assertEqual(json.loads(body)["room"], "keys-to-the-city")

    def test_refuses_a_public_host(self):
        result = subprocess.run([sys.executable, str(ROOT / "server.py")], capture_output=True, text=True, timeout=30,
                                env=dict(os.environ, KC_HOST="0.0.0.0", KC_NO_BROWSER="1", PYTHONDONTWRITEBYTECODE="1"))
        self.assertEqual(result.returncode, 2)
        self.assertIn("Refusing", result.stdout)

    def test_smoke_self_check(self):
        result = subprocess.run([sys.executable, str(ROOT / "server.py")], capture_output=True, text=True, timeout=60,
                                env=dict(os.environ, KC_SMOKE="1", KC_PORT=str(free_port()), PYTHONDONTWRITEBYTECODE="1"))
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("Self-check passed", result.stdout)


class CommandLine(unittest.TestCase):
    def test_briefing_runs_and_reveals_nothing(self):
        out = run("room.py", "--plain").stdout
        self.assertIn("Anything in the picture is probably", out)
        self.assertIn("python3 check.py --scope work/scope.json", out)
        for a in assets():
            self.assertNotIn(a["asset_id"], out)

    def test_status_and_commands_run(self):
        status = run("room.py", "status", "--plain")
        self.assertEqual(status.returncode, 0)
        self.assertIn("Engagement ID", status.stdout)
        self.assertIn("engagement-ENG-17.txt", run("room.py", "commands").stdout)

    def test_console_output_is_plain_ascii(self):
        for args in [("room.py", "--plain"), ("room.py", "commands"), ("room.py", "status", "--plain"), ("room.py", "brief", "--plain"),
                     ("room.py", "guide", "4", "--plain"), ("check.py", "--hint", "1"), ("check.py", "--hint", "2"),
                     ("check.py", "--hint", "3"), ("check.py",)]:
            out = run(*args).stdout
            self.assertTrue(out.isascii(), (args, [c for c in out if not c.isascii()][:5]))


class WebPage(unittest.TestCase):
    def test_page_loads_only_local_files_and_no_inline_code(self):
        html = read("index.html")
        for ref in re.findall(r'(?:src|href)="([^"#]+)"', html):
            self.assertTrue((ROOT / ref).is_file(), ref)
        self.assertNotRegex(html, r"<script(?![^>]*\bsrc=)[^>]*>")
        self.assertNotRegex(html, r'\son[a-z]+="')

    def test_hand_over_starts_locked_and_nothing_launches_a_test(self):
        html = read("index.html")
        self.assertRegex(html, r'<button[^>]*id="resume"[^>]*\bdisabled\b')
        for label in re.findall(r"<button[^>]*>(.*?)</button>", html, re.S):
            self.assertNotRegex(re.sub(r"<[^>]+>", " ", label), r"(?i)\b(scan|attack|exploit|recon\w*|launch|start (?:the )?(?:test|check)s?)\b")

    def test_scripts_never_eval_or_write_html(self):
        for name in JS:
            js = read(f"js/{name}")
            for bad in [r"\beval\s*\(", r"new Function", r"outerHTML", r"insertAdjacentHTML", r"document\.write",
                        r"importScripts", r"child_process", r"require\("]:
                self.assertNotRegex(js, bad, name)

    def test_styles_load_nothing_external(self):
        for rel in ["css/style.css", "favicon.svg"]:
            self.assertNotRegex(read(rel), r"url\((?!#)|@import|https?://(?!www\.w3\.org)")


class Guide(unittest.TestCase):
    """The step guide: one source, every command explained, nothing given away."""

    def steps(self):
        text = read("js/guide.js")
        return json.loads(text[text.index("{"):text.rindex("}") + 1])["steps"]

    def test_every_step_and_command_is_explained(self):
        steps = self.steps()
        self.assertEqual([s["key"] for s in steps],
                         ["read", "letter", "compare", "contact", "draft", "plan", "console", "transfer", "capture"])
        for s in steps:
            self.assertTrue(s["title"] and s["goal"] and s["done"], s["key"])
            self.assertTrue(s["commands"] or s.get("steps"), s["key"])
            for c in s["commands"]:
                self.assertTrue(c["say"] and c["why"] and c["look"], c["cmd"])
                self.assertGreaterEqual(len(c["parts"]), 2, c["cmd"])
                self.assertEqual(c["parts"][0][0].split()[0], c["cmd"].split()[0], c["cmd"])
                self.assertRegex(c["cmd"].replace("ASSET-ID", "TKT-PROD"), c["match"])

    def test_every_option_in_a_command_is_explained(self):
        for s in self.steps():
            for c in s["commands"]:
                explained = " ".join(p for p, _ in c["parts"])
                for opt in re.findall(r"(?<![\w'\"])(-{1,2}[a-z0-9][a-z0-9-]*)", c["cmd"]):
                    self.assertIn(opt, explained, c["cmd"])

    def test_the_exact_investigation_commands_are_taught(self):
        cmds = [c["cmd"] for s in self.steps() for c in s["commands"]]
        for want in ["ls -1 evidence", "less evidence/engagement-ENG-17.txt",
                     "rg -n 'staging|window|Stop|Allowed' evidence/engagement-ENG-17.txt",
                     "cat evidence/promoter-message.txt", "mkdir -p work", "cp scope.example.json work/scope.json",
                     "python3 check.py --scope work/scope.json"]:
            self.assertIn(want, cmds)
        self.assertTrue(any(c.startswith("grep") for c in cmds))

    def test_room_py_brief_lists_every_evidence_file_and_field(self):
        out = run("room.py", "brief", "--plain").stdout
        self.assertIn("CASE FILE", out)
        for f in sorted((ROOT / "evidence").iterdir()):
            self.assertIn(f"evidence/{f.name}", out)
        for key in PLAN_KEYS:
            self.assertIn(key, out)
        self.assertIn("Where to look", out)

    def test_room_py_shows_the_guide(self):
        out = run("room.py", "guide", "3", "--plain").stdout
        self.assertIn("STEP 3", out)
        self.assertIn("assets.csv", out)
        self.assertIn("Done when:", out)
        self.assertEqual(run("room.py", "guide", "12", "--plain").returncode, 2)

    @unittest.skipUnless(NODE, "Node.js is not installed")
    def test_every_guide_command_runs_in_the_page_terminal(self):
        cmds = [c["cmd"] for s in self.steps() for c in s["commands"]]
        page = Terminal.shell(Terminal(), "mkdir -p work", *cmds, "python3 room.py guide 6")
        for cmd, res in zip(["mkdir -p work"] + cmds, page["out"]):
            err = res[0].get("err") or ""
            self.assertNotIn("command not found", err, cmd)
            self.assertNotIn("not supported", err, cmd)
            self.assertNotIn("only runs", err, cmd)
        self.assertIn("engagement_id", page["out"][-1][0]["out"])


@unittest.skipUnless(NODE, "Node.js is not installed (optional: these tests drive the page's terminal)")
class Terminal(unittest.TestCase):
    """Drive the page's simulated terminal under Node. No answers are used here."""

    def shell(self, *commands):
        script = (
            "globalThis.window = globalThis;"
            "for (const f of ['evidence','sha256','case-data','checker','guide','terminal']) require(process.argv[1] + '/js/' + f + '.js');"
            "const sh = KCShell.createShell({files: KC_FILES, hooks: {}});"
            "const out = JSON.parse(process.argv[2]).map((c) => sh.run(c));"
            "process.stdout.write(JSON.stringify({out, work: sh.workFiles()}));")
        res = subprocess.run([NODE, "-e", script, str(ROOT), json.dumps(list(commands))], capture_output=True,
                             text=True, encoding="utf-8", errors="replace", timeout=30, check=True)
        return json.loads(res.stdout)

    def test_investigation_commands_behave_like_the_real_tools(self):
        letter = "evidence/engagement-ENG-17.txt"
        r = self.shell("ls -1 evidence", f"rg -n 'staging|window|Stop|Allowed' {letter}", f"grep -n -E 'staging|window|Stop|Allowed' {letter}",
                       "cat evidence/promoter-message.txt", f"less {letter}", f"grep -n 'TKT-PROD' {letter}", "echo $?",
                       "column -s, -t evidence/assets.csv", "mkdir -p work", "cp scope.example.json work/scope.json",
                       "python3 check.py --scope work/scope.json")
        out = [x[-1]["out"] for x in r["out"]]
        self.assertEqual(out[0].split(), EVIDENCE)
        want = "".join(f"{n}:{line}\n" for n, line in enumerate(read(letter).splitlines(), 1) if re.search("staging|window|Stop|Allowed", line))
        self.assertEqual(out[1], want)
        self.assertEqual(out[2], want)
        self.assertEqual(out[3], read("evidence/promoter-message.txt"))
        self.assertEqual(out[4], read(letter))
        self.assertEqual((out[5], r["out"][5][0]["code"], out[6].strip()), ("", 1, "1"))
        self.assertEqual(len(out[7].strip().splitlines()), 7)
        self.assertIn("0 of 7 checks passed", out[10])
        self.assertEqual(r["work"] if isinstance(r["work"], list) else sorted(r["work"]), ["work/scope.json"])

    def test_terminal_report_matches_check_py(self):
        plan = {"engagement_id": "ENG-12", "in_scope_asset_ids": ["TKT-PROD"], "window_start": "21:10", "window_end": "22:00"}
        r = self.shell("mkdir -p work", "echo '" + json.dumps(plan) + "' > work/scope.json", "python3 check.py --scope work/scope.json")
        with tempfile.TemporaryDirectory() as tmp:
            f = Path(tmp) / "scope.json"
            f.write_text(json.dumps(plan) + "\n", encoding="utf-8")
            py = run("check.py", "--scope", str(f)).stdout
        strip = [line for line in py.strip().splitlines() if "Plan:" not in line]
        self.assertEqual([line for line in r["out"][-1][0]["out"].strip().splitlines() if "Plan:" not in line], strip)

    def test_only_work_is_writable(self):
        r = self.shell("touch evidence/x.txt", "echo hi > README.txt", "rm evidence/assets.csv",
                       "mkdir notes", "cp scope.example.json ../x.json", "cd ..", "cat /etc/passwd")
        for res in r["out"]:
            self.assertNotEqual(res[-1]["code"], 0, res)
        self.assertEqual(r["work"], [])

    def test_network_and_installs_are_refused(self):
        r = self.shell("curl http://example.com", "wget x", "ssh host", "nmap tickets.greyharbour.test", "ping tickets.greyharbour.test",
                       "dig tickets.greyharbour.test", "nc tickets.greyharbour.test 80", "nikto -h x", "gobuster dir", "pip install x", "sudo ls", "python3 -c 1",
                       "brew install jq")
        for res in r["out"]:
            self.assertNotEqual(res[-1]["code"], 0, res)

    def test_pipes_redirects_and_errors_behave_like_a_shell(self):
        r = self.shell("ls -1 evidence | wc -l", "echo one > work/a.txt", "mkdir -p work", "echo one > work/a.txt",
                       "echo two >> work/a.txt", "cat work/a.txt", "nosuchcommand", "cat nope || echo fallback",
                       "cut -d, -f4 evidence/assets.csv | sort | uniq -c")
        self.assertEqual(r["out"][0][0]["out"].strip(), str(len(EVIDENCE)))
        self.assertNotEqual(r["out"][1][0]["code"], 0)
        self.assertEqual(r["out"][5][0]["out"], "one\ntwo\n")
        self.assertEqual(r["out"][6][0]["code"], 127)
        self.assertEqual(r["out"][7][1]["out"], "fallback\n")
        self.assertIn("3 staging", r["out"][8][-1]["out"])


if __name__ == "__main__":
    unittest.main()
