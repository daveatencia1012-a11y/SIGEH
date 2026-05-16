/**
 * SIGEH — Módulo de Gestión de Usuarios
 * S: Solo gestiona el CRUD de usuarios del sistema.
 * O: Para añadir validaciones, extender _validateUserForm() sin tocar registrarUsuario().
 * L: renderUsers() puede sustituirse sin romper el CRUD.
 * D: Depende de utils.js y db.js únicamente.
 *
 * CAMBIOS v2.5.1:
 *  - Botón "Ver clave" por fila: muestra/oculta la contraseña solo cuando el admin lo necesita.
 */

'use strict';

/* ── Mostrar / ocultar formulario ── */
function toggleUserForm() {
  const card     = document.getElementById('userFormCard');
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
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return 'Ingresa un correo válido.';
  if (!p) return 'La contraseña es obligatoria.';
  if (p.length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
  if (!r) return 'Seleccione un rol.';
  return null;
}

/* ── Registrar nuevo usuario ── */
function registrarUsuario() {
  const n   = document.getElementById('u-nombre').value.trim();
  const e   = document.getElementById('u-email').value.trim().toLowerCase();
  const p   = document.getElementById('u-pass').value;
  const r   = document.getElementById('u-rol').value;
  const s   = document.getElementById('u-estado').value;
  const err = _validateUserForm(n, e, p, r);

  hideError('u-err');
  if (err) { showError('u-err', err); return; }

  const existe = DB.getAll('usuarios').find(u => u.email.toLowerCase() === e);
  if (existe) { showError('u-err', 'Ya existe un usuario con ese correo.'); return; }

  DB.insert('usuarios', { nombre: n, email: e, pass: btoa(p), rol: r, estado: s });
  renderUsers();
  toggleUserForm();
  toast('✅ Usuario registrado correctamente.');
}

/* ── Mostrar / ocultar contraseña en la fila ── */
function verClave(id) {
  const u    = DB.getAll('usuarios').find(x => x.id === id);
  const cell = document.getElementById(`pass-cell-${id}`);
  const btn  = document.getElementById(`pass-btn-${id}`);
  if (!u || !cell) return;

  const visible = cell.dataset.visible === 'true';
  if (visible) {
    cell.textContent     = '••••••••';
    cell.dataset.visible = 'false';
    if (btn) btn.textContent = '👁 Ver clave';
  } else {
    cell.textContent     = atob(u.pass);
    cell.dataset.visible = 'true';
    if (btn) btn.textContent = '🙈 Ocultar';
  }
}

/* ── Cambiar estado activo/inactivo ── */
function toggleEstadoUsuario(id) {
  const u = DB.getAll('usuarios').find(x => x.id === id);
  if (!u) return;

  if (currentUser && currentUser.id === id) {
    toast('⚠️ No puedes desactivar tu propia cuenta.', '#e74c3c');
    return;
  }

  u.estado = u.estado === 'Activo' ? 'Inactivo' : 'Activo';
  DB.update('usuarios', u);
  renderUsers();
  toast(`Usuario ${u.estado === 'Activo' ? 'activado' : 'desactivado'}.`);
}

/* ── Eliminar usuario por ID ── */
function eliminarUsuario(id) {
  if (currentUser && currentUser.id === id) {
    toast('⚠️ No puedes eliminar tu propia cuenta.', '#e74c3c');
    return;
  }
  if (!confirm('¿Eliminar este usuario?')) return;
  DB.remove('usuarios', id);
  renderUsers();
  toast('🗑️ Usuario eliminado.', '#e74c3c');
}

/* ── Renderizar tabla de usuarios ── */
function renderUsers() {
  const tbody = document.getElementById('usersBody');
  const empty = document.getElementById('usersEmpty');
  const users = DB.getAll('usuarios');

  if (!users.length) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = users.map(u => `
    <tr>
      <td><b>U${String(u.id).padStart(3, '0')}</b></td>
      <td>${escapeHtml(u.nombre)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>
        <span id="pass-cell-${u.id}" data-visible="false"
          style="font-family:monospace;font-size:13px;">••••••••</span>
      </td>
      <td><span class="badge bg-blue">${escapeHtml(u.rol)}</span></td>
      <td><span class="badge ${badgeCls(u.estado)}">${u.estado}</span></td>
      <td>
        <button id="pass-btn-${u.id}" class="btn-p btn-ghost-p"
          style="font-size:12px;padding:6px 12px;margin-right:6px"
          onclick="verClave(${u.id})">👁 Ver clave</button>
        <button class="btn-p btn-ghost-p"
          style="font-size:12px;padding:6px 12px;margin-right:6px"
          onclick="toggleEstadoUsuario(${u.id})">
          ${u.estado === 'Activo' ? '⏸ Desactivar' : '▶ Activar'}
        </button>
        <button class="btn-p btn-danger-p" onclick="eliminarUsuario(${u.id})">✕ Eliminar</button>
      </td>
    </tr>
  `).join('');
}
