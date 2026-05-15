/* ═══════════════════════════════════════════════════════════
   SIGEH – Sistema Integral de Gestión Hospitalaria
   main.js  ·  Versión refactorizada
   Principios aplicados: DRY · KISS · SRP · nombres descriptivos
═══════════════════════════════════════════════════════════ */


/* ─────────────────────────────────────────
   SECCIÓN 1: DATOS Y ESTADO GLOBAL
───────────────────────────────────────── */

/** Base de datos simulada de usuarios del sistema */
const BASE_DE_DATOS_USUARIOS = {
  "admin@hospital.com":  { contrasena: "Admin123",  nombre: "Administrador", rol: "Administrador"  },
  "medico@hospital.com": { contrasena: "Medico456", nombre: "Dr. García",    rol: "Médico"         },
  "recep@hospital.com":  { contrasena: "Recep789",  nombre: "Recepcionista", rol: "Recepcionista"  },
};

let usuarioActual = null;

/** Contadores para IDs únicos de cada módulo */
const contadores = { usuarios: 1, citas: 1, facturas: 1000, servicios: 0 };

/** Almacenes de datos en memoria */
let listaUsuarios  = [];
let listaCitas     = [];
let listaFacturas  = [];


/* ─────────────────────────────────────────
   SECCIÓN 2: UTILIDADES GENERALES
───────────────────────────────────────── */

/** Navega hacia una página ocultando las demás */
function irAPagina(idPagina) {
  document.querySelectorAll('.page').forEach(pagina => {
    pagina.classList.remove('active');
    pagina.style.display = 'none';
  });
  const paginaDestino = document.getElementById(idPagina);
  paginaDestino.style.display = 'flex';
  setTimeout(() => paginaDestino.classList.add('active'), 10);
  window.scrollTo(0, 0);
}

/** Alias público requerido por el HTML existente */
const goTo = irAPagina;

/** Muestra una notificación toast temporal */
function mostrarToast(mensaje, colorFondo = 'var(--teal)') {
  const elementoToast = document.getElementById('gToast');
  elementoToast.textContent   = mensaje;
  elementoToast.style.background = colorFondo;
  elementoToast.style.display    = 'block';
  setTimeout(() => { elementoToast.style.display = 'none'; }, 3000);
}

/** Alias público requerido por el HTML existente */
const toast = mostrarToast;

/** Formatea una fecha ISO (YYYY-MM-DD) a formato legible (DD/MM/YYYY) */
function formatearFecha(fechaIso) {
  if (!fechaIso) return '—';
  const [anio, mes, dia] = fechaIso.split('-');
  return `${dia}/${mes}/${anio}`;
}

/** Alias público */
const fmtDate = formatearFecha;

/** Devuelve la clase CSS de badge según el estado */
function obtenerClaseBadge(estado) {
  const mapaEstados = {
    'Confirmada': 'bg-green', 'Pendiente': 'bg-amber',
    'Cancelada':  'bg-red',   'Atendida':  'bg-gray',
    'Activo':     'bg-green', 'Inactivo':  'bg-red',
    'Pagada':     'bg-green', 'Anulada':   'bg-red',
  };
  return mapaEstados[estado] || 'bg-gray';
}

/** Alias público */
const badgeCls = obtenerClaseBadge;


/* ─────────────────────────────────────────
   SECCIÓN 3: VALIDACIÓN CENTRALIZADA
   (DRY: un solo método reutilizable)
───────────────────────────────────────── */

/**
 * Valida que los campos requeridos no estén vacíos.
 * @param {Array<{id: string, etiqueta: string}>} camposRequeridos
 * @param {string} idElementoError - ID del elemento donde mostrar el error
 * @returns {boolean} true si todos los campos son válidos
 */
function validarCamposRequeridos(camposRequeridos, idElementoError) {
  const elementoError = document.getElementById(idElementoError);
  elementoError.style.display = 'none';

  for (const { id, etiqueta } of camposRequeridos) {
    const elemento = document.getElementById(id);
    const valor    = elemento?.value?.trim?.() ?? elemento?.value ?? '';
    if (!valor) {
      elementoError.textContent  = `${etiqueta} es obligatorio/a.`;
      elementoError.style.display = 'block';
      return false;
    }
  }
  return true;
}

