package com.jjsoftwarecreations.nucleo;

import android.annotation.SuppressLint;
import android.app.KeyguardManager;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Color;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.telecom.TelecomManager;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONException;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import javax.crypto.Cipher;

/** Lo que las pantallas pueden pedirle al teléfono. Cada método se puede llamar desde JavaScript, así que ninguno confía en lo que recibe. */
final class Telefono {
    private final Principal a;
    private final Cofre cofre;
    private final boolean soloAbierta;
    private OutputStream salida;

    Telefono(Principal a, boolean soloAbierta) {
        this.a = a;
        this.soloAbierta = soloAbierta;
        cofre = Cofre.de(a);
    }

    private void revisar(String zona) {
        if (soloAbierta && !Cofre.ABIERTA.equals(zona)) throw new Cofre.Cerrado();
    }

    byte[] leerBytes(String zona, String nombre) {
        revisar(zona);
        return cofre.leer(zona, nombre);
    }

    private void enPantalla(Runnable r) {
        a.runOnUiThread(r);
    }

    // ---- archivos cifrados

    @JavascriptInterface
    public String leer(String zona, String nombre) {
        byte[] b = leerBytes(zona, nombre);
        return b == null ? null : new String(b, StandardCharsets.UTF_8);
    }

    /** Devuelve «» si quedó guardado, o qué pasó. */
    @JavascriptInterface
    public String guardar(String zona, String nombre, String texto) {
        return guardarBytes(zona, nombre, texto.getBytes(StandardCharsets.UTF_8));
    }

    @JavascriptInterface
    public String guardarB64(String zona, String nombre, String b64) {
        return guardarBytes(zona, nombre, Cofre.deB64(b64));
    }

    private String guardarBytes(String zona, String nombre, byte[] b) {
        try {
            revisar(zona);
            cofre.guardar(zona, nombre, b);
            return "";
        } catch (Cofre.Cerrado x) {
            return "cerrado";
        } catch (RuntimeException x) {
            return "espacio";
        }
    }

    @JavascriptInterface
    public void borrar(String zona, String nombre) {
        revisar(zona);
        cofre.borrar(zona, nombre);
    }

    @JavascriptInterface
    public String lista(String zona) throws JSONException {
        revisar(zona);
        return cofre.lista(zona).toString();
    }

    @JavascriptInterface
    public int hojas(String zona, String nombre) {
        byte[] b = leerBytes(zona, nombre);
        return b == null ? 0 : a.hojasPdf(b);
    }

    @JavascriptInterface
    public String copias() throws JSONException {
        revisar(Cofre.CERRADA);
        return Copias.lista(a);
    }

    @JavascriptInterface
    public void volverACopia(String id) {
        revisar(Cofre.CERRADA);
        Copias.volver(a, id);
    }

    // ---- alarmas

    @JavascriptInterface
    public String programar(String lista) {
        if (soloAbierta) return "cerrado";
        try {
            Agenda.poner(a, lista);
            return "";
        } catch (JSONException x) {
            return String.valueOf(x.getMessage());
        }
    }

    @JavascriptInterface
    public String notas() {
        return Agenda.notas(a).toString();
    }

    @JavascriptInterface
    public void recogidas(int cuantas) {
        Agenda.recogidas(a, cuantas);
    }

    @JavascriptInterface
    public String faltantes() {
        return Avisos.faltantes(a).toString();
    }

    @JavascriptInterface
    public void abrirAjuste(String cual) {
        abrir(Avisos.ajuste(a, cual));
    }

    @JavascriptInterface
    public void pedirAvisos() {
        enPantalla(new Runnable() {
            @Override
            public void run() {
                a.pedirAvisos();
            }
        });
    }

    /** Una copia chica de la foto, para que la alarma la muestre aunque nadie haya desbloqueado el teléfono. */
    @JavascriptInterface
    public void fotoDeAviso(String nombre, String b64) {
        if (!nombre.matches("cara_[A-Za-z0-9-]{1,40}\\.jpg")) return;
        if (b64.isEmpty()) Agenda.archivo(a, nombre).delete();
        else Disco.escribir(Agenda.archivo(a, nombre), Cofre.deB64(b64));
    }

    @JavascriptInterface
    public void avisoFijo(boolean si) {
        Avisos.fijo(a, si);
    }

