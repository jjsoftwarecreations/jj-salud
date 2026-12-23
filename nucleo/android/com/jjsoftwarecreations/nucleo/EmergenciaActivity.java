package com.jjsoftwarecreations.nucleo;

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

/** Abre las guías y la tarjeta con el teléfono bloqueado. Lo privado, aquí, no existe. */
public final class EmergenciaActivity extends Principal {
    @Override
    protected void onCreate(Bundle b) {
        if (Build.VERSION.SDK_INT >= 27) setShowWhenLocked(true);
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED);
        super.onCreate(b);
    }

    @Override
    protected boolean soloEmergencia() {
        return true;
    }
}
