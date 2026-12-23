package com.jjsoftwarecreations.nucleo;

import android.app.AlarmManager;
import android.app.Application;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.UserManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;

import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.shadows.ShadowAlarmManager;

import java.io.File;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Map;

/** Lo que repiten las pruebas: un teléfono limpio, y la página pidiendo archivos. */
final class Aparato {
    static final String CASA = "https://appassets.androidplatform.net/";
    static final long HORA_FIJA = 1_797_991_200_000L;

    private Aparato() { }

    static Application limpio() throws Exception {
        Application app = RuntimeEnvironment.getApplication();
        ChipFalso.poner();
        reiniciar();
        Shadows.shadowOf(app).grantPermissions("android.permission.POST_NOTIFICATIONS");
        ShadowAlarmManager.setCanScheduleExactAlarms(true);
        Reloj.fijada = HORA_FIJA;
        return app;
    }

    /** Como si Android hubiera matado la app: el cofre se vuelve a abrir desde el disco. */
    static void reiniciar() throws Exception {
        Field f = Cofre.class.getDeclaredField("uno");
        f.setAccessible(true);
        f.set(null, null);
    }

    /** Recién encendido y sin desbloquear: ni los datos ni la pantalla principal se pueden usar, y Android olvidó las alarmas. */
    static void apagarYEncender(Application a) {
        Shadows.shadowOf(a.getSystemService(UserManager.class)).setUserUnlocked(false);
        Shadows.shadowOf(a.getPackageManager()).removeActivity(new ComponentName(a, Principal.class));
        Intent sonar = new Intent(a, ReceptorAviso.class).setAction(ReceptorAviso.SONAR);
        a.getSystemService(AlarmManager.class).cancel(PendingIntent.getBroadcast(a, 1, sonar, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        a.getSystemService(NotificationManager.class).cancelAll();
    }

    static byte[] b(String s) {
        return s.getBytes(StandardCharsets.UTF_8);
    }

    static File enDisco(Application a, String ruta) {
        return new File(a.getFilesDir(), "cofre/" + ruta);
    }

    @SuppressWarnings("unchecked")
    static <T> T privado(Principal p, String campo) throws Exception {
        Field f = Principal.class.getDeclaredField(campo);
        f.setAccessible(true);
        return (T) f.get(p);
    }

    static WebResourceRequest pedido(final String url) {
        return new WebResourceRequest() {
            @Override public Uri getUrl() { return Uri.parse(url); }
            @Override public boolean isForMainFrame() { return false; }
            @Override public boolean isRedirect() { return false; }
            @Override public boolean hasGesture() { return false; }
            @Override public String getMethod() { return "GET"; }
            @Override public Map<String, String> getRequestHeaders() { return Collections.emptyMap(); }
        };
    }

    /** Lo que recibe la página cuando pide esa dirección. */
    static WebResourceResponse pide(Principal p, String url) throws Exception {
        WebView v = privado(p, "web");
        return Shadows.shadowOf(v).getWebViewClient().shouldInterceptRequest(v, pedido(url));
    }
}
