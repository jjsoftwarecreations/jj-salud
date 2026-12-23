package com.jjsoftwarecreations.nucleo;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.UserManager;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

/** Los avisos de Android. La alarma suena un minuto; debajo queda uno callado hasta que alguien conteste. */
final class Avisos {
    private static final String ALARMA = "alarma";
    private static final String AVISO = "aviso";
    private static final String PENDIENTE = "sin_contestar";
    private static final String FIJO = "bloqueo";
    private static final long SUENA_POR = 60_000L;

    private Avisos() { }

    static void canales(Context c) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        NotificationChannel alarma = new NotificationChannel(ALARMA, "Alarmas", NotificationManager.IMPORTANCE_HIGH);
        Uri tono = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        alarma.setSound(tono, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        alarma.enableVibration(true);
        alarma.setVibrationPattern(new long[] {0, 600, 400, 600, 1200});
        alarma.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationChannel aviso = new NotificationChannel(AVISO, "Recordatorios", NotificationManager.IMPORTANCE_DEFAULT);
        n.createNotificationChannel(alarma);
        n.createNotificationChannel(aviso);
        n.createNotificationChannel(callado(PENDIENTE, "Sin contestar"));
        for (String viejo : new String[] {"pendiente", "emergencia"}) n.deleteNotificationChannel(viejo);
    }

    /** No suena ni vibra, pero no es «silencioso»: a esos, muchos teléfonos los esconden de la pantalla de bloqueo. */
    private static NotificationChannel callado(String id, String nombre) {
        NotificationChannel x = new NotificationChannel(id, nombre, NotificationManager.IMPORTANCE_DEFAULT);
        x.setSound(null, null);
        x.enableVibration(false);
        x.setShowBadge(false);
        x.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        return x;
    }

    /** Con `contesta`, suena como alarma y pide respuesta. Si no, es un recordatorio de una sola vez. */
    static void mostrar(Context c, JSONObject a, boolean contesta) {
        canales(c);
        NotificationManager n = c.getSystemService(NotificationManager.class);
        String id = a.optString("id");
        if (!contesta) {
            n.notify(id, 1, base(c, a, AVISO).setAutoCancel(true).setContentIntent(abrirApp(c, a)).build());
            return;
        }
        n.notify(id, 2, base(c, a, PENDIENTE).setOngoing(true).setContentIntent(pantalla(c, id))
                .addAction(accion(c, a, "si", a.optString("si"))).addAction(accion(c, a, "luego", "En 10 minutos"))
                .addAction(new Notification.Action.Builder(null, a.optString("no", "No"), pantalla(c, id)).build()).build());
        Notification suena = base(c, a, ALARMA).setCategory(Notification.CATEGORY_ALARM).setTimeoutAfter(SUENA_POR)
                .setContentIntent(pantalla(c, id)).setFullScreenIntent(pantalla(c, id), true)
                .addAction(accion(c, a, "si", a.optString("si"))).addAction(accion(c, a, "luego", "En 10 minutos")).build();
        suena.flags |= Notification.FLAG_INSISTENT;
        n.notify(id, 1, suena);
    }

