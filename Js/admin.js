// ===========================
// PRETTY ROOM - ADMIN.JS
// ===========================

let suscriptoresData = [];

window.adminAcceso = async function(email) {
  document.getElementById('adminCargando').style.display = 'none';
  document.getElementById('adminPanel').style.display = 'block';
  cargarSuscriptores();
};

window.adminDenegado = function() {
  document.getElementById('adminCargando').style.display = 'none';
  document.getElementById('adminPanel').style.display = 'none';
  document.getElementById('adminDenegado').style.display = 'flex';
};

async function cargarSuscriptores() {
  if (typeof window.obtenerSuscriptores !== 'function') {
    setTimeout(cargarSuscriptores, 300);
    return;
  }
  suscriptoresData = await window.obtenerSuscriptores();
  renderTabla(suscriptoresData);
  renderStats(suscriptoresData);
}

window.recargarSuscriptores = cargarSuscriptores;

function renderStats(lista) {
  document.getElementById('statTotal').textContent = lista.length;
  document.getElementById('statRegistro').textContent = lista.filter(s => s.origen === 'registro').length;
  document.getElementById('statNewsletter').textContent = lista.filter(s => s.origen === 'newsletter').length;
}

function formatearFecha(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('es-DO', { day: '2-digit', month: 'short', year: 'numeric' });
}

