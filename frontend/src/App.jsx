import MissionIntro from './components/MissionIntro';
import { useState, useEffect, useRef, useCallback } from 'react';
import AuthCard from './components/AuthCard';
import Home from './components/Home';
import MainMenu from './components/MainMenu';
import HowToPlay from './components/HowToPlay';
import Game from './components/Game';
import Highscores from './components/Highscores';
import Profile from './components/Profile';
import Reactor from './components/Reactor';
import { highscoresAPI, authAPI } from './services/api';
import { displayPicture, savedPicture } from './game/picture';
import { emit, on } from './game/events';

const BGM_URL = './sounds/fictionvfxstudio-heroic-the-entry-of-actor-bgm-199887.mp3';

function App() {
  const [view, setView] = useState('landing');
  const [difficulty, setDifficulty] = useState(null);
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('space_reactor_user') || 'null'));
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundVolume, setSoundVolume] = useState(0.7);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const audioRef = useRef(null);
  const viewRef = useRef('landing');
  const soundState = useRef({ enabled: true, volume: 0.7 });
  useEffect(() => {
    soundState.current = { enabled: soundEnabled, volume: soundVolume };
  }, [soundEnabled, soundVolume]);

  const applyMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const { enabled, volume } = soundState.current;
    audio.volume = Math.min(0.45, volume * 0.35);
    const shouldPlay = enabled && viewRef.current !== 'landing' && viewRef.current !== 'game';
    if (shouldPlay) audio.play().catch(() => {});
    else audio.pause();
  };

  // Keep the track in step when the screen changes without a new click, such as a timeout.
  useEffect(() => {
    viewRef.current = view;
    applyMusic();
  }, [view, soundEnabled, soundVolume, audioUnlocked]);

  const handleLogin = (userData, token) => {
    setUser(userData);
    localStorage.setItem('space_reactor_user', JSON.stringify(userData));
    localStorage.setItem('space_reactor_token', token);
    viewRef.current = 'home';
    setAudioUnlocked(true);
    setView('home');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('space_reactor_user');
    localStorage.removeItem('space_reactor_token');
    viewRef.current = 'landing';
    setAudioUnlocked(false);
    setView('landing');
  };

  const handleUpdateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('space_reactor_user', JSON.stringify(updatedUser));
  };

  const savingScore = useRef(false);
  const handleGameEnd = useCallback(async (stats) => {
    if (savingScore.current) return;
    if (user && stats?.won) {
      try {
        savingScore.current = true;
        await highscoresAPI.save({
          username: user.game_name || user.username,
          level: stats.level,
          total_time: stats.totalTime,
          difficulty: difficulty,
          dock_code: String(stats.dockCode || '').length === 4 ? String(stats.dockCode) : ''
        });

        // Update user stats (missions and avg time)
        const response = await authAPI.updateStats(user.id, stats.totalTime);
        const updatedUser = {
          ...user,
          missions_count: response.data.missions_count,
          avg_time: response.data.avg_time
        };
        handleUpdateUser(updatedUser);

      } catch (err) {
        console.error('Failed to update stats or highscore:', err);
      } finally {
        savingScore.current = false;
      }
    }
    viewRef.current = 'menu';
    setView('menu');
  }, [user, difficulty]);

  useEffect(() => {
    const stops = [
      on('nav', ({ view: next, unlock }) => {
        viewRef.current = next;
        if (unlock) setAudioUnlocked(true);
        setView(next);
      }),
      on('session:login', ({ user: userData, token }) => handleLogin(userData, token)),
      on('session:logout', handleLogout),
      on('session:update', ({ user: updatedUser }) => handleUpdateUser(updatedUser)),
      on('game:end', handleGameEnd),
      on('settings:difficulty', ({ difficulty: next }) => setDifficulty(next)),
      on('settings:sound', (patch) => {
        if (typeof patch.enabled === 'boolean') {
          soundState.current.enabled = patch.enabled;
          setSoundEnabled(patch.enabled);
        }
        if (typeof patch.volume === 'number') {
          soundState.current.volume = patch.volume;
          setSoundVolume(patch.volume);
        }
      }),
    ];
    return () => stops.forEach((stop) => stop());
  }, [handleGameEnd]);

  const audible = soundEnabled && soundVolume > 0;
  return (
    <div className="relative h-screen w-screen overflow-hidden text-slate-200" onClick={() => { setAudioUnlocked(true); applyMusic(); }}>
      {/* Hidden Global Audio Element */}
      <audio key={BGM_URL} ref={audioRef} src={BGM_URL} loop preload="none" />

      <nav className="absolute top-0 left-0 w-full h-16 bg-black/60 backdrop-blur-md border-b border-white/5 z-50 flex items-center justify-between px-3 md:px-8">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => user && emit('nav', { view: 'home' })}>
          <span className="text-sm font-black uppercase tracking-[0.2em] text-white">
            Space <span className="text-pink-300">Reactor</span>
          </span>
        </div>
        <div className="flex gap-2 md:gap-6 items-center">
          {user && (
            <button
              type="button"
              aria-label={audible ? 'Mute sound' : 'Enable sound'}
              title={audible ? 'Mute sound' : 'Enable sound'}
              onClick={() => emit('settings:sound', { enabled: !audible, volume: soundVolume || .7 })}
              className="sound-key"
            >
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M3 9.5Q3 8 4.5 8H7l4.6-3.6Q13 3.5 13 5v14q0 1.5-1.4.6L7 16H4.5Q3 16 3 14.5Z" fill="currentColor"/>
                <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d={audible ? 'M16 9q3 3 0 6' : 'M16 9.5l5 5m0-5-5 5'}/>
                  {audible && soundVolume > .5 && <path d="M18.7 6q5.6 6 0 12"/>}
                </g>
              </svg>
            </button>
          )}
          {!user ? (
            <span className="text-xs text-slate-400">Guest</span>
          ) : (
            <div className="flex items-center gap-4">
              <div
                onClick={() => emit('nav', { view: 'profile' })}
                className="w-8 h-8 rounded-full bg-pink-500/20 border border-pink-500/40 flex items-center justify-center cursor-pointer hover:bg-pink-500/40 transition-all hover:scale-110 active:scale-95 group overflow-hidden"
                title="View Profile"
              >
                {(displayPicture(user.id, user.avatar)).startsWith('http') || (savedPicture(user.id) || '').startsWith('data:') ? (
                  <img src={displayPicture(user.id, user.avatar)} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs font-bold text-pink-300 group-hover:text-white transition-colors">
                    {user.avatar || 'CR'}
                  </span>
                )}
              </div>
              <button
                onClick={() => emit('session:logout')}
                className="text-[10px] font-bold text-slate-400 hover:text-white transition-colors uppercase tracking-widest"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </nav>

      {['menu','highscores','profile'].includes(view) && (
        <div className="station-sky" aria-hidden="true">
          <Reactor ambient travel={view === 'menu'} power={view === 'highscores' ? .55 : .22} />
        </div>
      )}
      <main key={view} className="screen-enter relative z-10 h-full w-full pt-16">
        {view === 'landing' && (
          <div className="launch">
            <MissionIntro user={user} />
            <Reactor /><div className="w-full flex items-center justify-center">
              {!user && <AuthCard />}
            </div>
          </div>
        )}

        {view === 'home' && (
          <Home user={user} />
        )}

        {view === 'menu' && (
          <MainMenu
            difficulty={difficulty}
            username={user?.username}
            soundOn={soundEnabled}
            soundVolume={soundVolume}
          />
        )}

        {view === 'instructions' && (
          <HowToPlay mode={difficulty} />
        )}

        {view === 'game' && (
          <Game
            difficulty={difficulty}
            soundEnabled={soundEnabled}
            soundVolume={soundVolume}
          />
        )}

        {view === 'highscores' && (
          <Highscores user={user} />
        )}

        {view === 'profile' && (
          <Profile user={user} />
        )}
      </main>
    </div>
  );
}

export default App;
