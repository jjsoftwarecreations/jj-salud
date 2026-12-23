package com.jjsoftwarecreations.nucleo;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/**
 * La ventana de la app: muestra las pantallas, que van dentro del APK, y les presta lo que solo Android sabe hacer.
 * No hay permiso de internet: todo lo que pide la página se contesta desde aquí, y lo demás se rechaza.
 */
public class Principal extends Activity {
    private static final String CASA = "https://appassets.androidplatform.net/";
    private static final long SE_CIERRA = 2 * 60_000L;
    private static final int ELEGIR = 1, GUARDAR = 2, CAMARA = 3, AVISOS = 4;
    private static final int MAXIMO = 40 * 1024 * 1024;

    private final Handler mano = new Handler(Looper.getMainLooper());
    private WebView web;
    private Telefono telefono;
    private ValueCallback<Uri[]> eligiendo;
    private PermissionRequest pidiendo;
    private long fuera;
    private JSONObject pedido;
    private final List<byte[]> recibidos = new ArrayList<>();
    private final Runnable cerrar = new Runnable() {
        @Override
        public void run() {
            cerrarZona();
        }
    };

    /** Cómo la abre un aviso. Se la nombra: recién encendido el teléfono, y sin desbloquear, Android no la encuentra buscándola. */
    static Intent intento(Context c) {
        return Intent.makeMainActivity(new ComponentName(c, Principal.class)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    /** La ventana que abre el aviso con el teléfono bloqueado solo ve la zona abierta. */
    protected boolean soloEmergencia() {
        return false;
    }

    @Override
    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Compartidos.limpiar(this);
        if (!soloEmergencia()) Copias.programar(this);
        leerPedido(getIntent());
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(Math.min(130, Math.round(getResources().getConfiguration().fontScale * 100)));
        web.setBackgroundColor(Color.WHITE);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        telefono = new Telefono(this, soloEmergencia());
        web.addJavascriptInterface(telefono, "Telefono");
        web.setWebViewClient(new Paginas());
        web.setWebChromeClient(new Ventana());
        setContentView(web);
        web.loadUrl(CASA + "index.html");
    }

    // ---- lo que pide la página

    private final class Paginas extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest p) {
            Uri u = p.getUrl();
            try {
                if (u.toString().startsWith(CASA)) {
                    List<String> r = u.getPathSegments();
                    if (r.size() == 3 && r.get(0).equals("datos")) return binario(telefono.leerBytes(r.get(1), r.get(2)), r.get(2));
                    if (r.size() == 4 && r.get(0).equals("pdf")) return hojaPdf(telefono.leerBytes(r.get(1), r.get(2)), Integer.parseInt(r.get(3)));
                    if (r.size() == 2 && r.get(0).equals("recibido")) return binario(recibidos.get(Integer.parseInt(r.get(1))), "x.jpg");
                    String ruta = u.getPath() == null || u.getPath().length() < 2 ? "index.html" : u.getPath().substring(1);
                    if (!ruta.contains("..")) return respuesta(200, tipo(ruta), getAssets().open("www/" + ruta));
                }
            } catch (IOException | RuntimeException x) {
                // no está, o la zona está cerrada
            }
            return respuesta(404, "text/plain", new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest p) {
            return !p.getUrl().toString().startsWith(CASA);
        }
    }

    private static WebResourceResponse binario(byte[] b, String nombre) {
        return b == null ? respuesta(404, "text/plain", new ByteArrayInputStream(new byte[0])) : respuesta(200, tipo(nombre), new ByteArrayInputStream(b));
    }

    private static WebResourceResponse respuesta(int codigo, String tipo, InputStream datos) {
        return new WebResourceResponse(tipo, tipo.startsWith("text") || tipo.endsWith("javascript") ? "utf-8" : null, codigo, codigo == 200 ? "OK" : "No esta",
                Collections.singletonMap("Cache-Control", "no-store"), datos);
    }

