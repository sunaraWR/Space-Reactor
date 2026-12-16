import { useEffect, useRef, useState } from 'react';
import { LEVELS, MODES } from '../game/rules';
import { emit } from '../game/events';

const GUIDE = {
    beginner: {
        title: 'Beginner',
        rules: [
            { label: 'The boats', text: 'Four boats start tied up. They leave two at a time.' },
            { label: 'Lives and time', text: 'You have 2 lives for the whole game. Each question gives you 50 seconds. If you lose a life, it does not come back.' },
            { label: 'What to type', text: 'A picture appears. The sentence asks for the fish or the chests. That choice changes every puzzle. Type only that number.' },
            { label: 'If you miss', text: 'A wrong number costs one life. Running out of time also costs one life. You then get a new picture and 50 seconds again.' },
            { label: 'Letting boats go', text: 'Finish a level and one number is added to the dock code. Two boats leave after the first two levels. The other two leave after the last two levels.' },
            { label: 'Three in a row', text: 'Three right answers in a row let you skip the first question of the next level. A wrong answer or a timeout puts that count back to zero. If you already earned a skip, you still keep it. The last level has no level after it, so nothing can be skipped there.' },
        ],
    },
    advanced: {
        title: 'Advanced',
        rules: [
            { label: 'The boats', text: 'Four boats start tied up. They leave two at a time.' },
            { label: 'Lives and time', text: 'You have 3 lives for the whole game. Each question gives you 30 seconds. If you lose a life, it does not come back.' },
            { label: 'What to type', text: 'A picture appears. The sentence can ask for the fish, the chests, the fish and the chests together, or how many more of one than the other. It changes every puzzle and does not follow a set order. Type only that number.' },
            { label: 'If you miss', text: 'A wrong number costs one life. Running out of time also costs one life. You then get a new picture and 30 seconds again.' },
            { label: 'Letting boats go', text: 'Finish a level and one number is added to the dock code. Two boats leave after the first two levels. The other two leave after the last two levels.' },
            { label: 'Three in a row', text: 'Three right answers in a row let you skip the first question of the next level. A wrong answer or a timeout puts that count back to zero. If you already earned a skip, you still keep it. The last level has no level after it, so nothing can be skipped there.' },
        ],
    },
};

export default function HowToPlay({ mode = 'beginner' }) {
    const rules = MODES[mode] || MODES.beginner;
    const guide = {
        ...(GUIDE[mode] || GUIDE.beginner),
        facts: [`${rules.lives} lives`, `${rules.puzzle} seconds`, '4 boats'],
    };
    const scroller = useRef(null);
    const [unlocked, setUnlocked] = useState(false);

    useEffect(() => {
        const el = scroller.current;
        if (!el) return;
        const inner = el.firstElementChild;
        if (inner && el.scrollHeight <= el.clientHeight + 48) {
            inner.style.paddingBottom = `${Math.round(el.clientHeight * 0.55)}px`;
        }
    }, []);

    const onScroll = () => {
        const el = scroller.current;
        if (!el || unlocked) return;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) setUnlocked(true);
    };

    return (
        <div className="relative flex h-full w-full flex-col overflow-hidden text-slate-100">
            <div ref={scroller} onScroll={onScroll} className="relative z-10 flex-1 overflow-y-auto px-6 py-8">
                <div className="play-sheet mx-auto w-full max-w-2xl">
                    <header className="play-head">
                        <p>{guide.title}</p>
                        <h1>How to play</h1>
                        <ul>
                            {guide.facts.map((fact) => (
                                <li key={fact}>{fact}</li>
                            ))}
                        </ul>
                    </header>
                    {guide.rules.map((rule) => (
                        <section key={rule.label} className="play-rule">
                            <h2>{rule.label}</h2>
                            <p>{rule.text}</p>
                        </section>
                    ))}
                    <section className="play-rule">
                        <h2>The levels</h2>
                        <div className="play-levels">
                            {LEVELS.map((level) => (
                                <div key={level.name}>
                                    {level.name} <span>({level.puzzles} puzzles)</span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </div>

            <div className="relative z-10 flex items-center justify-between border-t border-white/10 px-8 py-5">
                <button
                    type="button"
                    onClick={() => emit('nav', { view: 'menu' })}
                    className="rounded-xl border border-white/10 bg-black/40 px-5 py-3 text-base text-white"
                >
                    Main menu
                </button>
                <div className="flex items-center gap-4">
                    <p className="text-base text-slate-300">
                        {unlocked ? 'You can begin' : 'Scroll to the bottom'}
                    </p>
                    <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => emit('nav', { view: 'game' })}
                        className={`rounded-xl px-6 py-3 text-base ${unlocked ? 'shine-button' : 'cursor-not-allowed bg-white/10 text-slate-500'}`}
                    >
                        Begin game
                    </button>
                </div>
            </div>
        </div>
    );
}
