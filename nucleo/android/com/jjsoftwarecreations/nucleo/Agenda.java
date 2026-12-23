package com.jjsoftwarecreations.nucleo;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.util.ArrayList;
import java.util.List;

/**
 * Los avisos que faltan por sonar. El núcleo calcula cuáles son; aquí solo se guardan, se programan y se anota
 * qué pasó con cada uno.
 *
 * Vive en el almacén que Android abre antes del primer desbloqueo: si el teléfono se reinicia de madrugada, la
 * alarma suena igual. Por eso guarda lo mínimo, y nada que no se pueda ver con el teléfono bloqueado.
 */
final class Agenda {
    static final long MINUTO = 60_000L;
    /** Si nadie contesta, vuelve a sonar cada diez minutos, y a la tercera se queda como pendiente. */
    static final long ENTRE_INTENTOS = 10 * MINUTO;
    static final int INTENTOS = 3;
    /** Una toma de hace más de seis horas ya no suena: se anota que no sonó y la app lo cuenta al abrirla. */
    static final long CADUCA = 6 * 60 * MINUTO;

    private static final String LISTA = "agenda.json";
    private static final String CURSO = "agenda_en_curso.json";
    private static final String NOTAS = "agenda_notas.json";

    private Agenda() { }

    /** Cambia toda la lista. Las que ya están sonando se conservan hasta que alguien conteste. */
    static synchronized void poner(Context c, String json) throws JSONException {
        JSONArray lista = new JSONArray(json);
        for (int i = 0; i < lista.length(); i++) {
            JSONObject a = lista.getJSONObject(i);
            a.getString("id");
            a.getLong("cuando");
        }
        Disco.escribir(archivo(c, LISTA), lista.toString());
        JSONObject curso = curso(c);
        List<String> sobran = new ArrayList<>();
        for (java.util.Iterator<String> it = curso.keys(); it.hasNext(); ) {
            String id = it.next();
            if (buscar(lista, id) == null) sobran.add(id);
        }
        for (String id : sobran) {
            curso.remove(id);
            Avisos.quitar(c, id);
        }
        guardarCurso(c, curso);
        programar(c);
    }

    static synchronized JSONObject buscar(Context c, String id) {
        return buscar(lista(c), id);
    }

    /** Lo que ya sonó y sigue sin respuesta, sin contar lo que se dejó para dentro de diez minutos. */
    static synchronized JSONArray sinRespuesta(Context c) {
        JSONArray salida = new JSONArray(), lista = lista(c);
        JSONObject curso = curso(c);
        for (int i = 0; i < lista.length(); i++) {
            JSONObject a = lista.optJSONObject(i);
            JSONObject e = curso.optJSONObject(a.optString("id"));
            if (e != null && !e.optBoolean("listo") && e.optInt("veces") > 0 && !a.optString("si").isEmpty()) salida.put(a);
        }
        return salida;
    }

    /** Hace sonar todo lo que ya tocaba y deja programado lo siguiente. */
    static synchronized void sonar(Context c, long ahora) {
        JSONArray lista = lista(c);
        JSONObject curso = curso(c);
        try {
            for (int i = 0; i < lista.length(); i++) {
                JSONObject a = lista.getJSONObject(i);
                String id = a.getString("id");
                long cuando = a.getLong("cuando");
                JSONObject e = curso.optJSONObject(id);
                if (e == null) {
                    if (cuando > ahora + 1000) continue;
                    boolean sirve = ahora - cuando <= CADUCA;
                    anotar(c, new JSONObject().put("tipo", sirve ? "sono" : "nosono").put("id", id).put("cuando", cuando).put("real", ahora));
                    e = new JSONObject().put("veces", 0).put("proximo", ahora).put("listo", !sirve);
                    curso.put(id, e);
                }
                if (e.optBoolean("listo") || e.optLong("proximo") > ahora + 1000) continue;
                int veces = e.optInt("veces") + 1;
                boolean contesta = !a.optString("si").isEmpty();
                e.put("veces", veces);
                if (a.optBoolean("suena", true)) Avisos.mostrar(c, a, contesta);
                if (contesta && veces < INTENTOS) e.put("proximo", ahora + ENTRE_INTENTOS);
                else if (contesta) e.put("proximo", Long.MAX_VALUE);
                else e.put("listo", true);
            }
        } catch (JSONException x) {
            throw new IllegalStateException(x);
        }
        guardarCurso(c, curso);
        programar(c);
    }

