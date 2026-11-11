// ===========================
// PRETTY ROOM - ADMIN: INVENTARIO (productos)
// ===========================
let filtroProd = { marca: 'todos', categoria: 'todos', estado: 'todos', buscar: '' };
let productoEditandoId = null;

registrarVista('inventario', {
  titulo: 'Inventario',
  init: inicializarPanelProductos
});

async function inicializarPanelProductos() {
  await cargarProductosAdmin();
  // Costos privados (para la inversión total). Si fallan, se muestra sin costo.
  if (typeof window.cargarCostos === 'function') { try { await cargarCostos(); } catch (e) { console.error(e); } }

  // Imágenes de la colección anterior, para productos que aún no tienen
  if (typeof window.obtenerImagenesViejas === 'function') {
    try {
      const mapaImg = await window.obtenerImagenesViejas();
      window.PRODUCTOS.forEach(p => {
        if (mapaImg[p.id] && !p.imagen) p.imagen = mapaImg[p.id];
      });
    } catch (e) { console.error(e); }
  }

  // Llenar dropdowns de marcas
  const marcas = [...new Set(window.PRODUCTOS.map(p => p.marca))].sort();
  const select = document.getElementById('filtroProdMarca');
  const selectForm = document.getElementById('prodMarca');
  const optNueva = selectForm.querySelector('option[value="__nueva__"]');
  marcas.forEach(m => {
    select.add(new Option(m, m));
    selectForm.insertBefore(new Option(m, m), optNueva);
  });

  select.addEventListener('change', e => { filtroProd.marca = e.target.value; renderProd(); });
  document.getElementById('filtroProdCategoria').addEventListener('change', e => { filtroProd.categoria = e.target.value; renderProd(); });
  document.getElementById('filtroProdEstado').addEventListener('change', e => { filtroProd.estado = e.target.value; renderProd(); });
  document.getElementById('filtroProdBuscar').addEventListener('input', e => { filtroProd.buscar = e.target.value.toLowerCase(); renderProd(); });

  renderProd();
}

// Detecta si a un producto le falta información
function faltantes(p) {
  const f = [];
  if (!p.nombre || !p.nombre.trim()) f.push('nombre');
  if (!p.marca || !p.marca.trim()) f.push('marca');
  if (!p.precio || p.precio <= 0) { if (!p.agotado) f.push('precio'); }
  if (!p.categoria) f.push('categoría');
  if (!p.imagen || !p.imagen.trim()) f.push('imagen');
  if (!p.descripcion || !p.descripcion.trim()) f.push('descripción');
  if (typeof p.stock !== 'number') f.push('stock');
  return f;
}
function esProductoIncompleto(p) { return faltantes(p).length > 0; }
function esCasiAgotado(p) { return !p.agotado && typeof p.stock === 'number' && p.stock > 0 && p.stock <= 1; }

