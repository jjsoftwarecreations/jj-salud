"""Maneja un teléfono o un emulador por adb como lo haría una persona: lee lo que hay en pantalla y toca por su texto."""

import os
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as xml
from datetime import date, timedelta
from pathlib import Path

NAVEGADOR_MINIMO = 100  # el mismo de nucleo/herramientas/armar-www.mjs
VENTANA = 'com.jjsoftwarecreations.nucleo'
PANTALLA = '/data/local/tmp/pantalla.xml'  # /sdcard no existe hasta el primer desbloqueo
DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']


def dia(mas):
    """El día de aquí a `mas` días, como lo pide `hora` y como lo titula la app."""
    d = date.today() + timedelta(days=mas)
    return d.isoformat(), f'^Hoy, {DIAS[d.weekday()]} {d.day}'


class Telefono:
    def __init__(self, paquete, apk, capturas):
        self.paquete, self.apk, self.capturas, self.n = paquete, apk, Path(capturas), 0
        self.capturas.mkdir(parents=True, exist_ok=True)

    # ---- órdenes

    def adb(self, *orden, seguro=True):
        return subprocess.run(['adb', *orden], check=seguro, capture_output=True, timeout=240).stdout

    def shell(self, orden, seguro=True):
        return self.adb('shell', orden, seguro=seguro).decode(errors='replace')

    def raiz(self, orden):
        """Como administrador: los emuladores de prueba lo permiten, un teléfono normal no."""
        return self.shell(f"su 0 sh -c '{orden}'", seguro=False)

    def tecla(self, nombre):
        self.shell(f'input keyevent KEYCODE_{nombre}')

    @property
    def version(self):
        return int(self.shell('getprop ro.build.version.sdk'))

    @property
    def navegador(self):
        v = re.search(r'Current WebView package.*?, (\d+)', self.shell('dumpsys webviewupdate'))
        return int(v[1]) if v else NAVEGADOR_MINIMO

    # ---- preparar

    def instalar(self, *permisos):
        self.shell('settings put global hide_error_dialogs 1')  # los avisos de otras apps taparían la pantalla
        for x in ('window_animation_scale', 'transition_animation_scale', 'animator_duration_scale'):
            self.shell(f'settings put global {x} 0')
        self.adb('install', '-r', self.apk)
        for p in permisos:
            self.shell(f'pm grant {self.paquete} android.permission.{p}', seguro=False)

    def abrir(self):
        self.shell(f'am start -W -n {self.paquete}/{VENTANA}.Principal')

    def cerrar_de_golpe(self):
        self.shell(f'am force-stop {self.paquete}')

    # ---- mirar

    def en_pantalla(self):
        """Lo que se lee ahora mismo, y los campos para escribir: (tipo de control, texto, centro)."""
        self.shell(f'uiautomator dump {PANTALLA}', seguro=False)
        try:
            arbol = xml.fromstring(self.adb('exec-out', 'cat', PANTALLA))
        except (xml.ParseError, subprocess.CalledProcessError):
            return []
        visto = []
        for nodo in arbol.iter('node'):
            texto, clase = nodo.get('text') or nodo.get('content-desc') or '', nodo.get('class') or ''
            if texto or clase.endswith('EditText'):
                x1, y1, x2, y2 = map(int, re.findall(r'-?\d+', nodo.get('bounds')))
                visto.append((clase, texto, ((x1 + x2) // 2, (y1 + y2) // 2)))
        return visto

    def textos(self):
        return [t for _, t, _ in self.en_pantalla()]

    def foto(self, nombre):
        self.n += 1
        (self.capturas / f'{self.n:02d}-{nombre}.png').write_bytes(self.adb('exec-out', 'screencap', '-p'))

    def arriba(self):
        """La ventana que está al frente."""
        return self.shell('dumpsys activity activities | grep -E "ResumedActivity"')

    def bloqueado(self):
        s = self.shell('dumpsys activity activities | grep -i KeyguardShowing; dumpsys window | grep -E "mDreamingLockscreen|isKeyguardShowing|mShowingLockscreen"')
        return bool(re.search(r'(KeyguardShowing|mDreamingLockscreen|mShowingLockscreen)\s*=\s*true', s, re.I))

    # ---- esperar y tocar

    def falla(self, problema):
        """Termina con una foto, los errores del teléfono y por qué Android cerró la app, si la cerró."""
        self.foto('fallo')
        cierre = self.shell(f'dumpsys activity exit-info {self.paquete}', seguro=False)
        print(self.shell('logcat -d -b crash | tail -60'), self.shell('logcat -d | grep -iE "chromium|jjsoftware" | tail -40', seguro=False),
              self.shell('logcat -d -s ActivityTaskManager | tail -25', seguro=False), cierre, sep='\n')
        if 'DEPENDENCY DIED' in cierre and 'REPETIDA' not in os.environ:
            # En un emulador nuevo, los servicios de Google se actualizan solos y Android cierra las apps que los usan.
            print(f'{problema}\nAndroid cerró la app al reiniciar los servicios de Google: se prueba de nuevo.', flush=True)
            self.adb('uninstall', self.paquete, seguro=False)
            os.environ['REPETIDA'] = '1'
            os.execv(sys.executable, [sys.executable, *sys.argv])
        sys.exit(problema)

    def espera_arriba(self, patron, segundos=20):
        """Hasta que al frente quede una ventana que calce con `patron`."""
        limite = time.monotonic() + segundos
        while not re.search(patron, self.arriba()):
            if time.monotonic() > limite:
                self.falla(f'No se abrió «{patron}». Al frente: {self.arriba()}')
            time.sleep(0.5)

    def comprueba(self, bien, problema):
        if not bien:
            self.falla(problema)

    def sin_avisos_ajenos(self, visto):
        """En un emulador recién encendido otras apps se traban, y Android lo anuncia encima de todo: se cierra el aviso."""
        if any(re.search("isn't responding|keeps stopping", t) and not t.startswith('JJ ') for _, t, _ in visto):
            for x, y in [centro for _, t, centro in visto if t == 'Close app']:
                self.shell(f'input tap {x} {y}')
        return visto

    def espera(self, patron, tipo='', segundos=60):
        """El primer texto que calce con `patron`, y su centro."""
        limite = time.monotonic() + segundos
        while True:
            visto = self.sin_avisos_ajenos(self.en_pantalla())
            for clase, texto, centro in visto:
                if clase.endswith(tipo) and re.search(patron, texto):
                    return texto, centro
            if time.monotonic() > limite:
                self.falla(f'No apareció «{patron}». En pantalla: {[t for _, t, _ in visto][:40]}')
            time.sleep(0.6)

    def toca(self, patron, tipo='Button', segundos=60):
        _, (x, y) = self.espera(patron, tipo, segundos)
        self.shell(f'input tap {x} {y}')

    def escribe(self, *textos):
        """Llena los campos de la pantalla, uno por uno, y envía."""
        _, (x, y) = self.espera('', 'EditText')
        self.shell(f'input tap {x} {y}')
        for i, t in enumerate(textos):
            time.sleep(1)
            if i:
                self.tecla('TAB')
            self.shell(f"input text '{t}'")
        time.sleep(1)
        self.tecla('ENTER')

    # ---- bloquear, reiniciar y mover el reloj

    def poner_pin(self, pin='1234'):
        """Con el contenido privado oculto, que es como lo tiene mucha gente."""
        self.shell(f'locksettings set-pin {pin}')
        self.shell('settings put secure lock_screen_show_notifications 1; settings put secure lock_screen_allow_private_notifications 0')
        self.pin = pin

    def apagar_pantalla(self):
        self.tecla('SLEEP')
        time.sleep(2)

    def encender_pantalla(self):
        self.tecla('WAKEUP')
        time.sleep(1)

    def desbloquear(self):
        self.encender_pantalla()
        self.shell('wm dismiss-keyguard', seguro=False)
        time.sleep(1)
        if getattr(self, 'pin', None) and self.bloqueado():
            self.shell(f'input text {self.pin}')
            self.tecla('ENTER')
            time.sleep(1.5)

    def hora(self, texto):
        """Pone el reloj en `texto` (AAAA-MM-DD HH:MM:SS), hora de Ecuador."""
        self.shell('settings put global auto_time 0; settings put global auto_time_zone 0')
        self.shell('cmd alarm set-timezone America/Guayaquil', seguro=False)  # así se enteran también las apps abiertas
        if 'Guayaquil' not in self.shell('getprop persist.sys.timezone'):
            self.raiz('setprop persist.sys.timezone America/Guayaquil')
        f, h = texto.split()
        a, m, d = f.split('-')
        hh, mm, ss = h.split(':')
        self.raiz(f'TZ=America/Guayaquil date {m}{d}{hh}{mm}{a}.{ss}')
        self.raiz('am broadcast -a android.intent.action.TIME_SET')
        time.sleep(1)

    def reiniciar(self):
        """Vuelve con la hora de la computadora y sin desbloquear: después hay que poner la hora otra vez."""
        self.adb('reboot')
        self.adb('wait-for-device')
        limite = time.monotonic() + 240
        while self.shell('getprop sys.boot_completed', seguro=False).strip() != '1':
            if time.monotonic() > limite:
                sys.exit('El emulador no volvió a encender')
            time.sleep(2)
        time.sleep(8)

    def suena_a(self):
        """La hora de la próxima alarma de la app, según Android, o None."""
        s = self.shell('dumpsys alarm')
        for m in re.finditer(rf'Alarm\{{[^}}\n]*{re.escape(self.paquete)}\}}[^\n]*\n(.*?)(?=\n\s*(?:RTC|ELAPSED)\w* #|\Z)', s, re.S):
            if 'nucleo.SONAR' in m[1] and (h := re.search(r'(?:triggerTime|origWhen|when)=\+?(\d{4}-\d\d-\d\d \d\d:\d\d)', m[1])):
                return h[1]
        return None