    /** `valor`: «si», «no» o «luego». */
    static synchronized void contestar(Context c, String id, String valor, String motivo, long ahora) {
        JSONObject curso = curso(c), e = curso.optJSONObject(id);
        try {
            if (e == null) e = new JSONObject().put("veces", 1);
            if ("luego".equals(valor)) {
                e.put("veces", 0).put("proximo", ahora + ENTRE_INTENTOS).put("listo", false);
            } else {
                if (e.optBoolean("listo")) return;
                e.put("listo", true);
                anotar(c, new JSONObject().put("tipo", "respuesta").put("id", id).put("valor", valor)
                        .put("motivo", motivo == null ? "" : motivo).put("real", ahora));
            }
            curso.put(id, e);
        } catch (JSONException x) {
            throw new IllegalStateException(x);
        }
        guardarCurso(c, curso);
        Avisos.quitar(c, id);
        programar(c);
    }

    /** Lo que pasó desde la última vez que la app lo recogió. */
    static synchronized JSONArray notas(Context c) {
        return leerLista(c, NOTAS);
    }

    /** La app ya guardó las primeras `cuantas`: se pueden borrar de aquí. */
    static synchronized void recogidas(Context c, int cuantas) {
        JSONArray antes = notas(c), quedan = new JSONArray();
        for (int i = cuantas; i < antes.length(); i++) quedan.put(antes.opt(i));
        Disco.escribir(archivo(c, NOTAS), quedan.toString());
    }

    private static void anotar(Context c, JSONObject nota) {
        JSONArray notas = notas(c);
        notas.put(nota);
        Disco.escribir(archivo(c, NOTAS), notas.toString());
    }

    /** Deja en Android una sola alarma: la próxima. Al sonar, se pone la que sigue. */
    static synchronized void programar(Context c) {
        long proxima = proxima(c);
        AlarmManager reloj = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent sonar = PendingIntent.getBroadcast(c, 1, new Intent(c, ReceptorAviso.class).setAction(ReceptorAviso.SONAR),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (proxima == Long.MAX_VALUE) {
            reloj.cancel(sonar);
            return;
        }
        proxima = Math.max(proxima, Reloj.ahora() + 500);
        if (Build.VERSION.SDK_INT >= 31 && !reloj.canScheduleExactAlarms()) {
            reloj.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, proxima, sonar);
            return;
        }
        Intent abrir = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        PendingIntent mostrar = PendingIntent.getActivity(c, 2, abrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        reloj.setAlarmClock(new AlarmManager.AlarmClockInfo(proxima, mostrar), sonar);
    }

    static synchronized long proxima(Context c) {
        JSONArray lista = lista(c);
        JSONObject curso = curso(c);
        long proxima = Long.MAX_VALUE;
        for (int i = 0; i < lista.length(); i++) {
            JSONObject a = lista.optJSONObject(i), e = curso.optJSONObject(a.optString("id"));
            if (e == null) proxima = Math.min(proxima, a.optLong("cuando"));
            else if (!e.optBoolean("listo")) proxima = Math.min(proxima, e.optLong("proximo", Long.MAX_VALUE));
        }
        return proxima;
    }

    private static JSONObject buscar(JSONArray lista, String id) {
        for (int i = 0; i < lista.length(); i++) if (id.equals(lista.optJSONObject(i).optString("id"))) return lista.optJSONObject(i);
        return null;
    }

    private static JSONArray lista(Context c) {
        return leerLista(c, LISTA);
    }

    private static JSONArray leerLista(Context c, String nombre) {
        String t = Disco.leer(archivo(c, nombre));
        try {
            return t == null ? new JSONArray() : new JSONArray(t);
        } catch (JSONException x) {
            return new JSONArray();
        }
    }

    private static JSONObject curso(Context c) {
        String t = Disco.leer(archivo(c, CURSO));
        try {
            return t == null ? new JSONObject() : new JSONObject(t);
        } catch (JSONException x) {
            return new JSONObject();
        }
    }

    private static void guardarCurso(Context c, JSONObject curso) {
        Disco.escribir(archivo(c, CURSO), curso.toString());
    }

    static File archivo(Context c, String nombre) {
        return new File(c.createDeviceProtectedStorageContext().getFilesDir(), nombre);
    }
}
