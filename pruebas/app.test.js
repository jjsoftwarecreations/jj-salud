/** Usa la app armada como una persona. Antes: npm run armar. */
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrirApp as abrir, abrirChrome, revisarPantalla, servir } from '../nucleo/pruebas/navegador.js';

/** Con `ejemplo`, espera a que estén Rosa y Luis. */
const abrirApp = (c, url, { ejemplo, ...o } = {}) => abrir(c, url, { ahora: '2026-12-22T21:40:00', ...o, ejemplo: ejemplo && (() => window.app.marco.actual().p === 'hoy' && window.app.c()?.personas().length === 2) });
let sitio, chrome;
before(async () => { sitio = await servir(); chrome = await abrirChrome(); });
after(async () => { await chrome.close(); sitio.cerrar(); });
const con = (nombre, opciones, hacer) => test(nombre, async () => { const app = await abrirApp(chrome, sitio.url, opciones); try { await hacer(app); assert.deepEqual(app.fallas, []); } finally { await app.cerrar(); } });
const CLAVE = 'sol mango río';
/** La primera vez, con su clave, hasta «Hoy». Devuelve las doce palabras. */
async function empezar(app, nombre = 'Ana', mas = {}) {
  await app.toca('Empezar'); await app.escribe('clave', CLAVE); await app.escribe('otra', CLAVE); await app.guarda(); await app.ve('Ya las anoté');
  const palabras = await app.p.locator('.palabras li').allInnerTexts();
  await app.toca('Ya las anoté'); if (await app.p.getByText('Solo la clave').isVisible()) await app.toca('Solo la clave');
  await app.escribe('nombre', nombre); for (const [k, v] of Object.entries(mas)) await app.escribe(k, v);
  await app.guarda(); await app.toca('Entrar'); await app.ve('Hoy, martes 22');
  return palabras;
}
const enlace = async (app) => new URL((await app.llamadas()).at(-1)[1]);

con('la primera vez: clave, doce palabras, una persona y a la pantalla de hoy', {}, async (app) => {
  await app.toca('Empezar');
  await app.escribe('clave', '12345678'); await app.escribe('otra', '12345678'); await app.guarda(); await app.ve('Muy fácil de adivinar');
  await app.escribe('clave', CLAVE); await app.escribe('otra', 'otra cosa'); await app.guarda(); await app.ve('No es igual a la primera');
  await app.atras();
  const palabras = await empezar(app); assert.equal(palabras.length, 12); assert.equal(new Set(palabras).size > 9, true);
  await app.ve('Ninguna medicina para hoy'); assert.equal(await app.atras(), false);
});

con('emergencia sin internet y sin la clave: tres toques y menos de cinco segundos', { ejemplo: true }, async (app) => {
  await app.p.evaluate(() => window.app.puente.cerrar()); await app.ve('Es la demostración');
  await app.cx.setOffline(true);
  const t = Date.now();
  await app.toca('Emergencia'); await app.toca('Se atora'); await app.toca('Adulto o niño'); await app.ve('5 golpes en la espalda.');
  assert.ok(Date.now() - t < 5000);
  await app.toca('Ya van 5'); await app.ve('5 compresiones en el abdomen.'); await app.toca('Ya van 5'); await app.ve('Repite 5 y 5');
  await app.toca('Dejó de responder'); await app.ve('Acuéstala y comprime'); await app.p.waitForTimeout(1200); assert.match(await app.p.locator('.rcp').innerText(), /^[234]$/);
  await app.toca('911'); assert.deepEqual((await app.llamadas()).at(-1), ['llamar', '911']);
  for (let i = 0; i < 4; i++) await app.atras();
  await app.ve('Se atora: ¿quién?'); await app.atras(); await app.ve('¿Qué pasa?');
  await app.toca('Tarjeta de Rosa'); await app.ve('O positivo'); assert.match(await app.dice(), /Penicilina[\s\S]*Luis, su hijo: 097 000 0000/);
});

