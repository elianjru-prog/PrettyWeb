// ===========================
// PRETTY ROOM - ADMIN: GASTOS Y BALANCE
// Gastos pagados o en deuda (con proveedor). Balance = ventas - gastos.
// ===========================
const CATEGORIAS_GASTO = {
  mercancia:     'Compra de productos e insumos',
  alquiler:      'Arriendo / alquiler',
  nomina:        'Nómina',
  servicios:     'Servicios (luz, agua, internet)',
  transporte:    'Transporte y envíos',
  publicidad:    'Publicidad y redes',
  mantenimiento: 'Mantenimiento y reparaciones',
  equipos:       'Muebles y equipos',
  otros:         'Otros'
};

window.gastosData = [];
let _gastosListos = null;
window.cargarGastos = function(forzar) {
  if (_gastosListos && !forzar) return _gastosListos.then(() => gastosData);
  _gastosListos = (async () => {
    const lista = await (await esperarFuncion('adminListar'))('gastos');
    if (lista === null) { _gastosListos = null; throw new Error('sin-permiso'); }
    window.gastosData = lista.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
    return gastosData;
  })();
  return _gastosListos;
};

// Lo que se le debe a un proveedor (gastos en deuda)
window.saldoProveedor = function(proveedorId) {
  return gastosData.filter(g => g.estadoPago === 'deuda' && g.proveedorId === proveedorId).reduce((s, g) => s + (Number(g.valor) || 0), 0);
};
window.totalPorPagar = function() {
  return gastosData.filter(g => g.estadoPago === 'deuda').reduce((s, g) => s + (Number(g.valor) || 0), 0);
};

// ===========================
// VENTANA "NUEVO GASTO"
// ===========================
let gastoForm = { estado: 'pagado', metodo: 'efectivo', editandoId: null };

window.abrirGasto = async function(id) {
  const g = id ? gastosData.find(x => x.id === id) : null;
  gastoForm = { estado: g ? g.estadoPago : 'pagado', metodo: g ? (g.metodoPago || 'efectivo') : 'efectivo', editandoId: g ? g.id : null };
  document.getElementById('gastoTitulo').textContent = g ? 'Editar gasto' : 'Nuevo gasto';
  const sel = document.getElementById('gastoCategoria');
  if (sel.options.length <= 1) Object.entries(CATEGORIAS_GASTO).forEach(([k, v]) => sel.add(new Option(v, k)));
  sel.value = g ? g.categoria : '';
  document.getElementById('gastoFecha').value = g ? g.fecha.slice(0, 10) : hoyISO();
  document.getElementById('gastoFecha').max = hoyISO();
  document.getElementById('gastoValor').value = g ? g.valor : '';
  document.getElementById('gastoNombre').value = g ? (g.nombre || '') : '';
  document.getElementById('gastoMsg').style.display = 'none';
  document.getElementById('gastoEliminar').hidden = !g;

  let proveedores = [];
  try { proveedores = await cargarContactos('proveedores'); } catch (e) { /* sin permiso */ }
  const selProv = document.getElementById('gastoProveedor');
  selProv.innerHTML = '<option value="">Sin proveedor</option>';
  proveedores.forEach(p => selProv.add(new Option(p.nombre, p.id)));
  selProv.value = g ? (g.proveedorId || '') : '';

  elegirEstadoGasto(gastoForm.estado);
  elegirMetodoGasto(gastoForm.metodo);
  actualizarValorGasto();
  document.getElementById('gastoModal').classList.add('open');
  if (!g) setTimeout(() => document.getElementById('gastoValor').focus(), 60);
};

window.cerrarGasto = function() { document.getElementById('gastoModal').classList.remove('open'); };

window.elegirEstadoGasto = function(estado) {
  gastoForm.estado = estado;
  document.querySelectorAll('#gastoEstado button').forEach(b => b.classList.toggle('activo', b.dataset.valor === estado));
  document.getElementById('gastoMetodosGrupo').hidden = estado !== 'pagado';
  document.getElementById('gastoProvAyuda').hidden = estado !== 'deuda';
};

