package com.jjsoftwarecreations.nucleo;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.SecureRandom;
import java.util.Arrays;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Los archivos de la app, cifrados uno por uno con AES-256-GCM.
 *
 * Hay dos zonas. La abierta usa una llave que vive en el chip del teléfono y se abre sola. La cerrada tiene otra
 * llave, que solo aparece con la clave de la persona, sus doce palabras o su huella; mientras tanto no se puede leer.
 */
final class Cofre {
    static final String ABIERTA = "abierta", CERRADA = "cerrada";
    private static final int IV = 12, FIRMA = 128;
    private static Cofre uno;

    private final File raiz;
    private byte[] llaveAbierta, llaveCerrada;

    private Cofre(Context c) {
        raiz = new File(c.getFilesDir(), "cofre");
    }

    static synchronized Cofre de(Context c) {
        if (uno == null) uno = new Cofre(c.getApplicationContext());
        return uno;
    }

    static final class Cerrado extends RuntimeException {
        Cerrado() {
            super("cerrado");
        }
    }

    // ---- archivos

    synchronized void guardar(String zona, String nombre, byte[] datos) {
        Disco.escribir(archivo(zona, nombre), cifrar(llave(zona), datos, firma(zona, nombre)));
    }

    /** null si no existe. */
    synchronized byte[] leer(String zona, String nombre) {
        byte[] b = Disco.leerBytes(archivo(zona, nombre));
        return b == null ? null : descifrar(llave(zona), b, firma(zona, nombre));
    }

    synchronized void borrar(String zona, String nombre) {
        File f = archivo(zona, nombre);
        if (f.isFile() && !f.delete()) throw new IllegalStateException("no se pudo borrar");
    }

    synchronized JSONObject lista(String zona) throws JSONException {
        JSONObject r = new JSONObject();
        File[] l = new File(raiz, zona).listFiles();
        if (l != null) for (File f : l) if (!f.getName().endsWith(".nuevo") && !f.getName().startsWith("_")) r.put(f.getName(), f.length() - IV - FIRMA / 8);
        return r;
    }

    private File archivo(String zona, String nombre) {
        if (!ABIERTA.equals(zona) && !CERRADA.equals(zona) || !nombre.matches("[A-Za-z0-9][A-Za-z0-9._-]{0,120}")) throw new IllegalArgumentException("nombre");
        return new File(new File(raiz, zona), nombre);
    }

    /** El nombre entra en la firma: cambiar un archivo por otro se nota. */
    private static byte[] firma(String zona, String nombre) {
        return (zona + "/" + nombre).getBytes(StandardCharsets.UTF_8);
    }

    // ---- llaves

    private byte[] llave(String zona) {
        if (CERRADA.equals(zona)) {
            if (llaveCerrada == null) throw new Cerrado();
            return llaveCerrada;
        }
        if (llaveAbierta == null) {
            File f = new File(raiz, "llave");
            byte[] b = Disco.leerBytes(f);
            if (b == null) {
                llaveAbierta = azar(32);
                Disco.escribir(f, cifrarCon(delChip("cofre", false), llaveAbierta));
            } else {
                llaveAbierta = descifrarCon(delChip("cofre", false), b);
            }
        }
        return llaveAbierta;
    }

    synchronized boolean abierto() {
        return llaveCerrada != null;
    }

    synchronized void cerrar() {
        if (llaveCerrada != null) Arrays.fill(llaveCerrada, (byte) 0);
        llaveCerrada = null;
    }

    /** ¿Ya tiene clave? */
    synchronized boolean tieneClave() {
        return envoltura("clave").isFile();
    }

    /** La primera vez: crea la llave de la zona cerrada y la guarda envuelta con la de la clave y la de las palabras. */
    synchronized void estrenar(byte[] deClave, byte[] dePalabras) {
        if (tieneClave()) throw new IllegalStateException("ya tiene clave");
        llaveCerrada = azar(32);
        Disco.escribir(envoltura("palabras"), cifrar(dePalabras, llaveCerrada, firma("envoltura", "palabras")));
        Disco.escribir(envoltura("clave"), cifrar(deClave, llaveCerrada, firma("envoltura", "clave")));
    }

    /** `con`: «clave» o «palabras». */
    synchronized boolean abrir(String con, byte[] llave) {
        byte[] b = Disco.leerBytes(envoltura(con));
        if (b == null) return false;
        try {
            llaveCerrada = descifrar(llave, b, firma("envoltura", con));
            return true;
        } catch (IllegalStateException x) {
            return false;
        }
    }

    /** Cambia la clave o las palabras. Lo guardado no se vuelve a cifrar: solo cambia la envoltura. */
    synchronized void cambiar(String con, byte[] llave) {
        if (llaveCerrada == null) throw new Cerrado();
        Disco.escribir(envoltura(con), cifrar(llave, llaveCerrada, firma("envoltura", con)));
    }

