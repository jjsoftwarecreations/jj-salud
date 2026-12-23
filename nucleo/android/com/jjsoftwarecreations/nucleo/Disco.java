package com.jjsoftwarecreations.nucleo;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Escribe todo o nada: si el teléfono se apaga a la mitad, queda completo lo que había antes. */
final class Disco {
    private Disco() { }

    static void escribir(File destino, byte[] datos) {
        File nuevo = new File(destino.getPath() + ".nuevo");
        try {
            File carpeta = destino.getParentFile();
            if (carpeta != null && !carpeta.isDirectory() && !carpeta.mkdirs()) throw new IOException("sin carpeta");
            try (FileOutputStream s = new FileOutputStream(nuevo)) {
                s.write(datos);
                s.flush();
                s.getFD().sync();
            }
            if (!nuevo.renameTo(destino)) throw new IOException("no se pudo reemplazar " + destino.getName());
        } catch (IOException x) {
            nuevo.delete();
            throw new IllegalStateException(x);
        }
    }

    static void escribir(File destino, String texto) {
        escribir(destino, texto.getBytes(StandardCharsets.UTF_8));
    }

    /** null si no existe. */
    static byte[] leerBytes(File origen) {
        if (!origen.isFile()) return null;
        try (InputStream e = new FileInputStream(origen)) {
            return todo(e);
        } catch (IOException x) {
            throw new IllegalStateException(x);
        }
    }

    static String leer(File origen) {
        byte[] b = leerBytes(origen);
        return b == null ? null : new String(b, StandardCharsets.UTF_8);
    }

    static byte[] todo(InputStream e) throws IOException {
        ByteArrayOutputStream s = new ByteArrayOutputStream();
        copiar(e, s);
        return s.toByteArray();
    }

    static void copiar(InputStream e, OutputStream s) throws IOException {
        byte[] trozo = new byte[64 * 1024];
        int n;
        while ((n = e.read(trozo)) > 0) s.write(trozo, 0, n);
    }
}
