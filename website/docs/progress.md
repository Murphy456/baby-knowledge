# Implementation ledger — 2026-10-29 parenting website
User delegated details and requested simple multi-editor maintenance.
- New isolated source directory; initial workspace had no Git repository.
- Original repository imported: 39 articles / 55 sources / 0 published; redundant search_text omitted.
- Task 1 complete: persistent D1 tables and schema migration; server auth, roles, source controls, optimistic writes, audit snapshots, idempotent import and backup.
- Task 2 complete: reader, search, age/topic navigation, sources and related links; CMS editor/review/publish/team/archive. Desktop and 390px iframe viewports inspected.
- Task 3 in progress: final review, packaging, source push and private deployment.
- Verified initial policy RED→GREEN (6); database regressions RED 14/18 then GREEN 18/18; reader regressions RED 18/22 then GREEN 22/22. Source provenance regression caught an automatic unread→read transition; fixed with metadata preservation.
- HTTP smoke: real local D1/auth init39/55, anonymous write rejection, draft isolation, optimistic conflict, review gate, publication, edit-unpublish, archive, backup. Test fixtures are local-only and archived; production catalog remains 0 published.
- Typecheck passed; production build passed before final reader/UI refinements, to be rebuilt for packaging.
- Review: first reviewer unavailable due model quota; available independent reviewer running.
- Environment: overlapping early installs caused missing-file/cache errors; both exited. Final dependency install succeeded. Early typecheck ran before installation was complete; fresh typecheck resolved framework declarations without changing the auth helper. No redundant reinstall performed.
- Ruling: preserve owner-private audience until owner chooses sharing, consistent with Sites default.
- Ruling: source edits preserve original unread/blocked status and provenance; new manually entered sources are marked editor_entered.
- Temporary mobile QA asset removed before packaging.

- Final review: Important async-form overwrite fixed and slow-browser verified REe�GREEN; mutual admin revocation fixed with concurrent regression RED�GREEN. Full24/24 + typecheck pass.
