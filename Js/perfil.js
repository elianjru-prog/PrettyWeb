// ===========================
// PRETTY ROOM - PERFIL.JS
// ===========================

async function renderPerfil() {
  const cargando = document.getElementById('perfilCargando');
  const noLogin = document.getElementById('perfilNoLogin');
  const form = document.getElementById('perfilFormWrap');

  if (typeof window.obtenerPerfil !== 'function') {
    setTimeout(renderPerfil, 300);
    return;
  }

  cargando.style.display = 'none';

  if (!window._loggedIn) {
    noLogin.style.display = 'flex';
    return;
  }

  const datos = await window.obtenerPerfil();
  form.style.display = 'block';

  document.getElementById('perfilEmail').value = datos.email || '';
  document.getElementById('perfilNombre').value = datos.nombre || '';
  document.getElementById('perfilTelefono').value = datos.telefono || '';
  document.getElementById('perfilDireccion').value = datos.direccion || '';

  // Recién creada con Google: pedir el celular (Google no lo da)
  if (new URLSearchParams(location.search).get('nuevo') === '1' && !datos.telefono) {
    const msg = document.getElementById('perfilMsg');
    msg.innerHTML = '<i class="ti ti-sparkles"></i> ¡Bienvenida a Pretty Room! Agrega tu celular para coordinar tus pedidos por WhatsApp.';
    msg.className = 'auth-success';
    msg.style.display = 'flex';
    document.getElementById('perfilTelefono').focus();
  }

  // Cargar Prettypoints
  if (typeof window.obtenerPuntos === 'function') {
    const puntos = await window.obtenerPuntos();
    const el = document.getElementById('puntosValor');
    if (el) el.textContent = puntos.toLocaleString('es-DO');
  }
}

window.guardarPerfil = async function() {
  const btn = document.getElementById('btnGuardarPerfil');
  const msg = document.getElementById('perfilMsg');

  const nombre = document.getElementById('perfilNombre').value.trim();
  const telefono = document.getElementById('perfilTelefono').value.trim();
  const direccion = document.getElementById('perfilDireccion').value.trim();

  btn.disabled = true;
  btn.innerHTML = '<i class="ti ti-loader-2"></i> Guardando...';
  msg.style.display = 'none';

  const ok = await window.actualizarPerfil({ nombre, telefono, direccion });

  btn.disabled = false;
  btn.innerHTML = '<i class="ti ti-device-floppy"></i> Guardar cambios';

  if (ok) {
    msg.innerHTML = '<i class="ti ti-circle-check"></i> Datos guardados correctamente';
    msg.className = 'auth-success';
  } else {
    msg.innerHTML = '<i class="ti ti-alert-circle"></i> Error al guardar. Intenta de nuevo.';
    msg.className = 'auth-error';
  }
  msg.style.display = 'flex';
  setTimeout(() => { msg.style.display = 'none'; }, 3500);
};

// Detectar sesión con el evento confiable de firebase.js
document.addEventListener('sesion-verificada', () => {
  if (document.getElementById('perfilFormWrap')) renderPerfil();
});

// Por si el evento ya se disparó antes de cargar este script
if (window._authChecked) {
  if (document.getElementById('perfilFormWrap')) renderPerfil();
}