function renderTabla(lista) {
  const tbody = document.getElementById('tablaSuscriptores');
  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="tabla-vacia">Aún no hay suscriptores.</td></tr>`;
    return;
  }
  tbody.innerHTML = lista.map(s => `
    <tr>
      <td>${s.email}</td>
      <td>${s.nombre || '-'}</td>
      <td>${s.telefono ? `<a href="https://wa.me/${s.telefono.replace(/\D/g,'')}" target="_blank" class="tel-link"><i class="ti ti-brand-whatsapp"></i> ${s.telefono}</a>` : '-'}</td>
      <td>
        ${s.uid
          ? `<span class="puntos-tag"><i class="ti ti-sparkles"></i> ${s.puntos || 0}</span>
             <button class="btn-ajustar-puntos" onclick="abrirAjustePuntos('${s.uid}','${(s.nombre||s.email).replace(/'/g,"")}',${s.puntos||0})" title="Ajustar puntos"><i class="ti ti-edit"></i></button>`
          : '<span style="color:var(--gray-300);font-size:12px;">N/A</span>'}
      </td>
      <td><span class="origen-tag origen-${s.origen}">${s.origen === 'registro' ? 'Registro' : 'Newsletter'}</span></td>
      <td>${formatearFecha(s.fecha)}</td>
    </tr>
  `).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  const buscar = document.getElementById('tablaBuscar');
  if (buscar) {
    buscar.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase();
      const filtrados = suscriptoresData.filter(s =>
        s.email.toLowerCase().includes(q) || (s.nombre || '').toLowerCase().includes(q)
      );
      renderTabla(filtrados);
    });
  }
});

// --- DESCARGAR CSV PARA BREVO ---
window.descargarCSV = function() {
  if (suscriptoresData.length === 0) {
    alert('No hay suscriptores para exportar.');
    return;
  }
  const filas = [['EMAIL', 'FIRSTNAME', 'SMS']];
  suscriptoresData.forEach(s => {
    filas.push([s.email, s.nombre || '', s.telefono || '']);
  });
  const csv = filas.map(fila =>
    fila.map(celda => `"${String(celda).replace(/"/g, '""')}"`).join(',')
  ).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const fecha = new Date().toISOString().split('T')[0];
  link.download = `pretty-room-suscriptores-${fecha}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// ===========================
// PESTAÑAS DEL PANEL
// ===========================
window.adminCambiarTab = function(tab) {
  document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`.admin-tab-btn[data-tab="${tab}"]`).classList.add('active');
  document.querySelectorAll('.admin-tab-content').forEach(c => c.style.display = 'none');
  document.getElementById('tab-' + tab).style.display = '';

  if (tab === 'productos' && !window._prodInicializado) {
    window._prodInicializado = true;
    inicializarPanelProductos();
  }
};

// ===========================
// PANEL DE PRODUCTOS
// ===========================
let filtroProd = { marca: 'todos', categoria: 'todos', estado: 'todos', buscar: '' };
let productoEditandoId = null;

async function inicializarPanelProductos() {
  if (!window.PRODUCTOS) {
    setTimeout(inicializarPanelProductos, 200);
    return;
  }

  // Cargar imágenes viejas (de la colección anterior)
  if (typeof window.obtenerImagenesViejas === 'function') {
    try {
      const mapaImg = await window.obtenerImagenesViejas();
      window.PRODUCTOS.forEach(p => {
        if (mapaImg[p.id] && !p.imagen) p.imagen = mapaImg[p.id];
      });
    } catch (e) { console.error(e); }
  }

  // Cargar productos de Firebase. Igual que en catalogo.js, FIRESTORE MANDA:
  // el panel tiene que mostrar exactamente lo que hay en la base, para que un
  // producto borrado no siga apareciendo acá.
  if (typeof window.obtenerProductos === 'function') {
    const fb = await window.obtenerProductos();
    if (fb.length > 0) {
      const semillaPorId = {};
      window.PRODUCTOS.forEach(p => { semillaPorId[p.id] = p; });

      const fusionados = fb.map(f => {
        const semilla = semillaPorId[f.id];
        if (!semilla) return { ...f };
        const combinado = { ...semilla, ...f };
        if (!combinado.imagen && semilla.imagen) combinado.imagen = semilla.imagen;
        return combinado;
      });

      // Reemplazar el contenido sin cambiar la referencia del array
      window.PRODUCTOS.length = 0;
      fusionados.forEach(p => window.PRODUCTOS.push(p));
    }
  }

  // Aplicar lógica de stock: si stock <= 0 → agotado
  window.PRODUCTOS.forEach(p => {
    if (typeof p.stock === 'number') {
      p.agotado = p.stock <= 0;
    }
  });

  // Llenar dropdowns de marcas
  const marcas = [...new Set(window.PRODUCTOS.map(p => p.marca))].sort();
  const select = document.getElementById('filtroProdMarca');
  const selectForm = document.getElementById('prodMarca');
  marcas.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m;
    select.appendChild(opt);
  });
  // El select del formulario: marcas entre "Selecciona" y "+ Nueva marca"
  if (selectForm) {
    const optNueva = selectForm.querySelector('option[value="__nueva__"]');
    marcas.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      selectForm.insertBefore(opt, optNueva);
    });
  }

  // Conectar filtros
  select.addEventListener('change', e => { filtroProd.marca = e.target.value; renderProd(); });
  document.getElementById('filtroProdCategoria').addEventListener('change', e => { filtroProd.categoria = e.target.value; renderProd(); });
  document.getElementById('filtroProdEstado').addEventListener('change', e => { filtroProd.estado = e.target.value; renderProd(); });
  document.getElementById('filtroProdBuscar').addEventListener('input', e => { filtroProd.buscar = e.target.value.toLowerCase(); renderProd(); });

  renderProd();
}

// Detecta si a un producto le falta información
function esProductoIncompleto(p) {
  return faltantes(p).length > 0;
}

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

function faltantesTexto(p) {
  const f = faltantes(p);
  return f.length ? 'Falta: ' + f.join(', ') : '';
}

function renderProd() {
  const grid = document.getElementById('prodGrid');
  const productos = window.PRODUCTOS || [];

  const total = productos.length;
  const agotados = productos.filter(p => p.agotado).length;
  const casiAgotados = productos.filter(p => !p.agotado && typeof p.stock === 'number' && p.stock > 0 && p.stock <= 1).length;
  document.getElementById('statProdTotal').textContent = total;
  document.getElementById('statProdCasi').textContent = casiAgotados;
  document.getElementById('statProdAgotados').textContent = agotados;

  let lista = productos;
  if (filtroProd.marca !== 'todos') lista = lista.filter(p => p.marca === filtroProd.marca);
  if (filtroProd.categoria !== 'todos') lista = lista.filter(p => p.categoria === filtroProd.categoria);
  if (filtroProd.estado === 'disponible') lista = lista.filter(p => !p.agotado);
  if (filtroProd.estado === 'agotado') lista = lista.filter(p => p.agotado);
  if (filtroProd.estado === 'casi') lista = lista.filter(p => !p.agotado && typeof p.stock === 'number' && p.stock > 0 && p.stock <= 1);
  if (filtroProd.estado === 'incompleto') lista = lista.filter(esProductoIncompleto);
  if (filtroProd.buscar) lista = lista.filter(p =>
    p.nombre.toLowerCase().includes(filtroProd.buscar) ||
    p.marca.toLowerCase().includes(filtroProd.buscar)
  );

  if (lista.length === 0) {
    grid.innerHTML = '<p style="padding:24px;color:var(--gray-400);text-align:center;">No hay productos con esos filtros.</p>';
    return;
  }

  grid.innerHTML = lista.map(p => {
    const tieneStock = typeof p.stock === 'number';
    const casiAgotado = !p.agotado && tieneStock && p.stock > 0 && p.stock <= 1;
    const incompleto = esProductoIncompleto(p);
    let alertaStock = '';
    if (p.agotado) {
      alertaStock = '<span class="stock-tag stock-agotado">AGOTADO</span>';
    } else if (casiAgotado) {
      alertaStock = `<span class="stock-tag stock-casi">¡ÚLTIMO!</span>`;
    } else if (tieneStock) {
      alertaStock = `<span class="stock-tag stock-ok">Stock: ${p.stock}</span>`;
    }
    const incompletoTag = incompleto ? `<span class="stock-tag stock-incompleto" title="${faltantesTexto(p)}">⚠ Incompleto</span>` : '';

    return `
    <div class="img-card ${p.agotado ? 'card-agotada-admin' : ''} ${incompleto ? 'card-incompleta' : ''}" data-id="${p.id}">
      <div class="img-card-preview">
        ${p.imagen
          ? `<img src="${p.imagen}" alt="${p.nombre}" />`
          : `<div class="img-card-vacio"><i class="ti ti-photo-off"></i><span>Sin imagen</span></div>`}
      </div>
      <div class="img-card-info">
        <span class="img-card-marca">${p.marca || '—'}</span>
        <h4>${p.nombre || '(sin nombre)'}</h4>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:4px 0 10px;">
          <p style="font-size:13px;color:var(--pink-600);font-weight:600;margin:0;">
            ${p.agotado ? 'No disponible' : 'RD$' + (p.precio || 0).toLocaleString('es-DO')}
          </p>
          ${alertaStock}
          ${incompletoTag}
        </div>
        <div class="prod-card-actions">
          <button class="btn-prod-edit" onclick="editarProducto('${p.id}')">
            <i class="ti ti-edit"></i> Editar
          </button>
          <button class="btn-prod-del" onclick="confirmarEliminarProducto('${p.id}')">
            <i class="ti ti-trash"></i>
          </button>
        </div>
      </div>
    </div>
  `;
  }).join('');
}

// --- FORMULARIO ---
window.abrirFormProducto = function(productoId) {
  productoEditandoId = productoId || null;
  const modal = document.getElementById('prodModal');
  const titulo = document.getElementById('prodModalTitulo');

  // Limpiar form
  document.getElementById('prodNombre').value = '';
  document.getElementById('prodMarca').value = '';
  document.getElementById('prodMarcaNueva').value = '';
  document.getElementById('prodMarcaNueva').style.display = 'none';
  document.getElementById('prodPrecio').value = '';
  document.getElementById('prodPrecioOferta').value = '';
  document.getElementById('prodCategoria').value = 'hidratacion';
  document.getElementById('prodImagen').value = '';
  document.getElementById('prodDescripcion').value = '';
  document.getElementById('prodBadge').value = '';
  document.getElementById('prodStock').value = '0';
  document.getElementById('prodFormMsg').style.display = 'none';

  if (productoId) {
    titulo.textContent = 'Editar producto';
    const p = window.PRODUCTOS.find(x => x.id === productoId);
    if (p) {
      document.getElementById('prodNombre').value = p.nombre || '';
      // Seleccionar la marca en el dropdown (si existe como opción)
      const selMarca = document.getElementById('prodMarca');
      const existe = Array.from(selMarca.options).some(o => o.value === p.marca);
      if (existe) {
        selMarca.value = p.marca;
      } else if (p.marca) {
        // Agregar la opción si no estaba
        const opt = document.createElement('option');
        opt.value = p.marca;
        opt.textContent = p.marca;
        selMarca.insertBefore(opt, selMarca.querySelector('option[value="__nueva__"]'));
        selMarca.value = p.marca;
      }
      document.getElementById('prodPrecio').value = p.precio || 0;
      document.getElementById('prodPrecioOferta').value =
        (typeof p.precioOferta === 'number' && p.precioOferta > 0) ? p.precioOferta : '';
      document.getElementById('prodCategoria').value = p.categoria || 'hidratacion';
      document.getElementById('prodImagen').value = p.imagen || '';
      document.getElementById('prodDescripcion').value = p.descripcion || '';
      document.getElementById('prodBadge').value = p.badge || '';
      document.getElementById('prodStock').value = (typeof p.stock === 'number') ? p.stock : 0;
    }
  } else {
    titulo.textContent = 'Nuevo producto';
  }

  modal.classList.add('open');
};

// Mostrar campo de texto si elige "+ Nueva marca"
window.checkMarcaNueva = function() {
  const sel = document.getElementById('prodMarca');
  const input = document.getElementById('prodMarcaNueva');
  if (sel.value === '__nueva__') {
    input.style.display = 'block';
    input.focus();
  } else {
    input.style.display = 'none';
  }
};

window.cerrarFormProducto = function() {
  document.getElementById('prodModal').classList.remove('open');
};

window.editarProducto = function(productoId) {
  abrirFormProducto(productoId);
};

window.guardarFormProducto = async function() {
  const msg = document.getElementById('prodFormMsg');
  const btn = document.getElementById('btnGuardarProd');

  const nombre = document.getElementById('prodNombre').value.trim();
  let marca = document.getElementById('prodMarca').value.trim();
  if (marca === '__nueva__') {
    marca = document.getElementById('prodMarcaNueva').value.trim();
  }
  const precio = parseInt(document.getElementById('prodPrecio').value) || 0;
  const ofertaRaw = document.getElementById('prodPrecioOferta').value.trim();
  const precioOferta = ofertaRaw === '' ? 0 : (parseInt(ofertaRaw) || 0);
  const categoria = document.getElementById('prodCategoria').value;
  const imagen = document.getElementById('prodImagen').value.trim();
  const descripcion = document.getElementById('prodDescripcion').value.trim();
  const badge = document.getElementById('prodBadge').value;
  const stock = parseInt(document.getElementById('prodStock').value);
  const stockNum = isNaN(stock) ? 0 : stock;
  const agotado = stockNum <= 0;

  if (!nombre || !marca) {
    msg.innerHTML = '<i class="ti ti-alert-circle"></i> Nombre y marca son obligatorios.';
    msg.className = 'auth-error';
    msg.style.display = 'flex';
    return;
  }

  if (precioOferta > 0 && precioOferta >= precio) {
    msg.innerHTML = '<i class="ti ti-alert-circle"></i> El precio de oferta debe ser menor al precio normal.';
    msg.className = 'auth-error';
    msg.style.display = 'flex';
    return;
  }

  btn.disabled = true;
  btn.innerHTML = 'Guardando...';

  // Si es una edición, conservar estrellas/reviews existentes en vez de
  // pisarlos con el default (antes se perdían al editar un producto).
  const existente = productoEditandoId ? window.PRODUCTOS.find(p => p.id === productoEditandoId) : null;
  const estrellas = existente && typeof existente.estrellas === 'number' ? existente.estrellas : 4.5;
  const reviews = existente && typeof existente.reviews === 'number' ? existente.reviews : 15;

  const producto = {
    id: productoEditandoId,
    nombre, marca, precio, precioOferta, categoria, imagen, descripcion, badge,
    stock: stockNum,
    agotado,
    estrellas,
    reviews
  };

  // Si es nuevo, no enviar id (lo genera firebase.js)
  if (!productoEditandoId) delete producto.id;

  const id = await window.guardarProducto(producto);

  btn.disabled = false;
  btn.innerHTML = '<i class="ti ti-device-floppy"></i> Guardar producto';

  if (id) {
    msg.innerHTML = '<i class="ti ti-circle-check"></i> Producto guardado.';
    msg.className = 'auth-success';
    msg.style.display = 'flex';

    // Actualizar en memoria
    producto.id = id;
    const idx = window.PRODUCTOS.findIndex(p => p.id === id);
    if (idx >= 0) {
      window.PRODUCTOS[idx] = { ...window.PRODUCTOS[idx], ...producto };
    } else {
      window.PRODUCTOS.push(producto);
    }

    renderProd();
    setTimeout(() => {
      cerrarFormProducto();
    }, 1000);
  } else {
    msg.innerHTML = '<i class="ti ti-alert-circle"></i> Error al guardar. Revisa la consola.';
    msg.className = 'auth-error';
    msg.style.display = 'flex';
  }
};

window.confirmarEliminarProducto = async function(productoId) {
  const p = window.PRODUCTOS.find(x => x.id === productoId);
  if (!p) return;
  if (!confirm(`¿Eliminar "${p.nombre}"? Esta acción no se puede deshacer.`)) return;

  const ok = await window.eliminarProducto(productoId);
  if (ok) {
    // Quitar de memoria
    window.PRODUCTOS = window.PRODUCTOS.filter(x => x.id !== productoId);
    renderProd();
  } else {
    alert('Error al eliminar el producto.');
  }
};

// ===========================
// PANEL DE PEDIDOS (ADMIN)
// ===========================
let pedidosAdminData = [];
let filtroPed = { estado: 'todos', buscar: '' };

const ESTADOS_ADMIN = {
  pendiente:  { label: "Pendiente",  color: "#f59e0b", bg: "#fff7ed", icono: "ti-clock" },
  confirmado: { label: "Confirmado", color: "#3b82f6", bg: "#eff6ff", icono: "ti-check" },
  enviado:    { label: "En camino",  color: "#8b5cf6", bg: "#f5f3ff", icono: "ti-truck" },
  entregado:  { label: "Entregado",  color: "#15803d", bg: "#f0fdf4", icono: "ti-circle-check" },
  cancelado:  { label: "Cancelado",  color: "#dc2626", bg: "#fff0f0", icono: "ti-x" }
};

function fmtPed(n) { return "RD$" + n.toLocaleString("es-DO"); }

function formatearFechaAdmin(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('es-DO', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

async function inicializarPanelPedidos() {
  await cargarPedidosAdmin();

  document.getElementById('filtroPedEstado').addEventListener('change', e => {
    filtroPed.estado = e.target.value; renderPedidosAdmin();
  });
  document.getElementById('filtroPedBuscar').addEventListener('input', e => {
    filtroPed.buscar = e.target.value.toLowerCase(); renderPedidosAdmin();
  });
}

async function cargarPedidosAdmin() {
  if (typeof window.obtenerTodosPedidos !== 'function') {
    setTimeout(cargarPedidosAdmin, 300);
    return;
  }
  pedidosAdminData = await window.obtenerTodosPedidos();
  renderPedidosAdmin();
}

window.recargarPedidosAdmin = cargarPedidosAdmin;

function renderPedidosAdmin() {
  const cont = document.getElementById('pedidosAdminLista');

  // Stats
  document.getElementById('statPedTotal').textContent = pedidosAdminData.length;
  document.getElementById('statPedPendientes').textContent = pedidosAdminData.filter(p => p.estado === 'pendiente').length;
  document.getElementById('statPedEntregados').textContent = pedidosAdminData.filter(p => p.estado === 'entregado').length;

  // Filtrar
  let lista = pedidosAdminData;
  if (filtroPed.estado !== 'todos') lista = lista.filter(p => p.estado === filtroPed.estado);
  if (filtroPed.buscar) lista = lista.filter(p =>
    (p.id || '').toLowerCase().includes(filtroPed.buscar) ||
    (p.email || '').toLowerCase().includes(filtroPed.buscar)
  );

  if (lista.length === 0) {
    cont.innerHTML = '<p style="padding:24px;color:var(--gray-400);text-align:center;">No hay pedidos con esos filtros.</p>';
    return;
  }

  cont.innerHTML = lista.map(p => {
    const est = ESTADOS_ADMIN[p.estado] || ESTADOS_ADMIN.pendiente;
    const totalItems = p.productos.reduce((s, x) => s + x.cantidad, 0);
    const primerProd = p.productos[0];
    return `
      <div class="ped-admin-card-compact" data-id="${p.id}">
        <div class="ped-admin-row">
          <div class="ped-admin-col-id">
            <span class="ped-admin-id">${p.id}</span>
            <span class="ped-admin-fecha">${formatearFechaAdmin(p.fecha)}</span>
          </div>
          <div class="ped-admin-col-cliente">
            <i class="ti ti-user"></i>
            <span>${p.email || '-'}</span>
          </div>
          <div class="ped-admin-col-resumen">
            <i class="ti ti-package"></i>
            <span>${totalItems} ${totalItems === 1 ? 'producto' : 'productos'}</span>
          </div>
          <div class="ped-admin-col-total">${fmtPed(p.total)}</div>
          <span class="pedido-estado ped-admin-estado" style="background:${est.bg};color:${est.color};">
            <i class="ti ${est.icono}"></i> ${est.label}
          </span>
          <div class="ped-admin-col-acciones">
            <button class="btn-ped-toggle" onclick="togglePedidoDetalle('${p.id}')" title="Ver detalle">
              <i class="ti ti-chevron-down"></i>
            </button>
            <select class="select-admin select-estado" onchange="cambiarEstadoAdmin('${p.id}','${p.uid || ''}',this.value)">
              <option value="pendiente"  ${p.estado==='pendiente'?'selected':''}>Pendiente</option>
              <option value="confirmado" ${p.estado==='confirmado'?'selected':''}>Confirmado</option>
              <option value="enviado"    ${p.estado==='enviado'?'selected':''}>En camino</option>
              <option value="entregado"  ${p.estado==='entregado'?'selected':''}>Entregado</option>
              <option value="cancelado"  ${p.estado==='cancelado'?'selected':''}>Cancelado</option>
            </select>
            ${p.email ? `<a class="btn-ped-ws-small" href="https://wa.me/18096305624?text=${encodeURIComponent('Hola, sobre tu pedido ' + p.id + '...')}" target="_blank" title="WhatsApp"><i class="ti ti-brand-whatsapp"></i></a>` : ''}
            <button class="btn-ped-del" onclick="eliminarPedidoAdmin('${p.id}','${p.uid || ''}')" title="Eliminar">
              <i class="ti ti-trash"></i>
            </button>
          </div>
        </div>

        <div class="ped-admin-detalle" id="ped-detalle-${p.id}" style="display:none;">
          ${p.productos.map(pr => `
            <div class="ped-admin-prod">
              <div class="pedido-prod-img">
                ${pr.imagen ? `<img src="${pr.imagen}" alt="${pr.nombre}"/>` : `<i class="ti ti-photo"></i>`}
              </div>
              <div class="pedido-prod-info">
                <span class="pedido-prod-marca">${pr.marca}</span>
                <span class="pedido-prod-nombre">${pr.nombre}</span>
                <span class="pedido-prod-cant">x${pr.cantidad}</span>
              </div>
              <span class="pedido-prod-precio">${fmtPed(pr.precio * pr.cantidad)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
}

window.togglePedidoDetalle = function(pedidoId) {
  const det = document.getElementById('ped-detalle-' + pedidoId);
  const btn = document.querySelector(`.ped-admin-card-compact[data-id="${pedidoId}"] .btn-ped-toggle i`);
  if (!det) return;
  if (det.style.display === 'none') {
    det.style.display = 'block';
    if (btn) btn.className = 'ti ti-chevron-up';
  } else {
    det.style.display = 'none';
    if (btn) btn.className = 'ti ti-chevron-down';
  }
};

window.eliminarPedidoAdmin = async function(pedidoId, uid) {
  if (!confirm(`¿Eliminar el pedido ${pedidoId}?\n\nEsta acción no se puede deshacer.`)) return;
  if (typeof window.adminEliminarPedido !== 'function') return;
  const ok = await window.adminEliminarPedido(pedidoId, uid);
  if (ok) {
    pedidosAdminData = pedidosAdminData.filter(x => x.id !== pedidoId);
    renderPedidosAdmin();
  } else {
    alert('Error al eliminar el pedido.');
  }
};

window.cambiarEstadoAdmin = async function(pedidoId, uid, nuevoEstado) {
  if (typeof window.adminActualizarEstadoPedido !== 'function') return;
  const ok = await window.adminActualizarEstadoPedido(pedidoId, uid, nuevoEstado);
  if (ok) {
    const p = pedidosAdminData.find(x => x.id === pedidoId);
    if (p) p.estado = nuevoEstado;
    renderPedidosAdmin();
  } else {
    alert('Error al cambiar el estado.');
  }
};

// Conectar la pestaña: ampliar adminCambiarTab existente
const _origCambiarTab = window.adminCambiarTab;
window.adminCambiarTab = function(tab) {
  _origCambiarTab(tab);
  if (tab === 'pedidos' && !window._pedInicializado) {
    window._pedInicializado = true;
    inicializarPanelPedidos();
  }
};

// ===========================
// AJUSTE DE PUNTOS (ADMIN)
// ===========================
let puntosUid = null;
let puntosSaldo = 0;

window.abrirAjustePuntos = function(uid, nombre, saldoActual) {
  puntosUid = uid;
  puntosSaldo = saldoActual || 0;
  document.getElementById('puntosUsuarioNombre').textContent = nombre;
  document.getElementById('puntosSaldoActual').textContent = puntosSaldo;
  document.getElementById('puntosOperacion').value = 'sumar';
  document.getElementById('puntosCantidad').value = '';
  document.getElementById('puntosMotivo').value = '';
  document.getElementById('puntosMsg').style.display = 'none';
  document.getElementById('puntosModal').classList.add('open');
};

window.cerrarAjustePuntos = function() {
  document.getElementById('puntosModal').classList.remove('open');
};

window.guardarAjustePuntos = async function() {
  const msg = document.getElementById('puntosMsg');
  const btn = document.getElementById('btnGuardarPuntos');
  const operacion = document.getElementById('puntosOperacion').value;
  const cantidad = parseInt(document.getElementById('puntosCantidad').value);
  const motivo = document.getElementById('puntosMotivo').value.trim() || 'Ajuste manual';

  if (isNaN(cantidad) || cantidad < 0) {
    msg.innerHTML = '<i class="ti ti-alert-circle"></i> Ingresa una cantidad válida.';
    msg.className = 'auth-error';
    msg.style.display = 'flex';
    return;
  }

  // Calcular el delta según la operación
  let delta = 0;
  if (operacion === 'sumar') delta = cantidad;
  else if (operacion === 'restar') delta = -cantidad;
  else if (operacion === 'establecer') delta = cantidad - puntosSaldo;

  btn.disabled = true;
  btn.innerHTML = 'Guardando...';

  const nuevo = await window.adminAjustarPuntos(puntosUid, delta, motivo);

  btn.disabled = false;
  btn.innerHTML = '<i class="ti ti-device-floppy"></i> Guardar';

  if (nuevo !== null) {
    msg.innerHTML = `<i class="ti ti-circle-check"></i> Nuevo saldo: ${nuevo} puntos`;
    msg.className = 'auth-success';
    msg.style.display = 'flex';
    // Actualizar en memoria
    const s = suscriptoresData.find(x => x.uid === puntosUid);
    if (s) s.puntos = nuevo;
    renderTabla(suscriptoresData);
    setTimeout(cerrarAjustePuntos, 1200);
  } else {
    msg.innerHTML = '<i class="ti ti-alert-circle"></i> Error al ajustar puntos.';
    msg.className = 'auth-error';
    msg.style.display = 'flex';
  }
};

// ===========================
// PRODUCTOS CANJEABLES (ADMIN)
// ===========================
let canjeablesData = [];
let canjeEditandoId = null;

const _origCambiarTab2 = window.adminCambiarTab;
window.adminCambiarTab = function(tab) {
  _origCambiarTab2(tab);
  if (tab === 'canjeables' && !window._canjeablesInit) {
    window._canjeablesInit = true;
    inicializarCanjeables();
  }
};

async function inicializarCanjeables() {
  // Llenar dropdown de productos del catálogo
  if (window.PRODUCTOS) {
    const sel = document.getElementById('canjeableProducto');
    const ordenados = [...window.PRODUCTOS].sort((a,b) => a.marca.localeCompare(b.marca));
    ordenados.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.marca} - ${p.nombre}`;
      sel.appendChild(opt);
    });
  }
  await cargarCanjeables();
  await cargarCanjes();
}

