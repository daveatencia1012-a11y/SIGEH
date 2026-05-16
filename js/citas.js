/**
 * SIGEH — Módulo de Gestión de Citas
 * S: Solo gestiona el CRUD de citas médicas.
 * O: Nuevos estados o campos se agregan en _validateCitaForm() y el modelo.
 * L: updateCStats() puede reemplazarse sin afectar el CRUD.
 * D: Depende de utils.js y db.js únicamente.
 *
 * CAMBIOS v2.5:
 *  - Persistencia real en localStorage vía DB.
 *  - El campo Paciente ahora es un <select> que carga desde la DB de pacientes.
 *  - Al seleccionar paciente se autocompleta el documento.
 *  - XSS corregido: se usa escapeHtml() en el render.
 */

'use strict';

/* ── Cargar pacientes en el select del formulario ── */
function _loadPacientesSelect() {
  const sel = document.getElementById('c-paciente');
  if (!sel) return;
  const pacientes = DB.getAll('pacientes');
  sel.innerHTML = '<option value="">-- Seleccione paciente --</option>' +
    pacientes.map(p => `<option value="${p.id}" data-doc="${escapeHtml(p.documento)}">${escapeHtml(p.nombre)}</option>`).join('');
}

/* ── Autocompletar documento al seleccionar paciente ── */
function onPacienteChange() {
  const sel    = document.getElementById('c-paciente');
  const docFld = document.getElementById('c-doc');
  const opt    = sel.options[sel.selectedIndex];
  docFld.value = opt?.dataset?.doc || '';
}

/* ── Mostrar / ocultar formulario ── */
function toggleCitaForm() {
  const card     = document.getElementById('citaFormCard');
  const isHidden = card.style.display === 'none' || card.style.display === '';
  card.style.display = isHidden ? 'block' : 'none';

  if (isHidden) {
    _loadPacientesSelect();
    clearFields(['c-doc', 'c-obs', 'c-fecha', 'c-hora']);
    document.getElementById('c-paciente').value = '';
    document.getElementById('c-esp').value      = '';
    document.getElementById('c-medico').value   = '';
    document.getElementById('c-estado').value   = 'Pendiente';
    hideError('c-err');
  }
}

/* ── Validar campos del formulario ── */
function _validateCitaForm(pac, d, e, m, f, h) {
  if (!pac) return 'Seleccione un paciente.';
  if (!d)   return 'El documento es obligatorio.';
  if (!e)   return 'Seleccione una especialidad.';
  if (!m)   return 'Seleccione un médico.';
  if (!f)   return 'Seleccione una fecha.';
  if (!h)   return 'Seleccione una hora.';
  return null;
}

/* ── Registrar nueva cita ── */
function registrarCita() {
  const pacId = document.getElementById('c-paciente').value;
  const d     = document.getElementById('c-doc').value.trim();
  const e     = document.getElementById('c-esp').value;
  const m     = document.getElementById('c-medico').value;
  const s     = document.getElementById('c-estado').value;
  const f     = document.getElementById('c-fecha').value;
  const h     = document.getElementById('c-hora').value;
  const o     = document.getElementById('c-obs').value.trim();

  /* Nombre del paciente desde el select */
  const sel    = document.getElementById('c-paciente');
  const nombre = sel.options[sel.selectedIndex]?.text || '';

  const err = _validateCitaForm(pacId, d, e, m, f, h);
  hideError('c-err');
  if (err) { showError('c-err', err); return; }

  DB.insert('citas', { pacienteId: Number(pacId), nombre, d, e, m, s, f, h, o });
  renderCitas();
  updateCStats();
  updateDashboardStats();
  toggleCitaForm();
  toast('✅ Cita registrada correctamente.');
}

/* ── Eliminar cita por ID ── */
function eliminarCita(id) {
  if (!confirm('¿Eliminar esta cita?')) return;
  DB.remove('citas', id);
  renderCitas();
  updateCStats();
  updateDashboardStats();
  toast('🗑️ Cita eliminada.', '#e74c3c');
}

/* ── Renderizar tabla de citas ── */
function renderCitas() {
  const tbody = document.getElementById('citasBody');
  const empty = document.getElementById('citasEmpty');
  const citas = DB.getAll('citas');

  if (!citas.length) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = citas.map(c => `
    <tr>
      <td><b>C${String(c.id).padStart(3, '0')}</b></td>
      <td>${escapeHtml(c.nombre)}</td>
      <td>${escapeHtml(c.d)}</td>
      <td>${escapeHtml(c.e)}</td>
      <td>${escapeHtml(c.m)}</td>
      <td>${fmtDate(c.f)}</td>
      <td>${escapeHtml(c.h)}</td>
      <td><span class="badge ${badgeCls(c.s)}">${c.s}</span></td>
      <td>
        <button class="btn-p btn-danger-p" onclick="eliminarCita(${c.id})">✕ Eliminar</button>
      </td>
    </tr>
  `).join('');
}

/* ── Actualizar estadísticas de citas ── */
function updateCStats() {
  const citas = DB.getAll('citas');
  document.getElementById('c-total').textContent = citas.length;
  document.getElementById('c-pend').textContent  = citas.filter(c => c.s === 'Pendiente').length;
  document.getElementById('c-canc').textContent  = citas.filter(c => c.s === 'Cancelada').length;
}
