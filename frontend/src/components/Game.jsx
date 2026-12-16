import MissionResult from './MissionResult';
import './mission.css';
import { useEffect, useRef, useState } from 'react';
import { LEVELS, MODES, systemRule, generatePanel, pickAsk } from '../game/rules';
import { SFX, playSound } from '../game/sound';
import { emit } from '../game/events';
import Reactor from './Reactor';

const NAMES = LEVELS.map((level) => level.name);

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function Game(props) {
    const [run, setRun] = useState(0);
    return <Mission key={run} {...props} retry={() => setRun(value => value + 1)} />;
}

function Mission({ retry, difficulty = 'beginner', soundEnabled, soundVolume = 0.7 }) {
    const mode = MODES[difficulty] ? difficulty : 'beginner';
    const rules = MODES[mode];
    const session = useRef({
        mode,
        lives: rules.lives,
        streak: 0,
        bonus: 0,
        maxLives: rules.lives,
        berth: 0,
        puzzleIndex: 0,
        phase: 'pick',
        puzzleLeft: rules.puzzle,
        main: 0,
        catch: null,
        asked: [],
        codes: [],
        dock: [],
        resolving: false,
        over: false,
        message: '',
        chosen: null,
    });
    const [, redraw] = useState(0);
    const soundRef = useRef({ enabled: soundEnabled, volume: soundVolume });
    soundRef.current = { enabled: soundEnabled, volume: soundVolume };
    const [draft, setDraft] = useState('');
    const paint = () => redraw((n) => n + 1);
    const view = session.current;

    const commit = (partial) => {
        Object.assign(session.current, partial);
        paint();
    };

    const nextPanel = () => {
        const { catch: previous, asked, mode } = session.current;
        const next = generatePanel(previous);
        next.ask = pickAsk(mode, next.cells, next.chips, previous, asked);
        commit({ catch: next, asked: [...asked, next.ask] });
    };

    useEffect(() => {
        nextPanel();
        const id = setInterval(() => {
            const s = session.current;
            if (s.over) return;
            s.main += 1;
            if (!s.resolving) {
                if (s.puzzleLeft <= 1) {
                    onTimeout();
                    return;
                }
                s.puzzleLeft -= 1;
            }
            paint();
        }, 1000);
        return () => clearInterval(id);
        // The clock reads the session ref. It is created once for this run.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const spendLife = () => {
        const s = session.current;
        s.streak = 0;
        s.bonus = 0;
        s.lives = Math.max(0, s.lives - 1);
        if (s.lives <= 0) {
            s.over = true;
            s.phase = 'lost';
            playSound(SFX.wrong, soundRef.current.enabled, SFX.lose, soundRef.current.volume);
            return true;
        }
        playSound(SFX.wrong, soundRef.current.enabled, null, soundRef.current.volume);
        return false;
    };

    const onTimeout = () => {
        const s = session.current;
        if (s.resolving || s.over) return;
        s.resolving = true;
        const dead = spendLife();
        if (dead) {
            s.message = 'No lives left.';
            setDraft('');
            s.resolving = false;
            paint();
            return;
        }
        s.puzzleLeft = MODES[s.mode].puzzle;
        s.message = 'Time expired. Lost 1 life.';
        s.phase = 'pick';
        paint();
        nextPanel();
        s.resolving = false;
        setDraft('');
        paint();
    };

    const miss = (message) => {
        const s = session.current;
        if (s.resolving || s.over) return;
        s.resolving = true;
        const dead = spendLife();
        setDraft('');
        if (dead) {
            s.message = 'No lives left.';
            s.resolving = false;
            paint();
            return;
        }
        s.puzzleLeft = MODES[s.mode].puzzle;
        s.message = message;
        s.phase = 'pick';
        paint();
        nextPanel();
        s.resolving = false;
        paint();
    };

    const submitCount = (answer) => {
        const s = session.current;
        if (s.phase !== 'pick' || s.over || answer === '' || !s.catch) return;
        const rule = systemRule(s.mode, s.berth, s.catch.cells, s.catch.chips, s.codes, s.catch.ask);
        const value = Number(answer);
        if (value !== rule.count) {
            miss('Wrong answer. Lost 1 life.');
            return;
        }

        playSound(SFX.correct, soundRef.current.enabled, null, soundRef.current.volume);
        const codes = [...s.codes, rule.answer];
        const level = LEVELS[s.berth];
        const moreInChain = s.puzzleIndex + 1 < level.puzzles;
        s.streak = (s.streak + 1) % 3;
        const bonus = s.streak === 0 ? rules.bonus : 0;
        const counted = bonus ? `Streak bonus +${bonus}s` : "Correct";

        if (moreInChain) {
            commit({
                codes,
                message: counted,
                puzzleIndex: s.puzzleIndex + 1,
                phase: 'pick',
                chosen: null,
                bonus,
                puzzleLeft: rules.puzzle + bonus,
                resolving: true,
            });
            setDraft('');
            nextPanel();
            session.current.resolving = false;
            paint();
            return;
        }

        const digit = Math.abs(Number(rule.answer)) % 10;
        const dock = [...s.dock, digit];
        const pairDone = s.berth % 2 === 1;
        if (s.berth < LEVELS.length - 1) {
            const releaseNote = (pairDone ? "Emergency power online" : "System online") + (bonus ? `  +${bonus}s` : "");
            commit({
                codes,
                dock,
                message: releaseNote,
                berth: s.berth + 1,
                puzzleIndex: 0,
                phase: 'pick',
                chosen: null,
                bonus,
                puzzleLeft: rules.puzzle + bonus,
                resolving: true,
            });
            setDraft('');
            nextPanel();
            session.current.resolving = false;
            paint();
            return;
        }


        commit({
            codes,
            dock,
            over: true,
            phase: 'won',
            message: `Reactor code ${dock.join(' ')}. All systems online.`,
        });
        setDraft('');
    };

    const rule = view.catch && view.phase === 'pick'
        ? systemRule(view.mode, view.berth, view.catch.cells, view.catch.chips, view.codes, view.catch.ask)
        : null;

    const completed = LEVELS.slice(0, view.berth).reduce((n, level) => n + level.puzzles, 0);
    const panel = view.catch;
    useEffect(() => {
        if (!panel || !draft) return;
        // Only 1 and 2 can start a two-digit answer on the 20-socket board.
        const delay = draft === '1' || draft === '2' ? 1400 : 400;
        const timer = setTimeout(() => {
            if (session.current.catch === panel) submitCount(draft);
        }, delay);
        return () => clearTimeout(timer);
        // Timer redraws must not restart the input delay.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [draft, panel]);

    const power = view.phase === 'won' ? 100 : (completed + view.puzzleIndex) * 10;
    return (
        <div className="reactor-game">
            <aside className="catch-frame flex flex-col justify-center text-center">
                <Reactor volume={soundEnabled ? soundVolume : 0} lives={view.lives} playable slots={view.catch?.slots} power={power / 100} warning={view.phase === 'lost' || view.puzzleLeft <= 10 || /^(Wrong|Time)/.test(view.message)} />
                <strong className="text-cyan-200 tracking-widest uppercase">Reactor power {power}%</strong>
                <progress className="w-full accent-cyan-400" value={power} max="100" />
            </aside>
            <section className="flex min-w-0 flex-1 flex-col gap-4">
                {view.over ? (
                    <MissionResult view={view} power={power} elapsed={formatTime(view.main)} retry={retry} />
                ) : (
                    <>
                    <div className="mission-time">
                        <small>Mission time</small>
                        <strong>{formatTime(view.main)}</strong>
                        <button onClick={() => emit('game:end', { won: false, level: view.berth + 1, totalTime: view.main })}>
                            Quit game
                        </button>
                    </div>
                    <div className="mission-hud">
                        <Stat label="Streak" value={view.streak + '/3'} tick />
                        <Stat label="Lives" value={'\u2665'.repeat(view.lives)} tick />
                        <Stat label="Level" value={(view.berth + 1) + '/' + LEVELS.length} tick />
                        <Stat label="Puzzle" value={(view.puzzleIndex + 1) + '/' + LEVELS[view.berth].puzzles} tick />
                        <QuestionClock seconds={view.puzzleLeft} base={rules.puzzle} bonus={view.bonus} />
                    </div>
                    <div className="puzzle-card clean-card flex min-h-0 flex-1 flex-col gap-4 p-6">
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-pink-300">
                                {rule?.name || NAMES[view.berth]}
                            </p>
                            <h2 className="mt-2 text-2xl font-bold text-white">
                                {rule?.prompt}
                            </h2>
                        </div>

                        <div className="flex flex-col gap-5">
                            <div className="flex items-center gap-6 text-sm font-semibold">
                                <span className="flex items-center gap-2 text-cyan-200">
                                    <i aria-hidden="true" className="size-3 rounded-full bg-cyan-300" />Cells
                                </span>
                                <span className="flex items-center gap-2 text-violet-200">
                                    <i aria-hidden="true" className="size-3 rounded-sm bg-violet-400" />Chips
                                </span>
                            </div>
                            <div className="flex flex-col gap-4">
                                <div className="space-y-2">
                                <div className="flex">
                                    <input
                                        autoFocus inputMode="numeric"
                                        value={draft} maxLength={2} autoComplete="off"
                                        onChange={(event) => setDraft(event.target.value.replace(/\D/g, '').slice(0, 2))}
                                        className="min-w-0 w-full rounded-2xl border border-pink-300/40 bg-black/50 py-3 text-center text-3xl font-black text-pink-200 outline-none"
                                        placeholder="Answer" aria-label="Your answer"
                                    />
                                </div>
                                <p role="status" className={`min-h-5 text-sm ${/^(Wrong|Time)/.test(view.message) ? 'text-rose-300' : 'text-cyan-200'}`}>
                                    {view.message || 'Type your answer. It submits after a pause.'}
                                </p>
                                </div>

                                <div className="space-y-2">
                                    <p className="text-xs font-bold uppercase tracking-widest text-pink-200/80">Reactor code</p>
                                    <div className="flex gap-2">
                                        {Array.from({ length: 4 }, (_, index) => (
                                            <span key={`${index}-${view.dock[index] ?? ''}`} className={`dock-digit grid h-11 min-w-0 flex-1 place-items-center rounded-2xl border border-pink-300/40 bg-black/50 text-xl font-black text-white ${view.dock[index] != null ? 'filled' : ''}`}>
                                                {view.dock[index] ?? '–'}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    </>
                )}
            </section>
        </div>
    );
}

function Stat({ label, value, hot, tick }) {
    return (
        <div className={`clean-card px-4 py-3 ${hot ? 'stat-hot' : ''}`}>
            <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-pink-300/80">{label}</span>
            <strong key={tick ? value : 'steady'} className={`text-2xl font-black ${tick ? 'stat-pop' : ''} ${hot ? 'text-rose-300' : 'text-white'}`}>{value}</strong>
        </div>
    );
}


function QuestionClock({ seconds, base, bonus }) {
    if (!bonus) return <Stat label="This question" value={`${seconds}s`} hot={seconds <= 10} />;
    return (
        <div className="clean-card bonus-clock px-4 py-3">
            <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-pink-300/80">This question</span>
            <div className="flex items-center gap-1.5">
                <strong className={`clock-value text-2xl font-black tabular-nums ${seconds <= 10 ? 'text-rose-300' : 'text-white'}`}>
                    {seconds}s
                    <span aria-hidden="true" className="clock-roll" style={{ '--steps': bonus }}>
                        {Array.from({ length: bonus + 1 }, (_, i) => <span key={i}>{base + i}s</span>)}
                    </span>
                </strong>
                <span role="status" className="clock-award">+{bonus}s</span>
            </div>
        </div>
    );
}