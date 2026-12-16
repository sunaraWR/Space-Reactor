import { useRef, useState } from 'react';
import { authAPI } from '../services/api';
import { clearPicture, displayPicture, keepPicture, savedPicture } from '../game/picture';
import { emit } from '../game/events';

function emailProblem(email) {
    if (!String(email).includes('@')) return 'Email must include @';
    return '';
}

function passwordProblem(password) {
    const hasLetter = /[A-Za-z]/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);
    if (password.length < 5 || !hasLetter || !hasSymbol) {
        return 'Password must be at least 5 characters and use both letters and symbols. Example: harbor!';
    }
    return '';
}

export default function Profile({ user }) {
    const [gameName, setGameName] = useState(user?.game_name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [avatar, setAvatar] = useState(displayPicture(user?.id, user?.avatar));
    const [successMessage, setSuccessMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [nameLoading, setNameLoading] = useState(false);
    const [emailLoading, setEmailLoading] = useState(false);

    // Password change state
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    const [passwordLoading, setPasswordLoading] = useState(false);
    const pictureInput = useRef(null);

    const saveGameName = async (e) => {
        e.preventDefault();
        setNameLoading(true);
        setSuccessMessage('');
        setErrorMessage('');
        const name = gameName.trim();
        if (!name) {
            setErrorMessage('Add a game name');
            setNameLoading(false);
            return;
        }
        try {
            await authAPI.updateProfile(user.id, { game_name: name });
            emit('session:update', { user: { ...user, game_name: name } });
            setSuccessMessage('Game name saved');
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (err) {
            setErrorMessage(err.response?.data?.message || 'Could not save the game name');
        } finally {
            setNameLoading(false);
        }
    };

    const saveEmail = async (e) => {
        e.preventDefault();
        setEmailLoading(true);
        setSuccessMessage('');
        setErrorMessage('');
        const problem = emailProblem(email);
        if (problem) {
            setErrorMessage(problem);
            setEmailLoading(false);
            return;
        }
        try {
            await authAPI.updateProfile(user.id, { email: email.trim() });
            emit('session:update', { user: { ...user, email: email.trim() } });
            setSuccessMessage('Email saved');
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (err) {
            setErrorMessage(err.response?.data?.message || 'Could not save the email');
        } finally {
            setEmailLoading(false);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        setSuccessMessage('');
        setErrorMessage('');

        if (newPassword !== confirmNewPassword) {
            setErrorMessage('New passwords do not match');
            return;
        }
        const problem = passwordProblem(newPassword);
        if (problem) {
            setErrorMessage(problem);
            return;
        }

        setPasswordLoading(true);
        try {
            await authAPI.changePassword(user.id, currentPassword, newPassword);
            setSuccessMessage('Password updated');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmNewPassword('');
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (err) {
            setErrorMessage(err.response?.data?.message || 'Unauthorized: Security update failed');
        } finally {
            setPasswordLoading(false);
        }
    };

    const saveAvatar = async (next) => {
        setAvatar(next);
        setSuccessMessage('');
        setErrorMessage('');
        try {
            const res = await authAPI.updateProfile(user.id, { avatar: next });
            const saved = res.data.avatar || next;
            setAvatar(savedPicture(user.id) || saved);
            emit('session:update', { user: { ...user, avatar: saved } });
            setSuccessMessage('Picture saved');
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (err) {
            setErrorMessage(err.response?.data?.message || 'Could not save the picture');
        }
    };

    const randomizeAvatar = () => {
        clearPicture(user.id);
        const seed = Math.random().toString(36).slice(2);
        saveAvatar(`https://robohash.org/${seed}?set=set1&size=200x200`);
    };

    const keepOwnPicture = (dataUrl) => {
        keepPicture(user.id, dataUrl);
        setAvatar(dataUrl);
        setSuccessMessage('Picture saved');
        setErrorMessage('');
        emit('session:update', { user: { ...user } });
        setTimeout(() => setSuccessMessage(''), 3000);
    };

    const choosePicture = (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            setErrorMessage('Choose a picture file');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const limit = 256;
                const scale = Math.min(limit / img.width, limit / img.height, 1);
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                keepOwnPicture(canvas.toDataURL('image/jpeg', 0.85));
            };
            img.onerror = () => setErrorMessage('Choose a picture file');
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    };

    const showPicture = avatar.startsWith('http') || avatar.startsWith('data:');

    return (
        <div className="flex flex-col h-full w-full animate-fade-in p-8 space-y-8 overflow-y-auto hide-scrollbar">
            {/* Header */}
            <div className="text-center space-y-2">
                <h1 className="text-5xl font-black text-white game-title">Player Profile</h1>
            </div>

            <div className="max-w-2xl mx-auto w-full space-y-8 pb-12">
                {/* Main Identity Card */}
                <div className="clean-card space-y-8 bg-pink-500/5 p-10 border-pink-500/20">
                    <div className="flex items-stretch gap-4">
                        <div className="relative shrink-0 self-center">
                            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-[2rem] border-2 border-pink-500/40 bg-pink-500/20 shadow-2xl">
                                {showPicture ? (
                                    <img src={avatar} alt="avatar" className="h-full w-full object-cover" />
                                ) : (
                                    <span className="text-6xl">{avatar}</span>
                                )}
                            </div>
                            <div className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-full border-4 border-slate-950 bg-emerald-500 text-xs shadow-lg">
                                ✓
                            </div>
                        </div>

                        <div className="grid min-w-0 flex-1 grid-cols-3 gap-3">
                            <div className="flex flex-col items-center justify-center rounded-xl border border-white/5 bg-black/40 px-3 py-4 text-center">
                                <span className="text-xs font-semibold normal-case tracking-normal text-pink-200">Game Name</span>
                                <span className="mt-1 text-xl font-black text-white">{user?.game_name || 'Not set'}</span>
                            </div>
                            <div className="flex flex-col items-center justify-center rounded-xl border border-white/5 bg-black/40 px-3 py-4 text-center">
                                <span className="text-xs font-semibold normal-case tracking-normal text-pink-200">Successful missions</span>
                                <span className="mt-1 text-xl font-black text-white">{user?.missions_count || 0}</span>
                            </div>
                            <div className="flex flex-col items-center justify-center rounded-xl border border-white/5 bg-black/40 px-3 py-4 text-center">
                                <span className="text-xs font-semibold normal-case tracking-normal text-pink-200">Average best time</span>
                                <span className="mt-1 text-xl font-black text-white">{user?.avg_time || '0:00'}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-start gap-3">
                        <button
                            type="button"
                            onClick={randomizeAvatar}
                            className="shine-button rounded-xl px-5 py-3 text-[10px] font-black uppercase tracking-widest"
                        >
                            Randomize profile
                        </button>
                        <button
                            type="button"
                            onClick={() => pictureInput.current?.click()}
                            className="rounded-xl border border-white/15 bg-black/40 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-white"
                        >
                            Choose a custom profile <span className="text-[8px] font-medium normal-case tracking-normal">(jpg, png, webp, avif)</span>
                        </button>
                    </div>
                    <input
                        ref={pictureInput}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif"
                        className="hidden"
                        onChange={choosePicture}
                    />
                </div>

                {/* Global Status Banner */}
                {(successMessage || errorMessage) && (
                    <div className={`p-4 rounded-xl text-center text-[10px] font-black uppercase tracking-widest animate-bounce-short border ${successMessage ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                        {successMessage || errorMessage}
                    </div>
                )}

                <form onSubmit={saveGameName} className="clean-card p-8 space-y-6 shadow-2xl">
                    <div className="flex items-center gap-3 border-b border-white/5 pb-4">
                        <div className="w-2 h-2 rounded-full bg-pink-400" />
                        <h3 className="text-xs font-black normal-case tracking-normal text-white">Game Name</h3>
                    </div>
                    <p className="text-sm text-slate-400">This name is the one saved on the leaderboard.</p>
                    <input
                        type="text"
                        value={gameName}
                        onChange={(e) => setGameName(e.target.value)}
                        placeholder="Add a game name"
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-4 px-6 font-bold text-white focus:outline-none focus:border-pink-500 transition-all text-sm"
                        required
                    />
                    <button
                        type="submit"
                        disabled={nameLoading}
                        className="shine-button w-full py-4 rounded-xl text-[11px] font-black uppercase tracking-[0.3em] shadow-xl disabled:opacity-50"
                    >
                        {nameLoading ? 'Saving...' : 'Save game name'}
                    </button>
                </form>

                <form onSubmit={saveEmail} className="clean-card p-8 space-y-6 shadow-2xl">
                    <div className="flex items-center gap-3 border-b border-white/5 pb-4">
                        <div className="w-2 h-2 rounded-full bg-pink-400" />
                        <h3 className="text-xs font-black uppercase tracking-widest text-white">Email</h3>
                    </div>
                    <input
                        type="text"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@harbor.hq"
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-4 px-6 font-bold text-white focus:outline-none focus:border-pink-500 transition-all text-sm"
                        required
                    />
                    <p className="text-sm text-slate-400">The address must include @.</p>
                    <button
                        type="submit"
                        disabled={emailLoading}
                        className="shine-button w-full py-4 rounded-xl text-[11px] font-black uppercase tracking-[0.3em] shadow-xl disabled:opacity-50"
                    >
                        {emailLoading ? 'Saving...' : 'Save email'}
                    </button>
                </form>

                <form onSubmit={handlePasswordChange} className="clean-card p-8 space-y-6 shadow-2xl bg-rose-500/[0.02] border-rose-500/10">
                    <div className="flex items-center gap-3 border-b border-rose-500/10 pb-4 mb-2">
                        <div className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]" />
                        <h3 className="text-xs font-black uppercase tracking-widest text-white">Password</h3>
                    </div>
                    <p className="text-sm text-slate-400">At least 5 characters, with a letter and a symbol. Example: harbor!</p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-3">
                            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500">Current password</label>
                            <input
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-black/40 border border-white/5 rounded-xl py-3.5 px-6 font-bold text-white focus:outline-none focus:border-rose-500 transition-all text-sm"
                                required
                            />
                        </div>
                        <div className="space-y-3">
                            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500">New password</label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-black/40 border border-white/5 rounded-xl py-3.5 px-6 font-bold text-white focus:outline-none focus:border-rose-500 transition-all text-sm"
                                required
                            />
                        </div>
                        <div className="space-y-3">
                            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500">Confirm new password</label>
                            <input
                                type="password"
                                value={confirmNewPassword}
                                onChange={(e) => setConfirmNewPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-black/40 border border-white/5 rounded-xl py-3.5 px-6 font-bold text-white focus:outline-none focus:border-rose-500 transition-all text-sm"
                                required
                            />
                        </div>
                    </div>

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={passwordLoading}
                            className="w-full py-4 rounded-xl text-[11px] font-black uppercase tracking-[0.3em] bg-rose-500/20 text-rose-400 border border-rose-500/30 hover:bg-rose-500/30 hover:text-white transition-all disabled:opacity-50 active:scale-95"
                        >
                            {passwordLoading ? 'Saving...' : 'Change password'}
                        </button>
                    </div>
                </form>

                {/* Navigation */}
                <div className="flex justify-center pt-4">
                    <button
                        type="button"
                        onClick={() => emit('nav', { view: 'menu' })}
                        className="flex items-center gap-3 px-10 py-4 rounded-2xl bg-black/40 backdrop-blur-md border border-white/10 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-white hover:bg-black/60 transition-all"
                    >
                        Return to Menu
                    </button>
                </div>
            </div>
        </div>
    );
}
