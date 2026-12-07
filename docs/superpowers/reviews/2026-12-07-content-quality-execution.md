# SDD ledger — plan: docs/superpowers/plans/2026-12-07-content-quality.md

User approved implementation on 2026-12-07.
Base remote main: 0965ff322972a725c519243d26aaebb5cc6dc2e6; all 236 files restored with exact Git blob SHA-1 matches.
Ruling: use an independent complete checkout under the existing workspace because the local repository contains only website/ and direct Git network access is unavailable. The original snapshot and uncommitted work remain unchanged; exact upstream blob verification protects against snapshot drift.
Ruling: reuse the existing node_modules through a workspace junction after verifying all 182 website files, including package-lock.json, match upstream. No dependency change or redundant network install is needed.
Pre-flight: Task 1 fields and hashes feed Task 2 source edits, Task 3 cards, Task 4 metadata, and Task 5/6 navigation; canonical Python and Node must compute the same payload.
Pre-flight: Task 4 authors help_heading and related_ids consumed by Task 5/6; public draft allowlisting remains independent of publish=false.
Pre-flight: Task 7 must build real production data after scenario fixtures, to avoid deploying test approvals.
Task 0: complete — upstream 236/236 exact blob match; baseline 56/56 tests; original work preserved.
Task 1: in progress — Python 12 tests and Node 3 tests witnessed RED (missing rules) then GREEN; static interfaces wired, full suite and typecheck running.
Task 1: complete — Python 12/12; Node full suite 59/59; types exit 0. Missing modules/rules RED then fixed GREEN. Review hashes bound to evidence URL/region/version, shared fixed Unicode fixture matches.
Task 2: implementation ready — all five excerpt sources actually read in full; historical state retained. Six safety articles revised, 39 articles exported, no clinical status upgraded. Independent evidence reviewer running. nhs-jaundice reread unavailable logged honestly; new low-temperature claims use successfully read nhs-urgent-baby.
Task 2 review corrections: CUH fever/shivering/abdominal pain do not require malodorous discharge; calf pain/redness/swelling are alternatives. Low temperature <36°C itself merits emergency help, not only with added symptoms. Source-level comparison corrected all linked occurrences.
Task 4 independent edit fixes: restored concise preterm/special-care applicability in all 13 guides; neutral month-9 action; consolidated existing urgent conditions in health, constipation and choking targets; breastfeeding consultation fields clarified. Clinical reviewer requested lengthwise fruit quarters, verified against official GOV.UK table and added source.
Task 4: content implementation complete — 16/16 structural/content tests; 39 unique summaries, 13 distinct actions. Independent editor read all 39; required boundary and help coverage fixes applied. Independent medical reviewer closed all identified issues after final reread; real clinical status remains pending.
Task 3: complete — source cards 5/5 artifact checks and types passed; final combined suite verifies the shared reader.
Task 5: complete (logic/export) — heading tests 2/2, artifacts 6/6, types passed; device viewing in final QA.
Task 6: complete (logic) — missing sleep related_ids found by real-corpus regression, corrected. Final combined unit suite 66/66 and types pass; actual export checks running.
Ruling: source cards, navigation and related links share Reader/Markdown interfaces, so their independently checked UI changes are committed together; article content remains a separate commit. Reverting the UI commit reverts the three reader improvements together.
Self-audit fixes: reject calendar year 0000 (Node RED→GREEN), align trimmed H2 validation across Python/reader (Python RED→GREEN), and generate the tracked website cache from canonical files (Python RED→GREEN). Root tests 18/18, full Node tests 66/66, types exit 0.

Final review: one independent whole-branch review completed at f0ad42d; no Critical findings. Six Important findings F1–F6 accepted after checking actual code and reproducing failures.
Final: Ruling: desktop directory rows regraded Important — actual browser at 1536px shows seven links flowing together (directoryRowsSeparated=false), impeding the requested navigation — cost if ignored: readers cannot reliably scan section links.
Final: Ruling: source-state enum/upgrade integrity regraded Important — a misspelled blocked state and unsupported excerpt-to-read upgrade currently pass, allowing misleading evidence cards — cost if ignored: false provenance claims.
Final: Ruling: future review-date handling joins F3's trust fix — browser helper accepts year 9999 even though build rejects it, leaving the legacy path inconsistent — cost if ignored: false completion claims.
Final: minor (deferred): choking help paragraph can lead with its emergency sentence before the training reminder; existing emergency action remains present and source-checked.
Final: Ruling: reviewer declined clinical certification and device behavior — independent evidence/copy reviews cover factual consistency without claiming human clinical approval; main implementer completes device QA — cost if mistaken: clinical risk remains for unreviewed content, therefore all actual articles stay pending.
Final RED: Python 24 tests: 5 failures/1 error; Node targeted 19 tests: 8 failures. Captured final-red-python.log and final-red-node.log; fullwidth H2, Unicode protocol, stale proof, pending disclaimer, citation grammar, provenance, future date, and growth cases all reproduced.
Final fix pass: Python 24/24 GREEN, full Node 74/74 GREEN; type errors in new provenance/test annotations corrected and typecheck exits 0. Static scenarios empty/archived/reviewed-collection/reader-parser each 8/8. Final production output now being rebuilt from real 39 pending articles.
Final: fixed F1 — fullwidth heading regression and actual exported H2 text RED→GREEN.
Final: fixed F2 — shared codepoint/BOM/NEL fixture RED→GREEN in Python and Node.
Final: fixed F3 — stale proof clearing, trusted static context and future-date regressions RED→GREEN.
Final: fixed F4 — contradictory pending disclaimer regression RED→GREEN; scenario body updated before signing and actual human workflow documented.
Final: fixed F5 — short/underscore citations, unknown references and bibliography mismatch RED→GREEN; actual renderer scenario passes.
Final: fixed F6 — compliant 40th private draft regression RED→GREEN; delivery count recorded outside permanent quality gates.
Final: fixed source provenance — invalid enum/unsupported read upgrade regressions RED→GREEN.
Final: fixed desktop TOC — actual browser row separation false→true at 1536px.
Final suite: Python 24/24, Node 74/74, types exit 0; four scenarios each 8/8; final real production export 39 articles/57 public sources and artifacts 8/8; browser 360/390/1536px checks pass. All 39 remain pending, publish=false.
Task 7: UI complete — 360px health/choking and 390px choking have no page overflow; table/cards contained; keyboard expands and follows directory; help target text correct and below 70px header; month-6→month-7 click+reload valid; search and month filters work and reset to39. Viewport reset.
Task 7: complete — final validation and all review rulings recorded in docs/superpowers/reviews/2026-12-07-content-quality-verification.md; current upstream main unchanged. All R1–R10 have concrete artifacts and verification.
