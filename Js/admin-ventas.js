// ===========================
// PRETTY ROOM - ADMIN: VENDER y VENTAS
// Vender: catálogo + canasta (como el punto de venta de Treinta).
// Cada venta guarda el precio y el COSTO del momento, así la ganancia no
// cambia si después se actualiza el costo de un producto.
// ===========================
const METODOS_PAGO = {
  efectivo:      { label: 'Efectivo',      icono: 'ti-cash' },
  tarjeta:       { label: 'Tarjeta',       icono: 'ti-credit-card' },
  transferencia: { label: 'Transferencia', icono: 'ti-building-bank' },
  otro:          { label: 'Otro',          icono: 'ti-dots' }
};
window.METODOS_PAGO = METODOS_PAGO;

const numeroVenta = n => 'PR-' + String(n || 0).padStart(4, '0');
window.numeroVenta = numeroVenta;
// Las ventas importadas de Treinta conservan su número de allá (T-238)
const etiquetaVenta = v => v.numeroTreinta ? 'T-' + v.numeroTreinta : numeroVenta(v.numero);
window.etiquetaVenta = etiquetaVenta;
const hoyISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

// ===========================
// COSTOS (privados). La primera vez se copian los de Treinta.
// ===========================
window.COSTOS = {};
let _costosListos = null;
window.cargarCostos = function() {
  if (_costosListos) return _costosListos;
  _costosListos = (async () => {
    const lista = await (await esperarFuncion('adminListar'))('costos');
    if (lista === null) { _costosListos = null; return COSTOS; }
    lista.forEach(c => { COSTOS[c.id] = c; });
    const config = await adminListar('config') || [];
    const marcas = config.find(c => c.id === 'importaciones') || {};
    if (!marcas.costosTreinta && window.COSTOS_TREINTA) {
      const nuevos = {};
      Object.entries(window.COSTOS_TREINTA).forEach(([id, d]) => {
        if (!COSTOS[id]) { nuevos[id] = d; COSTOS[id] = { ...d, id }; }
      });
      if (Object.keys(nuevos).length) await adminGuardarLote('costos', nuevos);
      await adminGuardar('config', { costosTreinta: true }, 'importaciones');
    }
    return COSTOS;
  })();
  return _costosListos;
};
const costoDe = id => (COSTOS[id] && Number(COSTOS[id].costo)) || 0;

// ===========================
// VENTAS (lista compartida con Inicio, Clientes y Estadísticas)
// ===========================
window.ventasData = [];
let _ventasListas = null;
window.cargarVentas = function(forzar) {
  if (_ventasListas && !forzar) return _ventasListas.then(() => ventasData);
  _ventasListas = (async () => {
    const lista = await (await esperarFuncion('adminListar'))('ventas');
    if (lista === null) { _ventasListas = null; throw new Error('sin-permiso'); }
    await importarVentasTreinta(lista);
    window.ventasData = lista.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
    return ventasData;
  })();
  return _ventasListas;
};

// Historial de Treinta: se copia UNA sola vez (config/importaciones.ventasTreinta).
// No toca el stock: esas ventas ya se descontaron en Treinta.
async function importarVentasTreinta(lista) {
  if (!Array.isArray(window.VENTAS_TREINTA)) return;
  const config = await adminListar('config') || [];
  if ((config.find(c => c.id === 'importaciones') || {}).ventasTreinta) return;
  let clientes = [];
  try { clientes = await cargarContactos('clientes'); } catch (e) { /* sin clientes: se guardan solo con el nombre */ }
  const porNombre = new Map(clientes.map(c => [normNombre(c.nombre), c]));
  const nuevas = {};
  window.VENTAS_TREINTA.forEach(t => {
    const id = 'treinta-' + t.t;
    if (lista.some(v => v.id === id)) return;
    const cli = t.c && t.c.toLowerCase() !== 'eliana reinoso' ? porNombre.get(normNombre(t.c.replace(/\s+Cliente$/, ''))) : null;
    const items = t.i.map(([pid, nombre, marca, cantidad, precio, costo]) => ({ id: pid, nombre, marca, cantidad, precio, costo }));
    const venta = {
      tipo: 'productos', canal: 'treinta', importada: true, numeroTreinta: t.t,
      fecha: new Date(t.f).toISOString(), concepto: '', items,
      subtotal: t.tot, descuento: 0, total: t.tot, costoTotal: t.ct,
      ganancia: Math.round((t.tot - t.ct) * 100) / 100,
      metodoPago: 'otro', estadoPago: 'pagada', abonado: t.tot, saldo: 0, abonos: [],
      clienteId: cli ? cli.id : '', clienteNombre: cli ? cli.nombre : (t.c && t.c.toLowerCase() !== 'eliana reinoso' ? t.c : 'Cliente general'),
      clienteTelefono: cli ? (cli.telefono || '') : '', nota: 'Venta registrada en Treinta', anulada: false,
      creado: new Date(t.f).toISOString()
    };
    nuevas[id] = venta;
    lista.push({ ...venta, id });
  });
  if (Object.keys(nuevas).length) await adminGuardarLote('ventas', nuevas);
  await adminGuardar('config', { ventasTreinta: true }, 'importaciones');
}

