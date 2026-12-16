import { emit } from '../game/events';
import { MODES } from '../game/rules';
import './menu.css';

function Icon({ path }) {
    return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={path}/></svg>;
}

export default function MainMenu({ difficulty, username, soundOn, soundVolume = .7 }) {
    const volume = soundOn ? Math.round(soundVolume * 100) : 0;
    const go = view => emit('nav', {view});
    return (
        <div className="menu-stage">
            <div className="command">
                <header>
                    <div className="pilot">Engineer &nbsp; / &nbsp; <strong>{username || 'Guest'}</strong></div>
                    <h1>Space <em>Reactor</em></h1>
                </header>
                <div className="console-panel">
                    <h2>Choose difficulty</h2>
                    <div className="mode-options">
                        {Object.entries(MODES).map(([mode, rules]) => (
                            <button key={mode} className={mode} aria-pressed={difficulty === mode}
                                onClick={() => emit('settings:difficulty', {difficulty:mode})}>
                                <svg width="54" height="44" viewBox="0 0 54 44" fill="currentColor" aria-hidden="true">
                                    <path d="M27 1 49 13 49 32 27 43 5 32 5 13Z" fillOpacity=".1" stroke="currentColor"/>
                                    <path d="M12 26 27 17 42 26 42 32 27 23 12 32Z"/>
                                    {mode === 'advanced' && <path d="M12 17 27 8 42 17 42 22 27 13 12 22Z"/>}
                                </svg>
                                <strong>{mode}</strong>
                                <span>{rules.lives} lives &nbsp; / &nbsp; {rules.puzzle}s per puzzle</span>
                            </button>
                        ))}
                    </div>
                    <button className="launch-key" disabled={!difficulty} onClick={() => go('instructions')}>
                        Start <Icon path="M5 4l8 8-8 8m8-16 8 8-8 8"/>
                    </button>
                    <div className="utility-keys">
                        <button onClick={() => go('highscores')}>
                            <Icon path="M7 4h10v6a5 5 0 0 1-10 0zm0 2H3q0 7 5 7m9-7h4q0 7-5 7m-4 2v5m-4 0h8"/>Leaderboard
                        </button>
                        <button onClick={() => go('profile')}>
                            <Icon path="M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z"/>Profile
                        </button>
                    </div>
                    <label>
                        <Icon path="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12"/>
                        Volume
                        <input type="range" min="0" max="100" value={volume}
                            onChange={e => emit('settings:sound', {volume:e.target.value/100,enabled:e.target.value>0})}/>
                        <output>{volume}%</output>
                    </label>
                </div>
            </div>
        </div>
    );
}