function renderProd() {
  const grid = document.getElementById('prodGrid');
  const productos = window.PRODUCTOS || [];

  document.getElementById('statProdTotal').textContent = productos.length;
  renderInversion(productos);
  document.getElementById('statProdCasi').textContent = productos.filter(esCasiAgotado).length;
  document.getElementById('statProdAgotados').textContent = productos.filter(p => p.agotado).length;

  let lista = productos;
  if (filtroProd.marca !== 'todos') lista = lista.filter(p => p.marca === filtroProd.marca);
  if (filtroProd.categoria !== 'todos') lista = lista.filter(p => p.categoria === filtroProd.categoria);
  if (filtroProd.estado === 'disponible') lista = lista.filter(p => !p.agotado);
  if (filtroProd.estado === 'agotado') lista = lista.filter(p => p.agotado);
  if (filtroProd.estado === 'casi') lista = lista.filter(esCasiAgotado);
  if (filtroProd.estado === 'incompleto') lista = lista.filter(esProductoIncompleto);
  if (filtroProd.estado === 'destacado') lista = lista.filter(p => p.destacado === true);
  if (filtroProd.estado === 'sincanje') lista = lista.filter(p => p.canjeable === false);
  if (filtroProd.estado === 'sincosto') lista = lista.filter(p => !costoProducto(p.id));
  if (filtroProd.buscar) lista = lista.filter(p =>
    (p.nombre || '').toLowerCase().includes(filtroProd.buscar) ||
    (p.marca || '').toLowerCase().includes(filtroProd.buscar)
  );

  if (lista.length === 0) {
    grid.innerHTML = '<div class="adm-vacio"><i class="ti ti-box"></i><p>No hay productos con esos filtros.</p></div>';
    return;
  }

  grid.innerHTML = lista.map(p => {
    const tieneStock = typeof p.stock === 'number';
    const incompleto = esProductoIncompleto(p);
    let alertaStock = '';
    if (p.agotado) alertaStock = '<span class="stock-tag stock-agotado">AGOTADO</span>';
    else if (esCasiAgotado(p)) alertaStock = '<span class="stock-tag stock-casi">¡ÚLTIMO!</span>';
    else if (tieneStock) alertaStock = `<span class="stock-tag stock-ok">Stock: ${p.stock}</span>`;
    const sinCostoTag = !costoProducto(p.id) ? '<span class="stock-tag stock-sin-costo" title="Sin precio de costo: su ganancia no se puede calcular">Sin costo</span>' : '';
    const sinCanjeTag = p.canjeable === false ? '<span class="stock-tag stock-sin-canje" title="No se puede canjear con Prettypoints">Sin canje</span>' : '';
    const destacadoTag = p.destacado ? '<span class="stock-tag stock-destacado" title="Sale en Destacados de la página principal">⭐ Destacado</span>' : '';
    const incompletoTag = incompleto ? `<span class="stock-tag stock-incompleto" title="Falta: ${faltantes(p).join(', ')}">⚠ Incompleto</span>` : '';

    return `
    <div class="img-card ${p.agotado ? 'card-agotada-admin' : ''} ${incompleto ? 'card-incompleta' : ''}" data-id="${p.id}">
      <div class="img-card-preview">
        ${p.imagen
          ? `<img src="${p.imagen}" alt="${escHTML(p.nombre)}" loading="lazy" />`
          : `<div class="img-card-vacio"><i class="ti ti-photo-off"></i><span>Sin imagen</span></div>`}
      </div>
      <div class="img-card-info">
        <span class="img-card-marca">${escHTML(p.marca || '—')}</span>
        <h4>${escHTML(p.nombre || '(sin nombre)')}</h4>
        <div class="img-card-tags">
          <p class="img-card-precio">${p.agotado ? 'No disponible' : fmtRD(p.precio || 0)}</p>
          ${alertaStock}
          ${destacadoTag}
          ${sinCostoTag}
          ${sinCanjeTag}
          ${incompletoTag}
        </div>
        <div class="prod-card-actions">
          <button class="btn-prod-edit" onclick="abrirFormProducto('${p.id}')"><i class="ti ti-edit"></i> Editar</button>
          <button class="btn-prod-del" onclick="confirmarEliminarProducto('${p.id}')" title="Eliminar"><i class="ti ti-trash"></i></button>
        </div>
      </div>
    </div>`;
  }).join('');
}

// --- FORMULARIO ---
window.abrirFormProducto = function(productoId) {
  productoEditandoId = productoId || null;
  const titulo = document.getElementById('prodModalTitulo');
  const campo = id => document.getElementById(id);

  campo('prodNombre').value = '';
  campo('prodMarca').value = '';
  campo('prodMarcaNueva').value = '';
  campo('prodMarcaNueva').style.display = 'none';
  campo('prodPrecio').value = '';
  campo('prodPrecioOferta').value = '';
  campo('prodCategoria').value = 'hidratacion';
  campo('prodImagen').value = '';
  campo('prodDescripcion').value = '';
  campo('prodBadge').value = '';
  campo('prodStock').value = '0';
  campo('prodDestacado').checked = false;
  campo('prodCanjeable').checked = true;      // nuevos: canjeables por defecto
  campo('prodCostoPuntos').value = '';
  campo('prodCosto').value = '';
  campo('prodFormMsg').style.display = 'none';

  if (productoId) {
    titulo.textContent = 'Editar producto';
    const p = window.PRODUCTOS.find(x => x.id === productoId);
    if (p) {
      campo('prodNombre').value = p.nombre || '';
      const selMarca = campo('prodMarca');
      if (p.marca && !Array.from(selMarca.options).some(o => o.value === p.marca)) {
        selMarca.insertBefore(new Option(p.marca, p.marca), selMarca.querySelector('option[value="__nueva__"]'));
      }
      selMarca.value = p.marca || '';
      campo('prodPrecio').value = p.precio || 0;
      campo('prodPrecioOferta').value = (typeof p.precioOferta === 'number' && p.precioOferta > 0) ? p.precioOferta : '';
      campo('prodCategoria').value = p.categoria || 'hidratacion';
      campo('prodImagen').value = p.imagen || '';
      campo('prodDescripcion').value = p.descripcion || '';
      campo('prodBadge').value = p.badge || '';
      campo('prodStock').value = (typeof p.stock === 'number') ? p.stock : 0;
      campo('prodDestacado').checked = p.destacado === true;
      campo('prodCanjeable').checked = p.canjeable !== false;
      campo('prodCostoPuntos').value = p.costoPuntos > 0 ? p.costoPuntos : '';
      campo('prodCosto').value = costoProducto(p.id) || '';
    }
  } else {
    titulo.textContent = 'Nuevo producto';
  }
  document.getElementById('prodModal').classList.add('open');
};
window.editarProducto = window.abrirFormProducto;