// Lo que debe un cliente (ventas a crédito no anuladas)
window.saldoCliente = function(clienteId) {
  return ventasData.filter(v => !v.anulada && v.estadoPago === 'credito' && v.clienteId === clienteId)
                   .reduce((s, v) => s + (Number(v.saldo) || 0), 0);
};
window.totalPorCobrar = function() {
  return ventasData.filter(v => !v.anulada && v.estadoPago === 'credito').reduce((s, v) => s + (Number(v.saldo) || 0), 0);
};

// ===========================
// VENDER: catálogo + canasta
// ===========================
let canasta = [];            // {id, nombre, marca, imagen, precio, cantidad}
let posMarca = 'todos';

registrarVista('vender', {
  titulo: 'Vender',
  async init() {
    document.getElementById('posBuscar').addEventListener('input', renderPOS);
    document.getElementById('posBuscar').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); entradaRapidaPOS(); }
    });
    await Promise.all([cargarProductosAdmin(), cargarCostos()]);
    const marcas = [...new Set(window.PRODUCTOS.map(p => p.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
    document.getElementById('posMarcas').innerHTML =
      ['todos', ...marcas].map(m => `<button class="pos-marca ${m === 'todos' ? 'activa' : ''}" data-marca="${escHTML(m)}">${m === 'todos' ? 'Todos' : escHTML(m)}</button>`).join('');
    document.getElementById('posMarcas').addEventListener('click', e => {
      const b = e.target.closest('.pos-marca');
      if (!b) return;
      posMarca = b.dataset.marca;
      document.querySelectorAll('.pos-marca').forEach(x => x.classList.toggle('activa', x === b));
      renderPOS();
    });
    renderPOS();
    renderCanasta();
  },
  mostrar() { if (window.PRODUCTOS.length) renderPOS(); }
});

function productosFiltradosPOS() {
  const q = document.getElementById('posBuscar').value.trim().toLowerCase();
  let lista = window.PRODUCTOS;
  if (posMarca !== 'todos') lista = lista.filter(p => p.marca === posMarca);
  if (q) {
    const palabras = q.split(/\s+/);
    lista = lista.filter(p => {
      const texto = `${p.nombre} ${p.marca}`.toLowerCase();
      return palabras.every(w => texto.includes(w)) || (COSTOS[p.id] && COSTOS[p.id].codigo === q);
    });
  }
  // Primero los que tienen stock
  return [...lista].sort((a, b) => ((b.stock > 0) - (a.stock > 0)) || (a.nombre || '').localeCompare(b.nombre || '', 'es'));
}

function renderPOS() {
  const grid = document.getElementById('posGrid');
  const lista = productosFiltradosPOS();
  if (!lista.length) {
    grid.innerHTML = '<div class="adm-vacio"><i class="ti ti-search"></i><p>No se encontró ese producto.</p></div>';
    return;
  }
  grid.innerHTML = lista.map(p => {
    const stock = typeof p.stock === 'number' ? p.stock : 0;
    const enCanasta = canasta.find(c => c.id === p.id);
    return `
    <button class="pos-prod ${stock <= 0 ? 'pos-prod-sin' : ''} ${enCanasta ? 'pos-prod-en' : ''}" onclick="agregarACanasta('${p.id}')">
      ${stock <= 0 ? '<span class="pos-prod-aviso" title="Sin stock"><i class="ti ti-info-circle"></i></span>' : ''}
      ${enCanasta ? `<span class="pos-prod-cant">${enCanasta.cantidad}</span>` : ''}
      <span class="pos-prod-img">${p.imagen ? `<img src="${p.imagen}" alt="" loading="lazy">` : '<i class="ti ti-photo"></i>'}</span>
      <strong class="pos-prod-precio">${window.sinPrecioValido(p) ? 'Sin precio' : fmtRD(window.precioFinal(p))}</strong>
      <span class="pos-prod-nombre">${escHTML(p.nombre)}</span>
      <span class="pos-stock ${stock > 0 ? 'pos-stock-ok' : 'pos-stock-no'}">${stock} ${stock === 1 ? 'disponible' : 'disponibles'}</span>
    </button>`;
  }).join('');
}

// Enter en el buscador: código de barras exacto, o si solo hay un resultado
function entradaRapidaPOS() {
  const input = document.getElementById('posBuscar');
  const q = input.value.trim();
  if (!q) return;
  const porCodigo = window.PRODUCTOS.find(p => COSTOS[p.id] && COSTOS[p.id].codigo && COSTOS[p.id].codigo === q.replace(/\D/g, ''));
  const lista = productosFiltradosPOS();
  const elegido = porCodigo || (lista.length === 1 ? lista[0] : null);
  if (elegido) {
    agregarACanasta(elegido.id);
    input.value = '';
    renderPOS();
  } else if (/^\d{6,}$/.test(q)) {
    admAviso('Ese código de barras no está en el inventario', 'error');
  }
}

