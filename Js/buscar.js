// ===========================
// PRETTY ROOM - BUSCAR.JS
// ===========================

const NOMBRES_CAT = {
  solar: "protección solar",
  acne: "anti-acné acne",
  hidratacion: "hidratación hidratante",
  limpieza: "limpieza limpiador",
  serums: "sérums serum"
};

function fmtPrecioBuscar(n) {
  return "RD$" + n.toLocaleString("es-DO");
}

function limpiarTexto(t) {
  if (!t) return "";
  return t.replace(/<!--.*?-->/g, "")
          .toLowerCase()
          .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // quita tildes
}

function buscarProductos(query) {
  const lista = window.PRODUCTOS || [];
  if (!query) return [];

  const q = limpiarTexto(query);

  return lista.filter(p => {
    // Los agotados no salen en el buscador (igual que en el catálogo)
    if (typeof window.noDisponible === 'function' ? window.noDisponible(p) : p.agotado) return false;
    const texto = limpiarTexto(
      p.nombre + " " + p.marca + " " + (NOMBRES_CAT[p.categoria] || "") + " " + (p.descripcion || "")
    );
    return texto.includes(q);
  }).slice(0, 8);
}

function renderResultados(productos, query) {
  const cont = document.getElementById("buscarResultados");
  if (!cont) return;

  if (!query) {
    cont.innerHTML = `
      <div class="buscar-vacio">
        <i class="ti ti-search"></i>
        Escribe para buscar productos
      </div>`;
    return;
  }

  if (productos.length === 0) {
    cont.innerHTML = `
      <div class="buscar-sin-resultados">
        <i class="ti ti-mood-empty"></i>
        No encontramos productos para "${query}"
      </div>`;
    return;
  }

  cont.innerHTML = productos.map(p => `
    <a href="producto.html?id=${p.id}" class="buscar-item">
      <div class="buscar-item-img">
        <img src="${p.imagen}" alt="${p.nombre}" />
      </div>
      <div class="buscar-item-info">
        <span class="buscar-item-brand">${p.marca}</span>
        <span class="buscar-item-name">${p.nombre}</span>
        <span class="buscar-item-price">
          ${(typeof window.noDisponible === 'function' ? window.noDisponible(p) : p.agotado)
            ? "Agotado"
            : (typeof window.tieneOferta === 'function' && window.tieneOferta(p)
                ? `<span class="price-old">${fmtPrecioBuscar(p.precio)}</span> <span class="price-oferta">${fmtPrecioBuscar(p.precioOferta)}</span>`
                : fmtPrecioBuscar(p.precio))}
        </span>
      </div>
    </a>
  `).join("");
}

window.toggleBuscar = function() {
  const panel = document.getElementById("buscarPanel");
  const input = document.getElementById("buscarInput");
  if (!panel) return;
  panel.classList.toggle("open");
  if (panel.classList.contains("open") && input) {
    setTimeout(() => input.focus(), 100);
  }
};

window.cerrarBuscar = function() {
  const panel = document.getElementById("buscarPanel");
  if (panel) panel.classList.remove("open");
};

document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("buscarInput");
  if (input) {
    input.addEventListener("input", (e) => {
      const q = e.target.value.trim();
      renderResultados(buscarProductos(q), q);
    });
    renderResultados([], ""); // estado inicial
  }

  // Cerrar al hacer clic fuera
  document.addEventListener("click", (e) => {
    const wrapper = document.getElementById("buscarWrapper");
    if (wrapper && !wrapper.contains(e.target)) {
      cerrarBuscar();
    }
  });
});