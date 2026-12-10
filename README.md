# N5 Quest

Учебное веб-приложение для подготовки к JLPT N5 и NAT-TEST 5Q. Проект остаётся статическим веб-приложением без сборщика и серверной части.

## Запуск

1. Распакуйте ZIP-архив.
2. Откройте `www/index.html` в современном браузере.
3. Для PWA и Service Worker используйте локальный сервер из папки проекта:
   - `python -m http.server 8000 --directory www`
   - откройте `python -m http.server 8000 --directory www`

Основная логика работает в браузере. Google Fonts загружаются из интернета. Озвучивание использует встроенный Speech Synthesis браузера и доступные в системе японские голоса.

## Stage 1 — реализовано

- Сохранены исходные 8 уроков, навигация, дизайн, RU/EN/JA-переключатель, XP, ежедневная цель, серия, статистика и LocalStorage.
- Добавлен расширенный дополнительный словарь: 40 слов N5.
- Добавлен дополнительный набор из 40 кандзи с чтениями и значениями.
- Добавлены 15 грамматических примеров с переводами и пояснениями в отдельной библиотеке.
- Расширены упражнения по словарю, кандзи и грамматике.
- Добавлены 5 упражнений на чтение (読解) с короткими текстами, вопросами, переводом и объяснением.
- Добавлены 5 упражнений на аудирование (聴解). Японские реплики озвучиваются через Speech Synthesis; фактическая доступность и качество японского голоса зависят от браузера и ОС.
- Добавлен пробный экзамен: 20 случайно выбранных заданий и лимит 15 минут, с автоматическим завершением по истечении времени.
- Обновлена версия кэша Service Worker.


## Stage 2 — интервальное повторение

- Добавлен отдельный раздел «Повторение» с карточками слов из 8 уроков и дополнительного словаря N5.
- За сессию добавляется до 10 новых карточек, а также все слова, срок повторения которых наступил.
- Для каждой карточки доступны оценки «Не помню», «Трудно», «Хорошо» и «Легко».
- Расписание хранится локально в `n5quest` вместе с существующим прогрессом: повтор через 10 минут, 1, 3 или 7 дней с дальнейшей адаптацией интервала.
- За повторение начисляется XP; существующие данные прогресса не сбрасываются.
- Добавлены переводы интерфейса раздела повторения на русский, английский и японский.
- Обновлён кэш Service Worker до `n5quest-v3`.

## Структура

- `www/index.html` — страницы приложения.
- `www/css/styles.css` — адаптивный интерфейс и новые компоненты Stage 1.
- `www/js/app.js` — контент N5, тесты, чтение, аудирование, таймер, прогресс.
- `www/manifest.webmanifest` — PWA manifest.
- `www/sw.js` — кэширование статических файлов.

## Ограничения текущей версии

- Аудио синтезируется устройством пользователя, это не записи носителей.
- Пробный экзамен — учебный тренажёр, а не официальный симулятор JLPT/NAT-TEST. Структура и тайминг официальных экзаменов могут отличаться.
- Расширенный словарь и кандзи — дополнительный учебный набор, а не заявление о полном официальном списке N5.
- N4 и N3 пока не реализованы.
- Интервальное повторение работает локально на одном браузере и устройстве; синхронизации между устройствами нет.
- Прогресс хранится локально в браузере и не синхронизируется между устройствами.


## Stage 3 — расширение курса и диагностика экзамена

- Добавлено 12 тематических уроков (уроки 9–20) и 120 новых слов: покупки, транспорт, повседневные действия, календарь, погода, ресторан, здоровье, город, общение, описания, школа и частотные выражения.
- Добавлено 30 дополнительных кандзи с чтениями и значениями.
- Добавлено 10 грамматических конструкций с объяснениями и примерами.
- Добавлено 5 текстов для чтения и 5 диалогов для аудирования; озвучивание остаётся на базе японского Speech Synthesis браузера.
- Расширены тренировочные банки слов, кандзи и грамматики.
- Пробный экзамен теперь содержит 25 заданий: 8 словарь, 5 кандзи, 5 грамматика, 4 чтение, 3 аудирование; лимит 20 минут.
- После экзамена показывается результат по разделам и список ошибок с правильными ответами и объяснениями. Сохраняется история последних 10 экзаменов и до 50 последних ошибок.
- Исправлена последовательность открытия уроков для уроков с ID, отличающимися от индекса списка.
- Сохранены прежний ключ LocalStorage `n5quest`, XP, прогресс, история и карточки повторения. Новые поля добавляются без сброса старых данных.
- Обновлён Service Worker cache до `n5quest-v4`.

