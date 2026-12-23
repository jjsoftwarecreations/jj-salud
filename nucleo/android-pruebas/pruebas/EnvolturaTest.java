package com.jjsoftwarecreations.nucleo;

import static com.jjsoftwarecreations.nucleo.Aparato.CASA;
import static com.jjsoftwarecreations.nucleo.Aparato.b;
import static com.jjsoftwarecreations.nucleo.Aparato.enDisco;
import static com.jjsoftwarecreations.nucleo.Aparato.pide;
import static com.jjsoftwarecreations.nucleo.Aparato.privado;
import static com.jjsoftwarecreations.nucleo.Aparato.reiniciar;
import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import android.app.AlarmManager;
import android.app.Application;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;

import org.json.JSONArray;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowActivity;
import org.robolectric.shadows.ShadowAppWidgetManager;

import java.io.File;
import java.nio.charset.StandardCharsets;

/** La parte de Android que comparten las apps: cifrado, alarmas, copias y lo que puede pedir la página. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class EnvolturaTest {
    private Application app;

    @Before
    public void limpio() throws Exception {
        app = Aparato.limpio();
    }

    private Principal abrir() {
        return Robolectric.buildActivity(Principal.class).setup().get();
    }

    private String leer(String nombre) {
        return new String(Cofre.de(app).leer("abierta", nombre), StandardCharsets.UTF_8);
    }

    @Test
    public void loGuardadoVaCifradoYVuelveIgual() throws Exception {
        Cofre c = Cofre.de(app);
        c.guardar("abierta", "datos.json", b("{\"nombre\":\"Luna\"}"));
        String crudo = new String(Disco.leerBytes(enDisco(app, "abierta/datos.json")), StandardCharsets.ISO_8859_1);
        assertFalse(crudo.contains("Luna"));
        assertFalse(crudo.contains("nombre"));

        reiniciar();
        assertEquals("{\"nombre\":\"Luna\"}", leer("datos.json"));
        assertNull(Cofre.de(app).leer("abierta", "noesta.jpg"));
        assertEquals(17, Cofre.de(app).lista("abierta").getInt("datos.json"));
    }

    @Test
    public void siTocanUnArchivoOLoCambianPorOtroSeNota() {
        Cofre c = Cofre.de(app);
        c.guardar("abierta", "a.jpg", b("uno"));
        c.guardar("abierta", "b.jpg", b("dos"));
        byte[] x = Disco.leerBytes(enDisco(app, "abierta/a.jpg"));
        Disco.escribir(enDisco(app, "abierta/b.jpg"), x);
        try {
            c.leer("abierta", "b.jpg");
            fail("aceptó un archivo cambiado por otro");
        } catch (IllegalStateException bien) {
            // se esperaba
        }
        x[x.length - 1] ^= 1;
        Disco.escribir(enDisco(app, "abierta/a.jpg"), x);
        try {
            c.leer("abierta", "a.jpg");
            fail("aceptó un archivo tocado");
        } catch (IllegalStateException bien) {
            // se esperaba
        }
        for (String malo : new String[] {"../x", "a/b", "", ".oculto", "_x", "a\0b"}) {
            try {
                c.leer("abierta", malo);
                fail("aceptó el nombre " + malo);
            } catch (IllegalArgumentException bien) {
                // se esperaba
            }
        }
    }

    @Test
    public void laZonaCerradaSoloAbreConSuClaveOSusPalabras() throws Exception {
        byte[] clave = Cofre.azar(32), palabras = Cofre.azar(32), nueva = Cofre.azar(32);
        Cofre c = Cofre.de(app);
        assertFalse(c.tieneClave());
        try {
            c.guardar("cerrada", "x", b("x"));
            fail("guardó en una zona sin llave");
        } catch (Cofre.Cerrado bien) {
            // se esperaba
        }
        c.estrenar(clave, palabras);
        c.guardar("cerrada", "datos.json", b("privado"));

        reiniciar();
        c = Cofre.de(app);
        assertTrue(c.tieneClave());
        assertFalse(c.abierto());
        try {
            c.leer("cerrada", "datos.json");
            fail("leyó con la zona cerrada");
        } catch (Cofre.Cerrado bien) {
            // se esperaba
        }
        assertFalse(c.abrir("clave", palabras));
        assertFalse(c.abierto());
        assertTrue(c.abrir("clave", clave));
        assertEquals("privado", new String(c.leer("cerrada", "datos.json")));

        c.cambiar("clave", nueva);
        c.cerrar();
        assertFalse(c.abrir("clave", clave));
        assertTrue(c.abrir("clave", nueva));
        c.cerrar();
        assertTrue(c.abrir("palabras", palabras));
        assertEquals("privado", new String(c.leer("cerrada", "datos.json")));
        try {
            c.estrenar(clave, palabras);
            fail("pisó la llave que ya había");
        } catch (IllegalStateException bien) {
            // se esperaba
        }
        c.vaciar();
        assertFalse(c.tieneClave());
        assertEquals(0, c.lista("abierta").length());
    }

    @Test
    public void laPaginaSoloRecibeLoSuyo() throws Exception {
        Principal p = abrir();
        WebView v = privado(p, "web");
        assertEquals(CASA + "index.html", Shadows.shadowOf(v).getLastLoadedUrl());

        WebResourceResponse r = pide(p, CASA + "index.html");
        assertEquals(200, r.getStatusCode());
        assertEquals("text/html", r.getMimeType());
        String nombre = app.getApplicationInfo().loadLabel(app.getPackageManager()).toString();
        assertTrue(new String(Disco.todo(r.getData()), "UTF-8").contains(nombre));
        assertEquals("text/javascript", pide(p, CASA + "app.js").getMimeType());

        Cofre.de(app).guardar("abierta", "f.jpg", new byte[] {1, 2, 3});
        r = pide(p, CASA + "datos/abierta/f.jpg");
        assertEquals("image/jpeg", r.getMimeType());
        assertArrayEquals(new byte[] {1, 2, 3}, Disco.todo(r.getData()));

        String[] malos = {"no.html", "../classes.dex", "datos/abierta/no.jpg", "datos/cerrada/x.jpg", "datos/abierta/..%2F..%2Fllave", "recibido/9", "pdf/abierta/f.jpg/0"};
        for (String malo : malos) assertEquals(malo, 404, pide(p, CASA + malo).getStatusCode());
        assertEquals(404, pide(p, "https://ejemplo.com/index.html").getStatusCode());
        assertTrue("no se navega a otra página", Shadows.shadowOf(v).getWebViewClient().shouldOverrideUrlLoading(v, Aparato.pedido("https://ejemplo.com")));
    }

    @Test
    public void llamarCompartirYAbrirEnlaces() throws Exception {
        Principal p = abrir();
        Telefono t = privado(p, "telefono");
        ShadowActivity s = Shadows.shadowOf(p);

        t.llamar("099 000 0000");
        Intent i = s.getNextStartedActivity();
        assertEquals(Intent.ACTION_DIAL, i.getAction());
        assertEquals("tel:0990000000", i.getDataString());

        for (String malo : new String[] {"http://x.com", "intent://x#Intent;end", "file:///x"}) assertFalse(malo, t.abrirEnlace(malo));
        assertNull(s.getNextStartedActivity());
        assertTrue(t.abrirEnlace("https://wa.me/593990000000?text=Hola"));
        assertEquals(Intent.ACTION_VIEW, s.getNextStartedActivity().getAction());

        t.compartir("Ficha.pdf", "application/pdf", Base64.encodeToString(b("%PDF-hola"), Base64.NO_WRAP), "texto");
        Intent e = s.getNextStartedActivity().getParcelableExtra(Intent.EXTRA_INTENT);
        Uri u = e.getParcelableExtra(Intent.EXTRA_STREAM);
        assertEquals("content", u.getScheme());
        assertEquals(app.getPackageName() + ".compartidos", u.getAuthority());
        assertEquals("texto", e.getStringExtra(Intent.EXTRA_TEXT));
        assertTrue((e.getFlags() & Intent.FLAG_GRANT_READ_URI_PERMISSION) != 0);
        assertEquals("%PDF-hola", new String(Disco.todo(p.getContentResolver().openInputStream(u))));

        assertEquals("", t.guardar("abierta", "x.json", "{}"));
        assertEquals("{}", t.leer("abierta", "x.json"));
        assertNull(t.leer("abierta", "nada"));
        assertEquals("cerrado", t.guardar("cerrada", "x.json", "{}"));
        assertEquals("1.0", t.version());
    }

    @Test
    public void unaTomaSuenaYLaRespuestaLlegaALaApp() throws Exception {
        Telefono t = privado(abrir(), "telefono");
        long h = Reloj.fijada + 60_000;
        String toma = "{\"id\":\"t-r-0\",\"cuando\":" + h + ",\"titulo\":\"Luna, 2,5 ml\",\"texto\":\"Antibiótico, con comida\",\"pie\":\"La última de 14\",\"si\":\"Dada\",\"no\":\"No se la di\",\"pregunta\":\"¿Por qué no?\",\"motivos\":[\"La vomitó\"],\"ir\":\"receta/r\"}";
        String papel = "{\"id\":\"d-1\",\"cuando\":" + (h + 1000) + ",\"titulo\":\"Vence\",\"texto\":\"Pide la cita\",\"ir\":\"documento/1\"}";
        assertEquals("", t.programar("[" + toma + "," + papel + "]"));
        assertEquals(h, app.getSystemService(AlarmManager.class).getNextAlarmClock().getTriggerTime());

        Reloj.fijada = h;
        new ReceptorAviso().onReceive(app, new Intent(ReceptorAviso.SONAR));
        Reloj.fijada = h + 1000;
        new ReceptorAviso().onReceive(app, new Intent(ReceptorAviso.SONAR));
        assertEquals(3, app.getSystemService(NotificationManager.class).getActiveNotifications().length);

        Agenda.contestar(app, "t-r-0", "no", "La vomitó", h + 9000);
        JSONArray n = new JSONArray(t.notas());
        assertEquals(3, n.length());
        assertEquals("La vomitó", n.getJSONObject(2).getString("motivo"));
        t.recogidas(3);
        assertEquals("[]", t.notas());
        assertFalse("nada privado en el almacén que se abre sin desbloquear", new File(app.createDeviceProtectedStorageContext().getFilesDir(), "datos.json").exists());
    }

    @Test
    public void trasReiniciarLaAlarmaSuenaAunqueNadieDesbloquee() throws Exception {
        Telefono t = privado(abrir(), "telefono");
        long h = Reloj.fijada + 60_000;
        t.programar("[{\"id\":\"t-r-0\",\"cuando\":" + h + ",\"titulo\":\"Luna, 2,5 ml\",\"si\":\"Dada\",\"no\":\"No se la di\"}]");
        Aparato.apagarYEncender(app);
        assertNull(app.getPackageManager().getLaunchIntentForPackage(app.getPackageName()));
        assertNull(app.getSystemService(AlarmManager.class).getNextAlarmClock());

        new ReceptorAviso().onReceive(app, new Intent(Intent.ACTION_LOCKED_BOOT_COMPLETED));
        assertEquals(h, app.getSystemService(AlarmManager.class).getNextAlarmClock().getTriggerTime());
        Reloj.fijada = h;
        new ReceptorAviso().onReceive(app, new Intent(ReceptorAviso.SONAR));
        assertEquals(2, app.getSystemService(NotificationManager.class).getActiveNotifications().length);
        Agenda.contestar(app, "t-r-0", "si", "", h + 4000);
        assertEquals("si", new JSONArray(t.notas()).getJSONObject(1).getString("valor"));
    }

    /** A los avisos «silenciosos», muchos teléfonos los esconden de la pantalla de bloqueo. */
    @Test
    public void loQueQuedaEnLaPantallaDeBloqueoNoSuenaPeroSeVe() throws Exception {
        Telefono t = privado(abrir(), "telefono");
        t.avisoFijo(true);
        Avisos.canales(app);
        NotificationManager n = app.getSystemService(NotificationManager.class);
        for (String id : new String[] {"sin_contestar", "bloqueo"}) {
            NotificationChannel c = n.getNotificationChannel(id);
            assertEquals(id, NotificationManager.IMPORTANCE_DEFAULT, c.getImportance());
            assertNull(id, c.getSound());
            assertFalse(id, c.shouldVibrate());
        }
        assertEquals("los de la alarma, los recordatorios y esos dos", 4, n.getNotificationChannels().size());
    }

    @Test
    public void guardaUnaCopiaCadaMadrugadaYSoloLasUltimasSiete() throws Exception {
        Cofre.de(app).guardar("abierta", "datos.json", b("lunes"));
        for (int i = 0; i < 9; i++) {
            Reloj.fijada += 86_400_000L;
            if (i == 8) Cofre.de(app).guardar("abierta", "datos.json", b("martes"));
            new ReceptorAviso().onReceive(app, new Intent(ReceptorAviso.COPIAR));
        }
        JSONArray l = new JSONArray(Copias.lista(app));
        assertEquals(7, l.length());
        Copias.volver(app, l.getJSONObject(3).getString("id"));
        assertEquals("lunes", leer("datos.json"));
        Copias.volver(app, "../../x");
        assertEquals("lunes", leer("datos.json"));
    }

    @Test
    public void seAbreDesdeUnAvisoElBotonOCompartir() {
        Principal p = Robolectric.buildActivity(Principal.class, new Intent().putExtra("ir", "receta/ej")).setup().get();
        assertEquals("{\"ir\":\"receta\\/ej\"}", p.tomarPedido());
        assertEquals("", p.tomarPedido());

        Uri u = Compartidos.poner(app, "f.jpg", new byte[] {9, 9});
        p = Robolectric.buildActivity(Principal.class, new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, u)).create().get();
        assertTrue(p.tomarPedido().startsWith("{\"recibidos\":["));

        p = Robolectric.buildActivity(Principal.class, new Intent(Intent.ACTION_VIEW, Uri.parse("app:emergencia"))).setup().get();
        assertEquals("{\"ir\":\"emergencia\"}", p.tomarPedido());

        ShadowAppWidgetManager m = Shadows.shadowOf(AppWidgetManager.getInstance(app));
        int id = m.createWidget(BotonEmergencia.class, app.getResources().getIdentifier("boton_emergencia", "layout", app.getPackageName()));
        assertNotNull(m.getViewFor(id));
        m.getViewFor(id).performClick();
        Intent abre = Shadows.shadowOf(app).getNextStartedActivity();
        assertNotNull(abre);
        assertEquals("emergencia", abre.getStringExtra("ir"));
    }
}
