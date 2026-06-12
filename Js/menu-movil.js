// ===========================
// PRETTY ROOM - MENÚ MÓVIL
// Inyecta un botón hamburguesa + drawer lateral en todas las páginas
// ===========================

(function () {
  document.addEventListener('DOMContentLoaded', function () {
    const navbar = document.querySelector('.navbar');
    const navbarLeft = document.querySelector('.navbar-left');
    if (!navbar || !navbarLeft) return;

    // Si no hay nav-links (páginas simples como auth/admin), no hacer nada
    const navLinks = navbarLeft.querySelector('.nav-links');
    if (!navLinks) return;

    // 1. Crear el botón hamburguesa
    const toggle = document.createElement('button');
    toggle.className = 'nav-toggle';
    toggle.setAttribute('aria-label', 'Abrir menú');
    toggle.innerHTML = '<i class="ti ti-menu-2"></i>';
    navbarLeft.insertBefore(toggle, navbarLeft.firstChild);

    // 2. Crear el overlay
    const overlay = document.createElement('div');
    overlay.className = 'mobile-menu-overlay';
    document.body.appendChild(overlay);

    // 3. Crear el menú lateral
    const menu = document.createElement('aside');
    menu.className = 'mobile-menu';
    menu.innerHTML = `
      <div class="mobile-menu-header">
        <a href="index.html" class="logo">Pretty<span>Room</span></a>
        <button class="mobile-menu-close" aria-label="Cerrar"><i class="ti ti-x"></i></button>
      </div>
      <nav>
        <a href="catalogo.html?categoria=solar">Protección Solar</a>
        <a href="catalogo.html?categoria=acne">Anti-acné</a>
        <a href="catalogo.html?categoria=hidratacion">Hidratación</a>
        <a href="catalogo.html?categoria=serums">Sérums</a>
        <a href="catalogo.html?categoria=limpieza">Limpieza</a>
        <a href="catalogo.html">Ver todo el catálogo</a>
      </nav>
      <div class="mobile-menu-section">Mi cuenta</div>
      <nav>
        <a href="perfil.html">Mi perfil</a>
        <a href="pedidos.html">Mis pedidos</a>
        <a href="favoritos.html">Favoritos</a>
        <a href="canjear.html">Pretty Puntos</a>
      </nav>
    `;
    document.body.appendChild(menu);

    // 4. Funciones abrir/cerrar
    function abrir() {
      menu.classList.add('open');
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function cerrar() {
      menu.classList.remove('open');
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }

    toggle.addEventListener('click', abrir);
    overlay.addEventListener('click', cerrar);
    menu.querySelector('.mobile-menu-close').addEventListener('click', cerrar);
  });
})();
