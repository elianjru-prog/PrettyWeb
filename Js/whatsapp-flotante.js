// ===========================
// PRETTY ROOM - WHATSAPP-FLOTANTE.JS
// Botón flotante de WhatsApp, visible en todas las páginas públicas.
// ===========================
(function () {
  const WHATSAPP = "18096305624";
  const MENSAJE  = "Hola Pretty Room 🌸 tengo una pregunta.";

  const css = document.createElement("style");
  css.textContent = `
    .pr-wa-flotante{
      position:fixed; bottom:20px; right:20px; z-index:900;
      width:50px; height:50px; border-radius:50%;
      background:#25D366; color:#fff;
      display:flex; align-items:center; justify-content:center;
      font-size:24px; text-decoration:none;
      box-shadow:0 4px 14px rgba(37,211,102,.35);
      transition:transform .2s, box-shadow .2s;
    }
    .pr-wa-flotante:hover{ transform:scale(1.08); box-shadow:0 8px 28px rgba(37,211,102,.55); }
    .pr-wa-flotante:active{ transform:scale(.95); }
    .pr-wa-flotante i{ line-height:1; position:relative; z-index:1; }
    @keyframes prWaPulso{
      0%{ box-shadow:0 0 0 0 rgba(37,211,102,.55); }
      70%{ box-shadow:0 0 0 14px rgba(37,211,102,0); }
      100%{ box-shadow:0 0 0 0 rgba(37,211,102,0); }
    }
    .pr-wa-flotante::before{
      content:""; position:absolute; inset:0; border-radius:50%;
      animation:prWaPulso 2.4s ease-out infinite;
    }
    /* Si el panel del carrito está abierto, el botón estorba: se oculta */
    body:has(.cart-panel.open) .pr-wa-flotante{ opacity:0; pointer-events:none; }
    @media (max-width:600px){
      .pr-wa-flotante{ bottom:16px; right:16px; width:52px; height:52px; font-size:25px; }
    }
    @media (prefers-reduced-motion: reduce){
      .pr-wa-flotante::before{ animation:none; }
    }
    @media print{ .pr-wa-flotante{ display:none !important; } }
  `;
  document.head.appendChild(css);

  const btn = document.createElement("a");
  btn.className = "pr-wa-flotante";
  btn.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(MENSAJE);
  btn.target = "_blank";
  btn.rel = "noopener noreferrer";
  btn.setAttribute("aria-label", "Escríbenos por WhatsApp");
  btn.innerHTML = `<i class="ti ti-brand-whatsapp"></i>`;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => document.body.appendChild(btn));
  } else {
    document.body.appendChild(btn);
  }
})();
