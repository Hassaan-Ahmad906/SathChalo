# UI implementation record

Slice APP-01a: validated Expo entry UI and browser workspace. UI approval is recorded in PROJECT_STATUS.md. This is a partial application slice; native Android execution, service authentication, verification, rides and media are not implemented or verified.

## Source frames

| Screen | Figma reference | Implementation |
| --- | --- | --- |
| Welcome | [A01, 4:107](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-107) | app/index.tsx and src/features/onboarding/WelcomeScreen.tsx |
| Sign-in entry | [A02, 4:143](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-143) | app/sign-in.tsx and src/features/auth/SignInScreen.tsx |

High-fidelity Figma design context and screenshots were retrieved for both frames before implementation. Generated web/Tailwind reference code was adapted to React Native components and StyleSheet; no Tailwind dependency was added. Tokens live in src/theme/tokens.ts. Button, field, banner, screen and text primitives are reused.

## Static asset provenance

All six individual SVG assets were downloaded from the design-context asset sources to assets/figma. No complete-screen image is used by the app. Temporary Figma URLs are not used at runtime.

| Local asset | Design slot | Intrinsic dimensions |
| --- | --- | --- |
| welcome-route.svg | A01 editable route illustration, 4:122 | 345 × 285 |
| shield.svg | A01 verification reminder, 3:40 | 24 × 24 |
| chevron-left.svg | A02 back button, 3:25 | 24 × 24 |
| info.svg | A02 verification banner, 3:83 | 24 × 24 |
| lock.svg | A02 staff access row, 3:79 | 24 × 24 |
| chevron-right.svg | A02 staff access row, 3:22 | 24 × 24 |

The SVG source geometry is preserved and transformed for native rendering using react-native-svg-transformer. Root SVG width/height are not overridden at call sites. The illustration's wrapper scales proportionally for narrower screens. Manrope Bold and Inter Regular/Medium/SemiBold are packaged locally with the app through Expo font packages; no runtime Google Fonts request is required.

## Platform adaptation

Android uses the actual system status area and safe-area insets. The app does not display a fabricated clock or battery state. Browser preview reserves a small top inset and centers the 393 px reference layout on a desktop. The phone's outer Figma frame radius is design-canvas chrome, not an extra rounded Android application window.

Long content scrolls above persistent actions. Buttons are at least 52 px, back/support targets at least 48 px, text inputs have labels and passwords are masked. Keyboard interactions keep fields accessible. App font loading and a startup error state are present.

## Functional boundaries

- Both welcome actions navigate to sign-in; back returns to welcome.
- Empty or malformed provisioned credentials show field errors.
- Valid-looking credentials and Google entry currently show a temporary-unavailability message and never create a local verified session or navigate into protected features.
- Staff recovery provides guidance rather than claiming to reset or provision an account.
- No credential is logged, persisted or sent by this unconfigured entry slice.
- Only welcome and sign-in routes exist. Real Supabase authentication and enrollment/driver review remain separate tasks.

## Verification plan

TypeScript, Expo lint, web export, Expo Doctor 20/20 and the five Chrome UI tests passed. Rendered screenshots were compared with Figma; all six local SVG assets and product fonts were checked in their intended slots. A banner text width was tightened to match the reference. Exact evidence and limitations are in TEST_REPORT.md. A browser pass does not prove Android native compatibility or provider functionality.

Android build and emulator/device execution remain blocked until the local Android toolchain is configured. The user's available test environment is this PC; two-physical-phone communication quality remains unverified.
