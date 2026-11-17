import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, getDocs, collection, query, orderBy, deleteDoc, writeBatch, serverTimestamp, connectFirestoreEmulator } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey:            "AIzaSyBty98BeyVjkFkrPNWKyaHiYYB7oZ-1K1E",
  authDomain:        "pretty-room.firebaseapp.com",
  projectId:         "pretty-room",
  storageBucket:     "pretty-room.firebasestorage.app",
  messagingSenderId: "91792957902",
  appId:             "1:91792957902:web:3dd9745bd79cafc2360b9f",
  measurementId:     "G-R6VFBWYK5B"
};

// --- EMAIL DEL ADMINISTRADOR ---
const ADMIN_EMAIL = "prettyroomrd@gmail.com";

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

// --- EMULADOR (solo para pruebas en localhost: abrir con ?emulador=1) ---
// Con esto se prueba todo (registro, pedidos, canjes) sin tocar la base real.
// En pretty-room.web.app nunca se activa.
let usarEmulador = false;
try {
  usarEmulador = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) &&
    (new URLSearchParams(location.search).has('emulador') || sessionStorage.getItem('pr_emulador') === '1');
  if (usarEmulador) sessionStorage.setItem('pr_emulador', '1');
} catch (e) { /* sin sessionStorage: sin emulador */ }
if (usarEmulador) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8187);
  console.info('Pretty Room: usando el EMULADOR de Firebase (no la base real)');
}

// --- APP CHECK (bloquea los scripts que no vienen de la página) ---
// Se activa al pegar aquí la clave de sitio de reCAPTCHA Enterprise
// (pasos en _herramientas/informe-seguridad-2026-11-17.md). Vacía = apagado.
const APP_CHECK_CLAVE = '';
if (APP_CHECK_CLAVE && !usarEmulador) {
  const { initializeAppCheck, ReCaptchaEnterpriseProvider } =
    await import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js");
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(APP_CHECK_CLAVE), isTokenAutoRefreshEnabled: true });
}

// Recorta un texto que va a Firestore (las reglas rechazan textos muy largos)
const recortar = (t, max) => String(t ?? '').trim().slice(0, max);

// --- REGISTRO ---
window.firebaseRegister = async function(email, password, userData) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    await setDoc(doc(db, "usuarios", user.uid), {
      uid:       user.uid,
      nombre:    recortar(userData.firstName, 80),
      apellido:  recortar(userData.lastName, 80),
      email:     user.email,
      telefono:  recortar(userData.phone, 30),
      marketing: userData.marketing === true,
      creadoEn:  new Date().toISOString(),
      rol:       "cliente"
    });

    // Si aceptó marketing, guardar también en suscriptores
    if (userData.marketing) {
      await guardarSuscriptor(userData.email, userData.firstName, "registro");
    }

    window.showSuccess('registerSuccess', '¡Cuenta creada exitosamente! Bienvenida a Pretty Room 🌸');
    setTimeout(() => { window.location.href = 'index.html'; }, 2000);

  } catch (error) {
    let msg = 'Ocurrió un error. Intenta de nuevo.';
    if (error.code === 'auth/email-already-in-use') msg = 'Este correo ya tiene una cuenta registrada.';
    if (error.code === 'auth/weak-password')        msg = 'La contraseña debe tener al menos 6 caracteres.';
    if (error.code === 'auth/invalid-email')        msg = 'El correo electrónico no es válido.';
    window.showError('registerError', msg);
  }
};

// --- LOGIN ---
window.firebaseLogin = async function(email, password) {
  try {
    await signInWithEmailAndPassword(auth, email, password);
    if (typeof window.limpiarFallosLogin === 'function') window.limpiarFallosLogin();
    window.showSuccess('loginSuccess', '¡Bienvenida de nuevo! Redirigiendo...');
    setTimeout(() => { window.location.href = 'index.html'; }, 1500);

  } catch (error) {
    // Un solo mensaje para correo o contraseña: no revela si la cuenta existe
    const credencial = ['auth/user-not-found', 'auth/wrong-password', 'auth/invalid-credential', 'auth/invalid-email', 'auth/invalid-login-credentials'];
    let msg = 'Ocurrió un error. Intenta de nuevo.';
    if (credencial.includes(error.code))         msg = 'Correo o contraseña incorrectos.';
    if (error.code === 'auth/too-many-requests')  msg = 'Demasiados intentos. Espera unos minutos.';
    if (error.code === 'auth/network-request-failed') msg = 'Sin conexión. Revisa tu internet e intenta de nuevo.';
    if (credencial.includes(error.code) && typeof window.registrarFalloLogin === 'function') {
      if (window.registrarFalloLogin()) return;   // quedó bloqueado: ya muestra la cuenta regresiva
    }
    window.showError('loginError', msg);
  }
};

