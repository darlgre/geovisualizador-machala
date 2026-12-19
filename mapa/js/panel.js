/* Panel de capas propio (sustituye al árbol de qgis2web) y animación de entrada del mapa. */
function panelCapas(map, arbol) {
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var movil = innerWidth < 700;
  var SECCIONES = [
    ['La ciudad', ['Equipamientos', 'Parcelas', 'Red vial', 'Áreas verdes', 'Hidrografía']],
    ['Análisis', ['Cobertura educación', 'Cobertura salud', 'Zona bajo']],
    ['Territorio y satélite', ['Límite del área', 'Clasificación satelital', 'Cuenca']]
  ];
  var ALEJAN = ['Cobertura', 'Clasificación', 'Cuenca'];  // al encenderlas se encuadran para que se vean completas
  var CLASES = [['#a50f15', 'Construido'], ['#5aae61', 'Vegetación'], ['#f6e8a6', 'Suelo desnudo'], ['#2166ac', 'Agua']];

  function el(tag, clase, padre, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    if (padre) padre.appendChild(e);
    return e;
  }
  var capas = arbol.map(function (c) {
    var t = document.createElement('div');
    t.innerHTML = c.label;
    var filas = Array.prototype.map.call(t.querySelectorAll('tr'), function (tr) {
      return { img: tr.querySelector('img').getAttribute('src'), nombre: tr.textContent.trim() };
    });
    var tabla = t.querySelector('table');
    if (tabla) tabla.remove();
    var img = t.querySelector('img');
    return { nombre: t.textContent.trim(), img: img && img.getAttribute('src'), filas: filas, capa: c.layer, base: !!c.radioGroup };
  });
  function buscar(inicio) { return capas.filter(function (c) { return c.nombre.indexOf(inicio) === 0; })[0]; }

  var area = buscar('Límite del área').capa.getBounds();
  function relleno() { return { paddingBottomRight: [!movil && !panel.classList.contains('cerrado') ? 340 : 0, 0], paddingTopLeft: [0, 60] }; }
  function volar(b) {
    var o = relleno();
    if (quieto) map.fitBounds(b, o); else { o.duration = 1.4; map.flyToBounds(b, o); }
  }

  var panel = el('aside', 'panel-capas' + (movil ? ' cerrado' : ''), document.body);
  panel.setAttribute('aria-label', 'Capas del mapa');
  var abrir = el('button', 'abrir-capas', document.body, 'Capas');
  abrir.type = 'button';
  var cab = el('header', '', panel);
  el('h2', '', cab, 'Capas');
  var centrar = el('button', 'pildora', cab, 'Volver al campus');
  var cerrar = el('button', 'pildora cerrar', cab, '✕');
  cerrar.setAttribute('aria-label', 'Ocultar capas');
  var cuerpo = el('div', 'cuerpo', panel);
  centrar.onclick = function () { volar(area); if (movil) panel.classList.add('cerrado'); };
  cerrar.onclick = function () { panel.classList.add('cerrado'); };
  abrir.onclick = function () { panel.classList.remove('cerrado'); };
  L.DomEvent.disableClickPropagation(panel);
  L.DomEvent.disableScrollPropagation(panel);

  function muestra(padre, src) {
    var i = el('img', '', padre);
    i.src = src;
    i.alt = '';
  }
  var orden = 0;
  SECCIONES.forEach(function (s) {
    var seccion = el('section', '', cuerpo);
    seccion.style.setProperty('--i', orden++);
    el('h3', '', seccion, s[0]);
    var grupo = el('div', 'grupo', seccion);
    s[1].forEach(function (inicio) {
      var c = buscar(inicio);
      if (!c) return;
      var fila = el('div', 'capa', grupo);
      var linea = el('div', 'linea', fila);
      var et = el('label', '', linea);
      var icono = el('span', 'icono', et);
      if (c.img) muestra(icono, c.img);
      else (c.filas.length ? c.filas.slice(0, 3).map(function (f) { return f.img; }) : []).forEach(function (src) { muestra(icono, src); });
      var raster = c.nombre.indexOf('Clasificación') === 0;
      if (raster) CLASES.slice(0, 3).forEach(function (k) { el('i', '', icono).style.background = k[0]; });
      el('span', 'nombre', et, c.nombre.replace(' (sin superficie según el MDE)', ''));
      var ley = null;
      if (c.filas.length || raster) {
        var mas = el('button', 'mas', linea, '›');
        mas.type = 'button';
        mas.setAttribute('aria-label', 'Leyenda de ' + c.nombre);
        ley = el('div', 'leyenda', fila);
        var dentro = el('ul', '', ley);
        (raster ? CLASES : c.filas).forEach(function (f) {
          var li = el('li', '', dentro);
          if (raster) { el('i', '', li).style.background = f[0]; el('span', '', li, f[1]); }
          else { muestra(li, f.img); el('span', '', li, f.nombre); }
        });
        var poner = function (si) { fila.classList.toggle('abierta', si); mas.setAttribute('aria-expanded', si); };
        mas.onclick = function () { poner(!fila.classList.contains('abierta')); };
        poner(inicio === 'Parcelas');
      }
      // una capa sin elementos (la cota de 4,5 m no toca terreno en el MDE) se explica; no lleva interruptor
      if (c.capa.getLayers && !c.capa.getLayers().length) {
        fila.classList.add('vacia');
        el('small', '', et.querySelector('.nombre'), 'El modelo de elevación no tiene terreno bajo esa cota: 0 m²');
        el('span', 'sello', linea, 'Sin área');
        return;
      }
      var sw = el('input', 'interruptor', linea);
      sw.type = 'checkbox';
      sw.id = 'capa' + orden++;
      et.htmlFor = sw.id;
      sw.checked = map.hasLayer(c.capa);
      sw.onchange = function () {
        if (!sw.checked) { map.removeLayer(c.capa); return; }
        map.addLayer(c.capa);
        if (ALEJAN.some(function (a) { return c.nombre.indexOf(a) === 0; })) {
          volar(c.capa.getBounds());
          if (movil) panel.classList.add('cerrado');
        }
      };
    });
  });

  var seccionBase = el('section', '', cuerpo);
  seccionBase.style.setProperty('--i', orden++);
  el('h3', '', seccionBase, 'Mapa base');
  var segmento = el('div', 'segmento', seccionBase);
  var bases = capas.filter(function (c) { return c.base; });
  bases.forEach(function (c) {
    var b = el('button', '', segmento, c.nombre.indexOf('ESRI') === 0 ? 'Satélite' : 'Calles');
    b.type = 'button';
    b.setAttribute('aria-pressed', map.hasLayer(c.capa));
    b.onclick = function () {
      bases.forEach(function (o) { map.removeLayer(o.capa); });
      map.addLayer(c.capa);
      Array.prototype.forEach.call(segmento.children, function (h) { h.setAttribute('aria-pressed', h === b); });
    };
  });

  /* brillo de vidrio en el uso de suelo: degradado sobre el mismo color de la leyenda.
     La regla depende del atributo fill, así que el resaltado al pasar el puntero sigue funcionando. */
  (function () {
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), reglas = '', hechos = {}, n = 0;
    svg.setAttribute('width', 0);
    svg.setAttribute('height', 0);
    svg.style.position = 'absolute';
    var defs = svg.appendChild(document.createElementNS(NS, 'defs'));
    buscar('Parcelas').capa.eachLayer(function (p) {
      p.options.className = 'vidrio-uso';
      if (p._path) p._path.classList.add('vidrio-uso');
      var color = p._path && p._path.getAttribute('fill');
      if (!color || hechos[color]) return;
      var rgb = color.match(/[\d.]+/g).slice(0, 3).map(Number), id = 'vidrio' + n++;
      var g = defs.appendChild(document.createElementNS(NS, 'linearGradient'));
      g.id = hechos[color] = id;
      g.setAttribute('x2', '0.7');
      g.setAttribute('y2', '1');
      [[0, 0.62], [0.42, 0.22], [0.5, 0], [1, 0.12]].forEach(function (t) {
        var s = g.appendChild(document.createElementNS(NS, 'stop'));
        s.setAttribute('offset', t[0]);
        s.setAttribute('stop-color', 'rgb(' + rgb.map(function (c) { return Math.round(c + (255 - c) * t[1]); }).join(',') + ')');
      });
      reglas += '.vidrio-uso[fill="' + color + '"]{fill:url(#' + id + ')}';
    });
    document.body.appendChild(svg);
    el('style', '', document.head, reglas + '.vidrio-uso{stroke:rgba(255,255,255,.85);stroke-width:.8;filter:saturate(1.3) brightness(1.05)}');
  })();

  /* entrada: acercamiento al campus y parcelas que aparecen en barrido */
  if (!quieto) {
    var parcelas = buscar('Parcelas').capa, i = 0;
    var oeste = area.getWest(), ancho = area.getEast() - oeste;
    parcelas.eachLayer(function (p) {
      if (!p._path) return;
      p._path.classList.add('nace');
      p._path.style.animationDelay = (0.7 + (p.getBounds().getCenter().lng - oeste) / ancho * 1.3).toFixed(2) + 's';
      setTimeout(function () { if (p._path) { p._path.classList.remove('nace'); p._path.style.animationDelay = ''; } }, 3200);
    });
    if (window.sinHash) {
      map.setView(area.getCenter(), map.getBoundsZoom(area) - 2, { animate: false });
      setTimeout(function () { volar(area); }, 350);
    }
    document.documentElement.classList.add('entrada');
    setTimeout(function () { document.documentElement.classList.remove('entrada'); }, 2500);
  }
}
