// ===========================
// PRETTY ROOM - FIREBASE-ADMIN.JS
// Datos del negocio (clientes, proveedores, cotizaciones...). Solo se carga
// en admin.html, así el JS de la tienda pública no crece. Usa la misma app
// que ya inició firebase.js.
// ===========================
import { getApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, doc, collection, getDocs, setDoc, deleteDoc, runTransaction, writeBatch } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const db = getFirestore(getApp());

// Lista completa de una colección, ordenada en el navegador (son pocas filas)
window.adminListar = async function(coleccion) {
  try {
    const snap = await getDocs(collection(db, coleccion));
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  } catch (e) {
    console.error(`Error listando ${coleccion}:`, e);
    return null;   // null = error (distinto de lista vacía)
  }
};

// Crea (sin id) o actualiza (con id). Devuelve el id o null si falla.
window.adminGuardar = async function(coleccion, datos, id) {
  try {
    const ahora = new Date().toISOString();
    const ref = id ? doc(db, coleccion, id) : doc(collection(db, coleccion));
    const limpio = { ...datos };
    delete limpio.id;
    if (!id) limpio.creado = ahora;
    limpio.actualizado = ahora;
    await setDoc(ref, limpio, { merge: true });
    return ref.id;
  } catch (e) {
    console.error(`Error guardando en ${coleccion}:`, e);
    return null;
  }
};

window.adminEliminar = async function(coleccion, id) {
  try {
    await deleteDoc(doc(db, coleccion, id));
    return true;
  } catch (e) {
    console.error(`Error eliminando de ${coleccion}:`, e);
    return false;
  }
};

// Varios documentos de una vez: { id: datos, ... } (máx. 450 por lote)
window.adminGuardarLote = async function(coleccion, porId) {
  try {
    const entradas = Object.entries(porId);
    const ahora = new Date().toISOString();
    for (let i = 0; i < entradas.length; i += 450) {
      const lote = writeBatch(db);
      entradas.slice(i, i + 450).forEach(([id, datos]) =>
        lote.set(doc(db, coleccion, id), { ...datos, actualizado: ahora }, { merge: true }));
      await lote.commit();
    }
    return true;
  } catch (e) {
    console.error(`Error guardando lote en ${coleccion}:`, e);
    return false;
  }
};

// ===========================
// VENTAS: registrar y anular en una sola transacción
// (la venta, el stock de cada producto y su movimiento quedan juntos:
// o se guarda todo, o nada).
// ===========================
window.adminRegistrarVenta = async function(venta) {
  try {
    return await runTransaction(db, async (tx) => {
      const refContador = doc(db, "config", "contadores");
      const items = (venta.items || []).filter(it => it.id);
      // 1) Lecturas (Firestore exige leer todo antes de escribir)
      const snapContador = await tx.get(refContador);
      const snapsProd = [];
      for (const it of items) snapsProd.push(await tx.get(doc(db, "productos", it.id)));

      const numero = ((snapContador.exists() && snapContador.data().venta) || 0) + 1;
      const refVenta = doc(collection(db, "ventas"));
      const ahora = new Date().toISOString();

      // 2) Escrituras
      tx.set(refContador, { venta: numero }, { merge: true });
      tx.set(refVenta, { ...venta, numero, anulada: false, creado: ahora, actualizado: ahora });
      items.forEach((it, i) => {
        const snap = snapsProd[i];
        if (!snap.exists()) return;
        const antes = typeof snap.data().stock === 'number' ? snap.data().stock : 0;
        const despues = Math.max(0, antes - it.cantidad);
        tx.update(snap.ref, { stock: despues, agotado: despues <= 0 });
        tx.set(doc(collection(db, "movimientos")), {
          productoId: it.id, nombre: it.nombre, tipo: 'venta', cantidad: -it.cantidad,
          stockAntes: antes, stockDespues: despues, ventaId: refVenta.id, ventaNumero: numero, fecha: ahora
        });
      });
      return { id: refVenta.id, numero };
    });
  } catch (e) {
    console.error("Error registrando venta:", e);
    return null;
  }
};

window.adminAnularVenta = async function(ventaId, motivo) {
  try {
    return await runTransaction(db, async (tx) => {
      const refVenta = doc(db, "ventas", ventaId);
      const snapVenta = await tx.get(refVenta);
      if (!snapVenta.exists() || snapVenta.data().anulada) return false;
      const venta = snapVenta.data();
      const items = (venta.items || []).filter(it => it.id);
      const snapsProd = [];
      for (const it of items) snapsProd.push(await tx.get(doc(db, "productos", it.id)));

      const ahora = new Date().toISOString();
      tx.update(refVenta, { anulada: true, motivoAnulacion: motivo || '', anuladaEl: ahora, actualizado: ahora });
      items.forEach((it, i) => {
        const snap = snapsProd[i];
        if (!snap.exists()) return;
        const antes = typeof snap.data().stock === 'number' ? snap.data().stock : 0;
        const despues = antes + it.cantidad;
        tx.update(snap.ref, { stock: despues, agotado: despues <= 0 });
        tx.set(doc(collection(db, "movimientos")), {
          productoId: it.id, nombre: it.nombre, tipo: 'anulacion', cantidad: it.cantidad,
          stockAntes: antes, stockDespues: despues, ventaId, ventaNumero: venta.numero, fecha: ahora
        });
      });
      return true;
    });
  } catch (e) {
    console.error("Error anulando venta:", e);
    return false;
  }
};

// Número consecutivo (cotizacion -> 1, 2, 3...). La transacción evita que
// dos documentos creados a la vez reciban el mismo número.
window.adminSiguienteNumero = async function(tipo) {
  try {
    const ref = doc(db, "config", "contadores");
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const actual = (snap.exists() && typeof snap.data()[tipo] === 'number') ? snap.data()[tipo] : 0;
      const siguiente = actual + 1;
      tx.set(ref, { [tipo]: siguiente }, { merge: true });
      return siguiente;
    });
  } catch (e) {
    console.error("Error obteniendo número consecutivo:", e);
    return null;
  }
};