async function cargarCanjeables() {
  if (typeof window.obtenerCanjeables !== 'function') { setTimeout(cargarCanjeables, 300); return; }
  canjeablesData = await window.obtenerCanjeables();
  renderCanjeables();
}

function renderCanjeables() {
  const grid = document.getElementById('canjeablesGrid');
  if (canjeablesData.length === 0) {
    grid.innerHTML = '<p style="padding:24px;color:var(--gray-400);text-align:center;">Aún no hay productos canjeables. Crea el primero.</p>';
    return;
  }
  grid.innerHTML = canjeablesData.map(c => `
    <div class="img-card" data-id="${c.id}">
      <div class="img-card-preview">
        ${c.imagen ? `<img src="${c.imagen}" alt="${c.nombre}"/>` : `<div class="img-card-vacio"><i class="ti ti-gift"></i><span>Regalo</span></div>`}
      </div>
      <div class="img-card-info">
        <span class="img-card-marca">${c.tipo === 'regalo' ? 'REGALO EXCLUSIVO' : 'DEL CATÁLOGO'}</span>
        <h4>${c.nombre}</h4>
        <p style="margin:4px 0 10px;"><span class="puntos-tag"><i class="ti ti-sparkles"></i> ${c.costo} puntos</span></p>
        <div class="prod-card-actions">
          <button class="btn-prod-edit" onclick="editarCanjeable('${c.id}')"><i class="ti ti-edit"></i> Editar</button>
          <button class="btn-prod-del" onclick="eliminarCanjeableAdmin('${c.id}')"><i class="ti ti-trash"></i></button>
        </div>
      </div>
    </div>
  `).join('');
}

