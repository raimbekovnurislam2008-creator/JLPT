# N5 Quest — Android MVP (Capacitor)

This is the **first installable Android prototype**, built from the EXISTING N5 Quest `www/` app. No rewrite into Kotlin/React Native and no change to Supabase database.

## Option A: Download a debug APK from GitHub Actions (Android Studio not required)

1. Open **GitHub → JLPT → Actions → "N5 Quest Android debug APK"**.
2. Select the newest successful build for branch `stage-6-android-mvp`, if available.
3. Open that workflow run, scroll to **Artifacts**.
4. Download `N5-Quest-Android-Debug` and extract `app-debug.apk`.
5. Transfer APK to your Android phone, allow installation from that source if you trust this build, and install it.

This is a **test APK**, not a Play Store release. If no successful workflow exists yet, follow the workflow logs instead of assuming a successful build. Downloadable artifacts depend on GitHub Actions permissions and a successful build.

## Option B: Windows + VS Code + Android Studio

Prerequisites:
- Node.js LTS (includes npm): https://nodejs.org/en/download
- Android Studio: https://developer.android.com/studio
- The Java SDK bundled with a compatible Android Studio, or JDK 21 (current Capacitor 7 project).
- Android SDK Platform 35 and Android SDK Platform-Tools installed using **Android Studio → More Actions → SDK Manager**.

In VS Code, open the root folder of N5 Quest (where `package.json`, `capacitor.config.json`, `www/` exist). In **Terminal → New Terminal**, run:

```powershell
node -v
npm -v
npm run android:prepare
```

The script installs dependencies, generates `android/` once via `npx cap add android`, and copies the website/plugins using `npx cap sync android`.

Then:

```powershell
npm run android:open
```

Android Studio will open the generated Android project. Choose an emulator in the Device Manager or connect a phone with USB debugging, then press ▶ Run. If `npx cap open android` cannot detect your installation, manually open the `android` folder from Android Studio via **File → Open**. The earlier error "Unable to launch Android Studio" means Android Studio is missing or its path is not recognized, not that Capacitor sync failed.

To make a debug APK on Windows, once Android Studio has installed and configured the SDK:

```powershell
npm run android:apk
```

The local result is `android/app/build/outputs/apk/debug/app-debug.apk`.

## Iterating on code

Edit `www/` files, then run:

```powershell
npm run android:sync
```

Return to Android Studio and Run again. The `android` folder is generated native code, not a replacement for `www/` and not the main place to edit learning UI. If an old web design persists, verify `npx cap sync android` was run and rebuild the app (do not clear app data unless you exported your local progress).

For a browser preview without Android Studio:

```powershell
python -m http.server 8000 --directory www
```

Then open http://localhost:8000 (this is the web preview, not an Android emulator).

## What is already integrated
- **Anime Kyoto** visuals, icons, and local resources are packaged from `www/`.
- Existing 20 lessons, test modes, XP/streak, revision cards and kanji handwriting remain unchanged.
- Android-safe spacing around screen edges; `www/js/android-bridge.js` handles Android hardware Back (dialog → previous lesson/practice page → Home → minimize).
- Android WebView skips/unregisters PWA Service Workers to protect Capacitor's native JS bridge; desktop browser PWA behavior is retained.
- `@capacitor/app` native plugin provides the back button integration.
- App ID: `com.n5quest.app`. Display name: `N5 Quest`.
- Existing Supabase email/password code and `n5quest` progress format are preserved; Google OAuth remains disabled.

## Important limitations before public release
- **A fresh Android install has its own localStorage** (`https://localhost` inside Capacitor), so browser XP does NOT automatically appear on the phone. Log in to the **same Supabase email account** and test the real cloud sync. Never clear your existing browser's localStorage as a migration method.
- Existing email login may work in WebView with internet, but confirmation and password-reset links currently open outside the installed app. Android uses the configured Supabase Site URL until verified deep links are implemented. Configure a public HTTPS Site URL and proper redirects before testing email confirmation/recovery, and **do not use `https://localhost` as an email callback**.
- Supabase JS currently loads from an external CDN. **Lessons and local progress can still run offline**, but login/cloud sync require internet and the login script may be unavailable offline. A later step should vendor/pin the client library for robust first-launch/offline behavior.
- Speech Synthesis on Android depends on the device's installed voices; Japanese audio might require a Japanese TTS voice.
- Android SDK / Play Store requirements change: keep Capacitor and targetSDK updated before release. This initial project retains existing **Capacitor 7** to avoid an untested major migration; production should migrate to a supported version.
- GitHub Actions builds in a clean Linux runner and uploads a debug APK, but it does NOT replace device QA, code signing for release, Play Console setup, privacy policy, or testing on an actual phone.

## QA checklist
1. App launches without errors and visually renders anime mentor, Mount Fuji, and navigation on a phone.
2. Home / Lessons / Practice / Review / Progress navigation works.
3. Android Back: close auth dialog, leave quiz/lesson without a crash, minimize from Home.
4. Complete one lesson and restart app: XP remains saved.
5. Run vocab, kanji, grammar, reading, listening, and exam simulation. Timer and results work.
6. Draw kanji using touch, then switch tabs.
7. Log in via email and compare cloud progress on web & phone, **only after configured redirects are verified**.
8. Test offline lesson browsing + online sync, keyboard/dialog overlays, long Japanese text, portrait screen.

No commits are allowed to `main` and no PR can be merged without user permission.

## Signed Android Beta automatic update checks

See **[ANDROID-UPDATES.md](ANDROID-UPDATES.md)** for a simple, complete Russian-friendly process to register a private signing key and publish signed versions via `android-beta-10001`, `android-beta-10002`, etc. A separate app `com.n5quest.app.beta` avoids deleting previously installed debug builds, which have incompatible ephemeral signing certificates. Once installed, Beta checks GitHub Releases automatically and shows an Update button. No silent installs; Android system confirmation is required. **A release is not available until repository secrets are configured and a release tag has built successfully.** Never commit or share the signing kit.

## Stage 6 Profile & Settings layout

The profile is now a dedicated responsive `#page-profile` page accessible on both desktop and mobile. The Android mobile bottom navigation has five destinations: Home, Learn, Practice, Review, **Profile**. Statistics remains accessible through Profile → My statistics and on desktop via the sidebar.

The Profile includes:
- current XP, streak and completed lesson count sourced from existing app state (no fake values);
- existing Supabase email login / logout and sync status, moved from the prominent app header into `#profileCloudHost`;
- the **existing** RU/EN/JA language select with unchanged id `language`, moved into Profile;
- a link to full Progress statistics and kanji handwriting;
- Android Beta update check / download UI, moved into `#profileUpdateHost` (web app shows a short offline/in-browser explanation);
- the existing destructive progress reset button and its confirmation dialog.

Changes don't alter the storage key `n5quest`, RLS, cloud sync merge logic, or the lesson engine. The UI is styled in `www/css/android-native.css` but also works in browsers. Regression tests: `npm test`.

To publish this new UI to users who installed signed Beta 10001, after reviewing the changes push **the next unused tag** `android-beta-10002` from the `stage-6-android-mvp` branch. See [ANDROID-UPDATES.md](ANDROID-UPDATES.md). Beta's update checker then prompts the user on the Profile page to open the new release APK.
