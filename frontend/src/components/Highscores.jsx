import { useState, useEffect, useRef } from 'react';
import { highscoresAPI } from '../services/api';
import StationPanel from './StationPanel';

export default function Highscores({ user }) {
    const [scores, setScores] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('beginner');


    const [player, setPlayer] = useState(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let active = true;
        highscoresAPI.getTop(filter)
            .then(({data}) => { if (active) setScores(data); })
            .catch(() => { if (active) setFailed(true); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [filter]);

    const choose = mode => {
        if (mode === filter) return;
        setFailed(false);
        setLoading(true);
        setFilter(mode);
    };
    const name = user?.game_name || user?.username;
    return (
        <StationPanel title="Leader" accent="board" caption="Top 10 / Fastest missions">
            <section className="ranking">
                <div className="station-switch">
                    {['beginner','advanced'].map(mode =>
                        <button className={mode} key={mode} aria-pressed={mode === filter}
                            onClick={() => choose(mode)}>{mode}</button>
                    )}
                </div>
                {loading ? <p role="status">Loading rankings...</p> :
                    failed ? <p role="alert">Could not load rankings.</p> :
                    !scores.length ? <p>Complete a {filter} mission to claim the first spot.</p> :
                    <>
                        <table className="score-list text-center" aria-label={filter + ' leaderboard'}>
                            <thead><tr><th>Rank</th><th>Player</th><th>Latest code</th><th>Best time</th></tr></thead>
                            <tbody>
                                {scores.map((score, index) => (
                                    <tr key={score.username} className={score.username === name ? 'mine' : ''}>
                                        <td><span className="medal">{index + 1}</span></td>
                                        <td title={score.username}><strong>{score.username}</strong>
                                            {score.username === name && <span className="ml-2 text-xs text-cyan-200">You</span>}
                                        </td>
                                        <td>
                                    {score.latest_code ? (
                                        <button aria-haspopup="dialog" title="View all cracked codes"
                                            onClick={() => setPlayer(score)}
                                            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-cyan-300/25 bg-cyan-400/5 px-2 py-1 hover:bg-cyan-400/20">
                                            <span className="font-mono font-black tracking-[.16em] text-white">{score.latest_code}</span>
                                            <span className="rounded bg-emerald-300 px-1 text-[9px] font-black text-slate-950">NEW</span>
                                        </button>
                                    ) : <span>&mdash;</span>}

                                        </td>
                                        <td>{Math.floor(score.total_time/60)}:{String(score.total_time%60).padStart(2,'0')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <p>Select a code to see that player&rsquo;s full history for this mode.</p>
                    </>
                }
            </section>
            {player && <CodeHistory player={player} close={() => setPlayer(null)} />}
        </StationPanel>
    );
}

function CodeHistory({ player, close }) {
    const dialog = useRef(null);
    const [codes, setCodes] = useState(null);
    useEffect(() => {
        const el = dialog.current;
        el.showModal();
        let active = true;
        highscoresAPI.getCodes(player.username, player.difficulty)
            .then(({data}) => { if (active) setCodes(data); })
            .catch(() => { if (active) setCodes(false); });
        return () => { active = false; el.close(); };
    }, [player]);

    return (
        <dialog ref={dialog} onCancel={close} onClick={e => { if (e.target === dialog.current) close(); }}
            className="m-auto w-[min(92vw,410px)] rounded-2xl border border-cyan-400/40 bg-[#09152b] text-white backdrop:bg-black/75"
            aria-labelledby="history-title">
            <div className="p-6">
                <div className="flex items-center justify-between">
                    <h2 id="history-title" className="text-xl font-black">Reactor codes</h2>
                    <button className="cursor-pointer text-2xl" aria-label="Close history" onClick={close}>&times;</button>
                </div>
                <p className="mb-4 truncate text-sm text-cyan-200">{player.username} &middot; {player.difficulty}</p>
                {codes === null ? 'Loading...' : codes === false ? 'Could not load codes.' :
                    <ol className="max-h-[50vh] overflow-y-auto">
                        {codes.map(({id,code,date}, i) => (
                            <li key={id} className="flex items-center gap-2 border-t border-white/10 py-3">
                                <b className="font-mono text-lg tracking-widest">{code}</b>
                                {!i && <span className="text-xs font-bold text-emerald-300">NEW</span>}
                                <time className="ml-auto text-xs text-slate-300">{new Date(date).toLocaleString()}</time>
                            </li>
                        ))}
                    </ol>}
            </div>
        </dialog>
    );
}