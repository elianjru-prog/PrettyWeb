// ===========================
// PRETTY ROOM - INDEX-DESTACADOS.JS
// Renderiza los productos destacados en la página principal
// leyendo de window.PRODUCTOS (que ya viene fusionado con Firebase
// gracias a catalogo.js)
// ===========================

function fmtPrecioIndex(n) {
  return "RD$" + n.toLocaleString("es-DO");
}

function estrellasIndex(c) {
  let h = "";
  const llenas = Math.floor(c);
  const media = c % 1 !== 0;
  for (let i = 0; i < llenas; i++) h += '<i class="ti ti-star-filled"></i>';
  if (media) h += '<i class="ti ti-star-half-filled"></i>';
  const vacias = 5 - llenas - (media ? 1 : 0);
  for (let i = 0; i < vacias; i++) h += '<i class="ti ti-star"></i>';
  return h;
}

const MAX_DESTACADOS = 8;
let destacadosConStockReal = false;   // true cuando ya llegó el stock de Firestore

function renderDestacados() {
  const grid = document.getElementById('indexProductosGrid');
  if (!grid) return;

  const productos = window.PRODUCTOS || [];
  const ids = window.PRODUCTOS_DESTACADOS_IDS || [];

  if (productos.length === 0) {
    // Aún no se cargaron, reintentar
    setTimeout(renderDestacados, 200);
    return;
  }

  // Destacados = primero los que Eliana marca en el panel (destacado: true),
  // luego los más vendidos (PRODUCTOS_DESTACADOS_IDS, en orden). Los agotados
  // NUNCA se muestran: si uno se agota, entra el siguiente de la lista.
  const disponible = p => !(typeof window.noDisponible === 'function' ? window.noDisponible(p) : p.agotado);
  const marcados = productos.filter(p => p.destacado === true && disponible(p));
  const masVendidos = ids.map(id => productos.find(p => p.id === id)).filter(p => p && disponible(p));
  const lista = [...new Map([...marcados, ...masVendidos].map(p => [p.id, p])).values()].slice(0, MAX_DESTACADOS);

  grid.innerHTML = lista.map(p => {
    const noDisp = typeof window.noDisponible === 'function'
      ? window.noDisponible(p)
      : !!p.agotado;
    const badgeHtml = p.badge ? `<div class="product-badge">${p.badge}</div>` : "";
    const agotadoHtml = noDisp ? `<div class="product-badge agotado-badge">Agotado</div>` : "";
    const casiAgotadoHtml = (!noDisp && typeof p.stock === 'number' && p.stock > 0 && p.stock <= 1)
      ? `<div class="product-badge casi-agotado-badge">¡Último!</div>` : "";

    const botonHtml = noDisp
      ? `<button class="btn-add-cart btn-agotado" disabled>No disponible</button>`
      : `<button class="btn-add-cart">Agregar al carrito</button>`;

    const enOferta = typeof window.tieneOferta === 'function' && window.tieneOferta(p);
    const precioHtml = (typeof window.precioHTML === 'function')
      ? window.precioHTML(p)
      : `<span class="price">${fmtPrecioIndex(p.precio)}</span>`;
    const ofertaHtml = enOferta
      ? `<div class="product-badge oferta-badge">Oferta</div>` : "";

    const imgHtml = p.imagen
      ? `<img src="${p.imagen}" alt="${p.marca} ${p.nombre}" loading="lazy" decoding="async" width="600" height="600" />`
      : `<div class="img-placeholder"><i class="ti ti-photo"></i><span>${p.marca}</span></div>`;

    return `
      <div class="product-card ${noDisp ? "card-agotada" : ""}"
           data-id="${p.id}"
           data-nombre="${p.nombre}"
           data-marca="${p.marca}"
           data-precio="${typeof window.precioFinal === 'function' ? window.precioFinal(p) : p.precio}"
           data-imagen="${p.imagen || ''}">
        ${noDisp ? agotadoHtml : (ofertaHtml || casiAgotadoHtml || badgeHtml)}
        <button class="fav-btn" data-fav-id="${p.id}" onclick="manejarFavorito(event, '${p.id}')" aria-label="Favorito">
          <i class="ti ti-heart"></i>
        </button>
        <a href="producto.html?id=${p.id}" class="product-img-link">
          <div class="product-img">${imgHtml}</div>
        </a>
        <div class="product-info">
          <span class="product-brand">${p.marca}</span>
          <h3><a href="producto.html?id=${p.id}" class="product-name-link">${p.nombre}</a></h3>
          <div class="product-stars">
            ${estrellasIndex(p.estrellas || 4.5)}<span>(${p.reviews || 0})</span>
          </div>
          <div class="product-price">${precioHtml}</div>
          ${botonHtml}
        </div>
      </div>
    `;
  }).join('');

  // Reconectar botones de carrito
  if (typeof window.conectarBotonesCarrito === 'function') {
    window.conectarBotonesCarrito();
  }

  activarRevealDestacados();
}

