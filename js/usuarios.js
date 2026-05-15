/**
 * SIGEH — Módulo de Gestión de Usuarios
 * S: Solo gestiona el CRUD de usuarios del sistema.
 * O: Para añadir validaciones adicionales, extender _validateUserForm()
 *    sin modificar registrarUsuario().
 * L: renderUsers() puede ser sustituida por otra implementación
 *    sin romper registrarUsuario() ni eliminarUsuario().
 * D: Depende de utils.js; no depende de otros módulos de negocio.
 */

'use strict';

let users = [];
let uCtr  = 1;

/* ── Mostrar / ocultar formulario ── */
function toggleUserForm() {
  const card = document.getElementById('userFormCard');
  const isHidden = card.style.display === 'none' || card.style.display === '';
  card.style.display = isHidden ? 'block' : 'none';

  if (isHidden) {
    clearFields(['u-nombre', 'u-email', 'u-pass']);
    document.getElementById('u-rol').value    = '';
    document.getElementById('u-estado').value = 'Activo';
    hideError('u-err');
  }
}

/* ── Validar campos del formulario ── */
function _validateUserForm(n, e, p, r) {
  if (!n) return 'El nombre es obligatorio.';
  if (!e) return 'El correo es obligatorio.';
  if (!p) return 'La contraseña es obligatoria.';
  if (!r) return 'Seleccione un rol.';
  return null;
}

/* ── Registrar nuevo usuario ── */
function registrarUsuario() {
  const n   = document.getElementById('u-nombre').value.trim();
  const e   = document.getElementById('u-email').value.trim();
  const p   = document.getElementById('u-pass').value;
  const r   = document.getElementById('u-rol').value;
  const s   = document.getElementById('u-estado').value;
  const err = _validateUserForm(n, e, p, r);

  hideError('u-err');
  if (err) { showError('u-err', err); return; }

  users.push({ id: uCtr++, n, e, p, r, s });
  renderUsers();
  toggleUserForm();
  toast('✅ Usuario registrado correctamente.');
}

/* ── Eliminar usuario por ID ── */
function eliminarUsuario(id) {
  if (!confirm('¿Eliminar este usuario?')) return;
  users = users.filter(u => u.id !== id);
  renderUsers();
  toast('🗑️ Usuario eliminado.', '#e74c3c');
}

/* ── Renderizar tabla de usuarios ── */
function renderUsers() {
  const tbody = document.getElementById('usersBody');
  const empty = document.getElementById('usersEmpty');

  if (!users.length) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = users.map(u => `
    <tr>
      <td><b>U${String(u.id).padStart(3, '0')}</b></td>
      <td>${u.n}</td>
      <td>${u.e}</td>
      <td><span class="badge bg-blue">${u.r}</span></td>
      <td><span class="badge ${badgeCls(u.s)}">${u.s}</span></td>
      <td>
        <button class="btn-p btn-danger-p" onclick="eliminarUsuario(${u.id})">✕ Eliminar</button>
      </td>
    </tr>
  `).join('');
}
