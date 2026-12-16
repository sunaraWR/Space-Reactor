import { useState } from 'react';
import { LEVELS, MODES, SOCKET_COUNT } from '../game/rules';
import { emit } from '../game/events';
import Reactor from './Reactor';
import './briefing.css';

const training = Array.from({ length: SOCKET_COUNT }, (_, i) =>
    [0, 5, 9, 12, 17].includes(i) ? 'cell' : [3, 7, 15].includes(i) ? 'chip' : null);
const examples = [
    ['Count the chips.', 3],
    ['Count the cells.', 5],
    ['Count cells and chips together.', 8],
    ['How many more cells than chips?', 2],
];

export default function HowToPlay({ mode = 'beginner' }) {
    const [index, setIndex] = useState(0);
    const [draft, setDraft] = useState('');
    const advanced = mode === 'advanced';
    const { lives, puzzle, bonus } = MODES[mode] || MODES.beginner;
    const [prompt, answer] = examples[index];
    const correct = draft === String(answer);
    return (
        <div className="brief-scroll">
            <article className="brief">
                <header>
                    <div>
                        <small>Mission briefing &nbsp; / &nbsp; {mode}</small>
                        <h1>How to play</h1>
                    </div>
                    <div className="brief-stats">
                        <span><b className="text-rose-400">{'\u2665'.repeat(lives)}</b> {lives} lives</span>
                        <span><b>{puzzle}s</b> per puzzle</span>
                        <span><b>+{bonus}s</b> streak bonus</span>
                    </div>
                </header>

                <div className="brief-body">
                    <div className="training-bay">
                        <small>Training reactor</small>
                        <Reactor playable slots={training} power={correct ? .85 : .25} />
                        <div className="legend">
                            <span><i /> Cells</span><span><i /> Chips</span>
                        </div>
                    </div>
                    <section className="drill">
                        <small>Practice &nbsp; / &nbsp; No lives at risk</small>
                        <h2>{prompt}</h2>
                        <p>Tap a part to mark it. Type your answer and it checks automatically.</p>
                        <div className="trial">
                            <input aria-label="Practice answer" inputMode="numeric" autoComplete="off"
                                value={draft} placeholder="Answer" onChange={event =>
                                    setDraft(event.target.value.replace(/\D/g, '').slice(0, 2))} />
                            <button onClick={() => {
                                setIndex((index + 1) % (advanced ? 4 : 2));
                                setDraft('');
                            }}>Next example &rarr;</button>
                        </div>
                        <p role="status" className={correct ? 'text-emerald-300' : 'text-cyan-200'}>
                            {correct ? 'Correct! Reactor charged.' : draft ? 'Try again. Check the outer ring.' :
                                advanced ? 'Expect counts, totals and differences in random order.' :
                                    'Each puzzle asks for either cells or chips.'}
                        </p>
                        <div className="brief-rules">
                            <p><strong className="text-rose-300">−1 life</strong> for a wrong answer or timeout. The puzzle changes.</p>
                            <p><strong className="text-cyan-300">+{bonus} seconds</strong> on the next puzzle for every three correct answers in a row. A miss resets the streak.</p>
                        </div>
                    </section>
                </div>

                <section className="route">
                    <small>10 puzzles &nbsp; / &nbsp; 4 systems &nbsp; / &nbsp; 100% power</small>
                    <ol>{LEVELS.map(({name,puzzles},i) =>
                        <li key={name}><b>0{i+1}</b><div>{name}<span>{puzzles} puzzles</span></div></li>
                    )}</ol>
                    <p>Each system unlocks one code digit. Collect all four to ignite the reactor.</p>
                </section>

                <footer>
                    <button onClick={() => emit('nav', {view:'menu'})}>&larr; Main menu</button>
                    <button className="ignite" onClick={() => emit('nav', {view:'game'})}>Start mission &nbsp; &raquo;</button>
                </footer>
            </article>
        </div>
    );
}