window.agregarACanasta = function(id) {
  const p = window.PRODUCTOS.find(x => x.id === id);
  if (!p) return;
  const item = canasta.find(c => c.id === id);
  const stock = typeof p.stock === 'number' ? p.stock : 0;
  const cantidad = (item ? item.cantidad : 0) + 1;
  if (cantidad > stock) admAviso(stock <= 0 ? `"${p.nombre}" no tiene stock registrado` : `Solo hay ${stock} de "${p.nombre}"`, 'error');
  if (item) item.cantidad = cantidad;
  else canasta.push({ id, nombre: p.nombre, marca: p.marca || '', imagen: p.imagen || '', precio: window.sinPrecioValido(p) ? 0 : window.precioFinal(p), cantidad: 1 });
  renderCanasta();
  renderPOS();
};

window.cambiarCantidadCanasta = function(i, delta) {
  canasta[i].cantidad += delta;
  if (canasta[i].cantidad <= 0) canasta.splice(i, 1);
  renderCanasta();
  renderPOS();
};
window.cambiarPrecioCanasta = function(i, valor) {
  canasta[i].precio = Math.max(0, parseFloat(valor) || 0);
  actualizarTotalCanasta();
};
window.vaciarCanasta = function() {
  if (canasta.length && !confirm('¿Vaciar la canasta?')) return;
  canasta = [];
  renderCanasta();
  renderPOS();
};

const totalCanasta = () => canasta.reduce((s, c) => s + c.precio * c.cantidad, 0);
const unidadesCanasta = () => canasta.reduce((s, c) => s + c.cantidad, 0);

function renderCanasta() {
  const cont = document.getElementById('posItems');
  cont.innerHTML = canasta.length ? canasta.map((c, i) => `
    <div class="pos-item">
      <span class="pos-item-img">${c.imagen ? `<img src="${c.imagen}" alt="">` : '<i class="ti ti-photo"></i>'}</span>
      <div class="pos-item-info">
        <strong>${escHTML(c.nombre)}</strong>
        ${costoDe(c.id) ? '' : '<span class="pos-item-sin-costo" title="Ponle el precio de costo en Inventario → Editar"><i class="ti ti-alert-triangle"></i> Sin costo: la ganancia no será exacta</span>'}
        <label class="pos-item-precio">RD$ <input type="number" min="0" step="any" value="${c.precio}" oninput="cambiarPrecioCanasta(${i}, this.value)" aria-label="Precio"></label>
      </div>
      <div class="pos-item-cant">
        <button onclick="cambiarCantidadCanasta(${i}, -1)" aria-label="Quitar uno"><i class="ti ${c.cantidad === 1 ? 'ti-trash' : 'ti-minus'}"></i></button>
        <span>${c.cantidad}</span>
        <button onclick="cambiarCantidadCanasta(${i}, 1)" aria-label="Agregar uno"><i class="ti ti-plus"></i></button>
      </div>
    </div>`).join('') : `
    <div class="pos-vacia">
      <span class="pos-vacia-icono"><i class="ti ti-barcode"></i></span>
      <strong>Toca un producto para agregarlo</strong>
      <p>También puedes escanear el código de barras con un lector: el producto se agrega solo.</p>
    </div>`;
  actualizarTotalCanasta();
}

function actualizarTotalCanasta() {
  const n = unidadesCanasta();
  const total = fmtRD(totalCanasta());
  const btn = document.getElementById('posContinuar');
  btn.disabled = n === 0;
  btn.querySelector('.pos-cont-n').textContent = n;
  btn.querySelector('.pos-cont-total').textContent = total;
  document.getElementById('posBarraN').textContent = n;
  document.getElementById('posBarraTotal').textContent = total;
  document.getElementById('posBarra').hidden = n === 0;
  document.getElementById('posVaciar').hidden = n === 0;
}

window.abrirCanastaMovil = () => document.body.classList.add('pos-canasta-abierta');
window.cerrarCanastaMovil = () => document.body.classList.remove('pos-canasta-abierta');

// ===========================
// VENTANA "CREAR VENTA" (con productos o libre)
// ===========================
let ventaForm = { tipo: 'productos', estado: 'pagada', metodo: 'efectivo' };

async function llenarClientesVenta(seleccionado) {
  let clientes = [];
  try { clientes = await cargarContactos('clientes'); } catch (e) { /* sin permiso */ }
  const sel = document.getElementById('ventaCliente');
  sel.innerHTML = '<option value="">Cliente general</option>';
  clientes.forEach(c => sel.add(new Option(c.telefono ? `${c.nombre} · ${c.telefono}` : c.nombre, c.id)));
  sel.value = seleccionado || '';
}

window.abrirCrearVenta = async function() {
  if (!canasta.length) return;
  cerrarCanastaMovil();
  await abrirVentanaVenta('productos');
};
window.abrirVentaLibre = async function() { await abrirVentanaVenta('libre'); };