con('un bebé: ninguna pantalla propone comprimir el abdomen', { ejemplo: true }, async (app) => {
  await app.accion('pestana|emergencia'); await app.toca('Se atora'); await app.toca('Bebé');
  const ver = async () => assert.doesNotMatch((await app.dice()).replace('A un bebé nunca se le aprieta la barriga.', ''), /abdomen|barriga|ombligo/i);
  await app.ve('boca abajo'); await ver(); await app.toca('Ya van 5'); await app.ve('A un bebé nunca se le aprieta la barriga'); await ver();
  await app.toca('Ya van 5'); await ver(); await app.toca('Dejó de responder'); await app.ve('30 compresiones y 2 respiraciones'); await ver();
});

con('dolor de cabeza con una señal grave: no aparece ningún consejo de casa', { ejemplo: true }, async (app) => {
  await app.accion('pestana|sintomas'); await app.toca('Dolor de cabeza'); await app.toca('Le cuesta hablar, ver o caminar');
  await app.ve('Ve a emergencias'); assert.doesNotMatch(await app.dice(), /Agua y descanso|analgésico|Pregúntame/i);
  await app.toca('Qué hacer mientras tanto'); await app.ve('Mira tres cosas'); await app.atras(); await app.ve('Ve a emergencias');
  await app.toca('Avisar a su doctor'); await app.toca('Dr. Paz');
  const t = (await enlace(app)).searchParams.get('text'); assert.match(t, /^Hola, Dr\. Paz\. Rosa, 58 años, tiene dolor de cabeza desde las 21:4\d; le cuesta hablar, ver o caminar/); assert.match(t, /Alergias: penicilina\./);
  await app.accion('pestana|historia'); await app.ve('Tuvo una señal de emergencia');
});

con('dolor de cabeza leve: medidas, pregunta a las dos horas y avisa que es el tercero del mes', { ejemplo: true }, async (app) => {
  await app.accion('pestana|sintomas'); await app.toca('Dolor de cabeza'); await app.toca('Ninguna'); await app.ve('Agua y descanso'); await app.ve('Espera a las 2:10');
  await app.toca('Pregúntame en 2 horas'); await app.elige('intensidad', '6'); await app.guarda(); await app.ve('¿Cómo sigue Rosa?');
  const a = (await app.agenda()).find((x) => x.id.startsWith('m-')); assert.equal(a.titulo, '¿Cómo sigue Rosa?'); assert.equal(new Date(a.cuando).getHours(), 23); assert.doesNotMatch(JSON.stringify(a), /cabeza/i);
  await app.accion('ir|mejoro'); await app.ve('Es el tercero en un mes'); await app.toca('Sí'); assert.match(await app.hoja(), /tercero en un mes[\s\S]*control del 8 de enero/);
  await app.toca('Entendido'); await app.accion('pestana|historia'); await app.ve('6 de 10. Mejoró en casa');
});

con('si no mejora, revisa otra vez las señales y manda a llamar', { ejemplo: true }, async (app) => {
  await app.ir('anotarMalestar', { que: 'garganta' }); await app.guarda(); await app.accion('ir|mejoro'); await app.toca('No, o vuelve seguido');
  await app.ve('No puede tragar'); await app.toca('Ninguna'); await app.ve('Llama a su médico'); await app.toca('Escribirle'); await app.toca('Dr. Paz');
  assert.match((await enlace(app)).searchParams.get('text'), /tiene dolor de garganta desde las 21:4\d, 4 de 10; en 24 horas tomó Analgésico \(22:10, 5:10, 12:10, 20:10\)\./);
});

