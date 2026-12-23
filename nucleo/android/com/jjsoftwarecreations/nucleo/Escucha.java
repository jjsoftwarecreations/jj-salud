package com.jjsoftwarecreations.nucleo;

/** Si la app está abierta cuando algo suena o se contesta, se entera para redibujar. */
final class Escucha {
    private static Runnable quien;

    private Escucha() { }

    static void poner(Runnable r) {
        quien = r;
    }

    static void avisar() {
        if (quien != null) quien.run();
    }
}
