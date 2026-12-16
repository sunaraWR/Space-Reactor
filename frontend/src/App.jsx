import { useState, useEffect, useRef } from 'react';
import AuthCard from './components/AuthCard';
import Home from './components/Home';
import MainMenu from './components/MainMenu';
import HowToPlay from './components/HowToPlay';
import Game from './components/Game';
import Highscores from './components/Highscores';
import Profile from './components/Profile';
import FloatingBoats from './components/FloatingBoats';
import bgImage from './assets/bg.png';
import logo from './assets/logo.png';
import { highscoresAPI, authAPI } from './services/api';
import { displayPicture, savedPicture } from './game/picture';
import { emit, on } from './game/events';

// Reliable direct MP3 link
const BGM_URL = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3';

function App() {
  const [view, setView] = useState('landing');
  const [difficulty, setDifficulty] = useState(null);
  const [user, setUser] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundVolume, setSoundVolume] = useState(0.7);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const audioRef = useRef(null);
  const viewRef = useRef('landing');
  const soundState = useRef({ enabled: true, volume: 0.7 });
  soundState.current = { enabled: soundEnabled, volume: soundVolume };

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

  // Load user session on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('harbour_release_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (userData, token) => {
    setUser(userData);
    localStorage.setItem('harbour_release_user', JSON.stringify(userData));
    localStorage.setItem('harbour_release_token', token);
    viewRef.current = 'home';
    setAudioUnlocked(true);
    setView('home');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('harbour_release_user');
    localStorage.removeItem('harbour_release_token');
    viewRef.current = 'landing';
    setAudioUnlocked(false);
    setView('landing');
  };

  const handleUpdateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('harbour_release_user', JSON.stringify(updatedUser));
  };

  const handleGameEnd = async (stats) => {
    if (user && stats?.won) {
      try {
        // Save highscore if it was a win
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
      }
    }
    viewRef.current = 'menu';
    setView('menu');
  };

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
  }, [user, difficulty]);

  return (
    <div className="relative h-screen w-screen overflow-hidden text-slate-200" onClick={() => { setAudioUnlocked(true); applyMusic(); }}>
      {/* Hidden Global Audio Element */}
      <audio key={BGM_URL} ref={audioRef} src={BGM_URL} loop preload="auto" />

      {/* Immersive Background Layers */}
      <div
        className="web-background"
        style={{ backgroundImage: `url(${bgImage})` }}
      />
      <div className="web-overlay" />
      {['landing', 'menu', 'instructions', 'highscores', 'profile'].includes(view) && <FloatingBoats />}

      {/* Top Bar - Persistent Gaming Style */}
      <nav className="absolute top-0 left-0 w-full h-16 bg-black/60 backdrop-blur-md border-b border-white/5 z-50 flex items-center justify-between px-8">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => user && emit('nav', { view: 'home' })}>
          <img src={logo} alt="Mini Logo" className="w-8 h-8" />
          <span className="text-sm font-black uppercase tracking-[0.2em] text-white">
            Harbor<span className="text-pink-300">Release</span>
          </span>
        </div>
        <div className="flex gap-6 items-center">
          {user && (
            <div className="flex items-center gap-4 bg-white/5 px-4 py-1.5 rounded-full border border-white/5">
              <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Audio Status</span>
              <span className={audioUnlocked ? "text-emerald-400 text-[10px]" : "text-rose-500 text-[10px]"}>
                {audioUnlocked ? "● SYNCED" : "○ OFFLINE"}
              </span>
            </div>
          )}
          {!user ? (
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Awaiting Identity...</span>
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

      <main key={view} className="screen-enter relative z-10 h-full w-full pt-16">
        {view === 'landing' && (
          <div className="h-[calc(100vh-64px)] w-full flex flex-col lg:flex-row items-center justify-center lg:justify-between px-8 lg:px-24 py-8 gap-12">
            <div className="flex-1 flex flex-col justify-center max-w-2xl">
              <div className="animate-fade-in">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 mb-6 backdrop-blur-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-400" />
                  <span className="text-pink-300 text-[10px] font-bold uppercase tracking-widest">System Online</span>
                </div>
                <h1 className="text-5xl lg:text-7xl font-black text-white tracking-tighter mb-4 lowercase">
                  Release <span className="text-pink-300">the boat</span>
                </h1>
                <p className="text-xl lg:text-2xl text-slate-400 font-medium mb-8 leading-snug">
                  A dock game on the Fish API. <br />
                  Build the code. Let the boat go.
                </p>

                {user && (
                  <button
                    onClick={() => emit('nav', { view: 'home', unlock: true })}
                    className="shine-button px-10 py-5 rounded-2xl text-sm font-black uppercase tracking-[0.2em]"
                  >
                    Continue Mission: {user.username}
                  </button>
                )}
              </div>
            </div>
            <div className="flex-shrink-0 w-full lg:w-auto flex items-center justify-center">
              {!user && <AuthCard />}
            </div>
          </div>
        )}

        {view === 'home' && (
          <Home name={user?.game_name || user?.username} />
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