## Проверки Stage 3

- Синтаксис JavaScript проверяется через `node --check www/js/app.js`.
- Архив содержит те же файлы статического приложения; сборщик и серверная часть не требуются.
- Материалы — авторский учебный набор для тренировки, не официальный полный перечень JLPT/NAT-TEST.


## Stage 4 additions
- RU / EN / JA localization for the expanded lesson titles, descriptions, core explanations, vocabulary meanings and new practice controls. Some legacy explanatory copy and the full reading/audio script translations remain partial; Japanese source texts are preserved.
- Kanji handwriting board with pointer/touch drawing, clear, undo, model overlay and local practice tracking. It is a self-check tool and does not perform stroke-order recognition.
- Separate JLPT N5 and NAT-TEST 5Q practice simulations (25 / 30 questions) with different time limits and section-level results. These are original practice sets, not official exam papers.
- Expanded listening dialogues, replay, adjustable speech rate and optional script reveal. Audio uses the device/browser Japanese speech synthesis voice, not recorded native speakers.
- Weak-topic dashboard based on the user's answer history, plus quick links to practise low-accuracy areas.
- Capacitor configuration and Android setup guide. This prepares a wrapper; it does not include a built APK or generated native Android project.
- Existing LocalStorage key `n5quest` is retained so Stage 1–3 progress remains available on the same browser origin. Service worker cache updated to `n5quest-v5`.


## Stage 5 — Email + password account (development branch)

- Account dialog in `www/js/cloud-sync.js` supports email sign-up, sign-in, password-reset email, sign-out, and RU/EN/JA labels.
- If email confirmation is enabled in Supabase, the user must confirm their address before sign-in. Configure Auth URL redirects for the deployed origin and local testing origin.
- No Google OAuth was enabled; no `service_role` key is used in frontend code.
- LocalStorage key `n5quest` remains unchanged. Offline progress is kept locally and cloud sync is attempted only for authenticated users.
- Supabase `public.n5_user_data` has RLS owner policies and SELECT/INSERT/UPDATE grants for authenticated users; anonymous access is revoked.
- Run the app with `python -m http.server 8000 --directory www`, then test registration using an email you control. Do not use `file://` for email redirects or PWA.
- Full end-to-end sign-up and confirmation flow requires a real confirmation email and an authorized test account; code-only checks do not establish this.
- Security note: a single browser origin currently has a single local `n5quest` profile. Avoid switching different people’s accounts on a shared browser until local progress is namespaced per account.

### Stage 5 email authentication notes
- Password recovery includes a form for setting a new password after the recovery link returns to the app.
- Signed-in accounts on the same browser are isolated using `n5quest-active-user` and per-user snapshots (`n5quest-user-<user-id>`); the active profile stays at the original `n5quest` key for backwards compatibility.
- The first account to sign in adopts existing anonymous local progress. For real email confirmation and recovery links, add your site origin to Supabase Auth URL Configuration.
- Verification completed: JavaScript syntax compilation and Supabase security advisor; full browser/auth email flow has not been exercised.


## Stage 5 — Anime RPG web + mobile redesign (branch `stage-5-anime-rpg-redesign`)

