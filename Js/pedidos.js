// ===========================
// PRETTY ROOM - PEDIDOS.JS
// ===========================

const ESTADOS = {
  pendiente:  { label: "Pendiente",  color: "#f59e0b", bg: "#fff7ed", icono: "ti-clock" },
  confirmado: { label: "Confirmado", color: "#3b82f6", bg: "#eff6ff", icono: "ti-check" },
  enviado:    { label: "En camino",  color: "#8b5cf6", bg: "#f5f3ff", icono: "ti-truck" },
  entregado:  { label: "Entregado",  color: "#15803d", bg: "#f0fdf4", icono: "ti-package-check" },
  cancelado:  { label: "Cancelado",  color: "#dc2626", bg: "#fff0f0", icono: "ti-x" }
};

function fmt(n) {
  return "RD$" + n.toLocaleString("es-DO");
}

function formatearFechaPedido(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('es-DO', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

async function renderPedidos() {
  const cargando = document.getElementById('pedidosCargando');
  const noLogin = document.getElementById('pedidosNoLogin');
  const vacio = document.getElementById('pedidosVacio');
  const lista = document.getElementById('pedidosLista');

  // Esperar a que firebase esté listo
  if (typeof window.obtenerMisPedidos !== 'function') {
    setTimeout(renderPedidos, 300);
    return;
  }

  cargando.style.display = 'none';

  if (!window._loggedIn) {
    noLogin.style.display = 'flex';
    return;
  }

  const pedidos = await window.obtenerMisPedidos();
  _pedidosCache = pedidos;

  if (pedidos.length === 0) {
    vacio.style.display = 'flex';
    return;
  }

  lista.style.display = 'block';
  lista.innerHTML = pedidos.map(p => {
    const estado = ESTADOS[p.estado] || ESTADOS.pendiente;
    const esPendiente = p.estado === 'pendiente';

    const accionesHtml = esPendiente ? `
      <div class="pedido-acciones">
        <button class="btn-pedido-continuar" onclick="continuarPedido('${p.id}')">
          <i class="ti ti-brand-whatsapp"></i> Continuar pedido
        </button>
        <button class="btn-pedido-cancelar" onclick="cancelarPedido('${p.id}')">
          <i class="ti ti-x"></i> Cancelar
        </button>
      </div>
    ` : '';

    return `
      <div class="pedido-card" data-id="${p.id}">
        <div class="pedido-header">
          <div>
            <span class="pedido-id">${p.id}</span>
            <span class="pedido-fecha">${formatearFechaPedido(p.fecha)}</span>
          </div>
          <span class="pedido-estado" style="background:${estado.bg};color:${estado.color};">
            <i class="ti ${estado.icono}"></i> ${estado.label}
          </span>
        </div>

        <div class="pedido-productos">
          ${p.productos.map(pr => `
            <div class="pedido-prod">
              <div class="pedido-prod-img">
                ${pr.imagen
                  ? `<img src="${pr.imagen}" alt="${pr.nombre}"/>`
                  : `<i class="ti ti-photo"></i>`}
              </div>
              <div class="pedido-prod-info">
                <span class="pedido-prod-marca">${pr.marca}</span>
                <span class="pedido-prod-nombre">${pr.nombre}</span>
                <span class="pedido-prod-cant">x${pr.cantidad}</span>
              </div>
              <span class="pedido-prod-precio">${fmt(pr.precio * pr.cantidad)}</span>
            </div>
          `).join('')}
        </div>

        <div class="pedido-footer">
          <span>Total</span>
          <strong>${fmt(p.total)}</strong>
        </div>

        ${accionesHtml}
      </div>
    `;
  }).join('');
}

// Caché de pedidos para usar en las acciones
let _pedidosCache = [];

// --- CONTINUAR PEDIDO (reabrir WhatsApp con los productos) ---
window.continuarPedido = function(pedidoId) {
  const p = _pedidosCache.find(x => x.id === pedidoId);
  if (!p) return;

  let msg = `Hola Pretty Room 🌸 quiero continuar con mi pedido:\n\n`;
  p.productos.forEach(it => {
    msg += `• ${it.nombre} (${it.marca}) x${it.cantidad} - ${fmt(it.precio * it.cantidad)}\n`;
  });
  msg += `\n*Total: ${fmt(p.total)}*\n`;
  msg += `\nN° de pedido: ${p.id}`;

  const url = `https://wa.me/18096305624?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
};

// --- CANCELAR PEDIDO (marcar como cancelado) ---
window.cancelarPedido = async function(pedidoId) {
  if (!confirm('¿Cancelar este pedido?\n\nQuedará marcado como "Cancelado" en tu historial.')) return;

  if (typeof window.actualizarEstadoPedido !== 'function') return;
  const ok = await window.actualizarEstadoPedido(pedidoId, 'cancelado');
  if (ok) {
    // Actualizar en memoria y re-renderizar
    const p = _pedidosCache.find(x => x.id === pedidoId);
    if (p) p.estado = 'cancelado';
    renderPedidos();
  } else {
    alert('Error al cancelar el pedido.');
  }
};

// Detectar sesión con el evento confiable de firebase.js
document.addEventListener('sesion-verificada', () => {
  if (document.getElementById('pedidosLista')) renderPedidos();
});

if (window._authChecked) {
  if (document.getElementById('pedidosLista')) renderPedidos();
}