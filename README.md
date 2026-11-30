# SathChalo

Verified university carpooling for PUCIT: student and driver review, shared rides, private booking-linked messaging and foreground voice/video calls.

The UI was approved on **30 November 2026**. Phase 2 has started with the project baseline and Android development setup. The private repository is [Hassaan-Ahmad906/SathChalo](https://github.com/Hassaan-Ahmad906/SathChalo). Application scaffolding and service integrations have not started; this folder does not yet contain a runnable app.

- [Approved Figma design](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=22-106)
- [Current status and approval record](docs/PROJECT_STATUS.md)
- [Development plan](docs/IMPLEMENTATION_PLAN.md)
- [Windows setup](docs/SETUP.md)
- [Architecture and privacy boundaries](docs/ARCHITECTURE.md)
- [Technical decisions](docs/DECISIONS.md)
- [Test evidence](docs/TEST_REPORT.md)
- [Product specification V4.0](docs/PROJECT_SPEC.md)
- [Execution workflow](docs/MASTER_PROMPT.md)
- [Design baseline and full frame index](docs/UI_BASELINE.md)

## Stack and operating limits

React Native and TypeScript with Expo local Android development builds; Supabase Auth/PostgreSQL/private Storage/Realtime/Edge Functions; MapLibre/MapTiler; LiveKit WebRTC; FCM; deterministic TypeScript ranking and contribution calculation.

Use the approved no-cost services and verify current eligibility before setup. No paid AI APIs, billing-enabled cloud projects, call recordings or in-app payment collection. The pilot is limited to 30 synthetic accounts, 50 rides and 100 bookings. Profile-photo uploads have not been added; the approved UI uses initials.

## Collaboration

Use `develop` with pull requests into `main`. The initial documentation baseline seeds both branches in the new empty repository; subsequent changes go through develop and PR review. Each completed logical task must be reviewed, validated, documented, committed and immediately pushed before the next task is marked complete.

Never put secrets or actual student documents in Git, chat, screenshots or logs. `.env.example` contains only empty public-client configuration fields. Configure server-only secrets in the provider's secret manager when that integration is reached.
