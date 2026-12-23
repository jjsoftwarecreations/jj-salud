package com.jjsoftwarecreations.nucleo;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/** Presta a otra app solo el archivo que la persona decidió compartir. Son copias, y se borran al volver a abrir la app. */
public final class Compartidos extends ContentProvider {
    static File carpeta(Context c) {
        return new File(c.getCacheDir(), "compartir");
    }

    static Uri poner(Context c, String nombre, byte[] datos) {
        String limpio = nombre.replaceAll("[^\\p{L}\\p{N}._ -]", "").trim();
        Disco.escribir(new File(carpeta(c), limpio), datos);
        return new Uri.Builder().scheme("content").authority(c.getPackageName() + ".compartidos").appendPath(limpio).build();
    }

    static void limpiar(Context c) {
        File[] l = carpeta(c).listFiles();
        if (l != null) for (File f : l) f.delete();
    }

    private File archivo(Uri u) throws FileNotFoundException {
        File f = new File(carpeta(getContext()), new File(u.getLastPathSegment()).getName());
        if (!f.isFile()) throw new FileNotFoundException();
        return f;
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri u, String modo) throws FileNotFoundException {
        return ParcelFileDescriptor.open(archivo(u), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public String getType(Uri u) {
        String n = u.getLastPathSegment().toLowerCase(java.util.Locale.ROOT);
        return n.endsWith(".pdf") ? "application/pdf" : n.endsWith(".jpg") ? "image/jpeg" : n.endsWith(".txt") ? "text/plain" : "application/octet-stream";
    }

    @Override
    public Cursor query(Uri u, String[] columnas, String s, String[] a, String o) {
        try {
            File f = archivo(u);
            MatrixCursor c = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
            c.addRow(new Object[] {f.getName(), f.length()});
            return c;
        } catch (FileNotFoundException x) {
            return null;
        }
    }

    @Override
    public Uri insert(Uri u, ContentValues v) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int delete(Uri u, String s, String[] a) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int update(Uri u, ContentValues v, String s, String[] a) {
        throw new UnsupportedOperationException();
    }
}
