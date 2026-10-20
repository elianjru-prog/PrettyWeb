// ===========================
// PRETTY ROOM - CATALOGO.JS
// ===========================

// --- DATOS ---
// El array vive en Js/productos-data.js, que se carga ANTES que este
// archivo y declara la constante global PRODUCTOS (+ window.PRODUCTOS).
// Acá NO se vuelve a declarar: hacerlo rompe la página con
// "Identifier 'PRODUCTOS' has already been declared".


// --- COPIA LOCAL DE LA ÚLTIMA LISTA DE FIRESTORE ---
// Para que el catálogo y los destacados salgan AL INSTANTE (con sus fotos ya
// pidiéndose) en vez de esperar a Firestore. Al llegar Firestore se
// actualiza y se guarda de nuevo. Si no hay copia (primera visita), se usa la
// semilla de productos-data.js como antes.
const CLAVE_CACHE_PRODUCTOS = 'pr_productos_v1';
const MAX_EDAD_CACHE = 7 * 24 * 3600 * 1000;   // una semana
(function usarCopiaLocal() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_CACHE_PRODUCTOS) || 'null');
    if (!guardado || !Array.isArray(guardado.lista) || !guardado.lista.length) return;
    if (Date.now() - guardado.t > MAX_EDAD_CACHE) return;
    PRODUCTOS.length = 0;
    guardado.lista.forEach(p => PRODUCTOS.push(p));
    window._productosDesdeCopia = true;
  } catch (e) { /* sin acceso a localStorage: se queda la semilla */ }
})();

function guardarCopiaLocal() {
  try {
    localStorage.setItem(CLAVE_CACHE_PRODUCTOS, JSON.stringify({ t: Date.now(), lista: PRODUCTOS }));
  } catch (e) { /* lleno o bloqueado: no pasa nada */ }
}

// Huella de lo que se ve en la tienda: si no cambia, no se redibuja (así las
// fotos no parpadean al llegar Firestore)
window.firmaProductos = function() {
  return PRODUCTOS.map(p => [p.id, p.precio, p.precioOferta || 0, p.stock, p.agotado ? 1 : 0, p.imagen, p.destacado ? 1 : 0, p.badge || ''].join('|')).join(';');
};

// --- ESTADO DE LOS FILTROS ---
let filtroActivo = { categoria: "todos", marca: "todos" };

// --- GENERAR ESTRELLAS ---
function generarEstrellas(cantidad) {
  let html = "";
  const llenas = Math.floor(cantidad);
  const media = cantidad % 1 !== 0;
  for (let i = 0; i < llenas; i++) html += '<i class="ti ti-star-filled"></i>';
  if (media) html += '<i class="ti ti-star-half-filled"></i>';
  const vacias = 5 - llenas - (media ? 1 : 0);
  for (let i = 0; i < vacias; i++) html += '<i class="ti ti-star"></i>';
  return html;
}

// --- FORMATEAR PRECIO ---
function formatearPrecio(precio) {
  return "RD$" + precio.toLocaleString("es-DO");
}

// --- DISPONIBILIDAD ---
// Un producto sin precio válido (0 o vacío) NO se puede vender, aunque
// alguien le quite el flag "agotado" por error desde el panel admin.
// Así nunca aparece un producto "gratis" en la tienda.
window.sinPrecioValido = function(p) {
  return !(typeof p.precio === 'number' && p.precio > 0);
};

window.noDisponible = function(p) {
  return !!p.agotado || window.sinPrecioValido(p);
};

// --- OFERTAS ---
// Un producto está en oferta si tiene precioOferta > 0 y menor al precio normal.
// Estos helpers son globales para que los usen index-destacados, producto,
// favoritos y buscar, y no se duplique la lógica en cada archivo.
window.tieneOferta = function(p) {
  return !window.sinPrecioValido(p)
      && typeof p.precioOferta === 'number'
      && p.precioOferta > 0
      && p.precioOferta < p.precio;
};

