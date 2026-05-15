/**
 * SIGEH — Módulo de Autenticación
 * S: Única responsabilidad: gestionar login/logout y estado de sesión.
 * O: La "base de datos" es un objeto configurable; se puede reemplazar
 *    sin tocar la lógica de doLogin() ni doLogout().
 * D: Este módulo depende de utils.js (goTo, toast), no al revés.
 */

'use strict';

/* ── Base de datos de usuarios del sistema (credenciales fijas de demo) ── */
const USERS_DB = {
  "admin@hospital.com":  { pass: "Admin123",  name: "Administrador", role: "Administrador"  },
  "medico@hospital.com": { pass: "Medico456", name: "Dr. García",    role: "Médico"         },
  "recep@hospital.com":  { pass: "Recep789",  name: "Recepcionista", role: "Recepcionista"  },
};

/* ── Estado de la sesión activa ── */
let currentUser = null;

/* ── Toggle visibilidad de contraseña ── */
function toggleEye() {
  const passInput = document.getElementById('l-pass');
  const eyeSvg    = document.getElementById('eye-svg');

  if (passInput.type === 'password') {
    passInput.type = 'text';
    eyeSvg.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>';
  } else {
    passInput.type = 'password';
    eyeSvg.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  }
}

/* ── Actualiza la UI del dashboard con los datos del usuario autenticado ── */
function _updateWelcomeUI(user) {
  document.getElementById('w-username').textContent   = user.name;
  document.getElementById('w-avatar').textContent     = user.name[0].toUpperCase();
  document.getElementById('hero-greeting').textContent = `Bienvenido, ${user.name} 👋`;
}

/* ── Proceso de login ── */
function doLogin() {
  const userInput = document.getElementById('l-user');
  const passInput = document.getElementById('l-pass');
  const loginBtn  = document.getElementById('loginBtn');
  const email     = userInput.value.trim();
  const password  = passInput.value;

  hideError('l-error');
  hideError('l-success');
  userInput.classList.remove('err');
  passInput.classList.remove('err');

  if (!email) {
    showError('l-error', '⚠️ El campo de usuario es obligatorio.');
    userInput.classList.add('err');
    return;
  }
  if (!password) {
    showError('l-error', '⚠️ El campo de contraseña es obligatorio.');
    passInput.classList.add('err');
    return;
  }

  loginBtn.disabled = true;
  loginBtn.innerHTML = '<span class="spinner"></span> Verificando...';

  /* Simula latencia de red */
  setTimeout(() => {
    const found = USERS_DB[email];
    if (found && found.pass === password) {
      currentUser = found;
      showError('l-success', '✅ Acceso concedido. Redirigiendo...');
      _updateWelcomeUI(found);
      setTimeout(() => {
        loginBtn.innerHTML = 'Iniciar Sesión';
        loginBtn.disabled  = false;
        goTo('page-welcome');
      }, 800);
    } else {
      loginBtn.innerHTML = 'Iniciar Sesión';
      loginBtn.disabled  = false;
      showError('l-error', '⚠️ Usuario o contraseña incorrectos.');
      userInput.classList.add('err');
      passInput.classList.add('err');
    }
  }, 1300);
}

/* ── Cerrar sesión ── */
function doLogout() {
  currentUser = null;
  document.getElementById('l-user').value = '';
  document.getElementById('l-pass').value = '';
  hideError('l-error');
  hideError('l-success');
  goTo('page-login');
}

/* ── Tecla Enter en la pantalla de login ── */
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.getElementById('page-login').classList.contains('active')) {
    doLogin();
  }
});
