# Independent deployment

The user requests source delivery in Murphy456/baby-knowledge and a usable deployment after the Sites URL was blocked. Preserve the private repository and all source knowledge. Railway is the selected recommendation; creating resources requires a connected account and must respect the account's available plan.

Keep the Sites build intact and add a Node.js 24 / Next.js deployment target for Railway. SQLite lives on a mounted persistent volume, migrations run at application startup, and a single service instance owns the database. Reuse the existing CMS repository, publication policy and interface.

Independent login uses email/password with scrypt hashes, opaque expiring sessions stored as hashes, secure HttpOnly SameSite cookies, same-origin writes, durable login throttling, and no public registration. The first administrator must possess the configured random setup secret and match OWNER_EMAIL. Further users receive one-time expiring invitation links created by an active administrator; links permit setting a password and revoke existing sessions. Disabling a member must immediately remove CMS access. Never trust incoming Sites identity headers on the Node target.

Provide Chinese login/setup/invitation screens and copyable links in team management. Do not send invitation email. Preserve the existing reviewed-and-published requirement. No live secrets belong in source, logs, artifacts, or GitHub Actions.

Delivery includes a Dockerfile, Railway configuration, health check, documented volume/env setup, passing database/auth tests, both build targets, and GitHub verification. Do not report independent deployment as complete until a connected host returns a successful deployment and public health/login checks pass.