window.elegirMetodoGasto = function(metodo) {
  gastoForm.metodo = metodo;
  document.querySelectorAll('#gastoMetodos .adm-pago').forEach(b => b.classList.toggle('activo', b.dataset.valor === metodo));
};

window.actualizarValorGasto = function() {
  const v = Math.max(0, parseFloat(document.getElementById('gastoValor').value) || 0);
  document.getElementById('gastoTotal').textContent = fmtRD(v);
  document.querySelector('#gastoCrear .venta-crear-total').textContent = fmtRD(v);
};

window.guardarGasto = async function() {
  const msg = document.getElementById('gastoMsg');
  const btn = document.getElementById('gastoCrear');
  const error = t => { msg.innerHTML = `<i class="ti ti-alert-circle"></i> ${t}`; msg.className = 'auth-error'; msg.style.display = 'flex'; msg.scrollIntoView({ block: 'nearest' }); };

  const categoria = document.getElementById('gastoCategoria').value;
  const valor = Math.max(0, parseFloat(document.getElementById('gastoValor').value) || 0);
  const proveedorId = document.getElementById('gastoProveedor').value;
  if (!categoria) return error('Elige la categoría del gasto.');
  if (!valor) return error('Escribe el valor del gasto.');
  if (gastoForm.estado === 'deuda' && !proveedorId) return error('Para un gasto en deuda elige a qué proveedor se le debe.');

  const prov = proveedorId ? (datosContactos.proveedores || []).find(p => p.id === proveedorId) : null;
  const fechaElegida = document.getElementById('gastoFecha').value || hoyISO();
  const datos = {
    fecha: fechaElegida === hoyISO() ? new Date().toISOString() : new Date(fechaElegida + 'T12:00:00').toISOString(),
    categoria,
    valor,
    nombre: document.getElementById('gastoNombre').value.trim(),
    proveedorId: proveedorId || '',
    proveedorNombre: prov ? prov.nombre : '',
    estadoPago: gastoForm.estado,
    metodoPago: gastoForm.estado === 'pagado' ? gastoForm.metodo : ''
  };

  btn.disabled = true;
  const id = await adminGuardar('gastos', datos, gastoForm.editandoId);
  btn.disabled = false;
  if (!id) return error('No se pudo guardar el gasto. Revisa tu conexión.');

  const idx = gastosData.findIndex(g => g.id === id);
  const registro = { ...(idx >= 0 ? gastosData[idx] : {}), ...datos, id };
  if (idx >= 0) gastosData[idx] = registro; else gastosData.unshift(registro);
  gastosData.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  cerrarGasto();
  admAviso(gastoForm.editandoId ? 'Gasto actualizado' : `Gasto de ${fmtRD(valor)} registrado`);
  if (document.getElementById('vista-gastos').classList.contains('activa')) renderGastos();
};

window.eliminarGasto = async function() {
  const g = gastosData.find(x => x.id === gastoForm.editandoId);
  if (!g || !confirm(`¿Eliminar el gasto de ${fmtRD(g.valor)}?\n\nEsta acción no se puede deshacer.`)) return;
  const ok = await adminEliminar('gastos', g.id);
  if (!ok) return alert('No se pudo eliminar.');
  window.gastosData = gastosData.filter(x => x.id !== g.id);
  cerrarGasto();
  renderGastos();
  admAviso('Gasto eliminado');
};

window.marcarGastoPagado = async function(id) {
  const g = gastosData.find(x => x.id === id);
  if (!g || !confirm(`¿Marcar como pagado el gasto de ${fmtRD(g.valor)}${g.proveedorNombre ? ' a ' + g.proveedorNombre : ''}?`)) return;
  const cambios = { estadoPago: 'pagado', metodoPago: g.metodoPago || 'efectivo', pagadoEl: new Date().toISOString() };
  if (!await adminGuardar('gastos', cambios, id)) return alert('No se pudo actualizar.');
  Object.assign(g, cambios);
  renderGastos();
  admAviso('Gasto marcado como pagado');
};

