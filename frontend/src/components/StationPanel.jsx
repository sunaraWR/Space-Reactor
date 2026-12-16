import { emit } from '../game/events';
import './station.css';

export default function StationPanel({ title, accent, caption, children }) {
    return (
        <div className="station-page">
            <div className="station-wrap">
                <header>
                    <div>
                        <small>{caption}</small>
                        <h1>{title}<em>{accent}</em></h1>
                    </div>
                    <button className="station-back" onClick={() => emit('nav', {view:'menu'})}>
                        &larr; Main menu
                    </button>
                </header>
                <div className="station-panel">{children}</div>
            </div>
        </div>
    );
}