    private static String tipo(String n) {
        String e = n.substring(n.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (e) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "woff2": return "font/woff2";
            case "ttf": return "font/ttf";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "webp": return "image/webp";
            case "jpg": return "image/jpeg";
            case "pdf": return "application/pdf";
            default: return "application/octet-stream";
        }
    }

    private PdfRenderer abrirPdf(byte[] b) throws IOException {
        File f = File.createTempFile("hoja", ".pdf", getCacheDir());
        try {
            Disco.escribir(f, b);
            return new PdfRenderer(ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY));
        } finally {
            f.delete();
        }
    }

    int hojasPdf(byte[] b) {
        try (PdfRenderer r = abrirPdf(b)) {
            return r.getPageCount();
        } catch (IOException | RuntimeException x) {
            return 0;
        }
    }

    private WebResourceResponse hojaPdf(byte[] b, int cual) throws IOException {
        try (PdfRenderer r = abrirPdf(b); PdfRenderer.Page h = r.openPage(cual)) {
            int w = 1240, alto = Math.max(1, Math.round((float) w * h.getHeight() / h.getWidth()));
            Bitmap m = Bitmap.createBitmap(w, Math.min(alto, 4000), Bitmap.Config.ARGB_8888);
            m.eraseColor(Color.WHITE);
            h.render(m, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
            ByteArrayOutputStream s = new ByteArrayOutputStream();
            m.compress(Bitmap.CompressFormat.JPEG, 88, s);
            return respuesta(200, "image/jpeg", new ByteArrayInputStream(s.toByteArray()));
        }
    }

    // ---- fotos, archivos y cámara

    private final class Ventana extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> listo, FileChooserParams p) {
            if (eligiendo != null) eligiendo.onReceiveValue(null);
            eligiendo = listo;
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            String[] tipos = p.getAcceptTypes();
            if (tipos.length == 1 && tipos[0].contains("/")) i.setType(tipos[0]);
            else if (tipos.length > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, tipos);
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try {
                startActivityForResult(i, ELEGIR);
            } catch (ActivityNotFoundException x) {
                eligiendo = null;
                return false;
            }
            return true;
        }

        @Override
        public void onPermissionRequest(PermissionRequest p) {
            boolean camara = false;
            for (String r : p.getResources()) camara |= PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r);
            if (!camara || !p.getOrigin().toString().startsWith(CASA.substring(0, CASA.length() - 1))) {
                p.deny();
            } else if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                p.grant(new String[] {PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            } else {
                pidiendo = p;
                requestPermissions(new String[] {Manifest.permission.CAMERA}, CAMARA);
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int que, String[] cuales, int[] como) {
        boolean si = como.length > 0 && como[0] == PackageManager.PERMISSION_GRANTED;
        if (que == CAMARA && pidiendo != null) {
            if (si) pidiendo.grant(new String[] {PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else pidiendo.deny();
            pidiendo = null;
        }
        if (que == AVISOS) decir("permisos", "{}");
    }

    void pedirAvisos() {
        if (android.os.Build.VERSION.SDK_INT >= 33) requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, AVISOS);
        else decir("permisos", "{}");
    }

    void guardarComo(String nombre, String tipo) {
        startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(tipo).putExtra(Intent.EXTRA_TITLE, nombre), GUARDAR);
    }

    @Override
    protected void onActivityResult(int que, int como, Intent d) {
        if (que == ELEGIR && eligiendo != null) {
            Uri[] r = null;
            if (como == RESULT_OK && d != null) {
                ClipData c = d.getClipData();
                if (c != null) {
                    r = new Uri[c.getItemCount()];
                    for (int i = 0; i < r.length; i++) r[i] = c.getItemAt(i).getUri();
                } else if (d.getData() != null) {
                    r = new Uri[] {d.getData()};
                }
            }
            eligiendo.onReceiveValue(r);
            eligiendo = null;
        }
        if (que == GUARDAR) {
            boolean si = como == RESULT_OK && d != null && d.getData() != null && telefono.abrirSalida(d.getData());
            decir("documento", "{\"ok\":" + si + "}");
        }
    }

    // ---- cómo se abrió la app: desde un aviso, el botón de inicio, un atajo o «Compartir»

    private void leerPedido(Intent i) {
        pedido = null;
        if (i == null) return;
        try {
            if (Intent.ACTION_SEND.equals(i.getAction()) || Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) {
                ArrayList<Uri> l = new ArrayList<>();
                if (Intent.ACTION_SEND.equals(i.getAction())) l.add((Uri) i.getParcelableExtra(Intent.EXTRA_STREAM));
                else if (i.getParcelableArrayListExtra(Intent.EXTRA_STREAM) != null) for (Object u : i.getParcelableArrayListExtra(Intent.EXTRA_STREAM)) l.add((Uri) u);
                recibidos.clear();
                JSONArray tipos = new JSONArray();
                for (Uri u : l) {
                    if (u == null || recibidos.size() >= 20) continue;
                    try (InputStream e = getContentResolver().openInputStream(u)) {
                        byte[] b = Disco.todo(e);
                        if (b.length > MAXIMO) continue;
                        recibidos.add(b);
                        tipos.put(String.valueOf(getContentResolver().getType(u)));
                    } catch (IOException | SecurityException x) {
                        // esa foto no se pudo leer; las demás sí
                    }
                }
                pedido = new JSONObject().put("recibidos", tipos);
            } else if (i.getStringExtra("ir") != null) {
                pedido = new JSONObject().put("ir", i.getStringExtra("ir"));
            } else if (i.getData() != null && "app".equals(i.getData().getScheme())) {
                pedido = new JSONObject().put("ir", i.getData().getSchemeSpecificPart());
            }
        } catch (JSONException x) {
            throw new IllegalStateException(x);
        }
    }

    synchronized String tomarPedido() {
        String r = pedido == null ? "" : pedido.toString();
        pedido = null;
        return r;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        leerPedido(i);
        if (pedido != null) decir("pedido", "{}");
    }

    /** Con clave puesta, la lista de apps recientes muestra el ícono y no la última pantalla. */
    void taparRecientes() {
        if (android.os.Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(!Cofre.de(this).tieneClave());
    }

    // ---- ir y volver

    /** Le cuenta algo a la página. */
    void decir(final String que, final String datos) {
        mano.post(new Runnable() {
            @Override
            public void run() {
                if (web != null) web.evaluateJavascript("window.telefonoDice&&telefonoDice(" + JSONObject.quote(que) + "," + datos + ")", null);
            }
        });
    }

    private void cerrarZona() {
        Cofre c = Cofre.de(this);
        if (!c.abierto()) return;
        c.cerrar();
        decir("cerrado", "{}");
    }

    @Override
    protected void onStart() {
        super.onStart();
        mano.removeCallbacks(cerrar);
        taparRecientes();
        if (!soloEmergencia() && fuera > 0 && SystemClock.elapsedRealtime() - fuera >= SE_CIERRA) cerrarZona();
        fuera = 0;
        if (!soloEmergencia()) Escucha.poner(new Runnable() {
            @Override
            public void run() {
                decir("aviso", "{}");
            }
        });
        decir("vuelta", "{}");
    }

    @Override
    protected void onStop() {
        fuera = SystemClock.elapsedRealtime();
        if (!soloEmergencia()) {
            mano.postDelayed(cerrar, SE_CIERRA);
            Escucha.poner(null);
        }
        decir("pausa", "{}");
        super.onStop();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.telefonoAtras?telefonoAtras():false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String r) {
                if (!"true".equals(r)) moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (isFinishing() && !soloEmergencia()) Cofre.de(this).cerrar();
        web.destroy();
        web = null;
        super.onDestroy();
    }
}
