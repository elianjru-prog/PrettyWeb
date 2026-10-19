// ===========================
// PRETTY ROOM - ADMIN: COTIZACIONES
// Presupuestos para clientes: se crean con productos del catálogo (precio
// editable), se descargan en PDF y se envían por WhatsApp.
// ===========================
const ESTADOS_COT = {
  creada:    { label: 'Creada',    clase: 'adm-chip-ok' },
  enviada:   { label: 'Enviada',   clase: 'adm-chip-info' },
  aceptada:  { label: 'Aceptada',  clase: 'adm-chip-exito' },
  rechazada: { label: 'Rechazada', clase: 'adm-chip-alerta' }
};
let cotizacionesData = [];
let cotEditando = null;      // id de la cotización que se edita (null = nueva)
let cotItems = [];           // líneas del formulario: {id, nombre, marca, precio, cantidad}
let cotViendo = null;        // cotización abierta en "ver"

const numeroCot = n => 'COT-' + String(n || 0).padStart(4, '0');
const subtotalCot = items => items.reduce((s, it) => s + (Number(it.precio) || 0) * (Number(it.cantidad) || 0), 0);

// "1 Antipigment gel..., 2 Hyalu B5 y 1 más"
function conceptoCot(c) {
  const items = c.items || [];
  if (!items.length) return '—';
  const primero = `${items[0].cantidad} ${items[0].nombre}`;
  return items.length === 1 ? primero : `${primero} y ${items.length - 1} más`;
}

function estaVencida(c) {
  if (!c.validaHasta || c.estado === 'aceptada' || c.estado === 'rechazada') return false;
  return new Date(c.validaHasta + 'T23:59:59') < new Date();
}

registrarVista('cotizaciones', {
  titulo: 'Cotizaciones',
  async init() {
    ['cotBuscar', 'cotFiltroCliente', 'cotFiltroEstado'].forEach(id =>
      document.getElementById(id).addEventListener(id === 'cotBuscar' ? 'input' : 'change', renderCotizaciones));
    document.getElementById('cotProdBuscar').addEventListener('input', buscarProductoCot);
    document.addEventListener('click', e => {
      if (!e.target.closest('.cot-buscador')) document.getElementById('cotProdResultados').hidden = true;
    });
    document.addEventListener('contactos-cambiaron', e => { if (e.detail.seccion === 'clientes') llenarSelectsClientes(); });
    cargarProductosAdmin();
    await Promise.all([cargarCotizaciones(), llenarSelectsClientes()]);
  }
});

async function cargarCotizaciones() {
  const lista = await (await esperarFuncion('adminListar'))('cotizaciones');
  if (lista === null) {
    document.getElementById('cotTabla').innerHTML =
      '<tr><td colspan="6" class="tabla-vacia">No se pudo cargar. Revisa que las reglas de Firestore permitan la colección "cotizaciones".</td></tr>';
    return;
  }
  cotizacionesData = lista.sort((a, b) => (b.numero || 0) - (a.numero || 0));
  renderCotizaciones();
}

async function llenarSelectsClientes() {
  let clientes = [];
  try { clientes = await cargarContactos('clientes'); } catch (e) { /* sin permiso: se deja solo "otro" */ }
  const filtro = document.getElementById('cotFiltroCliente');
  const valorFiltro = filtro.value;
  filtro.innerHTML = '<option value="">Todos los clientes</option>';
  const form = document.getElementById('cotCliente');
  const valorForm = form.value;
  form.innerHTML = '<option value="">Selecciona un cliente...</option><option value="__otro__">+ Cliente sin registrar</option>';
  clientes.forEach(c => {
    const etiqueta = c.telefono ? `${c.nombre} · ${c.telefono}` : c.nombre;
    filtro.add(new Option(c.nombre, c.id));
    form.add(new Option(etiqueta, c.id));
  });
  filtro.value = valorFiltro;
  form.value = valorForm;
}

