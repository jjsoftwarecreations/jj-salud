/** Lo pesado del escáner, en otro hilo para que la pantalla no se trabe. */
import { aclarar, buscarHoja, enderezar } from './escaner.js';

self.onmessage = ({ data: { id, que, foto, esquinas } }) => {
  try {
    if (que === 'buscar') return self.postMessage({ id, sale: buscarHoja(foto) });
    const sale = aclarar(enderezar(foto, esquinas));
    self.postMessage({ id, sale }, [sale.px.buffer]);
  } catch (e) { self.postMessage({ id, falla: String(e) }); }
};
