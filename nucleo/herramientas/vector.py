"""Pasa un icono SVG de Phosphor a un `vector` de Android.
   python3 vector.py <icono.svg> <salida.xml> [--color FF000000] [--lienzo 108 --escala 0.19 --x 30 --y 30]"""
import argparse
import re
from pathlib import Path

NUMERO = re.compile(r'[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?')


def separar(d):
    """Android no entiende los arcos con las banderas pegadas («0,0,1» escrito «001»)."""
    salida = []
    for orden, resto in re.findall(r'([a-zA-Z])([^a-zA-Z]*)', d):
        if orden not in 'aA':
            salida.append(orden + ' '.join(NUMERO.findall(resto)))
            continue
        n, i = [], 0
        while True:
            hueco = re.compile(r'[\s,]*').match(resto, i)
            i = hueco.end()
            if i >= len(resto):
                break
            if len(n) % 7 in (3, 4):
                n.append(resto[i]); i += 1
            else:
                m = NUMERO.match(resto, i); n.append(m.group()); i = m.end()
        salida.append(orden + ' '.join(n))
    return ''.join(salida)


p = argparse.ArgumentParser()
p.add_argument('svg'); p.add_argument('salida'); p.add_argument('--color', default='FF000000')
p.add_argument('--lienzo', type=int, default=0); p.add_argument('--escala', type=float, default=1); p.add_argument('--x', type=float, default=0); p.add_argument('--y', type=float, default=0)
a = p.parse_args()
trazos = ''.join(f'<path android:fillColor="#{a.color}" android:pathData="{separar(d)}"/>' for d in re.findall(r'<path[^>]*\sd="([^"]+)"', Path(a.svg).read_text()))
if a.lienzo:
    trazos = f'<group android:translateX="{a.x}" android:translateY="{a.y}" android:scaleX="{a.escala}" android:scaleY="{a.escala}">{trazos}</group>'
dp, vista = (a.lienzo, a.lienzo) if a.lienzo else (24, 256)
Path(a.salida).write_text(f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="{dp}dp" android:height="{dp}dp" android:viewportWidth="{vista}" android:viewportHeight="{vista}">{trazos}</vector>\n')