// --- INICIAR SESIÓN CON GOOGLE ---
const proveedorGoogle = new GoogleAuthProvider();
proveedorGoogle.setCustomParameters({ prompt: 'select_account' });   // deja elegir la cuenta

// La primera vez que alguien entra con Google se le crea su perfil de cliente
// (igual que en el registro con correo). Devuelve true si es cuenta nueva.
async function asegurarPerfilGoogle(user) {
  const ref = doc(db, "usuarios", user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return false;
  const partes = (user.displayName || '').trim().split(/\s+/).filter(Boolean);
  await setDoc(ref, {
    uid:       user.uid,
    nombre:    recortar(partes[0] || (user.email || '').split('@')[0], 80),
    apellido:  recortar(partes.slice(1).join(' '), 80),
    email:     user.email || '',
    telefono:  recortar(user.phoneNumber, 30),
    marketing: false,
    creadoEn:  new Date().toISOString(),
    rol:       "cliente",
    proveedor: "google"
  });
  return true;
}

function despuesDeGoogle(nuevo, prefijo) {
  if (prefijo && typeof window.showSuccess === 'function') {
    window.showSuccess(prefijo + 'Success', nuevo
      ? '¡Cuenta creada con Google! Bienvenida a Pretty Room 🌸'
      : '¡Bienvenida de nuevo! Redirigiendo...');
  }
  // A quien es nueva se le lleva a su perfil para que agregue su celular
  setTimeout(() => { window.location.href = nuevo ? 'perfil.html?nuevo=1' : 'index.html'; }, prefijo ? 1300 : 0);
}

window.firebaseGoogle = async function(prefijo) {
  try {
    const res = await signInWithPopup(auth, proveedorGoogle);
    despuesDeGoogle(await asegurarPerfilGoogle(res.user), prefijo);
  } catch (error) {
    // Algunos celulares bloquean la ventanita: se usa redirección
    if (error.code === 'auth/popup-blocked' || error.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, proveedorGoogle);
      return;
    }
    if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') return;
    let msg = 'No se pudo entrar con Google. Intenta de nuevo.';
    if (error.code === 'auth/account-exists-with-different-credential') msg = 'Ya tienes una cuenta con este correo. Entra con tu correo y contraseña.';
    if (error.code === 'auth/unauthorized-domain') msg = 'Este dominio no está autorizado para entrar con Google (Firebase → Authentication → Settings).';
    if (error.code === 'auth/operation-not-allowed') msg = 'El inicio con Google todavía no está activado en Firebase.';
    if (error.code === 'auth/network-request-failed') msg = 'Sin conexión. Revisa tu internet e intenta de nuevo.';
    console.error('Google:', error);
    window.showError(prefijo + 'Error', msg);
  }
};

// Vuelta de la redirección de Google (solo en la página de acceso)
if (window.location.pathname.endsWith('auth.html')) {
  getRedirectResult(auth).then(async res => {
    if (res && res.user) despuesDeGoogle(await asegurarPerfilGoogle(res.user), 'login');
  }).catch(error => {
    console.error('Google (redirección):', error);
    if (typeof window.showError === 'function') window.showError('loginError', 'No se pudo entrar con Google. Intenta de nuevo.');
  });
}

// --- CERRAR SESIÓN ---
window.cerrarSesion = async function() {
  await signOut(auth);
  window.location.href = 'index.html';
};

// --- GUARDAR SUSCRIPTOR ---
async function guardarSuscriptor(email, nombre, origen) {
  if (!email) return false;
  try {
    const id = email.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 120);
    await setDoc(doc(db, "suscriptores", id), {
      email: recortar(email.toLowerCase(), 120),
      nombre: recortar(nombre, 80),
      origen: origen || "newsletter",
      fecha: new Date().toISOString()
    }, { merge: true });
    return true;
  } catch (e) {
    // Si el correo ya estaba suscrito, las reglas no dejan modificarlo sin sesión:
    // no es un error para la persona, ya está en la lista.
    if (e.code === 'permission-denied') return 'existe';
    console.error("Error guardando suscriptor:", e);
    return false;
  }
}

