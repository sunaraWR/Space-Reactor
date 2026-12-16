import { useEffect, useRef, useState } from 'react';
import { LEVELS, MODES, berthRule, fetchFish, pickAsk } from '../game/rules';
import { SFX, playSound } from '../game/sound';
import { emit } from '../game/events';
import HarborScene from './HarborScene';

const NAMES = LEVELS.map((level) => level.name);

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function Harbor({ releasedCount, sunk }) {
    return (
        <HarborScene
            className="h-full"
            releasedCount={releasedCount}
            sunk={sunk}
            caption={`${releasedCount} of ${LEVELS.length} boats released`}
        />
    );
}

export default function Game({ difficulty = 'beginner', soundEnabled, soundVolume = 0.7 }) {
    const mode = MODES[difficulty] ? difficulty : 'beginner';
    const rules = MODES[mode];
    const session = useRef({
        mode,
        lives: rules.lives,
        maxLives: rules.lives,
        berth: 0,
        puzzleIndex: 0,
        boats: 0,
        phase: 'pick',
        puzzleLeft: rules.puzzle,
        main: 0,
        catch: null,
        asked: [],
        codes: [],
        dock: [],
        streak: 0,
        skipReady: false,
        loading: true,
        resolving: false,
        over: false,
        message: 'Release the boats. Count what the sentence asks for.',
        chosen: null,
    });
    const [, redraw] = useState(0);
    const soundRef = useRef({ enabled: soundEnabled, volume: soundVolume });
    soundRef.current = { enabled: soundEnabled, volume: soundVolume };
    const frameRef = useRef(null);
    const flash = (kind) => {
        const el = frameRef.current;
        if (!el) return;
        el.classList.remove('feedback-hit', 'feedback-miss');
        void el.offsetWidth;
        el.classList.add(kind === 'miss' ? 'feedback-miss' : 'feedback-hit');
    };
    const [draft, setDraft] = useState('');
    const paint = () => redraw((n) => n + 1);
    const view = session.current;

    const commit = (partial) => {
        Object.assign(session.current, partial);
        paint();
    };

    const loadCatch = async () => {
        commit({ loading: true });
        try {
            const previous = session.current.catch;
            let next = await fetchFish();
            for (let attempt = 0; attempt < 3; attempt += 1) {
                if (!previous || next.fish !== previous.fish || next.chest !== previous.chest) break;
                next = await fetchFish();
            }
            const asked = session.current.asked;
            next.ask = pickAsk(session.current.mode, next.fish, next.chest, previous, asked);
            commit({ catch: next, asked: [...asked, next.ask], loading: false, chosen: null });
        } catch {
            commit({ loading: false, message: 'The Fish API did not answer. Trying again.' });
            setTimeout(loadCatch, 1500);
        }
    };

    useEffect(() => {
        loadCatch();
        const id = setInterval(() => {
            const s = session.current;
            if (s.over) return;
            s.main += 1;
            if (!s.loading && !s.resolving) {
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

    const onTimeout = async () => {
        const s = session.current;
        if (s.resolving || s.over) return;
        s.resolving = true;
        s.streak = 0;
        const dead = spendLife();
        if (dead) {
            s.message = 'No lives left.';
            flash('miss');
            setDraft('');
            s.resolving = false;
            paint();
            return;
        }
        s.puzzleLeft = MODES[s.mode].puzzle;
        s.message = 'Time up. A life is gone and the picture changed.';
        s.phase = 'pick';
        flash('miss');
        paint();
        await loadCatch();
        s.resolving = false;
        setDraft('');
        paint();
    };

    const miss = async (message) => {
        const s = session.current;
        if (s.resolving || s.over) return;
        s.resolving = true;
        const dead = spendLife();
        s.streak = 0;
        setDraft('');
        flash('miss');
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
        await loadCatch();
        s.resolving = false;
        paint();
    };

    const submitCount = async () => {
        const s = session.current;
        if (s.phase !== 'pick' || s.loading || s.over || draft === '' || !s.catch) return;
        const rule = berthRule(s.mode, s.berth, s.catch.fish, s.catch.chest, s.codes, s.catch.ask);
        const value = Number(draft);
        if (value !== rule.count) {
            miss('Wrong count. A life is gone. New puzzle.');
            return;
        }

        playSound(SFX.correct, soundRef.current.enabled, null, soundRef.current.volume);
        flash('hit');
        const codes = [...s.codes, rule.answer];
        const level = LEVELS[s.berth];
        const moreInChain = s.puzzleIndex + 1 < level.puzzles;
        s.streak += 1;
        let streakNote = '';
        if (s.streak >= 3) {
            s.streak = 0;
            if (s.berth < LEVELS.length - 1) {
                s.skipReady = true;
                streakNote = ' Winning streak. The next level starts at puzzle 2.';
            } else {
                streakNote = ' Winning streak. No later level was left to skip.';
            }
        }
        const chainNote = streakNote;
        const counted = ` Right count. Line ${rule.line}.`;

        if (moreInChain) {
            commit({
                codes,
                message: `Puzzle cleared.${counted}${chainNote} The boats stay until this pair of levels is finished.`,
                puzzleIndex: s.puzzleIndex + 1,
                phase: 'pick',
                chosen: null,
                puzzleLeft: MODES[s.mode].puzzle,
                resolving: true,
            });
            setDraft('');
            await loadCatch();
            session.current.resolving = false;
            paint();
            return;
        }

        const digit = Math.abs(Number(rule.answer)) % 10;
        const dock = [...s.dock, digit];
        const pairDone = s.berth % 2 === 1;
        const boats = pairDone ? s.boats + 2 : s.boats;
        if (s.berth < LEVELS.length - 1) {
            const next = LEVELS[s.berth + 1];
            let puzzleIndex = 0;
            let skipNote = '';
            if (s.skipReady && next.puzzles > 1) {
                puzzleIndex = 1;
                s.skipReady = false;
                skipNote = ` Streak skip: ${next.name} starts at puzzle 2 of ${next.puzzles}.`;
            }
            const releaseNote = pairDone
                ? `Dock digit ${digit}.${counted} Two boats released.${chainNote}${skipNote}`
                : `Dock digit ${digit}.${counted}${chainNote}${skipNote} The boats stay until the next level in this pair is finished.`;
            commit({
                codes,
                dock,
                boats,
                skipReady: s.skipReady,
                streak: s.streak,
                message: releaseNote,
                berth: s.berth + 1,
                puzzleIndex,
                phase: 'pick',
                chosen: null,
                puzzleLeft: MODES[s.mode].puzzle,
                resolving: true,
            });
            setDraft('');
            await loadCatch();
            session.current.resolving = false;
            paint();
            return;
        }

        s.skipReady = false;
        playSound(SFX.win, soundRef.current.enabled, null, soundRef.current.volume);
        commit({
            codes,
            dock,
            boats,
            skipReady: false,
            streak: s.streak,
            over: true,
            phase: 'won',
            message: `Dock code ${dock.join(' ')}. All four boats are released.`,
        });
        setDraft('');
    };

    const rule = view.catch && view.phase === 'pick'
        ? berthRule(view.mode, view.berth, view.catch.fish, view.catch.chest, view.codes, view.catch.ask)
        : null;

    return (
        <div className="flex h-full w-full gap-6 p-6 lg:p-8">
            <Harbor releasedCount={view.boats} sunk={view.phase === 'lost'} />

            <section className="flex min-w-0 flex-1 flex-col gap-4">
                <div className="clean-card flex items-center justify-between px-6 py-4">
                    <div>
                        <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-pink-300/80">Score time</span>
                        <strong className="text-4xl font-black tabular-nums text-white">{formatTime(view.main)}</strong>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className={`text-[10px] font-black uppercase tracking-[0.25em] ${view.over ? 'text-pink-200' : 'text-rose-300'}`}>
                            {view.over ? 'Stopped' : 'Running'}
                        </span>
                        {view.phase !== 'won' && view.phase !== 'lost' && (
                            <button
                                type="button"
                                onClick={() => emit('game:end', { won: false, level: view.berth + 1, totalTime: view.main })}
                                className="rounded-xl border border-white/15 bg-black/40 px-4 py-2 text-sm font-semibold text-white"
                            >
                                Quit game
                            </button>
                        )}
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                    <Stat label="Lives" value={`${view.lives}/${view.maxLives}`} tick />
                    <Stat label="Level" value={view.phase === 'won' ? 'Dock' : `${view.berth + 1}/${LEVELS.length}`} tick />
                    <Stat label="Puzzle" value={view.phase === 'won' ? '—' : `${view.puzzleIndex + 1}/${LEVELS[view.berth].puzzles}`} tick />
                    <Stat label="This question" value={`${view.puzzleLeft}s`} hot={view.puzzleLeft <= 10} />
                    <Stat label="Streak" value={view.skipReady ? 'Skip' : `${view.streak}/3`} tick />
                </div>

                {view.phase === 'won' || view.phase === 'lost' ? (
                    <div className="end-card clean-card flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center">
                        <h2 className={`text-5xl font-black ${view.phase === 'won' ? 'text-pink-200' : 'text-rose-400'}`}>
                            {view.phase === 'won' ? 'BOATS RELEASED' : 'Game Over'}
                        </h2>
                        <p className="text-slate-300">{view.message}</p>
                        <p className="text-3xl font-black text-white">{formatTime(view.main)}</p>
                        <button
                            onClick={() => emit('game:end', { won: view.phase === 'won', level: 5, totalTime: view.main, dockCode: view.dock.join('') })}
                            className="shine-button rounded-2xl px-8 py-4 text-sm font-black uppercase tracking-[0.2em]"
                        >
                            Return to Menu
                        </button>
                    </div>
                ) : (
                    <div className="clean-card flex min-h-0 flex-1 flex-col gap-4 p-6">
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-pink-300">
                                {rule?.name || NAMES[view.berth]}
                            </p>
                            <h2 className="text-xl font-black text-white">
                                {rule?.prompt || 'Count the picture.'}
                            </h2>
                        </div>

                        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1.2fr_0.8fr]">
                            <div ref={frameRef} className="catch-frame h-full min-h-48">
                                {view.loading || !view.catch ? (
                                    <div className="absolute inset-0 grid place-items-center text-xs font-black uppercase tracking-[0.3em] text-pink-200">
                                        Loading catch
                                    </div>
                                ) : (
                                    <img key={view.catch.image} src={view.catch.image} alt="Fish puzzle" className="catch-photo h-full w-full object-contain p-4" />
                                )}
                            </div>

                            <div className="flex flex-col justify-between gap-4">
                                <div className="space-y-3">
                                <p className={`text-center text-sm font-bold leading-relaxed ${view.message.startsWith('Wrong') || view.message.startsWith('Too') || view.message.startsWith('Time') ? 'text-rose-300' : 'text-pink-200'}`}>
                                    {view.message}
                                </p>
                                <form onSubmit={(event) => { event.preventDefault(); submitCount(); }} className="flex gap-2">
                                    <input
                                        autoFocus
                                        value={draft}
                                        onChange={(event) => setDraft(event.target.value.replace(/[^\d-]/g, ''))}
                                        className="w-full rounded-2xl border border-pink-300/40 bg-black/50 py-3 text-center text-3xl font-black text-pink-200 outline-none"
                                        placeholder="Count"
                                    />
                                    <button className="shine-button rounded-2xl px-5 text-xs font-black uppercase tracking-widest">Enter</button>
                                </form>
                                </div>

                                <div className="space-y-2">
                                    <p className="text-xs font-bold uppercase tracking-widest text-pink-200/80">Dock code</p>
                                    <div className="flex gap-2">
                                        {Array.from({ length: 4 }, (_, index) => (
                                            <span key={`${index}-${view.dock[index] ?? 'empty'}`} className={`dock-digit grid h-16 min-w-16 flex-1 place-items-center rounded-2xl border border-pink-300/40 bg-black/50 text-xl font-black text-white ${view.dock[index] != null ? 'filled' : ''}`}>
                                                {view.dock[index] ?? '–'}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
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
