// ===========================
// PRETTY ROOM - RESET.JS
// ===========================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, verifyPasswordResetCode, confirmPasswordReset } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const firebaseConfig = {
  apiKey:            "AIzaSyBty98BeyVjkFkrPNWKyaHiYYB7oZ-1K1E",
  authDomain:        "pretty-room.firebaseapp.com",
  projectId:         "pretty-room",
  storageBucket:     "pretty-room.firebasestorage.app",
  messagingSenderId: "91792957902",
  appId:             "1:91792957902:web:3dd9745bd79cafc2360b9f",
  measurementId:     "G-R6VFBWYK5B"
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);

// --- Leer el código del enlace ---
function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

const oobCode = getParam("oobCode"); // código de Firebase
const mode    = getParam("mode");    // debe ser "resetPassword"

let userEmail = null;

// --- Mostrar el formulario o el error ---
async function inicializar() {
  if (mode !== "resetPassword" || !oobCode) {
    mostrarInvalido();
    return;
  }

  try {
    // Verificar que el código sea válido y obtener el email
    userEmail = await verifyPasswordResetCode(auth, oobCode);
    document.getElementById("resetCargando").style.display = "none";
    document.getElementById("resetForm").classList.remove("hidden");
    document.getElementById("resetUserEmail").innerHTML =
      `Define una nueva contraseña para <strong>${userEmail}</strong>`;
  } catch (e) {
    console.error(e);
    mostrarInvalido();
  }
}

function mostrarInvalido() {
  document.getElementById("resetCargando").style.display = "none";
  document.getElementById("resetInvalido").classList.remove("hidden");
}

// --- Mostrar/ocultar contraseña ---
window.togglePassReset = function(inputId, iconId) {
  const input = document.getElementById(inputId);
  const icon  = document.getElementById(iconId);
  if (input.type === "password") {
    input.type = "text";
    icon.className = "ti ti-eye-off";
  } else {
    input.type = "password";
    icon.className = "ti ti-eye";
  }
};

// --- Mostrar mensajes ---
function mostrarError(msg) {
  const el = document.getElementById("resetError");
  el.innerHTML = `<i class="ti ti-alert-circle"></i> ${msg}`;
  el.style.display = "flex";
  document.getElementById("resetSuccess").style.display = "none";
}

function mostrarExito(msg) {
  const el = document.getElementById("resetSuccess");
  el.innerHTML = `<i class="ti ti-circle-check"></i> ${msg}`;
  el.style.display = "flex";
  document.getElementById("resetError").style.display = "none";
}

// --- Guardar nueva contraseña ---
window.guardarNuevaPass = async function() {
  const p1 = document.getElementById("newPass").value;
  const p2 = document.getElementById("newPass2").value;

  if (!p1 || !p2) {
    mostrarError("Por favor completa ambos campos.");
    return;
  }
  if (p1.length < 6) {
    mostrarError("La contraseña debe tener al menos 6 caracteres.");
    return;
  }
  if (p1 !== p2) {
    mostrarError("Las contraseñas no coinciden.");
    return;
  }

  const btn = document.getElementById("btnGuardarPass");
  btn.disabled = true;
  btn.innerHTML = "Guardando...";

  try {
    await confirmPasswordReset(auth, oobCode, p1);
    mostrarExito("¡Contraseña actualizada! Redirigiendo al inicio de sesión...");
    setTimeout(() => { window.location.href = "auth.html"; }, 2000);
  } catch (e) {
    let msg = "No se pudo actualizar la contraseña. El enlace puede haber expirado.";
    if (e.code === "auth/weak-password") msg = "La contraseña es muy débil.";
    if (e.code === "auth/expired-action-code") msg = "Este enlace ya expiró. Solicita uno nuevo.";
    if (e.code === "auth/invalid-action-code") msg = "Este enlace no es válido.";
    mostrarError(msg);
    btn.disabled = false;
    btn.innerHTML = '<i class="ti ti-device-floppy"></i> Guardar contraseña';
  }
};

inicializar();