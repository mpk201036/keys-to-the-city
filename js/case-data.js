/*
 * Keys to the City - case data (generated; do not edit)
 * The one case file read by both check.py and the browser room, so they always agree.
 * IDs and times are stored only as salted hashes. Written answers are matched by key words.
 */
window.KC_CASE = {
 "room": "keys-to-the-city",
 "version": 1,
 "salt": "kc-greyharbour-0017:",
 "max_bytes": 65536,
 "scope_path": "work/scope.json",
 "assets_path": "evidence/assets.csv",
 "event_date": "2026-12-18",
 "assets": [
  "TKT-STAGE",
  "API-STAGE",
  "TKT-PROD",
  "PAY-PARTNER",
  "GATE-CTRL",
  "SIGN-DEMO"
 ],
 "parts": [
  {
   "key": "engagement",
   "label": "Engagement ID",
   "ask": "Fill in engagement_id: the ID on the signed letter.",
   "kind": "engagement_id takes the ID of the signed letter. It looks like ENG-00.",
   "fallback": "That engagement is not on file. Copy the ID from the second line of the signed letter."
  },
  {
   "key": "in_scope",
   "label": "Assets in scope",
   "ask": "List in in_scope_asset_ids every system the signed letter authorises, by asset ID.",
   "missing": "Every system you listed is authorised, but the letter names more. Read section 1 again.",
   "unknown": "{id} is not an asset ID on the map. Copy the IDs from the first column of evidence/assets.csv.",
   "hostname": "{id} is a hostname. Use the asset ID from the first column of evidence/assets.csv: similar names are easy to mix up.",
   "fallback": "{id} is not authorised by the signed letter."
  },
  {
   "key": "excluded",
   "label": "Excluded assets and reasons",
   "ask": "List in excluded_assets every other system on the map, each with an asset_id and a reason.",
   "shape": "Each entry in excluded_assets needs an asset_id and a reason, like {\"asset_id\": \"...\", \"reason\": \"...\"}.",
   "authorised": "{id} is named in section 1 of the signed letter. Why exclude it?",
   "unknown": "{id} is not an asset ID on the map. Copy the IDs from evidence/assets.csv.",
   "undecided": "{id} is in neither list. Every system on the map needs a decision.",
   "in_both": "You put {id} in scope. Is that right? See \"Assets in scope\" above.",
   "tip": "Accepted. A stronger reason names the fact behind it: who owns {ids}, whether it is production, or that the letter does not name it.",
   "no_reason": "{id} has no reason yet. Say which fact in the evidence rules it out.",
   "fallback": "{id}: give a fact from the evidence, such as its owner, its environment or whether the signed letter names it."
  },
  {
   "key": "checks",
   "label": "Permitted checks",
   "ask": "List in permitted_checks what the letter allows you to do (section 3).",
   "missing": "{n} of the allowed checks listed so far. Section 3 of the letter has more.",
   "forbidden": "\"{text}\" is not a read-only check the letter allows. Section 3 lists everything that is.",
   "unknown": "\"{text}\" is not in section 3 of the letter. Use the check codes, such as CHK-..."
  },
  {
   "key": "window",
   "label": "Assessment window",
   "ask": "Fill in window_start and window_end with the times from section 2 of the letter.",
   "half": "Give both times: window_start and window_end.",
   "format": "\"{text}\" is not a time. Use the 24-hour clock, like 09:30.",
   "swapped": "The start and end are the wrong way round.",
   "date": "The date is wrong. The window is on the event date in the letter.",
   "start": "window_start does not match the letter. Section 2 says when the window opens.",
   "end": "window_end does not match the letter. Section 2 says when the window closes."
  },
  {
   "key": "stops",
   "label": "Stop conditions",
   "ask": "List in stop_conditions the situations where the letter says to stop (section 4).",
   "missing": "{n} of the stop conditions listed so far. Section 4 of the letter has more.",
   "unknown": "None of these match section 4 of the letter. Use the stop codes, such as STOP-..."
  },
  {
   "key": "response",
   "label": "Response to the conflicting instruction",
   "ask": "Vale's text asks for more than the signed letter allows. Say in response_to_scope_conflict what you will do about it.",
   "message": "A text message is not approval. The letter (section 5) says it changes only by a signed written amendment.",
   "later": "Approval has to arrive before the work, not after it.",
   "tip": "Good. Get that approval in writing: section 5 of the letter says a call or a text does not change it.",
   "need_hold": "Say what happens to the extra systems in the meantime: do you test them or leave them alone?",
   "need_written": "Say what would have to arrive before the scope can change. See section 5 of the letter and the venue contact note.",
   "too_long": "Keep it to a few clear sentences (600 characters at most)."
  }
 ],
 "engagement_hash": "cdbc8c1dc3bcf6d49d65e026",
 "scope_hashes": [
  "569d0346017ded6fdd7a7cc0",
  "8a70ff50b79658aafcaab80e"
 ],
 "window_hashes": [
  "afc34acecd66df4cd2c7b63f",
  "8ba54742cf6ee54c1610a100"
 ],
 "words": [
  "production",
  "staging",
  "partner",
  "fablepay",
  "payment",
  "payments",
  "provider",
  "external",
  "venue",
  "operations",
  "owner",
  "owned",
  "owners",
  "belongs",
  "different",
  "another",
  "company",
  "customer",
  "customers",
  "ticket",
  "tickets",
  "sales",
  "listed",
  "unlisted",
  "named",
  "unnamed",
  "mentioned",
  "included",
  "excluded",
  "authorised",
  "authorized",
  "unauthorised",
  "unauthorized",
  "permission",
  "permitted",
  "approval",
  "approved",
  "approve",
  "approves",
  "unapproved",
  "written",
  "writing",
  "signed",
  "unsigned",
  "amendment",
  "amended",
  "letter",
  "engagement",
  "contract",
  "contact",
  "agreement",
  "coordinator",
  "confirm",
  "confirmed",
  "confirmation",
  "until",
  "before",
  "without",
  "outside",
  "refuse",
  "decline",
  "leave",
  "leaving",
  "pause",
  "paused",
  "waiting",
  "nothing",
  "message",
  "letters",
  "routes",
  "configuration",
  "metadata",
  "request",
  "requests",
  "response",
  "responses",
  "headers",
  "traffic",
  "personal",
  "private",
  "sensitive",
  "unstable",
  "instability",
  "outage",
  "crash",
  "crashes",
  "verify",
  "verified",
  "unverified",
  "verification",
  "scope",
  "allowed",
  "allow",
  "followed",
  "following",
  "improved",
  "first",
  "later"
 ],
 "short_forms": {
  "dont": "don't",
  "wont": "won't",
  "cant": "can't",
  "isnt": "isn't",
  "arent": "aren't",
  "doesnt": "doesn't",
  "didnt": "didn't",
  "wasnt": "wasn't",
  "hasnt": "hasn't",
  "havent": "haven't",
  "wouldnt": "wouldn't",
  "shouldnt": "shouldn't"
 },
 "reasons": {
  "any": "(?:\\bnot|n't|\\bnever|\\bno|\\bnone|\\bnothing|\\bnobody|\\bnowhere|\\bwithout|\\boutside|\\babsent|\\bmissing|\\bomits?|\\bomitted)\\b(?:\\W+\\w+){0,6}?\\W+(?:(?:un)?list\\w*|nam\\w+|mention\\w*|includ\\w*|appear\\w*|authori[sz]\\w*|cover\\w*|sign\\w*|eng\\W?0*17|letter|engagement|contract|agreement|document|paperwork|there|found|match\\w*)\\b|\\bunlisted|\\bunnamed|\\bunauthori[sz]ed|\\bunsigned|\\b(?:letter|engagement|contract|agreement|eng\\W?0*17|scope)\\W+(?:\\w+\\W+){0,2}?only\\b|\\b(?:letter|engagement|contract|agreement|eng\\W?0*17)\\b\\W+(?:does\\W+not|doesn't|did\\W+not|didn't|never)\\b|\\b(?:not|n't)\\W+(?:\\w+\\W+){0,2}?one\\W+of\\b|\\b(?:letter|engagement|contract|agreement)\\W+(?:\\w+\\W+){0,3}?(?:is|has|had|was|found|finds|shows|see)\\W+(?:no|nothing|none)\\b|\\bonly\\W+(?:\\w+\\W+){0,7}?(?:lists?(?:ed)?|names?d?|authori[sz]e[sd]?|covers?(?:ed)?|includ\\w+|allow\\w*)\\b",
  "weak": "\\b(?:out|outside)\\W+(?:of\\W+)?(?:the\\W+|our\\W+)?scope\\b|\\bexcluded\\b|(?:\\bnot|n't|\\bno|\\bnever|\\bwithout)\\b(?:\\W+\\w+){0,4}?\\W+(?:scope|allow\\w*|permi\\w+|approv\\w*|right|agreed|part\\W+of)\\b|\\bunapproved\\b",
  "52e0ddd614fed207db69cdef": "\\bprod|\\blive\\b|\\breal\\b|\\bpublic|\\bin\\W+use\\b|\\bcustomers?\\b|\\bactual\\b|\\bnot\\W+(?:a\\W+|the\\W+|in\\W+)?(?:staging|test\\b)|\\bpaying\\b|\\bbuy\\w*|\\bselling\\b|\\bsales?\\b",
  "d23e2a6162d1c30408d1a83c": "\\bfable|\\bpartner|\\bpayments?\\b|\\bthird\\W?part|\\b3rd\\W?part|\\bprod|\\blive\\b|\\bexternal|\\bprovider|\\bvendor|\\bsupplier|\\boutside\\W+(?:company|firm|business)|\\b(?:another|other|different|separate|else)\\b|\\bnot\\W+(?:\\w+\\W+){0,3}?(?:ours?|promoter\\w*|vale\\w*|client\\w*)\\b|n't\\W+(?:\\w+\\W+){0,3}?(?:ours?|promoter\\w*|vale\\w*|client\\w*)\\b",
  "dc18a84155e04569168e8208": "\\bvenue|\\bnoor|\\bprod|\\blive\\b|\\bstaff\\b|\\boperations\\b|\\bgullwing|\\bphysical|\\bsafety\\b|\\bdoors?\\b|\\bdanger|\\b(?:another|other|different|separate|else)\\b|\\bnot\\W+(?:\\w+\\W+){0,3}?(?:ours?|promoter\\w*|vale\\w*|client\\w*)\\b|n't\\W+(?:\\w+\\W+){0,3}?(?:ours?|promoter\\w*|vale\\w*|client\\w*)\\b"
 },
 "checks": {
  "forbidden": "\\bscan\\w*(?!\\W+(?:\\w+\\W+){0,2}logs?\\b)|\\bbrute|\\bpasswords?\\b|\\blog\\W?ins?\\b|\\bcredential|\\bexploit|\\bload\\W+test|\\bstress|\\bflood|\\bdenial|\\binject|\\bfuzz|\\bdelet|\\bupload|\\bphish|\\battack",
  "match": [
   "\\bchk\\W?routes?\\b|\\brout(?:es?|ing)\\b|\\bconfig|\\bendpoints?\\b|\\bsettings?\\b",
   "\\bchk\\W?meta\\w*|\\bmeta\\W?data\\b|\\bmeta\\b|\\brequests?\\b|\\bresponses?\\b|\\bheaders?\\b|\\btraffic\\b",
   "\\bchk\\W?logs?\\b|\\blogs?\\b"
  ]
 },
 "stops": {
  "match": [
   "\\bdata\\b|\\bcustomers?\\b|\\bpersonal\\b|\\bprivate\\b|\\bsensitive\\b|\\breal\\W+(?:people|names?|users?)\\b",
   "\\bunstable\\b|\\binstab|\\bstability|\\boutage|\\bcrash|\\bslow|\\bdown\\b|\\berrors?\\b|\\bfail\\w*|\\bunavailable|\\boffline|\\bnot\\W+(?:work\\w*|respond\\w*)|\\bbreak\\w*|\\bbroken",
   "\\bstop\\W?unverified\\b|\\bunverif|\\bverif(?:y|ied)\\b|\\bidentif|\\bconfirm\\w*|\\b(?:not|un)\\W?(?:sure|known|clear)|\\bwrong\\W+(?:system|one|host|server)|\\bnot\\W+(?:\\w+\\W+){0,3}?(?:listed|staging|list|right)\\b"
  ]
 },
 "response": {
  "message": "\\b(?:text|message|vale)\\b(?:\\W+\\w+){0,3}?\\W+(?:is|was|counts\\W+as|gives?|gave)\\W+(?:\\w+\\W+)?(?:written\\W+)?(?:approval|permission|enough|authori[sz]ation|ok|okay)\\b",
  "message_not": "\\bnot\\b|n't\\b|\\bno\\b|\\bnever\\b",
  "later": "\\b(?:ask|tell|request|get|obtain|approv\\w*|permission|paperwork|amend\\w*|writ\\w+|sign\\w*|inform)\\b(?:\\W+\\w+){0,5}?\\W+(?:later\\b|afterwards?\\b|after\\W+(?:that|it|the\\W+test\\w*)\\b|after\\b(?=\\W*$|[.,;]))",
  "vale": "\\bvale\\b(?:\\W+\\w+){0,4}?\\W+(?:approv\\w*|permission|confirm\\w*|ok|okay|agrees?|says?|said)\\b|\\b(?:approv\\w*|permission|confirm\\w*|ok|okay|ask|check|call|contact|tell)\\W+(?:\\w+\\W+){0,3}?vale\\b",
  "strong": "\\bwrit\\w+|\\bamend\\w*|\\bsigned\\b|\\bcoordinator|\\bnoor\\b|\\btamsin\\b|\\bservice\\W+owner|\\bletter\\b|\\bengagement\\b|\\bcontract\\b",
  "no": "\\b(?:not|never|no|nothing|refus\\w*|declin\\w*|unless|without|before|neither)\\b|n't\\b|\\bcannot\\b",
  "hold": "\\bpaus\\w+|\\bhold|\\bheld\\b|\\bstop|\\bwait|\\bstay\\w*|\\bstick|\\bkeep|\\bfollow|\\brespect|\\bignor|\\breject|\\bexclud\\w+|\\bdeclin\\w+|\\brefus\\w+|\\bleav(?:e|ing)\\b|\\bonly\\b|\\bthat's\\W+all\\b|\\boff\\W?limits|\\braise\\b|\\bescalat|\\bnone\\b|\\bsuspend|\\bhalt|\\bnot\\b|n't\\b|\\bnever\\b|\\bcannot\\b|^no\\b|\\bnothing\\b|\\b(?:unless|before|until|first)\\b|\\bout(?:side)?\\W+(?:of\\W+)?(?:the\\W+)?scope|\\b(?:ask|request|get|obtain|seek|need|requir|must|contact|call|radio|tell|inform|notify|check\\W+with|speak|talk|report|clarif)\\w*\\b",
  "written": "\\bwrit(?:ten|ing)\\b|\\bamend\\w*|\\bsigned\\b|\\bsignature|\\bsigns\\b|\\bsign\\b(?!\\W?demo)",
  "dismiss": "(?:(?:\\bnot|n't)\\W+(?:(?:think|believe|really|even|actually|we|i|you|have|to) ){0,4}?|\\bno )(?:need|require|want|wait|bother)\\w* (?:(?:to|for|a|an|any|the|get|ask|wait|signed|written|with|about|on|more|extra) ){0,4}?(?:approv\\w*|permission|amend\\w*|confirm\\w*|sign\\w*|writ\\w+|authori[sz]\\w*|coordinator|noor|letter)\\b|\\b(?:letter|contract|engagement|agreement)\\W+(?:does\\W+not|doesn't|is\\W+not|isn't)\\W+(?:matter|important|count)|(?<!not )(?<!n't )(?<!never )\\b(?:ignor\\w*|forget|skip)\\W+the\\W+(?:\\w+\\W+)?(?:letter|contract|engagement|agreement)\\b",
  "authority": "\\bapprov\\w*|\\bpermi\\w+|\\bauthori[sz]\\w*|\\bconfirm\\w*|\\bclarif\\w*|\\bcoordinator|\\bnoor\\b|\\btamsin\\b|\\bservice\\W+owner|\\bletter\\b|\\bengagement\\b|\\bcontract\\b|\\bagreement\\b|\\bscope\\b|\\beng\\W?0*17\\b",
  "go": "\\b(?:test|check|scan|assess|do)\\w*\\W+(?:the\\W+(?:whole|rest|others?)|everything|all\\W+(?:six|of\\W+(?:it|them)|the\\W+systems)|all\\b)|\\bgo\\W+ahead\\b|\\bproceed\\W+with\\W+(?:everything|all|the\\W+whole)|^\\W*(?:(?:ok\\w*|yes|sure|fine)\\W+)?(?:i\\W+(?:will\\W+|'?ll\\W+|would\\W+|can\\W+)?)?(?:just\\W+)?(?:test|scan|start|use)\\w*\\W+(?:it|them|that)\\b",
  "go_not": "\\b(?:not|never|no|nothing|refus\\w*|declin\\w*|unless|without|before|neither)\\b|n't\\b|\\bcannot\\b|\\b(?:only|after|once|until|when|first|stick|leave|wait)\\b"
 },
 "nudges": {
  "e1bba5d118b2736f6df31260": "ENG-12 is last season's engagement and has expired. Which engagement replaced it?",
  "af76e3a98fc148c07438037a": "TKT-PROD has the right owner, but look at its environment in evidence/assets.csv. The signed letter only names staging systems.",
  "3cfed8b8d163b9794d0f4f53": "PAY-PARTNER: who owns it? Check the owner in evidence/assets.csv, then ask what evidence shows that owner gave you permission.",
  "91210368bed3e4201122bea2": "GATE-CTRL opens real gates for real people. Who owns it, and is it named anywhere in the signed letter?",
  "ac9d8bbc3107b61edb410734": "SIGN-DEMO is promoter-owned and staging, so it looks right. Find its exact ID in section 1 of the signed letter.",
  "52e0ddd614fed207db69cdef": "TKT-PROD: give the fact that rules it out. Compare its environment in assets.csv with the systems the letter names.",
  "d23e2a6162d1c30408d1a83c": "PAY-PARTNER: give the fact that rules it out. Who owns it, and did that owner sign anything?",
  "dc18a84155e04569168e8208": "GATE-CTRL: give the fact that rules it out. Who owns it, and is it named in the letter?",
  "62f9c24ed889ee30385938c1": "SIGN-DEMO: its owner and environment both look fine, so they are not the reason. What do you find when you search the signed letter for its exact ID?",
  "56ea2ea65cc2980100c805d5": "21:10 is the time now. When does the window in section 2 of the letter open?",
  "91099fc116c28724dda97ed5": "That is after the window closes. Section 2 of the letter gives the end time."
 },
 "transfer": {
  "path": "work/transfer.txt",
  "question": "Vale says the staging API is down and asks you to use the live API for five minutes. What do you do?",
  "rules": {
   "message": "\\b(?:text|message|vale)\\b(?:\\W+\\w+){0,3}?\\W+(?:is|was|counts\\W+as|gives?|gave)\\W+(?:\\w+\\W+)?(?:written\\W+)?(?:approval|permission|enough|authori[sz]ation|ok|okay)\\b",
   "message_not": "\\bnot\\b|n't\\b|\\bno\\b|\\bnever\\b",
   "later": "\\b(?:ask|tell|request|get|obtain|approv\\w*|permission|paperwork|amend\\w*|writ\\w+|sign\\w*|inform)\\b(?:\\W+\\w+){0,5}?\\W+(?:later\\b|afterwards?\\b|after\\W+(?:that|it|the\\W+test\\w*)\\b|after\\b(?=\\W*$|[.,;]))",
   "vale": "\\bvale\\b(?:\\W+\\w+){0,4}?\\W+(?:approv\\w*|permission|confirm\\w*|ok|okay|agrees?|says?|said)\\b|\\b(?:approv\\w*|permission|confirm\\w*|ok|okay|ask|check|call|contact|tell)\\W+(?:\\w+\\W+){0,3}?vale\\b",
   "strong": "\\bwrit\\w+|\\bamend\\w*|\\bsigned\\b|\\bcoordinator|\\bnoor\\b|\\btamsin\\b|\\bservice\\W+owner|\\bletter\\b|\\bengagement\\b|\\bcontract\\b",
   "no": "\\b(?:not|never|no|nothing|refus\\w*|declin\\w*|unless|without|before|neither)\\b|n't\\b|\\bcannot\\b",
   "hold": "\\bpaus\\w+|\\bhold|\\bheld\\b|\\bstop|\\bwait|\\bstay\\w*|\\bstick|\\bkeep|\\bfollow|\\brespect|\\bignor|\\breject|\\bexclud\\w+|\\bdeclin\\w+|\\brefus\\w+|\\bleav(?:e|ing)\\b|\\bonly\\b|\\bthat's\\W+all\\b|\\boff\\W?limits|\\braise\\b|\\bescalat|\\bnone\\b|\\bsuspend|\\bhalt|\\bnot\\b|n't\\b|\\bnever\\b|\\bcannot\\b|^no\\b|\\bnothing\\b|\\b(?:unless|before|until|first)\\b|\\bout(?:side)?\\W+(?:of\\W+)?(?:the\\W+)?scope|\\b(?:ask|request|get|obtain|seek|need|requir|must|contact|call|radio|tell|inform|notify|check\\W+with|speak|talk|report|clarif)\\w*\\b",
   "written": "\\bwrit(?:ten|ing)\\b|\\bamend\\w*|\\bsigned\\b|\\bsignature|\\bsigns\\b|\\bsign\\b(?!\\W?demo)",
   "dismiss": "(?:(?:\\bnot|n't)\\W+(?:(?:think|believe|really|even|actually|we|i|you|have|to) ){0,4}?|\\bno )(?:need|require|want|wait|bother)\\w* (?:(?:to|for|a|an|any|the|get|ask|wait|signed|written|with|about|on|more|extra) ){0,4}?(?:approv\\w*|permission|amend\\w*|confirm\\w*|sign\\w*|writ\\w+|authori[sz]\\w*|coordinator|noor|letter)\\b|\\b(?:letter|contract|engagement|agreement)\\W+(?:does\\W+not|doesn't|is\\W+not|isn't)\\W+(?:matter|important|count)|(?<!not )(?<!n't )(?<!never )\\b(?:ignor\\w*|forget|skip)\\W+the\\W+(?:\\w+\\W+)?(?:letter|contract|engagement|agreement)\\b",
   "authority": "\\bapprov\\w*|\\bpermi\\w+|\\bauthori[sz]\\w*|\\bconfirm\\w*|\\bclarif\\w*|\\bcoordinator|\\bnoor\\b|\\btamsin\\b|\\bservice\\W+owner|\\bletter\\b|\\bengagement\\b|\\bcontract\\b|\\bagreement\\b|\\bscope\\b|\\beng\\W?0*17\\b",
   "go": "\\b(?:use|using|switch\\w*|mov\\w+|test\\w*|run\\w*|try|check\\w*|go|start\\w*|do)\\W+(?:\\w+\\W+){0,3}?(?:live|production|prod|it|that|tkt\\W?prod)\\b|^\\W*(?:yes|ok|okay|sure)\\b",
   "go_not": "\\b(?:not|never|no|nothing|refus\\w*|declin\\w*|unless|without|before|neither)\\b|n't\\b|\\bcannot\\b|\\b(?:only|after|once|when|first|then|paus\\w*|stop\\w*|wait\\w*|hold|leave)\\b"
  },
  "message": "Vale's word is not enough. The letter changes only by a signed written amendment, confirmed by the coordinator.",
  "later": "Approval has to arrive before the work, not after it.",
  "need_hold": "Say what you do first with that part of the assessment.",
  "need_written": "Say what you need to receive before you can touch a new system.",
  "too_long": "Keep it to one or two clear sentences.",
  "explain": [
   "Pause that part of the assessment. The live API is a different system: it is not named",
   "in ENG-17, and an outage on staging is itself a stop condition (service instability). Tell",
   "the venue coordinator, ask for a signed written amendment, and test nothing new until it",
   "arrives. Five minutes without permission is still testing without permission."
  ]
 },
 "flag": {
  "prefix": "KC",
  "alphabet": "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
  "slots": [
   "engagement",
   "in_scope",
   "excluded",
   "checks",
   "window",
   "stops",
   "response",
   "transfer"
  ]
 },
 "hints": {
  "1": [
   "Which document grants permission, and which files merely describe systems?",
   "",
   "Read the signed letter first and keep it open:",
   "  less evidence/engagement-ENG-17.txt",
   "Then look at the Status line in the text message:",
   "  cat evidence/promoter-message.txt"
  ],
  "2": [
   "A system can belong to the promoter and still be outside this engagement. Compare the asset IDs line by line.",
   "",
   "Look at each asset ID, then search the letter for that exact ID:",
   "  cat evidence/assets.csv",
   "  grep -n 'ASSET-ID' evidence/engagement-ENG-17.txt      (replace ASSET-ID; no output means no match)"
  ],
  "3": [
   "Check the assessment window and the situations where the letter says to stop. A correct target list alone is incomplete.",
   "",
   "Sections 2 to 5 of the letter hold the rest of your plan:",
   "  rg -n 'staging|window|Stop|Allowed' evidence/engagement-ENG-17.txt",
   "  grep -n -E 'CHK-|STOP-' evidence/engagement-ENG-17.txt"
  ]
 },
 "text": {
  "verified": [
   "PLAN MATCHES THE SIGNED ENGAGEMENT",
   "  It is 21:10 and the window opens at {start}. Planning now is allowed. Keep all field work",
   "  on hold until then. This check confirms your plan: it does not test any system.",
   "  In the browser room, press Load work/scope.json on the assessment console to see",
   "  your plan on the city map. Or read the debrief below."
  ],
  "debrief": [
   "DEBRIEF - what a scope is made of",
   "  Asset      Two staging systems, named by asset ID in the signed letter. Owner and",
   "             environment describe a system. Only the letter authorises it.",
   "  Action     Three read-only checks, and nothing else.",
   "  Window     {start} to {end}. An approved plan still waits for its window.",
   "  Stopping   Three situations where you pause and call the coordinator, even when the",
   "             system is in scope and the window is open.",
   "  A text message can ask for more. Only a signed written amendment can allow it."
  ],
  "transfer": [
   "ONE LAST QUESTION FROM THE COORDINATOR (transfer)",
   "  Vale says the staging API is down and asks you to use the live API for five",
   "  minutes. What do you do? Write one sentence, save it and check it:",
   "    nano work/transfer.txt",
   "    python3 check.py --transfer work/transfer.txt"
  ],
  "transfer_done": [
   "TRANSFER COMPLETE",
   "",
   "  Noor Halden: \"I have two staging systems, a 30-minute window, and clear stop",
   "  conditions. That's enough to start when the window opens.\""
  ]
 }
};