- Introduced `www/css/rpg-theme.css` as a separate design-system layer. The original `www/css/styles.css` remains intact, so existing lesson, quiz, review, writing, and stats styles remain available.
- New restrained **indigo / turquoise / coral** palette, scenic Japanese hero, updated sidebar, cards, practice and progress layouts.
- Added a five-item touch-friendly bottom navigation for phones (home, learn, practice, review, progress). Other tools such as handwriting are still accessible inside Practice.
- Reused all existing element IDs and JavaScript page names: no learning logic was rewritten, LocalStorage `n5quest` persists, and email/Supabase cloud sync integration remains untouched.
- Service worker cache was bumped to `n5quest-v12` and includes the theme, local WebP mentor artwork, and SVG fallback for offline use.
- Web preview: run `python -m http.server 8000 --directory www` and browse `http://localhost:8000/`. An existing PWA tab may need to close and reopen before the new service worker activates.
- QA checklist: desktop and mobile widths (320, 360, 390, 768, 1024, 1440), navigation across pages, quiz answer flow, lesson completion, canvas handwriting, email auth dialog and cloud sync, reduced-motion preference.
- Automated source consistency checks are possible, but runtime tests in a browser with real accounts are still required before merging or deployment.

- [D01–D16 design specification](DESIGN-SPEC.md). Settings and the study plan (D16) are design-only. JLPT and NAT-TEST remain training simulations (25 questions / 20 minutes and 30 questions / 30 minutes).

### Anime Kyoto

The app loads `www/css/theme-kyoto-garden.css` and then `www/css/theme-anime-kyoto.css`. Screen artwork, icons, and badges are local and included in the PWA cache. The [art map](docs/ANIME-ASSET-MAP.md) covers placement. [Asset preview](www/preview.html) shows the full icon set and button artwork.


## Stage 6 — Android MVP (feature branch)

Android development is tracked in `stage-6-android-mvp`. See [ANDROID-README.md](ANDROID-README.md) for beginner-friendly Windows setup, APK builds and known limitations.

- `npm run android:prepare`: install dependencies, generate native `android/` and sync existing `www/` web assets.
- `npm run android:open`: open the native project in Android Studio (must be installed).
- `npm run android:apk`: build `app-debug.apk` with a configured Android SDK + JDK 21.
- [GitHub Actions Android debug APK](.github/workflows/android-debug.yml): automated debug build from this branch; artifacts available only if the workflow succeeds.
- Hardware back button, Android-only safe-area CSS, PWA service worker suppression in native WebView, and Supabase redirect safety are included.
- Android `https://localhost` storage is separate from browser localhost; use the same signed-in Supabase account to transfer progress. Existing `main` is unchanged.

## Stage 6 — Signed Android Beta updates

- [ANDROID-UPDATES.md](ANDROID-UPDATES.md) covers the one-time private signing secret configuration and the tagged-release process. APK update checking happens in `www/js/android-updater.js`.
- Only app ID `com.n5quest.app.beta` sees update prompts. The earlier debug package `com.n5quest.app` remains installed separately.
- Public GitHub releases must include the signed `n5-quest-android.apk` asset; users confirm installation through Android's installer.
- Source validation: `npm test` (includes `tests/android-updater.test.cjs`).
- Do not publish a release without a fixed signing key, successful regression tests, and a tested APK. No Android app data is intentionally cleared.

## Anime Sakura RPG responsive redesign — mobile and website

The chosen image mockups have been translated into the **actual existing N5 Quest frontend** rather than a static screenshot. The implementation is shared across Capacitor Android and the web PWA, with no copy of mockup sample data.

- `www/css/quest-next.css` — coherent lilac/violet/sakura style, anime Fuji/mentor hero, sidebar desktop layout, compact mobile UI, adaptive course/path cards, practice, quiz and Profile settings.
- `www/js/quest-next.js` — reads existing `state` (XP, streak, daily goal, answered questions, completed lesson IDs), shows a live progress ring and rank meter, selects the next actually unlocked lesson, and localizes new UI in RU/EN/JA.
- `www/index.html` — live dashboard sections and navigation; preserves all original state-critical IDs, quiz and lesson handlers, Supabase controls and Android updater.
- `www/sw.js` caches the new assets as `n5quest-v16`; Android simply packages the same `www/` files.
- `tests/quest-next-design.test.cjs` verifies actual progress rendering, language switching, cloud/stats refresh, and end-of-curriculum behavior.

