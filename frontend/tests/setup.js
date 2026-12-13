import "@testing-library/jest-dom";

const memoryStorage = new Map();

Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key) => (memoryStorage.has(key) ? memoryStorage.get(key) : null),
    setItem: (key, value) => memoryStorage.set(key, String(value)),
    removeItem: (key) => memoryStorage.delete(key),
    clear: () => memoryStorage.clear(),
  },
  configurable: true,
});
