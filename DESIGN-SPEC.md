# N5 Quest — Anime RPG UX/UI design specification
Version: 1.0 · Language: RU · Target: existing HTML/CSS/JS/PWA project
Design status: IMPLEMENTATION BRIEF for Codex, not a claim that these screens are already built.

> Codex: READ THIS DOCUMENT FIRST. Work in \`stage-5-anime-rpg-redesign\` or a new feature branch derived from it. NEVER push directly to \`main\`; NEVER merge a PR without user permission. Modify the real existing app; do not replace it with a new React app or static nonfunctional mockup.

## A. What exists (verified in current source)
- \`index.html\`: sections \`#page-home\`, \`#page-learn\`, \`#page-practice\`, \`#page-review\`, \`#page-progress\`, \`#page-writing\`, \`#page-lesson\`, \`#page-quiz\`.
- \`app.js\`: lesson content, quiz engine, vocabulary, kanji, grammar, reading, listening (Speech Synthesis), timer, SRS, writing board, exam results, statistics.
- Current 20 lessons: initial 8 + 12 appended in app.js. N4 and N3 are not implemented; never show these as completed.
- \`cloud-sync.js\`: Supabase email sign-up/in, password recovery, RLS-protected \`n5_user_data\` progress sync. Google OAuth intentionally disabled.
- \`styles.css\`: legacy styles. \`rpg-theme.css\`: current redesign layer. \`assets/n5-quest-hero.svg\`: vector anime mentor and Fuji artwork. \`sw.js\`: PWA asset cache.
- The real progress key is \`localStorage["n5quest"]\`. Existing progress fields include \`xp\`, \`done\`, \`attempts\`, \`correct\`, \`streak\`, \`lastDate\`, \`activity\`, \`dailyXP\`, \`dailyDate\`, \`reviewCards\`, \`examHistory\`, \`mistakes\`, \`skillStats\`, \`kanjiWriteStats\`.
- Actual simulator in current code: JLPT 25 questions / 20 minutes; NAT-TEST 30 questions / 30 minutes. Clearly label as *training simulators*, not official full exams.

## B. Design vision: immersive Anime RPG, practical learning UI
**Theme:** "The Journey to Japan / 日本語の冒険" — peaceful adventurous JRPG rather than overcrowded game HUD.
**Art direction:** original anime mentor (friendly young adult woman, dark flowing hair, sakura hair ornament, light kimono with teal trim), recognizable snow-capped Mount Fuji, sakura trees, Japanese torii, sunset mountain village. Maintain consistent character in all screens. Decorative art only; never put critical text inside images.
**Current preferred palette (do not revert to generic neon-purple):**
- Deep navy \`#101F38\` — sidebar, premium hero, deep headings.
- Indigo ocean \`#176F8B\` — secondary surfaces.
- Teal \`#15A7AC\` — primary interaction and progress.
- Coral \`#FF8679\` — warm emphasis and warning.
- Gold \`#FFCC77\` — rewards, XP/achievements.
- Mist \`#EFF6F8\` — app background, white \`#FFFFFF\` — cards.
- Primary text \`#182A43\`; muted \`#60758B\`; divider \`#DBE9EE\`.
Use semantic CSS variables and sufficient WCAG contrast. Don't apply coral to all buttons.
**Typography:** Manrope for UI, Noto Sans JP for Japanese. Hierarchy: 30–36px desktop headline, 24–30px mobile headline, 20–24px section, 15–17px card title, 14–16px body, >=12px only for metadata. Japanese learning words 30–52px.
**Shapes:** cards radius 20–24px, controls 12–14px, large mentor hero 26–30px; soft diffused shadows, subtle outlines.
**Motion:** subtle petal float, progress fill, XP gained toast, correct answer microinteraction (150–250ms); respect \`prefers-reduced-motion\`.
**Iconography:** consistent vector icons. Avoid emoji as the sole functional affordance. Emoji okay in decorative rewards.
**Accessibility:** visible keyboard focus, semantic buttons, labels, aria-live for answer feedback, minimum ~44x44px touch targets, usable zoom, readable contrast; no layout shift on feedback.
**Localization:** RU, EN, 日本語; no hard-coded Russian added without translations.

## C. Navigation & responsive framework (all screens)
### Desktop >= 1100px
- Left fixed side panel 240–260px: logo and quest subtitle, Home, Learning Path, Practice, Review, Kanji Writing, Progress, active section. At bottom profile level & cloud status indicator.
- Top bar: localizable welcome and current page title, XP, streak, language picker, account menu.
- Content max width ~1320px, comfortable 24–48px gutters. Cards in 2–4 columns based on screen.
- Footer unobtrusive.
### Tablet 681–1099px
- Collapsed sidebar icons (with tooltip/accessible label), responsive grids; avoid clipped text.
### Mobile 320–680px
- Top bar greeting + XP/streak chips; primary viewport for content.
- Sticky/fixed bottom five-tab navigation: Home, Learn, Practice, Review, Progress. Writing via Practice. Respect safe areas.
- Single-column long reading flows, two-column compact quick actions where possible; controls >=44px.
- Login dialog fits viewport, keyboard resize and scroll.
### Shared behavior
- Preserve all existing \`go(page)\`, \`startQuiz(type)\`, \`startMockExam(type)\`, \`openLesson(id)\` handlers.
- Every navigation item must really work. On entering quiz/lesson screens, show appropriate return path, not just selected tab.
- Dynamic counts from \`state\`, never fake XP, streak, avatar status, exam results.
- Loading, empty, error and offline states for data-dependent sections.

## D. Screen-by-screen specifications
### D01 — HOME / \`#page-home\`
**Goal:** make learner immediately know what to do next.
**Desktop:** two-part hero: left greeting, "Chapter 1 · N5 Adventure", progress text & large "Continue learning" CTA; right original anime mentor with Mount Fuji and village. Below: three compact status cards (XP/level, streak, daily goal). Then learning journey card with current lessons count and completion bar, review-due badge, four quick practice tiles.
**Mobile:** mentor/Fuji background with left-to-right dark overlay for readable text, CTA fully visible; cards stack, quick actions 2 columns, no text overlay on face.
**Data:** \`#xp\`, \`#streak\`, \`#goalDone\`, \`#homeProgress\`, \`#lessonCount\`, \`#reviewDueBadge\` populated by existing functions.
**Interactions:** continue => \`go('learn')\`; quick vocab/kanji/grammar/mixed => \`startQuiz(...)\`.
**States:** new learner (0 lessons) welcomes; in-progress shows exact progress; all 20 done celebrates without fake N4 content.

### D02 — LEARNING PATH / \`#page-learn\`
**Goal:** transparent course sequence, unlocks, and next lesson.
**Desktop:** chapter header "Journey map" with stylized route (Fuji foot / Sakura village / City), then 20 lesson cards grouped visually by chapters, 2-column optional vertical path.
**Mobile:** single vertical chapter journey, nodes/connectors and clear big Continue action.
**Each lesson:** number, icon/kanji, localized title/subtitle, real completion state (done/current/locked). Locked explanation "Complete previous lesson first"; no broken click.
**Data:** \`#lessonList\`, \`state.done\`; preserve lesson IDs and unlocking logic. \`#levelSelect\`: N5 active; N4/N3 "coming later" only.
**Interactions:** \`openLesson(id)\` for unlocked; no drag-and-drop critical functionality.
**Empty:** show safe state if no lesson data.

### D03 — LESSON DETAIL / \`#page-lesson\`
**Goal:** one focused learning session.
**Desktop:** narrow readable center 760–900px; header lesson title, number, breadcrumb/back; then vocabulary table/cards, Japanese typography and listening button; grammar explanation with highlighted example; bottom "Start lesson quiz".
**Mobile:** one vocabulary item per row/card, Japanese text prominent, native controls; sticky optional "Continue" above bottom nav only if it doesn't obstruct.
**Data:** existing \`#lessonContent\` filled by \`openLesson(id)\`; never change word lists, example markup, \`speak()\`, quiz entry point.
**Interactions:** audio repeat, visible focus, proceed to \`startLessonQuiz\`.
**States:** long words wrap, offline speech unavailable message.

### D04 — PRACTICE HUB / \`#page-practice\`
**Goal:** choose a skill quickly.
**Desktop:** 2–3-column cards arranged by skill group: Vocabulary, Kanji, Grammar, Reading, Listening, Handwriting, Mixed mini-test, JLPT mock, NAT mock; Grammar Library below.
**Mobile:** two wide skills per row or one if text long, with conspicuous start buttons; exam cards full-width.
**Art:** each skill has an original limited accent & themed graphic; mentor tiny encouraging portrait in a banner, no distracting moving animation during exam.
**Data/actions:** existing \`startQuiz('vocab'|'kanji'|'grammar'|'reading'|'listening'|'mixed')\`, \`go('writing')\`, \`startMockExam('jlpt'|'nat')\`, \`#grammarGuide\`.
**States:** exam disclaimer visible, no claims of official exam.

### D05 — VOCABULARY QUIZ / \`#page-quiz\`, mode \`vocab\`
**Goal:** focused recognition of Japanese word meaning.
**Layout:** progress "3 of 10", Japanese prompt in big font, 2/4 answer option cards, explanation area after answer, next button.
**Correct:** teal fill/icon + explanatory feedback. **Wrong:** coral border + correct answer and explanation, never indicate by color alone.
**Interactions:** reuse current \`renderQuestion\`, \`answer\`, \`nextQuestion\`. Avoid double-answer and double-XP.
**Mobile:** answer options large (min 54px), keyboard-friendly.

### D06 — KANJI QUIZ / \`#page-quiz\`, mode \`kanji\`
Same test shell as D05, but prompt kanji >=50px, reading/meaning legible, responsive Japanese font rendering, optional stroke practice link to D09. Never replace scoring logic.

### D07 — GRAMMAR QUIZ / \`#page-quiz\`, mode \`grammar\`
Use sentence card with emphasized particles, 1-column answers, optional example/explanation shown after choice. Consider Japanese line height 1.8. Controls identical to other quizzes.

### D08 — READING PRACTICE / \`#page-quiz\`, mode \`reading\`
**Desktop:** Japanese reading passage as prominent paper-like card on left; question+options to the right if width >=1050, otherwise stacked.
**Mobile:** passage first, natural reading without horizontal scrolling, question second, answer cards third.
Existing translations/explanations preserved; if translation shown immediately may spoil answer, visually separate or disclose only when allowed by current quiz flow. Do not silently change question content.

### D09 — LISTENING PRACTICE / \`#page-quiz\`, mode \`listening\`
**Layout:** primary large "Play Japanese" button, repeat, current speech rate \`#voiceRate\`, collapsible transcript, options, explanation.
**Mobile:** player touches >=48px, audio button above choices, no autoplay (especially browser restrictions).
**Accessibility:** clear indication when Japanese speech synthesis voice isn't available; preserve \`speak()\`, \`setVoiceRate()\`, \`toggleListeningScript()\`.
**Content truthfulness:** browser Speech Synthesis, not native studio-recorded speech.

### D10 — KANJI HANDWRITING / \`#page-writing\`
**Desktop:** kanji preview and reading above 480x480 writing canvas; controls nearby: previous/next, erase, undo stroke, show model, "I wrote it correctly".
**Mobile:** canvas width 100%, square aspect ratio, touch-action none ONLY on drawing canvas; action buttons 2 columns.
**Data/IDs:** preserve \`#writingCanvas\`, \`#kanjiModel\`, \`#writingKanji\`, \`#writingReading\`, \`#writingMeaning\`, \`#writingFeedback\` and \`state.kanjiWriteStats\`.
**Truthfulness:** self-assessment only, NO automatic handwriting/stroke recognition claim.
**States:** active drawing, undone, blank canvas, self-marked complete.

### D11 — SPACED REPETITION / \`#page-review\`
**Overview:** visible cards due today (\`#reviewDue\`), intro and "Start review" CTA.
**In session:** large two-sided flashcard, current index, "Show meaning", then 4 graded controls (Again, Hard, Good, Easy), clearly visually differentiated.
**Mobile:** center flashcard + two-by-two action controls. Avoid revealing translation before tap.
**Data:** preserve SRS algorithm and \`state.reviewCards\`, \`#reviewSession\`; never reset existing intervals during styling.
**States:** no due cards => encouraging empty state + link to new lesson; completion => reviewed count and XP from real state.

### D12 — TIMED EXAMS / \`#page-quiz\` mock mode \`jlpt\` / \`nat\`
**Before:** separate JLPT and NAT cards on Practice; show exact current *training* configurations (JLPT 25/20m; NAT 30/30m), instructions and start.
**During:** calm exam layout with top timer and section progress, no unnecessary fireworks/animation, Japanese text readability, answer controls.
**At time-out:** keep existing auto-finish logic. Keep actual question balance and timer unchanged unless explicitly commissioned.
**Result:** overall correct/total, per-section breakdown, explanations, mistakes, and invitation to review weak topics.
**Mobile:** timer remains readable, use no tiny controls, no obscuring bottom nav.
**Truthfulness:** these are *not* official full JLPT/NAT papers.

### D13 — PROGRESS & STATS / \`#page-progress\`
**Goal:** useful actionable feedback, not decorative fake charts.
**Desktop:** 4 KPI cards XP, lessons completed, accuracy, streak; history of exams; weak topic diagnostics with retake actions; recent activity.
**Mobile:** KPI 2x2, sections stacked, readable dates/scores.
**Data:** \`#totalXP\`, \`#doneLessons\`, \`#accuracy\`, \`#streakBig\`, \`#weakTopics\`, \`#examHistory\`, \`#activityList\`.
**Reset:** keep explicit confirmation before \`resetProgress()\`, visually distinguish destructive action; don't erase cloud data accidentally.
**Future (NOT yet current implementation):** 12-month contribution calendar, exam-date planner, advanced charts. Build only after adding real data logic; label future in design as planned.

### D14 — AUTH & CLOUD SYNC / \`cloud-sync.js\` injected elements
**On app:** compact cloud-status strip between topbar and content: verified email if signed in, cloud sync timestamp/state, action "Sign in / Sign up" or "Sign out".
**Modal:** elegant readable tabs/flows for sign-in, sign-up, forgot-password, new-password after recovery; single column, labels not placeholders, accessible focus, visible errors.
**Mobile:** viewport-fit dialog with scroll and keyboard safe area, password manager autocomplete; no popup clipping.
**Localization:** RU/EN/JA all strings. Never expose keys beyond publishable key, don't enable Google OAuth.
**Data/IDs:** \`#cloudStatus\`, \`#cloudLoginBtn\`, \`#cloudAccount\`, \`#cloudLogoutBtn\`; keep Supabase client and \`n5_user_data\` logic.
**Errors:** explain offline state and unconfirmed-email state without claiming cloud sync succeeded.

### D15 — SHARED FEEDBACK / OVERLAYS
Define consistent global UI for: loading/skeleton, correct/wrong answer, offline/Speech Synthesis unsupported, achievement or level-up toast, confirmation before resetting, empty lists, sync failed but locally saved. No fake values.
Common button types: primary, secondary, destructive, text, disabled, loading, keyboard focus. Dialog always escapable unless destructive action safely handled.
No required network-dependent artwork except assets shipped with app.

### D16 — FUTURE SETTINGS / STUDY PLAN (currently NOT in index.html)
This is design-only until data structures/feature logic exist.
Proposed features: daily XP goal, JLPT target date, reminder preferences, language, accessibility controls, theme, export/import JSON, logout. Do NOT promise settings are working or add empty buttons.
Settings can be a future page with real implementation in a later separately tested task.

## E. Asset checklist
- Main hero: anime mentor + true recognizable Fuji, sakura, torii, mountain town. Use current local \`assets/n5-quest-hero.svg\` as fallback; upgrade with consistent original commissioned PNG/WebP when supplied.
- Optional cutout mentor asset for lesson/help panels; avoid random unrelated characters or copyright anime franchises.
- Smaller landscape/chapter banners should be light-weight and share palette, not more than ~100–200 KB each if possible.
- Use relative local URLs and add new assets to \`sw.js\` precache; bump cache version. Ensure PWA offline mode.
- Keep Fuji/mentor visible on desktop AND mobile, but never cover headings or CTA; use object-fit/position and dark overlay.
- Add alt text for informative images; empty alt for decorative images.

## F. Implement as a staged set of real code changes
**Pass 1 / foundations:** audit all current DOM IDs, JS handlers, localized text, auth integration. Establish final tokens in \`rpg-theme.css\`, remove conflicting older override effects systematically, keep existing behavior and CSS selectors.
**Pass 2 / nav + home:** desktop shell, mobile bottom navigation, Fuji mentor hero, dashboard cards; test navigation.
**Pass 3 / learning:** Learning Path, lesson details, grammar library and handwriting.
**Pass 4 / practice:** practice hub, vocab/kanji/grammar/reading/listening answer states.
**Pass 5 / exams/review:** timer, results/weak topics, flashcards.
**Pass 6 / progress/auth:** statistics, account UI, responsive and accessibility polishing; update README and cache.
After each pass run syntax checks and smoke-test key interactions, then commit with descriptive message to feature branch. Avoid changing unrelated logic or Supabase schema for a design task.

## G. Acceptance criteria (must demonstrate, not assume)
1. At 360, 390, 768, 1024 and 1440 CSS-pixel widths: no horizontal overflow or hidden primary CTA.
2. Navigation works from every main screen; desktop links and mobile tabs show correct active state.
3. Home dynamic XP, daily target, streak and number of lessons match \`state\`.
4. Lesson unlock sequence still correct for all 20 lessons.
5. Vocabulary, kanji, grammar, reading, listening and mixed quizzes still answer and explain properly.
6. JLPT/NAT quiz timer works and results enter history; cannot award duplicate XP by double click.
7. Review schedule and handwriting drawing work with touch/mouse.
8. RU, EN, JA text fits; no missing labels after language switch.
9. Email registration/login/logout/recovery forms render and Supabase status shows appropriately; real auth only claimed tested if an actual test account was used.
10. LocalStorage \`n5quest\` retains progress; account isolation + Supabase sync behavior retained; never clear site data for styling test.
11. PWA assets including Fuji art load offline after first successful cache.
12. Confirm focus-visible, reduced-motion, contrast, large tap zones and screen reader labels.
13. No direct change to \`main\`, no merge of existing PR without explicit permission.
14. Provide code diff, changed-file list and truthful test results.

## H. Instructions to Codex in VS Code
Read \`DESIGN-SPEC.md\`, \`index.html\`, \`app.js\`, \`styles.css\`, \`rpg-theme.css\`, \`cloud-sync.js\`, \`sw.js\`, \`README.md\`. Build the actual redesign **inside this existing app**, screen by screen following D01–D16. Prioritize readability/working navigation over effects. Do not generate static mockups as the sole deliverable. Keep all current IDs and callbacks or update both markup and JS consistently. Report anything not implemented or not truly tested. Maintain \`main\` protection and protect progress.
