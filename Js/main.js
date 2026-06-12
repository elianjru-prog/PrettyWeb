// ===========================
// PRETTY ROOM - MAIN.JS
// ===========================

// --- MENÚ MÓVIL ---
const menuToggle = document.getElementById('menuToggle');
const navLinks   = document.getElementById('navLinks');

if (menuToggle) {
  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });
}

// --- NEWSLETTER ---
const newsletterForm = document.getElementById('newsletterForm');
if (newsletterForm) {
  newsletterForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('newsletterEmail').value.trim();
    if (!email) return;

    // Guardar en Firebase
    if (typeof window.suscribirNewsletter === 'function') {
      await window.suscribirNewsletter(email);
    }

    newsletterForm.innerHTML = `
      <p style="color: var(--pink-600); font-weight: 500; font-size: 15px;">
        🌸 ¡Gracias! Te avisaremos de todas las novedades.
      </p>`;
  });
}

// --- Convierte "RD$1,500" en el número 1500 ---
function parsearPrecio(texto) {
  if (!texto) return 0;
  return parseInt(texto.replace(/[^0-9]/g, '')) || 0;
}

// --- BOTONES "AGREGAR AL CARRITO" ---
// Lee los datos del producto desde los atributos data- de la tarjeta,
// o si no existen, los lee directamente del HTML de la tarjeta.
window.conectarBotonesCarrito = function() {
  document.querySelectorAll('.btn-add-cart').forEach(btn => {
    if (btn.dataset.conectado === "true") return;
    if (btn.disabled) return; // productos agotados
    btn.dataset.conectado = "true";

    btn.addEventListener('click', () => {
      const card = btn.closest('.product-card');
      if (!card) return;

      const nombre = card.dataset.nombre || card.querySelector('h3')?.textContent.trim() || '';
      const precio = card.dataset.precio
        ? parseInt(card.dataset.precio)
        : parsearPrecio(card.querySelector('.price')?.textContent);

      const producto = {
        id:     card.dataset.id || nombre,   // usa el nombre como id único
        nombre: nombre,
        marca:  card.dataset.marca  || card.querySelector('.product-brand')?.textContent.trim() || '',
        precio: precio,
        imagen: card.dataset.imagen || card.querySelector('img')?.src || ''
      };

      if (typeof window.agregarAlCarrito === 'function') {
        window.agregarAlCarrito(producto);
      }

      // Feedback visual
      const textoOriginal = btn.textContent;
      btn.textContent = '✓ Agregado';
      btn.style.background = 'var(--pink-600)';
      btn.style.color = 'var(--white)';
      btn.style.borderColor = 'var(--pink-600)';
      setTimeout(() => {
        btn.textContent = textoOriginal;
        btn.style.background = '';
        btn.style.color = '';
        btn.style.borderColor = '';
      }, 1200);
    });
  });
};

document.addEventListener('DOMContentLoaded', () => {
  window.conectarBotonesCarrito();
});
window.conectarBotonesCarrito();