async function abrirVentanaVenta(tipo) {
  // El cliente se conserva si la canasta vino de una cotización
  const clientePrevio = tipo === 'productos' ? (ventaForm.clienteId || '') : '';
  ventaForm = { tipo, estado: 'pagada', metodo: 'efectivo', clienteId: clientePrevio };
  const libre = tipo === 'libre';
  document.getElementById('ventaTitulo').textContent = libre ? 'Nueva venta libre' : 'Crear venta';
  document.getElementById('ventaPaso1').hidden = false;
  document.getElementById('ventaExito').hidden = true;
  document.getElementById('ventaLibreCampos').hidden = !libre;
  document.getElementById('ventaResumenProductos').hidden = libre;
  document.getElementById('ventaDescuentoGrupo').hidden = libre;
  document.getElementById('ventaFecha').value = hoyISO();
  document.getElementById('ventaFecha').max = hoyISO();
  ['ventaValor', 'ventaConcepto', 'ventaCostoLibre', 'ventaDescuento', 'ventaAbono', 'ventaNota'].forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('ventaMsg').style.display = 'none';
  if (!libre) {
    document.getElementById('ventaResumenProductos').innerHTML = canasta.map(c =>
      `<div><span>${c.cantidad} × ${escHTML(c.nombre)}</span><span>${fmtRD(c.precio * c.cantidad)}</span></div>`).join('');
  }
  await llenarClientesVenta(ventaForm.clienteId);
  elegirEstadoVenta('pagada');
  elegirMetodoVenta('efectivo');
  calcularTotalVenta();
  document.getElementById('ventaModal').classList.add('open');
  if (libre) setTimeout(() => document.getElementById('ventaValor').focus(), 60);
}

window.cerrarVentanaVenta = function() {
  document.getElementById('ventaModal').classList.remove('open');
};

window.elegirEstadoVenta = function(estado) {
  ventaForm.estado = estado;
  document.querySelectorAll('#ventaEstado button').forEach(b => b.classList.toggle('activo', b.dataset.valor === estado));
  document.getElementById('ventaAbonoGrupo').hidden = estado !== 'credito';
  document.getElementById('ventaClienteAyuda').hidden = estado !== 'credito';
  calcularTotalVenta();
};

window.elegirMetodoVenta = function(metodo) {
  ventaForm.metodo = metodo;
  document.querySelectorAll('#ventaMetodos .adm-pago').forEach(b => b.classList.toggle('activo', b.dataset.valor === metodo));
};

function totalesVenta() {
  if (ventaForm.tipo === 'libre') {
    const valor = Math.max(0, parseFloat(document.getElementById('ventaValor').value) || 0);
    return { subtotal: valor, descuento: 0, total: valor };
  }
  const subtotal = totalCanasta();
  const descuento = Math.min(subtotal, Math.max(0, parseFloat(document.getElementById('ventaDescuento').value) || 0));
  return { subtotal, descuento, total: subtotal - descuento };
}

window.calcularTotalVenta = function() {
  const { total } = totalesVenta();
  document.getElementById('ventaTotal').textContent = fmtRD(total);
  document.getElementById('ventaCrear').querySelector('.venta-crear-total').textContent = fmtRD(total);
  const abono = Math.max(0, parseFloat(document.getElementById('ventaAbono').value) || 0);
  document.getElementById('ventaSaldoTexto').textContent = ventaForm.estado === 'credito'
    ? `Queda debiendo ${fmtRD(Math.max(0, total - abono))}` : '';
};

