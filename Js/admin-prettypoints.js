// ===========================
// PRETTY ROOM - ADMIN: PRETTYPOINTS (canjeables y canjes)
// ===========================
let canjeablesData = [];
let canjeEditandoId = null;

registrarVista('prettypoints', {
  titulo: 'Prettypoints',
  async init() {
    await cargarProductosAdmin();
    const sel = document.getElementById('canjeableProducto');
    [...window.PRODUCTOS].sort((a, b) => (a.marca || '').localeCompare(b.marca || '')).forEach(p => {
      sel.add(new Option(`${p.marca} - ${p.nombre}`, p.id));
    });
    await cargarCanjeables();
    await cargarCanjes();
  }
});

// ===========================
// VALOR DEL PUNTO (canje automático de productos)
// Se guarda en canjeables/ajustes-prettypoints porque las clientas con sesión
// pueden leer esa colección (la de config es solo del admin).
// ===========================
const ID_AJUSTES_PP = 'ajustes-prettypoints';
window.VALOR_PUNTO_ADMIN = window.VALOR_PRETTYPOINT_DEFECTO || 50;

window.cargarValorPunto = async function() {
  const obtener = await esperarFuncion('obtenerCanjeables');
  const lista = await obtener();
  const ajustes = lista.find(c => c.tipo === 'ajustes');
  if (ajustes && ajustes.valorPunto > 0) window.VALOR_PUNTO_ADMIN = ajustes.valorPunto;
  return lista;
};

function resumenValorPunto(valor) {
  const productos = (window.PRODUCTOS || []).filter(p => window.esCanjeable(p));
  const pct = Math.round((valor / 1000) * 1000) / 10;          // % de lo gastado que vuelve a la clienta
  const puntos1500 = Math.max(1, Math.ceil(1500 / valor));
  const aviso = pct >= 20
    ? `<span class="pp-aviso"><i class="ti ti-alert-triangle"></i> Con este valor regalas el ${pct}% de cada venta: es mucho para un programa de puntos.</span>`
    : '';
  return `<span><strong>Ganar:</strong> cada RD$1,000 que gasta = 1 punto.</span>` +
    `<span><strong>Canjear:</strong> cada punto vale ${fmtRD(valor)} en productos, o sea, recupera el <strong>${pct}%</strong> de lo que gasta.</span>` +
    `<span><strong>Ejemplo:</strong> un producto de RD$1,500 cuesta ${puntos1500} ${puntos1500 === 1 ? 'punto' : 'puntos'} (tiene que haber gastado ${fmtRD(puntos1500 * 1000)}). ${productos.length} productos canjeables.</span>` +
    aviso;
}
window.previsualizarValorPunto = function() {
  const v = parseInt(document.getElementById('ppValorPunto').value) || 0;
  if (v > 0) document.getElementById('ppResumen').innerHTML = resumenValorPunto(v);
};
window.guardarValorPunto = async function() {
  const v = parseInt(document.getElementById('ppValorPunto').value) || 0;
  if (v < 1) return alert('Escribe un valor mayor a 0.');
  const btn = document.getElementById('ppGuardarValor');
  btn.disabled = true;
  const id = await window.guardarCanjeable({ id: ID_AJUSTES_PP, tipo: 'ajustes', nombre: 'Ajustes de Prettypoints', valorPunto: v });
  btn.disabled = false;
  if (!id) return alert('No se pudo guardar. Revisa tu conexión.');
  window.VALOR_PUNTO_ADMIN = v;
  document.getElementById('ppResumen').innerHTML = resumenValorPunto(v);
  admAviso('Valor del punto guardado');
};

async function cargarCanjeables() {
  canjeablesData = (await cargarValorPunto()).filter(c => c.tipo !== 'ajustes');
  document.getElementById('ppValorPunto').value = window.VALOR_PUNTO_ADMIN;
  document.getElementById('ppResumen').innerHTML = resumenValorPunto(window.VALOR_PUNTO_ADMIN);
  renderCanjeables();
}

function renderCanjeables() {
  const grid = document.getElementById('canjeablesGrid');
  if (canjeablesData.length === 0) {
    grid.innerHTML = '<div class="adm-vacio"><i class="ti ti-gift"></i><p>No hay regalos exclusivos. Los productos ya se canjean solos; aquí puedes agregar regalos (por ejemplo, un neceser) con <strong>Nuevo canjeable</strong>.</p></div>';
    return;
  }
  grid.innerHTML = canjeablesData.map(c => `
    <div class="img-card" data-id="${c.id}">
      <div class="img-card-preview">
        ${c.imagen ? `<img src="${c.imagen}" alt="${escHTML(c.nombre)}"/>` : `<div class="img-card-vacio"><i class="ti ti-gift"></i><span>Regalo</span></div>`}
      </div>
      <div class="img-card-info">
        <span class="img-card-marca">${c.tipo === 'regalo' ? 'REGALO EXCLUSIVO' : 'DEL CATÁLOGO'}</span>
        <h4>${escHTML(c.nombre)}</h4>
        <div class="img-card-tags"><span class="puntos-tag"><i class="ti ti-sparkles"></i> ${c.costo} puntos</span></div>
        <div class="prod-card-actions">
          <button class="btn-prod-edit" onclick="abrirFormCanjeable('${c.id}')"><i class="ti ti-edit"></i> Editar</button>
          <button class="btn-prod-del" onclick="eliminarCanjeableAdmin('${c.id}')" title="Eliminar"><i class="ti ti-trash"></i></button>
        </div>
      </div>
    </div>
  `).join('');
}