// Precio que realmente se cobra (el de oferta si aplica).
window.precioFinal = function(p) {
  return window.tieneOferta(p) ? p.precioOferta : p.precio;
};

// HTML del precio: con tachado si está en oferta.
window.precioHTML = function(p) {
  if (window.noDisponible(p)) return `<span class="price price-agotado">Agotado</span>`;
  if (window.tieneOferta(p)) {
    return `<span class="price-old">${formatearPrecio(p.precio)}</span>` +
           `<span class="price price-oferta">${formatearPrecio(p.precioOferta)}</span>`;
  }
  return `<span class="price">${formatearPrecio(p.precio)}</span>`;
};

// --- IMAGEN PLACEHOLDER si no tiene URL ---
function imagenProducto(p, prioridad) {
  if (p.imagen) {
    // Las primeras tarjetas (las que se ven sin bajar) se piden ya y con prioridad
    const carga = prioridad ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
    return `<img src="${p.imagen}" alt="${p.marca} ${p.nombre}" ${carga} decoding="async" width="600" height="600" />`;
  }
  // Placeholder elegante mientras no haya imagen
  return `<div class="img-placeholder"><i class="ti ti-photo"></i><span>${p.marca}</span></div>`;
}

// --- CARGAR PRODUCTOS DESDE FIREBASE Y FUSIONAR ---
async function cargarProductosFirebase() {
  // firebase.js es un módulo: se espera (sin demora fija) a que publique sus funciones
  if (typeof window.obtenerProductos !== 'function') {
    if ((cargarProductosFirebase._intentos = (cargarProductosFirebase._intentos || 0) + 1) < 200) {
      setTimeout(cargarProductosFirebase, 50);
    }
    return;
  }
  const firmaAntes = window.firmaProductos();

  // 1) Las dos consultas van EN PARALELO: productos e imágenes de la colección vieja
  const pedidoImagenes = typeof window.obtenerImagenesViejas === 'function'
    ? window.obtenerImagenesViejas().catch(e => { console.error(e); return {}; })
    : Promise.resolve({});
  const pedidoProductos = window.obtenerProductos();

  // 2) Cargar productos de Firebase. FIRESTORE MANDA: si responde bien, la
  //    lista que vale es la suya. Lo que el admin borró allá desaparece de
  //    la tienda, aunque siga en productos-data.js (que es solo la semilla).
  //    Si Firestore falla o viene vacío, se queda la semilla como respaldo.
  try {
    const [productosFB, mapaImg] = await Promise.all([pedidoProductos, pedidoImagenes]);
    if (productosFB.length > 0) {
      const semillaPorId = {};
      PRODUCTOS.forEach(p => { semillaPorId[p.id] = p; });

      const fusionados = productosFB.map(fb => {
        const semilla = semillaPorId[fb.id];
        if (!semilla) return { ...fb };
        const combinado = { ...semilla, ...fb };
        // No dejar que un "imagen" vacío en Firestore borre una imagen que
        // ya teníamos (de la semilla o de imagenesProductos).
        if (!combinado.imagen && semilla.imagen) combinado.imagen = semilla.imagen;
        return combinado;
      });

      // Se reemplaza el contenido SIN cambiar la referencia del array:
      // catalogo.js, producto.js y buscar.js apuntan todos a este mismo array.
      PRODUCTOS.length = 0;
      fusionados.forEach(p => PRODUCTOS.push(p));
    }

    // Imágenes de la colección vieja para los que aún no tienen
    PRODUCTOS.forEach(p => {
      if (mapaImg[p.id] && !p.imagen) p.imagen = mapaImg[p.id];
    });

    // 3) Aplicar lógica de stock: si stock <= 0 → agotado
    PRODUCTOS.forEach(p => {
      if (typeof p.stock === 'number') {
        p.agotado = p.stock <= 0;
      }
    });

    window.PRODUCTOS = PRODUCTOS;
    window._productosDeFirestore = true;
    if (productosFB.length > 0) guardarCopiaLocal();

    // Solo se redibuja si algo cambió respecto a lo que ya se ve
    const cambio = window.firmaProductos() !== firmaAntes;
    if (cambio && document.getElementById("catalogoGrid")) {
      renderChipsMarca();
      renderProductos();
    }
    document.dispatchEvent(new CustomEvent("productos-cargados", { detail: { cambio } }));
  } catch (e) {
    console.error("Error cargando productos de Firebase:", e);
  }
}