/**
 * Muestra u oculta un elemento de formulario (toggle).
 * Si se abre, ejecuta el callback de inicialización.
 * @param {string} idContenedor
 * @param {Function} [callbackAlAbrir]
 */
function alternarVisibilidadFormulario(idContenedor, callbackAlAbrir) {
  const contenedor = document.getElementById(idContenedor);
  const estaOculto = contenedor.style.display === 'none';
  contenedor.style.display = estaOculto ? 'block' : 'none';
  if (estaOculto && callbackAlAbrir) callbackAlAbrir();
}


/* ─────────────────────────────────────────
   SECCIÓN 4: MÓDULO DE AUTENTICACIÓN
   (SRP: validación, autenticación y UI separadas)
───────────────────────────────────────── */

/** Alterna la visibilidad del campo de contraseña en el login */
function toggleEye() {
  const campoContrasena = document.getElementById('l-pass');
  const svgOjo          = document.getElementById('eye-svg');
  const estaOculta      = campoContrasena.type === 'password';

  campoContrasena.type = estaOculta ? 'text' : 'password';
  svgOjo.innerHTML = estaOculta
    ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>'
    : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
}

/**
 * Valida las credenciales del formulario de login.
 * @returns {{ correo: string, contrasena: string }|null} credenciales o null si hay error
 */
function validarFormularioLogin() {
  const correo     = document.getElementById('l-user').value.trim();
  const contrasena = document.getElementById('l-pass').value;
  const elementoError = document.getElementById('l-error');
  const campoCorrecto  = document.getElementById('l-user');
  const campoPassword  = document.getElementById('l-pass');

  elementoError.style.display = 'none';
  campoCorrecto.classList.remove('err');
  campoPassword.classList.remove('err');

  if (!correo) {
    elementoError.textContent  = '⚠️ El campo de usuario es obligatorio.';
    elementoError.style.display = 'block';
    campoCorrecto.classList.add('err');
    return null;
  }
  if (!contrasena) {
    elementoError.textContent  = '⚠️ El campo de contraseña es obligatorio.';
    elementoError.style.display = 'block';
    campoPassword.classList.add('err');
    return null;
  }
  return { correo, contrasena };
}

/**
 * Autentica al usuario contra la base de datos simulada.
 * @param {string} correo
 * @param {string} contrasena
 * @returns {Object|null} datos del usuario o null si no coincide
 */
function autenticarUsuario(correo, contrasena) {
  const registroEncontrado = BASE_DE_DATOS_USUARIOS[correo];
  return (registroEncontrado && registroEncontrado.contrasena === contrasena)
    ? registroEncontrado
    : null;
}

/** Actualiza la interfaz tras un login exitoso */
function actualizarInterfazPostLogin(datosUsuario) {
  document.getElementById('w-username').textContent    = datosUsuario.nombre;
  document.getElementById('w-avatar').textContent      = datosUsuario.nombre[0].toUpperCase();
  document.getElementById('hero-greeting').textContent = `Bienvenido, ${datosUsuario.nombre} 👋`;
}

/** Maneja la respuesta de autenticación exitosa */
function manejarLoginExitoso(datosUsuario, botonLogin) {
  usuarioActual = datosUsuario;
  const elementoExito = document.getElementById('l-success');
  elementoExito.textContent  = '✅ Acceso concedido. Redirigiendo...';
  elementoExito.style.display = 'block';
  actualizarInterfazPostLogin(datosUsuario);
  setTimeout(() => {
    botonLogin.innerHTML = 'Iniciar Sesión';
    botonLogin.disabled  = false;
    irAPagina('page-welcome');
  }, 800);
}

/** Maneja el fallo de autenticación */
function manejarLoginFallido(botonLogin) {
  botonLogin.innerHTML = 'Iniciar Sesión';
  botonLogin.disabled  = false;
  const elementoError = document.getElementById('l-error');
  elementoError.textContent  = '⚠️ Usuario o contraseña incorrectos.';
  elementoError.style.display = 'block';
  document.getElementById('l-user').classList.add('err');
  document.getElementById('l-pass').classList.add('err');
}

