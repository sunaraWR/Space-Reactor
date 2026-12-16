export const SFX = {
    correct: './sounds/bubbles.mp3?v=2',
    wrong: './sounds/heart.wav',
    win: './sounds/win.wav',
    lose: './sounds/negative-beeps.mp3',
};

let currentSound = null;

export function playSound(url, enabled, nextUrl, volume = 0.7) {
    if (!enabled) return;
    if (currentSound) {
        currentSound.pause();
        currentSound = null;
    }
    const audio = new Audio(url);
    audio.volume = Math.min(1, Math.max(0, volume));
    currentSound = audio;
    if (nextUrl) {
        audio.addEventListener('ended', () => playSound(nextUrl, enabled, null, volume), { once: true });
    }
    audio.play().catch(() => {});
}
