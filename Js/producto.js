// ===========================
// PRETTY ROOM - PRODUCTO.JS
// Página individual de producto (dinámica)
// ===========================

// --- Leer el id de la URL: producto.html?id=anthelios-uvmune-400 ---
function obtenerIdDeURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id");
}

// No disponible = agotado por flag, o sin precio válido (ver catalogo.js).
function _noDisp(p) {
  return typeof window.noDisponible === 'function'
    ? window.noDisponible(p)
    : !!p.agotado;
}

// --- Formatear precio ---
function fmtPrecioProd(n) {
  return "RD$" + n.toLocaleString("es-DO");
}

// --- Generar estrellas ---
function estrellasProd(cantidad) {
  let html = "";
  const llenas = Math.floor(cantidad);
  const media = cantidad % 1 !== 0;
  for (let i = 0; i < llenas; i++) html += '<i class="ti ti-star-filled"></i>';
  if (media) html += '<i class="ti ti-star-half-filled"></i>';
  const vacias = 5 - llenas - (media ? 1 : 0);
  for (let i = 0; i < vacias; i++) html += '<i class="ti ti-star"></i>';
  return html;
}

// --- Limpiar comentarios HTML de la descripción (los marcadores <!-- ... -->) ---
function limpiarDescripcion(texto) {
  if (!texto) return "";
  return texto.replace(/<!--.*?-->/g, "").trim();
}

// --- Nombre legible de la categoría ---
const NOMBRES_CATEGORIA = {
  solar: "Protección Solar",
  acne: "Anti-acné",
  hidratacion: "Hidratación",
  limpieza: "Limpieza",
  serums: "Sérums"
};

// --- RENDERIZAR EL PRODUCTO ---
function renderProducto() {
  const main = document.getElementById("productoMain");
  const id = obtenerIdDeURL();

  // Lista de productos (viene de catalogo.js)
  const lista = window.PRODUCTOS || [];
  const p = lista.find(prod => prod.id === id);

  // Producto no encontrado
  if (!p) {
    main.innerHTML = `
      <div class="producto-no-encontrado">
        <i class="ti ti-mood-empty"></i>
        <h2>Producto no encontrado</h2>
        <p>No pudimos encontrar el producto que buscas.</p>
        <a href="catalogo.html" class="btn-primary">Ver catálogo</a>
      </div>`;
    return;
  }

  // Cambiar el título de la pestaña del navegador
  document.title = `Pretty Room | ${p.nombre}`;

  const categoriaLegible = NOMBRES_CATEGORIA[p.categoria] || p.categoria;
  const descripcion = limpiarDescripcion(p.descripcion) || "Sin descripción disponible.";

  // Botón según disponibilidad
  const accionHtml = _noDisp(p)
    ? `<button class="btn-primary btn-full btn-agotado" disabled>Producto agotado</button>`
    : `
      <div class="producto-compra">
        <div class="qty-control producto-qty">
          <button class="qty-btn" onclick="cambiarCantidadProd(-1)">−</button>
          <span class="qty-value" id="prodCantidad">1</span>
          <button class="qty-btn" onclick="cambiarCantidadProd(1)">+</button>
        </div>
        <button class="btn-primary producto-add" id="btnAgregarProducto">
          <i class="ti ti-shopping-bag"></i> Agregar al carrito
        </button>
      </div>`;

  const enOfertaProd = typeof window.tieneOferta === 'function' && window.tieneOferta(p);
  const precioHtml = _noDisp(p)
    ? `<span class="producto-precio agotado">Agotado</span>`
    : (enOfertaProd
        ? `<span class="producto-precio"><span class="price-old">${fmtPrecioProd(p.precio)}</span> <span class="price-oferta">${fmtPrecioProd(p.precioOferta)}</span></span>`
        : `<span class="producto-precio">${fmtPrecioProd(p.precio)}</span>`);

  main.innerHTML = `
    <nav class="producto-breadcrumb">
      <a href="index.html">Inicio</a> /
      <a href="catalogo.html">Catálogo</a> /
      <span>${p.nombre}</span>
    </nav>

    <div class="producto-contenido">
      <!-- Imagen -->
      <div class="producto-galeria">
        <div class="producto-img-principal ${_noDisp(p) ? "agotado-img" : ""}">
          ${enOfertaProd && !_noDisp(p)
            ? `<span class="producto-badge oferta-badge">Oferta</span>`
            : (p.badge && !_noDisp(p) ? `<span class="producto-badge">${p.badge}</span>` : "")}
          ${_noDisp(p) ? `<span class="producto-badge agotado-badge">Agotado</span>` : ""}
          <img src="${p.imagen}" alt="${p.marca} ${p.nombre}" />
        </div>
      </div>

      <!-- Información -->
      <div class="producto-detalle">
        <a href="catalogo.html?marca=${encodeURIComponent(p.marca)}" class="producto-marca-link">${p.marca}</a>
        <h1>${p.nombre}</h1>

        <div class="producto-rating">
          <span class="producto-stars">${estrellasProd(p.estrellas)}</span>
          <span class="producto-reviews">${p.estrellas} · ${p.reviews} reseñas</span>
        </div>

        ${precioHtml}

        <div class="producto-categoria-tag">
          <i class="ti ti-tag"></i> ${categoriaLegible}
        </div>

        <div class="producto-descripcion">
          <h3>Descripción</h3>
          <p>${descripcion}</p>
        </div>

        ${accionHtml}

        <div class="producto-garantias">
          <div class="garantia-item">
            <i class="ti ti-message-circle-heart"></i>
            <span>Asesoría personalizada</span>
          </div>
          <div class="garantia-item">
            <i class="ti ti-truck-delivery"></i>
            <span>Envío en La Vega y zonas cercanas</span>
          </div>
          <div class="garantia-item">
            <i class="ti ti-brand-whatsapp"></i>
            <span>Atención por WhatsApp</span>
          </div>
        </div>
      </div>
    </div>
  `;

  // Conectar el botón de agregar (si no está agotado)
  if (!_noDisp(p)) {
    const btn = document.getElementById("btnAgregarProducto");
    if (btn) {
      btn.addEventListener("click", () => {
        const cantidad = parseInt(document.getElementById("prodCantidad").textContent) || 1;
        if (typeof window.agregarAlCarrito === "function") {
          // Agregar la cantidad seleccionada
          for (let i = 0; i < cantidad; i++) {
            window.agregarAlCarrito({
              id: p.id,
              nombre: p.nombre,
              marca: p.marca,
              // Si está en oferta se cobra el precio rebajado
              precio: typeof window.precioFinal === 'function' ? window.precioFinal(p) : p.precio,
              imagen: p.imagen
            });
          }
        }
        // Feedback visual
        const textoOriginal = btn.innerHTML;
        btn.innerHTML = `<i class="ti ti-check"></i> ¡Agregado!`;
        setTimeout(() => { btn.innerHTML = textoOriginal; }, 1400);
      });
    }
  }

  // Mostrar productos relacionados (misma categoría, distinto id)
  renderRelacionados(p, lista);
}