window.checkTipoCanjeable = function() {
  const tipo = document.getElementById('canjeableTipo').value;
  document.getElementById('grupoProductoCatalogo').style.display = tipo === 'catalogo' ? 'flex' : 'none';
  document.getElementById('grupoRegalo').style.display = tipo === 'regalo' ? 'block' : 'none';
};

window.abrirFormCanjeable = function(id) {
  canjeEditandoId = id || null;
  document.getElementById('canjeableTitulo').textContent = id ? 'Editar canjeable' : 'Nuevo canjeable';
  document.getElementById('canjeableTipo').value = 'catalogo';
  document.getElementById('canjeableProducto').value = '';
  document.getElementById('canjeableNombre').value = '';
  document.getElementById('canjeableImagen').value = '';
  document.getElementById('canjeableCosto').value = '';
  document.getElementById('canjeableMsg').style.display = 'none';
  checkTipoCanjeable();

  if (id) {
    const c = canjeablesData.find(x => x.id === id);
    if (c) {
      document.getElementById('canjeableTipo').value = c.tipo;
      document.getElementById('canjeableCosto').value = c.costo;
      if (c.tipo === 'catalogo') {
        document.getElementById('canjeableProducto').value = c.productoId || '';
      } else {
        document.getElementById('canjeableNombre').value = c.nombre || '';
        document.getElementById('canjeableImagen').value = c.imagen || '';
      }
      checkTipoCanjeable();
    }
  }
  document.getElementById('canjeableModal').classList.add('open');
};

