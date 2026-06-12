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

// --- AGREGAR PRODUCTO ---
window.agregarAlCarrito = function(producto) {
  // producto = { id, nombre, marca, precio, imagen }
  const existente = carrito.find(item => item.id === producto.id);
  if (existente) {
    existente.cantidad++;
  } else {
    carrito.push({ ...producto, cantidad: 1 });
  }
  guardarCarrito();
  renderCarrito();
  animarBadge();   // solo anima el número, NO abre el panel
};

// --- ANIMACIÓN SUTIL DEL NÚMERO DE LA BOLSITA ---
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

// --- RENDERIZAR EL CARRITO ---
function renderCarrito() {
  const itemsCont = document.getElementById('cartItems');
  const footer    = document.getElementById('cartFooter');
  const subtotal  = document.getElementById('cartSubtotal');
  const countLabel = document.getElementById('cartCountLabel');

  // Actualizar TODOS los badges de la bolsita (puede haber varios)
  const totalItems = contarItems();
  document.querySelectorAll('.cart-badge').forEach(b => {
    b.textContent = totalItems;
  });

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
    if (confirm('Debes iniciar sesión para finalizar tu compra. ¿Ir a iniciar sesión?')) {
      window.location.href = 'auth.html';
    }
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
  alert(`🌸 Pedido registrado${pedidoId ? ' (' + pedidoId + ')' : ''}.\n\nSe abrirá WhatsApp para que confirmemos tu pedido. ¡Gracias!`);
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