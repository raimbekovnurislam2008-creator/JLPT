# Japanese pronunciation in N5 Quest (Android)

## Why the old warning appeared

In earlier versions the main `speak()` function always relied on browser `speechSynthesis.getVoices()`. Android WebView may return only non-Japanese voices, even when an Android system TextToSpeech engine is available. The message `Японский голос может быть недоступен в настройках устройства` came from this code, not from an actual test of the Android speech engine.

## Fixed behavior in the next signed Beta

- `native/android/N5QuestTTSPlugin.java` talks directly to Android `TextToSpeech` and sets `Locale.JAPAN`. It checks `LANG_MISSING_DATA` / `LANG_NOT_SUPPORTED` before attempting Japanese speech, and reports success/error of each utterance.
- `scripts/integrate-android-tts.cjs` registers the bridge after Capacitor creates Android Java sources, in Debug, signed Beta and Play builds. It adds only the Android TTS service query (not broad package access, nor a recording permission).
- `www/js/japanese-voice.js` uses native TTS on Android and falls back to browser voices on the web. It does not silently read Japanese words with an English voice.
- On missing voice data, an explanatory dialog offers **Open voice settings** and **Test pronunciation**. A pronunciation test button is also available in Profile → Settings.
- All previous `speak()` calls (lessons, listening tests, kana, kanji) reuse the same bridge. Japanese voice speed control remains supported.
- This update does not change user accounts, XP, completed lessons, microphone access or cloud progress. It does not send speech text to a separate N5 Quest server; speech generation uses the installed TTS engine, which may have its own data-processing behavior.

## How to install Japanese voice data

On the phone, search Android Settings for **Text-to-speech output** (Russian: **Преобразование текста в речь / Синтез речи**). Choose **Speech Recognition & Synthesis from Google** as the preferred engine, open the gear/settings for that engine, select **Install voice data** and then **Japanese / 日本語**. Menus may vary by phone maker and Android version. If this engine is missing, use Google Play to install or update `com.google.android.tts`: https://play.google.com/store/apps/details?id=com.google.android.tts .

Then return to N5 Quest → Profile → Settings → **Test Japanese pronunciation**. In the updated Android version you can open the phone's voice setup screen directly from the troubleshooting dialog.

The Android-native engine is not bundled with the application: if Japanese voice resources are unavailable or unsupported on the phone, the user must enable or download them. Do not claim the code can generate Japanese sound without a compatible TTS voice.

References:
- https://developer.android.com/reference/android/speech/tts/TextToSpeech
- https://developer.android.com/reference/android/speech/tts/TextToSpeech.Engine
- https://support.google.com/accessibility/android/answer/6006983

## Release notes

Work on `stage-6-android-mvp` is **not automatically installed on existing Betas**. A signed Beta release must be built from the tested commit and published through `.github/workflows/android-beta-release.yml`. Do not install a debug APK over the signed Beta; that can cause signing errors and risk progress if the user uninstalls the app.
