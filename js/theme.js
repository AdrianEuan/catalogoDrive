// Tema claro / oscuro. Se carga antes que la página para que no parpadee.
// 'auto' sigue al tema del teléfono o de la computadora.
(function () {
  var KEY = 'catalogo.theme';
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  function get() {
    try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; }
  }
  function apply(t) {
    var root = document.documentElement;
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
    else root.removeAttribute('data-theme');
    var dark = t === 'dark' || (t !== 'light' && mq.matches);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#171512' : '#f3efe6');
  }
  window.CatalogoTheme = {
    get: get,
    set: function (t) {
      try { localStorage.setItem(KEY, t); } catch (e) {}
      apply(t);
    },
  };
  apply(get());
  if (mq.addEventListener) mq.addEventListener('change', function () { apply(get()); });
})();
