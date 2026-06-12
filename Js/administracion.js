// ===========================
// PRETTY ROOM - ADMIN.JS
// ===========================

let suscriptoresData = [];

window.adminAcceso = async function(email) {
  document.getElementById('adminCargando').style.display = 'none';
  document.getElementById('adminPanel').style.display = 'block';
  cargarSuscriptores();
};

window.adminDenegado = function() {
  document.getElementById('adminCargando').style.display = 'none';
  document.getElementById('adminPanel').style.display = 'none';
  document.getElementById('adminDenegado').style.display = 'flex';
};

async function cargarSuscriptores() {
  if (typeof window.obtenerSuscriptores !== 'function') {
    setTimeout(cargarSuscriptores, 300);
    return;
  }
  suscriptoresData = await window.obtenerSuscriptores();
  renderTabla(suscriptoresData);
  renderStats(suscriptoresData);
}

function renderStats(lista) {
  document.getElementById('statTotal').textContent = lista.length;
  document.getElementById('statRegistro').textContent = lista.filter(s => s.origen === 'registro').length;
  document.getElementById('statNewsletter').textContent = lista.filter(s => s.origen === 'newsletter').length;
}

function formatearFecha(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('es-DO', { day: '2-digit', month: 'short', year: 'numeric' });
}

function renderTabla(lista) {
  const tbody = document.getElementById('tablaSuscriptores');
  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="tabla-vacia">Aún no hay suscriptores.</td></tr>`;
    return;
  }
  tbody.innerHTML = lista.map(s => `
    <tr>
      <td>${s.email}</td>
      <td>${s.nombre || '-'}</td>
      <td><span class="origen-tag origen-${s.origen}">${s.origen === 'registro' ? 'Registro' : 'Newsletter'}</span></td>
      <td>${formatearFecha(s.fecha)}</td>
    </tr>
  `).join('');
}

// --- BUSCAR EN TABLA ---
document.addEventListener('DOMContentLoaded', () => {
  const buscar = document.getElementById('tablaBuscar');
  if (buscar) {
    buscar.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase();
      const filtrados = suscriptoresData.filter(s =>
        s.email.toLowerCase().includes(q) || (s.nombre || '').toLowerCase().includes(q)
      );
      renderTabla(filtrados);
    });
  }
});

// --- DESCARGAR CSV PARA BREVO ---
window.descargarCSV = function() {
  if (suscriptoresData.length === 0) {
    alert('No hay suscriptores para exportar.');
    return;
  }

  // Formato compatible con Brevo: EMAIL, FIRSTNAME
  const filas = [['EMAIL', 'FIRSTNAME', 'SMS']];
  suscriptoresData.forEach(s => {
    filas.push([s.email, s.nombre || '', '']);
  });

  const csv = filas.map(fila =>
    fila.map(celda => `"${String(celda).replace(/"/g, '""')}"`).join(',')
  ).join('\n');

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const fecha = new Date().toISOString().split('T')[0];
  link.download = `pretty-room-suscriptores-${fecha}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// ===========================
// PESTAÑAS DEL PANEL
// ===========================
window.adminCambiarTab = function(tab) {
  document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`.admin-tab-btn[data-tab="${tab}"]`).classList.add('active');
  document.querySelectorAll('.admin-tab-content').forEach(c => c.style.display = 'none');
  document.getElementById('tab-' + tab).style.display = '';

  if (tab === 'imagenes' && !window._imgInicializado) {
    window._imgInicializado = true;
    inicializarPanelImagenes();
  }
};

// ===========================
// PANEL DE IMÁGENES
// ===========================
let imagenesFirebase = {};
let filtroImg = { marca: 'todos', estado: 'todos', buscar: '' };

async function inicializarPanelImagenes() {
  // Esperar a que PRODUCTOS esté disponible
  if (!window.PRODUCTOS) {
    setTimeout(inicializarPanelImagenes, 200);
    return;
  }

  // Cargar imágenes guardadas en Firebase
  if (typeof window.obtenerImagenesProductos === 'function') {
    imagenesFirebase = await window.obtenerImagenesProductos();
    // Aplicarlas a PRODUCTOS
    window.PRODUCTOS.forEach(p => {
      if (imagenesFirebase[p.id]) p.imagen = imagenesFirebase[p.id];
    });
  }

  // Llenar dropdown de marcas
  const select = document.getElementById('filtroImgMarca');
  const marcas = [...new Set(window.PRODUCTOS.map(p => p.marca))].sort();
  marcas.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m;
    select.appendChild(opt);
  });

  // Conectar filtros
  select.addEventListener('change', e => { filtroImg.marca = e.target.value; renderImg(); });
  document.getElementById('filtroImgEstado').addEventListener('change', e => { filtroImg.estado = e.target.value; renderImg(); });
  document.getElementById('filtroImgBuscar').addEventListener('input', e => { filtroImg.buscar = e.target.value.toLowerCase(); renderImg(); });

  renderImg();
}

function renderImg() {
  const grid = document.getElementById('imgGrid');
  const productos = window.PRODUCTOS || [];

  // Estadísticas
  const total = productos.length;
  const con = productos.filter(p => p.imagen).length;
  const sin = total - con;
  document.getElementById('statImgTotal').textContent = total;
  document.getElementById('statImgCon').textContent = con;
  document.getElementById('statImgSin').textContent = sin;

  // Filtrar
  let lista = productos;
  if (filtroImg.marca !== 'todos') lista = lista.filter(p => p.marca === filtroImg.marca);
  if (filtroImg.estado === 'sin') lista = lista.filter(p => !p.imagen);
  if (filtroImg.estado === 'con') lista = lista.filter(p => p.imagen);
  if (filtroImg.buscar) lista = lista.filter(p =>
    p.nombre.toLowerCase().includes(filtroImg.buscar) ||
    p.marca.toLowerCase().includes(filtroImg.buscar)
  );

  if (lista.length === 0) {
    grid.innerHTML = '<p style="padding:24px;color:var(--gray-400);text-align:center;">No hay productos con esos filtros.</p>';
    return;
  }

  grid.innerHTML = lista.map(p => `
    <div class="img-card" data-id="${p.id}">
      <div class="img-card-preview">
        ${p.imagen
          ? `<img src="${p.imagen}" alt="${p.nombre}" />`
          : `<div class="img-card-vacio"><i class="ti ti-photo-off"></i><span>Sin imagen</span></div>`}
      </div>
      <div class="img-card-info">
        <span class="img-card-marca">${p.marca}</span>
        <h4>${p.nombre}</h4>
        <div class="img-card-form">
          <input type="text" class="img-card-input"
                 id="img-input-${p.id}"
                 value="${p.imagen || ''}"
                 placeholder="Pega aquí la URL de la imagen..."/>
          <button class="img-card-btn" onclick="guardarImg('${p.id}')">
            <i class="ti ti-device-floppy"></i> Guardar
          </button>
        </div>
        <span class="img-card-msg" id="img-msg-${p.id}"></span>
      </div>
    </div>
  `).join('');
}

window.guardarImg = async function(productoId) {
  const input = document.getElementById('img-input-' + productoId);
  const msg = document.getElementById('img-msg-' + productoId);
  const url = input.value.trim();

  if (!url) {
    msg.textContent = '⚠️ Pega una URL primero';
    msg.style.color = '#b91c1c';
    return;
  }

  msg.textContent = 'Guardando...';
  msg.style.color = 'var(--gray-400)';

  if (typeof window.guardarImagenProducto !== 'function') {
    msg.textContent = '❌ Error de conexión';
    msg.style.color = '#b91c1c';
    return;
  }

  const ok = await window.guardarImagenProducto(productoId, url);
  if (ok) {
    // Actualizar el producto en memoria
    const p = window.PRODUCTOS.find(x => x.id === productoId);
    if (p) p.imagen = url;
    imagenesFirebase[productoId] = url;

    msg.textContent = '✓ Guardado';
    msg.style.color = '#15803d';

    // Actualizar la vista previa
    const card = document.querySelector(`.img-card[data-id="${productoId}"] .img-card-preview`);
    if (card) {
      card.innerHTML = `<img src="${url}" alt="${p.nombre}" />`;
    }

    setTimeout(() => { msg.textContent = ''; renderImg(); }, 1500);
  } else {
    msg.textContent = '❌ Error al guardar';
    msg.style.color = '#b91c1c';
  }
};