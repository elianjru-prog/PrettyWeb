// ===========================
// PRETTY ROOM - ADMIN: CLIENTES y PROVEEDORES
// Las dos secciones funcionan igual (lista, buscador, crear, ver detalle),
// así que comparten este código. El saldo (por cobrar / por pagar) queda en
// RD$0 hasta que exista el registro de deudas.
// ===========================

// Número de WhatsApp a partir de lo que se escriba (809..., +1 (809)..., etc.)
window.numeroWhatsApp = function(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (d.length === 10 && /^(809|829|849)/.test(d)) d = '1' + d;
  return d.length >= 10 ? d : '';
};

const SECCIONES_CONTACTO = {
  clientes:    { coleccion: 'clientes',    singular: 'cliente',   titulo: 'Clientes',    saldo: 'Total por cobrar', docLabel: 'Cédula / RNC' },
  proveedores: { coleccion: 'proveedores', singular: 'proveedor', titulo: 'Proveedores', saldo: 'Total por pagar',  docLabel: 'RNC / Cédula' }
};
const datosContactos = { clientes: [], proveedores: [] };

// Saldo: lo que debe un cliente (ventas a crédito) o lo que se le debe a un
// proveedor (gastos en deuda). RD$0 si esas listas aún no están cargadas.
function saldoContacto(seccion, id) {
  if (seccion === 'clientes') return typeof window.saldoCliente === 'function' ? saldoCliente(id) : 0;
  return typeof window.saldoProveedor === 'function' ? saldoProveedor(id) : 0;
}
function celdaSaldo(monto) {
  return monto > 0
    ? `<span class="adm-saldo-debe"><i class="ti ti-clock"></i> ${fmtRD(monto)}</span>`
    : `<span class="adm-saldo-ok"><i class="ti ti-circle-check"></i> ${fmtRD(0)}</span>`;
}
const _contactosListos = {};
let contactoEditando = { seccion: null, id: null };

// Carga (una vez) y comparte la lista: Cotizaciones usa la de clientes
window.cargarContactos = function(seccion, forzar) {
  // Siempre se devuelve la lista ACTUAL (al crear/eliminar se reemplaza el array)
  if (_contactosListos[seccion] && !forzar) return _contactosListos[seccion].then(() => datosContactos[seccion]);
  _contactosListos[seccion] = (async () => {
    const listar = await esperarFuncion('adminListar');
    const lista = await listar(SECCIONES_CONTACTO[seccion].coleccion);
    if (lista === null) {
      _contactosListos[seccion] = null;   // permitir reintentar
      throw new Error('sin-permiso');
    }
    if (seccion === 'clientes') await sincronizarClientes(lista);
    // Nunca mostrar un nombre en blanco (quedaría como un espacio vacío en las listas)
    lista.forEach(c => {
      if (!String(c.nombre || '').trim()) c.nombre = (c.email || '').split('@')[0] || c.telefono || 'Sin nombre';
    });
    datosContactos[seccion] = lista.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es'));
    return datosContactos[seccion];
  })();
  return _contactosListos[seccion];
};

// ===========================
// SINCRONIZACIÓN AUTOMÁTICA DE CLIENTES
// 1) Cada cuenta registrada en la página pasa a Clientes con su celular
//    (las de hoy y las futuras: corre cada vez que se cargan los clientes).
// 2) Los clientes de Treinta se importan UNA sola vez.
// Si un nombre ya existe se completa (celular, correo), nunca se duplica ni
// se pisa lo que Eliana haya editado a mano.
// ===========================
const normNombre = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

