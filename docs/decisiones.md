# Decisiones

Lo que hubo que decidir al construirla, y por qué quedó así.

## Medicinas

- **El tope mira hacia atrás 24 horas exactas,** no el día del calendario, y también cuenta lo que se tomó con receta si salió de la misma caja.
- **Dos cajas con el mismo ingrediente suman.** Se cuenta qué parte del máximo de cada una ya se usó, porque la etiqueta no siempre dice los miligramos.
- **Lo que ya se tomó se puede anotar aunque pase del tope.** Esconderlo sería peor.
- **Con menores de 12 años no calcula.** Guarda lo que recetó el pediatra, con su alarma, y nada más.
- **Las cantidades van en centésimas,** para que media tableta sea un número entero.
- **Una caja con historia no se borra: se retira.** Así las tomas viejas siguen diciendo de qué eran.
- **Si el teléfono se reinicia de madrugada, la alarma suena igual,** aunque nadie lo haya desbloqueado, y tampoco dice qué medicina es.

## Emergencias

- **Adultos, solo compresiones; niños y bebés, 30 y 2.** Quien ayuda no suele tener entrenamiento, y las compresiones solas son mejores que nada.
- **Si alguien se atora y deja de responder, el ritmo empieza solo.** En ese momento no se pide otro toque.
- **La aspirina se pregunta al 911.** La app no la ofrece por su cuenta.
- **El 911 no se marca solo.** Android no deja que una app llame a emergencias: el número queda puesto y la persona aprieta llamar.
- **Con el teléfono bloqueado, la app nombra el marcador de emergencia.** Android 15 trae dos y, sin desbloquear, no puede preguntar con cuál.
- **Después de encender el teléfono, la emergencia abre desde el primer desbloqueo.** Antes de eso Android no presta el almacenamiento, así que el aviso no aparece hasta entonces.
- **Ese aviso no lleva botones: se toca entero.** Al apretar un botón que abre una pantalla, Android pide el PIN; al tocar el aviso, no.
- **Lo que se queda en la pantalla de bloqueo no suena, pero tampoco es «silencioso»:** a esos avisos, muchos teléfonos los esconden de ahí.

## A quién se manda a consultar antes

- **Menores de 5 años:** en los diez malestares.
- **De 5 a 11 y desde los 65:** con diarrea, vómito o deshidratación, y sin dar cantidades de suero.

Estas edades son criterio propio a partir de las fuentes, y son de lo primero que tiene que mirar un médico.

## Clave y datos

- **De la misma clave salen dos llaves distintas,** una para la zona cerrada y otra para el respaldo. Tener una no da la otra.
- **La clave pasa por Argon2id** con 64 MB de memoria, que hace muy lento probar claves.
- **En un teléfono nuevo, la zona cerrada nace con las llaves del respaldo:** la clave y las doce palabras siguen siendo las mismas.
- **Cambiar la clave no vuelve a cifrar la historia.** Solo cambia la envoltura de la llave.
- **La lista de apps recientes muestra el ícono,** no la última pantalla que se vio.
- **El ejemplo es una demostración aislada con una clave pública.** «Empezar de verdad» lo borra todo.

## Cómo está hecho

- **Sin Gradle.** El APK sale de las herramientas del SDK en unos segundos.
- **Sirve con un navegador interno desde la versión 100.** Lo más antiguo que se probó es la 102. Si el del teléfono es más viejo, la app dice cómo actualizarlo.
- **La versión del navegador es una demostración:** guarda en IndexedDB y sin cifrar.
- **Las guías envejecen.** La app guarda la fecha en que se leyeron las fuentes y al año pide actualizarlas.
