# Independent Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the existing website in GitHub and make its real collaborative CMS deployable on Railway.

**Architecture:** Preserve the Sites runtime and select a separate Node runtime at build time. The Node runtime adapts durable SQLite to the existing repository interface and supplies its own session identity; the UI receives runtime-specific login paths.

**Tech Stack:** Node.js 24, Next.js, React, node:sqlite, scrypt, Docker, Railway volume.

**Spec:** docs/superpowers/specs/2026-10-30-independent-deployment.md

## Global Constraints
- Preserve private repository, original knowledge, Sites integration and review policy.
- Never trust Sites headers on the independent target or put secrets in source.
- Production data requires a persistent volume; one replica only.

## Review Focus
- Simultaneous setup attempts must not create another owner.
- Expired, reused or replaced invitations must not take over an account.
- Concurrent database operations must not interleave an open transaction.
- A disabled member and a revoked session must lose access immediately.
- Incorrect passwords must not disclose account existence or permit unbounded guessing.

### Task 1: Durable database and authentication
**Files:** standalone/database.ts, standalone/auth.ts, tests/standalone.test.ts.
**Interfaces:** openDatabase(path) returns {sql,db}; AuthStore supplies setup, login, identity, logout, invite, accept and throttle. Identity uses the existing lib/types.ts contract.
- [ ] Write tests for setup secret/owner enforcement and repeat setup, database rollback/reopen, password validation and opaque session persistence, expiry/revoke/disabled access, invitation one-use/expiry/replacement and throttling. Run to observe failure before implementation.
- [ ] Implement SQLite migration tracking and synchronous atomic batches, then scrypt credentials and hashed sessions/invitations.
- [ ] Run npm test; expected all tests pass, including existing publication/concurrency policies.
- [ ] Commit verified database/auth change.

### Task 2: Runtime and account UI
**Files:** lib/sites-runtime.ts, lib/sites-auth.ts, standalone/runtime.ts, standalone/http.ts, app/api/cms/route.ts, app/api/auth/route.ts, app/api/health/route.ts, app/account/page.tsx, app/components/Account.tsx, app/components/Admin.tsx, app/components/Team.tsx, vite.config.ts, next.config.ts, tsconfig.json.
**Interfaces:** getCmsContext(request) supplies Database, Identity, owner email, login/logout links and optional invitation factory. handleAuth(request) returns no-store Responses.
- [ ] Add HTTP tests for same-origin enforcement, secure cookies, invalid input/body limits, setup/login/logout and invitation redemption. Observe failure.
- [ ] Select Sites or Node modules with build aliases; preserve Sites login helper. Add account forms and copyable invite links; no public signup.
- [ ] Run tests, typecheck, Sites build, Node build and real HTTP smoke checks; expected pass. Check login/setup on desktop and mobile.
- [ ] Commit verified runtime/UI change.

### Task 3: GitHub and hosting delivery
**Files:** Dockerfile, .dockerignore, railway.json, package.json, README.md, docs/verification.md; GitHub .github/workflows/website-check.yml.
- [ ] Add Node scripts/container with health check and persistent database requirements; update automated checks to cover both builds.
- [ ] Upload the exact verified changes to website/ with a non-force main update and verify GitHub Actions.
- [ ] Once connected, create Railway service with /data volume and runtime secrets, deploy from website/, and verify health, login, authenticated CMS and persistence across restart. If connection is absent, record exact outstanding dependency without claiming deployment.

## Execution record
User delegated implementation details and requested upload/deploy. Native execution continues without a further plan approval. Existing isolated source checkout is on deploy/railway; Sites main remains retained. GitHub delivery commit c13067e4a6695ea0657e18231cbdd0ac26844393 passed all checks. Railway search confirms not installed/connected as of this task.

Task 1: 9 standalone tests PASS (database persistence/rollback, one owner, hashing/sessions, invite race/revoke/expiry, durable throttling). New test file first failed because runtime modules did not yet exist; then all behavior checks passed.

## 2026-11-03 verification and review

- Tests: 48/48 PASS. TypeScript, Sites build, Node build and the actual production-server smoke check PASS. The smoke check verifies setup/import, header isolation, editor permissions, invites, revocation, CSRF and database/session persistence after restart.
- Final independent read-only review: no Critical, four Important and two Minor. The four Important findings were verified and fixed with failing-then-passing tests: slow request body identity capture, password reset/login race, database path outside the mounted volume, and non-atomic member/session revocation.
- Ruling: treat throttled logout as Important because it prevented terminating an existing session. A regression test failed with 429 and now passes with 200 and a revoked session.
- Ruling: use a separate Node tsconfig because Next resolved the original Sites alias before webpack aliases. Cost: keep the two runtime mappings aligned.
- Ruling: use APP_ORIGIN for same-origin checks because the Node server's internal request hostname differs from the public hostname. Cost: configure the canonical HTTPS domain when self-hosting.
- Ruling: separate Node build output into .next-node because Sites and Next overwrote each other's generated route types. Cost: deployment scripts must use that output directory.
- Ruling: a revoked local session returns 401; a still-authenticated user without membership returns 403. Cost: clients must treat both as denied access.
- Final minor (deferred): the account logout URL automatically logs out after navigation. An external link can force logout; a future UI change should require an explicit action. No broader content/account access is granted by this URL.
- Declined-to-judge rulings: real Railway deployment, live volume attachment and restart persistence remain unverified until hosting is available; local tests do not substitute for live verification. GitHub Actions is verified separately after source upload.
- Desktop account login and the CMS with 39 articles / 55 sources were visually checked. Original frontend mobile QA remains recorded; the new account page has not had a separate mobile screenshot check.
- The connected Railway account currently displays trial deployments paused and a paid upgrade requirement. No upgrade, payment, or live service deployment has been performed.
