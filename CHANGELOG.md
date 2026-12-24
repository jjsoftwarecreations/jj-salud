# Cambios

## 1.0.0, 23-dic-2026

Primera versión: recetas con alarma, historia clínica, medidas, botiquín con vencimientos, tope de la etiqueta entre cajas, diez malestares leves, 16 guías de emergencia que abren con el teléfono bloqueado, tarjeta de emergencia, hoja para la cita y respaldo cifrado.

Probada con 98 pruebas de reglas, contenido y pantallas, 15 de la parte de Android y un recorrido completo en Android 13, 14 y 15 simulados. Falta que un médico revise las guías.

Fallas que encontró el emulador, corregidas antes de publicar:

- Las fotos no abrían en teléfonos con un WebView anterior al 112.
- Después de reiniciar, las alarmas no volvían hasta desbloquear el teléfono.
- El aviso de emergencia no se veía en la pantalla de bloqueo, y tocar uno de sus botones pedía el PIN. Ahora se toca entero.
- Android 15 trae dos marcadores de emergencia y no abría ninguno.
