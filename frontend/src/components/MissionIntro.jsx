import { emit } from '../game/events';
import './entry.css';

export default function MissionIntro({ user, home = false }) {
    const name = user?.game_name || user?.username;
    return (
        <div className="mission-intro">
            <div className="entry-label">{name ? <>Engineer <b>{name}</b></> : 'Emergency power'}</div>
            <h1>Space <span>Reactor</span></h1>
            <p>{home ? 'Welcome back. Bring all four systems online.' : 'Solve the puzzles. Restore power to the station.'}</p>
            {user && <button className="entry-key" onClick={() => emit('nav', {view:home ? 'menu' : 'home', unlock:true})}>
                {home ? 'Main menu' : 'Continue'} <span aria-hidden="true">&raquo;</span>
            </button>}
        </div>
    );
}
