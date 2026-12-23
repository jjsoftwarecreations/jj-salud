#!/usr/bin/env bash
# Arma el APK de una app con las herramientas del SDK, sin Gradle: una ventana con WebView y las pantallas adentro.
#   bash nucleo/herramientas/armar-apk.sh <carpeta de la app> <nombre>
# Para firmar con tu llave: LLAVE=ruta.jks CLAVE=... Sin ella se firma con una de un solo uso, que sirve para probar.
set -euo pipefail
APP=$(cd "$1" && pwd); NOMBRE=$2; NUCLEO=$(cd "$(dirname "$0")/.." && pwd); cd "$APP"
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS

SDK=${ANDROID_HOME:-/usr/lib/android-sdk}
# La versión que declara la app, para que salga igual en cualquier máquina; si no está, la más nueva que haya.
PLATAFORMA=$SDK/platforms/android-$(sed -n 's/.*targetSdkVersion="\([0-9]*\)".*/\1/p' android/AndroidManifest.xml)/android.jar
[ -f "$PLATAFORMA" ] || PLATAFORMA=$(ls -d "$SDK"/platforms/android-*/ | sort -V | tail -1)android.jar
HERRAMIENTAS=$(ls -d "$SDK"/build-tools/*/ 2>/dev/null | sort -V | tail -1 || true)
PATH="$HERRAMIENTAS:$PATH"

node "$NUCLEO/herramientas/armar-www.mjs" . build/www
rm -rf build/android && mkdir -p build/android/{gen,clases,dex,assets/fuentes}
cp -r build/www build/android/assets/www
# La alarma se dibuja sin WebView, con las mismas letras.
cp build/www/fuentes/titulo.ttf build/www/fuentes/texto.ttf build/android/assets/fuentes/

aapt package -f -m -J build/android/gen -M android/AndroidManifest.xml -S android/res -I "$PLATAFORMA"
javac -nowarn -Xlint:-options -encoding UTF-8 --release 8 -classpath "$PLATAFORMA" -d build/android/clases \
  $(find build/android/gen "$NUCLEO/android" -name '*.java')
if command -v d8 >/dev/null; then
  d8 --release --min-api 26 --lib "$PLATAFORMA" --output build/android/dex $(find build/android/clases -name '*.class')
else
  dalvik-exchange --dex --min-sdk-version=26 --output=build/android/dex/classes.dex build/android/clases
fi
aapt package -f -M android/AndroidManifest.xml -S android/res -A build/android/assets -I "$PLATAFORMA" -F build/android/sin_firma.apk
(cd build/android/dex && aapt add ../sin_firma.apk classes.dex >/dev/null)
zipalign -f -p 4 build/android/sin_firma.apk build/android/alineado.apk

if [ -z "${LLAVE:-}" ]; then
  LLAVE=build/android/prueba.jks CLAVE=solo-para-probar; export CLAVE
  keytool -genkeypair -keystore "$LLAVE" -storepass:env CLAVE -alias app -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Prueba" 2>/dev/null
fi
export CLAVE
apksigner sign --ks "$LLAVE" --ks-pass env:CLAVE --min-sdk-version 26 --out "build/$NOMBRE.apk" build/android/alineado.apk
apksigner verify --min-sdk-version 26 "build/$NOMBRE.apk"
echo "build/$NOMBRE.apk: $(du -k "build/$NOMBRE.apk" | cut -f1) KB"
