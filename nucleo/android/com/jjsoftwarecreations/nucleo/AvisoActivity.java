package com.jjsoftwarecreations.nucleo;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.os.Build;
import android.os.Bundle;
import android.content.res.ColorStateList;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** La pantalla que se enciende con la alarma, aunque el teléfono esté bloqueado. */
public final class AvisoActivity extends Activity {
    private LinearLayout caja;
    private String id;
    private int fondo, tinta, boton, botonTinta;
    private Typeface fuerte, texto;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        fondo = color("alarma_fondo");
        tinta = color("alarma_tinta");
        boton = color("alarma_boton");
        botonTinta = color("alarma_boton_tinta");
        fuerte = Typeface.createFromAsset(getAssets(), "fuentes/titulo.ttf");
        texto = Typeface.createFromAsset(getAssets(), "fuentes/texto.ttf");
        getWindow().setStatusBarColor(fondo);
        getWindow().setNavigationBarColor(fondo);
        boolean clara = luminancia(fondo) > .5;
        getWindow().getDecorView().setSystemUiVisibility(clara
                ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0) : 0);
        ScrollView rollo = new ScrollView(this);
        rollo.setFillViewport(true);
        rollo.setBackgroundColor(fondo);
        caja = new LinearLayout(this);
        caja.setOrientation(LinearLayout.VERTICAL);
        caja.setGravity(Gravity.CENTER_HORIZONTAL);
        caja.setPadding(dp(20), dp(28), dp(20), dp(24));
        rollo.addView(caja, new ScrollView.LayoutParams(-1, -1));
        setContentView(rollo);
        ver(getIntent().getStringExtra("id"));
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        ver(i.getStringExtra("id"));
    }

    private void ver(String cual) {
        JSONObject a = cual == null ? null : Agenda.buscar(this, cual);
        JSONArray esperan = Agenda.sinRespuesta(this);
        boolean sigue = false;
        for (int i = 0; i < esperan.length(); i++) sigue |= esperan.optJSONObject(i).optString("id").equals(cual);
        if (a == null || !sigue) {
            if (esperan.length() == 0) {
                finish();
                return;
            }
            a = esperan.optJSONObject(0);
        }
        id = a.optString("id");
        dibujar(a);
    }

    private void dibujar(final JSONObject a) {
        caja.removeAllViews();
        String hora = new SimpleDateFormat("H:mm", Locale.ROOT).format(new Date(a.optLong("cuando")));
        poner(letra(hora, 84, fuerte), 0);
        Bitmap cara = cara(a.optString("foto"));
        if (cara != null) {
            ImageView v = new ImageView(this);
            v.setImageBitmap(cara);
            v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(dp(172), dp(172));
            p.topMargin = dp(18);
            caja.addView(v, p);
        }
        poner(letra(a.optString("titulo"), 36, fuerte), 18);
        if (!a.optString("texto").isEmpty()) poner(letra(a.optString("texto"), 20, texto), 6);
        if (!a.optString("pie").isEmpty()) poner(letra(a.optString("pie"), 16, texto), 4);
        View aire = new View(this);
        caja.addView(aire, new LinearLayout.LayoutParams(1, 0, 1f));
        Button si = pulsador(a.optString("si"), 24, true);
        si.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                contestar("si", "");
            }
        });
        LinearLayout.LayoutParams ps = new LinearLayout.LayoutParams(-1, dp(74));
        ps.topMargin = dp(20);
        caja.addView(si, ps);
        LinearLayout fila = new LinearLayout(this);
        Button luego = pulsador("En 10 minutos", 16, false), no = pulsador(a.optString("no"), 16, false);
        luego.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                contestar("luego", "");
            }
        });
        no.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                porQue(a);
            }
        });
        LinearLayout.LayoutParams izq = new LinearLayout.LayoutParams(0, dp(54), 1f), der = new LinearLayout.LayoutParams(0, dp(54), 1f);
        izq.rightMargin = dp(5);
        der.leftMargin = dp(5);
        fila.addView(luego, izq);
        fila.addView(no, der);
        LinearLayout.LayoutParams pf = new LinearLayout.LayoutParams(-1, -2);
        pf.topMargin = dp(11);
        caja.addView(fila, pf);
    }

    /** «No»: antes de cerrar, pide el motivo. */
    private void porQue(JSONObject a) {
        Avisos.callar(this, id);
        caja.removeAllViews();
        poner(letra(a.optString("pregunta", "¿Por qué no?"), 32, fuerte), 24);
        JSONArray m = a.optJSONArray("motivos");
        for (int i = 0; m != null && i < m.length(); i++) {
            final String motivo = m.optString(i);
            Button b = pulsador(motivo, 19, false);
            b.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    contestar("no", motivo);
                }
            });
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(62));
            p.topMargin = dp(i == 0 ? 22 : 10);
            caja.addView(b, p);
        }
        Button volver = pulsador("Volver", 17, true);
        final JSONObject otra = a;
        volver.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                dibujar(otra);
            }
        });
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(58));
        p.topMargin = dp(24);
        caja.addView(volver, p);
    }

    private void contestar(String valor, String motivo) {
        Agenda.contestar(this, id, valor, motivo, Reloj.ahora());
        Escucha.avisar();
        ver(null);
    }

    /** Las teclas de volumen callan la alarma sin contestarla. */
    @Override
    public boolean onKeyDown(int tecla, KeyEvent e) {
        if (tecla == KeyEvent.KEYCODE_VOLUME_DOWN || tecla == KeyEvent.KEYCODE_VOLUME_UP) {
            Avisos.callar(this, id);
            return true;
        }
        return super.onKeyDown(tecla, e);
    }

    private void poner(View v, int arriba) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.topMargin = dp(arriba);
        caja.addView(v, p);
    }

    private TextView letra(String t, int sp, Typeface f) {
        TextView v = new TextView(this);
        v.setText(t);
        v.setTextColor(tinta);
        v.setTypeface(f);
        v.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        v.setGravity(Gravity.CENTER);
        v.setLineSpacing(0, .96f);
        return v;
    }

    private Button pulsador(String t, int sp, boolean lleno) {
        Button b = new Button(this);
        b.setText(t);
        b.setAllCaps(false);
        b.setTypeface(fuerte);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        b.setTextColor(lleno ? botonTinta : tinta);
        b.setStateListAnimator(null);
        GradientDrawable d = new GradientDrawable();
        d.setCornerRadius(dp(lleno ? 21 : 15));
        if (lleno) d.setColor(boton);
        else d.setStroke(dp(2) + 1, tinta);
        GradientDrawable mascara = new GradientDrawable();
        mascara.setCornerRadius(dp(lleno ? 21 : 15));
        mascara.setColor(0xFFFFFFFF);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf((lleno ? botonTinta : tinta) & 0x00FFFFFF | 0x33000000), d, mascara));
        return b;
    }

    /** La foto de quien toma la medicina, recortada en círculo. */
    private Bitmap cara(String nombre) {
        if (nombre.isEmpty()) return null;
        File f = Agenda.archivo(this, nombre);
        Bitmap o = f.isFile() ? BitmapFactory.decodeFile(f.getPath()) : null;
        if (o == null) return null;
        int d = dp(172), borde = dp(6);
        Bitmap r = Bitmap.createBitmap(d, d, Bitmap.Config.ARGB_8888);
        Canvas l = new Canvas(r);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        p.setColor(tinta);
        l.drawCircle(d / 2f, d / 2f, d / 2f, p);
        int lado = Math.min(o.getWidth(), o.getHeight());
        Bitmap c = Bitmap.createScaledBitmap(Bitmap.createBitmap(o, (o.getWidth() - lado) / 2, (o.getHeight() - lado) / 2, lado, lado), d, d, true);
        p.setShader(new BitmapShader(c, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP));
        l.drawCircle(d / 2f, d / 2f, d / 2f - borde, p);
        return r;
    }

    private int color(String n) {
        return getColor(getResources().getIdentifier(n, "color", getPackageName()));
    }

    private static double luminancia(int c) {
        return (.299 * (c >> 16 & 255) + .587 * (c >> 8 & 255) + .114 * (c & 255)) / 255;
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
