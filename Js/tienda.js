// ===========================
// PRETTY ROOM - TIENDA.JS
// Piezas compartidas por el inicio y el catálogo: orden "más vendidos",
// carruseles de productos y anuncios de colores (como en Ulta).
// Usa crearTarjeta() y noDisponible() de catalogo.js.
// ===========================

// Ranking de ventas reales (historial de Treinta, may–sep 2026), en orden.
window.PRODUCTOS_DESTACADOS_IDS = window.PRODUCTOS_DESTACADOS_IDS || [
  "eucerin-crema-corporal-anti-pigment", "laroche-mela-b3-serum", "panoxyl-foaming-wash",
  "eucerin-serum-corporal-antipigment-areas-sensibles", "eucerin-oil-control-protector-solar",
  "apm-dual-serum-eucerin-apm", "babe-purifying-cleansing-gel", "eucerin-antipigment-gel-limpiador-antimanchas-200-ml",
  "avene-cicalfate-crema-40-ml", "eucerin-triple-effect-serum", "laroche-toleriane-double-repair-face-moisturizer",
  "eucerin-antipigment-ultra-light-serum", "laroche-vitamina-cg-serum", "laroche-effaclar-serum",
  "eucerin-pigment-control-protector-solar", "laroche-effaclar-gel", "isispharma-glyco-a-body",
  "uriage-hyseac-crema-matificante", "la-roche-posay-anthelios-uv-control", "martiderm-proteos-screen-protector-solar",
  "laroche-serum-acido-hialuronico", "heliocare-water-gel-protector-solar", "babe-super-fluid-protector-matificante"
];

window.CATEGORIAS_TIENDA = {
  solar:       { nombre: 'Protección solar', frase: 'Protege lo que cuidas, todos los días.',      color: 'durazno', icono: 'ti-sun' },
  hidratacion: { nombre: 'Hidratación',      frase: 'Piel suave y jugosa de la mañana a la noche.', color: 'rosa',    icono: 'ti-droplet' },
  serums:      { nombre: 'Sérums',           frase: 'Activos concentrados que sí se notan.',        color: 'lila',    icono: 'ti-flask' },
  acne:        { nombre: 'Anti-acné',        frase: 'Menos brotes, más confianza.',                 color: 'salvia',  icono: 'ti-sparkles' },
  limpieza:    { nombre: 'Limpieza',         frase: 'El primer paso de toda buena rutina.',         color: 'arena',   icono: 'ti-bath' }
};

const _esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Disponibles, ordenados: marcados como destacados → más vendidos → en oferta → más stock
window.productosRecomendados = function(filtro) {
  const ranking = window.PRODUCTOS_DESTACADOS_IDS;
  const pos = id => { const i = ranking.indexOf(id); return i < 0 ? 999 : i; };
  return (window.PRODUCTOS || [])
    .filter(p => !window.noDisponible(p) && (!filtro || filtro(p)))
    .sort((a, b) =>
      ((b.destacado === true) - (a.destacado === true)) ||
      (pos(a.id) - pos(b.id)) ||
      ((window.tieneOferta(b) ? 1 : 0) - (window.tieneOferta(a) ? 1 : 0)) ||
      ((b.stock || 0) - (a.stock || 0)));
};

// ===========================
// CARRUSEL
// ===========================
window.htmlCarrusel = function({ titulo, subtitulo, enlace, enlaceTexto, productos, clase }) {
  if (!productos.length) return '';
  return `
  <section class="carrusel ${clase || ''}">
    <div class="carrusel-cab">
      <div>
        <h2>${titulo}</h2>
        <p>${subtitulo || `${productos.length} ${productos.length === 1 ? 'producto' : 'productos'}`}</p>
      </div>
      ${enlace ? `<a href="${enlace}" class="carrusel-ver">${enlaceTexto || 'Ver todo'} <i class="ti ti-arrow-right"></i></a>` : ''}
    </div>
    <div class="carrusel-marco">
      <button class="carrusel-flecha carrusel-prev" aria-label="Anteriores" hidden><i class="ti ti-chevron-left"></i></button>
      <div class="carrusel-pista">
        ${productos.map(p => crearTarjeta(p)).join('')}
        ${enlace ? `<a href="${enlace}" class="carrusel-final"><span><i class="ti ti-arrow-right"></i></span>${enlaceTexto || 'Ver todo'}</a>` : ''}
      </div>
      <button class="carrusel-flecha carrusel-next" aria-label="Siguientes"><i class="ti ti-chevron-right"></i></button>
    </div>
  </section>`;
};

