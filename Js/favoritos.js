// ===========================
// PRETTY ROOM - FAVORITOS.JS
// ===========================

// --- HANDLER GLOBAL del corazón en tarjetas (catálogo, index, relacionados) ---
window.manejarFavorito = async function(event, productoId) {
  event.preventDefault();
  event.stopPropagation();
  if (typeof window.toggleFavorito !== "function") return;
  const ahoraEs = await window.toggleFavorito(productoId);
  actualizarCorazones();
  // Si está en la página de favoritos y se quitó, re-renderizar
  if (document.getElementById("favoritosGrid")) {
    renderFavoritos();
  }
};

// Actualiza visualmente todos los corazones de la página según el caché
function actualizarCorazones() {
  document.querySelectorAll(".fav-btn").forEach(btn => {
    const id = btn.dataset.favId;
    if (window.favoritosCache && window.favoritosCache.has(id)) {
      btn.classList.add("activo");
      btn.querySelector("i").className = "ti ti-heart-filled";
    } else {
      btn.classList.remove("activo");
      btn.querySelector("i").className = "ti ti-heart";
    }
  });
}

// Cuando se cargan los favoritos desde Firebase, actualizar visualmente
document.addEventListener("favoritos-cargados", actualizarCorazones);

// Cada vez que se renderiza un grid (catálogo dinámico), actualizar
const _origConectar = window.conectarBotonesCarrito;
if (_origConectar) {
  window.conectarBotonesCarrito = function() {
    _origConectar();
    actualizarCorazones();
  };
}

// --- PÁGINA FAVORITOS ---
// No disponible = agotado por flag, o sin precio válido (ver catalogo.js).
function _noDisp(p) {
  return typeof window.noDisponible === 'function'
    ? window.noDisponible(p)
    : !!p.agotado;
}

function fmtPrecioFav(n) {
  return "RD$" + n.toLocaleString("es-DO");
}

function estrellasFav(c) {
  let h = "";
  const llenas = Math.floor(c);
  const media = c % 1 !== 0;
  for (let i = 0; i < llenas; i++) h += '<i class="ti ti-star-filled"></i>';
  if (media) h += '<i class="ti ti-star-half-filled"></i>';
  const vacias = 5 - llenas - (media ? 1 : 0);
  for (let i = 0; i < vacias; i++) h += '<i class="ti ti-star"></i>';
  return h;
}

async function renderFavoritos() {
  const grid = document.getElementById("favoritosGrid");
  const vacio = document.getElementById("favoritosVacio");
  const noLogin = document.getElementById("favoritosNoLogin");
  const contador = document.getElementById("favContador");
  if (!grid) return;

  // Esperar a que firebase.js esté listo
  if (typeof window.obtenerFavoritos !== "function") {
    setTimeout(renderFavoritos, 300);
    return;
  }

  // Verificar sesión
  if (!window.favoritosCache) window.favoritosCache = new Set();

  if (!window._authChecked) {
    setTimeout(renderFavoritos, 200);
    return;
  }

  if (!window._loggedIn) {
    document.getElementById("favoritosCargando").style.display = "none";
    grid.innerHTML = "";
    grid.style.display = "none";
    delete grid.dataset.skeleton;
    noLogin.style.display = "flex";
    return;
  }

  const ids = await window.obtenerFavoritos();

  // Esperar a que los productos estén disponibles (vienen de catalogo.js + Firebase)
  if (!window.PRODUCTOS || window.PRODUCTOS.length === 0) {
    setTimeout(renderFavoritos, 200);
    return;
  }

  document.getElementById("favoritosCargando").style.display = "none";

  const lista = (window.PRODUCTOS || []).filter(p => ids.includes(p.id));

  if (lista.length === 0) {
    vacio.style.display = "flex";
    grid.innerHTML = "";
    grid.style.display = "none";
    delete grid.dataset.skeleton;
    contador.textContent = "0 productos";
    return;
  }

  vacio.style.display = "none";
  grid.style.display = "";
  contador.textContent = lista.length + (lista.length === 1 ? " producto" : " productos");

  delete grid.dataset.skeleton;
  grid.innerHTML = lista.map(p => `
    <div class="product-card ${_noDisp(p) ? "card-agotada" : ""}"
         data-id="${p.id}"
         data-nombre="${p.nombre}"
         data-marca="${p.marca}"
         data-precio="${typeof window.precioFinal === 'function' ? window.precioFinal(p) : p.precio}"
         data-imagen="${p.imagen}">
      ${typeof window.tieneOferta === 'function' && window.tieneOferta(p) && !_noDisp(p)
        ? `<div class="product-badge oferta-badge">Oferta</div>`
        : (p.badge && !_noDisp(p) ? `<div class="product-badge">${p.badge}</div>` : "")}
      ${_noDisp(p) ? `<div class="product-badge agotado-badge">Agotado</div>` : ""}
      <button class="fav-btn activo" data-fav-id="${p.id}" onclick="manejarFavorito(event, '${p.id}')" aria-label="Quitar de favoritos">
        <i class="ti ti-heart-filled"></i>
      </button>
      <a href="producto.html?id=${p.id}" class="product-img-link">
        <div class="product-img">
          <img src="${p.imagen}" alt="${p.marca} ${p.nombre}" loading="lazy" />
        </div>
      </a>
      <div class="product-info">
        <span class="product-brand">${p.marca}</span>
        <h3><a href="producto.html?id=${p.id}" class="product-name-link">${p.nombre}</a></h3>
        <div class="product-stars">
          ${estrellasFav(p.estrellas)}<span>(${p.reviews})</span>
        </div>
        <div class="product-price">
          ${typeof window.precioHTML === 'function'
            ? window.precioHTML(p)
            : (_noDisp(p)
                ? '<span class="price price-agotado">Agotado</span>'
                : `<span class="price">${fmtPrecioFav(p.precio)}</span>`)}
        </div>
        ${_noDisp(p)
          ? '<button class="btn-add-cart btn-agotado" disabled>No disponible</button>'
          : '<button class="btn-add-cart">Agregar al carrito</button>'}
      </div>
    </div>
  `).join("");

  if (typeof window.conectarBotonesCarrito === "function") {
    window.conectarBotonesCarrito();
  }
}

// Mostrar skeletons apenas carga la página: hay espera real mientras
// se verifica la sesión y se traen los favoritos de Firestore.
document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("favoritosGrid");
  if (!grid || window._authChecked) return;
  const cargando = document.getElementById("favoritosCargando");
  if (cargando) cargando.style.display = "none";
  grid.style.display = "";
  if (typeof window.mostrarSkeletons === "function") {
    window.mostrarSkeletons("favoritosGrid", 4);
  }
});

// Detectar sesión con el evento confiable de firebase.js
document.addEventListener("sesion-verificada", () => {
  if (document.getElementById("favoritosGrid")) renderFavoritos();
  actualizarCorazones();
});

// Re-renderizar cuando Firebase termina de cargar productos
document.addEventListener("productos-cargados", () => {
  if (document.getElementById("favoritosGrid")) renderFavoritos();
  actualizarCorazones();
});

if (window._authChecked) {
  if (document.getElementById("favoritosGrid")) renderFavoritos();
}