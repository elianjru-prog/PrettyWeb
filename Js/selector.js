// ===========================
// PRETTY ROOM - SELECTOR.JS
// Desplegables con diseño propio (redondeados, suaves, con ✓) en lugar de la
// lista nativa del navegador. El <select> original sigue ahí por dentro: el
// resto del código lo lee y escribe igual (value, onchange...) sin cambios.
// En celulares/tabletas se deja el selector del sistema (es el más cómodo).
// ===========================
(function () {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const nativo = {
    value: Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value'),
    selectedIndex: Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex')
  };
  let abierto = null;   // { select, boton, lista, activo }
  const medidor = document.createElement('canvas').getContext('2d');

  function textoOpcion(select) {
    const op = select.options[select.selectedIndex];
    return op ? op.text : '';
  }

  // Ancho = la opción más larga (como el select nativo), aunque esté oculto
  function anchoNecesario(select, boton) {
    const cs = getComputedStyle(boton);
    medidor.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    let max = 0;
    for (const op of select.options) max = Math.max(max, medidor.measureText(op.text).width);
    return Math.ceil(max + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 30);
  }

  function refrescar(select) {
    const sel = select._sel;
    if (!sel) return;
    sel.texto.textContent = textoOpcion(select) || ' ';
    sel.boton.disabled = select.disabled;
    if (!sel.anchoCompleto) sel.boton.style.minWidth = anchoNecesario(select, sel.boton) + 'px';
  }

  function mejorar(select) {
    if (select._sel || select.multiple || select.size > 1 || select.closest('[data-sin-selector]')) return;
    const anchoCompleto = select.style.width === '100%' || select.classList.contains('select-ancho');

    const envoltura = document.createElement('span');
    envoltura.className = 'sel' + (anchoCompleto ? ' sel-ancho' : '');
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = select.className + ' sel-boton';
    boton.setAttribute('aria-haspopup', 'listbox');
    boton.setAttribute('aria-expanded', 'false');
    if (select.id) {
      const label = document.querySelector(`label[for="${select.id}"]`);
      if (label) boton.setAttribute('aria-label', label.textContent.trim());
    }
    const texto = document.createElement('span');
    texto.className = 'sel-texto';
    const flecha = document.createElement('i');
    flecha.className = 'ti ti-chevron-down sel-flecha';
    boton.append(texto, flecha);

    select.parentNode.insertBefore(envoltura, select);
    envoltura.append(select, boton);
    select.classList.add('sel-nativo');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');

    select._sel = { envoltura, boton, texto, anchoCompleto };

    // Si el código cambia el valor (select.value = ...), el botón se entera
    Object.defineProperty(select, 'value', {
      configurable: true,
      get() { return nativo.value.get.call(this); },
      set(v) { nativo.value.set.call(this, v); refrescar(this); }
    });
    Object.defineProperty(select, 'selectedIndex', {
      configurable: true,
      get() { return nativo.selectedIndex.get.call(this); },
      set(v) { nativo.selectedIndex.set.call(this, v); refrescar(this); }
    });
    // ...y si cambian sus opciones (listas que se llenan después)
    new MutationObserver(() => refrescar(select)).observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
    select.addEventListener('change', () => refrescar(select));

    boton.addEventListener('click', () => (abierto && abierto.select === select) ? cerrar() : abrir(select));
    boton.addEventListener('keydown', e => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) && !abierto) { e.preventDefault(); abrir(select); }
    });
    refrescar(select);
  }

  function abrir(select) {
    cerrar();
    const { boton } = select._sel;
    const lista = document.createElement('div');
    lista.className = 'sel-lista';
    lista.setAttribute('role', 'listbox');
    lista.tabIndex = -1;
    [...select.options].forEach((op, i) => {
      const item = document.createElement('div');
      item.className = 'sel-op' + (i === select.selectedIndex ? ' elegida' : '') + (op.disabled ? ' deshabilitada' : '');
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', i === select.selectedIndex ? 'true' : 'false');
      item.dataset.i = i;
      item.innerHTML = `<span></span><i class="ti ti-check"></i>`;
      item.firstChild.textContent = op.text;
      lista.appendChild(item);
    });
    document.body.appendChild(lista);
    posicionar(boton, lista);
    boton.setAttribute('aria-expanded', 'true');
    boton.classList.add('sel-abierto');
    abierto = { select, boton, lista, activo: select.selectedIndex };
    marcarActivo(select.selectedIndex, true);
    requestAnimationFrame(() => lista.classList.add('visible'));

    lista.addEventListener('mousemove', e => {
      const it = e.target.closest('.sel-op');
      if (it) marcarActivo(Number(it.dataset.i));
    });
    lista.addEventListener('click', e => {
      const it = e.target.closest('.sel-op');
      if (it && !it.classList.contains('deshabilitada')) elegir(Number(it.dataset.i));
    });
  }

  function posicionar(boton, lista) {
    const r = boton.getBoundingClientRect();
    lista.style.minWidth = r.width + 'px';
    const alto = Math.min(lista.scrollHeight, 320);
    const abajo = window.innerHeight - r.bottom;
    const haciaArriba = abajo < alto + 16 && r.top > abajo;
    lista.style.left = Math.max(8, Math.min(r.left, window.innerWidth - lista.offsetWidth - 8)) + 'px';
    lista.style.top = (haciaArriba ? r.top - alto - 8 : r.bottom + 8) + 'px';
    lista.classList.toggle('arriba', haciaArriba);
  }

  function marcarActivo(i, desplazar) {
    if (!abierto) return;
    abierto.activo = i;
    abierto.lista.querySelectorAll('.sel-op').forEach(op => op.classList.toggle('activa', Number(op.dataset.i) === i));
    const el = abierto.lista.querySelector(`.sel-op[data-i="${i}"]`);
    if (el && desplazar) el.scrollIntoView({ block: 'nearest' });
  }

  function elegir(i) {
    const { select, boton } = abierto;
    cerrar();
    boton.focus();
    if (i === select.selectedIndex) return;
    nativo.selectedIndex.set.call(select, i);
    refrescar(select);
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function cerrar() {
    if (!abierto) return;
    const { boton, lista } = abierto;
    boton.setAttribute('aria-expanded', 'false');
    boton.classList.remove('sel-abierto');
    lista.classList.remove('visible');
    setTimeout(() => lista.remove(), 150);
    abierto = null;
  }

  document.addEventListener('keydown', e => {
    if (!abierto) return;
    const n = abierto.select.options.length;
    if (e.key === 'Escape') { e.preventDefault(); const b = abierto.boton; cerrar(); b.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); marcarActivo(Math.min(n - 1, abierto.activo + 1), true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); marcarActivo(Math.max(0, abierto.activo - 1), true); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(abierto.activo); }
    else if (e.key === 'Tab') cerrar();
  });
  document.addEventListener('mousedown', e => {
    if (abierto && !abierto.lista.contains(e.target) && !abierto.boton.contains(e.target)) cerrar();
  });
  window.addEventListener('resize', cerrar);
  document.addEventListener('scroll', e => { if (abierto && !abierto.lista.contains(e.target)) cerrar(); }, true);

  // Mejorar los que ya están y los que aparezcan después (listas del panel)
  function mejorarTodos(raiz) {
    (raiz.querySelectorAll ? raiz.querySelectorAll('select') : []).forEach(mejorar);
    if (raiz.tagName === 'SELECT') mejorar(raiz);
  }
  const iniciar = () => {
    mejorarTodos(document);
    new MutationObserver(cambios => cambios.forEach(c => c.addedNodes.forEach(n => n.nodeType === 1 && mejorarTodos(n))))
      .observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