con('tope: con 4 en 24 horas y un máximo de 4, dice a qué hora puede', { ejemplo: true }, async (app) => {
  await app.accion('ir|elegirMedicina'); await app.toca('Analgésico'); await app.ve('Espera a las 2:10');
  assert.match(await app.dice(), /Ya van 4 en 24 horas, y la última fue a las 20:10/); assert.equal(await app.p.getByText('Me la tomé ahora').count(), 0);
  await app.toca('Avisar a las 2:10'); const a = (await app.agenda()).find((x) => x.id.startsWith('a-')); assert.deepEqual([new Date(a.cuando).getHours(), new Date(a.cuando).getMinutes()], [2, 10]); assert.doesNotMatch(a.titulo + a.texto, /analg/i);
  await app.recarga('2026-12-23T02:11:00'); await app.toca('Abrir'); await app.ir('tomar', { id: 'ej-analgesico' }); await app.ve('Puede tomar');
  await app.toca('Me la tomé ahora'); await app.ve('Espera');
  assert.equal(await app.p.evaluate(() => window.app.base().uno('articulos', 'ej-analgesico').cuantos), 1300);
  await app.toca('Deshacer'); await app.ve('Puede tomar'); assert.equal(await app.p.evaluate(() => window.app.base().uno('articulos', 'ej-analgesico').cuantos), 1400);
});

con('otra caja con el mismo ingrediente también espera, y lo que ya se tomó se puede anotar', { ejemplo: true }, async (app) => {
  await app.ir('tomar', { id: 'ej-antigripal' }); await app.ve('Espera a las 5:10'); await app.ve('También cuenta Analgésico');
  await app.toca('Ya me la tomé'); await app.toca('Ahora'); await app.ve('Pasó del máximo del día'); await app.toca('1800 836366');
  assert.deepEqual((await app.llamadas()).at(-1), ['llamar', '1800836366']);
});

con('receta: recuerda la alergia antes de guardar, cuenta 21 tomas y descuenta de la caja', { ejemplo: true }, async (app) => {
  await app.ir('recetaForma'); await app.ve('Rosa tiene alergia a: penicilina');
  await app.escribe('nombre', 'Penicilina de muestra'); await app.escribe('cantidad', '1 tableta'); await app.guarda();
  assert.match(await app.hoja(), /Cuidado: Rosa tiene alergia a: penicilina/); await app.p.locator('.hoja .bt.b').first().click(); await app.p.waitForTimeout(300);
  assert.equal(await app.p.evaluate(() => window.app.c().recetas('ej-rosa').length), 2);
  await app.escribe('nombre', 'Vitamina'); await app.escribe('dia', '2026-12-20'); await app.escribe('hora', '06:00'); await app.ve('Son 21 tomas.'); assert.match(await app.dice(), /La última, el sábado 26 a las 22:00/);
  await app.elige('articulo', 'ej-presion'); await app.escribe('porToma', '0,5'); await app.guarda(); assert.match(await app.hoja(), /Confirma en la caja/); await app.toca('Ya lo confirmé'); await app.ve('Van 0 de 21');
  await app.toca('Tomada, la de las 14:00'); await app.p.waitForTimeout(100);
  assert.equal(await app.p.evaluate(() => window.app.base().uno('articulos', 'ej-presion').cuantos), 450);
});

con('una toma se marca tocando la hora, se corrige y deja rastro', { ejemplo: true }, async (app) => {
  await app.p.locator('.capsula', { hasText: 'En 20 minutos' }).locator('.h').click(); await app.ve('Tomada a las 21:4'); await app.ve('tomada a las');
  await app.p.locator('.capsula.ya').last().locator('.d').click(); await app.toca('No la tomó'); await app.toca('Me cayó mal'); await app.ve('No la tomó: me cayó mal');
  assert.deepEqual(await app.p.evaluate(() => { const b = window.app.base(), t = b.todos('tomas', (x) => x.receta === 'ej-anti' && x.n === 8); return [t.length, t[0].estado, b.todos('cambios', (x) => x.fila === t[0].id).length > 0]; }), [1, 'omitida', true]);
});

con('la alarma: persona y cantidad, y lo contestado con la app cerrada aparece al abrirla', { ejemplo: true }, async (app) => {
  const l = await app.agenda(); assert.doesNotMatch(JSON.stringify(l.map((x) => [x.titulo, x.texto, x.pie])), /antibi|presi|penici|garganta|suero/i); assert.equal(l.find((x) => x.id === 't-ej-anti-8').titulo, 'Rosa, 1 cápsula');
  await app.p.evaluate(() => { const t = new Date(2026, 11, 22, 22, 3).getTime(); window.__puente.sonar([{ tipo: 'sono', id: 't-ej-anti-8', cuando: t - 180_000, real: t - 170_000 }, { tipo: 'respuesta', id: 't-ej-anti-8', valor: 'si', motivo: '', real: t }]); window.app.puente.cerrar(); });
  await app.ve('Es la demostración'); await app.toca('Abrir'); await app.ve('Tomada a las 22:03'); assert.match(await app.dice(), /Tomada a las 22:03/);
  await app.p.evaluate(() => window.app.marco.ir('receta', { id: 'ej-anti' })); await app.ve('Van 9 de 21');
});

