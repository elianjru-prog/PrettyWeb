// ===========================
// PRETTY ROOM - ADMIN: PEDIDOS WEB
// ===========================
let pedidosAdminData = [];
let filtroPed = { estado: 'todos', buscar: '' };

const ESTADOS_ADMIN = {
  pendiente:  { label: "Pendiente",  color: "#b45309", bg: "#fff7ed", icono: "ti-clock" },
  confirmado: { label: "Confirmado", color: "#1d4ed8", bg: "#eff6ff", icono: "ti-check" },
  enviado:    { label: "En camino",  color: "#6d28d9", bg: "#f5f3ff", icono: "ti-truck" },
  entregado:  { label: "Entregado",  color: "#15803d", bg: "#f0fdf4", icono: "ti-circle-check" },
  cancelado:  { label: "Cancelado",  color: "#b91c1c", bg: "#fff0f0", icono: "ti-x" }
};
window.ESTADOS_ADMIN = ESTADOS_ADMIN;

// Los pedidos se comparten con Inicio (contador y últimos pedidos)
let _pedidosListos = null;
window.cargarPedidosAdminDatos = function(forzar) {
  if (_pedidosListos && !forzar) return _pedidosListos;
  _pedidosListos = (async () => {
    const obtener = await esperarFuncion('obtenerTodosPedidos');
    pedidosAdminData = await obtener();
    actualizarBadgePedidos();
    return pedidosAdminData;
  })();
  return _pedidosListos;
};

function actualizarBadgePedidos() {
  const n = pedidosAdminData.filter(p => p.estado === 'pendiente').length;
  const badge = document.getElementById('navBadgePedidos');
  if (!badge) return;
  badge.textContent = n;
  badge.hidden = n === 0;
}

async function cargarPedidosAdmin() {
  await cargarPedidosAdminDatos(true);
  renderPedidosAdmin();
}
window.recargarPedidosAdmin = cargarPedidosAdmin;

registrarVista('pedidos', {
  titulo: 'Pedidos web',
  init() {
    document.getElementById('filtroPedEstado').addEventListener('change', e => {
      filtroPed.estado = e.target.value; renderPedidosAdmin();
    });
    document.getElementById('filtroPedBuscar').addEventListener('input', e => {
      filtroPed.buscar = e.target.value.toLowerCase(); renderPedidosAdmin();
    });
  },
  async mostrar() {
    // Los precios de la tienda sirven para avisar si un pedido trae otro total
    await Promise.all([cargarPedidosAdminDatos(), cargarProductosAdmin().catch(() => {})]);
    renderPedidosAdmin();
  }
});

// Total con los precios ACTUALES de la tienda: si el pedido trae otro total
// (precio cambiado o pedido alterado), se avisa. Los puntos se dan con el menor.
function totalSegunTiendaLocal(p) {
  const lista = window.PRODUCTOS || [];
  if (!lista.length) return null;
  return (p.productos || []).reduce((s, it) => {
    const prod = lista.find(x => x.id === it.id);
    const precio = prod ? window.precioFinal(prod) : numSeguro(it.precio);
    return s + precio * numSeguro(it.cantidad);
  }, 0);
}

