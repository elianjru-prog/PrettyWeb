// ===========================
// PRETTY ROOM - CANJEAR.JS
// ===========================

let saldoPuntos = 0;
let canjeablesLista = [];

async function renderCanjear() {
  const cargando = document.getElementById('canjearCargando');
  const noLogin = document.getElementById('canjearNoLogin');
  const contenido = document.getElementById('canjearContenido');

  if (typeof window.obtenerPuntos !== 'function' || !window._authChecked) {
    setTimeout(renderCanjear, 300);
    return;
  }

  cargando.style.display = 'none';

  if (!window._loggedIn) {
    noLogin.style.display = 'flex';
    return;
  }

  contenido.style.display = 'block';

  // Cargar saldo de puntos
  saldoPuntos = await window.obtenerPuntos();
  document.getElementById('canjearSaldo').textContent = saldoPuntos.toLocaleString('es-DO');

  // Cargar canjeables
  if (typeof window.obtenerCanjeables === 'function') {
    canjeablesLista = await window.obtenerCanjeables();
  }

  renderCanjeables();
}

function renderCanjeables() {
  const grid = document.getElementById('canjeablesClientes');
  const vacio = document.getElementById('canjearVacio');

  if (canjeablesLista.length === 0) {
    grid.style.display = 'none';
    vacio.style.display = 'flex';
    return;
  }

  vacio.style.display = 'none';
  grid.style.display = '';

  grid.innerHTML = canjeablesLista.map(c => {
    const alcanza = saldoPuntos >= c.costo;
    return `
      <div class="product-card canjeable-card">
        ${c.tipo === 'regalo' ? '<div class="product-badge" style="background:#8b5cf6;">Regalo</div>' : ''}
        <div class="product-img">
          ${c.imagen
            ? `<img src="${c.imagen}" alt="${c.nombre}" loading="lazy"/>`
            : `<div class="img-placeholder"><i class="ti ti-gift"></i><span>Pretty Room</span></div>`}
        </div>
        <div class="product-info">
          <h3 style="margin-top:8px;">${c.nombre}</h3>
          <div class="canjeable-costo">
            <i class="ti ti-sparkles"></i> ${c.costo} puntos
          </div>
          <button class="btn-add-cart ${alcanza ? '' : 'btn-agotado'}"
                  ${alcanza ? '' : 'disabled'}
                  onclick="canjear('${c.id}')">
            ${alcanza ? 'Canjear ahora' : 'Puntos insuficientes'}
          </button>
        </div>
      </div>
    `;
  }).join('');
}

window.canjear = async function(canjeableId) {
  const c = canjeablesLista.find(x => x.id === canjeableId);
  if (!c) return;

  if (saldoPuntos < c.costo) {
    alert('No tienes suficientes Pretty Puntos para este canje.');
    return;
  }

  if (!confirm(`¿Canjear "${c.nombre}" por ${c.costo} Pretty Puntos?\n\nTe quedarán ${saldoPuntos - c.costo} puntos.`)) return;

  // Descontar puntos
  const ok = await window.canjearPuntos(c.costo, `Canje: ${c.nombre}`);
  if (!ok) {
    alert('No se pudo completar el canje. Intenta de nuevo.');
    return;
  }

  // Registrar el canje
  let canjeId = null;
  if (typeof window.registrarCanje === 'function') {
    canjeId = await window.registrarCanje({ producto: c.nombre, costoPuntos: c.costo });
  }

  // Actualizar saldo local
  saldoPuntos -= c.costo;
  document.getElementById('canjearSaldo').textContent = saldoPuntos.toLocaleString('es-DO');
  renderCanjeables();

  // Abrir WhatsApp para coordinar entrega
  let msg = `Hola Pretty Room 🌸 acabo de canjear un producto con mis Pretty Puntos:\n\n`;
  msg += `🎁 ${c.nombre}\n`;
  msg += `Puntos usados: ${c.costo}\n`;
  if (canjeId) msg += `N° de canje: ${canjeId}\n`;
  msg += `\n¿Cómo coordinamos la entrega?`;
  const url = `https://wa.me/18096305624?text=${encodeURIComponent(msg)}`;

  alert(`🎉 ¡Canje exitoso!\n\nSe abrirá WhatsApp para coordinar la entrega de tu ${c.nombre}.`);
  window.open(url, '_blank');
};

document.addEventListener('sesion-verificada', () => {
  if (document.getElementById('canjearContenido')) renderCanjear();
});

if (window._authChecked) {
  if (document.getElementById('canjearContenido')) renderCanjear();
}