/** Orquesta el proceso completo de inicio de sesión */
function doLogin() {
  const credenciales = validarFormularioLogin();
  if (!credenciales) return;

  const botonLogin = document.getElementById('loginBtn');
  botonLogin.disabled = true;
  botonLogin.innerHTML = '<span class="spinner"></span> Verificando...';

  // Simula latencia de red
  setTimeout(() => {
    const datosUsuario = autenticarUsuario(credenciales.correo, credenciales.contrasena);
    datosUsuario
      ? manejarLoginExitoso(datosUsuario, botonLogin)
      : manejarLoginFallido(botonLogin);
  }, 1300);
}

/** Cierra la sesión del usuario actual y regresa al login */
function doLogout() {
  usuarioActual = null;
  document.getElementById('l-user').value   = '';
  document.getElementById('l-pass').value   = '';
  document.getElementById('l-error').style.display   = 'none';
  document.getElementById('l-success').style.display = 'none';
  irAPagina('page-login');
}

// Envío con tecla Enter en la pantalla de login
document.addEventListener('keydown', evento => {
  if (evento.key === 'Enter' && document.getElementById('page-login').classList.contains('active')) {
    doLogin();
  }
});


/* ─────────────────────────────────────────
   SECCIÓN 5: MÓDULO DE USUARIOS
───────────────────────────────────────── */

