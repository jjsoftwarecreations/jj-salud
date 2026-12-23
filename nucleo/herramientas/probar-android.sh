#!/usr/bin/env bash
# Prueba la parte Java sin teléfono: Robolectric imita a Android 14 en la computadora.
#   bash nucleo/herramientas/probar-android.sh <carpeta de la app>
# Hay que armar antes el APK. Pide Java 17, Maven y el SDK de Android (ANDROID_HOME).
set -euo pipefail
APP=$(cd "$1" && pwd); NUCLEO=$(cd "$(dirname "$0")/.." && pwd); AQUI=$NUCLEO/android-pruebas
unset _JAVA_OPTIONS

SDK=${ANDROID_HOME:-/usr/lib/android-sdk}
PLATAFORMA=${PLATAFORMA:-$SDK/platforms/android-$(sed -n 's/.*targetSdkVersion="\([0-9]*\)".*/\1/p' "$APP/android/AndroidManifest.xml")/android.jar}
[ -f "$PLATAFORMA" ] || PLATAFORMA=$(ls -d "$SDK"/platforms/android-*/ | sort -V | tail -1)android.jar
LIBS=${LIBS:-$APP/build/android-pruebas/libs}
[ -d "$LIBS" ] || mvn -q -f "$AQUI/pom.xml" dependency:copy-dependencies -DoutputDirectory="$LIBS"

T=$APP/build/android-pruebas/clases; rm -rf "$T"; mkdir -p "$T/com/android/tools"
PAQUETE=$(sed -n 's/.*package="\([^"]*\)".*/\1/p' "$APP/android/AndroidManifest.xml" | head -1)
printf 'android_merged_manifest=%s\nandroid_resource_apk=%s\nandroid_merged_assets=%s\nandroid_custom_package=%s\n' \
  "$APP/android/AndroidManifest.xml" "$APP/build/android/sin_firma.apk" "$APP/build/android/assets" "$PAQUETE" > "$T/com/android/tools/test_config.properties"

CARPETAS=("$AQUI/androidx-minimo" "$AQUI/pruebas"); [ -d "$APP/android/pruebas" ] && CARPETAS+=("$APP/android/pruebas")
RUTA="$T:$APP/build/android/clases:$LIBS/*:$PLATAFORMA"
javac -nowarn -Xlint:none --release 17 -encoding UTF-8 -cp "$RUTA" -d "$T" $(find "${CARPETAS[@]}" -name '*.java')

ABRIR=(); for p in lang util io net nio text; do ABRIR+=(--add-opens "java.base/java.$p=ALL-UNNAMED"); done
# Con ROBOLECTRIC=carpeta usa el Android que ya esté ahí; si no, lo baja de Maven la primera vez.
java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 "${ABRIR[@]}" --add-opens java.base/jdk.internal.access=ALL-UNNAMED --add-opens java.desktop/java.awt.font=ALL-UNNAMED \
  ${ROBOLECTRIC:+-Drobolectric.offline=true -Drobolectric.dependency.dir="$ROBOLECTRIC"} -cp "$RUTA" org.junit.runner.JUnitCore \
  $(find "${CARPETAS[@]:1}" -name '*Test.java' -printf 'com.jjsoftwarecreations.nucleo.%f\n' | sed 's/\.java$//' | sort)
