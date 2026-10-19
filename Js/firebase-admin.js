// ===========================
// PRETTY ROOM - FIREBASE-ADMIN.JS
// Datos del negocio (clientes, proveedores, cotizaciones...). Solo se carga
// en admin.html, así el JS de la tienda pública no crece. Usa la misma app
// que ya inició firebase.js.
// ===========================
import { getApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, doc, collection, getDocs, setDoc, deleteDoc, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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
