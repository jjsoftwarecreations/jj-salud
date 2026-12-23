"""Usa JJ Salud en un emulador como una persona: abre la emergencia y marca el 911 con el teléfono bloqueado, deja sonar
una medicina sin que diga cuál es, comprueba que la historia se cierre sola, y reinicia para que suene la siguiente.

Uso: python3 android/probar.py build/JJ_Salud.apk [carpeta para las capturas]
"""

import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'nucleo/android-pruebas'))
from telefono import NAVEGADOR_MINIMO, Telefono, dia

t = Telefono('com.jjsoftwarecreations.salud', sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'capturas')
hoy, titulo = dia(2)  # pasado mañana: al reiniciar, el emulador vuelve a la hora real y la alarma tiene que seguir por delante
manana, _ = dia(3)
t.instalar('POST_NOTIFICATIONS', 'CAMERA')
t.hora(f'{hoy} 21:40:00')
t.abrir()
if t.navegador < NAVEGADOR_MINIMO:
    t.espera('Falta una actualización')
    t.foto('navegador-antiguo')
    print(f'Android {t.version} con WebView {t.navegador}: avisa que hay que actualizarlo.')
    sys.exit()

# ---- el ejemplo
t.toca('Verla con datos de ejemplo')
t.espera(titulo, segundos=120)
t.espera('Van 8 de 21')
time.sleep(3)
t.foto('hoy')
t.comprueba(t.suena_a() == f'{hoy} 22:00', f'La próxima alarma debía ser a las 22:00, y es {t.suena_a()}')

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
t.toca('^Se atora$')
t.toca('^Adulto o niño')
t.espera('5 golpes en la espalda')
tardo = time.monotonic() - antes
t.foto('atora-bloqueado')
leido = ' '.join(t.textos())
t.comprueba(not any(x in leido for x in ('Penicilina', 'Antibiótico', 'Dr. Paz')), f'Con el teléfono bloqueado se lee algo privado: {leido}')
t.toca('^911$')
time.sleep(3)
t.foto('911-bloqueado')
t.comprueba(t.paquete not in t.arriba() and t.bloqueado(), f'El marcador de emergencia no se abrió con el teléfono bloqueado: {t.arriba()}')
t.comprueba(any('911' in x.replace(' ', '') for x in t.textos()), f'El marcador de emergencia se abrió sin el 911 puesto: {t.textos()}')
for _ in range(5):
    t.tecla('BACK')
    time.sleep(0.8)
t.comprueba(t.bloqueado(), 'Se salió de la emergencia hacia el teléfono desbloqueado')
t.desbloquear()

# ---- una medicina suena sin decir cuál es
t.hora(f'{hoy} 21:59:35')
t.abrir()
time.sleep(4)
t.apagar_pantalla()
t.espera('Rosa, 1 cápsula', segundos=90)
t.comprueba(t.bloqueado(), 'El teléfono no quedó bloqueado')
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
t.espera('Tomada a las 22:0')
t.foto('tomada')

# ---- se reinicia, nadie lo desbloquea y la de las seis suena igual
t.reiniciar()
t.comprueba(t.bloqueado(), 'Después de reiniciar, el teléfono no quedó bloqueado')
t.hora(f'{manana} 05:59:00')
t.comprueba(t.suena_a() == f'{manana} 06:00', f'Después de reiniciar, y sin desbloquear, la alarma quedó en {t.suena_a()}')
t.apagar_pantalla()
t.espera('Rosa, 1 cápsula', segundos=120)
t.foto('alarma-sin-desbloquear')
t.toca('^Tomada$')
time.sleep(2)
t.desbloquear()
t.abrir()
t.toca('^Abrir$', segundos=120)
t.espera('Tomada a las 6:0')
crudo = t.raiz(f'cat /data/data/{t.paquete}/files/cofre/cerrada/* /data/data/{t.paquete}/files/cofre/abierta/* | tr -cd "[:alnum:]" | head -c 800000')
if len(crudo) > 200:
    t.comprueba(not any(x in crudo for x in ('Rosa', 'Antibi', 'Penicilina')), 'La historia se lee en el disco')
    print('En el disco no se lee nada.')
t.foto('fin')
print(f'Android {t.version} con WebView {t.navegador}: del bloqueo al primer paso, {tardo:.0f} s contando la lectura de la pantalla. El 911 se marcó bloqueado, la alarma no dijo la medicina, la historia se cerró sola y la siguiente sonó después de reiniciar, sin desbloquear.')
