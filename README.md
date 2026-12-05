# Lily Private Browser

<div align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="Lily Private Browser" />
  <h3>Private by default. Not an afterthought.</h3>
  <p>A free, open-source browser that starts in private mode, blocks trackers, and forgets you when you close it.</p>

  [![Build](https://github.com/jaivardhanpandey66-create/lily-private-browser/actions/workflows/build.yml/badge.svg)](https://github.com/jaivardhanpandey66-create/lily-private-browser/actions/workflows/build.yml)
  [![License: MIT](https://img.shields.io/badge/license-MIT-2c5a4b.svg)](LICENSE)
  [![Website](https://img.shields.io/badge/website-lily-f3b8c4.svg)](https://jaivardhanpandey66-create.github.io/lily-private-browser/)
</div>

---

## Download

Builds are generated automatically from this source by GitHub Actions and attached to the [latest release](https://github.com/jaivardhanpandey66-create/lily-private-browser/releases/latest).

| Platform | Package | Notes |
| --- | --- | --- |
| Windows | `.exe` (NSIS installer) | Unsigned, so SmartScreen may warn |
| macOS | `.dmg` / `.zip` | Unsigned, right-click → Open the first time |
| Linux | `.AppImage` / `.deb` | Mark the AppImage executable before running |
| Android | `.apk` | Install from a trusted source; WebView-based |

> Android is a separate native app that wraps the system WebView. Electron does not build APKs. Desktop builds use Electron's bundled Chromium.

## What it does

- **Incognito-only:** the desktop session uses an in-memory partition. No history, cookies or cache are written to a profile directory. Android clears its WebView data on exit.
- **Tracker and ad blocking:** requests to known advertising, analytics, session-replay and profiling hosts are cancelled before they load. The toolbar shield shows a live count.
- **Permissions denied:** camera, microphone, geolocation, notifications and similar permission requests are refused by default.
- **DNT / GPC:** `DNT: 1` and `Sec-GPC: 1` headers are attached to requests.
- **Tabs and shortcuts:** `Ctrl+T` new tab, `Ctrl+W` close, `Ctrl+L` address bar, `Ctrl+R` reload, `Alt+←/→` history.
- **Private start page:** a clock, greeting, private search and quick links (with add/remove).
- **No telemetry:** no analytics, no accounts, no phoning home.

## Run from source

```bash
git clone https://github.com/jaivardhanpandey66-create/lily-private-browser.git
cd lily-private-browser
npm install
npm start
```

Requires Node.js 18+ and a desktop session.

### Desktop packages

```bash
npm run dist:linux   # AppImage + deb
npm run dist:win     # NSIS installer
npm run dist:mac     # dmg + zip (must run on macOS)
```

Output goes to `release/`. macOS packages can only be produced on macOS, which is why CI does the cross-platform matrix.

### Android APK

The Android project lives in `android/` and uses Kotlin + the platform WebView.

```bash
# Requirements: JDK 17, Android SDK 34, Gradle 8.7+
gradle -p android assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

For a release APK you will need to configure a signing keystore in `android/app/build.gradle.kts`.

## How it is built

```
src/                 Electron browser (main, preload, renderer, start page, blocklist)
assets/              Logo and app icon
build/               Packaging icon resources
android/             Native Android WebView browser (Kotlin)
docs/                Landing site (GitHub Pages)
scripts/             Icon rendering
.github/workflows/   Builds all installers + APK on every push
```

Pushing a tag such as `v1.0.0` builds every platform and publishes a GitHub release with the artifacts attached.

## Honest notes

- Lily is **not** a from-scratch Chromium fork. Desktop is an Electron app running Chromium; Android uses the system WebView. That keeps the project buildable by one person, but it means engine vulnerabilities are patched by Electron/Android updates.
- The built-in blocklist is a curated list, not a full EasyList/uBlock filter engine.
- Builds are currently **unsigned**. Windows SmartScreen and macOS Gatekeeper will show warnings.
- Private mode reduces local traces; it does not hide your traffic from your network, ISP or websites you log in to.

## License

[MIT](LICENSE). Lily is an independent project and is not affiliated with Google or the Chromium project.
