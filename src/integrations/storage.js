export function createJsonStorage(prefix, { storage } = {}) {
  const target = () => storage ?? globalThis.localStorage;
  const key = (value) => `${prefix}:${value}`;
  return {
    get(name, fallback = null) {
      try {
        const raw = target().getItem(key(name));
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(name, value) {
      try {
        target().setItem(key(name), JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
    remove(name) {
      try {
        target().removeItem(key(name));
        return true;
      } catch {
        return false;
      }
    },
  };
}
