# N5 Quest — automatic Android Beta updates

This is a real **release-check + user-confirmed update flow**, not silent APK installation or Google Play In-App Updates. The app automatically checks public GitHub Releases on launch and on resume. When it finds a higher verified `android-beta-<versionCode>` release with `n5-quest-android.apk`, it displays an **Update** banner and opens the official release page in Android's browser after the user taps **Update**. Android asks the user to confirm APK installation. The app never runs a remote script or silently replaces itself.

## Why a separate N5 Quest Beta app?
Previously generated debug APKs were signed with ephemeral local/CI debug keys. The old build pipeline tried caching `~/.android/debug.keystore`, but the workflow logs showed *no signing-key file was cached*. A new APK signed with another certificate cannot replace those installations in place. To prevent loss of local progress:

- **Keep your existing N5 Quest installed** (package `com.n5quest.app`) until all its progress is safely synced.
- Signed beta releases use separate package **`com.n5quest.app.beta`**, labeled **N5 Quest Beta**, and can coexist with the old app.
- Log in with the same Supabase email to sync progress from the old/web app.
- Future N5 Quest Beta APKs keep this new package ID and **same stable private signing key**, so updating *Beta* in place preserves its local storage.

## One-time step 1: keep the private signing kit safe

Download the private signing kit provided in the current ChatGPT conversation, **`N5-Quest-Android-Signing-Kit.zip`**. Keep this archive in a safe private backup **outside the public GitHub repository**. It includes:
- `n5quest-beta-upload.jks`: the PKCS12 Android signing keystore, alias `n5quest`
- `N5_ANDROID_KEYSTORE_BASE64.txt`: base64-encoded keystore for a GitHub secret
- `N5_ANDROID_STORE_PASSWORD.txt`: strong private password
- `README-SECRET.txt`: reminder and instructions

**Never commit or upload these files to the public repository, paste the secrets into issues, or share them with other people.** If you lose this key, previously installed Beta APKs may no longer accept your future updates.

## One-time step 2: set exactly two GitHub Actions secrets

Open https://github.com/raimbekovnurislam2008-creator/JLPT/settings/secrets/actions

Under **Repository secrets**, click **New repository secret** and create:

| Name | Value to copy from your extracted private signing kit |
|---|---|
| `N5_ANDROID_KEYSTORE_BASE64` | Entire single-line text in `N5_ANDROID_KEYSTORE_BASE64.txt` |
| `N5_ANDROID_STORE_PASSWORD` | Entire line in `N5_ANDROID_STORE_PASSWORD.txt` |

The `n5quest` key alias is fixed in the CI workflow. You do not need to upload the JKS file separately to GitHub; it is reconstructed from the protected secret during the build.

GitHub Actions access to repository secrets remains under your account/org settings. This plugin does **not** configure those secrets for you.

## One-time step 3: publish the first signed Beta build

In **VS Code** open the Git repository and make sure you do not have unsaved work (`git status`). In PowerShell:

```powershell
git fetch origin
git switch stage-6-android-mvp
git pull origin stage-6-android-mvp

# First beta release, tag points to this branch:
git tag android-beta-10001
git push origin android-beta-10001
```

If `git switch` says branch doesn't exist locally, run `git switch --track origin/stage-6-android-mvp` instead. If tag 10001 already exists, use the next **unused higher** number.

Pushing the tag triggers [the signed Android Beta workflow](.github/workflows/android-beta-release.yml). It runs tests, generates a fresh native Android project, sets versionCode = tag number, changes the **beta** app ID, signs the release APK with the secret JKS, and publishes a GitHub **pre-release** with asset name `n5-quest-android.apk`.

Open https://github.com/raimbekovnurislam2008-creator/JLPT/actions and verify the **N5 Quest Android Beta release (signed APK)** workflow is green. Then open https://github.com/raimbekovnurislam2008-creator/JLPT/releases and download the beta APK. If a workflow fails, do **not** pretend the APK exists; read the error (typically missing secrets).

## Future releases — only when you intentionally ship an update

After testing and committing changes into the same Android feature branch:

```powershell
git switch stage-6-android-mvp
git pull origin stage-6-android-mvp
git tag android-beta-10002
git push origin android-beta-10002
```

Then use 10003, 10004, etc. The release process is automated once you push the version tag. The app checks for this new published version automatically when opened and when returning from the background. Tapping **Update** opens the matching GitHub Release. On that page tap `n5-quest-android.apk`, allow the trusted file download, and confirm system installation. Installed Beta progress stays in the app, **provided the app ID and keystore match**.

## Technical safeguards
- [`www/js/android-updater.js`](www/js/android-updater.js) checks only native Android package `com.n5quest.app.beta`. Other builds and web browsers do not show the beta update prompt.
- Accepts only official `android-beta-N` GitHub releases with an uploaded file named `n5-quest-android.apk`, checks the official GitHub release URL and compares the release's versionCode with `Capacitor.Plugins.App.getInfo().build`.
- Fetch timeout 10 seconds; checks throttled to roughly one hour when the app stays open; manual **Check** overrides the throttle.
- Supports RU/EN/JA; **Later** suppresses the current update until manually checked (a newer release can appear).
- Never modifies or clears `localStorage.n5quest`; Supabase remains unchanged; no background silent installation.
- Key in private GitHub Actions secrets, not client JS; artifacts are not automatically released on every code push.

