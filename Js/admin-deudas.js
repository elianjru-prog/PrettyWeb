// ===========================
// PRETTY ROOM - ADMIN: DEUDAS
// Por cobrar = ventas a crédito con saldo. Por pagar = gastos en deuda.
// No hay una colección aparte: se leen de ventas y gastos, así nunca se
// desincronizan.
// ===========================
let deudasPestana = 'cobrar';

registrarVista('deudas', {
  titulo: 'Deudas',
  init() {
    document.getElementById('deudasBuscar').addEventListener('input', renderDeudas);
    document.querySelectorAll('#deudasPestanas button').forEach(b =>
      b.addEventListener('click', () => { deudasPestana = b.dataset.pestana; renderDeudas(); }));
  },
  async mostrar() {
    await Promise.all([cargarVentas().catch(() => []), cargarGastos().catch(() => [])]);
    renderDeudas();
  }
});

const diasDesde = iso => Math.max(0, Math.floor((Date.now() - new Date(iso)) / 864e5));
const textoDias = d => d === 0 ? 'hoy' : d === 1 ? 'hace 1 día' : `hace ${d} días`;

function renderDeudas() {
  const q = document.getElementById('deudasBuscar').value.trim().toLowerCase();
  const porCobrar = ventasData.filter(v => !v.anulada && v.estadoPago === 'credito' && v.saldo > 0)
    .sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));       // la más vieja primero
  const porPagar = gastosData.filter(g => g.estadoPago === 'deuda')
    .sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));

  document.getElementById('deudasCobrar').textContent = fmtRD(porCobrar.reduce((s, v) => s + v.saldo, 0));
  const nClientes = new Set(porCobrar.map(v => v.clienteId || v.clienteNombre)).size;
  const nProveedores = new Set(porPagar.map(g => g.proveedorId)).size;
  document.getElementById('deudasCobrarN').textContent = `${nClientes} ${nClientes === 1 ? 'cliente' : 'clientes'}`;
  document.getElementById('deudasPagar').textContent = fmtRD(porPagar.reduce((s, g) => s + g.valor, 0));
  document.getElementById('deudasPagarN').textContent = `${nProveedores} ${nProveedores === 1 ? 'proveedor' : 'proveedores'}`;
  document.querySelectorAll('#deudasPestanas button').forEach(b => {
    b.classList.toggle('activo', b.dataset.pestana === deudasPestana);
    b.querySelector('span').textContent = b.dataset.pestana === 'cobrar' ? porCobrar.length : porPagar.length;
  });
  document.getElementById('deudasCabecera').innerHTML = deudasPestana === 'cobrar'
    ? '<tr><th>Cliente</th><th>Venta</th><th>Total</th><th>Abonado</th><th>Debe</th><th></th></tr>'
    : '<tr><th>Proveedor</th><th>Gasto</th><th>Fecha</th><th>Debes</th><th></th></tr>';

  const tbody = document.getElementById('deudasTabla');
  if (deudasPestana === 'cobrar') {
    const lista = q ? porCobrar.filter(v => (v.clienteNombre || '').toLowerCase().includes(q) || etiquetaVenta(v).toLowerCase().includes(q)) : porCobrar;
    if (!lista.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="tabla-vacia">${porCobrar.length ? 'Nadie con ese nombre debe.' : '🎉 Nadie te debe. Cuando vendas a crédito, la deuda aparece aquí.'}</td></tr>`;
      return;
    }
    tbody.innerHTML = lista.map(v => {
      const dias = diasDesde(v.fecha);
      const wa = numeroWhatsApp(v.clienteTelefono);
      return `
      <tr>
        <td data-label="Cliente"><strong class="adm-tabla-nombre">${escHTML(v.clienteNombre)}</strong><span class="adm-tabla-sub ${dias > 30 ? 'deuda-vieja' : ''}">${textoDias(dias)}</span></td>
        <td data-label="Venta">${etiquetaVenta(v)}</td>
        <td data-label="Total">${fmtRD(v.total)}</td>
        <td data-label="Abonado">${fmtRD(v.abonado || 0)}</td>
        <td data-label="Debe"><strong class="deuda-monto">${fmtRD(v.saldo)}</strong></td>
        <td data-label="" class="adm-td-accion">
          <div class="deuda-acciones">
            ${wa ? `<button class="adm-icono-btn adm-icono-wa" onclick="recordarDeuda('${v.id}')" title="Recordar por WhatsApp"><i class="ti ti-brand-whatsapp"></i></button>` : ''}
            <button class="adm-icono-btn" onclick="verVenta('${v.id}')" title="Ver venta"><i class="ti ti-eye"></i></button>
            <button class="adm-btn-verde adm-btn-chico" onclick="abrirAbono('${v.id}', renderDeudas)"><i class="ti ti-cash"></i> Abonar</button>
          </div>
        </td>
      </tr>`;
    }).join('');
  } else {
    const lista = q ? porPagar.filter(g => (g.proveedorNombre || '').toLowerCase().includes(q) || (g.nombre || '').toLowerCase().includes(q)) : porPagar;
    if (!lista.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="tabla-vacia">${porPagar.length ? 'Sin resultados.' : '🎉 No le debes nada a ningún proveedor.'}</td></tr>`;
      return;
    }
    tbody.innerHTML = lista.map(g => `
      <tr>
        <td data-label="Proveedor"><strong class="adm-tabla-nombre">${escHTML(g.proveedorNombre || 'Proveedor')}</strong><span class="adm-tabla-sub">${textoDias(diasDesde(g.fecha))}</span></td>
        <td data-label="Gasto">${escHTML(g.nombre || CATEGORIAS_GASTO[g.categoria] || 'Gasto')}</td>
        <td data-label="Fecha">${fmtFecha(g.fecha)}</td>
        <td data-label="Debes"><strong class="gasto-valor">${fmtRD(g.valor)}</strong></td>
        <td data-label="" class="adm-td-accion">
          <div class="deuda-acciones">
            <button class="adm-icono-btn" onclick="abrirGasto('${g.id}')" title="Editar"><i class="ti ti-edit"></i></button>
            <button class="adm-btn-verde adm-btn-chico" onclick="pagarDeudaProveedor('${g.id}')"><i class="ti ti-check"></i> Marcar pagado</button>
          </div>
        </td>
      </tr>`).join('');
  }
}
window.renderDeudas = renderDeudas;

window.pagarDeudaProveedor = async function(id) {
  await marcarGastoPagado(id);
  renderDeudas();
};

window.recordarDeuda = function(ventaId) {
  const v = ventasData.find(x => x.id === ventaId);
  const wa = v && numeroWhatsApp(v.clienteTelefono);
  if (!wa) return;
  const msg = `Hola ${v.clienteNombre.split(' ')[0]} 🌸 te escribimos de Pretty Room. ` +
    `Te recordamos que tienes un balance pendiente de *${fmtRD(v.saldo)}* de tu compra del ${fmtFecha(v.fecha)} (${etiquetaVenta(v)}). ` +
    `Puedes abonar por transferencia o en la tienda. ¡Gracias! 💕`;
  window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, '_blank');
};

// Fiado sin productos: abre la venta libre ya en "A crédito"
window.nuevaDeudaManual = async function() {
  await abrirVentaLibre();
  elegirEstadoVenta('credito');
};