window.cerrarFormCanjeable = function() {
  document.getElementById('canjeableModal').classList.remove('open');
};

window.editarCanjeable = function(id) { abrirFormCanjeable(id); };

window.guardarFormCanjeable = async function() {
  const msg = document.getElementById('canjeableMsg');
  const btn = document.getElementById('btnGuardarCanjeable');
  const tipo = document.getElementById('canjeableTipo').value;
  const costo = parseInt(document.getElementById('canjeableCosto').value);

  if (isNaN(costo) || costo < 1) {
    msg.innerHTML = '<i class="ti ti-alert-circle"></i> Ingresa un costo válido en puntos.';
    msg.className = 'auth-error'; msg.style.display = 'flex'; return;
  }

  let item = { id: canjeEditandoId, tipo, costo };

  if (tipo === 'catalogo') {
    const pid = document.getElementById('canjeableProducto').value;
    if (!pid) { msg.innerHTML = '<i class="ti ti-alert-circle"></i> Selecciona un producto.'; msg.className = 'auth-error'; msg.style.display = 'flex'; return; }
    const p = window.PRODUCTOS.find(x => x.id === pid);
    item.productoId = pid;
    item.nombre = p ? `${p.marca} - ${p.nombre}` : pid;
    item.imagen = p ? (p.imagen || '') : '';
  } else {
    const nombre = document.getElementById('canjeableNombre').value.trim();
    if (!nombre) { msg.innerHTML = '<i class="ti ti-alert-circle"></i> Escribe el nombre del regalo.'; msg.className = 'auth-error'; msg.style.display = 'flex'; return; }
    item.nombre = nombre;
    item.imagen = document.getElementById('canjeableImagen').value.trim();
  }

  if (!canjeEditandoId) delete item.id;

  btn.disabled = true; btn.innerHTML = 'Guardando...';
  const id = await window.guardarCanjeable(item);
  btn.disabled = false; btn.innerHTML = '<i class="ti ti-device-floppy"></i> Guardar';

  if (id) {
    item.id = id;
    const idx = canjeablesData.findIndex(x => x.id === id);
    if (idx >= 0) canjeablesData[idx] = item; else canjeablesData.push(item);
    renderCanjeables();
    cerrarFormCanjeable();
  } else {
    msg.innerHTML = '<i class="ti ti-alert-circle"></i> Error al guardar.';
    msg.className = 'auth-error'; msg.style.display = 'flex';
  }
};

