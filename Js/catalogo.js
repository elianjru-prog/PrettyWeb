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
// marcas: las elegidas (varias a la vez); precio: '' | 'h1000' | '1000-2000' | '2000-3000' | 'm3000'
let filtroActivo = { categoria: "todos", marcas: [], oferta: false, precio: "", q: "", orden: "recomendados" };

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

// --- PRETTYPOINTS: CANJE ---
// Todo producto disponible se puede canjear, salvo que en el panel se le
// apague "Canjeable con Prettypoints" (canjeable: false). Su costo en puntos
// sale del precio y del valor del punto (lo fija el panel; por defecto RD$50),
// o del costo propio que se le ponga al producto (costoPuntos).
window.VALOR_PRETTYPOINT_DEFECTO = 50;
window.esCanjeable = function(p) {
  return p.canjeable !== false && !window.noDisponible(p);
};
window.puntosDeProducto = function(p, valorPunto) {
  if (typeof p.costoPuntos === 'number' && p.costoPuntos > 0) return p.costoPuntos;
  const valor = valorPunto > 0 ? valorPunto : window.VALOR_PRETTYPOINT_DEFECTO;
  return Math.max(1, Math.ceil(window.precioFinal(p) / valor));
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
      renderCatalogo();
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

// ===========================
// CATÁLOGO (estilo Ulta)
// Título → "Creemos que te puede gustar" (carrusel) → UNA fila de filtros en
// línea → cuadrícula con anuncios de otras categorías intercalados.
// Los filtros completos van en un panel lateral ("Mostrar filtros").
// ===========================
const RANGOS_PRECIO = {
  h1000:       { texto: 'Hasta RD$1,000',       ok: v => v <= 1000 },
  '1000-2000': { texto: 'RD$1,000 – RD$2,000',  ok: v => v > 1000 && v <= 2000 },
  '2000-3000': { texto: 'RD$2,000 – RD$3,000',  ok: v => v > 2000 && v <= 3000 },
  m3000:       { texto: 'Más de RD$3,000',      ok: v => v > 3000 }
};
const nombreCat = c => (window.CATEGORIAS_TIENDA && window.CATEGORIAS_TIENDA[c]) ? window.CATEGORIAS_TIENDA[c].nombre : c;

// Productos que pasan los filtros, ya ordenados
function productosFiltrados(ignorar) {
  const f = filtroActivo;
  let lista = window.productosRecomendados(p =>
    (f.categoria === 'todos' || p.categoria === f.categoria) &&
    (ignorar === 'marcas' || !f.marcas.length || f.marcas.includes(p.marca)) &&
    (!f.oferta || window.tieneOferta(p)) &&
    (!f.precio || RANGOS_PRECIO[f.precio].ok(window.precioFinal(p))) &&
    (!f.q || (typeof window.coincideBusqueda === 'function' ? window.coincideBusqueda(p, f.q) : (p.nombre + ' ' + p.marca).toLowerCase().includes(f.q.toLowerCase())))
  );
  if (f.orden === 'precio-asc') lista = [...lista].sort((a, b) => window.precioFinal(a) - window.precioFinal(b));
  if (f.orden === 'precio-desc') lista = [...lista].sort((a, b) => window.precioFinal(b) - window.precioFinal(a));
  if (f.orden === 'nombre') lista = [...lista].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return lista;
}

function numFiltros() {
  const f = filtroActivo;
  return f.marcas.length + (f.oferta ? 1 : 0) + (f.precio ? 1 : 0);
}

// Cabecera: título, migas y carrusel de recomendados
function renderCabeceraCatalogo() {
  const f = filtroActivo;
  const titulo = f.q ? `Resultados para “${f.q}”` : f.categoria !== 'todos' ? nombreCat(f.categoria) : 'Todos los productos';
  document.getElementById('catTitulo').textContent = titulo;
  document.getElementById('catMiga').textContent = f.q ? 'Búsqueda' : f.categoria !== 'todos' ? nombreCat(f.categoria) : 'Catálogo';
  document.title = `Pretty Room | ${titulo.replace(/[“”]/g, '"')}`;
  document.getElementById('catSub').textContent = f.categoria !== 'todos' && window.CATEGORIAS_TIENDA[f.categoria]
    ? window.CATEGORIAS_TIENDA[f.categoria].frase
    : 'Skincare dermatológico de las mejores marcas, en La Vega.';

  const reco = document.getElementById('catRecomendados');
  if (f.q) { reco.innerHTML = ''; return; }
  const lista = window.productosRecomendados(p => f.categoria === 'todos' || p.categoria === f.categoria).slice(0, 12);
  reco.innerHTML = lista.length >= 4 ? window.htmlCarrusel({
    titulo: f.categoria === 'todos' ? 'Los más vendidos' : 'Creemos que te puede gustar',
    subtitulo: f.categoria === 'todos' ? 'Lo que más se llevan nuestras clientas' : `${lista.length} productos elegidos para ti`,
    productos: lista, clase: 'carrusel-reco'
  }) : '';
  window.activarCarruseles(reco);
}

// Fila de chips en línea (no uno debajo de otro)
function renderChipsCatalogo() {
  const f = filtroActivo;
  const cont = document.getElementById('catChips');
  const chips = [];
  if (f.categoria === 'todos' && !f.q) {
    Object.keys(window.CATEGORIAS_TIENDA).forEach(c =>
      chips.push(`<a class="cat-chip" href="catalogo.html?categoria=${c}">${nombreCat(c)}</a>`));
  }
  chips.push(`<button class="cat-chip ${f.oferta ? 'activo' : ''}" data-chip="oferta"><i class="ti ti-tag"></i> En oferta</button>`);
  const marcas = [...new Set(productosFiltrados('marcas').map(p => p.marca))].sort((a, b) => a.localeCompare(b, 'es'));
  f.marcas.filter(m => !marcas.includes(m)).forEach(m => marcas.unshift(m));
  marcas.forEach(m => chips.push(`<button class="cat-chip ${f.marcas.includes(m) ? 'activo' : ''}" data-chip="marca" data-valor="${m}">${m}</button>`));
  cont.innerHTML = chips.join('');
  document.getElementById('catNumFiltros').textContent = `(${numFiltros()})`;
}

function renderProductos() {
  const grid = document.getElementById("catalogoGrid");
  const sinResultados = document.getElementById("sinResultados");
  const contador = document.getElementById("contadorProductos");
  const lista = productosFiltrados();

  contador.textContent = lista.length + (lista.length === 1 ? " producto" : " productos");
  if (lista.length === 0) {
    grid.innerHTML = "";
    sinResultados.style.display = "flex";
    return;
  }
  sinResultados.style.display = "none";

  // Anuncios: una tarjeta de otra categoría tras el 7.º producto y un banner ancho tras el 16.º
  const f = filtroActivo;
  const otras = Object.keys(window.CATEGORIAS_TIENDA).filter(c => c !== f.categoria);
  const cruzada = f.categoria === 'solar' ? 'hidratacion' : 'solar';
  const html = [];
  lista.forEach((p, i) => {
    html.push(crearTarjeta(p, i));
    if (i === 6 && lista.length > 9) html.push(window.htmlAnuncioTarjeta(otras.includes(cruzada) ? cruzada : otras[0]));
    if (i === 15 && lista.length > 20) html.push(`<div class="cat-anuncio-ancho">${window.htmlAnuncio(f.categoria === 'serums' ? 'acne' : 'serums')}</div>`);
  });
  grid.innerHTML = html.join("");

  if (typeof window.conectarBotonesCarrito === "function") window.conectarBotonesCarrito();
  if (typeof window.actualizarCorazones === "function") window.actualizarCorazones();
}

// Todo junto (al iniciar y cuando Firestore trae cambios)
function renderCatalogo() {
  if (!document.getElementById("catalogoGrid")) return;
  renderCabeceraCatalogo();
  renderChipsCatalogo();
  renderProductos();
  if (document.getElementById('catFiltrosPanel').classList.contains('abierto')) renderPanelFiltros();
}
window.renderCatalogo = renderCatalogo;

// --- Panel lateral de filtros ---
function renderPanelFiltros() {
  const f = filtroActivo;
  const base = window.productosRecomendados();
  const cuenta = fn => base.filter(fn).length;
  const enCat = p => f.categoria === 'todos' || p.categoria === f.categoria;
  const marcas = [...new Set(base.filter(enCat).map(p => p.marca))].sort((a, b) => a.localeCompare(b, 'es'));
  document.getElementById('catFiltrosCuerpo').innerHTML = `
    <div class="cf-grupo">
      <h4>Categoría</h4>
      <label class="cf-opcion"><input type="radio" name="cfCat" value="todos" ${f.categoria === 'todos' ? 'checked' : ''}> Todas <span>${base.length}</span></label>
      ${Object.keys(window.CATEGORIAS_TIENDA).map(c => `<label class="cf-opcion"><input type="radio" name="cfCat" value="${c}" ${f.categoria === c ? 'checked' : ''}> ${nombreCat(c)} <span>${cuenta(p => p.categoria === c)}</span></label>`).join('')}
    </div>
    <div class="cf-grupo">
      <h4>Precio</h4>
      <label class="cf-opcion"><input type="radio" name="cfPrecio" value="" ${!f.precio ? 'checked' : ''}> Cualquier precio</label>
      ${Object.entries(RANGOS_PRECIO).map(([k, r]) => `<label class="cf-opcion"><input type="radio" name="cfPrecio" value="${k}" ${f.precio === k ? 'checked' : ''}> ${r.texto}</label>`).join('')}
    </div>
    <div class="cf-grupo">
      <h4>Ofertas</h4>
      <label class="cf-opcion"><input type="checkbox" id="cfOferta" ${f.oferta ? 'checked' : ''}> Solo productos en oferta <span>${cuenta(p => enCat(p) && window.tieneOferta(p))}</span></label>
    </div>
    <div class="cf-grupo">
      <h4>Marca</h4>
      ${marcas.map(m => `<label class="cf-opcion"><input type="checkbox" name="cfMarca" value="${m}" ${f.marcas.includes(m) ? 'checked' : ''}> ${m} <span>${cuenta(p => p.marca === m && enCat(p))}</span></label>`).join('')}
    </div>`;
  const n = productosFiltrados().length;
  document.getElementById('catFiltrosVer').textContent = n === 1 ? 'Ver 1 producto' : `Ver ${n} productos`;
}

window.abrirFiltros = function() {
  renderPanelFiltros();
  document.getElementById('catFiltrosPanel').classList.add('abierto');
  document.body.classList.add('filtros-abiertos');
};
window.cerrarFiltros = function() {
  document.getElementById('catFiltrosPanel').classList.remove('abierto');
  document.body.classList.remove('filtros-abiertos');
};
window.resetFiltros = function() {
  filtroActivo = { ...filtroActivo, marcas: [], oferta: false, precio: "", q: "" };
  if (window.history.replaceState) history.replaceState(null, '', filtroActivo.categoria !== 'todos' ? `catalogo.html?categoria=${filtroActivo.categoria}` : 'catalogo.html');
  renderCatalogo();
};

function initFiltros() {
  // Chips de la fila
  document.getElementById('catChips').addEventListener('click', e => {
    const chip = e.target.closest('[data-chip]');
    if (!chip) return;
    if (chip.dataset.chip === 'oferta') filtroActivo.oferta = !filtroActivo.oferta;
    if (chip.dataset.chip === 'marca') {
      const m = chip.dataset.valor;
      filtroActivo.marcas = filtroActivo.marcas.includes(m) ? filtroActivo.marcas.filter(x => x !== m) : [...filtroActivo.marcas, m];
    }
    renderChipsCatalogo();
    renderProductos();
  });
  document.getElementById('catOrden').addEventListener('change', e => { filtroActivo.orden = e.target.value; renderProductos(); });

  // Panel: los cambios se aplican al instante
  document.getElementById('catFiltrosCuerpo').addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'cfCat') {
      filtroActivo.categoria = t.value;
      filtroActivo.marcas = [];
      if (window.history.replaceState) history.replaceState(null, '', t.value === 'todos' ? 'catalogo.html' : `catalogo.html?categoria=${t.value}`);
      renderCabeceraCatalogo();
    }
    if (t.name === 'cfPrecio') filtroActivo.precio = t.value;
    if (t.id === 'cfOferta') filtroActivo.oferta = t.checked;
    if (t.name === 'cfMarca') filtroActivo.marcas = [...document.querySelectorAll('input[name="cfMarca"]:checked')].map(x => x.value);
    renderChipsCatalogo();
    renderProductos();
    renderPanelFiltros();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarFiltros(); });
}