window.suscribirNewsletter = async function(email) {
  return await guardarSuscriptor(email, "", "newsletter");
};

// --- ADMIN: OBTENER SUSCRIPTORES ---
window.obtenerSuscriptores = async function() {
  try {
    const q = query(collection(db, "suscriptores"), orderBy("fecha", "desc"));
    const snap = await getDocs(q);
    let lista = snap.docs.map(d => ({ docId: d.id, ...d.data() }));

    // Obtener todos los usuarios registrados (tienen uid, email y puntos)
    const usuariosSnap = await getDocs(collection(db, "usuarios"));
    const porUid = {};
    const porEmail = {};
    usuariosSnap.docs.forEach(u => {
      const data = u.data();
      const puntos = (typeof data.puntos === 'number') ? data.puntos : 0;
      const info = { uid: u.id, puntos, email: (data.email || '').toLowerCase() };
      porUid[u.id] = info;
      if (data.email) porEmail[data.email.toLowerCase()] = info;
    });

    // Vincular cada suscriptor con su usuario (por docId=uid o por email)
    lista.forEach(s => {
      let match = porUid[s.docId];
      if (!match && s.email) match = porEmail[s.email.toLowerCase()];
      if (match) {
        s.uid = match.uid;
        s.puntos = match.puntos;
      } else {
        s.puntos = 0;
        s.uid = null;
      }
    });

    // Deduplicar por email: si hay 2 documentos con el mismo email,
    // quedarse con el que tiene uid vinculado (el que tiene puntos reales)
    const vistos = {};
    const final = [];
    lista.forEach(s => {
      const clave = (s.email || s.docId).toLowerCase();
      if (!vistos[clave]) {
        vistos[clave] = final.length;
        final.push(s);
      } else {
        // Ya existe: reemplazar si este tiene uid y el otro no
        const idx = vistos[clave];
        if (s.uid && !final[idx].uid) {
          final[idx] = s;
        } else if (s.uid && final[idx].uid && s.puntos > final[idx].puntos) {
          final[idx] = s;
        }
      }
    });

    return final;
  } catch (e) {
    console.error("Error obteniendo suscriptores:", e);
    return [];
  }
};

// --- PRODUCTOS EN FIREBASE ---
window.guardarProducto = async function(producto) {
  try {
    if (!producto.id) {
      // Generar ID basado en marca y nombre
      producto.id = (producto.marca + "-" + producto.nombre)
        .toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    }
    producto.actualizado = new Date().toISOString();
    await setDoc(doc(db, "productos", producto.id), producto);
    return producto.id;
  } catch (e) {
    console.error("Error guardando producto:", e);
    return null;
  }
};

window.eliminarProducto = async function(productoId) {
  try {
    await deleteDoc(doc(db, "productos", productoId));
    return true;
  } catch (e) {
    console.error("Error eliminando producto:", e);
    return false;
  }
};

window.obtenerProductos = async function() {
  try {
    const snap = await getDocs(collection(db, "productos"));
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.error("Error obteniendo productos:", e);
    return [];
  }
};

// --- IMÁGENES VIEJAS (de la colección anterior, para no perderlas) ---
window.obtenerImagenesViejas = async function() {
  try {
    const snap = await getDocs(collection(db, "imagenesProductos"));
    const mapa = {};
    snap.docs.forEach(d => {
      const data = d.data();
      mapa[data.productoId] = data.imagen;
    });
    return mapa;
  } catch (e) {
    console.error("Error obteniendo imágenes viejas:", e);
    return {};
  }
};

// --- PEDIDOS ---
window.usuarioActual = function() {
  return auth.currentUser;
};

