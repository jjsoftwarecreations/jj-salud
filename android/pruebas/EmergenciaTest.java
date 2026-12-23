package com.jjsoftwarecreations.nucleo;

import static com.jjsoftwarecreations.nucleo.Aparato.CASA;
import static com.jjsoftwarecreations.nucleo.Aparato.b;
import static com.jjsoftwarecreations.nucleo.Aparato.pide;
import static com.jjsoftwarecreations.nucleo.Aparato.privado;
import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import android.app.AlarmManager;
import android.app.Application;
import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.os.Looper;
import android.os.UserManager;
import android.service.notification.StatusBarNotification;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowPackageManager;

import java.time.Duration;

/** Lo propio de JJ Salud: la emergencia abre con el teléfono bloqueado, y desde ahí no se llega a la historia. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class EmergenciaTest {
    /** ActivityInfo.FLAG_SHOW_WHEN_LOCKED, que el SDK no publica. */
    private static final int SE_VE_BLOQUEADO = 0x800000;
    private final byte[] clave = Cofre.azar(32), palabras = Cofre.azar(32);
    private Application app;

    @Before
    public void conHistoria() throws Exception {
        app = Aparato.limpio();
        Cofre c = Cofre.de(app);
        c.estrenar(clave, palabras);
        c.guardar("cerrada", "datos.json", b("historia privada"));
        c.guardar("cerrada", "receta.jpg", new byte[] {7, 7});
        c.guardar("abierta", "abierto.json", b("la tarjeta"));
    }

    private interface Intento {
        void hacer() throws Exception;
    }

    private static void rechaza(String que, Intento i) throws Exception {
        try {
            i.hacer();
        } catch (Cofre.Cerrado bien) {
            return;
        }
        fail("se pudo: " + que);
    }

    @Test
    public void desdeLaPantallaDeBloqueoNoSeLlegaALaHistoria() throws Exception {
        // La app está abierta por detrás, con la zona cerrada recién destrancada: el peor caso.
        Principal dueno = Robolectric.buildActivity(Principal.class).setup().get();
        assertEquals(200, pide(dueno, CASA + "datos/cerrada/receta.jpg").getStatusCode());

        ActivityController<EmergenciaActivity> control = Robolectric.buildActivity(EmergenciaActivity.class).setup();
        EmergenciaActivity e = control.get();
        final Telefono t = privado(e, "telefono");
        assertTrue(t.soloEmergencia());
        assertFalse(t.abierto());
        assertEquals("la tarjeta", t.leer("abierta", "abierto.json"));
        assertEquals(200, pide(e, CASA + "index.html").getStatusCode());
        assertEquals(404, pide(e, CASA + "datos/cerrada/receta.jpg").getStatusCode());
        assertEquals(404, pide(e, CASA + "pdf/cerrada/receta.jpg/0").getStatusCode());

        rechaza("leer", () -> t.leer("cerrada", "datos.json"));
        rechaza("ver la lista", () -> t.lista("cerrada"));
        rechaza("borrar", () -> t.borrar("cerrada", "datos.json"));
        rechaza("contar hojas", () -> t.hojas("cerrada", "receta.jpg"));
        rechaza("probar claves", () -> t.abrirCon("clave", Telefono.b64(clave)));
        rechaza("cambiar la clave", () -> t.cambiarLlave("clave", Telefono.b64(palabras)));
        rechaza("ver las copias", t::copias);
        rechaza("volver a una copia", () -> t.volverACopia("1"));
        rechaza("vaciar", t::vaciar);
        rechaza("quitar la huella", t::sinHuella);
        assertEquals("cerrado", t.guardar("cerrada", "datos.json", "pisado"));
        assertEquals("cerrado", t.programar("[]"));

        // Cerrar la emergencia no cierra la app de su dueño, que sigue donde estaba.
        control.pause().stop().destroy();
        assertTrue(Cofre.de(app).abierto());
        assertArrayEquals(b("historia privada"), Cofre.de(app).leer("cerrada", "datos.json"));
    }

    @Test
    public void elAvisoDeLaPantallaDeBloqueoAbreSinPinYVuelveAlReiniciar() throws Exception {
        Telefono t = privado(Robolectric.buildActivity(Principal.class).setup().get(), "telefono");
        NotificationManager n = app.getSystemService(NotificationManager.class);
        t.avisoFijo(true);
        Aparato.apagarYEncender(app);
        new ReceptorAviso().onReceive(app, new Intent(Intent.ACTION_LOCKED_BOOT_COMPLETED));
        assertEquals("antes del primer desbloqueo no podría abrir nada", 0, n.getActiveNotifications().length);
        Shadows.shadowOf(app.getSystemService(UserManager.class)).setUserUnlocked(true);
        new ReceptorAviso().onReceive(app, new Intent(Intent.ACTION_BOOT_COMPLETED));

        StatusBarNotification[] l = n.getActiveNotifications();
        assertEquals(1, l.length);
        Notification a = l[0].getNotification();
        assertEquals(Notification.VISIBILITY_PUBLIC, a.visibility);
        assertTrue((a.flags & Notification.FLAG_ONGOING_EVENT) != 0);
        assertNull("un botón que abre una pantalla pide el PIN: se toca el aviso entero", a.actions);

        a.contentIntent.send();
        Intent abre = Shadows.shadowOf(app).getNextStartedActivity();
        assertEquals(EmergenciaActivity.class.getName(), abre.getComponent().getClassName());
        assertEquals("emergencia", abre.getStringExtra("ir"));
        ActivityInfo ventana = app.getPackageManager().getActivityInfo(new ComponentName(app, EmergenciaActivity.class), 0);
        assertTrue("sin esto, Android pide el PIN antes de abrirla", (ventana.flags & SE_VE_BLOQUEADO) != 0);
        t.avisoFijo(false);
        assertEquals(0, n.getActiveNotifications().length);
    }

    private void instalarMarcador(String paquete, String clase) throws Exception {
        PackageInfo p = new PackageInfo();
        p.packageName = paquete;
        p.applicationInfo = new ApplicationInfo();
        p.applicationInfo.packageName = paquete;
        p.applicationInfo.flags = ApplicationInfo.FLAG_SYSTEM | ApplicationInfo.FLAG_INSTALLED;
        ShadowPackageManager m = Shadows.shadowOf(app.getPackageManager());
        m.installPackage(p);
        ComponentName c = new ComponentName(paquete, clase);
        m.addActivityIfNotPresent(c);
        IntentFilter f = new IntentFilter("android.intent.action.DIAL_EMERGENCY");
        f.addCategory(Intent.CATEGORY_DEFAULT);
        f.addDataScheme("tel");
        m.addIntentFilterForActivity(c, f);
    }

    /** Con dos marcadores, un pedido sin nombre abriría «¿Con cuál?», y bloqueado eso no se puede mostrar. */
    @Test
    public void bloqueadoEl911AbreElMarcadorDeEmergencia() throws Exception {
        instalarMarcador("com.otra.marcadora", "com.otra.marcadora.Emergencia");
        instalarMarcador("com.android.phone", "com.android.phone.EmergencyDialer");
        Shadows.shadowOf(app.getSystemService(KeyguardManager.class)).setKeyguardLocked(true);
        EmergenciaActivity e = Robolectric.buildActivity(EmergenciaActivity.class).setup().get();
        Telefono t = privado(e, "telefono");
        assertTrue(t.bloqueado());
        t.llamar("911");
        Intent i = Shadows.shadowOf(e).getNextStartedActivity();
        assertNotNull(i);
        assertEquals("el marcador que Android abre sin desbloquear", "android.intent.action.DIAL_EMERGENCY", i.getAction());
        assertEquals(new ComponentName("com.android.phone", "com.android.phone.EmergencyDialer"), i.getComponent());
        assertEquals("tel:911", i.getDataString());

        Shadows.shadowOf(app.getSystemService(KeyguardManager.class)).setKeyguardLocked(false);
        t.llamar("911");
        assertEquals("desbloqueado, el marcador normal: la llamada la aprieta la persona", Intent.ACTION_DIAL, Shadows.shadowOf(e).getNextStartedActivity().getAction());
    }

    @Test
    public void laHistoriaSeCierraALosDosMinutosDeSalir() throws Exception {
        ActivityController<Principal> p = Robolectric.buildActivity(Principal.class).setup();
        assertTrue(Cofre.de(app).abierto());

        p.pause().stop();
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(90));
        assertTrue("volver antes no pide la clave", Cofre.de(app).abierto());
        p.restart().resume();
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMinutes(10));
        assertTrue("en uso no se cierra", Cofre.de(app).abierto());

        p.pause().stop();
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(121));
        assertFalse(Cofre.de(app).abierto());
        assertTrue(Cofre.de(app).abrir("clave", clave));
        assertArrayEquals(b("historia privada"), Cofre.de(app).leer("cerrada", "datos.json"));
    }

    @Test
    public void vaciarNoDejaNada() throws Exception {
        Telefono t = privado(Robolectric.buildActivity(Principal.class).setup().get(), "telefono");
        t.avisoFijo(true);
        t.programar("[{\"id\":\"t-1\",\"cuando\":" + (Reloj.fijada + 60_000) + ",\"titulo\":\"Rosa, 1 cápsula\",\"si\":\"Tomada\"}]");
        assertNotNull(app.getSystemService(AlarmManager.class).getNextAlarmClock());
        Copias.hacer(app);

        t.vaciar();
        assertFalse(t.tieneClave());
        assertNull(t.leer("abierta", "abierto.json"));
        assertNull(app.getSystemService(AlarmManager.class).getNextAlarmClock());
        assertEquals(0, app.getSystemService(NotificationManager.class).getActiveNotifications().length);
        assertEquals("[]", Copias.lista(app));
    }
}
