// ===========================
// PRETTY ROOM - DOCUMENTO-PDF.JS
// Genera cotizaciones (y luego facturas) en PDF con jsPDF.
// jsPDF se descarga solo la primera vez que se pide un PDF.
// ===========================
(function () {
  const NEGOCIO = {
    nombre: 'Pretty Room Skincare Store',
    ciudad: 'La Vega, República Dominicana',
    whatsapp: 'WhatsApp: +1 809 630 5624',
    web: 'pretty-room.web.app'
  };

  // Colores de la marca (RGB)
  const ROSA = [212, 158, 156];      // --pink-600
  const TERRACOTA = [168, 111, 106]; // --pink-800
  const TEXTO = [61, 50, 48];        // --gray-800
  const GRIS = [110, 95, 93];        // --gray-600
  const CREMA = [251, 244, 243];     // --pink-50
  const LINEA = [234, 208, 206];     // --pink-200

  function cargarJsPDF() {
    return new Promise((resolve, reject) => {
      if (window.jspdf && window.jspdf.jsPDF) return resolve(window.jspdf.jsPDF);
      const s = document.createElement('script');
      // integrity: si el archivo del CDN fuera alterado, el navegador no lo ejecuta
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/4.2.1/jspdf.umd.min.js';
      s.integrity = 'sha512-plOdviVmws4Y3JAvbnpfKb2hVxKM1lCwsi3vmElYRj+tiDLffZ4FVUj5a8vyKJ9pIgl8JCAHEJ4D1iUKBecswg==';
      s.crossOrigin = 'anonymous';
      s.referrerPolicy = 'no-referrer';
      s.onload = () => resolve(window.jspdf.jsPDF);
      s.onerror = () => reject(new Error('No se pudo cargar jsPDF'));
      document.head.appendChild(s);
    });
  }

  const dinero = n => 'RD$' + (Number(n) || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fecha = v => {
    if (!v) return '';
    const d = new Date(v.length === 10 ? v + 'T12:00:00' : v);   // fechas "AAAA-MM-DD" sin desfase de zona
    return d.toLocaleDateString('es-DO', { day: '2-digit', month: 'long', year: 'numeric' });
  };

  // datos: { tipo: 'COTIZACIÓN'|'FACTURA', numero: 'COT-0001', fecha, validaHasta?,
  //          cliente: {nombre, telefono, documento?}, items: [{nombre, marca, cantidad, precio}],
  //          descuento?, total, notas?, pie? }
  async function generar(datos) {
    const jsPDF = await cargarJsPDF();
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const W = 210, M = 16;

    // ===== Encabezado =====
    doc.setFillColor(...CREMA);
    doc.rect(0, 0, W, 40, 'F');
    doc.setFillColor(...ROSA);
    doc.rect(0, 40, W, 1.2, 'F');

    doc.setFont('times', 'normal');
    doc.setFontSize(26);
    doc.setTextColor(...TEXTO);
    doc.text('Pretty', M, 22);
    const anchoPretty = doc.getTextWidth('Pretty ');
    doc.setFont('times', 'italic');
    doc.setTextColor(...TERRACOTA);
    doc.text('Room', M + anchoPretty, 22);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...GRIS);
    doc.text('S K I N C A R E   S T O R E', M, 28);

    doc.setFontSize(9);
    doc.setTextColor(...TEXTO);
    doc.text(NEGOCIO.nombre, W - M, 15, { align: 'right' });
    doc.setTextColor(...GRIS);
    doc.text(NEGOCIO.ciudad, W - M, 20, { align: 'right' });
    doc.text(NEGOCIO.whatsapp, W - M, 25, { align: 'right' });
    doc.text(NEGOCIO.web, W - M, 30, { align: 'right' });

    // ===== Título y datos =====
    doc.setFont('times', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(...TERRACOTA);
    doc.text(datos.tipo, M, 56);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...TEXTO);
    doc.text('No. ' + datos.numero, M, 63);
    doc.setTextColor(...GRIS);
    doc.text('Fecha: ' + fecha(datos.fecha), M, 68);
    if (datos.validaHasta) doc.text('Válida hasta: ' + fecha(datos.validaHasta), M, 73);

    const cli = datos.cliente || {};
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...GRIS);
    doc.text(datos.tipo === 'FACTURA' ? 'FACTURAR A' : 'PREPARADA PARA', W - M, 56, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...TEXTO);
    doc.text(cli.nombre || 'Cliente', W - M, 62, { align: 'right' });
    doc.setTextColor(...GRIS);
    let yCli = 67;
    if (cli.telefono) { doc.text(cli.telefono, W - M, yCli, { align: 'right' }); yCli += 5; }
    if (cli.documento) { doc.text(cli.documento, W - M, yCli, { align: 'right' }); }

    // ===== Tabla =====
    let y = 84;
    const cabecera = () => {
      doc.setFillColor(...ROSA);
      doc.roundedRect(M, y, W - M * 2, 9, 1.5, 1.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('PRODUCTO', M + 4, y + 6);
      doc.text('CANT.', 128, y + 6, { align: 'center' });
      doc.text('PRECIO', 160, y + 6, { align: 'right' });
      doc.text('SUBTOTAL', W - M - 4, y + 6, { align: 'right' });
      y += 11;
    };
    cabecera();

    doc.setFontSize(9.5);
    (datos.items || []).forEach((it, i) => {
      const nombre = doc.splitTextToSize(it.nombre || 'Producto', 92);
      const alto = Math.max(10, 5 + nombre.length * 4.5 + (it.marca ? 4 : 0));
      if (y + alto > 250) { doc.addPage(); y = 20; cabecera(); doc.setFontSize(9.5); }
      if (i % 2 === 0) { doc.setFillColor(...CREMA); doc.rect(M, y - 1, W - M * 2, alto, 'F'); }
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...TEXTO);
      doc.text(nombre, M + 4, y + 4.5);
      if (it.marca) {
        doc.setFontSize(8);
        doc.setTextColor(...GRIS);
        doc.text(String(it.marca), M + 4, y + 4.5 + nombre.length * 4.5);
        doc.setFontSize(9.5);
        doc.setTextColor(...TEXTO);
      }
      doc.text(String(it.cantidad || 0), 128, y + 4.5, { align: 'center' });
      doc.text(dinero(it.precio), 160, y + 4.5, { align: 'right' });
      doc.text(dinero((Number(it.precio) || 0) * (Number(it.cantidad) || 0)), W - M - 4, y + 4.5, { align: 'right' });
      y += alto;
    });

    // ===== Totales =====
    if (y > 235) { doc.addPage(); y = 20; }
    doc.setDrawColor(...LINEA);
    doc.setLineWidth(0.4);
    doc.line(110, y + 3, W - M, y + 3);
    y += 10;
    const subtotal = (datos.items || []).reduce((s, it) => s + (Number(it.precio) || 0) * (Number(it.cantidad) || 0), 0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...GRIS);
    if (datos.descuento > 0) {
      doc.text('Subtotal', 120, y);
      doc.text(dinero(subtotal), W - M - 4, y, { align: 'right' });
      y += 6;
      doc.text('Descuento', 120, y);
      doc.text('- ' + dinero(datos.descuento), W - M - 4, y, { align: 'right' });
      y += 8;
    }
    doc.setFont('times', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...TEXTO);
    doc.text('TOTAL', 120, y);
    doc.setTextColor(...TERRACOTA);
    doc.text(dinero(datos.total), W - M - 4, y, { align: 'right' });

    // ===== Notas =====
    if (datos.notas) {
      y += 14;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...GRIS);
      doc.text('NOTAS', M, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...TEXTO);
      doc.text(doc.splitTextToSize(datos.notas, W - M * 2), M, y + 5);
    }

    // ===== Pie (en todas las páginas) =====
    const paginas = doc.getNumberOfPages();
    for (let p = 1; p <= paginas; p++) {
      doc.setPage(p);
      doc.setFillColor(...CREMA);
      doc.rect(0, 280, W, 17, 'F');
      doc.setFont('times', 'italic');
      doc.setFontSize(11);
      doc.setTextColor(...TERRACOTA);
      doc.text('Tu piel merece lo mejor', W / 2, 287, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...GRIS);
      doc.text(datos.pie || `${NEGOCIO.nombre} · ${NEGOCIO.ciudad}`, W / 2, 292, { align: 'center' });
    }

    doc.save(`${datos.numero}.pdf`);
  }

  window.DocumentoPDF = { generar };
})();