// --- CANTIDAD EN LA PÁGINA DE PRODUCTO ---
window.cambiarCantidadProd = function(delta) {
  const span = document.getElementById("prodCantidad");
  if (!span) return;
  let actual = parseInt(span.textContent) || 1;
  actual += delta;
  if (actual < 1) actual = 1;
  if (actual > 99) actual = 99;
  span.textContent = actual;
};

// --- PRODUCTOS RELACIONADOS ---
function renderRelacionados(producto, lista) {
  const section = document.getElementById("relacionadosSection");
  const grid = document.getElementById("relacionadosGrid");
  if (!section || !grid) return;

  // Misma categoría, que no sea el mismo producto, y no agotados
  let relacionados = lista.filter(p =>
    p.categoria === producto.categoria && p.id !== producto.id && !_noDisp(p)
  );

  // Si hay menos de 2, completar con otros productos disponibles
  if (relacionados.length < 4) {
    const otros = lista.filter(p =>
      p.id !== producto.id && !_noDisp(p) && !relacionados.includes(p)
    );
    relacionados = relacionados.concat(otros);
  }

  relacionados = relacionados.slice(0, 4);

  if (relacionados.length === 0) {
    section.style.display = "none";
    return;
  }

  grid.innerHTML = relacionados.map(p => `
    <div class="product-card"
         data-id="${p.id}"
         data-nombre="${p.nombre}"
         data-marca="${p.marca}"
         data-precio="${typeof window.precioFinal === 'function' ? window.precioFinal(p) : p.precio}"
         data-imagen="${p.imagen}">
      ${typeof window.tieneOferta === 'function' && window.tieneOferta(p)
        ? `<div class="product-badge oferta-badge">Oferta</div>`
        : (p.badge ? `<div class="product-badge">${p.badge}</div>` : "")}
      <a href="producto.html?id=${p.id}" class="product-img-link">
        <div class="product-img">
          <img src="${p.imagen}" alt="${p.marca} ${p.nombre}" loading="lazy" />
        </div>
      </a>
      <div class="product-info">
        <span class="product-brand">${p.marca}</span>
        <h3><a href="producto.html?id=${p.id}" class="product-name-link">${p.nombre}</a></h3>
        <div class="product-stars">
          ${estrellasProd(p.estrellas)}<span>(${p.reviews})</span>
        </div>
        <div class="product-price">${
          typeof window.precioHTML === 'function'
            ? window.precioHTML(p)
            : `<span class="price">${fmtPrecioProd(p.precio)}</span>`
        }</div>
        <button class="btn-add-cart">Agregar al carrito</button>
      </div>
    </div>
  `).join("");

  section.style.display = "block";

  // Conectar los botones de carrito de los relacionados
  if (typeof window.conectarBotonesCarrito === "function") {
    window.conectarBotonesCarrito();
  }
}

// --- INICIAR ---
document.addEventListener("DOMContentLoaded", () => {
  // Solo ejecutar si estamos en la página de producto
  if (document.getElementById("productoMain")) {
    renderProducto();
  }
});

// Re-renderizar cuando Firebase termina de cargar productos (imágenes/precios actualizados)
document.addEventListener("productos-cargados", () => {
  if (document.getElementById("productoMain")) {
    renderProducto();
  }
});