    synchronized boolean conHuella() {
        return envoltura("huella").isFile();
    }

    synchronized void sinHuella() {
        envoltura("huella").delete();
    }

    /** El cifrador que Android libera al reconocer la huella. null si la llave ya no sirve porque cambiaron las huellas. */
    synchronized Cipher paraHuella(boolean guardar) {
        try {
            SecretKey k = delChip("huella", true);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            if (guardar) c.init(Cipher.ENCRYPT_MODE, k);
            else c.init(Cipher.DECRYPT_MODE, k, new GCMParameterSpec(FIRMA, Arrays.copyOf(Disco.leerBytes(envoltura("huella")), IV)));
            return c;
        } catch (GeneralSecurityException x) {
            sinHuella();
            try {
                KeyStore chip = KeyStore.getInstance("AndroidKeyStore");
                chip.load(null);
                chip.deleteEntry("huella");
            } catch (GeneralSecurityException | java.io.IOException y) {
                // si no se puede quitar, la próxima vez se intenta de nuevo
            }
            return null;
        }
    }

    synchronized boolean terminarHuella(Cipher c, boolean guardar) {
        try {
            if (guardar) {
                if (llaveCerrada == null) return false;
                byte[] z = c.doFinal(llaveCerrada), b = Arrays.copyOf(c.getIV(), IV + z.length);
                System.arraycopy(z, 0, b, IV, z.length);
                Disco.escribir(envoltura("huella"), b);
            } else {
                byte[] b = Disco.leerBytes(envoltura("huella"));
                llaveCerrada = c.doFinal(b, IV, b.length - IV);
            }
            return true;
        } catch (GeneralSecurityException x) {
            return false;
        }
    }

    /** Deja la app como recién instalada. */
    synchronized void vaciar() {
        cerrar();
        llaveAbierta = null;
        borrarTodo(raiz);
    }

    private static void borrarTodo(File f) {
        File[] l = f.listFiles();
        if (l != null) for (File x : l) borrarTodo(x);
        f.delete();
    }

    private File envoltura(String con) {
        return new File(raiz, "envoltura_" + con);
    }

    private static SecretKey delChip(String nombre, boolean conHuella) {
        try {
            KeyStore chip = KeyStore.getInstance("AndroidKeyStore");
            chip.load(null);
            SecretKey k = (SecretKey) chip.getKey(nombre, null);
            if (k != null) return k;
            KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            g.init(new KeyGenParameterSpec.Builder(nombre, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .setKeySize(256).setUserAuthenticationRequired(conHuella).build());
            return g.generateKey();
        } catch (GeneralSecurityException | java.io.IOException x) {
            throw new IllegalStateException(x);
        }
    }

    // ---- AES-256-GCM: [iv de 12][cifrado y firma]

    static byte[] azar(int n) {
        byte[] b = new byte[n];
        new SecureRandom().nextBytes(b);
        return b;
    }

    static byte[] cifrar(byte[] llave, byte[] datos, byte[] firma) {
        try {
            byte[] iv = azar(IV);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(llave, "AES"), new GCMParameterSpec(FIRMA, iv));
            c.updateAAD(firma);
            byte[] r = Arrays.copyOf(iv, IV + c.getOutputSize(datos.length));
            c.doFinal(datos, 0, datos.length, r, IV);
            return r;
        } catch (GeneralSecurityException x) {
            throw new IllegalStateException(x);
        }
    }

    static byte[] descifrar(byte[] llave, byte[] b, byte[] firma) {
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(llave, "AES"), new GCMParameterSpec(FIRMA, b, 0, IV));
            c.updateAAD(firma);
            return c.doFinal(b, IV, b.length - IV);
        } catch (GeneralSecurityException x) {
            throw new IllegalStateException(x);
        }
    }

    private static byte[] cifrarCon(SecretKey k, byte[] datos) {
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, k);
            byte[] z = c.doFinal(datos), b = Arrays.copyOf(c.getIV(), IV + z.length);
            System.arraycopy(z, 0, b, IV, z.length);
            return b;
        } catch (GeneralSecurityException x) {
            throw new IllegalStateException(x);
        }
    }

    private static byte[] descifrarCon(SecretKey k, byte[] b) {
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, k, new GCMParameterSpec(FIRMA, b, 0, IV));
            return c.doFinal(b, IV, b.length - IV);
        } catch (GeneralSecurityException x) {
            throw new IllegalStateException(x);
        }
    }

    static byte[] deB64(String t) {
        return Base64.decode(t, Base64.DEFAULT);
    }
}
