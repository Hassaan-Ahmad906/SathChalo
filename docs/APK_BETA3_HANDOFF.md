# Beta.3 native launch correction

Built15 December2026 from code commit6a1c1f9fb9cfdef3b56b2c513f3b0f70936d1330
on develop. Later account/handoff documentation changes do not alter app source.

Local artifact: `SathChalo-0.1.0-beta.3-arm64.apk`,33,717,116 bytes.
SHA256: `F986467B804CFB8ECDF3D0FAA9688AD0303E705B06EAE847AAAAA19E91D71431`.
Version0.1.0-beta.3/code4; packagepk.edu.sathchalo.app, ARM64/API24+.
Build23m25s,933 tasks (901 executed/32 up-to-date). Signature,16KB ZIP
alignment, standalone5,320,744-byte bundle, requested ABI/API/permissions and
three known server credential absence checks pass. Certificate matches the
preceding beta; install over it to retain local data. Generated test certificate,
not production signing. No new GitHub release or physical-device test claimed.

The default gray launch template on white was configured before React startup.
Persistent native config now uses the existing Forward artwork and#070E0C
window/background. API24–30 use a centered96dp layer-list; API31+ have explicit
system splash icon/background attributes. Branded resources are present in the
compiled APK and source/export hashes match. TypeScript/lint and prebuild pass.
Cold-launch emulator evidence is recorded in PROJECT_STATUS/TEST_REPORT.

Emulator update/code4 and signed-in Home restoration pass with data retained.
This uses ARM translation on the existing x86 AVD and establishes launch only.
Timed captures missed the brief native stage; no frame-by-frame or physical
phone flash measurement is claimed. Native theme bindings and compiled
resources were checked directly.

The PC had823MB free RAM during release optimization. Only the project emulator
was gracefully stopped to free memory, then reopened for launch testing. No
device data wipe/uninstall, security change or dependency installation occurred.

This APK retains the existing Google/provisioned-password authentication and
implemented MVP. National-directory import and new public email signup remain
separate pending tasks. The research catalogue is not an installed directory.