con('historia: una visita se encuentra por doctor, por fecha y por lugar', { ejemplo: true }, async (app) => {
  await app.accion('ir|visitaForma'); await app.guarda(); await app.ve('Escribe por qué fue');
  await app.escribe('motivo', 'Dolor de rodilla'); await app.escribe('fecha', '2026-12-10'); await app.escribe('donde', 'Policlínico del norte'); await app.elige('contacto', 'ej-leon'); await app.escribe('volver', '2027-01-05'); await app.escribe('volverHora', '09:15'); await app.guarda(); await app.ve('5 de enero de 2027, 9:15');
  await app.p.evaluate(() => window.app.marco.ir('historia', {}, { limpio: true })); await app.p.waitForTimeout(100);
  for (const [q, si] of [['leon rodilla', 'Dolor de rodilla'], ['policlinico', 'Dolor de rodilla'], ['10 de diciembre', 'Dolor de rodilla'], ['garganta paz', 'Dolor de garganta'], ['esguince', 'Se torció el tobillo'], ['2024', 'Terapia física']]) { await app.escribe('q', q); await app.p.waitForTimeout(60); assert.match(await app.p.locator('#hitos').innerText(), new RegExp(si), q); }
  await app.escribe('q', 'zzz'); await app.ve('Nada con esas palabras');
  assert.ok((await app.agenda()).some((x) => x.titulo === 'Mañana Rosa tiene una cita' && new Date(x.cuando).getDate() === 4));
});

con('botiquín: lo vencido pasa solo a la lista de compras, y al reponerlo sale', { ejemplo: true }, async (app) => {
  await app.accion('pestana|botiquin'); await app.toca('Lista de compras: 3'); await app.toca('Mandarla por WhatsApp');
  assert.equal((await enlace(app)).searchParams.get('text'), 'Para comprar en la farmacia:\n- Esparadrapo\n- Suero fisiológico (el que hay ya venció)\n- Guantes desechables (quedan 2 pares)');
  await app.p.locator('.fil', { hasText: 'Suero' }).getByText('Comprado').click(); await app.escribe('caduca', '10/2026'); await app.guarda(); await app.ve('Esa fecha ya pasó'); await app.escribe('caduca', '11/2027'); await app.escribe('cuantos', '6'); await app.guarda();
  assert.doesNotMatch(await app.dice(), /Suero/);
});

con('botiquín nuevo: empieza con la lista de partida y lo que no se marca falta', {}, async (app) => {
  await empezar(app); await app.accion('pestana|botiquin'); await app.ve('¿Qué tienes ya?'); await app.toca('Revisarlo');
  assert.equal(await app.p.locator('input[name=hay]').count(), 10); for (const n of [0, 6, 7]) await app.p.locator('input[name=hay]').nth(n).dispatchEvent('click');
  await app.guarda(); await app.ve('Faltan 7'); await app.toca('Lista de compras: 7');
});