window.eliminarCanjeableAdmin = async function(id) {
  const c = canjeablesData.find(x => x.id === id);
  if (!c || !confirm(`¿Eliminar "${c.nombre}" de los canjeables?`)) return;
  const ok = await window.eliminarCanjeable(id);
  if (ok) { canjeablesData = canjeablesData.filter(x => x.id !== id); renderCanjeables(); }
};

// --- CANJES SOLICITADOS ---
async function cargarCanjes() {
  if (typeof window.obtenerTodosCanjes !== 'function') return;
  const canjes = await window.obtenerTodosCanjes();
  const cont = document.getElementById('canjesLista');
  if (canjes.length === 0) {
    cont.innerHTML = '<p style="padding:24px;color:var(--gray-400);text-align:center;">Aún no hay canjes solicitados.</p>';
    return;
  }
  cont.innerHTML = canjes.map(c => {
    const est = ESTADOS_ADMIN[c.estado] || ESTADOS_ADMIN.pendiente;
    return `
      <div class="ped-admin-card-compact">
        <div class="ped-admin-row" style="grid-template-columns: 1fr 1.5fr 130px 130px auto;">
          <div class="ped-admin-col-id">
            <span class="ped-admin-id">${c.id}</span>
            <span class="ped-admin-fecha">${formatearFechaAdmin(c.fecha)}</span>
          </div>
          <div class="ped-admin-col-cliente"><i class="ti ti-user"></i><span>${c.email}</span></div>
          <div><span class="puntos-tag"><i class="ti ti-sparkles"></i> ${c.costoPuntos}</span></div>
          <span class="pedido-estado" style="background:${est.bg};color:${est.color};"><i class="ti ${est.icono}"></i> ${est.label}</span>
          <div class="ped-admin-col-acciones">
            <select class="select-admin select-estado" onchange="cambiarEstadoCanje('${c.id}','${c.uid||''}',this.value)">
              <option value="pendiente" ${c.estado==='pendiente'?'selected':''}>Pendiente</option>
              <option value="entregado" ${c.estado==='entregado'?'selected':''}>Entregado</option>
              <option value="cancelado" ${c.estado==='cancelado'?'selected':''}>Cancelado</option>
            </select>
            ${c.email ? `<a class="btn-ped-ws-small" href="https://wa.me/18096305624?text=${encodeURIComponent('Hola, sobre tu canje '+c.id+': '+c.producto)}" target="_blank"><i class="ti ti-brand-whatsapp"></i></a>` : ''}
          </div>
        </div>
        <div style="padding:6px 14px 12px;font-size:13px;color:var(--gray-600);">Producto: <strong>${c.producto}</strong></div>
      </div>
    `;
  }).join('');
}

window.cambiarEstadoCanje = async function(canjeId, uid, estado) {
  if (typeof window.actualizarEstadoCanje === 'function') {
    await window.actualizarEstadoCanje(canjeId, uid, estado);
    cargarCanjes();
  }
};