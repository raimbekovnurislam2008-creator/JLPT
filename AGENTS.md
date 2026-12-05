# N5 Quest — Codex project instructions

This is the EXISTING N5 Quest HTML/CSS/JavaScript/PWA project for JLPT N5 and NAT-TEST 5Q. Do not recreate it in another framework.

**Before making UI changes, read [DESIGN-SPEC.md](./DESIGN-SPEC.md) in full.** It is the approved screen-by-screen Anime RPG UX/UI brief (D01–D16), responsive design requirements, asset rules, and acceptance criteria.

## Non-negotiable rules
- Stay on `stage-5-anime-rpg-redesign` or a new feature branch based on it. Never commit to `main` or merge PRs without user approval.
- Preserve 20 lessons, current lesson unlocking, all quiz modes, review/SRS, handwriting canvas, examination results, XP, history, RU/EN/JA translations, PWA.
- Keep the existing `localStorage` key `n5quest` and current persisted progress. Don't reset, rename or migrate it casually.
- Preserve Supabase `n5_user_data`, RLS, email/password login, account separation, recovery, and current offline progress behavior. No `service_role` client key. Google OAuth remains disabled.
- Work incrementally in `www/index.html`, `www/css/rpg-theme.css`, and supporting files, preserving functional IDs and handlers from `www/js/app.js`.
- Desired art: original anime girl mentor, recognizable snow-capped Mount Fuji, sakura, torii, Japanese town. Current local fallback `www/assets/n5-quest-hero.svg`. Keep assets local and PWA-cached.
- Current mock exam modes (25 questions/20 minutes JLPT; 30 questions/30 minutes NAT) are training simulations, not full official exams.
- Verify code and behavior. Do not call something browser-tested if you haven't actually tested it.
- Explain changes and next steps in simple Russian.

## Workflow
1. Read `DESIGN-SPEC.md` and inspect code/data dependencies.
2. Implement one screen/group at a time; commit to the feature branch after checks.
3. Test desktop and mobile layouts, lesson/quiz flow, cloud-auth panel, and progress preservation.
4. Update README and Service Worker asset cache for any new resources.

## Android / Stage 6
- In `stage-6-android-mvp` read [ANDROID-README.md](./ANDROID-README.md) before changing Capacitor, SDK, native back navigation or cloud-auth callbacks.
- Android web assets live under `www/`; native `android/` is generated with `npm run android:prepare` when absent. Never replace the web app or clear `n5quest` saved progress.
- The debug APK workflow is in `.github/workflows/android-debug.yml`. Never claim an APK exists unless a successful build artifact is verified.
- Google OAuth remains off, and Supabase email confirmation/password recovery deep links are not yet configured for Android.

## Signed Android Beta update handling
- Read [ANDROID-UPDATES.md](ANDROID-UPDATES.md) before touching the updater or release workflows. Never reveal, print, store in GitHub source, or accidentally track a signing private key.
- Beta uses package `com.n5quest.app.beta` intentionally separate from old debug `com.n5quest.app`, as old APKs have ephemeral signing keys. Preserve `n5quest` data and require user to verify Supabase sync before removing old app.
- New Beta releases must use stable key secrets `N5_ANDROID_KEYSTORE_BASE64` and `N5_ANDROID_STORE_PASSWORD` and strictly increasing numeric tags `android-beta-N`. The release workflow is triggered by pushing the tag, not by every development push.
- The automatic client release check is not a silent installer. Android requires confirmation.