// Mostrar campo de texto si elige "+ Nueva marca"
window.checkMarcaNueva = function() {
  const sel = document.getElementById('prodMarca');
  const input = document.getElementById('prodMarcaNueva');
  const nueva = sel.value === '__nueva__';
  input.style.display = nueva ? 'block' : 'none';
  if (nueva) input.focus();
};

window.cerrarFormProducto = function() {
  document.getElementById('prodModal').classList.remove('open');
};

function mensajeForm(msg, html, tipo) {
  msg.innerHTML = html;
  msg.className = tipo === 'ok' ? 'auth-success' : 'auth-error';
  msg.style.display = 'flex';
}

window.guardarFormProducto = async function() {
  const msg = document.getElementById('prodFormMsg');
  const btn = document.getElementById('btnGuardarProd');
  const valor = id => document.getElementById(id).value.trim();

  const nombre = valor('prodNombre');
  let marca = valor('prodMarca');
  if (marca === '__nueva__') marca = valor('prodMarcaNueva');
  const precio = parseInt(valor('prodPrecio')) || 0;
  const ofertaRaw = valor('prodPrecioOferta');
  const precioOferta = ofertaRaw === '' ? 0 : (parseInt(ofertaRaw) || 0);
  const stock = parseInt(valor('prodStock'));
  const stockNum = isNaN(stock) ? 0 : stock;

  if (!nombre || !marca) return mensajeForm(msg, '<i class="ti ti-alert-circle"></i> Nombre y marca son obligatorios.');
  if (precioOferta > 0 && precioOferta >= precio) return mensajeForm(msg, '<i class="ti ti-alert-circle"></i> El precio de oferta debe ser menor al precio normal.');

  btn.disabled = true;
  btn.innerHTML = 'Guardando...';

  // Al editar se conservan estrellas/reviews existentes
  const existente = productoEditandoId ? window.PRODUCTOS.find(p => p.id === productoEditandoId) : null;
  const producto = {
    id: productoEditandoId,
    nombre, marca, precio, precioOferta,
    categoria: valor('prodCategoria'),
    imagen: valor('prodImagen'),
    descripcion: valor('prodDescripcion'),
    badge: valor('prodBadge'),
    destacado: document.getElementById('prodDestacado').checked,
    canjeable: document.getElementById('prodCanjeable').checked,
    costoPuntos: Math.max(0, parseInt(valor('prodCostoPuntos')) || 0),
    stock: stockNum,
    agotado: stockNum <= 0,
    estrellas: existente && typeof existente.estrellas === 'number' ? existente.estrellas : 4.5,
    reviews: existente && typeof existente.reviews === 'number' ? existente.reviews : 15
  };
  if (!productoEditandoId) delete producto.id;   // el id lo genera firebase.js

  const id = await window.guardarProducto(producto);

  btn.disabled = false;
  btn.innerHTML = '<i class="ti ti-device-floppy"></i> Guardar producto';

  if (!id) return mensajeForm(msg, '<i class="ti ti-alert-circle"></i> Error al guardar. Revisa la consola.');

  // Precio de costo: va a la colección privada 'costos' (nunca a 'productos', que es pública)
  const costoRaw = valor('prodCosto');
  const costoNuevo = costoRaw === '' ? 0 : Math.max(0, parseFloat(costoRaw) || 0);
  if (costoNuevo !== costoProducto(id)) {
    const okCosto = await window.adminGuardar('costos', { costo: costoNuevo }, id);
    if (!okCosto) return mensajeForm(msg, '<i class="ti ti-alert-circle"></i> El producto se guardó, pero el precio de costo no. Intenta de nuevo.');
    window.COSTOS[id] = { ...(window.COSTOS[id] || {}), id, costo: costoNuevo };
  }

  mensajeForm(msg, '<i class="ti ti-circle-check"></i> Producto guardado.', 'ok');
  producto.id = id;
  const idx = window.PRODUCTOS.findIndex(p => p.id === id);
  if (idx >= 0) window.PRODUCTOS[idx] = { ...window.PRODUCTOS[idx], ...producto };
  else window.PRODUCTOS.push(producto);
  renderProd();
  setTimeout(cerrarFormProducto, 900);
};

window.confirmarEliminarProducto = async function(productoId) {
  const p = window.PRODUCTOS.find(x => x.id === productoId);
  if (!p) return;
  if (!confirm(`¿Eliminar "${p.nombre}"? Esta acción no se puede deshacer.`)) return;

  const ok = await window.eliminarProducto(productoId);
  if (ok) {
    // splice (no reasignar) para que todas las secciones sigan viendo el mismo array
    window.PRODUCTOS.splice(window.PRODUCTOS.findIndex(x => x.id === productoId), 1);
    renderProd();
    admAviso('Producto eliminado');
  } else {
    alert('Error al eliminar el producto.');
  }
};