// --- SKELETON (tarjetas fantasma mientras carga Firestore) ---
function skeletonHTML() {
  return `
    <div class="skel-card">
      <div class="skel-img"></div>
      <div class="skel-body">
        <div class="skel-line corta"></div>
        <div class="skel-line larga"></div>
        <div class="skel-line media"></div>
        <div class="skel-foot">
          <div class="skel-precio"></div>
          <div class="skel-btn"></div>
        </div>
      </div>
    </div>`;
}

window.mostrarSkeletons = function(contenedorId, cantidad) {
  const cont = document.getElementById(contenedorId);
  if (!cont) return;
  cont.innerHTML = skeletonHTML().repeat(cantidad);
  cont.dataset.skeleton = "true";
};

// --- CREAR TARJETA DE PRODUCTO ---
// i = posición en la lista (al usarse con .map): las primeras 6 fotos van con prioridad
function crearTarjeta(p, i) {
  // Agotado por flag O por no tener precio válido (ver window.noDisponible)
  const noDisp = window.noDisponible(p);
  const badgeHtml = p.badge ? `<div class="product-badge">${p.badge}</div>` : "";
  const agotadoHtml = noDisp ? `<div class="product-badge agotado-badge">Agotado</div>` : "";
  // Casi agotado: tiene stock definido y queda 1 o menos (pero no 0)
  const casiAgotadoHtml = (!noDisp && typeof p.stock === 'number' && p.stock > 0 && p.stock <= 1)
    ? `<div class="product-badge casi-agotado-badge">¡Último!</div>`
    : "";

  const botonHtml = noDisp
    ? `<button class="btn-add-cart btn-agotado" disabled>No disponible</button>`
    : `<button class="btn-add-cart">Agregar al carrito</button>`;

  const precioHtml = window.precioHTML(p);
  const ofertaHtml = window.tieneOferta(p)
    ? `<div class="product-badge oferta-badge">Oferta</div>` : "";

  return `
    <div class="product-card ${noDisp ? "card-agotada" : ""}"
         data-id="${p.id}"
         data-nombre="${p.nombre}"
         data-marca="${p.marca}"
         data-precio="${window.precioFinal(p)}"
         data-imagen="${p.imagen}">
      ${noDisp ? agotadoHtml : (ofertaHtml || casiAgotadoHtml || badgeHtml)}
      <button class="fav-btn" data-fav-id="${p.id}" onclick="manejarFavorito(event, '${p.id}')" aria-label="Favorito">
        <i class="ti ti-heart"></i>
      </button>
      <a href="producto.html?id=${p.id}" class="product-img-link">
        <div class="product-img">
          ${imagenProducto(p, typeof i === 'number' && i < 6)}
        </div>
      </a>
      <div class="product-info">
        <span class="product-brand">${p.marca}</span>
        <h3><a href="producto.html?id=${p.id}" class="product-name-link">${p.nombre}</a></h3>
        <div class="product-stars">
          ${generarEstrellas(p.estrellas)}<span>(${p.reviews})</span>
        </div>
        <div class="product-price">${precioHtml}</div>
        ${botonHtml}
      </div>
    </div>
  `;
}

