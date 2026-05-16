/**
 * SIGEH — Módulo de Facturación
 * S: Solo gestiona el ciclo de vida de facturas y sus servicios.
 * O: TAX_RATE es configurable sin modificar el resto.
 * L: recalcFact() puede sustituirse por otro motor de cálculo.
 * D: Depende de utils.js y db.js únicamente.
 *
 * CAMBIOS v2.5:
 *  - Persistencia real en localStorage vía DB.
 *  - El campo Paciente es un <select> que carga desde DB de pacientes.
 *  - Al seleccionar paciente se autocompleta el documento.
 *  - XSS corregido: se usa escapeHtml() en el render.
 */

'use strict';

const TAX_RATE = 0.19;
let svcCtr = 0;

/* ── Cargar pacientes en el select ── */
function _loadPacientesSelectFact() {
  const sel = document.getElementById('f-paciente');
  if (!sel) return;
  const pacientes = DB.getAll('pacientes');
  sel.innerHTML = '<option value="">-- Seleccione paciente --</option>' +
    pacientes.map(p => `<option value="${p.id}" data-doc="${escapeHtml(p.documento)}">${escapeHtml(p.nombre)}</option>`).join('');
}

/* ── Autocompletar documento ── */
function onPacienteChangeFact() {
  const sel    = document.getElementById('f-paciente');
  const docFld = document.getElementById('f-doc');
  const opt    = sel.options[sel.selectedIndex];
  docFld.value = opt?.dataset?.doc || '';
}

/* ══════════════════════════════
   Gestión del formulario
══════════════════════════════ */

function toggleFactForm() {
  const card     = document.getElementById('factFormCard');
  const isHidden = card.style.display === 'none' || card.style.display === '';
  card.style.display = isHidden ? 'block' : 'none';
  if (isHidden) resetFactForm();
}

function resetFactForm() {
  _loadPacientesSelectFact();
  clearFields(['f-doc']);
  document.getElementById('f-paciente').value = '';
  document.getElementById('f-fecha').value    = new Date().toISOString().split('T')[0];
  document.getElementById('f-medico').value   = '';
  document.getElementById('f-estado').value   = 'Pendiente';
  document.getElementById('f-metodo').value   = '';
  document.getElementById('svcBody').innerHTML = '';
  hideError('f-err');
  svcCtr = 0;
  addSvcRow();
  recalcFact();
}

/* ══════════════════════════════
   Filas de servicios
══════════════════════════════ */

function addSvcRow() {
  const id = svcCtr++;
  const tr = document.createElement('tr');
  tr.id = `sr-${id}`;
  tr.innerHTML = `
    <td><input type="text" placeholder="Consulta, examen, etc." id="sd-${id}" oninput="recalcFact()" style="width:100%"/></td>
    <td><input type="number" value="1" min="1" id="sq-${id}" oninput="calcSub(${id});recalcFact()" style="width:80px"/></td>
    <td><input type="number" value="0" min="0" step="0.01" id="sp-${id}" oninput="calcSub(${id});recalcFact()" style="width:120px"/></td>
    <td id="ss-${id}" style="font-weight:600">$0.00</td>
    <td><button class="btn-p btn-danger-p" onclick="removeSvc(${id})">✕</button></td>`;
  document.getElementById('svcBody').appendChild(tr);
}

function removeSvc(id) {
  document.getElementById(`sr-${id}`)?.remove();
  recalcFact();
}

function calcSub(id) {
  const qty   = parseFloat(document.getElementById(`sq-${id}`)?.value) || 0;
  const price = parseFloat(document.getElementById(`sp-${id}`)?.value) || 0;
  const sub   = document.getElementById(`ss-${id}`);
  if (sub) sub.textContent = `$${(qty * price).toFixed(2)}`;
}

/* ══════════════════════════════
   Cálculo de totales
══════════════════════════════ */

