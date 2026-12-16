const listeners = new Map();

export function on(type, handler) {
    const list = listeners.get(type) || new Set();
    list.add(handler);
    listeners.set(type, list);
    return () => list.delete(handler);
}

export function emit(type, detail) {
    const list = listeners.get(type);
    if (!list) return;
    [...list].forEach((handler) => handler(detail));
}
