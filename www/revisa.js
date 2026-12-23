/* Si el navegador interno del teléfono es muy viejo, lo dice en vez de quedarse en blanco. */
(function () {
  var sirve = typeof Array.prototype.at === 'function' && typeof structuredClone === 'function' && window.crypto && crypto.subtle;
  if (!sirve) document.getElementById('app').innerHTML = '<div style="padding:40px 24px;font:18px sans-serif"><h1>Falta una actualización</h1><p>Abre Play Store, busca «Android System WebView», actualízalo y vuelve a entrar.</p></div>';
})();
