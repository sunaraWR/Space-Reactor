import { useState, useEffect } from 'react';
import { highscoresAPI } from '../services/api';
import { emit } from '../game/events';

export default function Highscores({ user }) {
    const [scores, setScores] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('beginner');

    const fetchScores = async (difficulty) => {
        setLoading(true);
        try {
            const res = await highscoresAPI.getTop(difficulty);
            setScores(res.data);
        } catch (err) {
            console.error('Failed to fetch highscores:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchScores(filter);
    }, [filter]);

    const crackedCodes = (score) => String(score.cracked_codes || score.dock_code || '')
        .split(',')
        .map((code) => code.trim())
        .filter((code) => code.length === 4);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const categories = [
        { id: 'beginner', label: 'Beginner' },
        { id: 'advanced', label: 'Advanced' }
    ];

    return (
        <div className="flex flex-col h-full w-full animate-fade-in p-8 space-y-8 overflow-y-auto hide-scrollbar">
            {/* Header */}
            <div className="text-center space-y-2">
                <h1 className="text-5xl font-black text-white tracking-widest game-title">LEADERBOARD</h1>
                <p className="text-pink-400 text-[10px] font-black uppercase tracking-[0.5em]">Two boards. One for each mode.</p>
            </div>

            {/* Filter Tabs */}
            <div className="flex justify-center gap-2 max-w-xl mx-auto w-full">
                {categories.map(cat => (
                    <button
                        key={cat.id}
                        onClick={() => setFilter(cat.id)}
                        className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${filter === cat.id
                                ? 'bg-pink-500/20 text-white border-pink-500/40 shadow-[0_0_15px_rgba(244,164,192,0.35)]'
                                : 'bg-white/5 text-slate-500 border-white/5 hover:bg-white/10 hover:text-slate-300'
                            }`}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* Highscores Table Box */}
            <div className="flex-1 max-w-4xl mx-auto w-full clean-card overflow-hidden flex flex-col border-white/5 shadow-2xl min-h-[400px]">
                <div className="bg-pink-400/10 border-b border-white/5 grid grid-cols-5 p-5 text-[10px] font-black uppercase tracking-widest text-pink-200">
                    <div>Rank</div>
                    <div>Player</div>
                    <div className="text-center">Mode</div>
                    <div className="text-center">Dock codes cracked</div>
                    <div className="text-right">Best highscore</div>
                </div>

                <div className="flex-1 overflow-y-auto hide-scrollbar">
                    {loading ? (
                        <div className="h-full w-full flex items-center justify-center text-slate-500 font-bold uppercase tracking-widest animate-pulse">
                            Accessing Secure Category...
                        </div>
                    ) : scores.length === 0 ? (
                        <div className="h-full w-full flex items-center justify-center text-slate-500 font-bold uppercase tracking-widest px-10 text-center">
                            No times on the {filter} board yet
                        </div>
                    ) : (
                        scores.map((score, index) => (
                            <div
                                key={index}
                                className={`grid grid-cols-5 p-5 border-b border-white/5 items-center transition-colors hover:bg-white/5 ${score.username === user?.username ? 'bg-pink-400/10' : ''
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-black ${index === 0 ? 'bg-amber-400 text-black' :
                                        index === 1 ? 'bg-slate-300 text-black' :
                                            index === 2 ? 'bg-amber-700 text-white' :
                                                'bg-white/5 text-slate-400'
                                        }`}>
                                        {index + 1}
                                    </span>
                                </div>
                                <div className="font-bold text-white tracking-wide truncate pr-2">
                                    {score.username}
                                    {score.username === user?.username && <span className="ml-2 text-[8px] px-1.5 py-0.5 rounded bg-pink-500 text-white uppercase italic font-black">You</span>}
                                </div>
                                <div className="text-center">
                                    <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-md border ${score.difficulty === 'advanced' ? 'text-rose-300 border-rose-400/20 bg-rose-400/10' : 'text-pink-200 border-pink-300/30 bg-pink-400/10'}`}>
                                        {score.difficulty}
                                    </span>
                                </div>
                                <div className="text-center">
                                    {crackedCodes(score).length === 0 ? (
                                        <div className="font-black text-white">–</div>
                                    ) : (
                                        crackedCodes(score).map((code, codeIndex) => (
                                            <div key={`${code}-${codeIndex}`} className="font-black text-white tabular-nums tracking-[0.2em]">
                                                {code.split('').join(' ')}
                                            </div>
                                        ))
                                    )}
                                    <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-pink-200/80">
                                        {crackedCodes(score).length} so far
                                    </div>
                                </div>
                                <div className="text-right font-black text-white tabular-nums">{formatTime(score.total_time)}</div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Footer Controls */}
            <div className="flex justify-center pt-4 pb-12">
                <button
                    onClick={() => emit('nav', { view: 'menu' })}
                    className="flex items-center gap-3 px-10 py-4 rounded-2xl bg-black/40 backdrop-blur-md border border-white/10 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-white hover:bg-black/60 transition-all active:scale-95"
                >
                    Return to Menu
                </button>
            </div>
        </div>
    );
}
