# Parenting Knowledge Implementation Plan
> Use superpowers:executing-plans. User delegated design and implementation details.
**Goal:** Simple knowledge reader and durable collaborative CMS.
**Architecture:** Vinext routes + D1 records; server identity/roles; safe Markdown UI.
**Tech Stack:** React, TypeScript, Vinext, D1, Drizzle, Node test runner.
**Spec:** ../specs/2026-10-29-parenting-design.md

## Global Constraints
39 articles/55 sources imported without publishing drafts. Public requires reviewed + published + nonarchived. Admins publish/manage members; editors edit/submit. Platform authentication, OWNER_EMAIL initialization. Private audience preserved.

## Review Focus
Unauthorized writes and forged flags; stale saves; review invalidation; filter/empty states; safe links and preview navigation; asynchronous form data loss; concurrent admin revocation.

## Tasks
- [x] Schema/policy/repository/API with SQLite regression tests and generated migration.
- [x] Responsive reader/search/topic/age pages and CMS article/source/member UI.
- [x] Browser desktop and 390px QA; real D1 HTTP smoke.
- [x] Independent review; fix Important findings with regressions.
- [ ] Final checks/build, exact-source package/push and private deployment.
- [ ] Verify deployed owner initialization and deliver URL/source/instructions.
