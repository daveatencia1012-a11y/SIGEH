# SIGEH — Estructura del Proyecto (Principios SOLID)

## Árbol de archivos

```
SIGEH/
├── index.html            ← Estructura HTML pura (sin CSS ni JS inline)
├── README.md
├── css/
│   ├── variables.css     ← Tokens de diseño y animaciones globales
│   ├── login.css         ← Estilos exclusivos de la pantalla de login
│   ├── dashboard.css     ← Navbar, hero, módulos del dashboard
│   └── components.css    ← Componentes reutilizables (tablas, botones, badges…)
└── js/
    ├── utils.js          ← Funciones de utilidad pura (goTo, toast, fmtDate…)
    ├── auth.js           ← Módulo de autenticación (login / logout)
    ├── usuarios.js       ← CRUD de usuarios del sistema
    ├── citas.js          ← CRUD de citas médicas
    └── facturacion.js    ← CRUD de facturas y cálculo de IVA
```

---

## Cómo se aplica cada principio SOLID

### S — Single Responsibility (Responsabilidad Única)
Cada archivo tiene **una sola razón para cambiar**:

| Archivo | Responsabilidad única |
|---|---|
| `variables.css` | Tokens de color/tipografía globales |
| `login.css` | Visual de la pantalla de autenticación |
| `dashboard.css` | Visual del dashboard y tarjetas de módulos |
| `components.css` | Componentes UI reutilizables |
| `utils.js` | Funciones de utilidad sin lógica de negocio |
| `auth.js` | Autenticar y cerrar sesión |
| `usuarios.js` | Gestión del catálogo de usuarios |
| `citas.js` | Gestión del catálogo de citas médicas |
| `facturacion.js` | Generación y control de facturas |

**Antes:** 1 archivo de 1 100 líneas mezclaba login, CRUD, estilos y utilidades.

---

### O — Open/Closed (Abierto/Cerrado)
Los módulos están **abiertos para extensión, cerrados para modificación**:

- `badgeCls()` en `utils.js` usa un mapa de estados → para añadir un nuevo estado (`'En revisión'`) solo se agrega una entrada al mapa, sin tocar la lógica que llama a la función.
- `TAX_RATE` en `facturacion.js` es una constante configurable → cambiar el IVA no requiere modificar ninguna función de cálculo.
- Las validaciones (`_validateUserForm`, `_validateCitaForm`, `_validateFacturaForm`) son funciones privadas aisladas → se pueden extender sin tocar el flujo de registro.

---

### L — Liskov Substitution (Sustitución de Liskov)
Aplicado a funciones de render y estadísticas:

- `renderUsers()`, `renderCitas()`, `renderFacturas()` comparten la misma interfaz: leen datos del array del módulo y actualizan el DOM. Pueden reemplazarse por versiones alternativas (p. ej. con paginación) sin romper `registrarUsuario()`, `registrarCita()` ni `generarFactura()`.
- `updateCStats()` y `updateFStats()` pueden ser sustituidas por implementaciones de gráficas sin afectar al CRUD.

---

### I — Interface Segregation (Segregación de Interfaces)
Cada módulo expone **solo las funciones que necesita su pantalla**:

- `auth.js` expone: `doLogin`, `doLogout`, `toggleEye` — nada más.
- `usuarios.js` expone: `toggleUserForm`, `registrarUsuario`, `eliminarUsuario`, `renderUsers`.
- Las funciones privadas de validación (`_validateUserForm`, etc.) usan prefijo `_` y **no forman parte de la API pública**.
- `utils.js` ofrece utilidades mínimas y genéricas; ningún módulo le pide más de lo que necesita.

---

### D — Dependency Inversion (Inversión de Dependencias)
Los módulos de alto nivel **no dependen de los de bajo nivel directamente**:

```
index.html
    ↓ carga en orden
utils.js        ← base (sin dependencias)
auth.js         ← depende de utils.js
usuarios.js     ← depende de utils.js
citas.js        ← depende de utils.js
facturacion.js  ← depende de utils.js
```

- `auth.js`, `usuarios.js`, `citas.js` y `facturacion.js` **no se importan entre sí**.
- Todos dependen de la abstracción (`utils.js`), no de implementaciones concretas.
- Si se necesita cambiar `toast()` o `goTo()` (p. ej. para usar un router), el cambio ocurre en `utils.js` y **todos los módulos se benefician automáticamente**.

---

## Cómo abrir el proyecto
1. Descomprime el ZIP.
2. Abre `index.html` en cualquier navegador moderno.
   > ⚠️ Si el navegador bloquea los archivos locales por CORS, usa una extensión como **Live Server** (VS Code) o ejecuta `npx serve .` en la carpeta del proyecto.

---

_SoftHealth Solutions S.A.S. · SIGEH v2.4.1 · 2026_

Trabajo de ingenieria de sotware.
