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
let filtroActivo = { categorias: [], marcas: [], oferta: false, precio: "", q: "", orden: "recomendados" };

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
// (varias categorías y varias marcas a la vez: lista vacía = todas)
const enCategorias = p => !filtroActivo.categorias.length || filtroActivo.categorias.includes(p.categoria);
const enMarcas = p => !filtroActivo.marcas.length || filtroActivo.marcas.includes(p.marca);
function productosFiltrados(ignorar) {
  const f = filtroActivo;
  let lista = window.productosRecomendados(p =>
    enCategorias(p) &&
    (ignorar === 'marcas' || enMarcas(p)) &&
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
  return f.marcas.length + f.categorias.length + (f.oferta ? 1 : 0) + (f.precio ? 1 : 0);
}

// "Eucerin", "Eucerin y Avène", "3 marcas"
const juntarNombres = (lista, plural) => lista.length <= 2 ? lista.join(' y ') : `${lista.length} ${plural}`;

// Cabecera: título, migas y carrusel de recomendados
function renderCabeceraCatalogo() {
  const f = filtroActivo;
  const marca = f.marcas.length === 1 ? f.marcas[0] : '';
  const cat1 = f.categorias.length === 1 ? f.categorias[0] : '';
  const marcasTxt = juntarNombres(f.marcas, 'marcas');
  const catsTxt = juntarNombres(f.categorias.map(nombreCat), 'categorías');
  const titulo = f.q ? `Resultados para “${f.q}”` : [marcasTxt, catsTxt].filter(Boolean).join(' · ') || 'Todos los productos';
  document.getElementById('catTitulo').textContent = titulo;
  document.getElementById('catMiga').textContent = f.q ? 'Búsqueda' : marcasTxt ? `Marcas / ${marcasTxt}` : catsTxt || 'Catálogo';
  document.title = `Pretty Room | ${titulo.replace(/[“”]/g, '"')}`;
  document.getElementById('catSub').textContent = cat1 && !f.marcas.length && window.CATEGORIAS_TIENDA[cat1]
    ? window.CATEGORIAS_TIENDA[cat1].frase
    : 'Skincare dermatológico de las mejores marcas, en La Vega.';

  // Página de marca (como en Ulta): título + "Ver todo" + banner con el nombre, sin la frase de abajo
  const banner = document.getElementById('catMarcaBanner');
  const conMarca = !!marca && !f.q;
  document.getElementById('catSub').hidden = conMarca;
  document.getElementById('catVerTodo').hidden = !conMarca;
  banner.hidden = !conMarca;
  if (conMarca) {
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    banner.innerHTML = `<strong class="cmb-nombre">${esc(marca)}</strong>
      <span class="cmb-pie">Disponible en Pretty Room</span>`;
  }

  const reco = document.getElementById('catRecomendados');
  if (f.q) { reco.innerHTML = ''; return; }
  const sinFiltro = !f.categorias.length && !f.marcas.length;
  const lista = window.productosRecomendados(p => enCategorias(p) && enMarcas(p)).slice(0, 12);
  reco.innerHTML = lista.length >= 4 ? window.htmlCarrusel({
    titulo: marca ? `Lo más vendido de ${marca}` : sinFiltro ? 'Los más vendidos' : 'Creemos que te puede gustar',
    subtitulo: marca ? 'Las favoritas de nuestras clientas' : sinFiltro ? 'Lo que más se llevan nuestras clientas' : 'Elegidos para ti',
    productos: lista, clase: 'carrusel-reco'
  }) : '';
  window.activarCarruseles(reco);
}

// El desvanecido de la derecha solo se ve si quedan chips escondidos por ver
function desvanecerChips() {
  const c = document.getElementById('catChips');
  if (c) c.classList.toggle('hay-mas', c.scrollLeft + c.clientWidth < c.scrollWidth - 4);
}

// Fila de chips en línea (no uno debajo de otro)
function renderChipsCatalogo() {
  const f = filtroActivo;
  const cont = document.getElementById('catChips');
  // Solo categorías (se pueden marcar varias); las marcas están en el panel y en el menú ☰
  const chips = [`<button class="cat-chip ${!f.categorias.length ? 'activo' : ''}" data-chip="cat" data-valor="">Todos</button>`];
  Object.keys(window.CATEGORIAS_TIENDA).forEach(c =>
    chips.push(`<button class="cat-chip ${f.categorias.includes(c) ? 'activo' : ''}" data-chip="cat" data-valor="${c}">${nombreCat(c)}</button>`));
  const scroll = cont.scrollLeft;
  cont.innerHTML = chips.join('');
  cont.scrollLeft = scroll;
  desvanecerChips();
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
  const otras = Object.keys(window.CATEGORIAS_TIENDA).filter(c => !f.categorias.includes(c));
  const cruzada = f.categorias.includes('solar') ? 'hidratacion' : 'solar';
  const html = [];
  lista.forEach((p, i) => {
    html.push(crearTarjeta(p, i));
    if (i === 6 && lista.length > 9 && otras.length) html.push(window.htmlAnuncioTarjeta(otras.includes(cruzada) ? cruzada : otras[0]));
    if (i === 15 && lista.length > 20) html.push(`<div class="cat-anuncio-ancho">${window.htmlAnuncio(f.categorias.includes('serums') ? 'acne' : 'serums')}</div>`);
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
  const marcas = [...new Set(base.filter(enCategorias).map(p => p.marca))].sort((a, b) => a.localeCompare(b, 'es'));
  f.marcas.filter(m => !marcas.includes(m)).forEach(m => marcas.unshift(m));
  const cuerpo = document.getElementById('catFiltrosCuerpo');
  const scroll = cuerpo.scrollTop;
  cuerpo.innerHTML = `
    <div class="cf-grupo">
      <h4>Marca</h4>
      <label class="cf-opcion"><input type="checkbox" name="cfMarca" value="" ${!f.marcas.length ? 'checked' : ''}> Todas las marcas</label>
      ${marcas.map(m => `<label class="cf-opcion"><input type="checkbox" name="cfMarca" value="${m}" ${f.marcas.includes(m) ? 'checked' : ''}> ${m}</label>`).join('')}
    </div>
    <div class="cf-grupo">
      <h4>Categoría</h4>
      <label class="cf-opcion"><input type="checkbox" name="cfCat" value="" ${!f.categorias.length ? 'checked' : ''}> Todas</label>
      ${Object.keys(window.CATEGORIAS_TIENDA).map(c => `<label class="cf-opcion"><input type="checkbox" name="cfCat" value="${c}" ${f.categorias.includes(c) ? 'checked' : ''}> ${nombreCat(c)}</label>`).join('')}
    </div>
    <div class="cf-grupo">
      <h4>Precio</h4>
      <label class="cf-opcion"><input type="radio" name="cfPrecio" value="" ${!f.precio ? 'checked' : ''}> Cualquier precio</label>
      ${Object.entries(RANGOS_PRECIO).map(([k, r]) => `<label class="cf-opcion"><input type="radio" name="cfPrecio" value="${k}" ${f.precio === k ? 'checked' : ''}> ${r.texto}</label>`).join('')}
    </div>
    <div class="cf-grupo">
      <h4>Ofertas</h4>
      <label class="cf-opcion"><input type="checkbox" id="cfOferta" ${f.oferta ? 'checked' : ''}> Solo productos en oferta</label>
    </div>`;
  cuerpo.scrollTop = scroll;
  document.getElementById('catFiltrosVer').textContent = numFiltros() ? 'Ver resultados' : 'Ver todos los productos';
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
  filtroActivo = { ...filtroActivo, categorias: [], marcas: [], oferta: false, precio: "", q: "" };
  actualizarURLCatalogo();
  renderCatalogo();
};

// La dirección refleja las categorías y las marcas (para compartir o volver atrás)
function actualizarURLCatalogo() {
  if (!window.history.replaceState) return;
  const q = new URLSearchParams();
  filtroActivo.categorias.forEach(c => q.append('categoria', c));
  filtroActivo.marcas.forEach(m => q.append('marca', m));
  history.replaceState(null, '', 'catalogo.html' + (q.toString() ? '?' + q : ''));
}

// Marca/desmarca un valor; "" (Todas) vacía la lista
const alternar = (lista, v) => !v ? [] : lista.includes(v) ? lista.filter(x => x !== v) : [...lista, v];

function initFiltros() {
  // Chips de la fila (categorías, varias a la vez)
  document.getElementById('catChips').addEventListener('click', e => {
    const chip = e.target.closest('[data-chip]');
    if (!chip) return;
    if (chip.dataset.chip === 'cat') {
      filtroActivo.categorias = alternar(filtroActivo.categorias, chip.dataset.valor);
      actualizarURLCatalogo();
      renderCatalogo();
    }
  });
  document.getElementById('catChips').addEventListener('scroll', desvanecerChips, { passive: true });
  window.addEventListener('resize', desvanecerChips);
  document.getElementById('catOrden').addEventListener('change', e => { filtroActivo.orden = e.target.value; renderProductos(); });

  // Panel: los cambios se aplican al instante
  document.getElementById('catFiltrosCuerpo').addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'cfCat') filtroActivo.categorias = alternar(filtroActivo.categorias, t.value);
    if (t.name === 'cfMarca') filtroActivo.marcas = alternar(filtroActivo.marcas, t.value);
    if (t.name === 'cfPrecio') filtroActivo.precio = t.value;
    if (t.id === 'cfOferta') filtroActivo.oferta = t.checked;
    if (t.name === 'cfCat' || t.name === 'cfMarca') { actualizarURLCatalogo(); renderCabeceraCatalogo(); }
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
    // Filtros desde la URL: ?categoria=solar&categoria=serums  ?marca=Avène&marca=Eucerin  ?q=vitamina c
    const params = new URLSearchParams(window.location.search);
    filtroActivo.categorias = params.getAll('categoria').filter(c => window.CATEGORIAS_TIENDA[c]);
    filtroActivo.marcas = params.getAll('marca').filter(Boolean);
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
