# Kitsune World — Global Update / ТЗ 01

Goal: additive personalization, practical study settings and cosmetic progression; no paid gate for learning. Preserve Android signing, existing SRS IDs, XP, accounts, offline data and rollback.

## Stage 1 — personalization foundation (implemented in this branch)
- Six palettes plus original, independent light/dark settings, contrast-tested tokens. Device-local preferences, reset to defaults.
- Existing Sazanami Mincho or Gothic system font; Japanese text size controls on study surfaces. Handwritten font pending licensed schoolbook typeface.
- Pen ink, width, grid and real checking tolerance; accepted/rejected feedback remains green/red.
- Daily new-card limit when an intensive exam plan is inactive; active plan retains priority.

## Stage 2 — learning options (initial implementation)
Implemented: device-local presets, reviewed whole-word furigana, kana/romaji on lesson and dictionary words and revealed SRS cards, opt-in exact-recorded audio after revealing a single-reading card, 1–3 playback repetitions in ordinary listening and A1–A2, three playback speeds, cancellation on navigation. Exam controls remain independent. Sentence-level furigana and device verification remain pending.

Furigana/romaji on applicable content, optional auto-pronunciation respecting recorded audio availability, study presets, audio repetition/speed; no leakage of hints into exam mode. Verify accessibility and offline behavior.

## Stage 3 — Kitsune wardrobe and habitat (wardrobe implementation)
Added four original SVG costume layers, four effect layers, four motion settings, independent equipment and existing XP-based unlocks. Saved companion migration and cloud merge use existing timestamp policy. Base chibi asset remains unchanged; movement reactions do not replace facial artwork. Habitat decoration now includes twelve original vector items in four independent slots, mirrored arrangement, lamp glow, live preview, decor-only reset and draft cancellation. Existing XP unlock thresholds apply, no purchases or XP deduction. Device visual verification remains pending; placement is slot-based, not free drag-and-drop.

Original or licensed costumes, accessories, expression states, room objects and effects, preview and unlock rules; maintain existing companion state and assets. Reduced-motion support.

## Stage 4 — profile and dashboard (initial implementation)
Implemented: four earned avatar frames, five selectable titles, three banner decorations, visibility of five optional home widgets, reversible ordering of companion and daily quest cards, named dictionary collections with stable entry IDs and per-collection timestamp merge/deletion tombstones. Existing profile photo, cover and learning records untouched. Collections sync through existing account progress; concurrent changes to the same collection use last-write-wins. Reminders, alternate Android launcher icons and full free-form dashboard layout remain pending.

Avatar frames, achievement titles, banners, reversible home-widget visibility/order, optional local reminder schedule and alternate Android launcher icon feasibility. Personal word collections without changing SRS IDs.

## Stage 5 — Sakura Coins (initial implementation)
Derived reward balance: one coin per ten XP plus one-time milestones (first/5/20 lessons, 50 review cards, 3 dialogues, first daily and weekly achievement). Nine exclusive cosmetics; previous XP items remain free. Explicit purchase confirmation, inventory, deterministic merge of per-item requests, no duplicate charge, ordered pending requests and cancellation tombstones. Concurrent overspend requests wait for sufficient earned coins or cancellation; balances are recomputed, not trusted. Device-local offline state with existing account sync; no server-authoritative anti-cheat, real money or random rewards. Verify concurrent device behavior and UI before release.

Cosmetic-only earned currency; no real-money payments, no randomized paid rewards, idempotent reward ledger, validated ownership, cloud conflict policy and reset/rollback. Avoid awarding duplicate rewards on repeat taps or sync.

## Stage 6 — release gates
Unit tests, device screenshots in both modes, contrast, touch targets, layout/overflow checks, offline and migration tests, cloud conflict tests, security scan, signed APK and update manifest. Release in small reversible increments. No claimed phone verification without testing.

Current stage: core implementation complete; 352/352 tests and Android debug build succeeded at f4901a65. Additional release hardening: browser smoke workflow with isolated local-only test account, screenshots for mobile/desktop, all JavaScript syntax validation, memory-mode error guidance, separated exam/practice rate, stale cosmetic fallback. Final browser and new Android build pending. Physical-device and live cloud verification, notifications, alternate launcher icons, sentence-level furigana and free-form room/widget positioning remain pending.
