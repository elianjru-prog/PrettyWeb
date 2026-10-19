// ===========================
// PRETTY ROOM - ADMIN: ESTADÍSTICAS
// Por mes o por semana: ganancia, ventas, costo, margen, gastos, tops.
// Usa las ventas (incluido el historial importado de Treinta) y los gastos.
// ===========================
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTO = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const DIAS_CORTO = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

let estModo = 'mes';                 // 'mes' | 'semana'
let estRef = inicioMes(new Date());  // inicio del período elegido
let estDetalle = null;               // barra tocada (para el texto de detalle)

function inicioMes(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function inicioSemana(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));   // lunes
  return x;
}
function sumarPeriodo(d, n) {
  return estModo === 'mes' ? new Date(d.getFullYear(), d.getMonth() + n, 1) : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * n);
}
const enRango = (iso, ini, fin) => { const t = new Date(iso); return t >= ini && t < fin; };

function resumir(ventas) {
  const vendido = ventas.reduce((s, v) => s + (v.total || 0), 0);
  const costo = ventas.reduce((s, v) => s + (v.costoTotal || 0), 0);
  return { vendido, costo, ganancia: vendido - costo, n: ventas.length };
}
function ventasValidas() { return (window.ventasData || []).filter(v => !v.anulada); }
function ventasEn(ini, fin) { return ventasValidas().filter(v => enRango(v.fecha, ini, fin)); }

function variacion(actual, anterior) {
  if (!anterior) return actual ? { texto: 'Primer período con datos', clase: 'est-var-neutra' } : null;
  const pct = Math.round(((actual - anterior) / Math.abs(anterior)) * 100);
  const periodo = estModo === 'mes' ? 'mes pasado' : 'semana pasada';
  return pct >= 0
    ? { texto: `↑ +${pct}% vs ${periodo}`, clase: 'est-var-sube' }
    : { texto: `↓ ${pct}% vs ${periodo}`, clase: 'est-var-baja' };
}

registrarVista('estadisticas', {
  titulo: 'Estadísticas',
  init() {
    document.querySelectorAll('#estModo button').forEach(b => b.addEventListener('click', () => {
      estModo = b.dataset.modo;
      estRef = estModo === 'mes' ? inicioMes(new Date()) : inicioSemana(new Date());
      estDetalle = null;
      renderEstadisticas();
    }));
  },
  async mostrar() {
    try {
      await Promise.all([cargarVentas(), cargarGastos().catch(() => []), cargarProductosAdmin()]);
      renderEstadisticas();
    } catch (e) {
      document.getElementById('estContenido').innerHTML =
        '<div class="adm-vacio"><i class="ti ti-chart-bar"></i><p>No se pudieron cargar las ventas. Revisa tu conexión o las reglas de Firestore.</p></div>';
    }
  }
});

window.estIr = function(n) { estRef = sumarPeriodo(estRef, n); estDetalle = null; renderEstadisticas(); };
window.estElegirMes = function(anio, mes) { estRef = new Date(anio, mes, 1); estDetalle = null; renderEstadisticas(); };

function renderSelectorPeriodo() {
  document.querySelectorAll('#estModo button').forEach(b => b.classList.toggle('activo', b.dataset.modo === estModo));
  const cont = document.getElementById('estPeriodos');
  if (estModo === 'mes') {
    // Pestañas desde el primer mes con ventas hasta el mes actual
    const fechas = ventasValidas().map(v => new Date(v.fecha)).filter(d => !isNaN(d));
    const primero = fechas.length ? inicioMes(new Date(Math.min(...fechas))) : inicioMes(new Date());
    const meses = [];
    for (let d = primero; d <= new Date(); d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) meses.push(d);
    cont.innerHTML = `<div class="est-meses">${meses.map(d => {
      const activo = d.getTime() === estRef.getTime();
      const etiqueta = MESES[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
      return `<button class="${activo ? 'activo' : ''}" onclick="estElegirMes(${d.getFullYear()}, ${d.getMonth()})">${etiqueta}</button>`;
    }).join('')}</div>`;
    const activo = cont.querySelector('.activo');
    if (activo) activo.scrollIntoView({ block: 'nearest', inline: 'center' });
  } else {
    const fin = new Date(estRef); fin.setDate(fin.getDate() + 6);
    const esActual = estRef.getTime() === inicioSemana(new Date()).getTime();
    cont.innerHTML = `
      <div class="est-semana">
        <button class="adm-icono-btn" onclick="estIr(-1)" aria-label="Semana anterior"><i class="ti ti-chevron-left"></i></button>
        <strong>${esActual ? 'Esta semana' : 'Semana'}: ${estRef.getDate()} ${MESES_CORTO[estRef.getMonth()].toLowerCase()} – ${fin.getDate()} ${MESES_CORTO[fin.getMonth()].toLowerCase()}</strong>
        <button class="adm-icono-btn" onclick="estIr(1)" aria-label="Semana siguiente" ${esActual ? 'disabled' : ''}><i class="ti ti-chevron-right"></i></button>
      </div>`;
  }
}

