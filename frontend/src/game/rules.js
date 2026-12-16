export const FISH_API = 'https://marcconrad.com/uob/fish/api.php?out=json';

export const MODES = {
    beginner: { lives: 2, puzzle: 50 },
    advanced: { lives: 3, puzzle: 30 },
};

export const LEVELS = [
    { name: 'Winch', puzzles: 2 },
    { name: 'Net', puzzles: 2 },
    { name: 'Tide', puzzles: 3 },
    { name: 'Cleat', puzzles: 3 },
];

function countForAsk(ask, fish, chest) {
    const fishCount = Number(fish) || 0;
    const chestCount = Number(chest) || 0;
    if (ask === 'chest') return chestCount;
    if (ask === 'both') return fishCount + chestCount;
    if (ask === 'more') return Math.abs(fishCount - chestCount);
    return fishCount;
}

function promptForAsk(ask, fish, chest) {
    const fishCount = Number(fish) || 0;
    const chestCount = Number(chest) || 0;
    if (ask === 'chest') return 'Count the chests.';
    if (ask === 'both') return 'Count the fish and the chests.';
    if (ask === 'more') {
        return chestCount > fishCount
            ? 'How many more chests than fish.'
            : 'How many more fish than chests.';
    }
    return 'Count the fish.';
}

export function pickAsk(mode, fish, chest, previous, asked = []) {
    const ids = mode === 'advanced'
        ? ['fish', 'chest', 'both', 'more']
        : ['fish', 'chest'];
    const options = ids.map((id) => ({ id, count: countForAsk(id, fish, chest) }));
    let choices = previous ? options.filter((item) => item.id !== previous.ask) : options;
    if (!choices.length) choices = options;
    if (mode === 'advanced') {
        const seen = new Set(asked);
        const unseen = choices.filter((item) => !seen.has(item.id));
        if (unseen.length) choices = unseen;
    }
    if (previous) {
        const previousCount = countForAsk(previous.ask, previous.fish, previous.chest);
        const changed = choices.filter((item) => item.count !== previousCount);
        if (changed.length) choices = changed;
    }
    return choices[Math.floor(Math.random() * choices.length)].id;
}

export function lineFromCount(count) {
    const n = Number(count) || 0;
    if (n <= 0) return 6;
    return ((n - 1) % 6) + 1;
}

export function rotateLeft(values, places) {
    const size = values.length;
    const n = ((Number(places) % size) + size) % size;
    return values.slice(n).concat(values.slice(0, n));
}

export async function fetchFish() {
    const response = await fetch(FISH_API);
    if (!response.ok) throw new Error('Fish API failed');
    const data = await response.json();
    return {
        image: data.question,
        fish: Number(data.fish),
        chest: Number(data.chest),
    };
}

export function berthRule(mode, index, fish, chest, codes, ask = 'fish') {
    const winch = codes[0] ?? 0;
    const count = countForAsk(ask, fish, chest);
    const prompt = promptForAsk(ask, fish, chest);
    const spoken = {
        line: lineFromCount(count),
        count,
        prompt,
        plate: null,
    };
    if (mode === 'beginner') {
        const berths = [
            { name: 'Winch', answer: fish + chest },
            { name: 'Net', answer: fish * 2 },
            { name: 'Tide', answer: chest + fish * 2 },
            { name: 'Cleat', answer: Math.abs(fish - chest) },
        ];
        return { ...berths[index], ...spoken };
    }

    const berths = [
        { name: 'Winch', answer: fish * chest + fish },
        { name: 'Net', answer: fish + chest * 3 },
        { name: 'Tide', answer: fish >= chest ? fish * 2 - chest : chest * 2 - fish },
        { name: 'Cleat', answer: (winch + fish * chest) % 10 },
    ];
    return { ...berths[index], ...spoken };
}

export function gateAnswers(mode, fish, codes) {
    if (mode === 'beginner') {
        return { answers: codes.slice(), shift: null };
    }
    const shift = lineFromCount(fish);
    const rotated = rotateLeft(codes, shift);
    const check = codes.reduce((sum, value) => sum + value, 0) % 10;
    return { answers: [...rotated, check], shift };
}