// Inversión total = costo × unidades en stock (como "Costo total" en Treinta)
function renderInversion(productos) {
  const costos = window.COSTOS || {};
  let inversion = 0, valorVenta = 0, unidades = 0, sinCosto = 0;
  productos.forEach(p => {
    const stock = typeof p.stock === 'number' && p.stock > 0 ? p.stock : 0;
    unidades += stock;
    if (!stock) return;
    const costo = costos[p.id] ? Number(costos[p.id].costo) || 0 : 0;
    if (!costo) sinCosto++;
    inversion += costo * stock;
    valorVenta += (window.precioFinal ? window.precioFinal(p) : p.precio || 0) * stock;
  });
  document.getElementById('statInversion').textContent = fmtRD(Math.round(inversion * 100) / 100);
  document.getElementById('statUnidades').textContent = unidades.toLocaleString('es-DO');
  document.getElementById('statInversionSub').textContent =
    `A precio de venta: ${fmtRD(valorVenta)} · ganancia posible ${fmtRD(valorVenta - inversion)}` +
    (sinCosto ? ` · ${sinCosto} con stock sin costo registrado` : '');
}

// Precio de costo guardado (colección privada 'costos'); 0 si no tiene
function costoProducto(id) {
  const c = (window.COSTOS || {})[id];
  return c ? Number(c.costo) || 0 : 0;
}

// Ganancia por unidad en el formulario (se actualiza al escribir)
function ayudaGananciaProducto() {
  const caja = document.getElementById('prodGanancia');
  if (!caja) return;
  const costo = parseFloat(document.getElementById('prodCosto').value) || 0;
  const precio = parseInt(document.getElementById('prodPrecio').value) || 0;
  const oferta = parseInt(document.getElementById('prodPrecioOferta').value) || 0;
  const venta = oferta > 0 && oferta < precio ? oferta : precio;
  caja.className = 'prod-ganancia';
  if (!costo) { caja.textContent = 'Pon el precio de costo para calcularla.'; return; }
  if (!venta) { caja.textContent = 'Pon el precio de venta para calcularla.'; return; }
  const ganancia = Math.round((venta - costo) * 100) / 100;
  const margen = Math.round(ganancia / venta * 100);
  const enOferta = venta !== precio ? ' (con la oferta)' : '';
  if (ganancia < 0) {
    caja.classList.add('prod-ganancia-mal');
    caja.innerHTML = `<i class="ti ti-alert-triangle"></i> Pierdes ${fmtRD(-ganancia)} por unidad${enOferta}`;
  } else {
    caja.classList.add('prod-ganancia-ok');
    caja.innerHTML = `<strong>${fmtRD(ganancia)}</strong> por unidad · ${margen}%${enOferta}`;
  }
}
['prodCosto', 'prodPrecio', 'prodPrecioOferta'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', ayudaGananciaProducto);
});

// Texto de ayuda del formulario: cuántos puntos cuesta (se actualiza al escribir)
function ayudaPuntosProducto() {
  const ayuda = document.getElementById('prodPuntosAyuda');
  if (!ayuda) return;
  const canjeable = document.getElementById('prodCanjeable').checked;
  const propio = parseInt(document.getElementById('prodCostoPuntos').value) || 0;
  const precio = parseInt(document.getElementById('prodPrecio').value) || 0;
  const oferta = parseInt(document.getElementById('prodPrecioOferta').value) || 0;
  const precioFinal = oferta > 0 && oferta < precio ? oferta : precio;
  const auto = precioFinal > 0 ? Math.max(1, Math.ceil(precioFinal / (window.VALOR_PUNTO_ADMIN || 50))) : 0;
  document.getElementById('prodCostoPuntos').placeholder = auto ? `Automático: ${auto} puntos` : 'Automático';
  ayuda.textContent = !canjeable ? 'No aparecerá en "Canjear Prettypoints".'
    : `Se canjea por ${(propio || auto) || '—'} puntos${propio ? ' (costo propio)' : ''}.`;
}
['prodCanjeable', 'prodCostoPuntos', 'prodPrecio', 'prodPrecioOferta'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener(id === 'prodCanjeable' ? 'change' : 'input', ayudaPuntosProducto);
});
const _abrirFormProductoBase = window.abrirFormProducto;
window.abrirFormProducto = window.editarProducto = function(id) {
  _abrirFormProductoBase(id);
  ayudaPuntosProducto();
  ayudaGananciaProducto();
  // El valor del punto puede no estar cargado todavía (si no se abrió Prettypoints)
  if (typeof window.cargarValorPunto === 'function' && !window._valorPuntoCargado) {
    window._valorPuntoCargado = true;
    window.cargarValorPunto().then(ayudaPuntosProducto).catch(() => {});
  }
};

