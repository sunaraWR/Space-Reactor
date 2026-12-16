const FALLBACK = 'https://robohash.org/space-reactor?set=set1&size=200x200';
const keyFor = (userId) => `space_reactor_picture_${userId}`;

export function displayPicture(userId, stored) {
    const own = savedPicture(userId);
    if (own) return own;
    const value = String(stored || '');
    if (!value || value.includes('dicebear.com')) return FALLBACK;
    return value;
}

export function savedPicture(userId) {
    if (!userId) return '';
    try {
        return localStorage.getItem(keyFor(userId)) || '';
    } catch {
        return '';
    }
}

export function keepPicture(userId, dataUrl) {
    localStorage.setItem(keyFor(userId), dataUrl);
}

export function clearPicture(userId) {
    localStorage.removeItem(keyFor(userId));
}
