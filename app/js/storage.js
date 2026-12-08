/** Preferencias del usuario en localStorage (tolerante a navegadores sin storage). */
const PREFIX = 'charango-tune:';

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* sin storage: la preferencia dura solo esta sesión */
  }
}