Use `npm test` to run all feature tests. Review in a web browser using `python -m http.server 8000 --directory www`. For signed Android Beta delivery, create the **next unused** `android-beta-N` tag after CI passes. Do not commit directly to `main` without approval. Existing Beta installs receive a new screen only after a signed Beta release is published, not merely from a GitHub commit.

## Sunset Torii color system (web + Android)

Selected color palette implemented as an **additive CSS theme**, `www/css/theme-sunset-torii.css`, loaded **after** all existing styles (including `quest-next.css`) so both Capacitor Android and the website receive the same appearance while keeping the responsive structure and working JavaScript.

| Role | Hex |
|---|---|
| Burgundy / main text | `#3B1728` |
| Dark rose / side navigation | `#8C3048` |
| Torii red-orange / primary action | `#C95240` |
| Sunset orange / highlights | `#E46F50` |
| Golden sunset / supporting accent | `#F5B677` |
| Warm cream / background | `#FFF5E9` |

Includes global navigation, hero, progress, course cards, quiz feedback, Profile, cloud sync, Android update panel and mobile bottom navigation. Correct/wrong quiz states remain green/red and remain distinguishable. The PWA manifest, HTML theme-color, and service-worker cache were updated to match the theme.

Validate with `npm test`; `tests/sunset-torii-theme.test.cjs` checks palette, responsive layout coverage, critical app hooks and accessibility states. **No changes to `n5quest` storage, Supabase tables/auth, scoring logic, or signed APK release workflow.** Publishing a new version to installed Android Beta requires tagging the next unused signed release as documented in `ANDROID-UPDATES.md`, not installing the unsigned debug artifact over a signed Beta app.

## Learning-engine improvement: randomized, answer-safe quizzes

The first functional improvement after design work fixes the previously fixed answer in position **A** in N5 lesson quizzes. `www/js/app.js` now provides `shuffledQuizArray`, `prepareQuizQuestions`, and `lessonQuizQuestions`:

- Each lesson attempt samples up to five words from the whole lesson rather than only its first five, with varied distractors and order. The lesson remains gated by earlier completed lessons.
- Each practice/mixed/mock-exam choice list is shuffled **without mutating source question banks**. The correct-answer index is rebuilt from original option identity; listening/reading metadata and explanations remain attached.
- Invalid answer indices and empty quizzes cannot accidentally award XP or pass lessons.
- The existing 60% lesson pass threshold, XP, mistake review, cloud-progress persistence and Android updater stay unchanged.

`tests/quiz-logic.test.cjs` includes dynamic tests using the **actual application functions**, checking repeated attempts, correct-answer positions, option uniqueness, exam metadata, and locked lessons. `npm test` executes these alongside the existing regression suite.

A signed Android Beta or a deployed website update is still required before users receive these changes.

## Beta 10009 candidate — more lesson practice and kanji help

- Lesson quizzes now offer **three types of tasks per vocabulary word**: Japanese → meaning, meaning → Japanese, and Japanese → reading. Lessons currently include five to six words, so each attempt has **15–18 questions** instead of five. Choice order is randomized; correct answers and explanations stay correct after shuffling.
- In lessons, **tap a kanji** inside vocabulary, grammar, or example sentences to open a compact dialog showing the character, readings and meaning. Existing `extraKanji`, `stage3Kanji` and `stage4KanjiHints` data are used; missing entries explicitly say so instead of fabricating readings. For a vocabulary word, the dialog also displays the whole word and its reading in context. Close with the X button, Escape or by touching the backdrop.
- The existing lesson unlock rule (60%), XP, Supabase sync, lesson history, Android update plumbing and Sunset Torii theme remain unchanged. No new storage keys or database migrations.
- Regression tests: `tests/quiz-logic.test.cjs` and `tests/kanji-popup.test.cjs`. The PWA asset cache advances to `n5quest-v20`.

**Release note:** this is committed to `stage-6-android-mvp`, not yet a published Android Beta. A signed release requires tagging the tested branch commit `android-beta-10009` as described in `ANDROID-UPDATES.md`. Never install an unsigned Debug APK over the signed Beta package.

