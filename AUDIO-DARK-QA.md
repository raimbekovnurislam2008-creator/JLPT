# N5 Quest: audio + dark theme readability (source-based review)

Scope: Home, Learn, Practice, listening quiz, reading/grammar quiz, lesson explanations, Review, Progress, Writing, Profile, Japanese voice-assistance dialog.

## Root causes found in existing source

1. **Listening player in light mode:** `theme-anime-kyoto.css` declared a light mint/photographic background for `.quiz-panel:not(.quiz-exam) .listening-box`, while `styles.css` assigned white text to `.listening-box` and pale text to its paragraphs. The speed label inherited pale lettering over a pale surface.
2. **Listening transcript in both themes:** `.listening-box p` (specificity 0,1,1) colored text pale lavender, overriding the more general `.listening-script` rule (0,1,0), which supplied a white background. The text became low-contrast. The new `.listening-box p.listening-script` pairing enforces contrasting colors, and `[hidden]` explicitly remains hidden.
3. **Quiz header and Japanese grammar:** old Kyoto artwork supplied a light heading background; dark mode applied pale heading colors. `.quiz-grammar .quiz-prompt` also retained a pale mint background under pale dark-mode text.
4. **Reading and feedback:** dark mode set light text on reading passages with parchment backgrounds and left success/error feedback on light surfaces without correspondingly dark text.
5. **Lesson explanations:** the dark card inherited light content color, but nested `.lesson-guide-step p`, `.lesson-guide > h3` and `.lesson-jlpt-format details` retained light-mode hard-coded colors/backgrounds.
6. **Other dark UI:** several child elements had explicit dark burgundy text over dark cards: Home skills titles, small Home labels and progress arrows, Learn chapter headings, Profile theme caption, Writing kanji. Parent text fixes do not override direct child colors.
7. **TTS help dialog:** `.n5-voice-help` lacked full foreground/background theming and relied on browser defaults.

## Implemented

- One last-loaded `css/audio-dark-contrast.css` defines paired high-contrast foreground/background components for both themes.
- Audio play, speed, transcript and show-script controls have explicit colors and comfortable touch targets; script remains hidden until toggled.
- Dark-mode feedback states, grammar prompt, reading passage, lesson details, kana correctness, review difficulty buttons and voice-help dialog are themed.
- Cross-screen small dark-mode text collisions are corrected without changing course content, XP, account or cloud sync.
- `tests/audio-dark-contrast.test.cjs` checks key selectors, dynamic audio control existence, cache wiring and six WCAG AA contrast pairs. Static checks do not prove the rendered appearance on every device.

## Manual visual QA still required

On an Android handset and desktop browser, view **360 px, 390 px and desktop 1280 px**, both themes, and verify:

1. Practice → Audирование → play button, speed label/dropdown, Show script (before and after toggle), Japanese transcript.
2. Before and after answering: question heading, options, correct/wrong feedback and Next.
3. Reading → Japanese passage and translation; Grammar → highlighted blanks and feedback.
4. Learn → chapter titles and lesson guide text; Kana and sentence-builder correct/wrong states.
5. Home → skills, achievement labels, dark-mode greeting; Profile → theme selector, language dropdown, voice settings pop-up.
6. Review → flashcard reading and four difficulty buttons; Progress → analytics captions; Writing → large kanji text.
7. Confirm no horizontal overflow, text clipping or invisible buttons at larger Android system font settings.

This document records **source findings, not a completed screenshot-based or accessibility-technology audit**. A real-device visual pass is still needed before claiming all screens are visually flawless.
