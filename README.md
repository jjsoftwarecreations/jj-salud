# JJ Salud

[![Pruebas](https://github.com/jjsoftwarecreations/jj-salud/actions/workflows/pruebas.yml/badge.svg)](https://github.com/jjsoftwarecreations/jj-salud/actions/workflows/pruebas.yml)

App de Android con la historia clínica de una familia: doctores, recetas con alarma, botiquín y una guía de qué hacer mientras llega la ayuda. La emergencia abre con el teléfono bloqueado; lo demás está cifrado y pide clave.

**A family's health record, medicine alarms, first-aid kit and step-by-step emergency guides that open from the lock screen. Offline and encrypted.** [More in English](#in-english)

### [▶ Probarla ahora · Live demo](https://jjsoftwarecreations.github.io/jj-salud/)

![Demostración: una persona marca su medicina, pregunta si puede tomar otra, descarta lo grave de un dolor de cabeza y sigue la guía de atoramiento](docs/demo.gif)

> **Las guías todavía no las revisa un médico.** Salen de 38 fuentes publicadas y cada paso dice de cuáles, pero esto es una muestra de trabajo: en una emergencia de verdad, llama al 911. Por eso aquí no hay un APK para descargar.

Rosa y Luis son inventados, igual que sus doctores y sus teléfonos.

## Qué hace

- **Diez emergencias sin clave y sin internet.** Se atora, no responde, dolor de pecho, sangrado, quemadura, veneno, convulsión, golpe en la cabeza, derrame y alergia grave, con pasos distintos para bebés, niños, adultos y embarazadas. Cuenta los golpes y marca el ritmo de las compresiones.
- **Diez malestares leves, siempre con lo grave primero.** Con una sola señal de alarma no aparece ningún consejo de casa.
- **«¿Puedo tomar otra?»** Cruza el máximo en 24 horas y las horas mínimas de la etiqueta, y suma las cajas que traen el mismo ingrediente.
- **Alarmas que no cuentan de más.** Con el teléfono bloqueado se lee la persona y la cantidad, no el nombre de la medicina.
- **La historia completa:** visitas, exámenes, recetas, peso, presión y malestares, con buscador y un resumen de una hoja para el doctor.
- **Botiquín** con lo que falta, lo que venció y la lista de compras.
- **Tarjeta de emergencia** en la pantalla de bloqueo y para la billetera, solo con lo que la persona decida mostrar.

![Cinco pantallas: el día de Rosa, un paso de atoramiento, el tope de la etiqueta, la historia y la tarjeta de emergencia](docs/pantallas.png)

No diagnostica, no sugiere dosis, no calcula nada para niños y no interpreta exámenes.

## Cómo está hecho

JavaScript sin framework dentro de una envoltura de Android en Java. Son menos de 400 KB en total, y no pide permiso de internet.

```
src/contenido/      las guías y los malestares: texto, dibujo y fuentes de cada paso, sin código
src/reglas/         las cuentas: tope de la etiqueta, edades, botiquín, medidas
src/llave.js        la clave, las doce palabras y la huella
src/consultas.js    lo que las pantallas preguntan a los datos
src/pantallas/      una función por pantalla, que devuelve HTML ya escapado
nucleo/             lo que comparte con su hermana JJ Mascotas
  js/guias.js         recorre una guía y comprueba que no tenga callejones sin salida
  js/base.js          tablas, transacciones, papelera e historial de cambios
  js/respaldo.js      el archivo cifrado para cambiar de teléfono
  android/            alarmas, cifrado, cámara y huella
```

Las decisiones que sostienen el resto:

- **Dos zonas, dos llaves.** Las guías y la tarjeta están en una zona que abre sola. La historia está en otra, y su llave solo aparece con la clave, doce palabras o la huella. La pantalla que abre desde el bloqueo no puede ni preguntar por ella.
- **Lo que no se le entrega a Android no se puede filtrar.** La alarma recibe «Rosa, 1 cápsula»; el nombre de la medicina nunca sale de la zona cerrada.
- **El tope se calcula cada vez y no se guarda.** Así no puede quedar desactualizado.
- **Cada guía es un grafo.** Un programa recorre los 60 caminos y exige que todos terminen en una salida: el 911, el médico, hoy, o casa y vigilar.

Las demás están en [docs/decisiones.md](docs/decisiones.md).

## Usarlo en tu equipo

Necesitas Node 22 o superior, y Google Chrome para las pruebas.

```bash
npm ci
npm run sitio           # la demostración, en dist/
npm test                # 98 pruebas
npm run lint
npm run guias           # las guías en PDF, para que las revise un médico
npm run apk             # el APK: pide Java 17 y el SDK de Android
npm run prueba:android  # la parte de Android, sin teléfono
```

## Pruebas

- **De las reglas:** las cuatro combinaciones del tope, dos cajas con el mismo ingrediente, 21 tomas cada 8 horas y cajas que vencen a fin de mes.
- **Del contenido:** cada paso con su fuente. Ninguna pantalla para un bebé propone apretar el abdomen.
- **De las pantallas:** recorren la app en Chrome como una persona y miden el contraste, el tamaño de la letra y el de los botones.
- **De Android:** desde la pantalla de bloqueo intentan leer, borrar, vaciar y cambiar la clave, y todo se rechaza.
- **En un emulador:** con Android 13, 14 y 15 abren la emergencia y marcan el 911 con el teléfono bloqueado, dejan sonar una medicina, esperan a que la historia se cierre, reinician para que suene la siguiente y revisan que en el disco no se lea nada.

Corren en GitHub Actions. Si pasan, la demostración se publica sola.

## In English

JJ Salud keeps a family's visits, prescriptions, test results and measurements, reminds them of each dose, and walks a bystander through ten emergencies. The emergency guides and an opt-in medical card open from the lock screen; everything else lives in a separate encrypted zone whose key only exists after a passphrase, a twelve-word recovery phrase or a fingerprint.

It is vanilla JavaScript inside a thin Java/WebView wrapper, under 400 KB, with exact alarms that never reveal the medicine's name on a locked phone. Label limits are checked across boxes that share an ingredient. Guides are decision graphs whose 60 paths are walked by a test, and every step cites its source. No accounts, no network permission. The guides have not been reviewed by a physician yet, so no APK is published.

---

© 2026 JJ Software Creations. Código publicado como muestra de trabajo. Todos los derechos reservados. Las letras, los iconos y las bibliotecas de otros autores tienen [su propia licencia](nucleo/LICENCIAS.txt). El ícono no lleva una cruz roja: ese emblema está protegido por los Convenios de Ginebra.
