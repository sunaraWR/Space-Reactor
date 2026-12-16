import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import HowToPlay from './components/HowToPlay';
import Game from './components/Game';
import Reactor from './components/Reactor';
import { on } from './game/events';
import './index.css';

const params = new URLSearchParams(location.search);
on('game:end', () => location.reload());
on('nav', ({view}) => {
  location.href = view === 'menu' ? './' : params.has('advanced') ? '?advanced' : '?beginner';
});

function Preview({ sound }) {
  const [online, setOnline] = useState(false);
  return <div className="grid h-full grid-rows-[1fr_auto] place-items-center pb-6">
    <Reactor playable power={online ? 1 : .75} volume={sound ? .7 : 0} />
    <button className="shine-button rounded-xl px-8 py-3" onClick={() => setOnline(!online)}>
      {online ? 'Reset reactor' : 'Power up reactor'}
    </button>
  </div>;
}

export default function Demo() {
  const [sound, setSound] = useState(true);
  return <div className="flex h-dvh flex-col text-slate-100">
    <nav className="flex flex-wrap justify-center gap-4 p-3 text-sm text-cyan-200">
      <a href="./">Home</a>
      <a href="?beginner">Beginner</a>
      <a href="?advanced">Advanced</a>
      <a href={params.has('advanced') ? '?guide&advanced' : '?guide'}>How to play</a>
      <a href="?finale">Finale</a>
      <label><input type="checkbox" checked={sound} onChange={event => setSound(event.target.checked)} /> Sound</label>
    </nav>
    <div className="min-h-0 flex-1">
      {params.has('guide') ? <HowToPlay mode={params.has('advanced') ? 'advanced' : 'beginner'} /> :
        params.has('finale') ? <Preview sound={sound} /> :
        <Game difficulty={params.has('advanced') ? 'advanced' : 'beginner'} soundEnabled={sound} />}
    </div>
  </div>;
}

createRoot(document.getElementById('root')).render(<Demo />);
