// ===========================
// PRETTY ROOM - ADMIN-UI.JS
// Base del panel: navegación entre secciones, menú del celular y utilidades
// compartidas (formato de dinero y fechas, avisos). Cada sección vive en su
// propio archivo admin-<seccion>.js y se registra con registrarVista().
// ===========================

const ADMIN_VISTAS = {};          // nombre -> { titulo, init, mostrar, iniciada }
let vistaActual = null;

// Cada sección se registra aquí. init() corre una sola vez (la primera vez
// que se abre); mostrar() corre cada vez que se entra a la sección.
window.registrarVista = function(nombre, opciones) {
  ADMIN_VISTAS[nombre] = { titulo: '', init: null, mostrar: null, iniciada: false, ...opciones };
};

function nombreVistaDesdeHash() {
  const h = (location.hash || '').replace('#', '');
  return document.getElementById('vista-' + h) ? h : 'inicio';
}

window.adminIr = function(nombre) {
  if (!document.getElementById('vista-' + nombre)) nombre = 'inicio';
  document.querySelectorAll('.adm-vista').forEach(v => v.classList.toggle('activa', v.id === 'vista-' + nombre));
  document.querySelectorAll('.adm-nav a').forEach(a => a.classList.toggle('activo', a.dataset.vista === nombre));

  const v = ADMIN_VISTAS[nombre];
  const enlace = document.querySelector(`.adm-nav a[data-vista="${nombre}"]`);
  const titulo = (v && v.titulo) || (enlace ? enlace.textContent.trim() : '');
  document.getElementById('admBarraTitulo').textContent = titulo;
  document.title = `${titulo} | Pretty Room`;

  if (v) {
    if (!v.iniciada && typeof v.init === 'function') { v.iniciada = true; v.init(); }
    if (typeof v.mostrar === 'function') v.mostrar();
  }
  vistaActual = nombre;
  admMenuCerrar();
  window.scrollTo(0, 0);
};

// Navegar con el hash (#ventas) permite usar "atrás" y recargar sin perder la sección
window.addEventListener('hashchange', () => {
  if (document.getElementById('adminPanel').style.display !== 'none') adminIr(nombreVistaDesdeHash());
});

// --- Acceso (lo llama firebase.js al verificar la sesión) ---
window.adminAcceso = function(email) {
  document.getElementById('adminCargando').style.display = 'none';
  document.getElementById('adminDenegado').style.display = 'none';
  document.getElementById('adminPanel').style.display = '';
  adminIr(nombreVistaDesdeHash());
};

window.adminDenegado = function() {
  document.getElementById('adminCargando').style.display = 'none';
  document.getElementById('adminPanel').style.display = 'none';
  document.getElementById('adminDenegado').style.display = '';
};

// --- Menú del celular ---
window.admMenuAbrir = function() { document.body.classList.add('adm-menu-abierto'); };
window.admMenuCerrar = function() { document.body.classList.remove('adm-menu-abierto'); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') admMenuCerrar(); });

// ===========================
// UTILIDADES COMPARTIDAS
// ===========================
window.fmtRD = function(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  return (v < 0 ? '-' : '') + 'RD$' + abs.toLocaleString('es-DO', { minimumFractionDigits: abs % 1 ? 2 : 0, maximumFractionDigits: 2 });
};

window.fmtFecha = function(valor, conHora) {
  if (!valor) return '-';
  const d = valor.toDate ? valor.toDate() : new Date(valor);
  if (isNaN(d)) return '-';
  const op = { day: '2-digit', month: 'short', year: 'numeric' };
  if (conHora) { op.hour = '2-digit'; op.minute = '2-digit'; }
  return d.toLocaleDateString('es-DO', op);
};

// Escapa texto para meterlo en HTML sin riesgo (nombres de clientes, notas...)
window.escHTML = function(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
};
// Para pasar un dato como argumento dentro de onclick="f(...)": JSON escapa
// comillas y barras para JavaScript, y escHTML lo protege para el atributo.
// (escHTML solo NO basta: el navegador convierte &#39; otra vez en ' antes de ejecutar.)
window.jsArg = function(v) { return escHTML(JSON.stringify(String(v ?? ''))); };
// Enlace de imagen que viene de una clienta: solo https:// o fotos propias (Img/)
window.urlImagen = function(u) {
  u = String(u ?? '').trim();
  return /^(https:\/\/|Img\/)/i.test(u) ? escHTML(u) : '';
};
// Número que viene de una clienta: si no es número, 0
window.numSeguro = function(n) { const v = Number(n); return isFinite(v) ? v : 0; };

// Aviso flotante breve (usa los toasts de styles.css si existen)
window.admAviso = function(texto, tipo) {
  if (typeof window.mostrarToast === 'function') return window.mostrarToast(texto, { tipo: tipo || 'success' });
  let t = document.getElementById('admAviso');
  if (!t) {
    t = document.createElement('div');
    t.id = 'admAviso';
    t.className = 'adm-aviso';
    document.body.appendChild(t);
  }
  t.textContent = texto;
  t.dataset.tipo = tipo || 'success';
  t.classList.add('visible');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('visible'), 3200);
};

// Espera a que firebase.js (módulo) haya publicado una función en window
window.esperarFuncion = function(nombre) {
  return new Promise(resolve => {
    (function revisar() {
      if (typeof window[nombre] === 'function') resolve(window[nombre]);
      else setTimeout(revisar, 150);
    })();
  });
};

// Productos: la lista de Firestore manda (igual que catalogo.js). Se carga una
// sola vez y la comparten todas las secciones del panel.
let _productosListos = null;
window.cargarProductosAdmin = function() {
  if (_productosListos) return _productosListos;
  _productosListos = (async () => {
    const obtener = await esperarFuncion('obtenerProductos');
    const fb = await obtener();
    if (fb.length > 0) {
      const semillaPorId = {};
      window.PRODUCTOS.forEach(p => { semillaPorId[p.id] = p; });
      const fusionados = fb.map(f => {
        const semilla = semillaPorId[f.id];
        if (!semilla) return { ...f };
        const combinado = { ...semilla, ...f };
        if (!combinado.imagen && semilla.imagen) combinado.imagen = semilla.imagen;
        return combinado;
      });
      // Reemplazar el contenido sin cambiar la referencia del array
      window.PRODUCTOS.length = 0;
      fusionados.forEach(p => window.PRODUCTOS.push(p));
    }
    window.PRODUCTOS.forEach(p => { if (typeof p.stock === 'number') p.agotado = p.stock <= 0; });
    return window.PRODUCTOS;
  })();
  return _productosListos;
};