window.crearVenta = async function() {
  const msg = document.getElementById('ventaMsg');
  const btn = document.getElementById('ventaCrear');
  const error = t => { msg.innerHTML = `<i class="ti ti-alert-circle"></i> ${t}`; msg.className = 'auth-error'; msg.style.display = 'flex'; msg.scrollIntoView({ block: 'nearest' }); };
  const libre = ventaForm.tipo === 'libre';
  const { subtotal, descuento, total } = totalesVenta();

  if (total <= 0) return error(libre ? 'Escribe el valor de la venta.' : 'El total no puede ser RD$0.');
  if (!libre && canasta.some(c => !(c.precio > 0))) return error('Hay productos con precio en 0.');
  const clienteId = document.getElementById('ventaCliente').value;
  if (ventaForm.estado === 'credito' && !clienteId) return error('Para vender a crédito elige el cliente que queda debiendo.');
  const abono = ventaForm.estado === 'credito' ? Math.min(total, Math.max(0, parseFloat(document.getElementById('ventaAbono').value) || 0)) : total;

  const c = clienteId ? (datosContactos.clientes || []).find(x => x.id === clienteId) : null;
  const fechaElegida = document.getElementById('ventaFecha').value || hoyISO();
  const fecha = fechaElegida === hoyISO() ? new Date().toISOString() : new Date(fechaElegida + 'T12:00:00').toISOString();

  const items = libre ? [] : canasta.map(it => ({
    id: it.id, nombre: it.nombre, marca: it.marca, precio: Number(it.precio), cantidad: it.cantidad, costo: costoDe(it.id)
  }));
  const costoTotal = libre
    ? Math.max(0, parseFloat(document.getElementById('ventaCostoLibre').value) || 0)
    : items.reduce((s, it) => s + it.costo * it.cantidad, 0);

  const venta = {
    tipo: ventaForm.tipo, canal: 'tienda', fecha,
    concepto: libre ? (document.getElementById('ventaConcepto').value.trim() || 'Venta libre') : '',
    items, subtotal, descuento, total, costoTotal,
    ganancia: Math.round((total - costoTotal) * 100) / 100,
    metodoPago: ventaForm.metodo,
    estadoPago: abono >= total ? 'pagada' : 'credito',
    abonado: abono,
    saldo: Math.round((total - abono) * 100) / 100,
    abonos: abono > 0 && ventaForm.estado === 'credito' ? [{ fecha: new Date().toISOString(), monto: abono, metodo: ventaForm.metodo }] : [],
    clienteId: clienteId || '',
    clienteNombre: c ? c.nombre : 'Cliente general',
    clienteTelefono: c ? (c.telefono || '') : '',
    clienteDocumento: c ? (c.documento || '') : '',
    nota: document.getElementById('ventaNota').value.trim()
  };

  btn.disabled = true;
  const res = await adminRegistrarVenta(venta);
  btn.disabled = false;
  if (!res) return error('No se pudo registrar la venta. Revisa tu conexión.');

  // Reflejar en memoria: stock, lista de ventas, canasta
  items.forEach(it => {
    const p = window.PRODUCTOS.find(x => x.id === it.id);
    if (p && typeof p.stock === 'number') { p.stock = Math.max(0, p.stock - it.cantidad); p.agotado = p.stock <= 0; }
  });
  const registro = { ...venta, id: res.id, numero: res.numero, anulada: false, creado: new Date().toISOString() };
  ventasData.unshift(registro);
  if (!libre) { canasta = []; ventaForm.clienteId = ''; renderCanasta(); renderPOS(); }
  if (typeof renderVentas === 'function' && document.getElementById('ventasTabla')) renderVentas();
  mostrarExitoVenta(registro);
};

function mostrarExitoVenta(v) {
  document.getElementById('ventaPaso1').hidden = true;
  document.getElementById('ventaExito').hidden = false;
  document.getElementById('ventaExitoNumero').textContent = `Venta ${etiquetaVenta(v)}`;
  document.getElementById('ventaExitoTotal').textContent = fmtRD(v.total);
  document.getElementById('ventaExitoDetalle').textContent = v.estadoPago === 'credito'
    ? `${v.clienteNombre} queda debiendo ${fmtRD(v.saldo)}`
    : `${METODOS_PAGO[v.metodoPago].label} · ${v.clienteNombre}`;
  document.getElementById('ventaExitoWA').hidden = !numeroWhatsApp(v.clienteTelefono);
  ventaVista = v;
}

// ===========================
// COMPROBANTE (PDF) y WhatsApp
// ===========================
let ventaVista = null;

function datosPDFVenta(v) {
  const items = v.items && v.items.length ? v.items : [{ nombre: v.concepto || 'Venta', marca: '', cantidad: 1, precio: v.total }];
  let notas = v.nota || '';
  if (v.estadoPago === 'credito') notas = `Venta a crédito. Abonado: ${fmtRD(v.abonado)} · Pendiente: ${fmtRD(v.saldo)}. ` + notas;
  notas = `Método de pago: ${(METODOS_PAGO[v.metodoPago] || METODOS_PAGO.otro).label}. ` + notas;
  return {
    tipo: 'FACTURA',
    numero: etiquetaVenta(v),
    fecha: v.fecha,
    cliente: { nombre: v.clienteNombre, telefono: v.clienteTelefono, documento: v.clienteDocumento },
    items, descuento: v.descuento, total: v.total, notas: notas.trim(),
    pie: 'Gracias por tu compra · Pretty Room Skincare Store · La Vega, R.D.'
  };
}

window.descargarComprobante = async function(boton) {
  if (!ventaVista) return;
  if (boton) boton.disabled = true;
  try { await DocumentoPDF.generar(datosPDFVenta(ventaVista)); }
  catch (e) { console.error(e); alert('No se pudo generar el PDF. Revisa tu conexión.'); }
  if (boton) boton.disabled = false;
};

window.enviarVentaWhatsApp = function() {
  const v = ventaVista;
  const wa = v && numeroWhatsApp(v.clienteTelefono);
  if (!wa) return;
  let msg = `Hola ${v.clienteNombre.split(' ')[0]} 🌸 gracias por tu compra en Pretty Room.\n\nFactura ${etiquetaVenta(v)}:\n`;
  (v.items && v.items.length ? v.items : [{ nombre: v.concepto, cantidad: 1, precio: v.total }])
    .forEach(it => { msg += `• ${it.nombre} x${it.cantidad} - ${fmtRD(it.precio * it.cantidad)}\n`; });
  if (v.descuento > 0) msg += `Descuento: -${fmtRD(v.descuento)}\n`;
  msg += `\n*Total: ${fmtRD(v.total)}*`;
  if (v.estadoPago === 'credito' && v.saldo > 0) msg += `\nPendiente por pagar: ${fmtRD(v.saldo)}`;
  window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, '_blank');
};

