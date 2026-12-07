package __N5_PACKAGE__;

import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.os.Bundle;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Native Japanese voice bridge for N5 Quest Android.
 *
 * Unlike a WebView's speechSynthesis.getVoices(), Android's TextToSpeech
 * can use the system's selected TTS engine directly. If the engine lacks
 * Japanese voice data, the app offers a shortcut to install it, rather
 * than silently substituting an English voice.
 */
@CapacitorPlugin(name = "N5QuestTTS")
public class N5QuestTTSPlugin extends Plugin {
    private TextToSpeech engine;
    private boolean starting;
    private boolean ready;
    private final ArrayList<Pending> waiting = new ArrayList<>();
    private final ConcurrentHashMap<String, PluginCall> utterances = new ConcurrentHashMap<>();

    private static final class Pending {
        final PluginCall call;
        final boolean checkOnly;
        Pending(PluginCall call, boolean checkOnly) {
            this.call = call;
            this.checkOnly = checkOnly;
        }
    }

    @PluginMethod
    public void speak(PluginCall call) {
        final String text = call.getString("text");
        if (text == null || text.trim().isEmpty() || text.length() > 500) {
            call.reject("Text must be 1 to 500 characters", "INVALID_TEXT");
            return;
        }
        startOrUse(call, false);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            // Cancel queued speech without discarding checkVoice requests.
            ArrayList<Pending> pending = new ArrayList<>(waiting);
            for (Pending item : pending) {
                if (!item.checkOnly) {
                    waiting.remove(item);
                    item.call.reject("Japanese speech interrupted", "TTS_INTERRUPTED");
                }
            }
            if (engine != null && ready) engine.stop();
            for (String id : new ArrayList<>(utterances.keySet())) complete(id, "TTS_INTERRUPTED");
            call.resolve();
        });
    }

    @PluginMethod
    public void checkVoice(PluginCall call) {
        startOrUse(call, true);
    }

    private void startOrUse(PluginCall call, boolean checkOnly) {
        getActivity().runOnUiThread(() -> {
            if (ready && engine != null) {
                process(call, checkOnly);
                return;
            }
            waiting.add(new Pending(call, checkOnly));
            if (starting) return;
            starting = true;
            try {
                engine = new TextToSpeech(getContext(), status -> {
                    getActivity().runOnUiThread(() -> {
                        starting = false;
                        ready = status == TextToSpeech.SUCCESS && engine != null;
                        if (ready) {
                            engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                                @Override public void onStart(String id) {}
                                @Override public void onDone(String id) {
                                    complete(id, null);
                                }
                                @Override public void onError(String id) {
                                    complete(id, "NATIVE_SPEECH_ERROR");
                                }
                                @Override public void onError(String id, int code) {
                                    complete(id, "NATIVE_SPEECH_ERROR");
                                }
                                @Override public void onStop(String id, boolean interrupted) {
                                    complete(id, "TTS_INTERRUPTED");
                                }
                            });
                        }
                        ArrayList<Pending> queued = new ArrayList<>(waiting);
                        waiting.clear();
                        for (Pending item : queued) {
                            if (ready) process(item.call, item.checkOnly);
                            else item.call.reject("Android speech engine is unavailable", "TTS_ENGINE_UNAVAILABLE");
                        }
                        if (!ready && engine != null) {
                            engine.shutdown();
                            engine = null;
                        }
                    });
                });
            } catch (Exception error) {
                starting = false;
                ready = false;
                engine = null;
                ArrayList<Pending> queued = new ArrayList<>(waiting);
                waiting.clear();
                for (Pending item : queued) {
                    item.call.reject("Cannot initialize Android text to speech", "TTS_ENGINE_UNAVAILABLE");
                }
            }
        });
    }

    private void process(PluginCall call, boolean checkOnly) {
        int supported;
        try {
            supported = engine.setLanguage(Locale.JAPAN);
        } catch (Exception error) {
            call.reject("Japanese speech configuration failed", "JAPANESE_VOICE_MISSING");
            return;
        }
        if (supported == TextToSpeech.LANG_MISSING_DATA ||
            supported == TextToSpeech.LANG_NOT_SUPPORTED) {
            if (checkOnly) {
                JSObject result = new JSObject();
                result.put("available", false);
                result.put("reason", "JAPANESE_VOICE_MISSING");
                call.resolve(result);
            } else {
                call.reject("Install Japanese speech voice data in Android settings", "JAPANESE_VOICE_MISSING");
            }
            return;
        }
        if (checkOnly) {
            JSObject result = new JSObject();
            result.put("available", true);
            result.put("language", "ja-JP");
            call.resolve(result);
            return;
        }
        String id = UUID.randomUUID().toString();
        Double speed = call.getDouble("rate", 0.95);
        float rate = (float) Math.max(0.60, Math.min(1.30, speed == null ? 0.95 : speed));
        engine.setSpeechRate(rate);
        // Flush older pronunciations. The canceled call is finalized in onStop.
        utterances.put(id, call);
        int queued = engine.speak(call.getString("text"), TextToSpeech.QUEUE_FLUSH, new Bundle(), id);
        if (queued == TextToSpeech.ERROR) {
            utterances.remove(id);
            call.reject("Android could not queue Japanese speech", "NATIVE_SPEECH_ERROR");
        }
    }

    private void complete(String id, String error) {
        PluginCall call = utterances.remove(id);
        if (call == null) return;
        getActivity().runOnUiThread(() -> {
            if (error == null) {
                JSObject result = new JSObject();
                result.put("spoken", true);
                call.resolve(result);
            } else {
                call.reject("Japanese text to speech: " + error, error);
            }
        });
    }

    @PluginMethod
    public void openVoiceSettings(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                try {
                    // Android TTS engine may launch its voice-data download UI.
                    getActivity().startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA));
                } catch (ActivityNotFoundException missingInstallScreen) {
                    try {
                        getActivity().startActivity(new Intent("com.android.settings.TTS_SETTINGS"));
                    } catch (ActivityNotFoundException missingTtsSettings) {
                        getActivity().startActivity(new Intent(Settings.ACTION_SETTINGS));
                    }
                }
                JSObject result = new JSObject();
                result.put("opened", true);
                call.resolve(result);
            } catch (Exception error) {
                call.reject("Could not open Android voice settings", "VOICE_SETTINGS_UNAVAILABLE", error);
            }
        });
    }
}
