package com.jjsoftwarecreations.nucleo;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.UserManager;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Collections;
import java.util.Date;
import java.util.Locale;

/** La copia interna de cada madrugada: los datos, tal como están cifrados. Se guardan las siete últimas. */
final class Copias {
    private static final int CUANTAS = 7;
    private static final String[] ZONAS = {Cofre.ABIERTA, Cofre.CERRADA};

    private Copias() { }

    static void programar(Context c) {
        Calendar tres = Calendar.getInstance();
        tres.set(Calendar.HOUR_OF_DAY, 3);
        tres.set(Calendar.MINUTE, 0);
        tres.set(Calendar.SECOND, 0);
        if (tres.getTimeInMillis() <= Reloj.ahora()) tres.add(Calendar.DAY_OF_MONTH, 1);
        PendingIntent p = PendingIntent.getBroadcast(c, 3, new Intent(c, ReceptorAviso.class).setAction(ReceptorAviso.COPIAR),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).setInexactRepeating(AlarmManager.RTC, tres.getTimeInMillis(), AlarmManager.INTERVAL_DAY, p);
    }

    /** Con el teléfono recién encendido y sin desbloquear, los datos no se pueden leer: se copia al día siguiente. */
    static synchronized void hacer(Context c) {
        if (!c.getSystemService(UserManager.class).isUserUnlocked()) return;
        guardar(c, new SimpleDateFormat("yyyy-MM-dd'T'HH-mm", Locale.ROOT).format(new Date(Reloj.ahora())));
        String[] l = nombres(c);
        for (int i = CUANTAS; i < l.length; i++) borrar(new File(raiz(c), l[i]));
    }

    private static void guardar(Context c, String nombre) {
        for (String z : ZONAS) {
            byte[] b = Disco.leerBytes(new File(c.getFilesDir(), "cofre/" + z + "/datos.json"));
            if (b != null) Disco.escribir(new File(raiz(c), nombre + "/" + z), b);
        }
    }

    static synchronized String lista(Context c) throws JSONException {
        JSONArray r = new JSONArray();
        for (String n : nombres(c)) r.put(new JSONObject().put("id", n).put("cuando", n.substring(0, 11) + n.substring(11).replace('-', ':') + ":00"));
        return r.toString();
    }

    /** Antes de volver, guarda lo de ahora: así también se puede deshacer. */
    static synchronized void volver(Context c, String nombre) {
        if (!Arrays.asList(nombres(c)).contains(nombre)) return;
        byte[][] b = new byte[ZONAS.length][];
        for (int i = 0; i < b.length; i++) b[i] = Disco.leerBytes(new File(raiz(c), nombre + "/" + ZONAS[i]));
        hacer(c);
        for (int i = 0; i < b.length; i++) if (b[i] != null) Disco.escribir(new File(c.getFilesDir(), "cofre/" + ZONAS[i] + "/datos.json"), b[i]);
    }

    static synchronized void vaciar(Context c) {
        for (String n : nombres(c)) borrar(new File(raiz(c), n));
    }

    private static File raiz(Context c) {
        return new File(c.getFilesDir(), "copias");
    }

    private static String[] nombres(Context c) {
        String[] l = raiz(c).list();
        if (l == null) return new String[0];
        Arrays.sort(l, Collections.reverseOrder());
        return l;
    }

    private static void borrar(File d) {
        File[] l = d.listFiles();
        if (l != null) for (File f : l) f.delete();
        d.delete();
    }
}
