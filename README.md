# SathChalo

Verified university carpooling for PUCIT: student and driver review, shared rides, private booking-linked messaging and foreground voice/video calls.

The UI was approved on **30 November 2026**. The private repository is [Hassaan-Ahmad906/SathChalo](https://github.com/Hassaan-Ahmad906/SathChalo). The Expo workspace now contains the approved welcome/sign-in entry UI, shared components and local fonts/vector assets. Backend authentication and ride features are not implemented yet; the entry flow stays restricted.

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
- [Implemented screens and asset provenance](docs/UI_IMPLEMENTATION.md)

## Run the PC preview

From this folder in PowerShell:

```powershell
npm.cmd ci
npm.cmd run web
```

Open the localhost URL printed by Expo. This is a local development preview, not a production website. Both welcome actions open the sign-in UI. Empty credentials show field errors; Google and valid-looking credentials remain unavailable until the backend integration is implemented. Use synthetic inputs only.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:ui
npm.cmd run export:web
```

UI checks use an installed Chrome browser without downloading a browser or using your personal browser profile. On this managed Windows environment, allow normal process-tree access for the test run so it can stop its own Metro helper. Exports, screenshots, dependency caches and reports are ignored by Git.

For Android, complete [the local toolchain setup](docs/SETUP.md), then run `npm.cmd run android`. Expo Go is not supported. Android native compilation and media quality are still unverified; browser checks do not prove either.

## Stack and operating limits

React Native and TypeScript with Expo local Android development builds; Supabase Auth/PostgreSQL/private Storage/Realtime/Edge Functions; MapLibre/MapTiler; LiveKit WebRTC; FCM; deterministic TypeScript ranking and contribution calculation.

Use the approved no-cost services and verify current eligibility before setup. No paid AI APIs, billing-enabled cloud projects, call recordings or in-app payment collection. The pilot is limited to 30 synthetic accounts, 50 rides and 100 bookings. Profile-photo uploads have not been added; the approved UI uses initials.

## Collaboration

Use `develop` with pull requests into `main`. The initial documentation baseline seeds both branches in the new empty repository; subsequent changes go through develop and PR review. Each completed logical task must be reviewed, validated, documented, committed and immediately pushed before the next task is marked complete.

Never put secrets or actual student documents in Git, chat, screenshots or logs. `.env.example` contains only empty public-client configuration fields. Configure server-only secrets in the provider's secret manager when that integration is reached.
