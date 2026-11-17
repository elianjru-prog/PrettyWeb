// ===========================
// PRETTY ROOM - CART.JS
// Carrito de compras con localStorage
// ===========================

// --- ESTADO DEL CARRITO ---
// Cada item: { id, nombre, marca, precio, imagen, cantidad }
let carrito = [];

// --- CARGAR CARRITO GUARDADO ---
function cargarCarrito() {
  try {
    const guardado = localStorage.getItem('prettyroom_carrito');
    carrito = guardado ? JSON.parse(guardado) : [];
  } catch (e) {
    carrito = [];
  }
}

// --- GUARDAR CARRITO ---
function guardarCarrito() {
  try {
    localStorage.setItem('prettyroom_carrito', JSON.stringify(carrito));
  } catch (e) {
    console.error('No se pudo guardar el carrito:', e);
  }
}

// --- FORMATEAR PRECIO ---
function fmtPrecio(n) {
  return "RD$" + n.toLocaleString("es-DO");
}

// --- TOAST (notificación no bloqueante) ---
function mostrarToast(mensaje, opciones = {}) {
  const { tipo = 'info', accionTexto, accionFn, duracion = 6000 } = opciones;

  let cont = document.getElementById('toastContainer');
  if (!cont) {
    cont = document.createElement('div');
    cont.id = 'toastContainer';
    cont.className = 'toast-container';
    document.body.appendChild(cont);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${tipo}`;
  toast.innerHTML = `
    <span class="toast-msg">${mensaje}</span>
    ${accionTexto ? `<button class="toast-action">${accionTexto}</button>` : ''}
    <button class="toast-close" aria-label="Cerrar"><i class="ti ti-x"></i></button>
  `;
  cont.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));

  const cerrar = () => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 250);
  };

  toast.querySelector('.toast-close').addEventListener('click', cerrar);
  if (accionTexto && accionFn) {
    toast.querySelector('.toast-action').addEventListener('click', () => { accionFn(); cerrar(); });
  }
  if (duracion) setTimeout(cerrar, duracion);
}
window.mostrarToast = mostrarToast;

// --- AGREGAR PRODUCTO ---
window.agregarAlCarrito = function(producto) {
  // producto = { id, nombre, marca, precio, imagen }
  // Red de seguridad: nunca aceptar un producto sin precio válido,
  // aunque la tarjeta se haya renderizado mal.
  if (!(Number(producto.precio) > 0)) {
    mostrarToast('Ese producto no está disponible por ahora.', { tipo: 'info' });
    return;
  }

  const existente = carrito.find(item => item.id === producto.id);
  if (existente) {
    existente.cantidad++;
  } else {
    carrito.push({ ...producto, cantidad: 1 });
  }
  guardarCarrito();
  renderCarrito();
  // Si la foto va volando a la bolsita, el número cambia y salta cuando
  // llega (lo hace carrito-vuelo.js); si no, de una vez.
  if (!window._vueloCarrito) animarBadge();   // solo anima el número, NO abre el panel
};

// --- ANIMACIÓN SUTIL DEL NÚMERO DE LA BOLSITA ---
window.animarBadgeCarrito = animarBadge;
function animarBadge() {
  document.querySelectorAll('.cart-badge').forEach(b => {
    b.classList.remove('badge-pop');   // reinicia la animación
    void b.offsetWidth;                // truco para forzar el reinicio
    b.classList.add('badge-pop');
  });
}

// --- CAMBIAR CANTIDAD ---
window.cambiarCantidad = function(id, delta) {
  const item = carrito.find(i => i.id === id);
  if (!item) return;
  item.cantidad += delta;
  if (item.cantidad <= 0) {
    carrito = carrito.filter(i => i.id !== id);
  }
  guardarCarrito();
  renderCarrito();
};

// --- ELIMINAR PRODUCTO ---
window.eliminarDelCarrito = function(id) {
  carrito = carrito.filter(i => i.id !== id);
  guardarCarrito();
  renderCarrito();
};

// --- CALCULAR TOTALES ---
function calcularTotal() {
  return carrito.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
}

function contarItems() {
  return carrito.reduce((sum, item) => sum + item.cantidad, 0);
}

// --- ABRIR / CERRAR PANEL ---
window.abrirCarrito = function() {
  const panel = document.getElementById('cartPanel');
  const overlay = document.getElementById('cartOverlay');
  if (panel) panel.classList.add('open');
  if (overlay) overlay.classList.add('open');
};

window.cerrarCarrito = function() {
  const panel = document.getElementById('cartPanel');
  const overlay = document.getElementById('cartOverlay');
  if (panel) panel.classList.remove('open');
  if (overlay) overlay.classList.remove('open');
};

// Número de la bolsita (puede haber varias)
function pintarBadges() {
  const totalItems = contarItems();
  document.querySelectorAll('.cart-badge').forEach(b => { b.textContent = totalItems; });
}
window.pintarBadgesCarrito = pintarBadges;

// --- RENDERIZAR EL CARRITO ---
function renderCarrito() {
  const itemsCont = document.getElementById('cartItems');
  const footer    = document.getElementById('cartFooter');
  const subtotal  = document.getElementById('cartSubtotal');
  const countLabel = document.getElementById('cartCountLabel');

  // Actualizar TODOS los badges de la bolsita (puede haber varios)
  const totalItems = contarItems();
  if (!window._vueloCarrito) pintarBadges();

  if (!itemsCont) return;

  if (countLabel) {
    countLabel.textContent = totalItems === 1 ? '1 artículo' : `${totalItems} artículos`;
  }

  // Carrito vacío
  if (carrito.length === 0) {
    itemsCont.innerHTML = `
      <div class="cart-empty">
        <i class="ti ti-shopping-bag"></i>
        <p>Tu carrito está vacío</p>
        <button class="btn-primary" onclick="cerrarCarrito()">Seguir comprando</button>
      </div>`;
    if (footer) footer.classList.add('hidden');
    return;
  }

  // Con productos
  if (footer) footer.classList.remove('hidden');

  itemsCont.innerHTML = carrito.map(item => `
    <div class="cart-item">
      <div class="cart-item-img">
        <img src="${item.imagen}" alt="${item.nombre}" />
      </div>
      <div class="cart-item-info">
        <span class="cart-item-brand">${item.marca}</span>
        <span class="cart-item-name">${item.nombre}</span>
        <span class="cart-item-price">${fmtPrecio(item.precio)}</span>
        <div class="cart-item-controls">
          <div class="qty-control">
            <button class="qty-btn" onclick="cambiarCantidad('${item.id}', -1)">−</button>
            <span class="qty-value">${item.cantidad}</span>
            <button class="qty-btn" onclick="cambiarCantidad('${item.id}', 1)">+</button>
          </div>
          <button class="cart-item-remove" onclick="eliminarDelCarrito('${item.id}')" title="Eliminar">
            <i class="ti ti-trash"></i>
          </button>
        </div>
      </div>
    </div>
  `).join('');

  if (subtotal) subtotal.textContent = fmtPrecio(calcularTotal());
}

// --- CHECKOUT: pedido por WhatsApp + guardado en Firebase ---
window.finalizarCompra = async function() {
  if (carrito.length === 0) return;

  // Verificar sesión
  const user = (typeof window.usuarioActual === 'function') ? window.usuarioActual() : null;
  if (!user) {
    mostrarToast('Debes iniciar sesión para finalizar tu compra.', {
      tipo: 'info',
      accionTexto: 'Iniciar sesión',
      accionFn: () => { window.location.href = 'auth.html'; },
      duracion: 8000
    });
    return;
  }

  const btn = document.querySelector('.cart-checkout');
  if (btn) { btn.disabled = true; btn.textContent = 'Procesando...'; }

  const total = calcularTotal();
  const pedidoData = {
    productos: carrito.map(i => ({
      id: i.id,
      nombre: i.nombre,
      marca: i.marca,
      precio: i.precio,
      cantidad: i.cantidad,
      imagen: i.imagen
    })),
    total: total
  };

  // 1) Guardar en Firebase
  let pedidoId = null;
  if (typeof window.guardarPedido === 'function') {
    pedidoId = await window.guardarPedido(pedidoData);
  }
  // Límite de 1 pedido por minuto (lo exige Firebase): no se abre WhatsApp
  if (pedidoId && pedidoId.espera) {
    if (btn) { btn.disabled = false; btn.textContent = 'Finalizar compra'; }
    mostrarToast('Acabas de hacer un pedido. Espera un minuto antes de enviar otro.', { tipo: 'info', duracion: 6000 });
    return;
  }

  // 2) Armar mensaje WhatsApp
  let msg = `Hola Pretty Room 🌸 quiero hacer un pedido:\n\n`;
  carrito.forEach(item => {
    msg += `• ${item.nombre} (${item.marca}) x${item.cantidad} - ${fmtPrecio(item.precio * item.cantidad)}\n`;
  });
  msg += `\n*Total: ${fmtPrecio(total)}*\n`;
  if (pedidoId) msg += `\nN° de pedido: ${pedidoId}`;

  const whatsappURL = `https://wa.me/18096305624?text=${encodeURIComponent(msg)}`;

  // 3) Vaciar carrito local
  carrito = [];
  guardarCarrito();
  renderCarrito();
  cerrarCarrito();

  if (btn) { btn.disabled = false; btn.textContent = 'Finalizar compra'; }

  // 4) Abrir WhatsApp en pestaña nueva
  window.open(whatsappURL, '_blank');

  // 5) Mensaje de confirmación
  mostrarToast(`🌸 Pedido registrado${pedidoId ? ' (' + pedidoId + ')' : ''}. Se abrirá WhatsApp para confirmar tu pedido. ¡Gracias!`, { tipo: 'success' });
};

// --- CONECTAR ÍCONO DE LA BOLSITA ---
function conectarIconoCarrito() {
  document.querySelectorAll('.cart-btn').forEach(btn => {
    if (btn.dataset.conectado === 'true') return;
    btn.dataset.conectado = 'true';
    btn.addEventListener('click', abrirCarrito);
  });
}

// --- INICIAR ---
document.addEventListener('DOMContentLoaded', () => {
  cargarCarrito();
  renderCarrito();
  conectarIconoCarrito();
});