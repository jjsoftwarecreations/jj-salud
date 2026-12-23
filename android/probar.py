"""Usa JJ Salud en un emulador como una persona: abre la emergencia con el teléfono bloqueado, deja sonar una medicina
sin que diga cuál es, y comprueba que la historia se cierre sola y no se pueda leer en el disco.

Uso: python3 android/probar.py build/JJ_Salud.apk [carpeta para las capturas]
"""

import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'nucleo/android-pruebas'))
from telefono import NAVEGADOR_MINIMO, Telefono

t = Telefono('com.jjsoftwarecreations.salud', sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'capturas')
t.instalar('POST_NOTIFICATIONS', 'CAMERA')
t.hora('2026-12-22 21:40:00')
t.abrir()
if t.navegador < NAVEGADOR_MINIMO:
    t.espera('Falta una actualización')
    t.foto('navegador-antiguo')
    print(f'Android {t.version} con WebView {t.navegador}: avisa que hay que actualizarlo.')
    sys.exit()

# ---- el ejemplo
t.toca('Verla con datos de ejemplo')
t.espera('Hoy, martes 22', segundos=120)
t.espera('Van 8 de 21')
time.sleep(3)
t.foto('hoy')
t.comprueba(t.alarmas() > 0, 'No quedó ninguna alarma puesta')

# ---- el aviso de la pantalla de bloqueo
t.toca('^Ajustes$')
t.toca('Emergencia en la pantalla de bloqueo')
time.sleep(1)
t.foto('ajustes')
t.poner_pin()
t.apagar_pantalla()
t.encender_pantalla()
t.comprueba(t.bloqueado(), 'El teléfono no quedó bloqueado')
t.espera('Emergencia', '')
t.foto('bloqueo')
antes = time.monotonic()
if not any(x == 'Qué hacer' for x in t.textos()):
    _, (x, y) = t.espera('Se abre sin desbloquear', '')
    t.shell(f'input swipe {x} {y} {x} {y + 500} 300')  # despliega el aviso
    time.sleep(1)
t.toca('^Qué hacer$')
t.espera('¿Qué pasa\\?')
t.comprueba(t.bloqueado(), 'Al abrir la emergencia se desbloqueó el teléfono')
t.foto('emergencia-bloqueado')
antes_911 = time.monotonic()
t.toca('^911$')
time.sleep(3)
t.foto('911-bloqueado')
t.comprueba(t.paquete not in t.arriba() and t.bloqueado(), f'El marcador de emergencia no se abrió con el teléfono bloqueado: {t.arriba()}')
t.comprueba(any('911' in x for x in t.textos()), 'El marcador de emergencia se abrió sin el 911 puesto')
t.tecla('BACK')
t.espera('¿Qué pasa\\?')
antes += time.monotonic() - antes_911  # el desvío al 911 no cuenta en el tiempo hasta el primer paso
t.toca('^Se atora$')
t.toca('^Adulto o niño')
t.espera('5 golpes en la espalda')
tardo = time.monotonic() - antes
t.foto('atora-bloqueado')
leido = ' '.join(t.textos())
t.comprueba(not any(x in leido for x in ('Penicilina', 'Antibiótico', 'Dr. Paz')), f'Con el teléfono bloqueado se lee algo privado: {leido}')
for _ in range(4):
    t.tecla('BACK')
    time.sleep(0.6)
t.comprueba(t.bloqueado(), 'Se salió de la emergencia hacia el teléfono desbloqueado')
t.desbloquear()

# ---- una medicina suena sin decir cuál es
t.hora('2026-12-22 21:59:35')
t.abrir()
time.sleep(4)
t.apagar_pantalla()
time.sleep(32)
t.comprueba(t.bloqueado(), 'El teléfono no quedó bloqueado')
t.espera('Rosa, 1 cápsula', segundos=30)
t.foto('alarma-bloqueado')
leido = ' '.join(t.textos())
t.comprueba('Antibiótico' not in leido and 'cuál es' in leido, f'La alarma no debía decir la medicina: {leido}')
t.toca('^Tomada$')
time.sleep(2)
t.desbloquear()

# ---- la historia se cierra sola a los dos minutos
t.abrir()
time.sleep(3)
t.tecla('HOME')
print('Dos minutos fuera de la app…', flush=True)
time.sleep(128)
t.desbloquear()
t.abrir()
t.espera('Es la demostración')
t.foto('cerrada')
t.toca('^Abrir$')
t.espera('Tomada a las 22:0', segundos=60)
t.foto('tomada')

# ---- apagado y sin nada legible
t.cerrar_de_golpe()
t.reiniciar()
t.encender_pantalla()
t.comprueba(t.alarmas() > 0, 'Después de reiniciar, y antes de desbloquear, no quedó ninguna alarma')
t.desbloquear()
t.abrir()
t.toca('^Abrir$', segundos=90)
t.espera('Tomada a las 22:0', segundos=60)
crudo = t.raiz(f'cat /data/data/{t.paquete}/files/cofre/cerrada/* /data/data/{t.paquete}/files/cofre/abierta/* | tr -cd "[:alnum:]" | head -c 800000')
if len(crudo) > 200:
    t.comprueba(not any(x in crudo for x in ('Rosa', 'Antibi', 'Penicilina')), 'La historia se lee en el disco')
    print('En el disco no se lee nada.')
t.foto('fin')
print(f'Android {t.version} con WebView {t.navegador}: del bloqueo al primer paso, {tardo:.0f} s contando la lectura de la pantalla. La alarma no dijo la medicina, la historia se cerró sola y todo sigue después de reiniciar.')
