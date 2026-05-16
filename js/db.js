/**
 * SIGEH — Capa de persistencia (localStorage)
 * S: Una sola responsabilidad: leer y escribir datos en localStorage.
 * D: Ningún otro módulo toca localStorage directamente; todos pasan por aquí.
 *
 * Colecciones disponibles: 'usuarios', 'pacientes', 'citas', 'facturas'
 *
 * API pública:
 *   DB.getAll(coleccion)        → array completo
 *   DB.save(coleccion, array)   → guarda el array completo
 *   DB.insert(coleccion, obj)   → agrega un objeto (le asigna id automático)
 *   DB.update(coleccion, obj)   → reemplaza el objeto con el mismo id
 *   DB.remove(coleccion, id)    → elimina por id
 *   DB.nextId(coleccion)        → devuelve el próximo id correlativo
 *   DB.clear(coleccion)         → borra toda la colección (uso interno/debug)
 */

'use strict';

const DB = (() => {

  const PREFIX = 'sigeh_';

  /* ── Lee una colección del localStorage ── */
  function getAll(col) {
    try {
      return JSON.parse(localStorage.getItem(PREFIX + col)) || [];
    } catch {
      return [];
    }
  }

  /* ── Guarda el array completo de una colección ── */
  function save(col, arr) {
    localStorage.setItem(PREFIX + col, JSON.stringify(arr));
  }

  /* ── Inserta un nuevo objeto; asigna id automático ── */
  function insert(col, obj) {
    const arr = getAll(col);
    obj.id = nextId(col);
    arr.push(obj);
    save(col, arr);
    return obj;
  }

  /* ── Actualiza un objeto existente por id ── */
  function update(col, obj) {
    const arr = getAll(col).map(item => item.id === obj.id ? obj : item);
    save(col, arr);
  }

  /* ── Elimina un objeto por id ── */
  function remove(col, id) {
    save(col, getAll(col).filter(item => item.id !== id));
  }

  /* ── Genera el próximo id correlativo para la colección ── */
  function nextId(col) {
    const arr = getAll(col);
    return arr.length === 0 ? 1 : Math.max(...arr.map(x => x.id)) + 1;
  }

  /* ── Borra toda una colección ── */
  function clear(col) {
    localStorage.removeItem(PREFIX + col);
  }

  return { getAll, save, insert, update, remove, nextId, clear };

})();