async function sincronizarClientes(lista) {
  const porUid = new Map(lista.filter(c => c.uid).map(c => [c.uid, c]));
  const porNombre = new Map(lista.map(c => [normNombre(c.nombre), c]));
  const escrituras = [];   // [datos, id] para guardar en grupos
  let nuevos = 0;

  const agregar = (datos, id) => {
    const registro = { ...datos, id };
    lista.push(registro);
    if (datos.uid) porUid.set(datos.uid, registro);
    porNombre.set(normNombre(datos.nombre), registro);
    escrituras.push([datos, id]);
    nuevos++;
  };
  const completar = (c, datos) => {
    const cambios = {};
    Object.entries(datos).forEach(([k, v]) => { if (v && !c[k]) cambios[k] = v; });
    if (Object.keys(cambios).length) { Object.assign(c, cambios); escrituras.push([cambios, c.id]); }
  };

  // Cuentas que Eliana eliminó a propósito de Clientes: no se vuelven a agregar
  const config = await adminListar('config') || [];
  const excluidos = config.find(c => c.id === 'clientesExcluidos') || {};

  // 1) Cuentas de la página
  const usuarios = await adminListar('usuarios') || [];
  usuarios.forEach(u => {
    const uid = u.uid || u.id;
    const email = (u.email || '').toLowerCase();
    if (!uid || email === 'prettyroomrd@gmail.com' || excluidos[uid]) return;
    // Nombre de respaldo para cuentas registradas sin nombre
    const nombre = [u.nombre, u.apellido].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
      || email.split('@')[0] || (u.telefono || '').trim() || 'Cliente web';
    const existente = porUid.get(uid) || porNombre.get(normNombre(nombre));
    const datos = { uid, telefono: (u.telefono || '').trim(), email, nombre };
    if (existente) completar(existente, datos);
    else agregar({ nombre, ...datos, origen: 'web', creado: u.creadoEn || new Date().toISOString() }, 'web-' + uid);
  });

  // 2) Treinta (una sola vez, marcado en config/importaciones)
  const marcas = config.find(c => c.id === 'importaciones') || {};
  if (!marcas.clientesTreinta && Array.isArray(window.CLIENTES_TREINTA)) {
    window.CLIENTES_TREINTA.forEach(t => {
      const datosTreinta = { comprasTreinta: t.compras, gastadoTreinta: t.total, ultimaCompraTreinta: t.ultima };
      const existente = porNombre.get(normNombre(t.nombre));
      if (existente) completar(existente, datosTreinta);
      else agregar({ nombre: t.nombre, telefono: '', origen: 'treinta', ...datosTreinta, creado: new Date().toISOString() },
                   'treinta-' + normNombre(t.nombre).replace(/[^a-z0-9]+/g, '-'));
    });
    escrituras.push([{ clientesTreinta: true }, 'importaciones', 'config']);
  }

  if (!escrituras.length) return;
  for (let i = 0; i < escrituras.length; i += 10) {
    await Promise.all(escrituras.slice(i, i + 10).map(([datos, id, col]) => adminGuardar(col || 'clientes', datos, id)));
  }
  if (nuevos) admAviso(`${nuevos} ${nuevos === 1 ? 'cliente agregado' : 'clientes agregados'} automáticamente`);
}

function iniciarSeccionContactos(seccion) {
  document.getElementById(`${seccion}Buscar`).addEventListener('input', () => renderContactos(seccion));
  recargarContactos(seccion);
}

async function recargarContactos(seccion) {
  try {
    // Ventas (saldo de clientes) o gastos (saldo de proveedores); si fallan, el saldo queda en RD$0
    const saldos = seccion === 'clientes'
      ? (window.cargarVentas ? cargarVentas().catch(() => []) : null)
      : (window.cargarGastos ? cargarGastos().catch(() => []) : null);
    await Promise.all([cargarContactos(seccion, true), saldos]);
    renderContactos(seccion);
  } catch (e) {
    document.getElementById(`${seccion}Tabla`).innerHTML =
      `<tr><td colspan="5" class="tabla-vacia">No se pudo cargar la lista. Revisa que las reglas de Firestore permitan la colección "${SECCIONES_CONTACTO[seccion].coleccion}".</td></tr>`;
  }
}