con('medidas: la presión pide dos números, y 38,2 grados ofrece revisar las señales', { ejemplo: true }, async (app) => {
  await app.ir('medidas', { tipo: 'presion' }); await app.accion('medir|presion'); await app.escribe('valor', '80'); await app.escribe('valor2', '120'); await app.p.locator('.hoja [type=submit]').click(); await app.ve('El primer número es el mayor');
  await app.escribe('valor', '126'); await app.escribe('valor2', '80'); await app.p.locator('.hoja [type=submit]').click(); await app.ve('126 / 80');
  await app.toca('Temperatura'); await app.accion('medir|temperatura'); await app.escribe('valor', '38,2'); await app.p.locator('.hoja [type=submit]').click(); await app.ve('38,2 °C: tiene fiebre'); await app.toca('Revisar las señales'); await app.ve('Le sangra la nariz o las encías');
  await app.toca('Ninguna'); await app.ve('Puede ser dengue');
  await app.ir('medidas'); await app.accion('medir|peso'); await app.escribe('valor', '96,2'); await app.p.locator('.hoja [type=submit]').click(); await app.ve('Antes era 66,2 kg'); await app.p.locator('.hoja [type=submit]').click(); await app.ve('96,2 kg');
});

con('con un niño no calcula nada, y con un bebé no da consejos de casa', {}, async (app) => {
  await empezar(app, 'Leo', { nacimiento: '2018-05-02' });
  await app.p.evaluate(() => window.app.guardar((tx) => tx.insertar('articulos', { id: 'x', lista: 'medicinas', nombre: 'Jarabe', hay: true, horas: 6, maximo: 400, para: 'dolor' })));
  await app.ir('tomar', { id: 'x' }); await app.ve('Con niños, la app no calcula'); assert.equal(await app.p.getByText('Me la tomé').count(), 0);
  await app.ir('enCasa', { que: 'diarrea' }); await app.ve('Un niño se deshidrata más rápido'); assert.doesNotMatch(await app.dice(), /cucharadita/);
  await app.ir('suero'); assert.doesNotMatch(await app.dice(), /cucharadita/);
  await app.p.evaluate(() => { const p = window.app.c().personas()[0]; window.app.guardar((tx) => tx.cambiar('personas', p.id, { nacimiento: '2026-08-02' })); });
  await app.ir('enCasa', { que: 'cabeza' }); await app.ve('Con un bebé no se espera'); assert.doesNotMatch(await app.dice(), /Agua y descanso/);
});

con('la tarjeta sale en PDF del tamaño de una de banco, y vacía no se publica', { ejemplo: true }, async (app) => {
  await app.ir('tarjetaLista'); const baja = app.p.waitForEvent('download'); await app.toca('Para la billetera'); const b = readFileSync(await (await baja).path());
  assert.equal(b.subarray(0, 5).toString(), '%PDF-'); assert.ok(b.length > 8000);
  await app.ir('tarjetaForma'); for (const k of ['sangre', 'alergia', 'toma', 'tiene', 'avisar', 'numero']) await app.escribe(k, ''); await app.guarda();
  assert.equal(await app.p.evaluate(() => JSON.parse(window.app.puente.leer('abierto.json')).tarjetas), undefined);
  await app.accion('pestana|emergencia').catch(() => {}); await app.ir('emergencia'); assert.equal(await app.p.getByText('Tarjeta de Rosa').count(), 0);
});

con('resumen para la cita: una hoja con lo que se eligió y las preguntas', { ejemplo: true }, async (app) => {
  await app.ir('resumen'); await app.escribe('preguntas', '¿Los dolores de cabeza son por la presión?\n¿Puede dejar la medicina?'); await app.elige('quiere', 'medidas'); await app.p.waitForTimeout(100); assert.match(await app.p.locator('[name=preguntas]').inputValue(), /dejar la medicina/);
  const baja = app.p.waitForEvent('download'); await app.guarda(); const b = readFileSync(await (await baja).path()).toString('latin1'); assert.equal((b.match(/\/Type \/Page\b/g) ?? b.match(/\/Type\/Page\b/g)).length, 1);
  await app.ir('resumen'); assert.match(await app.p.locator('[name=preguntas]').inputValue(), /presión/);
});