// Barras: en "mes", los 6 meses que terminan en el elegido; en "semana", sus 7 días
function datosGrafico(campo) {
  if (estModo === 'mes') {
    // No mostrar meses anteriores a la primera venta (serían barras vacías)
    const fechas = ventasValidas().map(v => new Date(v.fecha)).filter(d => !isNaN(d));
    const primero = fechas.length ? inicioMes(new Date(Math.min(...fechas))) : estRef;
    return [-5, -4, -3, -2, -1, 0].filter(n => n === 0 || new Date(estRef.getFullYear(), estRef.getMonth() + n, 1) >= primero).map(n => {
      const ini = new Date(estRef.getFullYear(), estRef.getMonth() + n, 1);
      const fin = new Date(ini.getFullYear(), ini.getMonth() + 1, 1);
      const r = resumir(ventasEn(ini, fin));
      return { etiqueta: MESES_CORTO[ini.getMonth()], titulo: `${MESES[ini.getMonth()]} ${ini.getFullYear()}`, valor: r[campo], r, activo: n === 0, ini, clave: `${ini.getFullYear()}-${ini.getMonth()}` };
    });
  }
  return DIAS_CORTO.map((dia, i) => {
    const ini = new Date(estRef.getFullYear(), estRef.getMonth(), estRef.getDate() + i);
    const fin = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + 1);
    const r = resumir(ventasEn(ini, fin));
    const hoy = new Date();
    return { etiqueta: dia, titulo: `${dia} ${ini.getDate()} de ${MESES[ini.getMonth()]}`, valor: r[campo], r, activo: ini.toDateString() === hoy.toDateString(), ini, clave: ini.toDateString() };
  });
}

function graficoBarras(datos, idGrafico) {
  const max = Math.max(...datos.map(d => d.valor), 1);
  return `
    <div class="est-grafico" id="${idGrafico}">
      ${datos.map((d, i) => {
        const alto = d.valor > 0 ? Math.max(4, Math.round((d.valor / max) * 100)) : 2;
        return `
        <button class="est-barra ${d.activo ? 'activa' : ''} ${estDetalle === d.clave ? 'tocada' : ''}" data-i="${i}" title="${d.titulo}: ${fmtRD(d.valor)}">
          <span class="est-barra-valor">${d.valor > 0 ? fmtCorto(d.valor) : ''}</span>
          <span class="est-barra-col" style="height:${alto}%"></span>
          <span class="est-barra-etq">${d.etiqueta}</span>
        </button>`;
      }).join('')}
    </div>`;
}
function fmtCorto(n) {
  if (Math.abs(n) >= 1000) return (n / 1000).toLocaleString('es-DO', { maximumFractionDigits: n >= 10000 ? 0 : 1 }) + 'k';
  return Math.round(n).toString();
}

