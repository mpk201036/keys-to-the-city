# Security

Keys to the City is designed to be safe to run on your own computer.

## What runs

- **`check.py`** reads the files you name (your plan and your transfer answer), plus
  `js/case-data.js`. Each file is capped at 64 KB. It prints a
  report and never writes files, runs other programs or uses the network.
- **`server.py`** (started by `start.sh`, `start-mac.command` or `start-windows.bat`) serves the
  browser room:
  - It listens on **127.0.0.1 only**, so other computers cannot reach it, and refuses to start on
    any other address.
  - It serves only `index.html`, `favicon.svg` and fixed file types in `css/`, `js/` and
    `downloads/`. Every other path returns 404, including `work/`, `evidence/`, the Python files and
    traversal attempts.
  - It accepts GET and HEAD only, and refuses unexpected `Host` headers (DNS-rebinding protection).
  - Every response carries a strict Content Security Policy (Trusted Types, same-origin scripts,
    `connect-src 'none'`), plus `nosniff`, `no-referrer` and `frame-ancestors 'none'`.
  - It logs nothing to disk.
- **The browser room** runs in your browser. "Load" buttons read the files you pick with the browser's
  FileReader, inside the page. Nothing is uploaded: the page's security policy blocks every
  network request. Progress is kept in the browser's local storage, and **Reset** clears it.
- **The assessment console** draws your plan on a picture of a map and plays a rehearsal. It has no
  button that scans, probes or contacts anything.
- **The hostnames** in `evidence/assets.csv` are labels. They use the reserved `.test` ending, which
  never exists on the internet, and nothing in the room resolves or requests them.
- **`tools/`** is for maintainers. It rebuilds `js/evidence.js`, `COMMANDS.md` and the evidence
  ZIP from the room's own files and is never needed to play.

## What it never does

- No accounts, API keys, models, databases, scans or remote connections.
- No packages installed. Everything uses the Python standard library.
- Nothing is sent to any venue, company or public system. Every record is fictional.
- The practice terminal in the page is a simulation. It refuses network and scanning tools by name,
  and it can only write to its own in-memory `work/` folder.

## Reporting a problem

If you find a security issue, please open an issue in this project's repository and describe it
without including any personal data.
