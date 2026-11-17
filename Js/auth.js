// ===========================
// PRETTY ROOM - AUTH.JS
// ===========================

// --- CAMBIAR TABS ---
window.switchTab = function(tab) {
  const loginForm    = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const tabLogin     = document.getElementById('tabLogin');
  const tabRegister  = document.getElementById('tabRegister');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
  } else {
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
  }
}

// --- MOSTRAR/OCULTAR CONTRASEÑA ---
window.togglePassword = function(inputId) {
  const input  = document.getElementById(inputId);
  const iconId = inputId === 'loginPassword' ? 'iconLoginPass' : 'iconRegPass';
  const icon   = document.getElementById(iconId);

  if (input.type === 'password') {
    input.type = 'text';
    icon.className = 'ti ti-eye-off';
  } else {
    input.type = 'password';
    icon.className = 'ti ti-eye';
  }
}

// --- MOSTRAR MENSAJES ---
window.showError = function(elementId, msg) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.innerHTML = `<i class="ti ti-alert-circle"></i> ${msg}`;
  el.style.display = 'flex';
}

window.showSuccess = function(elementId, msg) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.innerHTML = `<i class="ti ti-circle-check"></i> ${msg}`;
  el.style.display = 'flex';
}

function hideMessages() {
  ['loginError','loginSuccess','registerError','registerSuccess'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// --- LÍMITE DE INTENTOS (primera capa; Firebase también frena en su servidor) ---
// Desde el 5.º fallo seguido hay que esperar: 30 s, 1, 2, 4, 8 min… hasta 15 min.
const CLAVE_FALLOS = 'pr_login_fallos';
function leerLocal(clave, porDefecto) {
  try { return JSON.parse(localStorage.getItem(clave)) || porDefecto; } catch (e) { return porDefecto; }
}
function guardarLocal(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* bloqueado: sin límite local */ }
}
const esperaLogin = () => Math.max(0, (leerLocal(CLAVE_FALLOS, {}).hasta || 0) - Date.now());
const textoEspera = ms => { const s = Math.ceil(ms / 1000); return s >= 60 ? `${Math.ceil(s / 60)} min` : `${s} s`; };

// Devuelve true si con este fallo quedó bloqueado
window.registrarFalloLogin = function() {
  const f = leerLocal(CLAVE_FALLOS, { n: 0, hasta: 0 });
  f.n = (f.n || 0) + 1;
  if (f.n >= 5) f.hasta = Date.now() + Math.min(30000 * 2 ** (f.n - 5), 15 * 60000);
  guardarLocal(CLAVE_FALLOS, f);
  if (esperaLogin() > 0) { mostrarBloqueoLogin(); return true; }
  return false;
};
window.limpiarFallosLogin = () => guardarLocal(CLAVE_FALLOS, { n: 0, hasta: 0 });

let relojLogin = null;
function mostrarBloqueoLogin() {
  const btn = document.querySelector('[onclick="loginUser()"]');
  clearInterval(relojLogin);
  const tick = () => {
    const ms = esperaLogin();
    if (ms <= 0) {
      clearInterval(relojLogin);
      if (btn) btn.disabled = false;
      const el = document.getElementById('loginError');
      if (el) el.style.display = 'none';
      return;
    }
    if (btn) btn.disabled = true;
    window.showError('loginError', `Demasiados intentos. Espera ${textoEspera(ms)} para volver a intentar.`);
  };
  tick();
  relojLogin = setInterval(tick, 1000);
}
if (esperaLogin() > 0) document.addEventListener('DOMContentLoaded', mostrarBloqueoLogin);

// "Olvidé mi contraseña": máximo 1 envío por minuto y 5 por hora
const CLAVE_RECUPERAR = 'pr_recuperar_envios';
function puedeRecuperar() {
  const ahora = Date.now();
  const envios = leerLocal(CLAVE_RECUPERAR, []).filter(t => ahora - t < 3600000);
  if (envios.length && ahora - envios[envios.length - 1] < 60000) return 'Ya te enviamos un enlace. Espera un minuto antes de pedir otro.';
  if (envios.length >= 5) return 'Ya pediste varios enlaces. Revisa tu correo (y spam) o intenta en una hora.';
  return '';
}
function anotarRecuperar() {
  const ahora = Date.now();
  guardarLocal(CLAVE_RECUPERAR, [...leerLocal(CLAVE_RECUPERAR, []).filter(t => ahora - t < 3600000), ahora]);
}

// --- LOGIN ---
window.loginUser = function() {
  hideMessages();
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) {
    window.showError('loginError', 'Por favor completa todos los campos.');
    return;
  }
  if (!validateEmail(email)) {
    window.showError('loginError', 'Ingresa un correo electrónico válido.');
    return;
  }
  if (esperaLogin() > 0) {
    mostrarBloqueoLogin();
    return;
  }

  if (typeof window.firebaseLogin === 'function') {
    window.firebaseLogin(email, password);
  } else {
    window.showError('loginError', 'Error de conexión. Recarga la página.');
  }
}

