// Small localStorage wrapper. Each game keeps all of its data under one key.

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the game still works, progress is just not kept.
  }
}

export function clear(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to clear.
  }
}
