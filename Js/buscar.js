// ===========================
// PRETTY ROOM - BUSCAR.JS
// Buscador estilo Ulta: barra con línea en el menú. Al hacer clic (sin
// escribir) muestra "Tendencias" y una colección de productos que cambia en
// cada visita ("Los más populares", "En oferta", "Para manchas"...).
// Al escribir, muestra resultados. Enter lleva al catálogo con la búsqueda.
// ===========================

const NOMBRES_CAT = {
  solar: "protección solar protector bloqueador",
  acne: "anti-acné acne granos brotes",
  hidratacion: "hidratación hidratante crema",
  limpieza: "limpieza limpiador gel",
  serums: "sérums serum"
};

// Búsquedas sugeridas (se pueden cambiar libremente)
const TENDENCIAS = ['Protector solar', 'Manchas', 'Sérum vitamina C', 'Acné', 'Hidratante', 'Ácido hialurónico', 'La Roche-Posay', 'Eucerin'];

function fmtPrecioBuscar(n) {
  return "RD$" + Number(n || 0).toLocaleString("es-DO");
}

function limpiarTexto(t) {
  if (!t) return "";
  return t.replace(/<!--.*?-->/g, "")
          .toLowerCase()
          .normalize("NFD").replace(/[̀-ͯ]/g, ""); // quita tildes
}

const _noDispBuscar = p => typeof window.noDisponible === 'function' ? window.noDisponible(p) : p.agotado;

// Coincide si TODAS las palabras aparecen (en cualquier orden): "serum vitamina c"
window.coincideBusqueda = function(p, query) {
  const palabras = limpiarTexto(query).split(/\s+/).filter(Boolean);
  const texto = limpiarTexto(p.nombre + " " + p.marca + " " + (NOMBRES_CAT[p.categoria] || "") + " " + (p.descripcion || ""));
  return palabras.every(w => texto.includes(w));
};

function buscarProductos(query) {
  if (!query) return [];
  const lista = (window.PRODUCTOS || []).filter(p => !_noDispBuscar(p) && coincideBusqueda(p, query));
  return typeof window.productosRecomendados === 'function'
    ? window.productosRecomendados(p => lista.includes(p))
    : lista;
}

// Colecciones que se turnan en "Productos populares" (una distinta por visita)
const COLECCIONES = [
  { titulo: 'Los más populares',      filtro: () => true },
  { titulo: 'En oferta ahora',        filtro: p => typeof window.tieneOferta === 'function' && window.tieneOferta(p) },
  { titulo: 'Favoritos para el sol',  filtro: p => p.categoria === 'solar' },
  { titulo: 'Para manchas',           filtro: p => /pigment|mancha|mela|despigment|glyco|triple/i.test(limpiarTexto(p.nombre + ' ' + (p.descripcion || ''))) },
  { titulo: 'Hidratación que se siente', filtro: p => p.categoria === 'hidratacion' },
  { titulo: 'Sérums que enamoran',    filtro: p => p.categoria === 'serums' },
  { titulo: 'Adiós a los brotes',     filtro: p => p.categoria === 'acne' }
];
let _coleccionActual = null;

function elegirColeccion() {
  if (_coleccionActual) return _coleccionActual;
  let inicio = 0;
  try { inicio = (parseInt(localStorage.getItem('pr_coleccion_busqueda') || '-1', 10) + 1) % COLECCIONES.length; } catch (e) { /* sin localStorage */ }
  const base = (window.PRODUCTOS || []).filter(p => !_noDispBuscar(p) && p.imagen);
  const ordenar = f => typeof window.productosRecomendados === 'function' ? window.productosRecomendados(p => base.includes(p) && f(p)) : base.filter(f);
  for (let k = 0; k < COLECCIONES.length; k++) {
    const i = (inicio + k) % COLECCIONES.length;
    const pool = ordenar(COLECCIONES[i].filtro).slice(0, 10);
    if (pool.length >= 4) {
      // 4 al azar entre los 10 mejores de esa colección
      const elegidos = pool.sort(() => Math.random() - 0.5).slice(0, 4);
      try { localStorage.setItem('pr_coleccion_busqueda', String(i)); } catch (e) { /* nada */ }
      _coleccionActual = { titulo: COLECCIONES[i].titulo, productos: elegidos };
      return _coleccionActual;
    }
  }
  return { titulo: 'Productos populares', productos: base.slice(0, 4) };
}

function precioBuscar(p) {
  if (_noDispBuscar(p)) return 'Agotado';
  return typeof window.tieneOferta === 'function' && window.tieneOferta(p)
    ? `<span class="price-old">${fmtPrecioBuscar(p.precio)}</span> <span class="price-oferta">${fmtPrecioBuscar(p.precioOferta)}</span>`
    : fmtPrecioBuscar(p.precio);
}