con('la zona cerrada: nada privado queda a la vista, y solo abren la clave, las palabras o la huella', {}, async (app) => {
  const palabras = await empezar(app, 'Ana', { alergias: 'mariscos' });
  const abierto = await app.p.evaluate(() => window.app.puente.leer('abierto.json')); assert.doesNotMatch(abierto, /Ana|mariscos/);
  await app.ir('ajustes'); await app.toca('Cerrar ahora'); await app.ve('Tu clave');
  assert.equal(await app.p.evaluate(() => window.app.base()), null); assert.match(await app.p.evaluate(() => { try { return String(window.app.puente.leer('datos.json', 'cerrada')); } catch (e) { return e.message; } }), /cerrad/i);
  await app.ir('historia'); await app.ve('Tu clave'); await app.escribe('clave', 'otra clave'); await app.guarda(); await app.ve('Esa no es la clave');
  await app.escribe('clave', CLAVE); await app.guarda(); await app.ve('Aquí va su historia'); // vuelve a donde iba
  await app.p.evaluate(() => window.app.puente.cerrar()); await app.toca('Olvidé la clave'); await app.escribe('palabras', palabras.slice(0, 11).join(' ')); await app.guarda(); await app.ve('son doce');
  await app.escribe('palabras', palabras.join(' ').toUpperCase()); await app.guarda(); await app.ve('Pon una clave nueva'); await app.escribe('clave', 'luna verde pan'); await app.escribe('otra', 'luna verde pan'); await app.guarda(); await app.ve('Historia de Ana');
  await app.p.evaluate(() => window.app.puente.cerrar()); await app.escribe('clave', CLAVE); await app.guarda(); await app.ve('Esa no es la clave'); await app.escribe('clave', 'luna verde pan'); await app.guarda(); await app.ve('Historia de Ana');
});

con('teléfono nuevo: con el archivo y la clave vuelven la historia, las fotos y las alarmas', {}, async (app) => {
  const palabras = await empezar(app);
  await app.p.evaluate(async () => { const { base, guardar, reloj } = window.app; const p = base().todos('personas')[0].id; guardar((tx) => { tx.insertar('recetas', { persona: p, nombre: 'Antibiótico', cantidad: '1 cápsula', cadaHoras: 8, dias: 7, inicio: reloj.ahora() + 36e5 }); tx.insertar('visitas', { persona: p, fecha: '2026-12-19', tipo: 'medicina', motivo: 'Control de prueba' }); }); });
  await app.ir('historia'); await app.toca('Control de prueba'); const elige = app.p.waitForEvent('filechooser'); await app.toca('Foto de la receta'); await app.p.waitForTimeout(300);
  await app.toca('Galería'); await (await elige).setFiles(new URL('../www/ejemplo/receta.jpg', import.meta.url).pathname); await app.toca('Usar esta'); await app.toca('Listo');
  await app.p.waitForFunction(() => window.app.base().todos('visitas')[0].archivos?.length === 1, null, { timeout: 15_000 });
  await app.ir('respaldo'); const baja = app.p.waitForEvent('download'); await app.toca('Respaldar ahora'); const archivo = await (await baja).path();
  const cruda = readFileSync(archivo); for (const x of ['Ana', 'Antibiótico', 'Control de prueba', 'JFIF', 'sol mango']) assert.equal(cruda.includes(Buffer.from(x)), false, x);
  const antes = await app.p.evaluate(() => window.app.base().texto()), alarmas = (await app.agenda()).filter((x) => x.id.startsWith('t-')).length; assert.equal(alarmas, 21);

  for (const [campo, v] of [['clave', CLAVE], ['palabras', palabras.join(' ')]]) {
    const nuevo = await abrirApp(chrome, sitio.url), trae = async (k, x) => { await nuevo.ir('traerRespaldo'); const e = nuevo.p.waitForEvent('filechooser'); await nuevo.toca('Elegir el archivo'); await (await e).setFiles(archivo); await nuevo.ve('Abrir la copia'); if (k === 'palabras') await nuevo.toca('Olvidé la clave'); await nuevo.escribe(k, x); await nuevo.guarda(); };
    await trae('clave', 'otra cosa distinta'); await nuevo.ve('La clave no es la de este respaldo'); assert.equal(await nuevo.p.evaluate(() => window.app.puente.tieneClave()), false);
    await trae(campo, v); await nuevo.ve('Listo: ya está todo aquí');
    const tablas = (t) => { const { tablas: x } = JSON.parse(t); delete x.ajustes; for (const k in x) x[k].sort((a, b) => (a.id < b.id ? -1 : 1)); return x; };
    assert.deepEqual(tablas(await nuevo.p.evaluate(() => window.app.base().texto())), tablas(antes));
    assert.equal(await nuevo.p.evaluate(() => Object.keys(window.app.puente.lista('cerrada')).filter((n) => n.endsWith('.jpg')).length), 2);
    assert.equal((await nuevo.agenda()).filter((x) => x.id.startsWith('t-')).length, alarmas);
    // La misma clave y las mismas palabras abren también el teléfono nuevo.
    await nuevo.p.evaluate(() => window.app.puente.cerrar()); await nuevo.escribe('clave', CLAVE); await nuevo.guarda(); await nuevo.p.waitForFunction(() => window.app.base()); assert.deepEqual(nuevo.fallas, []); await nuevo.cerrar();
  }
});

