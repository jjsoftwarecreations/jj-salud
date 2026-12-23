/** La página que rodea a la demostración: en un teléfono abre la app directo; en una computadora la muestra al lado. */
(function () {
  if (window.innerWidth < 700) { location.replace('app/?ejemplo'); return; }
  var marco = document.querySelector('iframe'), botones = document.querySelectorAll('.prueba button');
  marco.src = 'app/?ejemplo';
  botones.forEach(function (b) {
    b.addEventListener('click', function () {
      var app = marco.contentWindow.app;
      if (!app || !app.marco) return;
      botones.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var ir = JSON.parse(b.dataset.ir);
      app.marco.ir('hoy', {}, { limpio: true });
      ir.forEach(function (x) { app.marco.ir(x[0], x[1] || {}); });
      marco.focus();
    });
  });
})();