window.checkTipoCanjeable = function() {
  const tipo = document.getElementById('canjeableTipo').value;
  document.getElementById('grupoProductoCatalogo').style.display = tipo === 'catalogo' ? 'flex' : 'none';
  document.getElementById('grupoRegalo').style.display = tipo === 'regalo' ? 'block' : 'none';
};

window.abrirFormCanjeable = function(id) {
  canjeEditandoId = id || null;
  document.getElementById('canjeableTitulo').textContent = id ? 'Editar canjeable' : 'Nuevo canjeable';
  document.getElementById('canjeableTipo').value = 'regalo';   // los productos ya se canjean solos
  document.getElementById('canjeableProducto').value = '';
  document.getElementById('canjeableNombre').value = '';
  document.getElementById('canjeableImagen').value = '';
  document.getElementById('canjeableCosto').value = '';
  document.getElementById('canjeableMsg').style.display = 'none';

  const c = id ? canjeablesData.find(x => x.id === id) : null;
  if (c) {
    document.getElementById('canjeableTipo').value = c.tipo;
    document.getElementById('canjeableCosto').value = c.costo;
    if (c.tipo === 'catalogo') {
      document.getElementById('canjeableProducto').value = c.productoId || '';
    } else {
      document.getElementById('canjeableNombre').value = c.nombre || '';
      document.getElementById('canjeableImagen').value = c.imagen || '';
    }
  }
  checkTipoCanjeable();
  document.getElementById('canjeableModal').classList.add('open');
};
window.editarCanjeable = window.abrirFormCanjeable;

window.cerrarFormCanjeable = function() {
  document.getElementById('canjeableModal').classList.remove('open');
};

window.guardarFormCanjeable = async function() {
  const msg = document.getElementById('canjeableMsg');
  const btn = document.getElementById('btnGuardarCanjeable');
  const tipo = document.getElementById('canjeableTipo').value;
  const costo = parseInt(document.getElementById('canjeableCosto').value);
  const error = t => { msg.innerHTML = `<i class="ti ti-alert-circle"></i> ${t}`; msg.className = 'auth-error'; msg.style.display = 'flex'; };

  if (isNaN(costo) || costo < 1) return error('Ingresa un costo válido en puntos.');

  const item = { id: canjeEditandoId, tipo, costo };
  if (tipo === 'catalogo') {
    const pid = document.getElementById('canjeableProducto').value;
    if (!pid) return error('Selecciona un producto.');
    const p = window.PRODUCTOS.find(x => x.id === pid);
    item.productoId = pid;
    item.nombre = p ? `${p.marca} - ${p.nombre}` : pid;
    item.imagen = p ? (p.imagen || '') : '';
  } else {
    const nombre = document.getElementById('canjeableNombre').value.trim();
    if (!nombre) return error('Escribe el nombre del regalo.');
    item.nombre = nombre;
    item.imagen = document.getElementById('canjeableImagen').value.trim();
  }
  if (!canjeEditandoId) delete item.id;

  btn.disabled = true; btn.innerHTML = 'Guardando...';
  const id = await window.guardarCanjeable(item);
  btn.disabled = false; btn.innerHTML = '<i class="ti ti-device-floppy"></i> Guardar';

  if (!id) return error('Error al guardar.');
  item.id = id;
  const idx = canjeablesData.findIndex(x => x.id === id);
  if (idx >= 0) canjeablesData[idx] = item; else canjeablesData.push(item);
  renderCanjeables();
  cerrarFormCanjeable();
  admAviso('Canjeable guardado');
};

window.eliminarCanjeableAdmin = async function(id) {
  const c = canjeablesData.find(x => x.id === id);
  if (!c || !confirm(`¿Eliminar "${c.nombre}" de los canjeables?`)) return;
  const ok = await window.eliminarCanjeable(id);
  if (ok) { canjeablesData = canjeablesData.filter(x => x.id !== id); renderCanjeables(); }
};