window.nuevaVentaDesdeExito = function() {
  cerrarVentanaVenta();
  if (location.hash !== '#vender') location.hash = 'vender';
  setTimeout(() => document.getElementById('posBuscar').focus(), 100);
};

// ===========================
// VENTAS Y FACTURAS (lista)
// ===========================
registrarVista('ventas', {
  titulo: 'Ventas y facturas',
  init() {
    ['ventasBuscar', 'ventasPeriodo', 'ventasMetodo', 'ventasEstado'].forEach(id =>
      document.getElementById(id).addEventListener(id === 'ventasBuscar' ? 'input' : 'change', renderVentas));
  },
  async mostrar() {
    try { await cargarVentas(); renderVentas(); }
    catch (e) {
      document.getElementById('ventasTabla').innerHTML =
        '<tr><td colspan="7" class="tabla-vacia">No se pudo cargar. Revisa que las reglas de Firestore permitan la colección "ventas".</td></tr>';
    }
  }
});

function enPeriodo(fechaISO, periodo) {
  if (periodo === 'todo') return true;
  const d = new Date(fechaISO), ahora = new Date();
  if (periodo === 'hoy') return d.toDateString() === ahora.toDateString();
  if (periodo === '7') return (ahora - d) <= 7 * 864e5;
  if (periodo === 'mes') return d.getMonth() === ahora.getMonth() && d.getFullYear() === ahora.getFullYear();
  return true;
}
window.enPeriodo = enPeriodo;

