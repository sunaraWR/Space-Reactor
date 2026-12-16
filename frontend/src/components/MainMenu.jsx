import { useState } from 'react';
import { emit } from '../game/events';

export default function MainMenu({ difficulty, username, soundOn, soundVolume = 0.7 }) {
    const [adjustingSound, setAdjustingSound] = useState(false);
    return (
        <div className="flex flex-col items-center justify-center h-full w-full animate-fade-in space-y-8">
            {/* Header Section */}
            <div className="text-center space-y-2">
                <h1 className="text-5xl lg:text-6xl font-black text-white tracking-widest game-title">
                    MAIN MENU
                </h1>
                <p className="text-pink-200 font-bold uppercase tracking-[0.3em] text-sm pt-4">
                    Current Agent: <span className="text-white">{username || 'Guest'}</span>
                </p>
            </div>

            {/* Central Menu Box */}
            <div className="clean-card p-10 w-full max-w-lg space-y-10 shadow-[0_0_50px_rgba(0,0,0,0.5)]">

                {/* Difficulty Selector */}
                <div className="space-y-4">
                    <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-center">
                        Select Difficulty Level
                    </label>
                    <div className="flex gap-3">
                        {['beginner', 'advanced'].map((level) => {
                            const selected = difficulty === level;
                            const frame = level === 'beginner'
                                ? `mode-frame-green ${selected ? 'mode-frame-green-on' : ''}`
                                : `mode-frame-red ${selected ? 'mode-frame-red-on' : ''}`;
                            return (
                                <button
                                    key={level}
                                    onClick={() => emit('settings:difficulty', { difficulty: level })}
                                    className={`flex-1 rounded-xl border-2 bg-black/40 py-3 text-xs font-black uppercase tracking-widest text-white ${frame}`}
                                >
                                    {level}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={() => difficulty && emit('nav', { view: 'instructions' })}
                        disabled={!difficulty}
                        className="shine-button w-full py-6 rounded-2xl text-xl font-black uppercase tracking-[0.3em]"
                    >
                        Start
                    </button>
                    {!difficulty && (
                        <p className="text-center text-xs font-semibold text-pink-200">Choose a mode to start.</p>
                    )}
                </div>

                {/* Secondary Actions */}
                <div className="grid grid-cols-2 gap-4">
                    <button
                        onClick={() => emit('nav', { view: 'highscores' })}
                        className="py-4 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-300 hover:bg-white/10 hover:text-white transition-all active:scale-95"
                    >
                        Leaderboard
                    </button>
                    <button
                        onClick={() => emit('nav', { view: 'profile' })}
                        className="py-4 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-300 hover:bg-white/10 hover:text-white transition-all active:scale-95"
                    >
                        Profile Update
                    </button>
                </div>

                {/* Sound Toggle */}
                <div className="flex flex-col items-center gap-4 pt-4">
                    <div className="flex flex-wrap items-center justify-center gap-4">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Audio System</span>
                        <button
                            onClick={() => emit('settings:sound', { enabled: !soundOn })}
                            className={`px-4 py-2 rounded-lg border text-[10px] font-black uppercase tracking-widest transition-all ${soundOn
                                ? 'border-pink-300/50 text-pink-300 bg-pink-400/10'
                                : 'border-slate-700 text-slate-600 bg-transparent'
                                }`}
                        >
                            Sound: {soundOn ? 'ON' : 'OFF'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setAdjustingSound((open) => !open)}
                            className="px-4 py-2 rounded-lg border border-white/15 bg-black/40 text-[10px] font-black uppercase tracking-widest text-white"
                        >
                            Adjust sound
                        </button>
                    </div>
                    {adjustingSound && (
                        <label className="flex w-full max-w-xs items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            <span>Low</span>
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={Math.round(soundVolume * 100)}
                                onChange={(event) => emit('settings:sound', { volume: Number(event.target.value) / 100 })}
                                className="w-full accent-pink-300"
                            />
                            <span>High</span>
                        </label>
                    )}
                </div>
            </div>
        </div>
    );
}
