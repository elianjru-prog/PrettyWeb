// ===========================
// PRETTY ROOM - SESION-NAVBAR.JS
// Componente compartido del menú de cuenta (navbar + links del footer).
// Antes vivía dentro de firebase.js mezclado con la lógica de datos;
// acá queda solo la UI, alimentada por el evento 'sesion-verificada'.
//
// Se carga como script clásico, así que su listener queda registrado
// antes de que firebase.js (type="module") dispare el evento.
// ===========================
(function () {

  function pintarSesionIniciada({ nombre, esAdmin }) {
    const btnCuenta     = document.getElementById('btnCuenta');
    const btnHeroCuenta = document.getElementById('btnHeroCuenta');
    const footerCuenta  = document.getElementById('footerCuentaLinks');

    const linkAdmin = esAdmin
      ? '<a href="admin.html"><i class="ti ti-shield-lock"></i> Panel admin</a><hr/>'
      : '';

    if (btnCuenta) {
      btnCuenta.outerHTML = `
        <div class="cuenta-menu" id="cuentaMenu">
          <button class="icon-btn cuenta-btn" onclick="toggleCuentaMenu()" aria-label="Mi cuenta">
            <i class="ti ti-user-check"></i>
          </button>
          <div class="cuenta-dropdown" id="cuentaDropdown">
            <p class="cuenta-nombre">Hola, <strong>${nombre}</strong> 👋</p>
            <hr/>
            ${linkAdmin}
            <a href="perfil.html"><i class="ti ti-user-circle"></i> Mi perfil</a>
            <a href="pedidos.html"><i class="ti ti-package"></i> Mis pedidos</a>
            <a href="favoritos.html"><i class="ti ti-heart"></i> Favoritos</a>
            <hr/>
            <button onclick="cerrarSesion()" class="btn-logout">
              <i class="ti ti-logout"></i> Cerrar sesión
            </button>
          </div>
        </div>`;
    }

    if (btnHeroCuenta) btnHeroCuenta.style.display = 'none';

    if (footerCuenta) {
      footerCuenta.innerHTML = `
        <li><a href="perfil.html">Mi perfil</a></li>
        <li><a href="pedidos.html">Mis pedidos</a></li>
        <li><a href="favoritos.html">Favoritos</a></li>
        <li><a href="#" onclick="cerrarSesion(); return false;">Cerrar sesión</a></li>
      `;
    }
  }

  function pintarSesionCerrada() {
    const btnCuenta     = document.getElementById('btnCuenta');
    const btnHeroCuenta = document.getElementById('btnHeroCuenta');
    const footerCuenta  = document.getElementById('footerCuentaLinks');

    if (btnCuenta) {
      btnCuenta.href = 'auth.html';
      btnCuenta.title = 'Iniciar sesión';
      btnCuenta.innerHTML = `<i class="ti ti-user"></i>`;
    }

    if (btnHeroCuenta) btnHeroCuenta.style.display = '';

    if (footerCuenta) {
      footerCuenta.innerHTML = `
        <li><a href="auth.html">Iniciar sesión</a></li>
        <li><a href="auth.html">Crear cuenta</a></li>
        <li><a href="pedidos.html">Mis pedidos</a></li>
        <li><a href="favoritos.html">Favoritos</a></li>
        <li><a href="perfil.html">Mi perfil</a></li>
      `;
    }
  }

  document.addEventListener('sesion-verificada', (e) => {
    const d = (e && e.detail) ? e.detail : { loggedIn: window._loggedIn };
    if (d.loggedIn) {
      pintarSesionIniciada({
        nombre:  d.nombre  || 'Mi cuenta',
        esAdmin: !!d.esAdmin
      });
    } else {
      pintarSesionCerrada();
    }
  });

  // El nombre real llega de Firestore después del primer render:
  // se actualiza solo ese texto, sin repintar el menú.
  document.addEventListener('nombre-usuario', (e) => {
    const nombre = e && e.detail ? e.detail.nombre : null;
    if (!nombre) return;
    const el = document.querySelector('#cuentaDropdown .cuenta-nombre strong');
    if (el) el.textContent = nombre;
  });

  // --- Abrir/cerrar el desplegable ---
  window.toggleCuentaMenu = function () {
    const dropdown = document.getElementById('cuentaDropdown');
    if (dropdown) dropdown.classList.toggle('open');
  };

  document.addEventListener('click', (e) => {
    const menu = document.getElementById('cuentaMenu');
    if (menu && !menu.contains(e.target)) {
      const dropdown = document.getElementById('cuentaDropdown');
      if (dropdown) dropdown.classList.remove('open');
    }
  });

})();