// ===========================
// SECCIÓN GASTOS Y BALANCE
// ===========================
registrarVista('gastos', {
  titulo: 'Gastos y balance',
  init() {
    const selCat = document.getElementById('gastosCategoria');
    Object.entries(CATEGORIAS_GASTO).forEach(([k, v]) => selCat.add(new Option(v, k)));
    ['gastosBuscar', 'gastosPeriodo', 'gastosCategoria', 'gastosEstado'].forEach(id =>
      document.getElementById(id).addEventListener(id === 'gastosBuscar' ? 'input' : 'change', renderGastos));
  },
  async mostrar() {
    try {
      await Promise.all([cargarGastos(), cargarVentas().catch(() => [])]);
      renderGastos();
    } catch (e) {
      document.getElementById('gastosTabla').innerHTML =
        '<tr><td colspan="6" class="tabla-vacia">No se pudo cargar. Revisa que las reglas de Firestore permitan la colección "gastos".</td></tr>';
    }
  }
});

function renderGastos() {
  const periodo = document.getElementById('gastosPeriodo').value;
  const q = document.getElementById('gastosBuscar').value.trim().toLowerCase();
  const cat = document.getElementById('gastosCategoria').value;
  const estado = document.getElementById('gastosEstado').value;

  // Balance del período elegido
  const ventasPeriodo = (window.ventasData || []).filter(v => !v.anulada && enPeriodo(v.fecha, periodo));
  const gastosPeriodo = gastosData.filter(g => enPeriodo(g.fecha, periodo));
  const ingresos = ventasPeriodo.reduce((s, v) => s + (v.total || 0), 0);
  const egresos = gastosPeriodo.reduce((s, g) => s + (g.valor || 0), 0);
  document.getElementById('balanceIngresos').textContent = fmtRD(ingresos);
  document.getElementById('balanceEgresos').textContent = fmtRD(egresos);
  const balance = document.getElementById('balanceTotal');
  balance.textContent = fmtRD(ingresos - egresos);
  balance.classList.toggle('balance-negativo', ingresos - egresos < 0);
  document.getElementById('balancePorPagar').textContent = fmtRD(totalPorPagar());

  let lista = gastosPeriodo;
  if (cat) lista = lista.filter(g => g.categoria === cat);
  if (estado) lista = lista.filter(g => g.estadoPago === estado);
  if (q) lista = lista.filter(g =>
    (g.nombre || '').toLowerCase().includes(q) || (g.proveedorNombre || '').toLowerCase().includes(q) ||
    (CATEGORIAS_GASTO[g.categoria] || '').toLowerCase().includes(q));

  const tbody = document.getElementById('gastosTabla');
  if (!lista.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="tabla-vacia">${gastosData.length
      ? 'No hay gastos con esos filtros.'
      : 'Aún no hay gastos. Toca <strong>Nuevo gasto</strong> para registrar el primero.'}</td></tr>`;
    return;
  }
  tbody.innerHTML = lista.map(g => `
    <tr>
      <td data-label="Gasto"><strong class="adm-tabla-nombre">${escHTML(g.nombre || CATEGORIAS_GASTO[g.categoria] || 'Gasto')}</strong><span class="adm-tabla-sub">${fmtFecha(g.fecha)} · ${escHTML(CATEGORIAS_GASTO[g.categoria] || 'Otros')}</span></td>
      <td data-label="Proveedor">${g.proveedorNombre ? escHTML(g.proveedorNombre) : '<span class="adm-tenue">—</span>'}</td>
      <td data-label="Método">${g.metodoPago ? (METODOS_PAGO[g.metodoPago] || METODOS_PAGO.otro).label : '<span class="adm-tenue">—</span>'}</td>
      <td data-label="Valor"><strong class="gasto-valor">- ${fmtRD(g.valor)}</strong></td>
      <td data-label="Estado">${g.estadoPago === 'deuda'
        ? `<button class="adm-chip adm-chip-aviso adm-chip-btn" onclick="marcarGastoPagado('${g.id}')" title="Marcar como pagado">En deuda · pagar</button>`
        : '<span class="adm-chip adm-chip-exito">Pagado</span>'}</td>
      <td data-label="" class="adm-td-accion"><button class="adm-link-btn" onclick="abrirGasto('${g.id}')"><i class="ti ti-edit"></i> Editar</button></td>
    </tr>`).join('');
}
window.renderGastos = renderGastos;
