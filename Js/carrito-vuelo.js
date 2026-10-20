// ===========================
// PRETTY ROOM - CARRITO-VUELO.JS
// Animación: la foto del producto vuela DIRECTO a la bolsita y, justo cuando
// cae, la bolsita crece un poquito y el número cambia (las dos cosas a la vez).
// Se engancha por delegación, así funciona también con las tarjetas
// que se renderizan después (catálogo, carruseles, favoritos, búsqueda).
// ===========================
(function () {
  const css = document.createElement("style");
  css.textContent = `
    .pr-vuelo-img{
      position:fixed; z-index:3000; pointer-events:none;
      object-fit:contain; background:var(--white,#fff); padding:6px;
      border-radius:18px;
      box-shadow:0 12px 30px rgba(168,111,106,.32);
      transform-origin:center center;
      will-change:transform, opacity;
    }
    @keyframes prBolsaRecibe{
      0%  { transform:scale(1); }
      35% { transform:scale(1.14); }
      65% { transform:scale(.96); }
      100%{ transform:scale(1); }
    }
    .cart-btn.pr-cart-bump{ animation:prBolsaRecibe .42s cubic-bezier(.3,.7,.4,1); }
  `;
  document.head.appendChild(css);

  const DURACION = 620;

  function aterrizar(destino) {
    window._vueloCarrito = Math.max(0, (window._vueloCarrito || 1) - 1) || false;
    if (typeof window.pintarBadgesCarrito === "function") window.pintarBadgesCarrito();
    if (typeof window.animarBadgeCarrito === "function") window.animarBadgeCarrito();
    destino.classList.remove("pr-cart-bump");
    void destino.offsetWidth;            // reinicia la animación si se agrega varias veces seguidas
    destino.classList.add("pr-cart-bump");
    setTimeout(() => destino.classList.remove("pr-cart-bump"), 450);
  }

  function volar(imgEl, destino) {
    const r1 = imgEl.getBoundingClientRect();
    const r2 = destino.getBoundingClientRect();
    if (!r1.width || !r2.width) return false;

    // La foto vuela como un cuadro (no gigante): como mucho 120 px
    const lado = Math.min(120, r1.width, r1.height);
    const x0 = r1.left + r1.width / 2 - lado / 2;
    const y0 = r1.top + r1.height / 2 - lado / 2;
    const clone = imgEl.cloneNode(true);
    clone.removeAttribute("loading");
    clone.className = "pr-vuelo-img";
    Object.assign(clone.style, { left: x0 + "px", top: y0 + "px", width: lado + "px", height: lado + "px" });
    document.body.appendChild(clone);

    // Centro a centro: línea recta hacia la bolsita
    const dx = (r2.left + r2.width / 2) - (x0 + lado / 2);
    const dy = (r2.top + r2.height / 2) - (y0 + lado / 2);
    const escalaFinal = 26 / lado;

    const anim = clone.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1, borderRadius: "18px" },
      { transform: `translate(${dx * .55}px, ${dy * .55}px) scale(.62)`, opacity: 1, borderRadius: "40%", offset: .55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${escalaFinal})`, opacity: .85, borderRadius: "50%" }
    ], { duration: DURACION, easing: "cubic-bezier(.45,.05,.6,1)", fill: "forwards" });

    anim.onfinish = () => { clone.remove(); aterrizar(destino); };
    return true;
  }

  // En fase de captura: corre ANTES de que el botón agregue el producto, así
  // cart.js sabe que hay un vuelo en camino y deja el número para la llegada.
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-add-cart");
    if (!btn || btn.disabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const card = btn.closest(".product-card");
    const img  = card ? card.querySelector(".product-img img") : null;
    // La bolsita visible (en celular puede haber más de una en el HTML)
    const destino = [...document.querySelectorAll(".cart-btn")].find(b => b.offsetParent !== null);
    if (!img || !destino || !img.complete) return;

    window._vueloCarrito = (window._vueloCarrito || 0) + 1;
    if (!volar(img, destino)) { window._vueloCarrito = Math.max(0, window._vueloCarrito - 1) || false; return; }
    // Seguro: si por algo la animación no termina, el número se actualiza igual
    setTimeout(() => {
      if (window._vueloCarrito && typeof window.pintarBadgesCarrito === "function") {
        window._vueloCarrito = false;
        window.pintarBadgesCarrito();
      }
    }, DURACION + 800);
  }, true);
})();