    static void quitar(Context c, String id) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        n.cancel(id, 1);
        n.cancel(id, 2);
    }

    /** Calla el tono y deja el aviso pendiente. */
    static void callar(Context c, String id) {
        c.getSystemService(NotificationManager.class).cancel(id, 1);
    }

    private static Notification.Builder base(Context c, JSONObject a, String canal) {
        String texto = a.optString("texto");
        return new Notification.Builder(c, canal)
                .setSmallIcon(c.getResources().getIdentifier("ic_aviso", "drawable", c.getPackageName()))
                .setColor(c.getColor(c.getResources().getIdentifier("aviso", "color", c.getPackageName())))
                .setContentTitle(a.optString("titulo")).setContentText(texto)
                .setStyle(new Notification.BigTextStyle().bigText(texto))
                .setWhen(a.optLong("cuando")).setShowWhen(true)
                .setVisibility(Notification.VISIBILITY_PUBLIC).setGroup(a.optString("id"));
    }

    private static Notification.Action accion(Context c, JSONObject a, String valor, String texto) {
        String id = a.optString("id");
        Intent i = new Intent(c, ReceptorAviso.class).setAction(ReceptorAviso.CONTESTAR)
                .setData(Uri.parse("aviso:" + Uri.encode(id) + "/" + valor)).putExtra("id", id).putExtra("valor", valor);
        return new Notification.Action.Builder(null, texto,
                PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build();
    }

    private static PendingIntent pantalla(Context c, String id) {
        Intent i = new Intent(c, AvisoActivity.class).setData(Uri.parse("aviso:" + Uri.encode(id))).putExtra("id", id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent abrirApp(Context c, JSONObject a) {
        Intent i = Principal.intento(c).setData(Uri.parse("app:" + Uri.encode(a.optString("ir")))).putExtra("ir", a.optString("ir"));
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** El aviso que se queda en la pantalla de bloqueo: abre las guías, la tarjeta y el 911 sin desbloquear. */
    static void fijo(Context c, boolean si) {
        c.createDeviceProtectedStorageContext().getSharedPreferences("aviso", 0).edit().putBoolean("fijo", si).apply();
        ponerFijo(c);
    }

    /** Recién encendido el teléfono no se pone: hasta el primer desbloqueo, Android no deja abrir esa pantalla. */
    static void ponerFijo(Context c) {
        if (!c.getSystemService(UserManager.class).isUserUnlocked()) return;
        NotificationManager n = c.getSystemService(NotificationManager.class);
        if (!c.createDeviceProtectedStorageContext().getSharedPreferences("aviso", 0).getBoolean("fijo", false)) {
            n.cancel("fijo", 1);
            return;
        }
        n.createNotificationChannel(callado(FIJO, "Emergencia en la pantalla de bloqueo"));
        n.notify("fijo", 1, new Notification.Builder(c, FIJO)
                .setSmallIcon(c.getResources().getIdentifier("ic_aviso", "drawable", c.getPackageName()))
                .setColor(c.getColor(c.getResources().getIdentifier("emergencia", "color", c.getPackageName())))
                .setContentTitle("Emergencia").setContentText("Se abre sin desbloquear").setOngoing(true).setShowWhen(false)
                .setVisibility(Notification.VISIBILITY_PUBLIC).setCategory(Notification.CATEGORY_STATUS)
                .setContentIntent(emergencia(c, "emergencia")).addAction(accionFija(c, "Qué hacer", "emergencia"))
                .addAction(accionFija(c, "911", "911")).addAction(accionFija(c, "Tarjeta", "tarjeta")).build());
    }

    private static Notification.Action accionFija(Context c, String texto, String ir) {
        return new Notification.Action.Builder(null, texto, emergencia(c, ir)).build();
    }

    private static PendingIntent emergencia(Context c, String ir) {
        Intent i = new Intent(c, EmergenciaActivity.class).setData(Uri.parse("app:" + ir)).putExtra("ir", ir)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Qué le falta al teléfono para que una alarma suene siempre. */
    static JSONArray faltantes(Context c) {
        JSONArray f = new JSONArray();
        NotificationManager n = c.getSystemService(NotificationManager.class);
        if (!n.areNotificationsEnabled()) f.put("avisos");
        if (Build.VERSION.SDK_INT >= 31 && !c.getSystemService(android.app.AlarmManager.class).canScheduleExactAlarms()) f.put("exactas");
        if (Build.VERSION.SDK_INT >= 34 && !n.canUseFullScreenIntent()) f.put("pantalla");
        if (!c.getSystemService(android.os.PowerManager.class).isIgnoringBatteryOptimizations(c.getPackageName())) f.put("bateria");
        return f;
    }

    static Intent ajuste(Context a, String cual) {
        Uri paquete = Uri.parse("package:" + a.getPackageName());
        if ("avisos".equals(cual)) return new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, a.getPackageName());
        if ("exactas".equals(cual) && Build.VERSION.SDK_INT >= 31) return new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, paquete);
        if ("pantalla".equals(cual) && Build.VERSION.SDK_INT >= 34) return new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, paquete);
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, paquete);
    }
}