## JLPT N5 practice based on the official test format + XP-level fix

The learning structure was reviewed against the user's JLPT **N5 Official Practice Workbook Vol. 2** (日本語能力試験 公式問題集 第二集 N5). The book includes vocabulary/kanji readings, written forms, vocabulary in context and paraphrase, grammar blanks and sentence ordering, reading comprehension and listening. **The questions in N5 Quest are original, not copied from the workbook.** This is exam-format-aligned practice, not official JLPT content or an official certification.

- `www/js/n5-exam-patterns.js`: 20 original topic-aligned grammar questions and 20 short reading exercises, with four possible answers, explanations and Russian passage translations.
- `www/js/app.js`: lesson study page now shows a grammar example and short reading with an optional explanation before the test; `lessonQuizQuestions()` mixes the new exam-style tasks with existing vocabulary meaning/reverse/reading tasks. With 5–6 words a lesson now has 17–20 questions; with 10 words it has 32.
- `www/js/level-system.js`: the RPG learner level increases **every 250 total XP**, calculated from the existing `state.xp`. Learner level and real JLPT proficiency (N5/N4/N3) are separate.
- `www/js/quest-next.js` plus `www/js/app.js`: the rank name, level number and progress bar use the same calculation; the saved XP, pass threshold, Supabase and Android updater are not reset or altered.
- `tests/n5-official-format-and-level.test.cjs` validates level thresholds, localization, 20 question packs, answer keys and lesson integration. The PWA cache key was refreshed so new scripts are available offline after deployment.

Shipping requires a tested signed Android Beta tag; development commits alone do not update the installed Android app.

## Customizable learner profile and appearance

The Profile page now includes **Edit profile** with a real name, a public-facing nickname, four bundled avatar options, four bundled cover backgrounds, and optional personal avatar/cover image uploads. The nickname appears on the home welcome ("С возвращением, <nickname>!") and in the home dashboard account card. A **Light / Dark** switch sits in Profile → Settings. The selected cover is reflected in both the profile header and home account preview.

- The profile is stored in `state.personalization` in the existing `n5quest` localStorage entry. `window.save()` preserves the existing offline and Supabase sync pathways; no new database table or authorization role is created.
- The cloud merge selects the more recently edited personalization by `updatedAt`. XP, lesson completion, streak and other learning counters are merged as before.
- Uploaded photos are processed locally on-device via canvas, cropped to small thumbnail/cover dimensions, compressed to JPEG, and capped to reduce network/storage use. Only JPEG, PNG and WebP uploads below 5MB are accepted. Data URLs are strictly validated before rendering, and names/nicknames are displayed using `textContent` to avoid HTML injection.
- Avatars, covers and theme are per-user preferences (independent from JLPT rank) and can be changed without resetting progress.
- Built-in light and dark palettes respect responsive views. The PWA offline cache includes the new JS/CSS files.
- Tests are in `tests/profile-personalize.test.cjs`. This work is committed to the development branch and will be available on Android after its next signed beta release, not simply by opening the old installed APK.

Privacy note: custom images are saved as compact data URLs with the learner's progress and sync with that authenticated user's Supabase row. Never upload sensitive/private images if cloud storage is unwanted.

## Sunset Torii icon harmony
- 51 functional SVG icon assets now use consistent transparent 24×24 outline glyphs (stroke 1.9) with burgundy ink rather than the old jade/green background tile and repeated petals.
- Home skill actions now display the same local SVG icon set as Practice; navigation, profile, and quick actions use the same visual language on desktop and mobile.
- `www/css/icon-harmony.css` adds warm cream icon chips in light mode and readable pale icon treatment in dark mode, including active/inactive navigation states. Touch targets and existing handlers remain unchanged.
- The 24 **preview-only** button SVG art assets have been re-toned from green to coral/cream/gold and simplified. The real action buttons remain HTML/CSS controls, not image-only buttons.
- PWA cache updated to `n5quest-v29`. No lesson/progress storage keys or server integrations were changed.


