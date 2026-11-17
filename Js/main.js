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
    const input = document.getElementById('newsletterEmail');
    const boton = newsletterForm.querySelector('button[type="submit"]');
    const email = input.value.trim();
    if (!email) return;

    // Límite en el navegador: máximo 3 intentos por hora (Firebase valida el resto)
    let envios = [];
    try { envios = (JSON.parse(localStorage.getItem('pr_newsletter_envios')) || []).filter(t => Date.now() - t < 3600000); } catch (err) { /* sin localStorage */ }
    if (envios.length >= 3) {
      let aviso = newsletterForm.parentNode.querySelector('.newsletter-error');
      if (!aviso) {
        aviso = document.createElement('p');
        aviso.className = 'newsletter-error';
        newsletterForm.after(aviso);
      }
      aviso.textContent = 'Ya intentaste varias veces. Intenta de nuevo en un rato.';
      return;
    }
    try { localStorage.setItem('pr_newsletter_envios', JSON.stringify([...envios, Date.now()])); } catch (err) { /* sin localStorage */ }

    boton.disabled = true;
    boton.textContent = 'Suscribiendo...';
    const resultado = typeof window.suscribirNewsletter === 'function'
      ? await window.suscribirNewsletter(email)
      : false;

    if (resultado === false) {
      boton.disabled = false;
      boton.textContent = 'Suscribirme';
      let aviso = newsletterForm.parentNode.querySelector('.newsletter-error');
      if (!aviso) {
        aviso = document.createElement('p');
        aviso.className = 'newsletter-error';
        newsletterForm.after(aviso);
      }
      aviso.textContent = 'No pudimos guardar tu correo. Revisa tu conexión e intenta de nuevo.';
      return;
    }

    // Tarjeta de confirmación en lugar del formulario
    const gracias = document.createElement('div');
    gracias.className = 'newsletter-gracias';
    gracias.setAttribute('role', 'status');
    gracias.innerHTML = `
      <span class="newsletter-gracias-icono"><i class="ti ti-check"></i></span>
      <strong>${resultado === 'existe' ? '¡Ya estabas suscrita!' : '¡Ya eres parte de la comunidad!'}</strong>
      <p>Te enviaremos ofertas y novedades a <b></b></p>`;
    gracias.querySelector('b').textContent = email.toLowerCase();
    const nota = newsletterForm.parentNode.querySelector('.newsletter-note');
    const error = newsletterForm.parentNode.querySelector('.newsletter-error');
    if (nota) nota.remove();
    if (error) error.remove();
    newsletterForm.replaceWith(gracias);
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