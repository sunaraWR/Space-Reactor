export const MODES = {
    beginner: { lives: 2, puzzle: 50, bonus: 5 },
    advanced: { lives: 3, puzzle: 30, bonus: 10 },
};

export const LEVELS = [
    { name: 'Power Core', puzzles: 2 },
    { name: 'Cooling System', puzzles: 2 },
    { name: 'Energy Grid', puzzles: 3 },
    { name: 'Main Reactor', puzzles: 3 },
];

function countForAsk(ask, cells, chips) {
    const cellsCount = Number(cells) || 0;
    const chipsCount = Number(chips) || 0;
    if (ask === 'chips') return chipsCount;
    if (ask === 'both') return cellsCount + chipsCount;
    if (ask === 'more') return Math.abs(cellsCount - chipsCount);
    return cellsCount;
}

function promptForAsk(ask, cells, chips) {
    const cellsCount = Number(cells) || 0;
    const chipsCount = Number(chips) || 0;
    if (ask === 'chips') return 'Count the chips.';
    if (ask === 'both') return 'Count the cells and the chips.';
    if (ask === 'more') {
        if (chipsCount === cellsCount) return 'What is the difference between the two counts?';
        return chipsCount > cellsCount
            ? 'How many more chips than cells?'
            : 'How many more cells than chips?';
    }
    return 'Count the cells.';
}

export function pickAsk(mode, cells, chips, previous, asked = []) {
    const ids = mode === 'advanced'
        ? ['cells', 'chips', 'both', 'more']
        : ['cells', 'chips'];
    // Favor variety without ever ruling out a question type.
    const recent = asked.slice(-3);
    const priorCount = previous && countForAsk(previous.ask, previous.cells, previous.chips);
    const weights = ids.map(id => {
        const repeats = recent.filter(type => type === id).length;
        const sameAnswer = countForAsk(id, cells, chips) === priorCount;
        return (sameAnswer ? 0.8 : 1) / (1 + repeats);
    });
    let draw = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
    for (const [index, weight] of weights.entries()) {
        draw -= weight;
        if (draw < 0) return ids[index];
    }
    return ids.at(-1);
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


export const SOCKET_COUNT = 20;

export function generatePanel(previous) {
    const limit = Math.floor(SOCKET_COUNT / 2);
    const cells = 1 + Math.floor(Math.random() * limit);
    let chips = 1 + Math.floor(Math.random() * limit);
    if (cells === previous?.cells && chips === previous?.chips) {
        chips = chips % limit + 1;
    }
    const slots = Array.from({ length: SOCKET_COUNT }, (_, i) =>
        i < cells ? 'cell' : i < cells + chips ? 'chip' : null);
    for (let i = slots.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    return { cells, chips, slots };
}

export function systemRule(mode, index, cells, chips, codes, ask = 'cells') {
    const winch = codes[0] ?? 0;
    const count = countForAsk(ask, cells, chips);
    const prompt = promptForAsk(ask, cells, chips);
    const spoken = {
        line: lineFromCount(count),
        count,
        prompt,
        plate: null,
    };
    if (mode === 'beginner') {
        const berths = [
            { name: 'Power Core', answer: cells + chips },
            { name: 'Cooling System', answer: cells * 2 },
            { name: 'Energy Grid', answer: chips + cells * 2 },
            { name: 'Main Reactor', answer: Math.abs(cells - chips) },
        ];
        return { ...berths[index], ...spoken };
    }

    const berths = [
        { name: 'Power Core', answer: cells * chips + cells },
        { name: 'Cooling System', answer: cells + chips * 3 },
        { name: 'Energy Grid', answer: cells >= chips ? cells * 2 - chips : chips * 2 - cells },
        { name: 'Main Reactor', answer: (winch + cells * chips) % 10 },
    ];
    return { ...berths[index], ...spoken };
}

export function gateAnswers(mode, cells, codes) {
    if (mode === 'beginner') {
        return { answers: codes.slice(), shift: null };
    }
    const shift = lineFromCount(cells);
    const rotated = rotateLeft(codes, shift);
    const check = codes.reduce((sum, value) => sum + value, 0) % 10;
    return { answers: [...rotated, check], shift };
}
