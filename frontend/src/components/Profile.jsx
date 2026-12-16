import StationPanel from './StationPanel';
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
        return 'Password must be at least 5 characters and use both letters and symbols. Example: reactor!';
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


    const [tab, setTab] = useState('Name');
    const busy = nameLoading || emailLoading || passwordLoading;
    return (
        <StationPanel title="Player " accent="Profile" caption="Engineer account">
            <div className="player-loadout">
                <section className="player-id">
                    <div className="portrait"><div>{showPicture ? <img src={avatar} alt="Player avatar" /> : avatar}</div></div>
                    <small>Engineer</small>
                    <h2>{user?.game_name || user?.username}</h2>
                    <dl>
                        <div><dt>Wins</dt><dd>{user?.missions_count || 0}</dd></div>
                        <div><dt>Avg. time</dt><dd>{user?.avg_time || '0:00'}</dd></div>
                    </dl>
                    <div className="avatar-actions">
                        <button onClick={randomizeAvatar}>Randomize</button>
                        <button onClick={() => pictureInput.current?.click()}>Upload avatar</button>
                    </div>
                    <input ref={pictureInput} type="file" hidden onChange={choosePicture}
                        accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif" />
                </section>
                <section className="player-edit">
                    <div className="station-switch">
                        {['Name','Email','Password'].map(item =>
                            <button key={item} aria-pressed={tab === item} disabled={busy}
                                onClick={() => { setTab(item); setSuccessMessage(''); setErrorMessage(''); }}>
                                {item}
                            </button>
                        )}
                    </div>
                    {tab === 'Name' && <form onSubmit={saveGameName}>
                        <label htmlFor="game-name">Game name</label>
                        <input id="game-name" value={gameName} onChange={e => setGameName(e.target.value)}
                            placeholder={user?.username} required />
                        <p>This name appears on the leaderboard.</p>
                        <button disabled={busy}>{nameLoading ? 'Saving...' : 'Save game name'}</button>
                    </form>}
                    {tab === 'Email' && <form onSubmit={saveEmail}>
                        <label htmlFor="player-email">Email address</label>
                        <input id="player-email" type="email" autoComplete="email" value={email}
                            onChange={e => setEmail(e.target.value)} required />
                        <button disabled={busy}>{emailLoading ? 'Saving...' : 'Save email'}</button>
                    </form>}
                    {tab === 'Password' && <form onSubmit={handlePasswordChange}>
                        <label htmlFor="current-password">Current password</label>
                        <input id="current-password" type="password" autoComplete="current-password" required
                            value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
                        <label htmlFor="new-password">New password</label>
                        <input id="new-password" type="password" autoComplete="new-password" required
                            value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                        <label htmlFor="confirm-password">Confirm new password</label>
                        <input id="confirm-password" type="password" autoComplete="new-password" required
                            value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} />
                        <p>Use at least five characters, including a letter and a symbol.</p>
                        <button disabled={busy}>{passwordLoading ? 'Saving...' : 'Change password'}</button>
                    </form>}
                    <div role="status" className={errorMessage ? 'mt-4 text-rose-300' : 'mt-4 text-emerald-300'}>
                        {errorMessage || successMessage}
                    </div>
                </section>
            </div>
        </StationPanel>
    );
}