con('de la demostración a la de verdad: se borra todo y empieza de cero', { ejemplo: true }, async (app) => {
  await app.toca('Empezar de verdad'); await app.p.locator('.hoja').getByText('Empezar', { exact: true }).click(); await app.p.waitForFunction(() => window.app?.marco?.actual().p === 'bienvenida');
  assert.deepEqual(await app.p.evaluate(() => [window.app.puente.tieneClave(), window.app.puente.leer('abierto.json'), window.__puente.agenda().length]), [false, null, 0]);
});

con('borrar a una persona se lleva lo suyo a la papelera, y se recupera entero', { ejemplo: true }, async (app) => {
  await app.ir('persona', { id: 'ej-rosa' }); await app.toca('Borrar a Rosa'); await app.p.locator('.hoja').getByText('Borrar', { exact: true }).click(); await app.p.waitForTimeout(150);
  assert.equal(await app.p.evaluate(() => JSON.parse(window.app.puente.leer('abierto.json')).tarjetas), undefined); assert.equal((await app.agenda()).filter((x) => x.id.startsWith('t-')).length, 0);
  await app.ir('papelera'); await app.toca('Recuperar'); assert.equal(await app.p.evaluate(() => window.app.c().visitas('ej-rosa').length), 10); assert.ok((await app.agenda()).some((x) => x.id === 't-ej-anti-8'));
});

con('lo que se escribe nunca se ejecuta', { ejemplo: true }, async (app) => {
  const malo = '<img src=x onerror="window.roto=1"><script>window.roto=1</script>';
  await app.p.evaluate((m) => window.app.guardar((tx) => { tx.cambiar('personas', 'ej-rosa', { nombre: m.slice(0, 30), alergias: m, tiene: m }); tx.cambiar('visitas', 'ej-v1', { motivo: m, dijeron: m, donde: m }); tx.cambiar('articulos', 'ej-gasas', { nombre: m.slice(0, 60) }); tx.cambiar('recetas', 'ej-anti', { nombre: m.slice(0, 60), cantidad: m.slice(0, 40) }); }), malo);
  for (const [p, d] of [['hoy'], ['historia'], ['visita', { id: 'ej-v1' }], ['botiquin'], ['receta', { id: 'ej-anti' }], ['resumen'], ['ficha'], ['sintomas'], ['contactos']]) await app.ir(p, d ?? {});
  assert.equal(await app.p.evaluate(() => window.roto), undefined); app.fallas.length = 0;
});

