/**
 * SIGEH — Módulo de Autenticación
 * S: Única responsabilidad: gestionar login/logout y estado de sesión.
 * O: Los roles y permisos se definen en ROLE_MODULES; se extienden sin
 *    tocar doLogin() ni doLogout().
 * D: Depende de utils.js y db.js, no al revés.
 *
 * CAMBIOS v2.5:
 *  - Credenciales se leen desde DB (colección 'usuarios') en vez de estar hardcodeadas.
 *  - Si no hay usuarios en DB, se cargan usuarios semilla (seed) la primera vez.
 *  - Control de acceso por rol: cada rol ve solo los módulos que le corresponden.
 *  - Las contraseñas del seed se guardan con btoa() (ofuscación básica).
 *    En producción real se usaría hashing en servidor.
 */

'use strict';

/* ══════════════════════════════
   Configuración de roles y módulos visibles
   O: Para agregar un rol o cambiar permisos, solo editar este objeto.
══════════════════════════════ */
const ROLE_MODULES = {
  'Administrador': ['page-login-module', 'page-pacientes', 'page-citas', 'page-facturacion'],
  'Médico':        ['page-pacientes', 'page-citas'],
  'Recepcionista': ['page-pacientes', 'page-citas', 'page-facturacion'],
};

/* IDs de las tarjetas de módulo en el dashboard (mismo orden) */
const MODULE_CARDS = {
  'page-login-module': 'card-usuarios',
  'page-pacientes':    'card-pacientes',
  'page-citas':        'card-citas',
  'page-facturacion':  'card-facturacion',
};

/* ── Estado de la sesión activa ── */
let currentUser = null;

/* ══════════════════════════════
   Control de acceso por rol
══════════════════════════════ */
function _applyRoleAccess(rol) {
  const allowed = ROLE_MODULES[rol] || [];

  Object.entries(MODULE_CARDS).forEach(([pageId, cardId]) => {
    const card = document.getElementById(cardId);
    if (!card) return;
    if (allowed.includes(pageId)) {
      card.style.display = '';
      card.style.opacity = '1';
      card.style.pointerEvents = '';
    } else {
      card.style.display = 'none';
    }
  });
}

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

/* ── Actualiza la UI del dashboard ── */
function _updateWelcomeUI(user) {
  document.getElementById('w-username').textContent    = user.nombre;
  document.getElementById('w-avatar').textContent      = user.nombre[0].toUpperCase();
  document.getElementById('hero-greeting').textContent = `Bienvenido, ${user.nombre} 👋`;
  document.getElementById('w-role-badge').textContent  = user.rol;
  _applyRoleAccess(user.rol);
}

/* ── Proceso de login ── */
async function doLogin() {
  const userInput = document.getElementById('l-user');
  const passInput = document.getElementById('l-pass');
  const loginBtn  = document.getElementById('loginBtn');
  const email     = userInput.value.trim().toLowerCase();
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

  try {
    const res = await fetch(API_BASE_URL + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (res.ok) {
      currentUser = data.user;
      showError('l-success', '✅ Acceso concedido. Redirigiendo...');
      _updateWelcomeUI(data.user);
      updateDashboardStats();
      setTimeout(() => {
        loginBtn.innerHTML = 'Iniciar Sesión';
        loginBtn.disabled  = false;
        goTo('page-welcome');
      }, 800);
    } else {
      loginBtn.innerHTML = 'Iniciar Sesión';
      loginBtn.disabled  = false;
      showError('l-error', '⚠️ ' + data.message);
      userInput.classList.add('err');
      passInput.classList.add('err');
    }
  } catch (err) {
    loginBtn.innerHTML = 'Iniciar Sesión';
    loginBtn.disabled  = false;
    showError('l-error', '⚠️ Error de conexión con el servidor.');
  }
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

/* ── Tecla Enter en login ── */
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.getElementById('page-login').classList.contains('active')) {
    doLogin();
  }
});

