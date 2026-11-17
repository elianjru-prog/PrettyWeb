// ===========================
// PRETTY ROOM - ADMIN: SUSCRIPTORES y ajuste de Prettypoints
// ===========================

let suscriptoresData = [];

async function cargarSuscriptores() {
  const obtener = await esperarFuncion('obtenerSuscriptores');
  suscriptoresData = await obtener();
  renderTablaSuscriptores(suscriptoresData);
  renderStatsSuscriptores(suscriptoresData);
}
window.recargarSuscriptores = cargarSuscriptores;

function renderStatsSuscriptores(lista) {
  document.getElementById('statTotal').textContent = lista.length;
  document.getElementById('statRegistro').textContent = lista.filter(s => s.origen === 'registro').length;
  document.getElementById('statNewsletter').textContent = lista.filter(s => s.origen === 'newsletter').length;
}

function renderTablaSuscriptores(lista) {
  const tbody = document.getElementById('tablaSuscriptores');
  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="tabla-vacia">Aún no hay suscriptores.</td></tr>`;
    return;
  }
  tbody.innerHTML = lista.map(s => `
    <tr>
      <td>${escHTML(s.email)}</td>
      <td>${escHTML(s.nombre || '-')}</td>
      <td>${s.telefono ? `<a href="https://wa.me/${s.telefono.replace(/\D/g,'')}" target="_blank" class="tel-link"><i class="ti ti-brand-whatsapp"></i> ${escHTML(s.telefono)}</a>` : '-'}</td>
      <td>
        ${s.uid
          ? `<span class="puntos-tag"><i class="ti ti-sparkles"></i> ${numSeguro(s.puntos)}</span>
             <button class="btn-ajustar-puntos" onclick="abrirAjustePuntos(${jsArg(s.uid)},${jsArg(s.nombre || s.email)},${numSeguro(s.puntos)})" title="Ajustar puntos"><i class="ti ti-edit"></i></button>`
          : '<span style="color:var(--gray-400);font-size:12px;">N/A</span>'}
      </td>
      <td><span class="origen-tag origen-${s.origen === 'registro' ? 'registro' : 'newsletter'}">${s.origen === 'registro' ? 'Registro' : 'Newsletter'}</span></td>
      <td>${fmtFecha(s.fecha)}</td>
      <td class="adm-td-accion"><button class="adm-icono-btn adm-icono-borrar" onclick="eliminarSuscriptor(${jsArg(s.docId)})" title="Eliminar suscriptor" aria-label="Eliminar"><i class="ti ti-trash"></i></button></td>
    </tr>
  `).join('');
}

registrarVista('suscriptores', {
  titulo: 'Suscriptores',
  init() {
    document.getElementById('tablaBuscar').addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase();
      renderTablaSuscriptores(suscriptoresData.filter(s =>
        s.email.toLowerCase().includes(q) || (s.nombre || '').toLowerCase().includes(q)
      ));
    });
    cargarSuscriptores();
  }
});

// --- ELIMINAR SUSCRIPTOR ---
// Borra el registro de la lista de suscriptores en Firebase (y sus duplicados
// con el mismo correo, para que no reaparezca). NO borra la cuenta de la
// página ni al cliente.
window.eliminarSuscriptor = async function(docId) {
  const s = suscriptoresData.find(x => x.docId === docId);
  if (!s) return;
  const aviso = s.uid ? '\n\nTiene cuenta en la página: su cuenta y sus Prettypoints NO se borran, solo sale de esta lista.' : '';
  if (!confirm(`¿Eliminar a ${s.email} de los suscriptores?${aviso}\n\nEsta acción no se puede deshacer.`)) return;
  const listar = await esperarFuncion('adminListar');
  const todos = await listar('suscriptores') || [];
  const email = (s.email || '').toLowerCase();
  const ids = [...new Set([docId, ...todos.filter(x => email && (x.email || '').toLowerCase() === email).map(x => x.id)])];
  const resultados = await Promise.all(ids.map(id => adminEliminar('suscriptores', id)));
  if (resultados.some(ok => !ok)) return alert('No se pudo eliminar. Revisa tu conexión.');
  suscriptoresData = suscriptoresData.filter(x => x.docId !== docId && (x.email || '').toLowerCase() !== email);
  const q = document.getElementById('tablaBuscar').value.toLowerCase();
  renderTablaSuscriptores(q ? suscriptoresData.filter(x => x.email.toLowerCase().includes(q) || (x.nombre || '').toLowerCase().includes(q)) : suscriptoresData);
  renderStatsSuscriptores(suscriptoresData);
  admAviso('Suscriptor eliminado');
};

// --- DESCARGAR CSV PARA BREVO ---
window.descargarCSV = function() {
  if (suscriptoresData.length === 0) {
    alert('No hay suscriptores para exportar.');
    return;
  }
  const filas = [['EMAIL', 'FIRSTNAME', 'SMS']];
  suscriptoresData.forEach(s => filas.push([s.email, s.nombre || '', s.telefono || '']));
  descargarArchivoCSV(filas, `pretty-room-suscriptores-${new Date().toISOString().split('T')[0]}.csv`);
};

// Genera y descarga un CSV (lo usan también otras secciones)
window.descargarArchivoCSV = function(filas, nombreArchivo) {
  const csv = filas.map(fila =>
    fila.map(celda => `"${String(celda ?? '').replace(/"/g, '""')}"`).join(',')
  ).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// ===========================
