import { LEVELS } from '../game/rules';
import { emit } from '../game/events';

export default function MissionResult({ view, power, elapsed, retry }) {
    const won = view.phase === 'won';
    const leave = () => emit('game:end', {
        won, level: won ? LEVELS.length : view.berth + 1, totalTime: view.main, dockCode: view.dock.join('')
    });
    return (
        <div className={won ? 'mission-result success' : 'mission-result'} role="status">
            <div className="result-band">{view.mode} / {won ? 'All systems online' : LEVELS[view.berth].name}</div>
            <svg className="result-emblem" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                <circle cx="50" cy="50" r="46" strokeDasharray="12 4" opacity=".5" />
                <path d="M50 10 85 30V70L50 90 15 70V30Z" fill="currentColor" fillOpacity=".12" />
                <path d={won ? 'M31 50 45 64 70 36' : 'M50 32V54 M50 66V68'} strokeLinecap="round" strokeWidth="7"/>
            </svg>
            <h2>{won ? 'Reactor online' : 'Game over'}</h2>
            <p>{won ? 'Station power restored. Reactor code ' + view.dock.join('') : 'No lives left. Restart the mission to try again.'}</p>
            <div className="result-track" aria-label={power + '% power'}>
                {Array.from({length:10}, (_, i) => <i key={i} className={i < power/10 ? 'charged' : ''} />)}
            </div>
            <dl>
                <div><dt>Power</dt><dd>{power}%</dd></div>
                <div><dt>Solved</dt><dd>{power/10}/10</dd></div>
                <div><dt>Time</dt><dd>{elapsed}</dd></div>
            </dl>
            <div className="result-actions">
                {!won && <button onClick={retry}>Retry mission</button>}
                <button onClick={leave}>Main menu</button>
            </div>
        </div>
    );
}
