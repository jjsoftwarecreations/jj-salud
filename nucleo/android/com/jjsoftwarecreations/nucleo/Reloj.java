package com.jjsoftwarecreations.nucleo;

/** La hora actual. Las pruebas la adelantan para vivir 48 horas en un segundo. */
final class Reloj {
    static long fijada;

    private Reloj() { }

    static long ahora() {
        return fijada > 0 ? fijada : System.currentTimeMillis();
    }
}
