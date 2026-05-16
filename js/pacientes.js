/**
 * SIGEH — Módulo de Gestión de Pacientes
 * S: Solo gestiona el CRUD del catálogo de pacientes.
 * O: Para añadir campos al paciente, extender _validatePacienteForm()
 *    sin modificar guardarPaciente() ni editarPaciente().
 * L: renderPacientes() puede sustituirse sin romper el CRUD.
 * D: Depende de utils.js y db.js únicamente.
 *
 * CAMBIOS v2.5.1:
 *  - Validación de formato de email agregada.
 *  - CRUD completo: botón Editar precarga el formulario y actualiza en vez de insertar.
 */

'use strict';

/* ID del paciente en edición (null = modo nuevo) */
let _editingPacienteId = null;

/* ── Abrir formulario en modo NUEVO ── */
function togglePacienteForm() {
  const card     = document.getElementById('pacienteFormCard');
  const isHidden = card.style.display === 'none' || card.style.display === '';
  card.style.display = isHidden ? 'block' : 'none';

  if (isHidden) {
    _editingPacienteId = null;
    _resetPacienteForm();
    document.getElementById('pacienteFormTitle').textContent = 'Registrar Nuevo Paciente';
    document.getElementById('pacienteSaveBtn').textContent   = 'Guardar Paciente';
  }
}

/* ── Abrir formulario en modo EDITAR ── */
function editarPaciente(id) {
  const p = DB.getAll('pacientes').find(x => x.id === id);
  if (!p) return;

  _editingPacienteId = id;
  document.getElementById('pacienteFormTitle').textContent  = 'Editar Paciente';
  document.getElementById('pacienteSaveBtn').textContent    = 'Actualizar Paciente';

  document.getElementById('p-nombre').value     = p.nombre;
  document.getElementById('p-doc').value        = p.documento;
  document.getElementById('p-tel').value        = p.telefono;
  document.getElementById('p-email').value      = p.email || '';
  document.getElementById('p-nacimiento').value = p.nacimiento || '';
  document.getElementById('p-genero').value     = p.genero || '';
  document.getElementById('p-eps').value        = p.eps || '';
  hideError('p-err');

  const card = document.getElementById('pacienteFormCard');
  card.style.display = 'block';
  card.scrollIntoView({ behavior: 'smooth' });
}

/* ── Limpiar formulario ── */
function _resetPacienteForm() {
  clearFields(['p-nombre', 'p-doc', 'p-tel', 'p-email', 'p-nacimiento', 'p-eps']);
  document.getElementById('p-genero').value = '';
  hideError('p-err');
}

/* ── Validar campos ── */
function _validatePacienteForm(n, d, t, f, e) {
  if (!n) return 'El nombre es obligatorio.';
  if (!d) return 'El número de documento es obligatorio.';
  if (!t) return 'El teléfono es obligatorio.';
  if (!f) return 'La fecha de nacimiento es obligatoria.';
  if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return 'El correo ingresado no es válido.';
  return null;
}

/* ── Calcular edad ── */
function _calcEdad(fechaNac) {
  if (!fechaNac) return '—';
  const hoy = new Date();
  const nac = new Date(fechaNac);
  let edad  = hoy.getFullYear() - nac.getFullYear();
  const m   = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
  return edad;
}

/* ── Guardar paciente (nuevo o edición) ── */
function guardarPaciente() {
  const n   = document.getElementById('p-nombre').value.trim();
  const d   = document.getElementById('p-doc').value.trim();
  const t   = document.getElementById('p-tel').value.trim();
  const e   = document.getElementById('p-email').value.trim().toLowerCase();
  const f   = document.getElementById('p-nacimiento').value;
  const g   = document.getElementById('p-genero').value;
  const eps = document.getElementById('p-eps').value.trim();
  const err = _validatePacienteForm(n, d, t, f, e);

  hideError('p-err');
  if (err) { showError('p-err', err); return; }

  /* Verifica documento duplicado (excluye el propio si es edición) */
  const duplicado = DB.getAll('pacientes').find(
    p => p.documento === d && p.id !== _editingPacienteId
  );
  if (duplicado) { showError('p-err', 'Ya existe un paciente con ese documento.'); return; }

  if (_editingPacienteId) {
    DB.update('pacientes', {
      id: _editingPacienteId,
      nombre: n, documento: d, telefono: t, email: e, nacimiento: f, genero: g, eps
    });
    toast('✏️ Paciente actualizado correctamente.');
  } else {
    DB.insert('pacientes', { nombre: n, documento: d, telefono: t, email: e, nacimiento: f, genero: g, eps });
    toast('✅ Paciente registrado correctamente.');
  }

  _editingPacienteId = null;
  renderPacientes();
  updateDashboardStats();
  document.getElementById('pacienteFormCard').style.display = 'none';
}

/* ── Eliminar paciente ── */
function eliminarPaciente(id) {
  if (!confirm('¿Eliminar este paciente? También se eliminarán sus citas y facturas asociadas.')) return;
  DB.remove('pacientes', id);
  DB.save('citas',    DB.getAll('citas').filter(c => c.pacienteId !== id));
  DB.save('facturas', DB.getAll('facturas').filter(f => f.pacienteId !== id));
  renderPacientes();
  updateDashboardStats();
  toast('🗑️ Paciente eliminado.', '#e74c3c');
}

/* ── Renderizar tabla ── */
function renderPacientes() {
  const tbody     = document.getElementById('pacientesBody');
  const empty     = document.getElementById('pacientesEmpty');
  const pacientes = DB.getAll('pacientes');

  if (!pacientes.length) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = pacientes.map(p => `
    <tr>
      <td><b>P${String(p.id).padStart(3, '0')}</b></td>
      <td>${escapeHtml(p.nombre)}</td>
      <td>${escapeHtml(p.documento)}</td>
      <td>${_calcEdad(p.nacimiento)} años</td>
      <td>${escapeHtml(p.telefono)}</td>
      <td>${escapeHtml(p.email) || '—'}</td>
      <td>${escapeHtml(p.eps) || '—'}</td>
      <td>
        <button class="btn-p btn-ghost-p" style="font-size:12px;padding:6px 12px;margin-right:6px"
          onclick="editarPaciente(${p.id})">✏️ Editar</button>
        <button class="btn-p btn-danger-p"
          onclick="eliminarPaciente(${p.id})">✕ Eliminar</button>
      </td>
    </tr>
  `).join('');
}