function renderVentas() {
  const q = document.getElementById('ventasBuscar').value.trim().toLowerCase();
  const periodo = document.getElementById('ventasPeriodo').value;
  const metodo = document.getElementById('ventasMetodo').value;
  const estado = document.getElementById('ventasEstado').value;

  const validas = ventasData.filter(v => !v.anulada);
  const hoy = validas.filter(v => enPeriodo(v.fecha, 'hoy'));
  const mes = validas.filter(v => enPeriodo(v.fecha, 'mes'));
  document.getElementById('ventasHoy').textContent = fmtRD(hoy.reduce((s, v) => s + v.total, 0));
  document.getElementById('ventasHoyN').textContent = `${hoy.length} ${hoy.length === 1 ? 'venta' : 'ventas'}`;
  document.getElementById('ventasMes').textContent = fmtRD(mes.reduce((s, v) => s + v.total, 0));
  document.getElementById('ventasGananciaMes').textContent = fmtRD(mes.reduce((s, v) => s + (v.ganancia || 0), 0));
  document.getElementById('ventasPorCobrar').textContent = fmtRD(totalPorCobrar());

  let lista = ventasData.filter(v => enPeriodo(v.fecha, periodo));
  if (metodo) lista = lista.filter(v => v.metodoPago === metodo);
  if (estado === 'anulada') lista = lista.filter(v => v.anulada);
  else if (estado) lista = lista.filter(v => !v.anulada && v.estadoPago === estado);
  if (q) lista = lista.filter(v =>
    etiquetaVenta(v).toLowerCase().includes(q) ||
    (v.clienteNombre || '').toLowerCase().includes(q) ||
    (v.concepto || '').toLowerCase().includes(q) ||
    (v.items || []).some(it => (it.nombre || '').toLowerCase().includes(q)));

  const tbody = document.getElementById('ventasTabla');
  if (!lista.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="tabla-vacia">${ventasData.length
      ? 'No hay ventas con esos filtros.'
      : 'Aún no hay ventas registradas. Ve a <strong>Vender</strong> para registrar la primera.'}</td></tr>`;
    return;
  }
  tbody.innerHTML = lista.map(v => {
    const estadoChip = v.anulada ? '<span class="adm-chip adm-chip-alerta">Anulada</span>'
      : v.estadoPago === 'credito' ? `<span class="adm-chip adm-chip-aviso">Debe ${fmtRD(v.saldo)}</span>`
      : '<span class="adm-chip adm-chip-exito">Pagada</span>';
    const concepto = v.items && v.items.length
      ? `${v.items[0].cantidad} ${v.items[0].nombre}${v.items.length > 1 ? ` y ${v.items.length - 1} más` : ''}`
      : (v.concepto || 'Venta libre');
    return `
    <tr class="${v.anulada ? 'adm-fila-anulada' : ''}">
      <td data-label="Venta"><strong class="adm-tabla-nombre">${etiquetaVenta(v)}</strong><span class="adm-tabla-sub">${fmtFecha(v.fecha, true)}</span></td>
      <td data-label="Cliente">${escHTML(v.clienteNombre || 'Cliente general')}</td>
      <td data-label="Concepto" class="adm-td-concepto">${escHTML(concepto)}</td>
      <td data-label="Método">${v.importada ? '<span class="adm-tenue">Treinta</span>' : (METODOS_PAGO[v.metodoPago] || METODOS_PAGO.otro).label}</td>
      <td data-label="Total"><strong>${fmtRD(v.total)}</strong></td>
      <td data-label="Estado">${estadoChip}</td>
      <td data-label="" class="adm-td-accion"><button class="adm-link-btn" onclick="verVenta('${v.id}')"><i class="ti ti-eye"></i> Ver</button></td>
    </tr>`;
  }).join('');
}
window.renderVentas = renderVentas;

window.verVenta = function(id) {
  const v = ventasData.find(x => x.id === id);
  if (!v) return;
  ventaVista = v;
  const items = v.items && v.items.length ? v.items : [{ nombre: v.concepto || 'Venta libre', marca: '', cantidad: 1, precio: v.total }];
  document.getElementById('ventaVerTitulo').textContent = `Venta ${etiquetaVenta(v)}`;
  document.getElementById('ventaVerContenido').innerHTML = `
    <div class="cot-ver-cabecera">
      ${v.anulada ? '<span class="adm-chip adm-chip-alerta">Anulada</span>' : v.estadoPago === 'credito' ? `<span class="adm-chip adm-chip-aviso">Debe ${fmtRD(v.saldo)}</span>` : '<span class="adm-chip adm-chip-exito">Pagada</span>'}
      <span class="adm-tenue">${fmtFecha(v.fecha, true)}${v.importada ? '' : ' · ' + (METODOS_PAGO[v.metodoPago] || METODOS_PAGO.otro).label}</span>
      ${v.importada ? '<span class="adm-chip">Importada de Treinta</span>' : ''}
    </div>
    <div class="cot-ver-cliente"><i class="ti ti-user"></i><div><strong>${escHTML(v.clienteNombre || 'Cliente general')}</strong><span>${escHTML(v.clienteTelefono || 'Sin teléfono')}</span></div></div>
    <div class="cot-ver-items">
      ${items.map(it => `<div class="cot-ver-item"><div><strong>${escHTML(it.nombre)}</strong><small>${it.cantidad} × ${fmtRD(it.precio)}</small></div><span>${fmtRD(it.precio * it.cantidad)}</span></div>`).join('')}
    </div>
    <div class="cot-ver-totales">
      ${v.descuento > 0 ? `<div><span>Subtotal</span><span>${fmtRD(v.subtotal)}</span></div><div><span>Descuento</span><span>- ${fmtRD(v.descuento)}</span></div>` : ''}
      <div class="cot-ver-total"><span>Total</span><strong>${fmtRD(v.total)}</strong></div>
      <div><span>Costo</span><span>${fmtRD(v.costoTotal)}</span></div>
      <div><span>Ganancia</span><span class="venta-ganancia">${fmtRD(v.ganancia)}</span></div>
      ${v.estadoPago === 'credito' || (v.abonos || []).length ? `<div><span>Abonado</span><span>${fmtRD(v.abonado)}</span></div><div><span>Pendiente</span><strong>${fmtRD(v.saldo)}</strong></div>` : ''}
    </div>
    ${(v.abonos || []).length ? `<div class="venta-abonos"><strong>Abonos</strong>${v.abonos.map(a => `<div><span>${fmtFecha(a.fecha)} · ${(METODOS_PAGO[a.metodo] || METODOS_PAGO.otro).label}</span><span>${fmtRD(a.monto)}</span></div>`).join('')}</div>` : ''}
    ${v.nota ? `<p class="cot-ver-notas"><strong>Nota:</strong> ${escHTML(v.nota)}</p>` : ''}
    ${v.anulada ? `<p class="cot-ver-notas"><strong>Anulada el ${fmtFecha(v.anuladaEl)}</strong>${v.motivoAnulacion ? ': ' + escHTML(v.motivoAnulacion) : ''}. El stock se devolvió.</p>` : ''}`;
  document.getElementById('ventaVerWA').hidden = !numeroWhatsApp(v.clienteTelefono);
  document.getElementById('ventaVerAbono').hidden = v.anulada || v.estadoPago !== 'credito';
  document.getElementById('ventaVerAnular').hidden = !!v.anulada || !!v.importada;
  document.getElementById('ventaVerModal').classList.add('open');
};

window.cerrarVerVenta = function() { document.getElementById('ventaVerModal').classList.remove('open'); };

// ===========================
// ABONOS (ventana propia; la usan Ventas y Deudas)
// ===========================
let abonoVenta = null, abonoMetodo = 'efectivo', alGuardarAbono = null;

window.abrirAbono = function(ventaId, despues) {
  const v = ventasData.find(x => x.id === ventaId);
  if (!v) return;
  abonoVenta = v;
  alGuardarAbono = despues || null;
  document.getElementById('abonoResumen').innerHTML = `
    <div><span>Cliente</span><strong>${escHTML(v.clienteNombre)}</strong></div>
    <div><span>Venta</span><strong>${etiquetaVenta(v)} · ${fmtRD(v.total)}</strong></div>
    <div><span>Pendiente</span><strong class="abono-pendiente">${fmtRD(v.saldo)}</strong></div>`;
  document.getElementById('abonoMonto').value = '';
  document.getElementById('abonoMsg').style.display = 'none';
  elegirMetodoAbono('efectivo');
  actualizarAbono();
  document.getElementById('abonoModal').classList.add('open');
  setTimeout(() => document.getElementById('abonoMonto').focus(), 60);
};
window.cerrarAbono = function() { document.getElementById('abonoModal').classList.remove('open'); };
window.elegirMetodoAbono = function(m) {
  abonoMetodo = m;
  document.querySelectorAll('#abonoMetodos .adm-pago').forEach(b => b.classList.toggle('activo', b.dataset.valor === m));
};
window.abonoTodo = function() { document.getElementById('abonoMonto').value = abonoVenta.saldo; actualizarAbono(); };
window.actualizarAbono = function() {
  const monto = Math.min(abonoVenta.saldo, Math.max(0, parseFloat(document.getElementById('abonoMonto').value) || 0));
  const queda = Math.max(0, abonoVenta.saldo - monto);
  document.getElementById('abonoQueda').textContent = fmtRD(queda);
  document.getElementById('abonoQuedaTexto').textContent = queda > 0 ? 'Queda debiendo' : 'Deuda saldada';
  document.getElementById('abonoBotonMonto').textContent = fmtRD(monto);
};
window.guardarAbono = async function() {
  const v = abonoVenta;
  const msg = document.getElementById('abonoMsg');
  const monto = Math.min(v.saldo, Math.max(0, parseFloat(document.getElementById('abonoMonto').value) || 0));
  if (!monto) { msg.innerHTML = '<i class="ti ti-alert-circle"></i> Escribe cuánto abona.'; msg.className = 'auth-error'; msg.style.display = 'flex'; return; }
  const abonos = [...(v.abonos || []), { fecha: new Date().toISOString(), monto, metodo: abonoMetodo }];
  const abonado = Math.round(((v.abonado || 0) + monto) * 100) / 100;
  const saldo = Math.max(0, Math.round((v.total - abonado) * 100) / 100);
  const cambios = { abonos, abonado, saldo, estadoPago: saldo <= 0 ? 'pagada' : 'credito' };
  const btn = document.getElementById('abonoGuardar');
  btn.disabled = true;
  const ok = await adminGuardar('ventas', cambios, v.id);
  btn.disabled = false;
  if (!ok) { msg.innerHTML = '<i class="ti ti-alert-circle"></i> No se pudo guardar el abono.'; msg.className = 'auth-error'; msg.style.display = 'flex'; return; }
  Object.assign(v, cambios);
  cerrarAbono();
  admAviso(saldo <= 0 ? `${v.clienteNombre} saldó su deuda` : `Abono de ${fmtRD(monto)}. Queda ${fmtRD(saldo)}`);
  if (document.getElementById('ventasTabla') && document.getElementById('vista-ventas').classList.contains('activa')) renderVentas();
  if (typeof alGuardarAbono === 'function') alGuardarAbono(v);
};

window.registrarAbonoVenta = function() {
  abrirAbono(ventaVista.id, v => verVenta(v.id));
};

window.anularVentaActual = async function() {
  const v = ventaVista;
  const motivo = prompt(`¿Anular la venta ${etiquetaVenta(v)} por ${fmtRD(v.total)}?\nEl stock de sus productos se devuelve al inventario.\n\nEscribe el motivo (opcional):`, '');
  if (motivo === null) return;
  const ok = await adminAnularVenta(v.id, motivo.trim());
  if (!ok) return alert('No se pudo anular la venta.');
  (v.items || []).forEach(it => {
    const p = window.PRODUCTOS.find(x => x.id === it.id);
    if (p && typeof p.stock === 'number') { p.stock += it.cantidad; p.agotado = p.stock <= 0; }
  });
  Object.assign(v, { anulada: true, motivoAnulacion: motivo.trim(), anuladaEl: new Date().toISOString() });
  renderVentas();
  verVenta(v.id);
  admAviso('Venta anulada y stock devuelto');
};

// Desde una cotización: pasar sus productos a la canasta
window.cotizacionACanasta = function(cot) {
  canasta = [];
  (cot.items || []).forEach(it => {
    const p = it.id ? window.PRODUCTOS.find(x => x.id === it.id) : null;
    if (p) canasta.push({ id: p.id, nombre: p.nombre, marca: p.marca || '', imagen: p.imagen || '', precio: it.precio, cantidad: it.cantidad });
  });
  ventaForm.clienteId = cot.clienteId || '';
  location.hash = 'vender';
  setTimeout(() => { renderCanasta(); renderPOS(); }, 50);
  return canasta.length;
};