function renderContactos(seccion) {
  const cfg = SECCIONES_CONTACTO[seccion];
  const todos = datosContactos[seccion];
  const q = document.getElementById(`${seccion}Buscar`).value.trim().toLowerCase();
  const qDigitos = q.replace(/\D/g, '');
  const lista = !q ? todos : todos.filter(c =>
    (c.nombre || '').toLowerCase().includes(q) ||
    (c.documento || '').toLowerCase().includes(q) ||
    (qDigitos.length >= 3 && (c.telefono || '').replace(/\D/g, '').includes(qDigitos))
  );

  document.getElementById(`${seccion}Total`).textContent = todos.length;
  // Saldo: sin registro de deudas todavía, siempre RD$0
  document.getElementById(`${seccion}Saldo`).textContent = fmtRD(todos.reduce((t, c) => t + saldoContacto(seccion, c.id), 0));

  const tbody = document.getElementById(`${seccion}Tabla`);
  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="tabla-vacia">${todos.length
      ? 'No hay resultados para esa búsqueda.'
      : `Aún no tienes ${cfg.titulo.toLowerCase()}. Toca <strong>Crear ${cfg.singular}</strong> para agregar el primero.`}</td></tr>`;
    return;
  }

  tbody.innerHTML = lista.map(c => {
    const wa = numeroWhatsApp(c.telefono);
    return `
    <tr>
      <td data-label="Nombre"><strong class="adm-tabla-nombre">${escHTML(c.nombre)}</strong>${c.origen === 'web' ? '<span class="adm-origen adm-origen-web">Cuenta web</span>' : c.origen === 'treinta' ? '<span class="adm-origen">Treinta</span>' : ''}</td>
      <td data-label="Celular">${c.telefono
        ? (wa ? `<a href="https://wa.me/${wa}" target="_blank" rel="noopener" class="tel-link"><i class="ti ti-brand-whatsapp"></i> ${escHTML(c.telefono)}</a>` : escHTML(c.telefono))
        : '<span class="adm-tenue">—</span>'}</td>
      <td data-label="Documento">${c.documento ? escHTML(c.documento) : '<span class="adm-tenue">—</span>'}</td>
      <td data-label="${cfg.saldo}">${celdaSaldo(saldoContacto(seccion, c.id))}</td>
      <td data-label="" class="adm-td-accion">
        <div class="deuda-acciones">
          <button class="adm-link-btn" onclick="abrirContacto('${seccion}','${c.id}')"><i class="ti ti-eye"></i> Detalle</button>
          <button class="adm-icono-btn adm-icono-borrar" onclick="eliminarContactoPorId('${seccion}','${c.id}')" title="Eliminar" aria-label="Eliminar"><i class="ti ti-trash"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

// --- Modal crear / ver detalle ---
window.abrirContacto = function(seccion, id) {
  const cfg = SECCIONES_CONTACTO[seccion];
  contactoEditando = { seccion, id: id || null };
  const c = id ? datosContactos[seccion].find(x => x.id === id) : null;

  document.getElementById('contactoTitulo').textContent = c ? c.nombre : `Crear ${cfg.singular}`;
  document.getElementById('contactoDocLabel').textContent = cfg.docLabel;
  document.getElementById('contactoNombre').value = c ? (c.nombre || '') : '';
  document.getElementById('contactoTelefono').value = c ? (c.telefono || '') : '';
  document.getElementById('contactoDocumento').value = c ? (c.documento || '') : '';
  document.getElementById('contactoEmail').value = c ? (c.email || '') : '';
  document.getElementById('contactoDireccion').value = c ? (c.direccion || '') : '';
  document.getElementById('contactoNotas').value = c ? (c.notas || '') : '';
  document.getElementById('contactoMsg').style.display = 'none';

  // Resumen solo al ver uno existente
  const resumen = document.getElementById('contactoResumen');
  if (c) {
    const wa = numeroWhatsApp(c.telefono);
    resumen.innerHTML = `
      <div class="adm-resumen-item"><span>${cfg.saldo}</span><strong>${fmtRD(saldoContacto(seccion, c.id))}</strong></div>
      <div class="adm-resumen-item"><span>Creado</span><strong>${fmtFecha(c.creado)}</strong></div>
      ${c.comprasTreinta ? `<div class="adm-resumen-item"><span>Compras en Treinta</span><strong>${c.comprasTreinta} · ${fmtRD(c.gastadoTreinta)}</strong></div>` : ''}
      ${wa ? `<a class="adm-resumen-wa" href="https://wa.me/${wa}" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp"></i> Escribir</a>` : ''}`;
    resumen.style.display = '';
  } else {
    resumen.style.display = 'none';
  }
  document.getElementById('contactoEliminar').style.display = c ? '' : 'none';
  document.getElementById('contactoGuardar').innerHTML = `<i class="ti ti-device-floppy"></i> ${c ? 'Guardar cambios' : `Crear ${cfg.singular}`}`;
  document.getElementById('contactoModal').classList.add('open');
  if (!c) setTimeout(() => document.getElementById('contactoNombre').focus(), 50);
};

window.cerrarContacto = function() {
  document.getElementById('contactoModal').classList.remove('open');
};

window.guardarContacto = async function() {
  const { seccion, id } = contactoEditando;
  const cfg = SECCIONES_CONTACTO[seccion];
  const msg = document.getElementById('contactoMsg');
  const btn = document.getElementById('contactoGuardar');
  const val = campo => document.getElementById(campo).value.trim();

  const datos = {
    nombre: val('contactoNombre'),
    telefono: val('contactoTelefono'),
    documento: val('contactoDocumento'),
    email: val('contactoEmail').toLowerCase(),
    direccion: val('contactoDireccion'),
    notas: val('contactoNotas')
  };
  const error = t => { msg.innerHTML = `<i class="ti ti-alert-circle"></i> ${t}`; msg.className = 'auth-error'; msg.style.display = 'flex'; };
  if (!datos.nombre) return error('El nombre es obligatorio.');
  if (datos.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email)) return error('El correo no parece válido.');

  btn.disabled = true;
  const nuevoId = await adminGuardar(cfg.coleccion, datos, id);
  btn.disabled = false;
  if (!nuevoId) return error('No se pudo guardar. Revisa tu conexión o las reglas de Firestore.');

  const lista = datosContactos[seccion];
  const idx = lista.findIndex(x => x.id === nuevoId);
  const registro = { ...(idx >= 0 ? lista[idx] : { creado: new Date().toISOString() }), ...datos, id: nuevoId };
  if (idx >= 0) lista[idx] = registro; else lista.push(registro);
  lista.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es'));
  renderContactos(seccion);
  cerrarContacto();
  admAviso(id ? 'Cambios guardados' : `${cfg.singular[0].toUpperCase() + cfg.singular.slice(1)} creado`);
  document.dispatchEvent(new CustomEvent('contactos-cambiaron', { detail: { seccion } }));
};