function renderPedidosAdmin() {
  const cont = document.getElementById('pedidosAdminLista');

  document.getElementById('statPedTotal').textContent = pedidosAdminData.length;
  document.getElementById('statPedPendientes').textContent = pedidosAdminData.filter(p => p.estado === 'pendiente').length;
  document.getElementById('statPedEntregados').textContent = pedidosAdminData.filter(p => p.estado === 'entregado').length;

  let lista = pedidosAdminData;
  if (filtroPed.estado !== 'todos') lista = lista.filter(p => p.estado === filtroPed.estado);
  if (filtroPed.buscar) lista = lista.filter(p =>
    (p.id || '').toLowerCase().includes(filtroPed.buscar) ||
    (p.email || '').toLowerCase().includes(filtroPed.buscar)
  );

  if (lista.length === 0) {
    cont.innerHTML = `<div class="adm-vacio"><i class="ti ti-truck-delivery"></i><p>${pedidosAdminData.length ? 'No hay pedidos con esos filtros.' : 'Todavía no hay pedidos desde la página.'}</p></div>`;
    return;
  }

  cont.innerHTML = lista.map(p => {
    const est = ESTADOS_ADMIN[p.estado] || ESTADOS_ADMIN.pendiente;
    // Todo lo de un pedido lo escribe la clienta: se limpia antes de mostrarlo
    const totalItems = p.productos.reduce((s, x) => s + numSeguro(x.cantidad), 0);
    const tienda = totalSegunTiendaLocal(p);
    const avisoTotal = tienda !== null && Math.abs(tienda - numSeguro(p.total)) > 1
      ? `<div class="ped-admin-aviso"><i class="ti ti-alert-triangle"></i> El total no coincide con los precios actuales de la tienda (${fmtRD(tienda)}). Revísalo antes de confirmar: los puntos se dan con el menor.</div>`
      : '';
    return `
      <div class="ped-admin-card-compact" data-id="${escHTML(p.id)}">
        <div class="ped-admin-row">
          <div class="ped-admin-col-id">
            <span class="ped-admin-id">${escHTML(p.id)}</span>
            <span class="ped-admin-fecha">${fmtFecha(p.fecha, true)}</span>
          </div>
          <div class="ped-admin-col-cliente">
            <i class="ti ti-user"></i>
            <span>${escHTML(p.email || '-')}</span>
          </div>
          <div class="ped-admin-col-resumen">
            <i class="ti ti-package"></i>
            <span>${totalItems} ${totalItems === 1 ? 'producto' : 'productos'}</span>
          </div>
          <div class="ped-admin-col-total">${fmtRD(p.total)}</div>
          <span class="pedido-estado ped-admin-estado" style="background:${est.bg};color:${est.color};">
            <i class="ti ${est.icono}"></i> ${est.label}
          </span>
          <div class="ped-admin-col-acciones">
            <button class="btn-ped-toggle" onclick="togglePedidoDetalle(${jsArg(p.id)})" title="Ver detalle">
              <i class="ti ti-chevron-down"></i>
            </button>
            <select class="select-admin select-estado" onchange="cambiarEstadoAdmin(${jsArg(p.id)},${jsArg(p.uid)},this.value)">
              <option value="pendiente"  ${p.estado==='pendiente'?'selected':''}>Pendiente</option>
              <option value="confirmado" ${p.estado==='confirmado'?'selected':''}>Confirmado</option>
              <option value="enviado"    ${p.estado==='enviado'?'selected':''}>En camino</option>
              <option value="entregado"  ${p.estado==='entregado'?'selected':''}>Entregado</option>
              <option value="cancelado"  ${p.estado==='cancelado'?'selected':''}>Cancelado</option>
            </select>
            ${p.email ? `<a class="btn-ped-ws-small" href="https://wa.me/18096305624?text=${encodeURIComponent('Hola, sobre tu pedido ' + p.id + '...')}" target="_blank" title="WhatsApp"><i class="ti ti-brand-whatsapp"></i></a>` : ''}
            <button class="btn-ped-del" onclick="eliminarPedidoAdmin(${jsArg(p.id)},${jsArg(p.uid)})" title="Eliminar">
              <i class="ti ti-trash"></i>
            </button>
          </div>
        </div>
        ${avisoTotal}

        <div class="ped-admin-detalle" id="ped-detalle-${escHTML(p.id)}" style="display:none;">
          ${p.productos.map(pr => `
            <div class="ped-admin-prod">
              <div class="pedido-prod-img">
                ${urlImagen(pr.imagen) ? `<img src="${urlImagen(pr.imagen)}" alt="${escHTML(pr.nombre)}"/>` : `<i class="ti ti-photo"></i>`}
              </div>
              <div class="pedido-prod-info">
                <span class="pedido-prod-marca">${escHTML(pr.marca)}</span>
                <span class="pedido-prod-nombre">${escHTML(pr.nombre)}</span>
                <span class="pedido-prod-cant">x${numSeguro(pr.cantidad)}</span>
              </div>
              <span class="pedido-prod-precio">${fmtRD(numSeguro(pr.precio) * numSeguro(pr.cantidad))}</span>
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
  const abrir = det.style.display === 'none';
  det.style.display = abrir ? 'block' : 'none';
  if (btn) btn.className = abrir ? 'ti ti-chevron-up' : 'ti ti-chevron-down';
};

window.eliminarPedidoAdmin = async function(pedidoId, uid) {
  if (!confirm(`¿Eliminar el pedido ${pedidoId}?\n\nEsta acción no se puede deshacer.`)) return;
  const ok = await window.adminEliminarPedido(pedidoId, uid);
  if (ok) {
    pedidosAdminData = pedidosAdminData.filter(x => x.id !== pedidoId);
    actualizarBadgePedidos();
    renderPedidosAdmin();
  } else {
    alert('Error al eliminar el pedido.');
  }
};

window.cambiarEstadoAdmin = async function(pedidoId, uid, nuevoEstado) {
  const ok = await window.adminActualizarEstadoPedido(pedidoId, uid, nuevoEstado);
  if (ok) {
    const p = pedidosAdminData.find(x => x.id === pedidoId);
    if (p) p.estado = nuevoEstado;
    actualizarBadgePedidos();
    renderPedidosAdmin();
    admAviso('Estado actualizado');
  } else {
    alert('Error al cambiar el estado.');
  }
};