window.guardarPedido = async function(pedido) {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    // ID = timestamp para orden cronológico
    const pedidoId = "P" + Date.now();
    const productos = (pedido.productos || []).slice(0, 50).map(p => ({
      id: recortar(p.id, 200),
      nombre: recortar(p.nombre, 200),
      marca: recortar(p.marca, 100),
      precio: Number(p.precio) || 0,
      cantidad: Math.max(1, parseInt(p.cantidad) || 1),
      imagen: recortar(p.imagen, 500)
    }));
    const dataPedido = {
      id: pedidoId,
      uid: user.uid,
      email: user.email,
      productos,
      total: Number(pedido.total) || 0,
      estado: "pendiente",  // pendiente | confirmado | enviado | entregado | cancelado
      fecha: new Date().toISOString()
    };
    // Todo en un lote: el pedido (en la cuenta y en la lista global del admin)
    // y la marca "ultimoPedido". Las reglas solo aceptan 1 pedido por minuto.
    const refUsuario = doc(db, "usuarios", user.uid);
    const existe = (await getDoc(refUsuario)).exists();
    const lote = writeBatch(db);
    lote.set(doc(db, "usuarios", user.uid, "pedidos", pedidoId), dataPedido);
    lote.set(doc(db, "pedidos", pedidoId), dataPedido);
    lote.set(refUsuario, existe
      ? { ultimoPedido: serverTimestamp() }
      : { uid: user.uid, rol: "cliente", ultimoPedido: serverTimestamp() }, { merge: true });
    await lote.commit();
    return pedidoId;
  } catch (e) {
    console.error("Error guardando pedido:", e);
    // Lo más común: hizo otro pedido hace menos de un minuto
    if (e.code === 'permission-denied') return { espera: true };
    return null;
  }
};

