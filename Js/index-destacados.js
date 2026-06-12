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

  // Mantener el orden de ids_destacados
  const lista = ids.map(id => productos.find(p => p.id === id)).filter(Boolean);

  grid.innerHTML = lista.map(p => {
    const badgeHtml = p.badge ? `<div class="product-badge">${p.badge}</div>` : "";
    const agotadoHtml = p.agotado ? `<div class="product-badge agotado-badge">Agotado</div>` : "";
    const casiAgotadoHtml = (!p.agotado && typeof p.stock === 'number' && p.stock > 0 && p.stock <= 1)
      ? `<div class="product-badge casi-agotado-badge">¡Último!</div>` : "";

    const botonHtml = p.agotado
      ? `<button class="btn-add-cart btn-agotado" disabled>No disponible</button>`
      : `<button class="btn-add-cart">Agregar al carrito</button>`;

    const precioHtml = p.agotado
      ? `<span class="price price-agotado">Agotado</span>`
      : `<span class="price">${fmtPrecioIndex(p.precio)}</span>`;

    const imgHtml = p.imagen
      ? `<img src="${p.imagen}" alt="${p.marca} ${p.nombre}" loading="lazy" />`
      : `<div class="img-placeholder"><i class="ti ti-photo"></i><span>${p.marca}</span></div>`;

    return `
      <div class="product-card ${p.agotado ? "card-agotada" : ""}"
           data-id="${p.id}"
           data-nombre="${p.nombre}"
           data-marca="${p.marca}"
           data-precio="${p.precio}"
           data-imagen="${p.imagen || ''}">
        ${p.agotado ? agotadoHtml : (casiAgotadoHtml || badgeHtml)}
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
}

// Render inicial
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(renderDestacados, 100);
});

// Re-render cuando Firebase carga productos
document.addEventListener('productos-cargados', renderDestacados);