## UI quality fixes (web + Android)
The incremental mobile/desktop theme and accessibility fixes are in `www/css/ui-quality.css`; they adjust icon chips, dark-mode cards, navigation, profile controls and Android update colors without changing saved progress. See [UIUX-QA.md](UIUX-QA.md) for verification scope and manual release checks. Run `npm test` before the next signed Beta release.

## Profile cover without a tinted overlay

The profile photo itself is now displayed unobstructed on the Profile banner and Home's mini-profile. Tap the pencil in the top-right corner of the Profile banner, upload a JPEG/PNG/WebP image (up to 5 MB), and use the **Adjust profile cover** preview:

- Drag the photo with a finger or mouse; arrow keys also adjust the position when the preview is focused.
- Choose **Fill** to cover the banner or **Fit whole photo** to show the entire image without cropping.
- Set horizontal and vertical alignment and a zoom of 100–250%. **Reset positioning** restores the original layout.
- Press **Save** to persist name, avatar, chosen cover and crop settings. **Cancel** discards draft cover changes.

The uploaded cover is resized without cropping the source aspect ratio and compressed for offline/local storage. Previously uploaded and pre-cropped images cannot recover the already removed content; re-upload the original photo to reframe them.

New optional fields in `state.personalization`: `coverFit`, `coverX`, `coverY`, `coverZoom`. Older saved profiles default to fill/center/100%, and the existing Supabase `personalization` merge continues to save the entire object. No change to account credentials, lessons, XP, or localStorage key.


## Beta 10026 — профиль и повторения

- Иконка кандзи заменена предоставленным SVG в практике и быстрых действиях; отдельная кисть для письма сохранена.
- «Моя активность» находится сразу под профилем.
- Экран повторений: реальные счётчики SRS, охват словаря, озвучивание, прогресс тренировки и начисленный XP. Сохранены интервалы, прогресс, RU/EN/JA и темы. PWA cache v41.


## Повторение — SVG из файла repeat-svgrepo-com.svg

Иконка повторения заменена в боковой и нижней навигации, общем наборе иконок и предпросмотре кнопок на загруженный SVG с двумя круговыми стрелками. Оригинальная геометрия двух контуров сохранена, но цвет адаптирован для светлой и тёмной темы. Логика повторения, прогресс пользователей и SRS не меняются. Обновлён PWA cache v42.


## Экран обучения, практики и прогресса — UX/UI refresh

- Learning Path: реальный счётчик пройденных уроков, шкала из количества уроков и название следующего разблокированного урока.
- Практика: блок рекомендуемого действия на основе текущих карточек SRS или следующего доступного урока; прежние 7 навыков, экзаменационные симуляции и справочник сохранены.
- Прогресс: обзор пути N5, выполненных уроков и текущей дневной цели из 20 XP; быстрый переход к следующему актуальному действию.
- Все подписи переведены на RU/EN/JA, данные только из существующего state/localStorage, светлая/тёмная темы, адаптивные макеты и доступные элементы управления.
- Реальные handlers уроков/квизов и Supabase не менялись. Новые файлы www/js/study-pages.js и www/css/study-pages.css кешируются PWA (v43).


## Минималистичная верхняя часть страниц (Beta 10029)

Глобальная шапка с названием текущей страницы, огоньком серии и XP визуально скрыта на всех экранах, чтобы убрать дублирование с основными карточками. Профиль и его верхний баннер остались неизменными. Технические ID `pageTitle`, `streak` и `xp` сохранены, поэтому статистика, локализация и совместимость с существующим кодом не нарушены. При навигации фокус переводится на видимый заголовок активного экрана. Новый финальный стиль `css/topbar-cleanup.css` добавлен в офлайн-кэш PWA v44.


## Android Beta 10030 — автоматическая проверка обновлений