window.obtenerMisPedidos = async function() {
  const user = auth.currentUser;
  if (!user) return [];
  try {
    const q = query(collection(db, "usuarios", user.uid, "pedidos"), orderBy("fecha", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.error("Error obteniendo pedidos:", e);
    return [];
  }
};

// --- PERFIL DEL USUARIO ---
window.obtenerPerfil = async function() {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    const snap = await getDoc(doc(db, "usuarios", user.uid));
    if (snap.exists()) {
      return { ...snap.data(), email: user.email };
    }
    return { email: user.email };
  } catch (e) {
    console.error("Error obteniendo perfil:", e);
    return null;
  }
};

window.actualizarPerfil = async function(datos) {
  const user = auth.currentUser;
  if (!user) return false;
  try {
    // Solo los campos que la clienta puede editar (las reglas rechazan el resto)
    const limpio = {
      nombre: recortar(datos.nombre, 80),
      telefono: recortar(datos.telefono, 30),
      direccion: recortar(datos.direccion, 300)
    };
    await setDoc(doc(db, "usuarios", user.uid), {
      ...limpio,
      email: user.email,
      actualizado: new Date().toISOString()
    }, { merge: true });

    // Si tiene teléfono, también actualizar el suscriptor para que el admin lo vea
    if (limpio.telefono || limpio.nombre) {
      await setDoc(doc(db, "suscriptores", user.uid), {
        email: user.email,
        nombre: limpio.nombre,
        telefono: limpio.telefono,
        origen: "registro",
        actualizado: new Date().toISOString()
      }, { merge: true });
    }
    return true;
  } catch (e) {
    console.error("Error actualizando perfil:", e);
    return false;
  }
};

window.actualizarEstadoPedido = async function(pedidoId, nuevoEstado) {
  const user = auth.currentUser;
  if (!user) return false;
  try {
    await setDoc(doc(db, "usuarios", user.uid, "pedidos", pedidoId),
      { estado: nuevoEstado, actualizado: new Date().toISOString() }, { merge: true });
    await setDoc(doc(db, "pedidos", pedidoId),
      { estado: nuevoEstado, actualizado: new Date().toISOString() }, { merge: true });
    return true;
  } catch (e) {
    console.error("Error actualizando estado:", e);
    return false;
  }
};

// --- ADMIN: TODOS LOS PEDIDOS ---
window.obtenerTodosPedidos = async function() {
  try {
    const q = query(collection(db, "pedidos"), orderBy("fecha", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.error("Error obteniendo todos los pedidos:", e);
    return [];
  }
};

window.adminActualizarEstadoPedido = async function(pedidoId, uid, nuevoEstado) {
  try {
    // Leer el pedido actual para saber su estado y total
    let pedidoData = null;
    try {
      const snap = await getDoc(doc(db, "pedidos", pedidoId));
      if (snap.exists()) pedidoData = snap.data();
    } catch (e) {}

    await setDoc(doc(db, "pedidos", pedidoId),
      { estado: nuevoEstado, actualizado: new Date().toISOString() }, { merge: true });
    if (uid) {
      await setDoc(doc(db, "usuarios", uid, "pedidos", pedidoId),
        { estado: nuevoEstado, actualizado: new Date().toISOString() }, { merge: true });
    }

    // --- PRETTYPOINTS: acreditar al confirmar (1 punto por cada RD$1,000 gastados) ---
    if (nuevoEstado === 'confirmado' && uid && pedidoData) {
      // Solo dar puntos si no se han dado ya por este pedido
      if (!pedidoData.puntosOtorgados) {
        // El total lo escribió la clienta: se recalcula con los precios de la
        // tienda y se usa el MENOR de los dos (nadie infla sus puntos).
        const recalculado = await totalSegunTienda(pedidoData.productos);
        const base = Math.min(Number(pedidoData.total) || 0, recalculado);
        const puntos = Math.floor(base / 1000);
        if (puntos > 0) {
          await sumarPuntos(uid, puntos, `Pedido ${pedidoId}`);
        }
        // Marcar que ya se dieron los puntos
        await setDoc(doc(db, "pedidos", pedidoId), { puntosOtorgados: true }, { merge: true });
        await setDoc(doc(db, "usuarios", uid, "pedidos", pedidoId), { puntosOtorgados: true }, { merge: true });
      }
    }
    return true;
  } catch (e) {
    console.error("Error admin actualizar pedido:", e);
    return false;
  }
};

// Total de un pedido con los precios ACTUALES de la tienda (precio de oferta
// si tiene). Si un producto ya no existe, se toma el precio del pedido.
async function totalSegunTienda(productos) {
  let total = 0;
  for (const it of (productos || [])) {
    const cantidad = Math.max(0, parseInt(it.cantidad) || 0);
    let precio = Number(it.precio) || 0;
    try {
      const snap = it.id ? await getDoc(doc(db, "productos", String(it.id))) : null;
      if (snap && snap.exists()) {
        const p = snap.data();
        precio = (p.precioOferta > 0 && p.precioOferta < p.precio) ? p.precioOferta : (Number(p.precio) || 0);
      }
    } catch (e) { /* sin conexión: se queda el del pedido */ }
    total += precio * cantidad;
  }
  return total;
}
window.totalSegunTienda = totalSegunTienda;

// --- PRETTYPOINTS ---
// Suma (o resta si es negativo) puntos a un usuario
async function sumarPuntos(uid, cantidad, motivo) {
  try {
    const ref = doc(db, "usuarios", uid);
    const snap = await getDoc(ref);
    const actual = (snap.exists() && typeof snap.data().puntos === 'number') ? snap.data().puntos : 0;
    const nuevo = Math.max(0, actual + cantidad);
    await setDoc(ref, { puntos: nuevo }, { merge: true });
    // Guardar en historial de puntos
    const movId = "M" + Date.now();
    await setDoc(doc(db, "usuarios", uid, "puntos", movId), {
      id: movId,
      cantidad: cantidad,
      motivo: motivo || "",
      fecha: new Date().toISOString()
    });
    return nuevo;
  } catch (e) {
    console.error("Error sumando puntos:", e);
    return null;
  }
}

window.obtenerPuntos = async function() {
  const user = auth.currentUser;
  if (!user) return 0;
  try {
    const snap = await getDoc(doc(db, "usuarios", user.uid));
    return (snap.exists() && typeof snap.data().puntos === 'number') ? snap.data().puntos : 0;
  } catch (e) {
    console.error("Error obteniendo puntos:", e);
    return 0;
  }
};

window.obtenerHistorialPuntos = async function() {
  const user = auth.currentUser;
  if (!user) return [];
  try {
    const q = query(collection(db, "usuarios", user.uid, "puntos"), orderBy("fecha", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch (e) {
    return [];
  }
};

// Admin: ajustar puntos manualmente a un usuario por su uid
window.adminAjustarPuntos = async function(uid, cantidad, motivo) {
  if (!uid) return null;
  return await sumarPuntos(uid, cantidad, motivo || "Ajuste manual");
};

// Canjear: descuenta los puntos Y registra el canje en UN SOLO lote.
// Las reglas exigen que el saldo baje exactamente el costo, así nadie puede
// registrar un canje sin pagarlo. Devuelve { id } | { error: 'saldo' | 'espera' | 'fallo' }
window.canjearProducto = async function({ producto, refId, costo }) {
  const user = auth.currentUser;
  if (!user) return { error: 'fallo' };
  costo = parseInt(costo) || 0;
  if (costo <= 0) return { error: 'fallo' };
  try {
    const refUsuario = doc(db, "usuarios", user.uid);
    const snap = await getDoc(refUsuario);
    const actual = (snap.exists() && typeof snap.data().puntos === 'number') ? snap.data().puntos : 0;
    if (actual < costo) return { error: 'saldo' };

    const ahora = Date.now();
    const canjeId = "CJ" + ahora;
    const movId = "M" + ahora;
    const data = {
      id: canjeId,
      uid: user.uid,
      email: user.email,
      producto: recortar(producto, 200),
      refId: recortar(refId, 200),
      costoPuntos: costo,
      estado: "pendiente",
      fecha: new Date(ahora).toISOString()
    };
    const lote = writeBatch(db);
    lote.set(refUsuario, { puntos: actual - costo, ultimoCanje: serverTimestamp() }, { merge: true });
    lote.set(doc(db, "usuarios", user.uid, "puntos", movId),
      { id: movId, cantidad: -costo, motivo: recortar(`Canje: ${producto}`, 200), fecha: data.fecha });
    lote.set(doc(db, "canjes", canjeId), data);
    lote.set(doc(db, "usuarios", user.uid, "canjes", canjeId), data);
    await lote.commit();
    return { id: canjeId };
  } catch (e) {
    console.error("Error canjeando:", e);
    // Lo más común: otro canje hace menos de 10 segundos (o el saldo cambió)
    return { error: e.code === 'permission-denied' ? 'espera' : 'fallo' };
  }
};

// --- PRODUCTOS CANJEABLES ---
window.guardarCanjeable = async function(item) {
  try {
    if (!item.id) item.id = "C" + Date.now();
    item.actualizado = new Date().toISOString();
    await setDoc(doc(db, "canjeables", item.id), item);
    return item.id;
  } catch (e) {
    console.error("Error guardando canjeable:", e);
    return null;
  }
};

window.obtenerCanjeables = async function() {
  try {
    const snap = await getDocs(collection(db, "canjeables"));
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.error("Error obteniendo canjeables:", e);
    return [];
  }
};

window.eliminarCanjeable = async function(id) {
  try {
    await deleteDoc(doc(db, "canjeables", id));
    return true;
  } catch (e) {
    console.error("Error eliminando canjeable:", e);
    return false;
  }
};

window.obtenerTodosCanjes = async function() {
  try {
    const q = query(collection(db, "canjes"), orderBy("fecha", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.error("Error obteniendo canjes:", e);
    return [];
  }
};

window.actualizarEstadoCanje = async function(canjeId, uid, nuevoEstado) {
  try {
    await setDoc(doc(db, "canjes", canjeId), { estado: nuevoEstado }, { merge: true });
    if (uid) {
      await setDoc(doc(db, "usuarios", uid, "canjes", canjeId), { estado: nuevoEstado }, { merge: true });
    }
    return true;
  } catch (e) {
    console.error("Error actualizando canje:", e);
    return false;
  }
};

window.adminEliminarPedido = async function(pedidoId, uid) {
  try {
    await deleteDoc(doc(db, "pedidos", pedidoId));
    if (uid) {
      await deleteDoc(doc(db, "usuarios", uid, "pedidos", pedidoId));
    }
    return true;
  } catch (e) {
    console.error("Error eliminando pedido:", e);
    return false;
  }
};

// --- FAVORITOS ---
// Caché local del usuario actual para que los corazones funcionen rápido
let usuarioActualUid = null;
window.favoritosCache = new Set();

window.estaEnFavoritos = function(productoId) {
  return window.favoritosCache.has(productoId);
};

window.toggleFavorito = async function(productoId) {
  if (!usuarioActualUid) {
    // No logueado: redirigir a auth
    window.location.href = "auth.html";
    return false;
  }
  try {
    if (window.favoritosCache.has(productoId)) {
      // Quitar
      await deleteDoc(doc(db, "usuarios", usuarioActualUid, "favoritos", productoId));
      window.favoritosCache.delete(productoId);
      return false;
    } else {
      // Agregar
      await setDoc(doc(db, "usuarios", usuarioActualUid, "favoritos", productoId), {
        productoId: productoId,
        fecha: new Date().toISOString()
      });
      window.favoritosCache.add(productoId);
      return true;
    }
  } catch (e) {
    console.error("Error toggle favorito:", e);
    return window.favoritosCache.has(productoId);
  }
};

window.obtenerFavoritos = async function() {
  if (!usuarioActualUid) return [];
  try {
    const snap = await getDocs(collection(db, "usuarios", usuarioActualUid, "favoritos"));
    return snap.docs.map(d => d.data().productoId);
  } catch (e) {
    console.error("Error obteniendo favoritos:", e);
    return [];
  }
};

async function cargarFavoritosUsuario(uid) {
  try {
    const snap = await getDocs(collection(db, "usuarios", uid, "favoritos"));
    window.favoritosCache = new Set(snap.docs.map(d => d.data().productoId));
    // Disparar evento para que las tarjetas se actualicen
    document.dispatchEvent(new Event("favoritos-cargados"));
  } catch (e) {
    console.error("Error cargando favoritos:", e);
  }
}

// --- RECUPERAR CONTRASEÑA ---
window.firebaseRecuperarPass = async function(email) {
  try {
    await sendPasswordResetEmail(auth, email);
    return { ok: true };
  } catch (error) {
    // Si la cuenta no existe se responde igual que si existiera (no revela correos)
    if (error.code === 'auth/user-not-found') return { ok: true };
    let msg = 'Ocurrió un error. Intenta de nuevo.';
    if (error.code === 'auth/invalid-email')   msg = 'El correo electrónico no es válido.';
    if (error.code === 'auth/too-many-requests') msg = 'Demasiados intentos. Espera unos minutos.';
    return { ok: false, msg };
  }
};

// --- DETECTAR SESIÓN ---
onAuthStateChanged(auth, async (user) => {
  // Marcar que ya se verificó la sesión
  document.body.classList.add('auth-checked');

  // Estado global confiable de sesión (lo usan favoritos.js, pedidos.js, perfil.js)
  window._authChecked = true;
  window._loggedIn = !!user;
  window._currentUser = user || null;

  if (user) {
    usuarioActualUid = user.uid;
    cargarFavoritosUsuario(user.uid);

    const esAdmin = user.email === ADMIN_EMAIL;
    window._esAdmin = esAdmin;

    // Nombre provisional: se dispara YA para no retrasar a los demás
    // scripts que esperan 'sesion-verificada' (favoritos, pedidos, perfil).
    const nombreProvisional = (user.displayName || '').split(' ')[0] || 'Mi cuenta';
    window._nombreUsuario = nombreProvisional;

    // La UI del navbar/footer la pinta sesion-navbar.js con este detalle
    document.dispatchEvent(new CustomEvent('sesion-verificada', {
      detail: { loggedIn: true, user, nombre: nombreProvisional, esAdmin }
    }));

    // Acceso a admin.html
    if (window.location.pathname.endsWith('admin.html')) {
      if (esAdmin && typeof window.adminAcceso === 'function') {
        window.adminAcceso(user.email);
      } else if (typeof window.adminDenegado === 'function') {
        window.adminDenegado();
      }
    }

    // El nombre real vive en Firestore; cuando llega se actualiza el menú.
    try {
      const docSnap = await getDoc(doc(db, "usuarios", user.uid));
      if (docSnap.exists() && docSnap.data().nombre) {
        window._nombreUsuario = docSnap.data().nombre;
        document.dispatchEvent(new CustomEvent('nombre-usuario', {
          detail: { nombre: window._nombreUsuario }
        }));
      }
    } catch(e) { console.error(e); }

  } else {
    usuarioActualUid = null;
    window.favoritosCache = new Set();
    window._esAdmin = false;
    window._nombreUsuario = null;

    document.dispatchEvent(new CustomEvent('sesion-verificada', {
      detail: { loggedIn: false, user: null, nombre: null, esAdmin: false }
    }));

    if (window.location.pathname.endsWith('admin.html') && typeof window.adminDenegado === 'function') {
      window.adminDenegado();
    }
  }
});