// --- RENDERIZAR PRODUCTOS SEGÚN FILTROS ---
function renderProductos() {
  const grid = document.getElementById("catalogoGrid");
  const sinResultados = document.getElementById("sinResultados");
  const contador = document.getElementById("contadorProductos");

  // Los agotados (o sin precio) no se muestran en el catálogo
  const filtrados = PRODUCTOS.filter(p => {
    if (window.noDisponible(p)) return false;
    const okCategoria = filtroActivo.categoria === "todos" || p.categoria === filtroActivo.categoria;
    const okMarca = filtroActivo.marca === "todos" || p.marca === filtroActivo.marca;
    return okCategoria && okMarca;
  });

  if (filtrados.length === 0) {
    grid.innerHTML = "";
    sinResultados.style.display = "flex";
    contador.textContent = "0 productos";
    return;
  }

  sinResultados.style.display = "none";
  grid.innerHTML = filtrados.map(crearTarjeta).join("");
  contador.textContent = filtrados.length + (filtrados.length === 1 ? " producto" : " productos");

  if (typeof window.conectarBotonesCarrito === "function") {
    window.conectarBotonesCarrito();
  }
}

// --- CHIPS DE MARCA ---
// Solo marcas con al menos un producto disponible (si no, el chip daría 0
// resultados). Se rehacen cuando llega el stock real de Firestore.
function renderChipsMarca() {
  const grupoMarca = document.getElementById('filtrosMarca');
  if (!grupoMarca) return;
  const marcas = [...new Set(PRODUCTOS.filter(p => !window.noDisponible(p)).map(p => p.marca))].sort();
  grupoMarca.innerHTML = `<button class="chip ${filtroActivo.marca==='todos'?'active':''}" data-filtro="marca" data-valor="todos">Todas</button>` +
    marcas.map(m => `<button class="chip ${filtroActivo.marca===m?'active':''}" data-filtro="marca" data-valor="${m}">${m}</button>`).join('');
}

// --- MANEJAR CLICKS EN LOS FILTROS ---
// Un solo listener en el documento: sirve también para los chips que se
// vuelven a crear con renderChipsMarca().
function initFiltros() {
  renderChipsMarca();
  document.addEventListener("click", e => {
    const chip = e.target.closest(".chip[data-filtro]");
    if (!chip) return;
    const tipo = chip.dataset.filtro;
    const valor = chip.dataset.valor;
    document.querySelectorAll(`.chip[data-filtro="${tipo}"]`).forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    filtroActivo[tipo] = valor;
    renderProductos();
  });
}

// --- RESET FILTROS ---
window.resetFiltros = function() {
  filtroActivo = { categoria: "todos", marca: "todos" };
  document.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
  document.querySelectorAll('.chip[data-valor="todos"]').forEach(c => c.classList.add("active"));
  renderProductos();
};

// --- INICIAR (solo si estamos en la página de catálogo) ---
function iniciarCatalogo() {
  if (iniciarCatalogo.hecho) return;
  iniciarCatalogo.hecho = true;
  if (document.getElementById("catalogoGrid")) {
    // Leer filtros desde la URL (?categoria=solar&marca=Avène)
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get('categoria');
    const marcaParam = params.get('marca');
    if (catParam) filtroActivo.categoria = catParam;
    if (marcaParam) filtroActivo.marca = marcaParam;

    initFiltros();

    // Activar los chips visualmente según el filtro de la URL
    if (catParam) {
      document.querySelectorAll('.chip[data-filtro="categoria"]').forEach(c => c.classList.remove('active'));
      const chip = document.querySelector(`.chip[data-filtro="categoria"][data-valor="${catParam}"]`);
      if (chip) chip.classList.add('active');
    }
    if (marcaParam) {
      document.querySelectorAll('.chip[data-filtro="marca"]').forEach(c => c.classList.remove('active'));
      const chip = document.querySelector(`.chip[data-filtro="marca"][data-valor="${marcaParam}"]`);
      if (chip) chip.classList.add('active');
    }

    renderProductos();
  }
  cargarProductosFirebase();
}

// catalogo.js se carga al final del <body>: el HTML de arriba ya existe, así
// que el catálogo se dibuja YA (con la copia local o la semilla) en vez de
// esperar a DOMContentLoaded, que en una primera visita se retrasa hasta que
// termina de bajar Firebase (~170 KB).
if (document.getElementById("catalogoGrid") || document.readyState !== "loading") iniciarCatalogo();
else document.addEventListener("DOMContentLoaded", iniciarCatalogo);