Репозиторий GitHub теперь публичный. N5 Quest Beta получает проверенные метаданные обновлений по публичному HTTPS-манифесту с SHA-256, а при недоступности манифеста обращается к публичному GitHub Releases API. После запуска приложения, возврата из фона (не чаще раза в 10 минут) и восстановления сети выполняется проверка версии. В профиле доступны «Проверить обновления» и, только когда найдена новая проверенная сборка, «Обновить · Beta N»; «Открыть релизы» остаётся резервным вариантом при ошибках. После нажатия «Обновить» встроенный native installer скачивает APK, проверяет SHA-256, пакет и версию. Android потребует разрешение на установку из этого источника (при необходимости) и явное подтверждение установки; тихой установки нет. Прогресс `n5quest`, Supabase и ключ подписи не меняются. Веб-сайт не устанавливает APK. PWA cache v45.


## N5 Mastery — дополнительные оригинальные задания (подготовка к JLPT / NAT-TEST 5Q)

Добавлен `www/js/n5-mastery-bank.js`: 40 заданий по грамматике (по 2 дополнительные задачи для каждого из 20 уроков), 20 коротких текстов и объявлений на чтение, 20 аудиосценариев с вопросами, 10 задач на лексику в контексте и 10 на чтение кандзи — **100 новых тренировочных заданий**, не взятых из официального сборника. Все новые задания имеют четыре уникальных варианта, правильный ответ и объяснения на RU/EN/JA. В разделах навыков появляются случайные, ограниченные по длине попытки (слова и грамматика по 20, кандзи 15, чтение и аудирование по 12), смешанная тренировка — 20 по 4 задания из каждого навыка. Пробные JLPT 25/20 мин и NAT 30/30 мин остаются **учебными симуляциями** и получают более широкий случайный банк; их нельзя выдавать за полные официальные экзамены. Данные профиля, Supabase, сохранение SRS и разблокировка уроков не меняются. Новые упражнения доступны офлайн после загрузки PWA v46. Ни один курс или тренажёр не может гарантировать сдачу экзамена: рекомендуется отдельно решать официальные образцы.


## N5 Vocabulary Expansion + Skill Diagnostics

- Additional 146 hand-curated vocabulary entries in 12 themed groups with kana readings and Russian/English meanings, with duplicates of the existing 20 lessons and previous vocabulary removed at runtime. No lesson IDs or SRS keys change; the *unique* words are automatically used in vocabulary practice and spaced repetition.
- Five-skill practice indicators on the Progress page: vocabulary, kanji, grammar, reading and listening. Indicators use existing `state.skillStats` correctly answered/attempted counts; target is **20 answers and at least 80% accuracy** per skill. This is a self-study threshold, **not** an official JLPT/NAT pass score prediction or a guarantee.
- Each indicator has a working action to start its own training, and the copy is available in RU/EN/JA with light/dark responsive layouts. No new persisted fields, database or external services.
- PWA precache v47 includes new local JS and CSS assets.


## Extended mock exams (Beta 10034)

Added **three repeatable extended practice variants** for JLPT N5 (68 questions / 90 min each) and NAT-TEST 5Q (76 questions / 105 min each), with balanced vocabulary, kanji, grammar, reading and listening and deterministic variant question selection. Added 12 original reading passages and 12 original listening situations to the shared banks. These modes are **practice simulations, not official test forms**, and raw percentages must never be interpreted as scaled JLPT/NAT scores or pass guarantees. During timed mock exams correct answers and listening transcripts are hidden; the result screen later displays both scoring groups (language knowledge + reading, listening), five skill results, answered/skipped counts, mistakes with audio transcripts, and a practice button for the weakest section. Training audio can be replayed with speed controls; its transcript unlocks only after answering. The existing SRS, XP, cloud sync, lesson progression, signed updater and history schema remain compatible. PWA cache updated to v48.


## Beta 10035 — mistake review lab + naturaler listening speech

Mistakes now save the original four answer options, correct index, skill and explanatory feedback along with any audio/passage context. The Progress page offers an accessible RU/EN/JA mistake lab with a working 10-question retry session and subject filter. Correct retries remove those mistakes from the saved review queue while preserving XP, lessons, existing exam history and all cloud sync fields. Existing older mistakes lacking answer options remain visible in disclosure cards; the app does not invent their original choices. Exam completion no longer duplicates mistakes in the queue. New audio playback strips the written 男：/女：/店員： etc. role headers from TTS while retaining them in the hidden transcript, so the device synthesizes the spoken dialogue rather than reading speaker labels. Japanese TTS still requires compatible installed voices. PWA offline precache v49.\n