// --- REGISTRO ---
window.registerUser = function() {
  hideMessages();
  const firstName = document.getElementById('regFirstName').value.trim();
  const lastName  = document.getElementById('regLastName').value.trim();
  const email     = document.getElementById('regEmail').value.trim();
  const phone     = document.getElementById('regPhone').value.trim();
  const password  = document.getElementById('regPassword').value;
  const password2 = document.getElementById('regPassword2').value;
  const marketing = document.getElementById('acceptMarketing').checked;
  const terms     = document.getElementById('acceptTerms').checked;

  if (!firstName || !lastName || !email || !password || !password2) {
    window.showError('registerError', 'Por favor completa todos los campos obligatorios.');
    return;
  }
  if (!validateEmail(email)) {
    window.showError('registerError', 'Ingresa un correo electrónico válido.');
    return;
  }
  if (password.length < 6) {
    window.showError('registerError', 'La contraseña debe tener al menos 6 caracteres.');
    return;
  }
  if (password !== password2) {
    window.showError('registerError', 'Las contraseñas no coinciden.');
    return;
  }
  if (!terms) {
    window.showError('registerError', 'Debes aceptar los términos y condiciones.');
    return;
  }

  const userData = { firstName, lastName, email, phone, marketing };

  if (typeof window.firebaseRegister === 'function') {
    window.firebaseRegister(email, password, userData);
  } else {
    window.showError('registerError', 'Error de conexión. Recarga la página.');
  }
}

// --- DESHABILITAR BOTÓN HASTA ACEPTAR TÉRMINOS ---
document.addEventListener('DOMContentLoaded', () => {
  const checkTerms = document.getElementById('acceptTerms');
  if (!checkTerms) return;

  // Encontrar el botón "Crear mi cuenta" (el btn-primary dentro del form de registro)
  const registerForm = document.getElementById('registerForm');
  const btnRegister = registerForm ? registerForm.querySelector('button.btn-primary') : null;
  if (!btnRegister) return;

  function actualizarBoton() {
    if (checkTerms.checked) {
      btnRegister.disabled = false;
      btnRegister.style.opacity = '';
      btnRegister.style.cursor = '';
    } else {
      btnRegister.disabled = true;
      btnRegister.style.opacity = '0.5';
      btnRegister.style.cursor = 'not-allowed';
    }
  }

  // Estado inicial y al cambiar el check
  actualizarBoton();
  checkTerms.addEventListener('change', actualizarBoton);
});

// --- MODAL: RECUPERAR CONTRASEÑA ---
window.abrirRecuperar = function(e) {
  if (e) e.preventDefault();
  const modal = document.getElementById('recuperarModal');
  if (!modal) return;
  // Prellenar con el email del login si existe
  const loginEmail = document.getElementById('loginEmail');
  const recEmail = document.getElementById('recEmail');
  if (loginEmail && recEmail && loginEmail.value) recEmail.value = loginEmail.value;
  // Resetear mensajes
  document.getElementById('recError').style.display = 'none';
  document.getElementById('recSuccess').style.display = 'none';
  modal.classList.add('open');
  setTimeout(() => { if (recEmail) recEmail.focus(); }, 100);
};

window.cerrarRecuperar = function() {
  const modal = document.getElementById('recuperarModal');
  if (modal) modal.classList.remove('open');
};

window.enviarRecuperar = async function() {
  document.getElementById('recError').style.display = 'none';
  document.getElementById('recSuccess').style.display = 'none';

  const email = document.getElementById('recEmail').value.trim();
  if (!email) {
    window.showError('recError', 'Ingresa tu correo electrónico.');
    return;
  }
  if (!validateEmail(email)) {
    window.showError('recError', 'Ingresa un correo válido.');
    return;
  }
  if (typeof window.firebaseRecuperarPass !== 'function') {
    window.showError('recError', 'Error de conexión. Recarga la página.');
    return;
  }
  const limite = puedeRecuperar();
  if (limite) {
    window.showError('recError', limite);
    return;
  }

  const btn = document.getElementById('btnEnviarRec');
  if (btn) { btn.disabled = true; btn.textContent = 'Enviando...'; }

  const res = await window.firebaseRecuperarPass(email);

  if (btn) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-send"></i> Enviar enlace'; }

  if (res.ok) {
    anotarRecuperar();
    window.showSuccess('recSuccess', 'Si existe una cuenta con ese correo, te enviamos un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada y spam.');
  } else {
    window.showError('recError', res.msg);
  }
};

// Cerrar modal al hacer clic en overlay
document.addEventListener('click', (e) => {
  if (e.target && e.target.id === 'recuperarModal') {
    window.cerrarRecuperar();
  }
});

// --- ENTRAR CON GOOGLE (login o registro) ---
window.entrarConGoogle = function(origen) {
  hideMessages();
  if (typeof window.firebaseGoogle === 'function') {
    window.firebaseGoogle(origen === 'register' ? 'register' : 'login');
  } else {
    window.showError(origen === 'register' ? 'registerError' : 'loginError', 'Error de conexión. Recarga la página.');
  }
};