// AJUSTE DE PUNTOS
// ===========================
let puntosUid = null;
let puntosSaldo = 0;

window.abrirAjustePuntos = function(uid, nombre, saldoActual) {
  puntosUid = uid;
  puntosSaldo = saldoActual || 0;
  document.getElementById('puntosUsuarioNombre').textContent = nombre;
  document.getElementById('puntosSaldoActual').textContent = puntosSaldo;
  document.getElementById('puntosOperacion').value = 'sumar';
  document.getElementById('puntosCantidad').value = '';
  document.getElementById('puntosMotivo').value = '';
  document.getElementById('puntosMsg').style.display = 'none';
  document.getElementById('puntosModal').classList.add('open');
};

window.cerrarAjustePuntos = function() {
  document.getElementById('puntosModal').classList.remove('open');
};

window.guardarAjustePuntos = async function() {
  const msg = document.getElementById('puntosMsg');
  const btn = document.getElementById('btnGuardarPuntos');
  const operacion = document.getElementById('puntosOperacion').value;
  const cantidad = parseInt(document.getElementById('puntosCantidad').value);
  const motivo = document.getElementById('puntosMotivo').value.trim() || 'Ajuste manual';

  if (isNaN(cantidad) || cantidad < 0) {
    msg.innerHTML = '<i class="ti ti-alert-circle"></i> Ingresa una cantidad válida.';
    msg.className = 'auth-error';
    msg.style.display = 'flex';
    return;
  }

  let delta = 0;
  if (operacion === 'sumar') delta = cantidad;
  else if (operacion === 'restar') delta = -cantidad;
  else if (operacion === 'establecer') delta = cantidad - puntosSaldo;

  btn.disabled = true;
  btn.innerHTML = 'Guardando...';
  const nuevo = await window.adminAjustarPuntos(puntosUid, delta, motivo);
  btn.disabled = false;
  btn.innerHTML = '<i class="ti ti-device-floppy"></i> Guardar';

  if (nuevo !== null) {
    msg.innerHTML = `<i class="ti ti-circle-check"></i> Nuevo saldo: ${nuevo} puntos`;
    msg.className = 'auth-success';
    msg.style.display = 'flex';
    const s = suscriptoresData.find(x => x.uid === puntosUid);
    if (s) s.puntos = nuevo;
    renderTablaSuscriptores(suscriptoresData);
    setTimeout(cerrarAjustePuntos, 1200);
  } else {
    msg.innerHTML = '<i class="ti ti-alert-circle"></i> Error al ajustar puntos.';
    msg.className = 'auth-error';
    msg.style.display = 'flex';
  }
};