    /** Pide a Android poner el botón rojo en la pantalla de inicio. false si el teléfono no lo permite desde aquí. */
    @JavascriptInterface
    public boolean ponerBoton() {
        AppWidgetManager m = a.getSystemService(AppWidgetManager.class);
        return m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(a, BotonEmergencia.class), null, null);
    }

    // ---- otras apps

    /** Deja el número puesto; llamar lo decide la persona. Con el teléfono bloqueado, abre el marcador de emergencia. */
    @JavascriptInterface
    @SuppressLint("MissingPermission")
    public void llamar(String numero) {
        Uri u = Uri.fromParts("tel", numero.replaceAll("[^0-9+*#]", ""), null);
        if (bloqueado() && marcadorDeEmergencia(u)) return;
        abrir(new Intent(Intent.ACTION_DIAL, u));
    }

    /**
     * El marcador que se abre sin quitar el bloqueo. Cada fabricante pone el suyo y algunos teléfonos traen dos: hay que
     * nombrar uno, porque bloqueado Android no puede preguntar cuál. Primero, el que diga el teléfono, por un método que
     * no está en el SDK público; si no lo dice, los del sistema, y entre ellos el de Android.
     */
    private boolean marcadorDeEmergencia(Uri u) {
        TelecomManager t = a.getSystemService(TelecomManager.class);
        try {
            Intent suyo = t == null ? null : (Intent) TelecomManager.class
                .getMethod("createLaunchEmergencyDialerIntent", String.class).invoke(t, u.getSchemeSpecificPart());
            if (suyo != null && suyo.getPackage() != null && abrir(suyo)) return true;
        } catch (ReflectiveOperationException x) {
            // Android 10 o anterior.
        }
        List<Intent> otros = new ArrayList<>();
        for (String accion : new String[] {"android.intent.action.DIAL_EMERGENCY", "com.android.phone.EmergencyDialer.DIAL"}) {
            Intent i = new Intent(accion, u);
            for (ResolveInfo r : a.getPackageManager().queryIntentActivities(i, PackageManager.MATCH_SYSTEM_ONLY)) {
                Intent uno = new Intent(i).setClassName(r.activityInfo.packageName, r.activityInfo.name);
                if ("com.android.phone".equals(r.activityInfo.packageName)) otros.add(0, uno);
                else otros.add(uno);
            }
        }
        for (Intent uno : otros) if (abrir(uno)) return true;
        return false;
    }

    @JavascriptInterface
    public boolean abrirEnlace(String url) {
        return url.startsWith("https://") && abrir(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
    }

    private boolean abrir(Intent i) {
        try {
            a.startActivity(i);
            return true;
        } catch (ActivityNotFoundException | SecurityException x) {
            return false;
        }
    }

    @JavascriptInterface
    public void compartir(String nombre, String tipo, String b64, String texto) {
        Intent i = new Intent(Intent.ACTION_SEND).setType(tipo);
        if (!b64.isEmpty()) {
            Uri u = Compartidos.poner(a, nombre, Cofre.deB64(b64));
            i.putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(android.content.ClipData.newRawUri(nombre, u));
        }
        if (!texto.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, texto);
        abrir(Intent.createChooser(i, nombre.isEmpty() ? "Compartir" : nombre).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
    }

    // ---- guardar un archivo donde la persona elija

    @JavascriptInterface
    public void guardarComo(final String nombre, final String tipo) {
        enPantalla(new Runnable() {
            @Override
            public void run() {
                a.guardarComo(nombre, tipo);
            }
        });
    }

    boolean abrirSalida(Uri u) {
        try {
            salida = a.getContentResolver().openOutputStream(u, "wt");
            return salida != null;
        } catch (IOException | SecurityException x) {
            return false;
        }
    }

    @JavascriptInterface
    public String escribir(String b64) {
        try {
            salida.write(Cofre.deB64(b64));
            return "";
        } catch (IOException | RuntimeException x) {
            return "espacio";
        }
    }

    @JavascriptInterface
    public String cerrarSalida() {
        try {
            salida.close();
            salida = null;
            return "";
        } catch (IOException | RuntimeException x) {
            return "espacio";
        }
    }

    // ---- pantalla, vibración y cómo se abrió

    @JavascriptInterface
    public void vibrar(String patron) throws JSONException {
        JSONArray p = new JSONArray(patron);
        long[] t = new long[Math.min(20, p.length())];
        for (int i = 0; i < t.length; i++) t[i] = Math.max(0, Math.min(2000, p.getLong(i)));
        a.getSystemService(Vibrator.class).vibrate(VibrationEffect.createWaveform(t, -1));
    }

    @JavascriptInterface
    public void encendida(final boolean si) {
        enPantalla(new Runnable() {
            @Override
            public void run() {
                if (si) a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            }
        });
    }

    /** Pinta la barra de estado del color de la pantalla. */
    @JavascriptInterface
    @SuppressWarnings("deprecation")
    public void barra(final String color, final boolean tintaOscura) {
        enPantalla(new Runnable() {
            @Override
            public void run() {
                a.getWindow().setStatusBarColor(Color.parseColor(color));
                View v = a.getWindow().getDecorView();
                int f = v.getSystemUiVisibility();
                v.setSystemUiVisibility(tintaOscura ? f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
            }
        });
    }

    @JavascriptInterface
    public boolean bloqueado() {
        return a.getSystemService(KeyguardManager.class).isKeyguardLocked();
    }

    @JavascriptInterface
    public boolean soloEmergencia() {
        return soloAbierta;
    }

    @JavascriptInterface
    public String pedido() {
        return a.tomarPedido();
    }

    @JavascriptInterface
    public String version() {
        try {
            return a.getPackageManager().getPackageInfo(a.getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException x) {
            return "";
        }
    }

    // ---- la zona cerrada

    @JavascriptInterface
    public boolean tieneClave() {
        return cofre.tieneClave();
    }

    @JavascriptInterface
    public boolean abierto() {
        return !soloAbierta && cofre.abierto();
    }

    @JavascriptInterface
    public void cerrar() {
        cofre.cerrar();
    }

    @JavascriptInterface
    public void estrenar(String deClave, String dePalabras) {
        revisar(Cofre.CERRADA);
        cofre.estrenar(Cofre.deB64(deClave), Cofre.deB64(dePalabras));
        enPantalla(new Runnable() {
            @Override
            public void run() {
                a.taparRecientes();
            }
        });
    }

    @JavascriptInterface
    public boolean abrirCon(String que, String llave) {
        revisar(Cofre.CERRADA);
        return ("clave".equals(que) || "palabras".equals(que)) && cofre.abrir(que, Cofre.deB64(llave));
    }

    @JavascriptInterface
    public void cambiarLlave(String que, String llave) {
        revisar(Cofre.CERRADA);
        if ("clave".equals(que) || "palabras".equals(que)) cofre.cambiar(que, Cofre.deB64(llave));
    }

    @JavascriptInterface
    public void vaciar() {
        revisar(Cofre.CERRADA);
        cofre.vaciar();
        Copias.vaciar(a);
        programar("[]");
        Agenda.recogidas(a, Integer.MAX_VALUE);
        Avisos.fijo(a, false);
    }

    // ---- huella

    @JavascriptInterface
    @SuppressWarnings("deprecation")
    public boolean hayHuella() {
        if (Build.VERSION.SDK_INT >= 30) return a.getSystemService(BiometricManager.class).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS;
        if (Build.VERSION.SDK_INT == 29) return a.getSystemService(BiometricManager.class).canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
        return Build.VERSION.SDK_INT == 28 && a.getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
    }

    @JavascriptInterface
    public boolean conHuella() {
        return cofre.conHuella();
    }

    @JavascriptInterface
    public void sinHuella() {
        revisar(Cofre.CERRADA);
        cofre.sinHuella();
    }

    /** `para`: «candado» solo pregunta quién es; «guardar» y «abrir» además mueven la llave de la zona cerrada. */
    @JavascriptInterface
    public void huella(final String para, final String titulo) {
        if (soloAbierta && !"candado".equals(para) || Build.VERSION.SDK_INT < 28) {
            contar(para, false, "no hay");
            return;
        }
        if (!a.getSystemService(KeyguardManager.class).isDeviceSecure()) {
            contar(para, false, "sin bloqueo");
            return;
        }
        enPantalla(new Runnable() {
            @Override
            public void run() {
                preguntar(para, titulo);
            }
        });
    }

    @SuppressWarnings("deprecation")
    private void preguntar(final String para, String titulo) {
        final boolean candado = "candado".equals(para), guardar = "guardar".equals(para);
        final Cipher c = candado ? null : cofre.paraHuella(guardar);
        if (!candado && c == null) {
            contar(para, false, "cambiaron");
            return;
        }
        BiometricPrompt.Builder b = new BiometricPrompt.Builder(a).setTitle(titulo);
        if (candado && Build.VERSION.SDK_INT >= 30) {
            b.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
        } else {
            b.setNegativeButton(candado ? "Cancelar" : "Usar la clave", a.getMainExecutor(), new DialogInterface.OnClickListener() {
                @Override
                public void onClick(DialogInterface d, int cual) {
                    contar(para, false, "clave");
                }
            });
        }
        BiometricPrompt.AuthenticationCallback r = new BiometricPrompt.AuthenticationCallback() {
            @Override
            public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult q) {
                contar(para, candado || cofre.terminarHuella(q.getCryptoObject().getCipher(), guardar), "");
            }

            @Override
            public void onAuthenticationError(int codigo, CharSequence texto) {
                contar(para, false, String.valueOf(texto));
            }
        };
        if (candado) b.build().authenticate(new CancellationSignal(), a.getMainExecutor(), r);
        else b.build().authenticate(new BiometricPrompt.CryptoObject(c), new CancellationSignal(), a.getMainExecutor(), r);
    }

    private void contar(String para, boolean ok, String porque) {
        a.decir("huella", "{\"para\":" + org.json.JSONObject.quote(para) + ",\"ok\":" + ok + ",\"porque\":" + org.json.JSONObject.quote(porque) + "}");
    }

    static String b64(byte[] b) {
        return Base64.encodeToString(b, Base64.NO_WRAP);
    }
}
