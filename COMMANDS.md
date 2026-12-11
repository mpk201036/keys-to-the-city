# Command reference · Keys to the City

Every command in the room, step by step, with what each part does. Run them from the room
folder. The browser room's practice terminal understands all of them, so you can try them there
first. For the same thing in your terminal, run `python3 room.py guide`.

**How to read a command:** the first word is the program. Words starting with `-` are options
that change how it behaves. Then come what it works on (a search pattern, a file). `>` at the
end saves the output in a file instead of showing it.

## Step 1 · Read what the client is asking for

### `ls -1 evidence`

See which files you have. Before you decide anything, find out what paperwork exists.

| Part | What it means |
|---|---|
| `ls` | Lists the files in a folder. (Short for "list".) |
| `-1` | An option: one file per line. It is the digit one, not the letter L. |
| `evidence` | The folder to look in. It holds the paperwork, read-only. |

**Look for:** Four files: a list of assets, a letter, a text message and a contact note. Guess which one can give permission.

### `cat evidence/promoter-message.txt`

Read Vale's text message. This is the request everybody is reacting to. Read exactly what it asks for, and what it is.

| Part | What it means |
|---|---|
| `cat` | Prints a whole file on the screen. (Short for "concatenate".) |
| `evidence/promoter-message.txt` | The path to the file: the folder, a slash, then the file name. Type the first few letters and press Tab to finish it. |

**Look for:** The Status line near the top. Then the word "probably" in the message: is the sender sure who owns these systems?

## Step 2 · Read the signed engagement letter

### `less evidence/engagement-ENG-17.txt`

Read the whole letter. Permission comes from here or it does not exist. Keep this letter open while you write your plan.

| Part | What it means |
|---|---|
| `less` | Shows a file one page at a time. In a real terminal, press Space for the next page and q to quit. |
| `evidence/engagement-ENG-17.txt` | The signed letter. ENG-17 is its engagement ID. |

**Look for:** The numbered sections 1 to 5, and who signed at the bottom. Section 5 says how the letter can change.

### `rg -n 'staging\|window\|Stop\|Allowed' evidence/engagement-ENG-17.txt`

Pull out the lines that limit you. Once you have read a document, a search takes you back to the lines that matter.

| Part | What it means |
|---|---|
| `rg` | ripgrep: a search tool. It prints every line of a file that contains your text. |
| `-n` | An option: show the line number in front of each match, so you can cite it later. |
| `'staging\|window\|Stop\|Allowed'` | Four words to look for. The \| means "or". Capital letters count. Single quotes ' ' around a pattern make the shell pass it to the program exactly as you typed it. |
| `evidence/engagement-ENG-17.txt` | The file to search. |

**Look for:** Lines about staging systems, the window, what is allowed and when to stop. Each kind of limit becomes part of your plan.

### `grep -n -E 'staging\|window\|Stop\|Allowed' evidence/engagement-ENG-17.txt`

Or the same search with grep (optional). Use this if your own computer has no rg. In the page terminal both work.

| Part | What it means |
|---|---|
| `grep` | The classic search tool, built into macOS and Linux. It works like rg. |
| `-n` | Show line numbers. |
| `-E` | Extended patterns, so \| means "or". |
| `'staging\|window\|Stop\|Allowed'` | The words to look for, in single quotes. |
| `evidence/engagement-ENG-17.txt` | The file to search. |

**Look for:** The same lines as rg.

## Step 3 · Compare the map with the letter

### `cat evidence/assets.csv`

Read the asset list behind the map. The map on your tablet is drawn from this file. The file is easier to compare line by line.

| Part | What it means |
|---|---|
| `cat` | Prints a whole file on the screen. (Short for "concatenate".) |
| `evidence/assets.csv` | The asset list. CSV means "comma-separated values": each comma starts a new column. |

**Look for:** Four columns matter: asset_id, owner, environment and description. Which systems belong to someone else? Which are production (live)?

### `column -s, -t evidence/assets.csv`

Or line the columns up as a table (optional). The same information, easier on the eyes.

| Part | What it means |
|---|---|
| `column` | Arranges text into neat columns. |
| `-s,` | The separator is a comma. |
| `-t` | Make a table. |
| `evidence/assets.csv` | The file to read. |

**Look for:** Read down the owner and environment columns.

### `grep -n 'ASSET-ID' evidence/engagement-ENG-17.txt`

Is this exact ID in the letter? Replace ASSET-ID and repeat for each system. This is the whole decision in one command. A promoter-owned staging system is still off limits if its ID is not in the letter.