function renderEstadisticas() {
  renderSelectorPeriodo();
  const ini = estRef, fin = sumarPeriodo(estRef, 1);
  const iniAnt = sumarPeriodo(estRef, -1);
  const ventas = ventasEn(ini, fin);
  const r = resumir(ventas);
  const rAnt = resumir(ventasEn(iniAnt, ini));
  const gastos = (window.gastosData || []).filter(g => enRango(g.fecha, ini, fin));
  const totalGastos = gastos.reduce((s, g) => s + (g.valor || 0), 0);
  const margen = r.vendido ? (r.ganancia / r.vendido) * 100 : 0;
  const varGan = variacion(r.ganancia, rAnt.ganancia);
  const varVen = variacion(r.vendido, rAnt.vendido);
  const datosGan = datosGrafico('ganancia');
  const datosVen = datosGrafico('vendido');
  const nombrePeriodo = estModo === 'mes' ? `en ${MESES[ini.getMonth()]}` : 'esta semana';

  // Tops del período
  const porProducto = new Map();
  ventas.forEach(v => (v.items || []).forEach(it => {
    const k = it.id || it.nombre;
    const x = porProducto.get(k) || { id: it.id, nombre: it.nombre, unidades: 0, ganancia: 0, vendido: 0 };
    x.unidades += it.cantidad || 0;
    x.vendido += (it.precio || 0) * (it.cantidad || 0);
    x.ganancia += ((it.precio || 0) - (it.costo || 0)) * (it.cantidad || 0);
    porProducto.set(k, x);
  }));
  const topUnidades = [...porProducto.values()].sort((a, b) => b.unidades - a.unidades).slice(0, 5);
  const topGanancia = [...porProducto.values()].sort((a, b) => b.ganancia - a.ganancia).slice(0, 5);
  const porCliente = new Map();
  ventas.filter(v => v.clienteNombre && v.clienteNombre !== 'Cliente general').forEach(v => {
    const k = v.clienteId || v.clienteNombre;
    const x = porCliente.get(k) || { nombre: v.clienteNombre, total: 0, compras: 0 };
    x.total += v.total; x.compras += 1;
    porCliente.set(k, x);
  });
  const topClientes = [...porCliente.values()].sort((a, b) => b.total - a.total).slice(0, 5);
  const porCanal = { tienda: 0, web: 0, treinta: 0 };
  ventas.forEach(v => { porCanal[v.canal || 'tienda'] = (porCanal[v.canal || 'tienda'] || 0) + v.total; });

  const imgDe = id => { const p = id && window.PRODUCTOS.find(x => x.id === id); return p && p.imagen ? `<img src="${p.imagen}" alt="" loading="lazy">` : '<i class="ti ti-photo"></i>'; };
  const filaTop = (x, valor, sub) => `
    <div class="adm-fila">
      <div class="adm-fila-img">${imgDe(x.id)}</div>
      <div class="adm-fila-texto"><strong>${escHTML(x.nombre)}</strong><span>${sub}</span></div>
      <strong class="est-top-valor">${valor}</strong>
    </div>`;
  const sinDatos = '<p class="adm-vacio-mini">Sin ventas en este período.</p>';

  document.getElementById('estContenido').innerHTML = `
    <div class="est-grid">
      <div class="adm-card est-card-principal">
        <div class="est-card-head"><h3>Tu ganancia</h3></div>
        <div class="est-cifra"><span class="est-moneda"><i class="ti ti-coin"></i></span><strong>${fmtRD(r.ganancia)}</strong></div>
        ${varGan ? `<span class="est-var ${varGan.clase}">${varGan.texto}</span>` : ''}
        <p class="est-pista"><i class="ti ti-hand-finger"></i> Toca una barra para ver el detalle</p>
        ${graficoBarras(datosGan, 'estGrafGan')}
        <p class="est-detalle" id="estDetalleGan"></p>
        <div class="est-dos">
          <div><span>Vendiste</span><strong class="est-verde">${fmtRD(r.vendido)}</strong></div>
          <div class="est-der"><span>Costo</span><strong class="est-gris">${fmtRD(r.costo)}</strong></div>
        </div>
        <div class="est-info"><i class="ti ti-info-circle"></i><span>Tu margen de ganancia ${nombrePeriodo} fue del <strong>${margen.toLocaleString('es-DO', { maximumFractionDigits: 2 })}%</strong></span></div>
      </div>

      <div class="adm-card">
        <div class="est-card-head"><h3>Tus ventas</h3></div>
        <div class="est-cifra"><strong>${fmtRD(r.vendido)}</strong></div>
        ${varVen ? `<span class="est-var ${varVen.clase}">${varVen.texto}</span>` : ''}
        ${graficoBarras(datosVen, 'estGrafVen')}
        <p class="est-detalle" id="estDetalleVen"></p>
        <div class="est-dos">
          <div><span>Total de ventas</span><strong>${r.n}</strong></div>
          <div class="est-der"><span>Promedio por venta</span><strong>${fmtRD(r.n ? r.vendido / r.n : 0)}</strong></div>
        </div>
        ${r.vendido ? `<div class="est-canales">
          ${porCanal.tienda ? `<span><i class="ti ti-building-store"></i> Tienda ${fmtRD(porCanal.tienda)}</span>` : ''}
          ${porCanal.web ? `<span><i class="ti ti-world"></i> Web ${fmtRD(porCanal.web)}</span>` : ''}
          ${porCanal.treinta ? `<span><i class="ti ti-history"></i> Treinta ${fmtRD(porCanal.treinta)}</span>` : ''}
        </div>` : ''}
      </div>

      <div class="adm-card">
        <div class="est-card-head"><h3>Gastos y ganancia neta</h3><a href="#gastos">Ver gastos</a></div>
        <div class="est-tres">
          <div><span>Ganancia</span><strong class="est-verde">${fmtRD(r.ganancia)}</strong></div>
          <div><span>Gastos</span><strong class="est-rojo">- ${fmtRD(totalGastos)}</strong></div>
          <div><span>Ganancia neta</span><strong class="${r.ganancia - totalGastos < 0 ? 'est-rojo' : ''}">${fmtRD(r.ganancia - totalGastos)}</strong></div>
        </div>
        <p class="adm-ayuda">La ganancia neta es lo que queda después de pagar los gastos del negocio ${nombrePeriodo}.</p>
      </div>

      <div class="adm-card">
        <div class="est-card-head"><h3><i class="ti ti-award"></i> Top productos</h3></div>
        <span class="est-sello">Más unidades vendidas</span>
        ${topUnidades.length ? topUnidades.map(x => filaTop(x, `${x.unidades} u.`, fmtRD(x.vendido))).join('') : sinDatos}
        <span class="est-sello">Mayor ganancia</span>
        ${topGanancia.length ? topGanancia.map(x => filaTop(x, fmtRD(x.ganancia), `${x.unidades} vendidos`)).join('') : sinDatos}
      </div>

      <div class="adm-card">
        <div class="est-card-head"><h3><i class="ti ti-users"></i> Top clientes</h3><a href="#clientes">Clientes</a></div>
        ${topClientes.length ? topClientes.map((c, i) => `
          <div class="adm-fila">
            <div class="adm-fila-icono est-puesto">${i + 1}</div>
            <div class="adm-fila-texto"><strong>${escHTML(c.nombre)}</strong><span>${c.compras} ${c.compras === 1 ? 'compra' : 'compras'}</span></div>
            <strong class="est-top-valor">${fmtRD(c.total)}</strong>
          </div>`).join('') : '<p class="adm-vacio-mini">Sin ventas con cliente en este período.</p>'}
      </div>
    </div>`;

  // Tocar una barra: en "mes" cambia al mes tocado; en "semana" muestra el detalle del día
  [['estGrafGan', datosGan, 'estDetalleGan'], ['estGrafVen', datosVen, 'estDetalleVen']].forEach(([id, datos, idDet]) => {
    document.getElementById(id).addEventListener('click', e => {
      const b = e.target.closest('.est-barra');
      if (!b) return;
      const d = datos[Number(b.dataset.i)];
      if (estModo === 'mes' && !d.activo) { estRef = d.ini; estDetalle = null; renderEstadisticas(); return; }
      estDetalle = d.clave;
      document.querySelectorAll('.est-barra').forEach(x => x.classList.remove('tocada'));
      document.querySelectorAll(`#estGrafGan .est-barra[data-i="${b.dataset.i}"], #estGrafVen .est-barra[data-i="${b.dataset.i}"]`).forEach(x => x.classList.add('tocada'));
      const texto = d.r.n
        ? `<strong>${d.titulo}:</strong> ${d.r.n} ${d.r.n === 1 ? 'venta' : 'ventas'} · vendiste ${fmtRD(d.r.vendido)} · ganancia ${fmtRD(d.r.ganancia)}`
        : `<strong>${d.titulo}:</strong> sin ventas`;
      document.getElementById('estDetalleGan').innerHTML = texto;
      document.getElementById('estDetalleVen').innerHTML = texto;
    });
  });
}