## Current stage

App updater code and release automation are committed to branch `stage-6-android-mvp`. **Signed Beta release has not been published** until the two repository secrets are added and the first tag is pushed. The previous debug app APK cannot update in-place using this new signing key. This separate-package approach preserves the old installation while testing.

## Later: Google Play

For a Play Store release, use Android's official Google Play in-app updates after publishing through the Play Console; production signing and store policies must be reviewed separately.

## Beta 10003+ — install without opening GitHub

The built-in updater has now been upgraded: `www/js/android-updater.js` uses a custom native Capacitor bridge `N5QuestInstaller` from `native/android/N5QuestUpdaterPlugin.java`. It downloads the official APK from a fixed GitHub release asset URL **inside N5 Quest**, checks the release SHA-256 digest and APK package/version, and opens Android's own installer with a private-cache FileProvider. Users do **not** need to navigate to GitHub Releases.

For this to work:
- The GitHub Release asset must expose a valid `digest: sha256:<64 hex>` in the GitHub API. Updates missing digest or carrying an unexpected download URL are rejected.
- The app must be signed with the SAME Beta keystore as previous Beta releases, use `com.n5quest.app.beta`, and increment its Android `versionCode`.
- Android can ask the user once to allow installing apps from `N5 Quest Beta`. The app opens Android's settings for that permission. On returning, tap **Update** again. Android also prompts to confirm each actual APK installation.
- Because **Beta 10001 and 10002 were built before the native installer existed**, they cannot download updates internally. **One final manual update to the first build containing this feature (Beta 10003)** is necessary. Later updates from that version onward can download and start installation entirely inside N5 Quest.
- This mechanism is only for sideloaded private/public GitHub Beta distribution, **not Google Play**. `REQUEST_INSTALL_PACKAGES` is restricted for Play-distributed apps. For Google Play use Play In-App Updates instead.

Native sources are regenerated by `npx cap add android` and patched afterwards using:

```bash
npx cap sync android
node scripts/integrate-android-updater.cjs
```

This integration runs automatically in the Beta release workflow, debug CI and Windows scripts. The integration is idempotent and covered by `tests/native-updater-integration.test.cjs`. The signing secrets remain ONLY in GitHub Actions repository secrets, and APK bytes are SHA256 checked before installation.

### Publish first internal-download release

When verified CI tests and native builds are green, update `stage-6-android-mvp`, then push a new tag (not reused):

```powershell
git switch stage-6-android-mvp
git pull origin stage-6-android-mvp
git tag android-beta-10003
git push origin android-beta-10003
```

Confirm signed release is green and `n5-quest-android.apk` exists under GitHub Releases. Install Beta 10003 manually **over** signed Beta 10002; keep the same package and don't uninstall the app. For Beta 10004 and onward, users can update directly inside Profile without going to the GitHub site.

## Troubleshooting: “Update” / “Check” seems not to work (Beta 10004)

- `android-beta-10004` has been published successfully. If the installed version is **10004** and there is no released **10005**, a manual check should say **“Установлена актуальная версия · Версия 10004”**, not open an installer.
- If a **newer** release exists, the Update button downloads the signed APK inside the app. Android may require the one-time **Allow from this source** permission for N5 Quest Beta, then a second tap to install. The Android system always asks to confirm the update.
- A debug build is a separate package `com.n5quest.app`; only the signed `com.n5quest.app.beta` supports in-place Beta updates. Never uninstall an app that still holds unsynced learning progress.
- From the next signed Beta release, the app shows installed build numbers and a concrete network/checksum/install error after failed checks. These UI changes were committed to `stage-6-android-mvp`; installed applications **do not receive code changes until that next Beta APK is published**.
- If the APK appears to download but won't install, check signed app package, Android install permissions, battery/storage restrictions, and the exact status/error message before changing code.

## Private GitHub repository: Update API HTTP 404

The source repository `raimbekovnurislam2008-creator/JLPT` is **private**.
The signed APK does not contain a GitHub access token (and must never contain
one). Unauthenticated calls to both `api.github.com/repos/.../releases`
and `raw.githubusercontent.com/.../android-update-manifest.json` return
**HTTP 404**, even when a new signed Beta release exists. This is an
access-control restriction, not a missing APK or broken Supabase profile.

The updater now identifies GitHub's 404 and shows a clear localized message
instead of the confusing `Update API HTTP 404`. The **Open releases** control
opens GitHub in the browser: sign in to the repository-owner account, download
the most recent `n5-quest-android.apk`, and install it **over** the existing
signed Beta, preserving `com.n5quest.app.beta` local progress. Do **not**
uninstall the app first. Manual GitHub access is still needed; the native
background APK downloader cannot authenticate to this private repository.

To restore fully automatic in-app checking and downloads for general users,
publish *only the signed Beta APK and SHA-256-pinned update metadata* from a
separate publicly reachable update distribution endpoint, and then update the
Java native downloader's allowlist and the JS manifest validation together.
Do not expose a GitHub token in JS or the Android APK; do not make the entire
source repository public merely to work around this error. Until a verified
public distribution endpoint exists, in-app checks intentionally fall back
to the manual authenticated browser flow.

**Important:** A GitHub commit alone does not change installed APKs. Publish
the next signed `android-beta-N` tag after tests pass and install that APK
manually once. The new Beta displays this diagnostic on future 404 responses.