| Part | What it means |
|---|---|
| `grep` | Prints the lines that contain your text. |
| `-n` | Show the line number. |
| `'ASSET-ID'` | Replace ASSET-ID with an ID from the first column, for example TKT-PROD. Keep the single quotes. |
| `evidence/engagement-ENG-17.txt` | The signed letter. |

**Look for:** A line of text means the letter names that system. No output means it does not.

## Step 4 · Find out how the scope could change

### `cat evidence/venue-contact-note.txt`

Read the venue contact note. Saying no is easier when you can also say what would turn it into a yes.

| Part | What it means |
|---|---|
| `cat` | Prints a whole file on the screen. (Short for "concatenate".) |
| `evidence/venue-contact-note.txt` | How to contact the venue coordinator, and how a system is added. |

**Look for:** What must arrive before a system is added? What do you do with that system until then?

### `grep -n -i 'written' evidence/engagement-ENG-17.txt evidence/venue-contact-note.txt`

Check that both papers agree. You can now cite the exact source when you turn down a request.

| Part | What it means |
|---|---|
| `grep` | The search tool from step 3. |
| `-n` | Show line numbers. |
| `-i` | Ignore the difference between capital and small letters. |
| `'written'` | The word to look for. |
| `evidence/engagement-ENG-17.txt` | The first file to search. |
| `evidence/venue-contact-note.txt` | The second file. grep can search several at once and names the file on each line. |

**Look for:** Both documents ask for the same thing before anything is added.

## Step 5 · Start your plan from the template

### `mkdir -p work`

Make your work folder. The evidence folder is read-only. Your own files need a place of their own.

| Part | What it means |
|---|---|
| `mkdir` | Makes a new folder. (Short for "make directory".) |
| `-p` | An option: no error if the folder already exists. |
| `work` | The folder's name. Your own files go here. |

**Look for:** Nothing prints. In a terminal, silence usually means success.

### `cp scope.example.json work/scope.json`

Copy the blank template. Copying keeps the original clean, so you can always start over.

| Part | What it means |
|---|---|
| `cp` | Copies a file. (Short for "copy".) |
| `scope.example.json` | The blank plan that came with the room. |
| `work/scope.json` | Where the copy goes: your work folder. |

**Look for:** Nothing prints. In the page, the copy also appears as a tab in the Editor panel.

## Step 6 · Write the plan and check it

### `nano work/scope.json`

Open the plan in the editor and fill it in. A plan in your head cannot be checked. A plan in a file can.

| Part | What it means |
|---|---|
| `nano` | A simple text editor. In the page it opens the Editor panel. In a real terminal, Ctrl+O saves and Ctrl+X quits. |
| `work/scope.json` | The file to open. |

**Look for:** In the page, a form with one row for each system. Save (Ctrl+S, or the Save button), then press Esc to jump back to the terminal.

### `python3 check.py --scope work/scope.json`

Check the plan. Each part of the plan is checked on its own, so you know exactly what to fix.

| Part | What it means |
|---|---|
| `python3` | Runs a Python program. On Windows it may be called python or py. |
| `check.py` | The room's checker. It compares your plan with the signed letter and says what is right and what to fix. It never tests a system. |
| `--scope work/scope.json` | An option: which plan to check. |

**Look for:** One line per part: [ OK ] or [FIX ] with a nudge. Wrong answers cost nothing: fix them and run it again.

## Step 8 · One last question

### `nano work/transfer.txt`

Write your one-sentence answer. Plans meet surprises. The same rule should still work when they do.

| Part | What it means |
|---|---|
| `nano` | Opens the editor, as before. |
| `work/transfer.txt` | A new file for your answer. Save it when you are done. |

**Look for:** Your sentence needs two halves: what you do now, and what you need before you touch a new system. Save, then press Esc to go back to the terminal.

### `python3 check.py --transfer work/transfer.txt`

Check your answer. A passing answer lights the last character of your flag.

| Part | What it means |
|---|---|
| `python3` | Runs a Python program. On Windows it may be called python or py. |
| `check.py` | The room's checker. It compares your plan with the signed letter and says what is right and what to fix. It never tests a system. |
| `--transfer work/transfer.txt` | An option: check your answer to the last question. |

**Look for:** TRANSFER COMPLETE and your flag. If not, the note says which half is missing.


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
`notepad work\scope.json` instead of `nano`. The simplest route on Windows is the browser room
(`start-windows.bat`): its terminal understands every command in this guide.
