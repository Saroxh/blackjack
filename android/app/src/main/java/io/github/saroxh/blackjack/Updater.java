package io.github.saroxh.blackjack;

import android.content.Intent;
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
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Mise à jour depuis le jeu: télécharge l'APK de la Release officielle, vérifie son empreinte, puis ouvre l'installateur d'Android.
 * L'adresse est fixée ici: la page ne fournit que le numéro de version. Android refuse aussi tout APK signé avec une autre clé.
 */
@CapacitorPlugin(name = "Updater")
public class Updater extends Plugin {

    private static final String BASE = "https://github.com/Saroxh/blackjack/releases/download/v";
    private static final long MAX = 200L << 20;
    private final AtomicBoolean busy = new AtomicBoolean();

    @PluginMethod
    public void install(PluginCall call) {
        final String version = call.getString("version", ""), sha = call.getString("sha256", "");
        if (!version.matches("\\d{1,4}\\.\\d{1,4}\\.\\d{1,4}") || !sha.matches("[0-9a-f]{64}")) { call.reject("version"); return; }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getContext().getPackageManager().canRequestPackageInstalls()) {
            // Autorisation à donner une seule fois, dans les réglages d'Android.
            try {
                getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName())));
                call.reject("permission");
            } catch (Exception e) { call.reject("installer"); }
            return;
        }
        if (!busy.compareAndSet(false, true)) { call.reject("busy"); return; }
        new Thread(() -> {
            try {
                File dir = new File(getContext().getCacheDir(), "maj");
                dir.mkdirs();
                File apk = new File(dir, "Blackjack-" + version + ".apk");
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) if (!f.equals(apk)) f.delete();
                if (!apk.exists() || !sha.equals(hash(apk))) {
                    try { download(new URL(BASE + version + "/Blackjack.apk"), apk); }
                    catch (Exception e) { apk.delete(); call.reject("network"); return; }
                    if (!sha.equals(hash(apk))) { apk.delete(); call.reject("hash"); return; }
                }
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
            } catch (Exception e) { call.reject("installer"); }
            finally { busy.set(false); }
        }).start();
    }

    private void download(URL url, File to) throws Exception {
        HttpURLConnection c = (HttpURLConnection) url.openConnection(); // GitHub redirige vers son serveur de fichiers, toujours en HTTPS
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        try {
            if (c.getResponseCode() != 200) throw new Exception("http " + c.getResponseCode());
            long size = c.getContentLength(), done = 0;
            int last = -1;
            byte[] b = new byte[65536];
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(to)) {
                for (int n; (n = in.read(b)) > 0; ) {
                    out.write(b, 0, n);
                    done += n;
                    if (done > MAX) throw new Exception("size");
                    int p = size > 0 ? (int) (done * 100 / size) : 0;
                    if (p != last) { last = p; notifyListeners("progress", new JSObject().put("p", p)); }
                }
            }
        } finally { c.disconnect(); }
    }

    private static String hash(File f) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        byte[] b = new byte[65536];
        try (InputStream in = new FileInputStream(f)) { for (int n; (n = in.read(b)) > 0; ) d.update(b, 0, n); }
        StringBuilder s = new StringBuilder();
        for (byte x : d.digest()) s.append(String.format("%02x", x));
        return s.toString();
    }
}