function recalcFact() {
  let subtotal = 0;
  document.querySelectorAll('#svcBody tr').forEach(tr => {
    const id    = tr.id.split('-')[1];
    const qty   = parseFloat(document.getElementById(`sq-${id}`)?.value) || 0;
    const price = parseFloat(document.getElementById(`sp-${id}`)?.value) || 0;
    subtotal += qty * price;
  });

  const iva   = subtotal * TAX_RATE;
  const total = subtotal + iva;

  document.getElementById('r-sub').textContent = `$${subtotal.toFixed(2)}`;
  document.getElementById('r-iva').textContent = `$${iva.toFixed(2)}`;
  document.getElementById('r-tot').textContent = `$${total.toFixed(2)}`;

  return { subtotal, iva, total };
}

/* ══════════════════════════════
   CRUD de facturas
══════════════════════════════ */

function _validateFacturaForm(pac, d, f, m, mt) {
  if (!pac) return 'Seleccione un paciente.';
  if (!d)   return 'El documento es obligatorio.';
  if (!f)   return 'Seleccione una fecha.';
  if (!m)   return 'Seleccione un médico.';
  if (!mt)  return 'Seleccione un método de pago.';
  return null;
}

function generarFactura() {
  const pacId = document.getElementById('f-paciente').value;
  const d     = document.getElementById('f-doc').value.trim();
  const f     = document.getElementById('f-fecha').value;
  const m     = document.getElementById('f-medico').value;
  const s     = document.getElementById('f-estado').value;
  const mt    = document.getElementById('f-metodo').value;

  const sel    = document.getElementById('f-paciente');
  const nombre = sel.options[sel.selectedIndex]?.text || '';

  const err = _validateFacturaForm(pacId, d, f, m, mt);
  hideError('f-err');
  if (err) { showError('f-err', err); return; }

  const { subtotal, iva, total } = recalcFact();
  if (total <= 0) {
    showError('f-err', 'Agregue al menos un servicio con valor mayor a cero.');
    return;
  }

  const factura = DB.insert('facturas', {
    pacienteId: Number(pacId), nombre, d, f, m, s, mt,
    sub: subtotal, iva, tot: total
  });

  renderFacturas();
  updateFStats();
  updateDashboardStats();
  toggleFactForm();
  toast(`✅ Factura N° FAC-${factura.id} generada.`);
}

function anularFactura(id) {
  if (!confirm('¿Anular esta factura?')) return;
  const facturas = DB.getAll('facturas');
  const factura  = facturas.find(x => x.id === id);
  if (!factura) return;
  factura.s = 'Anulada';
  DB.update('facturas', factura);
  renderFacturas();
  updateFStats();
  updateDashboardStats();
  toast('Factura anulada.', '#e74c3c');
}

/* ══════════════════════════════
   Render y estadísticas
══════════════════════════════ */

function renderFacturas() {
  const tbody    = document.getElementById('factBody');
  const empty    = document.getElementById('factEmpty');
  const facturas = DB.getAll('facturas');

  if (!facturas.length) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = facturas.map(f => `
    <tr>
      <td><b>FAC-${f.id}</b></td>
      <td>${escapeHtml(f.nombre)}</td>
      <td>${escapeHtml(f.d)}</td>
      <td>${escapeHtml(f.m)}</td>
      <td>${fmtDate(f.f)}</td>
      <td style="font-weight:700;color:var(--teal)">$${f.tot.toFixed(2)}</td>
      <td><span class="badge ${badgeCls(f.s)}">${f.s}</span></td>
      <td>${f.s !== 'Anulada'
        ? `<button class="btn-p btn-danger-p" onclick="anularFactura(${f.id})">Anular</button>`
        : '—'
      }</td>
    </tr>
  `).join('');
}

function updateFStats() {
  const facturas = DB.getAll('facturas');
  const pagadas  = facturas.filter(f => f.s === 'Pagada');
  document.getElementById('f-total').textContent = facturas.length;
  document.getElementById('f-pag').textContent   = pagadas.length;
  document.getElementById('f-pend').textContent  = facturas.filter(f => f.s === 'Pendiente').length;
  document.getElementById('f-$').textContent     = `$${pagadas.reduce((s, f) => s + f.tot, 0).toFixed(0)}`;
}
