# N5 Quest UI/UX code QA — web + Android (2026-12-06)

Scope: current `stage-6-android-mvp` web assets shared with Capacitor Android. Source-level review, NOT an interactive screenshot audit. The private production site and physical Android application could not be opened in the visual browser environment, so device screenshots and real-user flow checks remain outstanding.

## Findings addressed

1. **Dark mode: mixed light/dark cards (high).** Existing theme did not recolor Journey/lesson cards, Practice cards, Progress metrics/history or Review flashcards. `www/css/ui-quality.css` applies consistent dark surfaces and legible text while preserving success/wrong/lesson-state colors.
2. **Icons: empty or inconsistent backing in dark mode (medium).** Prior dark CSS inverted the entire icon IMG, including any background; removing that IMG background made icons look ungrouped. Functional icons on Home, Practice, Profile and mini-cards now sit in a distinct `.n5-icon-chip` wrapper. Only the SVG glyph changes color; chip surfaces remain styled in both themes.
3. **Small phones: cramped navigation (medium).** Five bottom tabs at 320–360px had labels as small as 9px and could cover content. Labels can wrap, targets are larger, and the content's safe-area bottom padding is increased for Android and web.
4. **Profile: edit button overlap and small inputs (medium).** Copy now leaves space for the 48px edit pencil; theme controls/dialog close buttons have 44px targets; settings icons keep their flex dimensions.
5. **Android Beta updates: leftover green treatment (low).** Native-only update panel now matches the existing Sunset Torii coral/burgundy palette, including dark mode.
6. **Keyboard accessibility (medium).** Added targeted focus-visible outlines for main cards, nav, profile and practice controls. Motion-sensitive users retain reduced-motion styling.

## Automated checks
- Existing `npm test` tests cover lessons, language, profile, updater, voice, themes and security. Added `tests/ui-quality.test.cjs` for theme tokens/contrast, icon wrapper counts, safe-area breakpoints and functional selectors.
- `www/sw.js` cache version bumped to `n5quest-v30` and precaches the new CSS. Existing cache-version regression tests updated.
- Android uses the same `www/index.html` and CSS via Capacitor, but **an actual signed APK is not produced by these code commits**.

## Manual visual QA still needed before release
1. **Web Home** at viewport widths 320, 360, 390, 768 and 1440: inspect hero text, skill icons, scrolling and no horizontal overflow.
2. **Learning path**: all 20 lesson tiles; finished, available and locked states.
3. **Practice and Quiz**: vocab, kanji, grammar, reading, listening, correct/wrong feedback and accessibility focus.
4. **Review / Exam**: flashcard buttons, timer and result screens.
5. **Profile**: pencil unobstructed, photo/cover editor dialog scrollable, language and light/dark switch.
6. **Android Beta**: keyboard open/close; screen cutouts and bottom gesture navigation; native update UI and in-app installer permission path.
7. **Persistence**: existing progress in `localStorage["n5quest"]` and account synchronization remains intact.

**Do not claim visual QA or phone-specific accessibility compliance until real screenshots/interaction tests are completed.** Do not merge into `main` or publish a Beta without passing CI and doing a hands-on smoke test. This branch does not touch Supabase, quiz scoring or any native installer Java code.