function renderCotizaciones() {
  const q = document.getElementById('cotBuscar').value.trim().toLowerCase();
  const cliente = document.getElementById('cotFiltroCliente').value;
  const estado = document.getElementById('cotFiltroEstado').value;

  let lista = cotizacionesData;
  if (cliente) lista = lista.filter(c => c.clienteId === cliente);
  if (estado === 'vencida') lista = lista.filter(estaVencida);
  else if (estado) lista = lista.filter(c => c.estado === estado);
  if (q) lista = lista.filter(c =>
    numeroCot(c.numero).toLowerCase().includes(q) ||
    (c.clienteNombre || '').toLowerCase().includes(q) ||
    (c.items || []).some(it => (it.nombre || '').toLowerCase().includes(q) || (it.marca || '').toLowerCase().includes(q))
  );

  document.getElementById('cotTotal').textContent = cotizacionesData.length;
  document.getElementById('cotAbiertas').textContent = fmtRD(
    cotizacionesData.filter(c => c.estado === 'creada' || c.estado === 'enviada').reduce((s, c) => s + (c.total || 0), 0));

  const tbody = document.getElementById('cotTabla');
  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="tabla-vacia">${cotizacionesData.length
      ? 'No hay cotizaciones con esos filtros.'
      : 'Aún no hay cotizaciones. Toca <strong>Crear cotización</strong> para hacer la primera.'}</td></tr>`;
    return;
  }

  tbody.innerHTML = lista.map(c => {
    const est = ESTADOS_COT[c.estado] || ESTADOS_COT.creada;
    const vencida = estaVencida(c);
    return `
    <tr>
      <td data-label="Cliente"><strong class="adm-tabla-nombre">${escHTML(c.clienteNombre || 'Cliente')}</strong><span class="adm-tabla-sub">${numeroCot(c.numero)} · ${fmtFecha(c.creado)}</span></td>
      <td data-label="Celular">${c.clienteTelefono ? escHTML(c.clienteTelefono) : '<span class="adm-tenue">—</span>'}</td>
      <td data-label="Concepto" class="adm-td-concepto">${escHTML(conceptoCot(c))}</td>
      <td data-label="Estado"><span class="adm-chip ${vencida ? 'adm-chip-aviso' : est.clase}">${vencida ? 'Vencida' : est.label}</span></td>
      <td data-label="Total por cobrar"><strong>${fmtRD(c.total)}</strong></td>
      <td data-label="" class="adm-td-accion"><button class="adm-link-btn" onclick="verCotizacion('${c.id}')"><i class="ti ti-eye"></i> Ver cotización</button></td>
    </tr>`;
  }).join('');
}

// ===========================
// FORMULARIO (crear / editar)
// ===========================
let cotTipo = 'productos';    // 'productos' | 'libre'

// "Crear cotización" primero pregunta el tipo (como Treinta)
window.abrirTipoCotizacion = function() { document.getElementById('cotTipoModal').classList.add('open'); };
window.cerrarTipoCotizacion = function() { document.getElementById('cotTipoModal').classList.remove('open'); };
window.elegirTipoCotizacion = function(tipo) { cerrarTipoCotizacion(); abrirFormCotizacion(null, tipo); };

window.elegirVencimientoCot = function(dias) {
  document.getElementById('cotValida').value = dias ? new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10) : '';
  marcarChipVencimiento(dias);
};
window.marcarChipVencimiento = function(dias) {
  if (dias === undefined) {
    const v = document.getElementById('cotValida').value;
    dias = v ? Math.round((new Date(v + 'T12:00:00') - new Date(new Date().toDateString() + ' 12:00')) / 864e5) : 0;
  }
  document.querySelectorAll('#cotVenceChips button').forEach(b => b.classList.toggle('activo', Number(b.dataset.dias) === dias));
};

window.abrirFormCotizacion = async function(id, tipo) {
  if (!id && !tipo) return abrirTipoCotizacion();
  await llenarSelectsClientes();
  cotEditando = id || null;
  const c = id ? cotizacionesData.find(x => x.id === id) : null;
  cotTipo = c ? (c.tipo || 'productos') : tipo;
  const libre = cotTipo === 'libre';
  cotItems = c && !libre ? (c.items || []).map(it => ({ ...it })) : [];
  document.getElementById('cotProductosGrupo').hidden = libre;
  document.getElementById('cotItems').hidden = libre;
  document.getElementById('cotLibreCampos').hidden = !libre;
  document.getElementById('cotValorLibre').value = c && libre ? (c.subtotal || '') : '';
  document.getElementById('cotConceptoLibre').value = c && libre ? ((c.items[0] || {}).nombre || '') : '';

  document.getElementById('cotFormTitulo').textContent = c ? `Editar ${numeroCot(c.numero)}` : (libre ? 'Nueva cotización libre' : 'Crear cotización');
  const sel = document.getElementById('cotCliente');
  if (c && c.clienteId && [...sel.options].some(o => o.value === c.clienteId)) sel.value = c.clienteId;
  else sel.value = c ? '__otro__' : '';
  document.getElementById('cotClienteNombre').value = c && !c.clienteId ? (c.clienteNombre || '') : '';
  document.getElementById('cotClienteTelefono').value = c && !c.clienteId ? (c.clienteTelefono || '') : '';
  cambioClienteCot();

  if (c) { document.getElementById('cotValida').value = c.validaHasta || ''; marcarChipVencimiento(); }
  else elegirVencimientoCot(7);
  document.getElementById('cotDescuento').value = c && c.descuento ? c.descuento : '';
  document.getElementById('cotNotas').value = c ? (c.notas || '') : '';
  document.getElementById('cotProdBuscar').value = '';
  document.getElementById('cotProdResultados').hidden = true;
  document.getElementById('cotFormMsg').style.display = 'none';
  document.getElementById('cotGuardar').innerHTML = `<i class="ti ti-device-floppy"></i> ${c ? 'Guardar cambios' : 'Crear cotización'}`;
  renderItemsCot();
  cerrarVerCotizacion();
  document.getElementById('cotFormModal').classList.add('open');
};

window.cerrarFormCotizacion = function() {
  document.getElementById('cotFormModal').classList.remove('open');
};

window.cambioClienteCot = function() {
  document.getElementById('cotClienteOtro').hidden = document.getElementById('cotCliente').value !== '__otro__';
};

function buscarProductoCot() {
  const q = document.getElementById('cotProdBuscar').value.trim().toLowerCase();
  const cont = document.getElementById('cotProdResultados');
  if (q.length < 2) { cont.hidden = true; return; }
  const palabras = q.split(/\s+/);
  const encontrados = (window.PRODUCTOS || []).filter(p => {
    const texto = `${p.nombre} ${p.marca}`.toLowerCase();
    return palabras.every(w => texto.includes(w));
  }).slice(0, 8);
  cont.innerHTML = encontrados.length ? encontrados.map(p => `
    <button type="button" class="cot-resultado" onclick="agregarItemCot('${p.id}')">
      <span class="cot-resultado-img">${p.imagen ? `<img src="${p.imagen}" alt="">` : '<i class="ti ti-photo"></i>'}</span>
      <span class="cot-resultado-texto"><strong>${escHTML(p.nombre)}</strong><small>${escHTML(p.marca)}${typeof p.stock === 'number' ? ` · Stock ${p.stock}` : ''}</small></span>
      <span class="cot-resultado-precio">${window.sinPrecioValido(p) ? '—' : fmtRD(window.precioFinal(p))}</span>
    </button>`).join('') : '<p class="cot-sin-resultados">No se encontró ese producto.</p>';
  cont.hidden = false;
}

window.agregarItemCot = function(productoId) {
  const p = window.PRODUCTOS.find(x => x.id === productoId);
  if (!p) return;
  const existente = cotItems.find(it => it.id === productoId);
  if (existente) existente.cantidad += 1;
  else cotItems.push({ id: p.id, nombre: p.nombre, marca: p.marca || '', precio: window.sinPrecioValido(p) ? 0 : window.precioFinal(p), cantidad: 1 });
  document.getElementById('cotProdBuscar').value = '';
  document.getElementById('cotProdResultados').hidden = true;
  renderItemsCot();
  document.getElementById('cotProdBuscar').focus();
};

window.cambiarItemCot = function(i, campo, valor) {
  const n = campo === 'cantidad' ? Math.max(1, parseInt(valor) || 1) : Math.max(0, parseFloat(valor) || 0);
  cotItems[i][campo] = n;
  actualizarTotalesCot();
  const fila = document.querySelector(`.cot-item[data-i="${i}"] .cot-item-sub`);
  if (fila) fila.textContent = fmtRD(cotItems[i].precio * cotItems[i].cantidad);
};

window.quitarItemCot = function(i) {
  cotItems.splice(i, 1);
  renderItemsCot();
};

function renderItemsCot() {
  const cont = document.getElementById('cotItems');
  cont.innerHTML = cotItems.length ? cotItems.map((it, i) => `
    <div class="cot-item" data-i="${i}">
      <div class="cot-item-nombre"><strong>${escHTML(it.nombre)}</strong><small>${escHTML(it.marca)}</small></div>
      <label class="cot-item-campo"><span>Cant.</span><input type="number" min="1" value="${it.cantidad}" oninput="cambiarItemCot(${i},'cantidad',this.value)"></label>
      <label class="cot-item-campo"><span>Precio</span><input type="number" min="0" step="any" value="${it.precio}" oninput="cambiarItemCot(${i},'precio',this.value)"></label>
      <span class="cot-item-sub">${fmtRD(it.precio * it.cantidad)}</span>
      <button type="button" class="cot-item-quitar" onclick="quitarItemCot(${i})" aria-label="Quitar"><i class="ti ti-x"></i></button>
    </div>`).join('') : '<p class="cot-items-vacio"><i class="ti ti-shopping-bag"></i> Busca un producto arriba para agregarlo.</p>';
  actualizarTotalesCot();
}

// Líneas que valen para guardar: productos, o una sola línea en la libre
function lineasCot() {
  if (cotTipo !== 'libre') return cotItems;
  const valor = Math.max(0, parseFloat(document.getElementById('cotValorLibre').value) || 0);
  const concepto = document.getElementById('cotConceptoLibre').value.trim() || 'Cotización';
  return valor ? [{ id: '', nombre: concepto, marca: '', precio: valor, cantidad: 1 }] : [];
}

function actualizarTotalesCot() {
  const sub = subtotalCot(lineasCot());
  const desc = Math.min(sub, Math.max(0, parseFloat(document.getElementById('cotDescuento').value) || 0));
  document.getElementById('cotSubtotal').textContent = fmtRD(sub);
  document.getElementById('cotTotalForm').textContent = fmtRD(sub - desc);
}
window.actualizarTotalesCot = actualizarTotalesCot;

window.guardarCotizacion = async function() {
  const msg = document.getElementById('cotFormMsg');
  const btn = document.getElementById('cotGuardar');
  const error = t => { msg.innerHTML = `<i class="ti ti-alert-circle"></i> ${t}`; msg.className = 'auth-error'; msg.style.display = 'flex'; };

  const clienteSel = document.getElementById('cotCliente').value;
  let clienteId = '', clienteNombre = '', clienteTelefono = '', clienteDocumento = '';
  if (clienteSel === '__otro__') {
    clienteNombre = document.getElementById('cotClienteNombre').value.trim();
    clienteTelefono = document.getElementById('cotClienteTelefono').value.trim();
    if (!clienteNombre) return error('Escribe el nombre del cliente.');
  } else if (clienteSel) {
    const c = (datosContactos.clientes || []).find(x => x.id === clienteSel);
    clienteId = clienteSel;
    clienteNombre = c ? c.nombre : '';
    clienteTelefono = c ? (c.telefono || '') : '';
    clienteDocumento = c ? (c.documento || '') : '';
  } else {
    return error('Selecciona un cliente.');
  }
  const lineas = lineasCot();
  if (!lineas.length) return error(cotTipo === 'libre' ? 'Escribe el valor de la cotización.' : 'Agrega al menos un producto.');
  if (lineas.some(it => !(it.precio > 0))) return error('Hay productos con precio en 0. Escribe el precio.');

  const sub = subtotalCot(lineas);
  const descuento = Math.min(sub, Math.max(0, parseFloat(document.getElementById('cotDescuento').value) || 0));
  const datos = {
    clienteId, clienteNombre, clienteTelefono, clienteDocumento,
    tipo: cotTipo,
    items: lineas.map(it => ({ id: it.id || '', nombre: it.nombre, marca: it.marca || '', precio: Number(it.precio), cantidad: Number(it.cantidad) })),
    subtotal: sub,
    descuento,
    total: sub - descuento,
    validaHasta: document.getElementById('cotValida').value,
    notas: document.getElementById('cotNotas').value.trim()
  };

  btn.disabled = true;
  btn.innerHTML = 'Guardando...';
  if (!cotEditando) {
    const numero = await adminSiguienteNumero('cotizacion');
    if (!numero) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-device-floppy"></i> Crear cotización'; return error('No se pudo asignar el número. Revisa las reglas de Firestore ("config").'); }
    datos.numero = numero;
    datos.estado = 'creada';
  }
  const id = await adminGuardar('cotizaciones', datos, cotEditando);
  btn.disabled = false;
  btn.innerHTML = `<i class="ti ti-device-floppy"></i> ${cotEditando ? 'Guardar cambios' : 'Crear cotización'}`;
  if (!id) return error('No se pudo guardar la cotización.');

  const idx = cotizacionesData.findIndex(x => x.id === id);
  const registro = { ...(idx >= 0 ? cotizacionesData[idx] : { creado: new Date().toISOString() }), ...datos, id };
  if (idx >= 0) cotizacionesData[idx] = registro; else cotizacionesData.unshift(registro);
  renderCotizaciones();
  cerrarFormCotizacion();
  admAviso(cotEditando ? 'Cotización actualizada' : `${numeroCot(registro.numero)} creada`);
  verCotizacion(id);
};

// ===========================
// VER COTIZACIÓN
// ===========================
window.verCotizacion = function(id) {
  const c = cotizacionesData.find(x => x.id === id);
  if (!c) return;
  cotViendo = c;
  const est = ESTADOS_COT[c.estado] || ESTADOS_COT.creada;
  const vencida = estaVencida(c);

  document.getElementById('cotVerTitulo').textContent = numeroCot(c.numero);
  document.getElementById('cotVerContenido').innerHTML = `
    <div class="cot-ver-cabecera">
      <span class="adm-chip ${vencida ? 'adm-chip-aviso' : est.clase}">${vencida ? 'Vencida' : est.label}</span>
      <span class="adm-tenue">Creada el ${fmtFecha(c.creado)}${c.validaHasta ? ` · Válida hasta ${fmtFecha(c.validaHasta + 'T12:00:00')}` : ''}</span>
    </div>
    <div class="cot-ver-cliente">
      <i class="ti ti-user"></i>
      <div><strong>${escHTML(c.clienteNombre)}</strong><span>${escHTML(c.clienteTelefono || 'Sin teléfono')}</span></div>
    </div>
    <div class="cot-ver-items">
      ${(c.items || []).map(it => `
        <div class="cot-ver-item">
          <div><strong>${escHTML(it.nombre)}</strong><small>${escHTML(it.marca)} · ${it.cantidad} × ${fmtRD(it.precio)}</small></div>
          <span>${fmtRD(it.precio * it.cantidad)}</span>
        </div>`).join('')}
    </div>
    <div class="cot-ver-totales">
      ${c.descuento > 0 ? `<div><span>Subtotal</span><span>${fmtRD(c.subtotal)}</span></div><div><span>Descuento</span><span>- ${fmtRD(c.descuento)}</span></div>` : ''}
      <div class="cot-ver-total"><span>Total</span><strong>${fmtRD(c.total)}</strong></div>
    </div>
    ${c.notas ? `<p class="cot-ver-notas"><strong>Notas:</strong> ${escHTML(c.notas)}</p>` : ''}
    <label class="cot-ver-estado">Estado
      <select class="select-admin" onchange="cambiarEstadoCot(this.value)">
        ${Object.entries(ESTADOS_COT).map(([k, v]) => `<option value="${k}" ${c.estado === k ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select>
    </label>`;
  document.getElementById('cotVerWhatsApp').hidden = !numeroWhatsApp(c.clienteTelefono);
  document.getElementById('cotVerVender').hidden = c.estado === 'rechazada';
  document.getElementById('cotVerModal').classList.add('open');
};

window.cerrarVerCotizacion = function() {
  document.getElementById('cotVerModal').classList.remove('open');
};

window.cambiarEstadoCot = async function(estado) {
  const c = cotViendo;
  const id = await adminGuardar('cotizaciones', { estado }, c.id);
  if (!id) return alert('No se pudo cambiar el estado.');
  c.estado = estado;
  renderCotizaciones();
  verCotizacion(c.id);
  admAviso('Estado actualizado');
};

function datosPDFCot(c) {
  return {
    tipo: 'COTIZACIÓN',
    numero: numeroCot(c.numero),
    fecha: c.creado,
    validaHasta: c.validaHasta,
    cliente: { nombre: c.clienteNombre, telefono: c.clienteTelefono, documento: c.clienteDocumento },
    items: c.items,
    descuento: c.descuento,
    total: c.total,
    notas: c.notas,
    pie: 'Precios sujetos a disponibilidad · Pretty Room Skincare Store · La Vega, R.D.'
  };
}

window.descargarPDFCot = async function() {
  const btn = document.getElementById('cotVerPDF');
  btn.disabled = true;
  try {
    await DocumentoPDF.generar(datosPDFCot(cotViendo));
  } catch (e) {
    console.error(e);
    alert('No se pudo generar el PDF. Revisa tu conexión.');
  }
  btn.disabled = false;
};

window.enviarWhatsAppCot = async function() {
  const c = cotViendo;
  const wa = numeroWhatsApp(c.clienteTelefono);
  if (!wa) return;
  let msg = `Hola ${c.clienteNombre.split(' ')[0]} 🌸 te comparto la cotización ${numeroCot(c.numero)} de Pretty Room:\n\n`;
  (c.items || []).forEach(it => { msg += `• ${it.nombre} x${it.cantidad} - ${fmtRD(it.precio * it.cantidad)}\n`; });
  if (c.descuento > 0) msg += `\nDescuento: -${fmtRD(c.descuento)}`;
  msg += `\n*Total: ${fmtRD(c.total)}*`;
  if (c.validaHasta) msg += `\nVálida hasta el ${fmtFecha(c.validaHasta + 'T12:00:00')}.`;
  window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, '_blank');
  if (c.estado === 'creada') await cambiarEstadoCot('enviada');
};

window.editarCotizacion = function() { abrirFormCotizacion(cotViendo.id); };

window.eliminarCotizacion = async function() {
  const c = cotViendo;
  if (!confirm(`¿Eliminar la cotización ${numeroCot(c.numero)}?\n\nEsta acción no se puede deshacer.`)) return;
  const ok = await adminEliminar('cotizaciones', c.id);
  if (!ok) return alert('No se pudo eliminar.');
  cotizacionesData = cotizacionesData.filter(x => x.id !== c.id);
  renderCotizaciones();
  cerrarVerCotizacion();
  admAviso('Cotización eliminada');
};

// Convertir en venta: los productos pasan a la canasta de Vender (o, si es
// libre, se abre la venta libre con el valor) y la cotización queda aceptada.
window.convertirCotEnVenta = async function() {
  const c = cotViendo;
  cerrarVerCotizacion();
  if ((c.tipo || 'productos') === 'libre') {
    await abrirVentaLibre();
    document.getElementById('ventaValor').value = c.total;
    document.getElementById('ventaConcepto').value = (c.items[0] || {}).nombre || '';
    if (c.clienteId) document.getElementById('ventaCliente').value = c.clienteId;
    calcularTotalVenta();
  } else {
    const n = cotizacionACanasta(c);
    admAviso(n ? `${n} ${n === 1 ? 'producto pasó' : 'productos pasaron'} a la canasta` : 'Los productos de esta cotización ya no están en el inventario', n ? 'success' : 'error');
  }
  if (c.estado !== 'aceptada') {
    const ok = await adminGuardar('cotizaciones', { estado: 'aceptada' }, c.id);
    if (ok) { c.estado = 'aceptada'; renderCotizaciones(); }
  }
};