## Beta 10036 — multi-speaker listening and mistake topics

Adds 20 original N5 daily-life listening conversations across time, shopping, directions, transport, school, food, weather, health and routine situations. Native Japanese TTS now voices the separate speaker turns **sequentially**, with a 230ms pause between turns; browser playback also awaits utterance completion. Only the speaker/turn indicator appears during listening, never the answer text. During training, the complete labelled transcript becomes available **after answering**; in mock exams, subtitles stay hidden until results. A replay cancels queued future turns and leaving the quiz stops the sequence (the currently speaking native Android utterance may complete). The actual voice still depends on installed Japanese TTS data; this does not synthesize separate actor voices.

The Progress page adds topic-based insight cards from **actual saved unresolved mistakes**. The repeated-mistake count increments only after the same question is answered incorrectly again; no historical attempts are fabricated. Each card links to a working targeted 10-question review. Categories and labels support RU/EN/JA. Existing SRS, lesson unlocks, XP, profile, cloud sync and Android signed updater stay compatible. Updated PWA precache to v50.


## Beta 10037 — unseen-first N5 readiness check & 7-day adaptive plan

Introduces a **30-question / 45-minute N5 practice diagnostic** (6 each: vocabulary, kanji, grammar, reading, listening). Like the previous mock exams, answers and audio transcripts are not shown during a timed diagnostic. Session questions are unique, and previously **answered** questions are recorded as opaque per-skill hashes in an optional `state.seenQuestions` field. Practice, mixed quizzes, existing JLPT/NAT mock variants, and the diagnostic prioritize unseen questions; after a skill bank is exhausted, reuse is disclosed. This does **not** pretend old questions the app cannot identify were unseen. Hashes are capped and synced by union across devices using the existing progress JSON; lessons, SRS and XP are unchanged.

Progress now shows five skill scores from the most recent diagnostic when available, or accumulated practice stats before the first test; a customized 7-day plan prioritizes weak skills and authentic unresolved mistakes, with working skill practice, mistake review, and retest actions. Daily duration adjustable (30, 45, 60, 90 or 120 minutes, 120 default). These are **raw practice results and planning recommendations**, not official JLPT/NAT scaled scores or a pass guarantee. PWA cache bumped to v51. Existing Android updater is retained.


## Beta 10038 — Reversible profile visit calendar

- Adds a real **app-open day** calendar below the existing profile stats, with month navigation, active/idle/untracked dates, the exact selected date, total visit days, visits in the current month and last 30 days, and a separate visit streak. Logging begins at the first foreground launch with this version; **past app opens cannot be reconstructed** from XP or study history. Calendar day keys use the device's *local* date, not UTC.
- Dates are deduplicated per day and retained in the existing `localStorage["n5quest"]` as `visitDays` and `visitTrackingStart`; page reopening and resume record visits, while navigation does not create extra days. Signed-in Supabase accounts union unique dates during progress merge without changing the database schema or exposing private activity publicly.
- **Built-in reversible classic-profile switch:** `Restore classic profile` hides the calendar and `Show calendar` re-enables it instantly. This device-local display preference is stored separately in `n5quest-activity-calendar-visible`; the visit dates and other learning progress are never cleared by hiding the calendar. Code was developed in an isolated feature PR so Git rollback is also possible. Do **not** uninstall or downgrade Android APKs merely to revert this UI; Android may block downgrade and uninstalling can lose local data.
- Accessible RU/EN/JA copy, dark/light themes, mobile horizontal scroll constrained *inside* the calendar, focus and reduced-motion styling. PWA cache v52 includes the new local JS/CSS assets.

## Web 10053 — Android parity
See [WEB-10053.md](docs/WEB-10053.md). The web build includes the same shared frontend and recorded audio pipeline, browser-only update status and PWA cache v101. Use the Web parity workflow artifact as the static site root; no native installation in browsers. Existing origin must be preserved for localStorage and auth redirects.