/** Limpia y reinicia el formulario de nuevo usuario */
function reiniciarFormularioUsuario() {
  ['u-nombre', 'u-email', 'u-pass'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('u-rol').value    = '';
  document.getElementById('u-estado').value = 'Activo';
  document.getElementById('u-err').style.display = 'none';
}

function toggleUserForm() {
  alternarVisibilidadFormulario('userFormCard', reiniciarFormularioUsuario);
}

/** Registra un nuevo usuario tras validar los campos */
function registrarUsuario() {
  const camposRequeridos = [
    { id: 'u-nombre', etiqueta: 'El nombre' },
    { id: 'u-email',  etiqueta: 'El correo'  },
    { id: 'u-pass',   etiqueta: 'La contraseña' },
    { id: 'u-rol',    etiqueta: 'El rol'      },
  ];
  if (!validarCamposRequeridos(camposRequeridos, 'u-err')) return;

  const nuevoUsuario = {
    id:        contadores.usuarios++,
    nombre:    document.getElementById('u-nombre').value.trim(),
    correo:    document.getElementById('u-email').value.trim(),
    contrasena: document.getElementById('u-pass').value,
    rol:       document.getElementById('u-rol').value,
    estado:    document.getElementById('u-estado').value,
  };

  listaUsuarios.push(nuevoUsuario);
  renderizarTablaUsuarios();
  toggleUserForm();
  mostrarToast('✅ Usuario registrado correctamente.');
}

/** Elimina un usuario por ID tras confirmación */
function eliminarUsuario(idUsuario) {
  if (!confirm('¿Eliminar este usuario?')) return;
  listaUsuarios = listaUsuarios.filter(usuario => usuario.id !== idUsuario);
  renderizarTablaUsuarios();
  mostrarToast('🗑️ Usuario eliminado.', '#e74c3c');
}

/** Genera el HTML de una fila de la tabla de usuarios */
function generarFilaUsuario(usuario) {
  const idFormateado = `U${String(usuario.id).padStart(3, '0')}`;
  return `<tr>
    <td><b>${idFormateado}</b></td>
    <td>${usuario.nombre}</td>
    <td>${usuario.correo}</td>
    <td><span class="badge bg-blue">${usuario.rol}</span></td>
    <td><span class="badge ${obtenerClaseBadge(usuario.estado)}">${usuario.estado}</span></td>
    <td><button class="btn-p btn-danger-p" onclick="eliminarUsuario(${usuario.id})">✕ Eliminar</button></td>
  </tr>`;
}

/** Renderiza la tabla completa de usuarios */
function renderizarTablaUsuarios() {
  const cuerpoTabla    = document.getElementById('usersBody');
  const mensajeVacio   = document.getElementById('usersEmpty');
  const hayUsuarios    = listaUsuarios.length > 0;

  mensajeVacio.style.display = hayUsuarios ? 'none' : 'block';
  cuerpoTabla.innerHTML      = hayUsuarios
    ? listaUsuarios.map(generarFilaUsuario).join('')
    : '';
}

/** Alias para compatibilidad con el HTML */
const renderUsers = renderizarTablaUsuarios;


/* ─────────────────────────────────────────
   SECCIÓN 6: MÓDULO DE CITAS
───────────────────────────────────────── */

/** Limpia y reinicia el formulario de nueva cita */
function reiniciarFormularioCita() {
  ['c-nombre', 'c-doc', 'c-obs'].forEach(id => {
    document.getElementById(id).value = '';
  });
  ['c-esp', 'c-medico'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('c-estado').value = 'Pendiente';
  document.getElementById('c-fecha').value  = '';
  document.getElementById('c-hora').value   = '';
  document.getElementById('c-err').style.display = 'none';
}

function toggleCitaForm() {
  alternarVisibilidadFormulario('citaFormCard', reiniciarFormularioCita);
}

/** Registra una nueva cita tras validar los campos */
function registrarCita() {
  const camposRequeridos = [
    { id: 'c-nombre', etiqueta: 'El nombre del paciente' },
    { id: 'c-doc',    etiqueta: 'El documento'           },
    { id: 'c-esp',    etiqueta: 'La especialidad'        },
    { id: 'c-medico', etiqueta: 'El médico'              },
    { id: 'c-fecha',  etiqueta: 'La fecha'               },
    { id: 'c-hora',   etiqueta: 'La hora'                },
  ];
  if (!validarCamposRequeridos(camposRequeridos, 'c-err')) return;

  const nuevaCita = {
    id:           contadores.citas++,
    nombrePaciente: document.getElementById('c-nombre').value.trim(),
    documento:    document.getElementById('c-doc').value.trim(),
    especialidad: document.getElementById('c-esp').value,
    medico:       document.getElementById('c-medico').value,
    estado:       document.getElementById('c-estado').value,
    fecha:        document.getElementById('c-fecha').value,
    hora:         document.getElementById('c-hora').value,
    observaciones: document.getElementById('c-obs').value.trim(),
  };

  listaCitas.push(nuevaCita);
  renderizarTablaCitas();
  actualizarEstadisticasCitas();
  toggleCitaForm();
  mostrarToast('✅ Cita registrada correctamente.');
}

/** Elimina una cita por ID tras confirmación */
function eliminarCita(idCita) {
  if (!confirm('¿Eliminar esta cita?')) return;
  listaCitas = listaCitas.filter(cita => cita.id !== idCita);
  renderizarTablaCitas();
  actualizarEstadisticasCitas();
  mostrarToast('🗑️ Cita eliminada.', '#e74c3c');
}

/** Genera el HTML de una fila de la tabla de citas */
function generarFilaCita(cita) {
  const idFormateado = `C${String(cita.id).padStart(3, '0')}`;
  return `<tr>
    <td><b>${idFormateado}</b></td>
    <td>${cita.nombrePaciente}</td>
    <td>${cita.documento}</td>
    <td>${cita.especialidad}</td>
    <td>${cita.medico}</td>
    <td>${formatearFecha(cita.fecha)}</td>
    <td>${cita.hora}</td>
    <td><span class="badge ${obtenerClaseBadge(cita.estado)}">${cita.estado}</span></td>
    <td><button class="btn-p btn-danger-p" onclick="eliminarCita(${cita.id})">✕ Eliminar</button></td>
  </tr>`;
}

/** Renderiza la tabla completa de citas */
function renderizarTablaCitas() {
  const cuerpoTabla  = document.getElementById('citasBody');
  const mensajeVacio = document.getElementById('citasEmpty');
  const hayCitas     = listaCitas.length > 0;

  mensajeVacio.style.display = hayCitas ? 'none' : 'block';
  cuerpoTabla.innerHTML      = hayCitas
    ? listaCitas.map(generarFilaCita).join('')
    : '';
}

/** Alias para compatibilidad con el HTML */
const renderCitas = renderizarTablaCitas;

/** Actualiza los contadores estadísticos del módulo de citas */
function actualizarEstadisticasCitas() {
  document.getElementById('c-total').textContent = listaCitas.length;
  document.getElementById('c-pend').textContent  = listaCitas.filter(c => c.estado === 'Pendiente').length;
  document.getElementById('c-canc').textContent  = listaCitas.filter(c => c.estado === 'Cancelada').length;
}

/** Alias para compatibilidad */
const updateCStats = actualizarEstadisticasCitas;


/* ─────────────────────────────────────────
   SECCIÓN 7: MÓDULO DE FACTURACIÓN
───────────────────────────────────────── */

/** Limpia y prepara el formulario de nueva factura */
function reiniciarFormularioFactura() {
  ['f-nombre', 'f-doc'].forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('f-fecha').value   = new Date().toISOString().split('T')[0];
  document.getElementById('f-medico').value  = '';
  document.getElementById('f-estado').value  = 'Pendiente';
  document.getElementById('f-metodo').value  = '';
  document.getElementById('svcBody').innerHTML = '';
  document.getElementById('f-err').style.display = 'none';
  contadores.servicios = 0;
  agregarFilaServicio();
  recalcularTotalesFactura();
}

/** Alias para compatibilidad */
const resetFactForm = reiniciarFormularioFactura;

function toggleFactForm() {
  alternarVisibilidadFormulario('factFormCard', reiniciarFormularioFactura);
}

/** Agrega una nueva fila de servicio al formulario de factura */
function agregarFilaServicio() {
  const idServicio = contadores.servicios++;
  const fila       = document.createElement('tr');
  fila.id = `sr-${idServicio}`;
  fila.innerHTML = `
    <td><input type="text"   placeholder="Consulta, examen, etc." id="sd-${idServicio}" oninput="recalcularTotalesFactura()" style="width:100%"/></td>
    <td><input type="number" value="1" min="1"      id="sq-${idServicio}" oninput="calcularSubtotalFila(${idServicio}); recalcularTotalesFactura()" style="width:80px"/></td>
    <td><input type="number" value="0" min="0" step="0.01" id="sp-${idServicio}" oninput="calcularSubtotalFila(${idServicio}); recalcularTotalesFactura()" style="width:120px"/></td>
    <td id="ss-${idServicio}" style="font-weight:600">$0.00</td>
    <td><button class="btn-p btn-danger-p" onclick="eliminarFilaServicio(${idServicio})">✕</button></td>`;
  document.getElementById('svcBody').appendChild(fila);
}

/** Alias para compatibilidad con el HTML */
const addSvcRow = agregarFilaServicio;

/** Elimina una fila de servicio del formulario */
function eliminarFilaServicio(idServicio) {
  document.getElementById(`sr-${idServicio}`)?.remove();
  recalcularTotalesFactura();
}

/** Alias para compatibilidad */
const removeSvc = eliminarFilaServicio;

/** Recalcula el subtotal de una fila de servicio específica */
function calcularSubtotalFila(idServicio) {
  const cantidad    = parseFloat(document.getElementById(`sq-${idServicio}`)?.value) || 0;
  const valorUnitario = parseFloat(document.getElementById(`sp-${idServicio}`)?.value) || 0;
  const celdaSubtotal = document.getElementById(`ss-${idServicio}`);
  if (celdaSubtotal) {
    celdaSubtotal.textContent = `$${(cantidad * valorUnitario).toFixed(2)}`;
  }
}

/** Alias para compatibilidad */
const calcSub = calcularSubtotalFila;

/**
 * Recalcula subtotal, IVA y total de la factura.
 * @returns {{ subtotal: number, iva: number, total: number }}
 */
function recalcularTotalesFactura() {
  let subtotal = 0;

  document.querySelectorAll('#svcBody tr').forEach(fila => {
    const idServicio = fila.id.split('-')[1];
    const cantidad   = parseFloat(document.getElementById(`sq-${idServicio}`)?.value) || 0;
    const valorUnit  = parseFloat(document.getElementById(`sp-${idServicio}`)?.value) || 0;
    subtotal += cantidad * valorUnit;
  });

  const iva   = subtotal * 0.19;
  const total = subtotal + iva;

  document.getElementById('r-sub').textContent = `$${subtotal.toFixed(2)}`;
  document.getElementById('r-iva').textContent = `$${iva.toFixed(2)}`;
  document.getElementById('r-tot').textContent = `$${total.toFixed(2)}`;

  return { subtotal, iva, total };
}

/** Alias para compatibilidad */
const recalcFact = recalcularTotalesFactura;

/** Genera y guarda una nueva factura tras validar los campos */
function generarFactura() {
  const camposRequeridos = [
    { id: 'f-nombre', etiqueta: 'El nombre del paciente' },
    { id: 'f-doc',    etiqueta: 'El documento'           },
    { id: 'f-fecha',  etiqueta: 'La fecha'               },
    { id: 'f-medico', etiqueta: 'El médico'              },
    { id: 'f-metodo', etiqueta: 'El método de pago'      },
  ];
  if (!validarCamposRequeridos(camposRequeridos, 'f-err')) return;

  const { subtotal, iva, total } = recalcularTotalesFactura();
  const elementoError = document.getElementById('f-err');

  if (total <= 0) {
    elementoError.textContent  = 'Agregue al menos un servicio con valor mayor a cero.';
    elementoError.style.display = 'block';
    return;
  }

  const nuevaFactura = {
    id:            ++contadores.facturas,
    nombrePaciente: document.getElementById('f-nombre').value.trim(),
    documento:     document.getElementById('f-doc').value.trim(),
    fecha:         document.getElementById('f-fecha').value,
    medico:        document.getElementById('f-medico').value,
    estado:        document.getElementById('f-estado').value,
    metodoPago:    document.getElementById('f-metodo').value,
    subtotal,
    iva,
    total,
  };

  listaFacturas.push(nuevaFactura);
  renderizarTablaFacturas();
  actualizarEstadisticasFacturas();
  toggleFactForm();
  mostrarToast(`✅ Factura N° FAC-${nuevaFactura.id} generada.`);
}

/** Cambia el estado de una factura a "Anulada" */
function anularFactura(idFactura) {
  if (!confirm('¿Anular esta factura?')) return;
  const factura = listaFacturas.find(f => f.id === idFactura);
  if (factura) {
    factura.estado = 'Anulada';
    renderizarTablaFacturas();
    actualizarEstadisticasFacturas();
    mostrarToast('Factura anulada.', '#e74c3c');
  }
}

/** Genera el HTML de una fila de la tabla de facturas */
function generarFilaFactura(factura) {
  const botonAnular = factura.estado !== 'Anulada'
    ? `<button class="btn-p btn-danger-p" onclick="anularFactura(${factura.id})">Anular</button>`
    : '—';

  return `<tr>
    <td><b>FAC-${factura.id}</b></td>
    <td>${factura.nombrePaciente}</td>
    <td>${factura.documento}</td>
    <td>${factura.medico}</td>
    <td>${formatearFecha(factura.fecha)}</td>
    <td style="font-weight:700;color:var(--teal)">$${factura.total.toFixed(2)}</td>
    <td><span class="badge ${obtenerClaseBadge(factura.estado)}">${factura.estado}</span></td>
    <td>${botonAnular}</td>
  </tr>`;
}

/** Renderiza la tabla completa de facturas */
function renderizarTablaFacturas() {
  const cuerpoTabla  = document.getElementById('factBody');
  const mensajeVacio = document.getElementById('factEmpty');
  const hayFacturas  = listaFacturas.length > 0;

  mensajeVacio.style.display = hayFacturas ? 'none' : 'block';
  cuerpoTabla.innerHTML      = hayFacturas
    ? listaFacturas.map(generarFilaFactura).join('')
    : '';
}

/** Alias para compatibilidad */
const renderFacturas = renderizarTablaFacturas;

/** Actualiza los contadores estadísticos del módulo de facturación */
function actualizarEstadisticasFacturas() {
  const facturasPagadas = listaFacturas.filter(f => f.estado === 'Pagada');
  const totalRecaudado  = facturasPagadas.reduce((acumulado, f) => acumulado + f.total, 0);

  document.getElementById('f-total').textContent = listaFacturas.length;
  document.getElementById('f-pag').textContent   = facturasPagadas.length;
  document.getElementById('f-pend').textContent  = listaFacturas.filter(f => f.estado === 'Pendiente').length;
  document.getElementById('f-$').textContent     = `$${totalRecaudado.toFixed(0)}`;
}

/** Alias para compatibilidad */
const updateFStats = actualizarEstadisticasFacturas;


/* ─────────────────────────────────────────
   SECCIÓN 8: INICIALIZACIÓN
───────────────────────────────────────── */
irAPagina('page-login');