// --- APARICIÓN AL SCROLL DE LAS CARDS DESTACADAS ---
let observerDestacados = null;
function activarRevealDestacados() {
  const grid = document.getElementById('indexProductosGrid');
  if (!grid || typeof IntersectionObserver === 'undefined') return;

  const cards = grid.querySelectorAll('.product-card');
  cards.forEach(c => c.classList.add('reveal-init'));

  if (observerDestacados) observerDestacados.disconnect();
  observerDestacados = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observerDestacados.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  cards.forEach(c => observerDestacados.observe(c));
}

// --- PARALLAX 3D DEL HERO (sigue el mouse) ---
// Cada capa se mueve a distinta intensidad según su data-parallax,
// dando sensación de profundidad sin librerías 3D.
function activarParallaxHero() {
  const escena = document.getElementById('heroVisual');
  if (!escena) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover)').matches) return;

  const capas = escena.querySelectorAll('[data-parallax]');
  let pendiente = false;

  const limitar = v => Math.max(-1, Math.min(1, v));

  function mover(e) {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      const r = escena.getBoundingClientRect();
      // Se limita a [-1, 1]: si el mouse está lejos del hero el
      // desplazamiento no se dispara.
      const dx = limitar((e.clientX - (r.left + r.width / 2)) / r.width);
      const dy = limitar((e.clientY - (r.top + r.height / 2)) / r.height);

      capas.forEach(capa => {
        const f = parseFloat(capa.dataset.parallax) || 1;
        capa.style.transform =
          `translate3d(${dx * f * -14}px, ${dy * f * -14}px, 0)` +
          ` rotateY(${dx * 5}deg) rotateX(${dy * -5}deg)`;
      });
      pendiente = false;
    });
  }

  function reset() {
    capas.forEach(capa => { capa.style.transform = ''; });
  }

  window.addEventListener('mousemove', mover);
  document.addEventListener('mouseleave', reset);
}

// Render inicial INMEDIATO con la última lista conocida (copia local de la
// visita anterior, o la semilla en la primera visita), así las fotos se piden
// sin esperar a Firestore. Cuando llega el stock real se vuelve a pintar SOLO
// si algo cambió (por ejemplo, un destacado se agotó).
// index-destacados.js va al final del <body>: el grid ya existe, así que se
// dibuja sin esperar a DOMContentLoaded (que espera la descarga de Firebase).
if (document.getElementById('indexProductosGrid')) renderDestacados();
document.addEventListener('DOMContentLoaded', () => {
  if (!document.querySelector('#indexProductosGrid .product-card')) renderDestacados();
  activarParallaxHero();
});

document.addEventListener('productos-cargados', e => {
  destacadosConStockReal = true;
  if (!e.detail || e.detail.cambio !== false) renderDestacados();
});
