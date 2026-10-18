// ===========================
// PRETTY ROOM - CARRITO-VUELO.JS
// Animación: la imagen del producto "vuela" hacia la bolsita del carrito.
// Se engancha por delegación, así funciona también con las tarjetas
// que se renderizan después (catálogo, destacados, favoritos, búsqueda).
// ===========================
(function () {
  const css = document.createElement("style");
  css.textContent = `
    .pr-vuelo-img{
      position:fixed; z-index:3000; pointer-events:none;
      border-radius:var(--radius-sm, 8px); object-fit:contain;
      background:var(--white,#fff); padding:4px;
      box-shadow:0 8px 24px rgba(168,111,106,.28);
      transition:transform .55s cubic-bezier(.35,.1,.25,1), opacity .55s ease;
      transform-origin:top left;
    }
    @keyframes prCartBump{
      0%{ transform:scale(1); }
      45%{ transform:scale(1.22); }
      100%{ transform:scale(1); }
    }
    .cart-btn.pr-cart-bump{ animation:prCartBump .42s ease; }
  `;
  document.head.appendChild(css);

  function volar(imgEl, destino) {
    const r1 = imgEl.getBoundingClientRect();
    const r2 = destino.getBoundingClientRect();
    if (!r1.width || !r2.width) return;

    const clone = imgEl.cloneNode(true);
    clone.className = "pr-vuelo-img";
    clone.style.left   = r1.left + "px";
    clone.style.top    = r1.top + "px";
    clone.style.width  = r1.width + "px";
    clone.style.height = r1.height + "px";
    document.body.appendChild(clone);

    const destX = (r2.left + r2.width / 2) - (r1.left + r1.width / 2);
    const destY = (r2.top + r2.height / 2) - (r1.top + r1.height / 2);

    requestAnimationFrame(() => {
      clone.style.transform = `translate(${destX}px, ${destY}px) scale(.12)`;
      clone.style.opacity = "0.25";
    });

    setTimeout(() => {
      clone.remove();
      destino.classList.add("pr-cart-bump");
      setTimeout(() => destino.classList.remove("pr-cart-bump"), 420);
    }, 550);
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-add-cart");
    if (!btn || btn.disabled) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const card = btn.closest(".product-card");
    const img  = card ? card.querySelector(".product-img img") : null;
    // La bolsita visible más cercana (hay una por página, a veces en móvil otra)
    const destino = document.querySelector(".cart-btn");

    if (img && destino) volar(img, destino);
  });
})();
