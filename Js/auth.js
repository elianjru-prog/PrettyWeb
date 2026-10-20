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

  const btn = document.getElementById('btnEnviarRec');
  if (btn) { btn.disabled = true; btn.textContent = 'Enviando...'; }

  const res = await window.firebaseRecuperarPass(email);

  if (btn) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-send"></i> Enviar enlace'; }

  if (res.ok) {
    window.showSuccess('recSuccess', 'Te enviamos un correo con el enlace para restablecer tu contraseña. Revisa tu bandeja de entrada y spam.');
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
