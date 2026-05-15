/**
 * SIGEH — Módulo de Gestión de Citas
 * S: Solo gestiona el CRUD de citas médicas.
 * O: Nuevos estados o campos se agregan en _validateCitaForm() y el modelo,
 *    sin modificar registrarCita() ni renderCitas().
 * L: updateCStats() puede reemplazarse por otra vista de estadísticas.
 * D: Depende de utils.js únicamente.
 */

'use strict';

let citas = [];
let cCtr  = 1;

/* ── Mostrar / ocultar formulario ── */
function toggleCitaForm() {
  const card     = document.getElementById('citaFormCard');
  const isHidden = card.style.display === 'none' || card.style.display === '';
  card.style.display = isHidden ? 'block' : 'none';

  if (isHidden) {
    clearFields(['c-nombre', 'c-doc', 'c-obs', 'c-fecha', 'c-hora']);
    document.getElementById('c-esp').value    = '';
    document.getElementById('c-medico').value = '';
    document.getElementById('c-estado').value = 'Pendiente';
    hideError('c-err');
  }
}

/* ── Validar campos del formulario ── */
function _validateCitaForm(n, d, e, m, f, h) {
  if (!n) return 'El nombre del paciente es obligatorio.';
  if (!d) return 'El documento es obligatorio.';
  if (!e) return 'Seleccione una especialidad.';
  if (!m) return 'Seleccione un médico.';
  if (!f) return 'Seleccione una fecha.';
  if (!h) return 'Seleccione una hora.';
  return null;
}

/* ── Registrar nueva cita ── */
function registrarCita() {
  const n   = document.getElementById('c-nombre').value.trim();
  const d   = document.getElementById('c-doc').value.trim();
  const e   = document.getElementById('c-esp').value;
  const m   = document.getElementById('c-medico').value;
  const s   = document.getElementById('c-estado').value;
  const f   = document.getElementById('c-fecha').value;
  const h   = document.getElementById('c-hora').value;
  const o   = document.getElementById('c-obs').value.trim();
  const err = _validateCitaForm(n, d, e, m, f, h);

  hideError('c-err');
  if (err) { showError('c-err', err); return; }

  citas.push({ id: cCtr++, n, d, e, m, s, f, h, o });
  renderCitas();
  updateCStats();
  toggleCitaForm();
  toast('✅ Cita registrada correctamente.');
}

/* ── Eliminar cita por ID ── */
function eliminarCita(id) {
  if (!confirm('¿Eliminar esta cita?')) return;
  citas = citas.filter(c => c.id !== id);
  renderCitas();
  updateCStats();
  toast('🗑️ Cita eliminada.', '#e74c3c');
}

/* ── Renderizar tabla de citas ── */
function renderCitas() {
  const tbody = document.getElementById('citasBody');
  const empty = document.getElementById('citasEmpty');

  if (!citas.length) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = citas.map(c => `
    <tr>
      <td><b>C${String(c.id).padStart(3, '0')}</b></td>
      <td>${c.n}</td>
      <td>${c.d}</td>
      <td>${c.e}</td>
      <td>${c.m}</td>
      <td>${fmtDate(c.f)}</td>
      <td>${c.h}</td>
      <td><span class="badge ${badgeCls(c.s)}">${c.s}</span></td>
      <td>
        <button class="btn-p btn-danger-p" onclick="eliminarCita(${c.id})">✕ Eliminar</button>
      </td>
    </tr>
  `).join('');
}

/* ── Actualizar estadísticas de citas ── */
function updateCStats() {
  document.getElementById('c-total').textContent = citas.length;
  document.getElementById('c-pend').textContent  = citas.filter(c => c.s === 'Pendiente').length;
  document.getElementById('c-canc').textContent  = citas.filter(c => c.s === 'Cancelada').length;
}
