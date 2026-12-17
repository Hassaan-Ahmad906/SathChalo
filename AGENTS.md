# SathChalo repository agent instructions

The UI was explicitly approved on 30 November 2026. Read `docs/PROJECT_STATUS.md` for the approval and current work; the approved frame index is `docs/UI_BASELINE.md`. The execution workflow is preserved in `docs/MASTER_PROMPT.md`. Do not revert to DESIGN_ONLY merely because the archived Phase 1 handoff contains historical pending-approval wording.

The user amended scope on 1 December 2026: target universities across Pakistan, add dark/system appearance and centered caller identity, and preserve the Figma spacing in code. About ten days remain. Read `docs/SCOPE_UPDATES.md`; these explicit updates override conflicting single-campus/future-scope wording in the original specification while retaining verification and tenant isolation.

Read `PROJECT_SPEC.md` (handoff) or `docs/PROJECT_SPEC.md` (repository) and `MASTER_PROMPT.md` when available. Treat V4.0 as product scope. Android-first 14-day MVP; zero additional software/API spend. No paid upgrades or billing-enabled resources without explicit approval.

## Approval gate
- Default to DESIGN_ONLY until explicit user UI approval is recorded in `docs/PROJECT_STATUS.md` with Figma URL/version. Before approval, use authorized Figma MCP only for editable design, read-only workspace inspection and design notes. No app scaffolding, implementation, dependency install, migrations, provisioning, commits or pushes. If the Figma MCP cannot write, report the blocker; do not invent a design link.
- After approval, retain approved design and ask before material scope or design changes, destructive actions, production operations, new costs or changes to branch policy.

## Build and security
- React Native/TypeScript/Expo local Android development builds, Supabase, MapLibre/MapTiler, LiveKit, FCM; deterministic TypeScript AI. Follow free-tier limits and V4 acceptance requirements. Verify SDK compatibility and pricing at setup; degrade gracefully rather than enabling billing.
- Never commit credentials or real identity documents. Use synthetic data, private storage, server-only secrets, RLS and server-side authorization. Separate student and driver verification, atomic seat management, authorized private chat and media rooms. Do not weaken security to unblock the demo.
- Keep documentation and status current. Follow the 14-day roadmap; Day 10 feature freeze; integration and testing Days 11–14. No unapproved stretch work.

## Git discipline
- Inspect branch/status and coordinate existing changes. Use agreed branch, authenticated remote, normal commits and pushes. Never force-push, rewrite published history, impersonate authors, or fabricate commit timing.
- Every genuinely completed task: review diff, validate relevant tests, update status, stage only related changes, commit with descriptive Conventional Commit, push immediately, verify result. Report task, test outcome, hash, branch and push status. No all-at-once dump. If push fails, report local hash and reason and resolve safely. Preserve user work and respect protected branches.

## Session discipline
- Resume from `docs/PROJECT_STATUS.md`, Git history/status and pending blockers. Report meaningful progress during active sessions; ask for missing credentials only when needed through secure local/provider configuration, never raw secrets in chat. No claims of asynchronous work or successful tests/actions without evidence.
- Maintain README, implementation plan, setup, decisions, test report and status. Distinguish implemented, tested, blocked and future scope. Never mark release ready with critical security or booking defects.
