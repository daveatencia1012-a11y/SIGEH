/**
 * SIGEH — Utilidades globales
 * S: Solo funciones de propósito general (formateo, UI auxiliar, seguridad)
 * I: Interfaz mínima: cada función recibe lo que necesita, nada más
 *
 * CAMBIOS v2.5:
 *  - escapeHtml(): previene XSS en renders de tabla.
 *  - updateDashboardStats(): calcula stats reales desde DB.
 */

'use strict';
const API_BASE_URL = 'http://localhost:9892';
/* ── Navegación entre páginas ── */
function goTo(pageId) {
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
    p.style.display = 'none';
  });
  const p = document.getElementById(pageId);
  p.style.display = 'flex';
  setTimeout(() => p.classList.add('active'), 10);
  window.scrollTo(0, 0);
}

/* ── Toast de notificación ── */
function toast(msg, color = 'var(--teal)') {
  const t = document.getElementById('gToast');
  t.textContent = msg;
  t.style.background = color;
  t.style.display = 'block';
  setTimeout(() => t.style.display = 'none', 3000);
}

/* ── Formateo de fecha (YYYY-MM-DD → DD/MM/YYYY) ── */
function fmtDate(d) {
  if (!d) return '—';
  const [y, m, dd] = d.split('-');
  return `${dd}/${m}/${y}`;
}

/**
 * Devuelve la clase CSS del badge según el estado.
 * O: Para agregar nuevos estados, extender el mapa sin modificar esta función.
 */
function badgeCls(estado) {
  const mapa = {
    'Confirmada': 'bg-green',
    'Pendiente':  'bg-amber',
    'Cancelada':  'bg-red',
    'Atendida':   'bg-gray',
    'Activo':     'bg-green',
    'Inactivo':   'bg-red',
    'Pagada':     'bg-green',
    'Anulada':    'bg-red',
  };
  return mapa[estado] || 'bg-gray';
}

/**
 * Escapa caracteres HTML para prevenir XSS.
 * Usar siempre al insertar datos del usuario en innerHTML.
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ── Actualiza los stats del dashboard con datos reales de la DB ── */
function updateDashboardStats() {
  const pacientes = DB.getAll('pacientes');
  const citas     = DB.getAll('citas');
  const facturas  = DB.getAll('facturas');

  const hoy = new Date().toISOString().split('T')[0];
  const citasHoy = citas.filter(c => c.f === hoy).length;
  const totalRecaudado = facturas
    .filter(f => f.s === 'Pagada')
    .reduce((sum, f) => sum + f.tot, 0);

  const elPacientes = document.getElementById('stat-pacientes');
  const elCitas     = document.getElementById('stat-citas-hoy');
  const elFactura   = document.getElementById('stat-facturacion');

  if (elPacientes) elPacientes.textContent = pacientes.length;
  if (elCitas)     elCitas.textContent     = citasHoy;
  if (elFactura)   elFactura.textContent   = `$${(totalRecaudado / 1000000).toFixed(1)}M`;
}

/* ── Mostrar/ocultar un elemento por ID ── */
function toggleVisibility(elementId, show) {
  const el = document.getElementById(elementId);
  if (el) el.style.display = show ? 'block' : 'none';
}

/* ── Limpiar campos de un formulario por lista de IDs ── */
function clearFields(ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

/* ── Mostrar error ── */
function showError(elementId, msg) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
}

/* ── Ocultar error ── */
function hideError(elementId) {
  toggleVisibility(elementId, false);
}