function renderSugerencias() {
  const cont = document.getElementById("buscarResultados");
  if (!cont) return;
  const col = elegirColeccion();
  cont.innerHTML = `
    <div class="buscar-sugerencias">
      <div class="buscar-tendencias">
        <h4>Tendencias</h4>
        ${TENDENCIAS.map(t => `<button type="button" class="buscar-tendencia" data-busqueda="${t}"><i class="ti ti-search"></i> ${t}</button>`).join('')}
      </div>
      <div class="buscar-populares">
        <h4>${col.titulo}</h4>
        <div class="buscar-populares-grid">
          ${col.productos.map(p => `
            <a href="producto.html?id=${p.id}" class="buscar-pop">
              <span class="buscar-pop-img"><img src="${p.imagen}" alt="" loading="lazy" decoding="async"></span>
              <span class="buscar-pop-marca">${p.marca}</span>
              <span class="buscar-pop-nombre">${p.nombre}</span>
              <span class="buscar-pop-precio">${precioBuscar(p)}</span>
            </a>`).join('')}
        </div>
      </div>
    </div>`;
}

function renderResultados(productos, query) {
  const cont = document.getElementById("buscarResultados");
  if (!cont) return;
  if (!query) return renderSugerencias();

  if (productos.length === 0) {
    cont.innerHTML = `
      <div class="buscar-sin-resultados">
        <i class="ti ti-mood-empty"></i>
        No encontramos productos para "${query.replace(/[<>&"]/g, '')}"
      </div>`;
    return;
  }

  cont.innerHTML = `
    <div class="buscar-lista">
      ${productos.slice(0, 6).map(p => `
        <a href="producto.html?id=${p.id}" class="buscar-item">
          <div class="buscar-item-img"><img src="${p.imagen}" alt="${p.nombre}" /></div>
          <div class="buscar-item-info">
            <span class="buscar-item-brand">${p.marca}</span>
            <span class="buscar-item-name">${p.nombre}</span>
            <span class="buscar-item-price">${precioBuscar(p)}</span>
          </div>
        </a>`).join("")}
    </div>
    <a class="buscar-ver-todos" href="catalogo.html?q=${encodeURIComponent(query)}">
      Ver ${productos.length === 1 ? 'el resultado' : `los ${productos.length} resultados`} para "${query.replace(/[<>&"]/g, '')}" <i class="ti ti-arrow-right"></i>
    </a>`;
}

function abrirPanel() {
  const wrapper = document.getElementById("buscarWrapper");
  const input = document.getElementById("buscarInput");
  if (!wrapper) return;
  if (!wrapper.classList.contains("abierto")) {
    const q = input ? input.value.trim() : '';
    renderResultados(buscarProductos(q), q);
  }
  wrapper.classList.add("abierto");
  document.body.classList.add("buscando");
}

window.toggleBuscar = function() {
  const wrapper = document.getElementById("buscarWrapper");
  if (!wrapper) return;
  if (wrapper.classList.contains("abierto")) return cerrarBuscar();
  abrirPanel();
  const input = document.getElementById("buscarInput");
  if (input) setTimeout(() => input.focus(), 60);
};

window.cerrarBuscar = function() {
  const wrapper = document.getElementById("buscarWrapper");
  if (wrapper) wrapper.classList.remove("abierto");
  document.body.classList.remove("buscando");
};

(function iniciarBuscador() {
  const input = document.getElementById("buscarInput");
  const wrapper = document.getElementById("buscarWrapper");
  if (!input || !wrapper) return;

  input.addEventListener("focus", abrirPanel);
  input.addEventListener("input", (e) => {
    const q = e.target.value.trim();
    renderResultados(buscarProductos(q), q);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { cerrarBuscar(); input.blur(); }
    if (e.key === "Enter" && input.value.trim()) {
      window.location.href = "catalogo.html?q=" + encodeURIComponent(input.value.trim());
    }
  });

  // Tocar una tendencia = buscarla
  wrapper.addEventListener("click", (e) => {
    const t = e.target.closest(".buscar-tendencia");
    if (!t) return;
    input.value = t.dataset.busqueda;
    renderResultados(buscarProductos(input.value), input.value);
    input.focus();
  });

  // Cerrar al hacer clic fuera
  document.addEventListener("click", (e) => {
    if (!wrapper.contains(e.target)) cerrarBuscar();
  });

  // Si los productos cambian con Firestore y el panel está abierto, refrescar
  document.addEventListener("productos-cargados", () => {
    if (wrapper.classList.contains("abierto")) {
      const q = input.value.trim();
      renderResultados(buscarProductos(q), q);
    }
  });
})();
