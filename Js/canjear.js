// ===========================
// PRETTY ROOM - CANJEAR.JS
// Lo que se puede canjear con Prettypoints:
//  - Regalos exclusivos (los que se crean en el panel → Prettypoints)
//  - TODOS los productos disponibles, salvo los que tengan apagado
//    "Canjeable con Prettypoints" en el panel. Su costo en puntos sale del
//    precio y del valor del punto (ajuste del panel), o del costo propio.
// ===========================

let saldoPuntos = 0;
let canjeablesLista = [];      // documentos de la colección "canjeables"
let valorPunto = window.VALOR_PRETTYPOINT_DEFECTO || 50;
let opcionesCanje = [];        // lo que se muestra: regalos + productos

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

  // Saldo de puntos y canjeables (regalos + ajustes)
  saldoPuntos = await window.obtenerPuntos();
  document.getElementById('canjearSaldo').textContent = saldoPuntos.toLocaleString('es-DO');
  if (typeof window.obtenerCanjeables === 'function') {
    canjeablesLista = await window.obtenerCanjeables();
  }
  const ajustes = canjeablesLista.find(c => c.tipo === 'ajustes');
  if (ajustes && ajustes.valorPunto > 0) valorPunto = ajustes.valorPunto;

  renderCanjeables();
}

function armarOpciones() {
  const regalos = canjeablesLista
    .filter(c => c.tipo === 'regalo')
    .map(c => ({ id: c.id, nombre: c.nombre, imagen: c.imagen, costo: c.costo, regalo: true }));

  // Canjeables "del catálogo" creados antes a mano: su costo manda sobre el automático
  const costoManual = {};
  canjeablesLista.filter(c => c.tipo === 'catalogo' && c.productoId).forEach(c => { costoManual[c.productoId] = c.costo; });

  const productos = (window.PRODUCTOS || [])
    .filter(p => window.esCanjeable(p))
    .map(p => ({
      id: 'prod:' + p.id,
      productoId: p.id,
      nombre: p.nombre,
      marca: p.marca,
      imagen: p.imagen,
      costo: costoManual[p.id] || window.puntosDeProducto(p, valorPunto)
    }))
    .sort((a, b) => a.costo - b.costo);

  opcionesCanje = [...regalos.sort((a, b) => a.costo - b.costo), ...productos];
}

function tarjetaCanje(c) {
  const alcanza = saldoPuntos >= c.costo;
  const faltan = c.costo - saldoPuntos;
  return `
    <div class="product-card canjeable-card">
      ${c.regalo ? '<div class="product-badge canje-badge-regalo">Regalo exclusivo</div>' : ''}
      <div class="product-img-link"><div class="product-img">
        ${c.imagen
          ? `<img src="${c.imagen}" alt="${c.nombre}" loading="lazy" decoding="async"/>`
          : `<div class="img-placeholder"><i class="ti ti-gift"></i><span>Pretty Room</span></div>`}
      </div></div>
      <div class="product-info">
        ${c.marca ? `<span class="product-brand">${c.marca}</span>` : ''}
        <h3>${c.nombre}</h3>
        <div class="canjeable-costo"><i class="ti ti-sparkles"></i> ${c.costo.toLocaleString('es-DO')} ${c.costo === 1 ? 'punto' : 'puntos'}</div>
        ${alcanza ? '' : `<p class="canje-faltan">Te ${faltan === 1 ? 'falta 1 punto' : `faltan ${faltan.toLocaleString('es-DO')} puntos`}</p>`}
        <button class="btn-canjear ${alcanza ? '' : 'btn-agotado'}" ${alcanza ? '' : 'disabled'} onclick="canjear('${c.id}')">
          ${alcanza ? 'Canjear ahora' : 'Puntos insuficientes'}
        </button>
      </div>
    </div>`;
}

function renderCanjeables() {
  const grid = document.getElementById('canjeablesClientes');
  const vacio = document.getElementById('canjearVacio');
  if (!grid) return;
  armarOpciones();

  if (opcionesCanje.length === 0) {
    grid.style.display = 'none';
    vacio.style.display = 'flex';
    return;
  }
  vacio.style.display = 'none';
  grid.style.display = '';

  // Primero lo que ya le alcanza, luego el resto (cada grupo de menor a mayor costo)
  const alcanzan = opcionesCanje.filter(c => saldoPuntos >= c.costo);
  const resto = opcionesCanje.filter(c => saldoPuntos < c.costo);
  grid.innerHTML =
    (alcanzan.length ? `<h3 class="canje-titulo">Ya puedes canjear <span>${alcanzan.length}</span></h3>${alcanzan.map(tarjetaCanje).join('')}` : '') +
    (resto.length ? `<h3 class="canje-titulo">${alcanzan.length ? 'Sigue sumando para' : 'Junta puntos para canjear'} <span>${resto.length}</span></h3>${resto.map(tarjetaCanje).join('')}` : '');
}

window.canjear = async function(canjeableId) {
  const c = opcionesCanje.find(x => x.id === canjeableId);
  if (!c) return;

  if (saldoPuntos < c.costo) {
    alert('No tienes suficientes Prettypoints para este canje.');
    return;
  }

  if (!confirm(`¿Canjear "${c.nombre}" por ${c.costo} Prettypoints?\n\nTe quedarán ${saldoPuntos - c.costo} puntos.`)) return;

  // Descontar los puntos y registrar el canje (un solo paso: si algo falla, no se descuenta nada)
  if (typeof window.canjearProducto !== 'function') {
    alert('Error de conexión. Recarga la página.');
    return;
  }
  const res = await window.canjearProducto({
    producto: c.marca ? `${c.marca} - ${c.nombre}` : c.nombre,
    refId: c.regalo ? c.id : 'prod:' + c.productoId,
    costo: c.costo
  });
  if (!res.id) {
    alert(res.error === 'saldo' ? 'No tienes suficientes Prettypoints para este canje.'
      : res.error === 'espera' ? 'Acabas de hacer un canje. Espera unos segundos e intenta de nuevo.'
      : 'No se pudo completar el canje. Intenta de nuevo.');
    return;
  }
  const canjeId = res.id;

  // Actualizar saldo local
  saldoPuntos -= c.costo;
  document.getElementById('canjearSaldo').textContent = saldoPuntos.toLocaleString('es-DO');
  renderCanjeables();

  // Abrir WhatsApp para coordinar entrega
  let msg = `Hola Pretty Room 🌸 acabo de canjear un producto con mis Prettypoints:\n\n`;
  msg += `🎁 ${c.marca ? c.marca + ' - ' : ''}${c.nombre}\n`;
  msg += `Puntos usados: ${c.costo}\n`;
  if (canjeId) msg += `N° de canje: ${canjeId}\n`;
  msg += `\n¿Cómo coordinamos la entrega?`;
  const url = `https://wa.me/18096305624?text=${encodeURIComponent(msg)}`;

  alert(`🎉 ¡Canje exitoso!\n\nSe abrirá WhatsApp para coordinar la entrega de tu ${c.nombre}.`);
  window.open(url, '_blank');
};

// Cuando llega la lista real de productos (stock, precios), se recalcula
document.addEventListener('productos-cargados', () => {
  if (document.getElementById('canjearContenido')?.style.display === 'block') renderCanjeables();
});

document.addEventListener('sesion-verificada', () => {
  if (document.getElementById('canjearContenido')) renderCanjear();
});

if (window._authChecked) {
  if (document.getElementById('canjearContenido')) renderCanjear();
}
