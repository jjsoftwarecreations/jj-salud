package com.jjsoftwarecreations.nucleo;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Recibe la hora de sonar, la respuesta desde el aviso y los cambios del teléfono que obligan a programar de nuevo. */
public final class ReceptorAviso extends BroadcastReceiver {
    static final String SONAR = "nucleo.SONAR";
    static final String CONTESTAR = "nucleo.CONTESTAR";
    static final String COPIAR = "nucleo.COPIAR";

    @Override
    public void onReceive(Context c, Intent i) {
        long ahora = Reloj.ahora();
        if (CONTESTAR.equals(i.getAction())) {
            Agenda.contestar(c, i.getStringExtra("id"), i.getStringExtra("valor"), i.getStringExtra("motivo"), ahora);
            Escucha.avisar();
        } else if (COPIAR.equals(i.getAction())) {
            Copias.hacer(c);
        } else {
            // SONAR, arranque, app actualizada, cambio de hora o de zona, permiso de alarmas exactas
            if (!SONAR.equals(i.getAction())) {
                Avisos.ponerFijo(c);
                Copias.programar(c);
            }
            Agenda.sonar(c, ahora);
            Escucha.avisar();
        }
    }
}
