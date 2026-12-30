package io.github.saroxh.blackjack;

import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/** Ouvre la feuille de partage d'Android avec la vidéo d'un coup. Le fichier reste dans le cache de l'app; le précédent est effacé. */
@CapacitorPlugin(name = "Partage")
public class Partage extends Plugin {

    @PluginMethod
    public void video(PluginCall call) {
        final String data = call.getString("data", ""), type = "webm".equals(call.getString("ext")) ? "webm" : "mp4";
        if (data.isEmpty()) { call.reject("vide"); return; }
        new Thread(() -> {
            try {
                File dir = new File(getContext().getCacheDir(), "partage");
                dir.mkdirs();
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) f.delete();
                File file = new File(dir, "blackjack-" + System.currentTimeMillis() + "." + type);
                try (OutputStream out = new FileOutputStream(file)) { out.write(Base64.decode(data, Base64.DEFAULT)); }
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
                Intent send = new Intent(Intent.ACTION_SEND).setType("video/" + type).putExtra(Intent.EXTRA_STREAM, uri);
                send.setClipData(android.content.ClipData.newRawUri("", uri));
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().startActivity(Intent.createChooser(send, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                call.resolve();
            } catch (Exception e) { call.reject("partage"); }
        }).start();
    }
}
