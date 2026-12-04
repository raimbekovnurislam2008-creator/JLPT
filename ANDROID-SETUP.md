# Android preparation — N5 Quest

Stage 4 prepares the existing web app for a Capacitor Android wrapper. The web/PWA version remains the primary app; no native Android binary is included in this archive.

## Requirements
- Node.js LTS and npm
- Android Studio with an Android SDK
- Java version supported by your installed Android Gradle Plugin

## Build the Android wrapper
1. In this project folder run `npm install`.
2. Run `npx cap add android` once.
3. Run `npx cap sync android` after web changes.
4. Run `npx cap open android` and build/run from Android Studio.

`capacitor.config.json` uses the current project folder as the web directory to keep the original file structure intact. Before publishing, set a production app icon, splash screen, package signing, privacy policy and Play Console metadata. Test offline storage and speech synthesis on physical Android devices.
