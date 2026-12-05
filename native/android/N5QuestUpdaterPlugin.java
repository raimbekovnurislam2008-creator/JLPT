package __N5_PACKAGE__;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;

/** Downloads only authenticated Github Releases APKs with verified SHA256;
 * Android's package installer always requires user confirmation. */
@CapacitorPlugin(name = "N5QuestInstaller")
public class N5QuestUpdaterPlugin extends Plugin {
    private static final String RELEASE_PREFIX =
        "https://github.com/raimbekovnurislam2008-creator/JLPT/releases/download/android-beta-";
    private static final String RELEASE_SUFFIX = "/n5-quest-android.apk";
    private static final long MAX_BYTES = 120L * 1024L * 1024L;

    @PluginMethod
    public void installUpdate(PluginCall call) {
        final String url = call.getString("url");
        final String expectedSha = call.getString("sha256");
        final Integer versionCode = call.getInt("versionCode");
        if (url == null || expectedSha == null || versionCode == null ||
            versionCode < 10001 || !expectedSha.matches("(?i)^[0-9a-f]{64}$") ||
            !url.equals(RELEASE_PREFIX + versionCode + RELEASE_SUFFIX)) {
            call.reject("Invalid release URL, version or SHA256", "INVALID_RELEASE");
            return;
        }
        if (!"com.n5quest.app.beta".equals(getContext().getPackageName())) {
            call.reject("Updater supports N5 Quest Beta only", "WRONG_APP");
            return;
        }
        if (Build.VERSION.SDK_INT >= 26 &&
                !getContext().getPackageManager().canRequestPackageInstalls()) {
            try {
                Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.reject("Enable install from N5 Quest Beta and try again.",
                    "INSTALL_PERMISSION_REQUIRED");
            } catch (Exception e) {
                call.reject("Unable to open Android install permission settings",
                    "INSTALL_PERMISSION_REQUIRED", e);
            }
            return;
        }
        new Thread(() -> {
            File temp = null;
            try {
                File directory = new File(getContext().getCacheDir(), "updates");
                if (!directory.exists() && !directory.mkdirs())
                    throw new IllegalStateException("Cannot create private update folder");
                temp = File.createTempFile("n5quest-", ".apk", directory);
                downloadVerified(url, expectedSha, temp);
                PackageInfo candidate = getContext().getPackageManager()
                    .getPackageArchiveInfo(temp.getAbsolutePath(), 0);
                if (candidate == null ||
                        !getContext().getPackageName().equals(candidate.packageName) ||
                        getVersionCode(candidate) != (long) versionCode)
                    throw new SecurityException("APK package or version mismatch");
                final File validated = temp;
                getActivity().runOnUiThread(() -> {
                    try {
                        Uri uri = FileProvider.getUriForFile(
                            getContext(), getContext().getPackageName() + ".updateprovider", validated);
                        Intent intent = new Intent(Intent.ACTION_VIEW);
                        intent.setDataAndType(uri, "application/vnd.android.package-archive");
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        getContext().startActivity(intent);
                        JSObject result = new JSObject();
                        result.put("installerOpened", true);
                        call.resolve(result);
                    } catch (Exception e) {
                        call.reject("Could not open system installer", "INSTALLER_FAILED", e);
                    }
                });
            } catch (Exception e) {
                if (temp != null) temp.delete();
                call.reject("APK download or verification failed: " + e.getMessage(), "UPDATE_FAILED", e);
            }
        }, "n5quest-apk-download").start();
    }

    private static long getVersionCode(PackageInfo pkg) {
        if (Build.VERSION.SDK_INT >= 28) return pkg.getLongVersionCode();
        return pkg.versionCode;
    }
    private void downloadVerified(String initial, String expectedSha, File target) throws Exception {
        URL current = new URL(initial);
        for (int redirects = 0; redirects <= 5; redirects++) {
            if (!isTrustedUrl(current)) throw new SecurityException("Untrusted download host");
            HttpURLConnection connection = (HttpURLConnection) current.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(12000);
            connection.setReadTimeout(30000);
            connection.setRequestProperty("Accept", "application/octet-stream");
            try {
                int status = connection.getResponseCode();
                if (status == 301 || status == 302 || status == 303 || status == 307 || status == 308) {
                    String location = connection.getHeaderField("Location");
                    if (location == null || redirects == 5) throw new SecurityException("Invalid redirect");
                    current = new URL(current, location);
                    continue;
                }
                if (status != 200) throw new IllegalStateException("Download HTTP " + status);
                long expectedLength = connection.getContentLengthLong();
                if (expectedLength > MAX_BYTES) throw new SecurityException("APK too large");
                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                long total = 0;
                int lastPercent = -1;
                try (InputStream input = connection.getInputStream();
                     FileOutputStream output = new FileOutputStream(target)) {
                    byte[] buffer = new byte[32768];
                    int count;
                    while ((count = input.read(buffer)) != -1) {
                        total += count;
                        if (total > MAX_BYTES) throw new SecurityException("APK too large");
                        output.write(buffer, 0, count);
                        digest.update(buffer, 0, count);
                        if (expectedLength > 0) {
                            int percent = (int) Math.min(100, total * 100 / expectedLength);
                            if (percent >= lastPercent + 5) {
                                lastPercent = percent;
                                JSObject data = new JSObject();
                                data.put("percent", percent);
                                notifyListeners("downloadProgress", data);
                            }
                        }
                    }
                }
                if (total < 1024 || (expectedLength >= 0 && total != expectedLength))
                    throw new SecurityException("Incomplete APK download");
                StringBuilder hex = new StringBuilder();
                for (byte b : digest.digest())
                    hex.append(String.format(Locale.ROOT, "%02x", b & 0xff));
                if (!hex.toString().equalsIgnoreCase(expectedSha))
                    throw new SecurityException("APK checksum mismatch");
                return;
            } finally {
                connection.disconnect();
            }
        }
        throw new SecurityException("Too many redirects");
    }
    private static boolean isTrustedUrl(URL url) {
        if (!"https".equalsIgnoreCase(url.getProtocol()) ||
                url.getUserInfo() != null || (url.getPort() != -1 && url.getPort() != 443))
            return false;
        String host = url.getHost().toLowerCase(Locale.ROOT);
        return host.equals("github.com") ||
               host.equals("release-assets.githubusercontent.com") ||
               host.equals("objects.githubusercontent.com");
    }
}