con('se lee y se toca bien: contraste, tamaños y nada fuera de la pantalla', { ejemplo: true }, async (app) => {
  const pantallas = [['hoy'], ['historia'], ['visita', { id: 'ej-v1' }], ['visitaForma'], ['malestarVisto', { id: 'ej-m1' }], ['emergencia'], ['edad', { s: 'atora' }], ['guia', { s: 'atora', e: 'adulto' }], ['guia', { s: 'atora', e: 'bebe', camino: ['golpe', 'aprieta', 'repite', 'cae'] }], ['guia', { s: 'pecho' }], ['guia', { s: 'sangra', camino: ['donde', 'nariz'] }], ['guia', { s: 'convulsiona', camino: ['despeja', 'senales', 'lado', 'hoy'] }], ['guia', { s: 'enveneno', camino: ['mira', 'toxico', 'llama'] }], ['guia', { s: 'alergia', e: 'adulto', camino: ['senales', 'pluma', 'inyecta', 'llama', 'acuesta', 'ahora'] }], ['tarjeta'], ['botiquin'], ['botiquin', { lista: 'medicinas' }], ['revisar'], ['articulo', { id: 'ej-suero' }], ['articuloForma', { lista: 'medicinas' }], ['compras'], ['elegirMedicina'], ['tomar', { id: 'ej-analgesico' }], ['tomar', { id: 'ej-antigripal' }], ['sintomas'], ['malestar', { que: 'cabeza' }], ['grave', { que: 'cabeza', guia: 'derrame' }], ['enCasa', { que: 'fiebre' }], ['anotarMalestar', { que: 'fiebre' }], ['suero'], ['noCede', { que: 'cabeza' }], ['recetas'], ['receta', { id: 'ej-anti' }], ['recetaForma'], ['medidas'], ['medidas', { tipo: 'presion' }], ['resumen'], ['ficha'], ['persona', { nueva: true }], ['tarjetaForma'], ['tarjetaLista'], ['contactos'], ['contacto', { nuevo: true }], ['escribir', { id: 'ej-paz' }], ['ajustes'], ['alarmas'], ['respaldo'], ['papelera'], ['fuentes'], ['candado'], ['candado', { palabras: true }], ['claveNueva'], ['bienvenida'], ['cambiarClave']];
  for (const [p, d] of pantallas) { await app.ir(p, d ?? {}); await app.p.waitForTimeout(230); assert.deepEqual(await revisarPantalla(app, ['guia', 'emergencia', 'edad'].includes(p)), [], `${p} ${JSON.stringify(d ?? '')}`); }
});

con('con diez años de historia, abre en menos de dos segundos', { ejemplo: true }, async (app) => {
  await app.p.evaluate(() => window.app.guardar((tx) => {
    const d = (n) => new Date(Date.UTC(2026, 11, 20) - n * 864e5).toISOString().slice(0, 10);
    for (let i = 0; i < 400; i++) tx.insertar('visitas', { persona: 'ej-rosa', fecha: d(i * 9), tipo: 'medicina', motivo: `Visita ${i}`, donde: 'Clínica del centro', dijeron: 'Texto de lo que dijeron en la consulta. '.repeat(8) });
    for (let i = 0; i < 3000; i++) tx.insertar('medidas', { persona: 'ej-rosa', tipo: i % 2 ? 'peso' : 'temperatura', cuando: Date.UTC(2026, 11, 20) - i * 1.2 * 864e5, valor: i % 2 ? 66_000 + (i % 40) * 50 : 365 + (i % 9) });
    for (let i = 0; i < 100; i++) tx.insertar('recetas', { id: `r${i}`, persona: 'ej-rosa', nombre: `Medicina ${i}`, cantidad: '1 tableta', cadaHoras: 24, dias: 30, inicio: Date.UTC(2016, 11, 20) + i * 36 * 864e5 });
    for (let i = 0; i < 3000; i++) tx.insertar('tomas', { receta: `r${i % 100}`, n: Math.floor(i / 100), estado: 'dada', cuando: Date.UTC(2016, 11, 20) + i * 864e5 });
  }));
  await app.p.waitForTimeout(400); await app.recarga(); await app.ve('Es la demostración');
  const t = await app.p.evaluate(async () => { const t0 = performance.now(); document.querySelector('[data-a=abrirDemo]').click(); while (window.app.marco.actual().p !== 'hoy') await new Promise((r) => setTimeout(r, 5)); document.body.offsetHeight; return performance.now() - t0; });
  assert.ok(t < 2000, `tardó ${Math.round(t)} ms`);
  const h = await app.p.evaluate(() => { const t0 = performance.now(); window.app.marco.ir('historia', {}, { limpio: true }); document.body.offsetHeight; return performance.now() - t0; }); assert.ok(h < 1000, `la historia tardó ${Math.round(h)} ms`);
});
