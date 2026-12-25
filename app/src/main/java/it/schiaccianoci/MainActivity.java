package it.schiaccianoci;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.database.ContentObserver;
import android.graphics.Insets;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.Base64;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

/** Guscio minimo: mostra il gioco contenuto in assets/ e nient'altro. */
public class MainActivity extends Activity {
    private WebView web;
    private AudioManager audio;
    /** Avvisa il gioco appena cambia il volume di sistema, così il tetto resta valido. */
    private final ContentObserver volume = new ContentObserver(new Handler(Looper.getMainLooper())) {
        @Override
        public void onChange(boolean self) {
            web.evaluateJavascript("window.Snd0 && Snd0.system()", null);
        }
    };

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        audio = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        web = new WebView(this);
        web.setBackgroundColor(0xFF24305C);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // salvataggi locali
        s.setBlockNetworkLoads(true);          // seconda barriera, oltre al permesso assente
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true;                   // il gioco non apre mai altre pagine
            }
        });
        web.addJavascriptInterface(new Bridge(), "Android");

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF24305C);
        root.addView(web);
        root.setOnApplyWindowInsetsListener((v, in) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets b = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
            } else {
                v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(),
                        in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
            }
            return in;
        });
        setContentView(root);
        web.loadUrl("file:///android_asset/index.html");
    }

    /** Quanti dB toglie il volume di sistema sull'uscita in uso: 0 = massimo. */
    private double systemDb() {
        int max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
        int now = audio.getStreamVolume(AudioManager.STREAM_MUSIC);
        if (Build.VERSION.SDK_INT < 28 || now >= max) return 0;   // nel dubbio si assume il massimo
        int type = AudioDeviceInfo.TYPE_BUILTIN_SPEAKER;
        for (AudioDeviceInfo d : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            int t = d.getType();
            if (t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || t == AudioDeviceInfo.TYPE_WIRED_HEADSET
                    || t == AudioDeviceInfo.TYPE_USB_HEADSET || t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP) type = t;
        }
        try {
            float db = audio.getStreamVolumeDb(AudioManager.STREAM_MUSIC, now, type)
                    - audio.getStreamVolumeDb(AudioManager.STREAM_MUSIC, max, type);
            return Float.isNaN(db) ? 0 : Math.max(-60, Math.min(0, db));
        } catch (IllegalArgumentException e) {
            return 0;
        }
    }

    /** Vibrazione e volume di sistema: non serve alcun permesso. */
    private class Bridge {
        @JavascriptInterface
        public double volumeDb() {
            return systemDb();
        }

        /** Un brano di assets/musica in base64: da file:// la WebView non può leggerlo da sola. */
        @JavascriptInterface
        public String musica(String nome) {
            if (!nome.matches("[a-z]+_[0-9]+")) return "";
            try (InputStream in = getAssets().open("musica/" + nome + ".opus")) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] b = new byte[65536];
                for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
                return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
            } catch (IOException e) {
                return "";
            }
        }

        @JavascriptInterface
        public void buzz() {
            web.post(() -> web.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP));
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onBack ? window.onBack() : false", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override protected void onPause() { getContentResolver().unregisterContentObserver(volume); web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); getContentResolver().registerContentObserver(Settings.System.CONTENT_URI, true, volume); volume.onChange(true); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
