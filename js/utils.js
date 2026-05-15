/**
 * SIGEH — Utilidades globales
 * S: Solo funciones de propósito general (formateo, UI auxiliar)
 * I: Interfaz mínima: cada función recibe lo que necesita, nada más
 */

'use strict';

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
 * Devuelve la clase CSS del badge según el valor de estado.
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

/* ── Mostrar error en un elemento ── */
function showError(elementId, msg) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
}

/* ── Ocultar error en un elemento ── */
function hideError(elementId) {
  toggleVisibility(elementId, false);
}
