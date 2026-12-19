/* Animaciones al entrar en pantalla. Sin JavaScript la página se ve completa. */
(function () {
  var doc = document.documentElement;
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  doc.classList.add('anima');
  function formato(x, d) {
    var p = x.toFixed(d).split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
    return p.join(',');
  }
  function contar(el) {
    var fin = el.textContent, v = +el.dataset.v, d = +el.dataset.d, t0 = null;
    requestAnimationFrame(function paso(t) {
      if (t0 === null) t0 = t;
      var k = Math.min((t - t0) / 1400, 1);
      el.textContent = k < 1 ? formato(v * (1 - Math.pow(1 - k, 3)), d) : fin;
      if (k < 1) requestAnimationFrame(paso);
    });
  }
  var ojo = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      ojo.unobserve(e.target);
      e.target.classList.add('visto');
      e.target.querySelectorAll('.cuenta').forEach(contar);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.revela').forEach(function (el) { ojo.observe(el); });
  addEventListener('scroll', function () {
    doc.style.setProperty('--avance', scrollY / Math.max(1, doc.scrollHeight - innerHeight));
  }, { passive: true });
  /* brillo que sigue al puntero sobre las tarjetas */
  addEventListener('pointermove', function (e) {
    var t = e.target.closest && e.target.closest('.panel,.cifras div,.tarjetas article');
    if (!t) return;
    var r = t.getBoundingClientRect();
    t.style.setProperty('--x', e.clientX - r.left + 'px');
    t.style.setProperty('--y', e.clientY - r.top + 'px');
  }, { passive: true });
})();