// Elimina de Firebase y del panel SOLO en esta sección (borrar un cliente no
// toca Suscriptores ni la cuenta de la página, y viceversa).
window.eliminarContacto = function() {
  const { seccion, id } = contactoEditando;
  return eliminarContactoPorId(seccion, id);
};

window.eliminarContactoPorId = async function(seccion, id) {
  const cfg = SECCIONES_CONTACTO[seccion];
  const c = datosContactos[seccion].find(x => x.id === id);
  if (!c) return;
  const aviso = c.uid
    ? '\n\nTiene cuenta en la página: su cuenta y sus pedidos NO se borran, solo deja de aparecer en Clientes.'
    : '';
  if (!confirm(`¿Eliminar a "${c.nombre}" de ${cfg.titulo.toLowerCase()}?${aviso}\n\nEsta acción no se puede deshacer.`)) return;
  // Si viene de una cuenta web, se anota para que la sincronización no la vuelva a crear
  if (seccion === 'clientes' && c.uid && !(await adminGuardar('config', { [c.uid]: true }, 'clientesExcluidos'))) {
    return alert('No se pudo eliminar. Revisa tu conexión.');
  }
  const ok = await adminEliminar(cfg.coleccion, id);
  if (!ok) return alert('No se pudo eliminar.');
  datosContactos[seccion] = datosContactos[seccion].filter(x => x.id !== id);
  renderContactos(seccion);
  cerrarContacto();
  admAviso(`${cfg.singular[0].toUpperCase() + cfg.singular.slice(1)} eliminado`);
  document.dispatchEvent(new CustomEvent('contactos-cambiaron', { detail: { seccion } }));
};

registrarVista('clientes',    { titulo: 'Clientes',    init: () => iniciarSeccionContactos('clientes') });
registrarVista('proveedores', { titulo: 'Proveedores', init: () => iniciarSeccionContactos('proveedores') });