// Flechas: se muestran solo si hay hacia dónde moverse
function actualizarFlechas(pista) {
  const marco = pista.parentElement;
  const max = pista.scrollWidth - pista.clientWidth - 4;
  marco.querySelector('.carrusel-prev').hidden = pista.scrollLeft <= 4;
  marco.querySelector('.carrusel-next').hidden = pista.scrollLeft >= max;
}
window.activarCarruseles = function(raiz) {
  (raiz || document).querySelectorAll('.carrusel-pista').forEach(pista => {
    if (pista.dataset.listo) return actualizarFlechas(pista);
    pista.dataset.listo = '1';
    pista.addEventListener('scroll', () => actualizarFlechas(pista), { passive: true });
    actualizarFlechas(pista);
  });
  if (typeof window.conectarBotonesCarrito === 'function') window.conectarBotonesCarrito();
  if (typeof window.actualizarCorazones === 'function') window.actualizarCorazones();
};
document.addEventListener('click', e => {
  const flecha = e.target.closest('.carrusel-flecha');
  if (!flecha) return;
  const pista = flecha.parentElement.querySelector('.carrusel-pista');
  const paso = pista.clientWidth * 0.85 * (flecha.classList.contains('carrusel-prev') ? -1 : 1);
  pista.scrollBy({ left: paso, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
window.addEventListener('resize', () => document.querySelectorAll('.carrusel-pista').forEach(actualizarFlechas));

// ===========================
// ANUNCIOS (de otra categoría o de la tienda)
// ===========================
function fotosDe(cat, n) {
  return productosRecomendados(p => p.categoria === cat && p.imagen).slice(0, n).map(p => p.imagen);
}

// Banner ancho entre secciones
window.htmlAnuncio = function(tipo) {
  if (window.CATEGORIAS_TIENDA[tipo]) {
    const c = window.CATEGORIAS_TIENDA[tipo];
    const fotos = fotosDe(tipo, 3);
    return `
    <a class="anuncio anuncio-${c.color}" href="catalogo.html?categoria=${tipo}">
      <div class="anuncio-texto">
        <span class="anuncio-tag"><i class="ti ${c.icono}"></i> ${c.nombre}</span>
        <h3>${tipo === 'solar' ? '¿Y tu protector solar?' : tipo === 'serums' ? 'Tu rutina pide un sérum' : tipo === 'acne' ? '¿Brotes? Tenemos la solución' : tipo === 'hidratacion' ? 'Hidrata tu piel como se merece' : 'Una piel limpia lo cambia todo'}</h3>
        <p>${c.frase}</p>
        <span class="anuncio-boton">Ver ${c.nombre.toLowerCase()} <i class="ti ti-arrow-right"></i></span>
      </div>
      <div class="anuncio-fotos">${fotos.map((f, i) => `<span class="anuncio-foto f${i + 1}"><img src="${f}" alt="" loading="lazy" decoding="async"></span>`).join('')}</div>
    </a>`;
  }
  if (tipo === 'prettypoints') {
    return `
    <a class="anuncio anuncio-oscuro" href="canjear.html">
      <div class="anuncio-texto">
        <span class="anuncio-tag"><i class="ti ti-sparkles"></i> Prettypoints</span>
        <h3>Cada compra te regala puntos</h3>
        <p>Ganas 1 Prettypoint por cada RD$1,000 y los cambias por productos y regalos.</p>
        <span class="anuncio-boton">Conoce Prettypoints <i class="ti ti-arrow-right"></i></span>
      </div>
      <div class="anuncio-fotos anuncio-icono-grande"><i class="ti ti-gift"></i></div>
    </a>`;
  }
  if (tipo === 'whatsapp') {
    return `
    <a class="anuncio anuncio-salvia" href="https://wa.me/18096305624?text=${encodeURIComponent('Hola Pretty Room 🌸 quiero ayuda para armar mi rutina')}" target="_blank" rel="noopener">
      <div class="anuncio-texto">
        <span class="anuncio-tag"><i class="ti ti-brand-whatsapp"></i> Asesoría gratis</span>
        <h3>¿No sabes qué usar?</h3>
        <p>Escríbenos y te armamos tu rutina según tu tipo de piel.</p>
        <span class="anuncio-boton">Escribir por WhatsApp <i class="ti ti-arrow-right"></i></span>
      </div>
      <div class="anuncio-fotos anuncio-icono-grande"><i class="ti ti-message-heart"></i></div>
    </a>`;
  }
  return '';
};

// Anuncio del tamaño de una tarjeta, para meter dentro de la cuadrícula del catálogo
window.htmlAnuncioTarjeta = function(cat) {
  const c = window.CATEGORIAS_TIENDA[cat];
  if (!c) return '';
  const foto = fotosDe(cat, 1)[0];
  return `
  <a class="anuncio-tarjeta anuncio-${c.color}" href="catalogo.html?categoria=${cat}">
    <div class="anuncio-tarjeta-img">${foto ? `<img src="${foto}" alt="" loading="lazy" decoding="async">` : `<i class="ti ${c.icono}"></i>`}</div>
    <div class="anuncio-tarjeta-texto">
      <span class="anuncio-tag"><i class="ti ${c.icono}"></i> También tenemos</span>
      <h3>${c.nombre}</h3>
      <p>${c.frase}</p>
      <span class="anuncio-link">Ver ${c.nombre.toLowerCase()}</span>
    </div>
  </a>`;
};

// ===========================
// INICIO: hero con producto que va cambiando + carruseles por categoría
// ===========================
let _firmaInicio = '';
function renderInicio() {
  const cont = document.getElementById('inicioCarruseles');
  if (!cont || !(window.PRODUCTOS || []).length) return;
  const firma = window.firmaProductos ? window.firmaProductos() : '';
  if (firma && firma === _firmaInicio) return;      // nada cambió: no redibujar (las fotos no parpadean)
  _firmaInicio = firma;

  const cat = c => productosRecomendados(p => p.categoria === c).slice(0, 14);
  const bloques = [
    htmlCarrusel({ titulo: 'Los más vendidos', subtitulo: 'Lo que más se llevan nuestras clientas', enlace: 'catalogo.html', enlaceTexto: 'Ver todo el catálogo', productos: productosRecomendados().slice(0, 12), clase: 'carrusel-destacado' }),
    htmlCarrusel({ titulo: 'Protección solar', enlace: 'catalogo.html?categoria=solar', productos: cat('solar') }),
    htmlAnuncio('prettypoints'),
    htmlCarrusel({ titulo: 'Hidratación', enlace: 'catalogo.html?categoria=hidratacion', productos: cat('hidratacion') }),
    htmlCarrusel({ titulo: 'Sérums', enlace: 'catalogo.html?categoria=serums', productos: cat('serums') }),
    htmlAnuncio('acne'),
    htmlCarrusel({ titulo: 'Anti-acné', enlace: 'catalogo.html?categoria=acne', productos: cat('acne') }),
    htmlCarrusel({ titulo: 'Limpieza', enlace: 'catalogo.html?categoria=limpieza', productos: cat('limpieza') }),
    htmlAnuncio('whatsapp')
  ];
  cont.innerHTML = bloques.join('');
  activarCarruseles(cont);
  renderHeroProducto();
}

// Tarjeta grande del hero: uno de los más vendidos, cambia cada 4.5 s
let _heroLista = [], _heroIdx = 0, _heroTimer = null;
function renderHeroProducto() {
  const caja = document.getElementById('heroProducto');
  if (!caja) return;
  _heroLista = productosRecomendados(p => p.imagen).slice(0, 6);
  if (!_heroLista.length) return;
  caja.innerHTML = _heroLista.map((p, i) => `
    <a class="hero-prod ${i === 0 ? 'activo' : ''}" href="producto.html?id=${p.id}" aria-hidden="${i === 0 ? 'false' : 'true'}" tabindex="${i === 0 ? '0' : '-1'}">
      <img src="${p.imagen}" alt="${_esc(p.marca)} ${_esc(p.nombre)}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
      <span class="hero-prod-info"><strong>${_esc(p.nombre)}</strong><span>${_esc(p.marca)} · ${window.precioHTML(p)}</span></span>
    </a>`).join('') + `<div class="hero-puntos">${_heroLista.map((_, i) => `<button class="${i === 0 ? 'activo' : ''}" data-i="${i}" aria-label="Producto ${i + 1}"></button>`).join('')}</div>`;
  _heroIdx = 0;
  clearInterval(_heroTimer);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) _heroTimer = setInterval(() => mostrarHero(_heroIdx + 1), 4500);
  caja.querySelector('.hero-puntos').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    mostrarHero(Number(b.dataset.i));
    clearInterval(_heroTimer);
  });
}
function mostrarHero(i) {
  const caja = document.getElementById('heroProducto');
  const items = caja.querySelectorAll('.hero-prod'), puntos = caja.querySelectorAll('.hero-puntos button');
  _heroIdx = (i + items.length) % items.length;
  items.forEach((el, j) => { el.classList.toggle('activo', j === _heroIdx); el.setAttribute('aria-hidden', j === _heroIdx ? 'false' : 'true'); el.tabIndex = j === _heroIdx ? 0 : -1; });
  puntos.forEach((el, j) => el.classList.toggle('activo', j === _heroIdx));
}

if (document.getElementById('inicioCarruseles')) {
  renderInicio();   // al instante con la copia local o la semilla
  document.addEventListener('productos-cargados', () => renderInicio());
}