// --- CANJES SOLICITADOS ---
// Historial de canjes con búsqueda (clienta, producto o N° de canje) y filtro por estado
let canjesData = [];
async function cargarCanjes() {
  const obtener = await esperarFuncion('obtenerTodosCanjes');
  canjesData = await obtener();
  if (!cargarCanjes.listo) {
    cargarCanjes.listo = true;
    document.getElementById('canjesBuscar').addEventListener('input', renderCanjes);
    document.getElementById('canjesEstado').addEventListener('change', renderCanjes);
  }
  renderCanjes();
}

// Cuántos puntos debía costar el canje (igual que Js/canjear.js). null = no se sabe
function costoEsperadoCanje(c) {
  const ref = String(c.refId || '');
  if (!ref) return null;                                   // canjes viejos, sin referencia
  if (ref.startsWith('prod:')) {
    const id = ref.slice(5);
    const manual = canjeablesData.find(x => x.tipo === 'catalogo' && x.productoId === id);
    if (manual && manual.costo > 0) return manual.costo;
    const p = (window.PRODUCTOS || []).find(x => x.id === id);
    return p ? window.puntosDeProducto(p, window.VALOR_PUNTO_ADMIN) : null;
  }
  const regalo = canjeablesData.find(x => x.id === ref);
  return regalo && regalo.costo > 0 ? regalo.costo : null;
}

function renderCanjes() {
  const cont = document.getElementById('canjesLista');
  const q = document.getElementById('canjesBuscar').value.trim().toLowerCase();
  const estado = document.getElementById('canjesEstado').value;
  let lista = canjesData;
  if (estado) lista = lista.filter(c => (c.estado || 'pendiente') === estado);
  if (q) lista = lista.filter(c =>
    (c.email || '').toLowerCase().includes(q) ||
    (c.producto || '').toLowerCase().includes(q) ||
    (c.id || '').toLowerCase().includes(q));

  const puntos = lista.filter(c => c.estado !== 'cancelado').reduce((t, c) => t + (Number(c.costoPuntos) || 0), 0);
  document.getElementById('canjesResumen').textContent = canjesData.length
    ? `${lista.length} ${lista.length === 1 ? 'canje' : 'canjes'} · ${puntos.toLocaleString('es-DO')} puntos canjeados`
    : '';

  if (canjesData.length === 0) {
    cont.innerHTML = '<div class="adm-vacio"><i class="ti ti-sparkles"></i><p>Aún no hay canjes solicitados.</p></div>';
    return;
  }
  if (lista.length === 0) {
    cont.innerHTML = '<div class="adm-vacio"><i class="ti ti-search"></i><p>No hay canjes con esa búsqueda.</p></div>';
    return;
  }
  cont.innerHTML = lista.map(c => {
    const est = ESTADOS_ADMIN[c.estado] || ESTADOS_ADMIN.pendiente;
    return `
      <div class="ped-admin-card-compact">
        <div class="ped-admin-row ped-admin-row-canje">
          <div class="ped-admin-col-id">
            <span class="ped-admin-id">${escHTML(c.id)}</span>
            <span class="ped-admin-fecha">${fmtFecha(c.fecha, true)}</span>
          </div>
          <div class="ped-admin-col-cliente"><i class="ti ti-user"></i><span>${escHTML(c.email)}</span></div>
          <div><span class="puntos-tag"><i class="ti ti-sparkles"></i> ${numSeguro(c.costoPuntos)}</span></div>
          <span class="pedido-estado" style="background:${est.bg};color:${est.color};"><i class="ti ${est.icono}"></i> ${est.label}</span>
          <div class="ped-admin-col-acciones">
            <select class="select-admin select-estado" onchange="cambiarEstadoCanje(${jsArg(c.id)},${jsArg(c.uid)},this.value)">
              <option value="pendiente" ${c.estado==='pendiente'?'selected':''}>Pendiente</option>
              <option value="entregado" ${c.estado==='entregado'?'selected':''}>Entregado</option>
              <option value="cancelado" ${c.estado==='cancelado'?'selected':''}>Cancelado</option>
            </select>
            ${c.email ? `<a class="btn-ped-ws-small" href="https://wa.me/18096305624?text=${encodeURIComponent('Hola, sobre tu canje '+c.id+': '+c.producto)}" target="_blank"><i class="ti ti-brand-whatsapp"></i></a>` : ''}
          </div>
        </div>
        <div class="ped-admin-canje-prod">Producto: <strong>${escHTML(c.producto)}</strong></div>
        ${(() => {
          const esperado = costoEsperadoCanje(c);
          return esperado !== null && numSeguro(c.costoPuntos) < esperado
            ? `<div class="ped-admin-aviso"><i class="ti ti-alert-triangle"></i> Pagó ${numSeguro(c.costoPuntos)} puntos, pero hoy cuesta ${esperado}. Revísalo antes de entregar.</div>`
            : '';
        })()}
      </div>`;
  }).join('');
}

window.cambiarEstadoCanje = async function(canjeId, uid, estado) {
  await window.actualizarEstadoCanje(canjeId, uid, estado);
  cargarCanjes();
};
