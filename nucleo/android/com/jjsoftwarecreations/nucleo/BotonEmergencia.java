package com.jjsoftwarecreations.nucleo;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

/** El botón rojo en la pantalla de inicio del teléfono. */
public final class BotonEmergencia extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] cuales) {
        String p = c.getPackageName();
        for (int id : cuales) {
            RemoteViews v = new RemoteViews(p, c.getResources().getIdentifier("boton_emergencia", "layout", p));
            v.setOnClickPendingIntent(c.getResources().getIdentifier("boton", "id", p), abrir(c));
            m.updateAppWidget(id, v);
        }
    }

    static PendingIntent abrir(Context c) {
        Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        i.setData(Uri.parse("app:emergencia")).putExtra("ir", "emergencia").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 3, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