// --- INICIAR (solo si estamos en la página de catálogo) ---
function iniciarCatalogo() {
  if (iniciarCatalogo.hecho) return;
  iniciarCatalogo.hecho = true;
  if (document.getElementById("catalogoGrid")) {
    // Filtros desde la URL: ?categoria=solar  ?marca=Avène  ?q=vitamina c
    const params = new URLSearchParams(window.location.search);
    if (params.get('categoria')) filtroActivo.categoria = params.get('categoria');
    if (params.get('marca')) filtroActivo.marcas = [params.get('marca')];
    if (params.get('q')) {
      filtroActivo.q = params.get('q').trim();
      const input = document.getElementById('buscarInput');
      if (input) input.value = filtroActivo.q;
    }
    initFiltros();
    renderCatalogo();
  }
  cargarProductosFirebase();
}

// catalogo.js se carga al final del <body>: el HTML de arriba ya existe, así
// que el catálogo se dibuja YA (con la copia local o la semilla) en vez de
// esperar a DOMContentLoaded, que en una primera visita se retrasa hasta que
// termina de bajar Firebase (~170 KB).
if (document.getElementById("catalogoGrid") || document.readyState !== "loading") iniciarCatalogo();
else document.addEventListener("DOMContentLoaded", iniciarCatalogo);
