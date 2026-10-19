// ===========================
// PRETTY ROOM - ADMIN: INICIO (resumen de la tienda)
// ===========================

registrarVista('inicio', {
  titulo: 'Inicio',
  mostrar: renderInicio
});

function saludoSegunHora() {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

async function renderInicio() {
  const nombre = (window._nombreUsuario && window._nombreUsuario !== 'Mi cuenta') ? window._nombreUsuario.split(' ')[0] : 'Eliana';
  document.getElementById('inicioSaludo').textContent = `${saludoSegunHora()}, ${nombre}`;

  // Inventario: stock bajo y agotados
  cargarProductosAdmin().then(productos => {
    const bajos = productos.filter(p => !p.agotado && typeof p.stock === 'number' && p.stock > 0 && p.stock <= 1);
    const agotados = productos.filter(p => p.agotado);
    document.getElementById('kpiStockBajo').textContent = bajos.length;
    document.getElementById('kpiAgotados').textContent = agotados.length;

    const cont = document.getElementById('inicioReponer');
    const lista = [...bajos, ...agotados].slice(0, 6);
    cont.innerHTML = lista.length ? lista.map(p => `
      <div class="adm-fila">
        <div class="adm-fila-img">${p.imagen ? `<img src="${p.imagen}" alt="" loading="lazy"/>` : '<i class="ti ti-photo"></i>'}</div>
        <div class="adm-fila-texto"><strong>${escHTML(p.nombre)}</strong><span>${escHTML(p.marca)}</span></div>
        <span class="adm-chip ${p.agotado ? 'adm-chip-alerta' : 'adm-chip-aviso'}">${p.agotado ? 'Agotado' : 'Queda ' + p.stock}</span>
      </div>`).join('') : '<p class="adm-vacio-mini">Todo el inventario está bien surtido.</p>';
  });

  // Pedidos web
  cargarPedidosAdminDatos().then(pedidos => {
    document.getElementById('kpiPedPend').textContent = pedidos.filter(p => p.estado === 'pendiente').length;
    const cont = document.getElementById('inicioPedidos');
    const ultimos = pedidos.slice(0, 5);
    cont.innerHTML = ultimos.length ? ultimos.map(p => {
      const est = ESTADOS_ADMIN[p.estado] || ESTADOS_ADMIN.pendiente;
      return `
      <a class="adm-fila" href="#pedidos">
        <div class="adm-fila-icono"><i class="ti ti-shopping-cart"></i></div>
        <div class="adm-fila-texto"><strong>${escHTML(p.email || p.id)}</strong><span>${fmtFecha(p.fecha, true)}</span></div>
        <div class="adm-fila-fin"><strong>${fmtRD(p.total)}</strong><span class="adm-chip" style="background:${est.bg};color:${est.color};">${est.label}</span></div>
      </a>`;
    }).join('') : '<p class="adm-vacio-mini">Todavía no hay pedidos desde la página.</p>';
  });

  // Ventas de hoy
  if (window.cargarVentas) cargarVentas().then(ventas => {
    const hoy = ventas.filter(v => !v.anulada && enPeriodo(v.fecha, 'hoy'));
    document.getElementById('kpiVentasHoy').textContent = fmtRD(hoy.reduce((s, v) => s + v.total, 0));
    document.getElementById('kpiVentasHoyN').innerHTML = `${hoy.length} ${hoy.length === 1 ? 'venta' : 'ventas'} <i class="ti ti-arrow-right"></i>`;
  }).catch(() => { document.getElementById('kpiVentasHoy').textContent = fmtRD(0); });
}
