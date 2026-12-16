const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { requireIdentity, samePlayer } = require('../identity');

const DEFAULT_PICTURE = 'https://robohash.org/space-reactor?set=set1&size=200x200';

function pictureAddress(stored) {
    const value = String(stored || '');
    if (value.includes('dicebear.com')) return DEFAULT_PICTURE;
    if (value.startsWith('https://') || value.startsWith('http://')) return value;
    return DEFAULT_PICTURE;
}

function accountProblem({ email, password }) {
    if (email !== undefined && !String(email).includes('@')) {
        return 'Email must include @';
    }
    if (password !== undefined) {
        const value = String(password);
        const hasLetter = /[A-Za-z]/.test(value);
        const hasSymbol = /[^A-Za-z0-9]/.test(value);
        if (value.length < 5 || !hasLetter || !hasSymbol) {
            return 'Password must be at least 5 characters and use both letters and symbols. Example: harbor!';
        }
    }
    return null;
}

// Register
router.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    const problem = accountProblem({ email, password });
    if (problem) return res.status(400).json({ message: problem });
    try {
        const [existing] = await db.query('SELECT * FROM users WHERE username = ? OR email = ?', [username, email]);
        if (existing.length > 0) {
            return res.status(400).json({ message: 'Username or Email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const avatar = DEFAULT_PICTURE;

        await db.query('INSERT INTO users (username, email, password, avatar, game_name) VALUES (?, ?, ?, ?, ?)', [username, email, hashedPassword, avatar, username]);

        res.status(201).json({ message: 'User registered successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (users.length === 0) return res.status(400).json({ message: 'User not found' });

        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h', issuer: 'space_reactor' });
        res.json({ token, user: { id: user.id, username: user.username, email: user.email, game_name: user.game_name || user.username, avatar: pictureAddress(user.avatar), missions_count: user.missions_count, avg_time: user.avg_time } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get Profile
router.get('/profile/:id', async (req, res) => {
    try {
        const [users] = await db.query('SELECT id, username, email, game_name, avatar, missions_count, avg_time FROM users WHERE id = ?', [req.params.id]);
        if (users.length === 0) return res.status(404).json({ message: 'User not found' });
        const profile = users[0];
        profile.avatar = pictureAddress(profile.avatar);
        res.json(profile);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update Profile
router.put('/profile/:id', requireIdentity, samePlayer, async (req, res) => {
    const { email, avatar, game_name: gameName } = req.body;
    const problem = accountProblem({ email });
    if (problem) return res.status(400).json({ message: problem });
    const fields = [];
    const params = [];
    if (gameName !== undefined) {
        const name = String(gameName).trim();
        if (!name) return res.status(400).json({ message: 'Add a game name' });
        fields.push('game_name = ?');
        params.push(name);
    }
    if (email !== undefined) {
        fields.push('email = ?');
        params.push(String(email).trim());
    }
    let storedAvatar;
    if (avatar !== undefined) {
        storedAvatar = String(avatar);
        const isWebAddress = storedAvatar.startsWith('https://') || storedAvatar.startsWith('http://');
        if (!isWebAddress || storedAvatar.length > 255) {
            return res.status(400).json({ message: 'That picture stays in this browser' });
        }
        fields.push('avatar = ?');
        params.push(storedAvatar);
    }
    if (fields.length === 0) return res.status(400).json({ message: 'Nothing to update' });
    params.push(req.params.id);
    try {
        await db.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
        res.json({ message: 'Profile updated', avatar: pictureAddress(storedAvatar) });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'That email is already used' });
        res.status(500).json({ error: err.message });
    }
});

// Change Password
router.put('/profile/:id/password', requireIdentity, samePlayer, async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const problem = accountProblem({ password: newPassword });
    if (problem) return res.status(400).json({ message: problem });
    try {
        const [users] = await db.query('SELECT password FROM users WHERE id = ?', [req.params.id]);
        if (users.length === 0) return res.status(404).json({ message: 'User not found' });

        const isMatch = await bcrypt.compare(currentPassword, users[0].password);
        if (!isMatch) return res.status(400).json({ message: 'Incorrect current password' });

        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        await db.query('UPDATE users SET password = ? WHERE id = ?', [hashedNewPassword, req.params.id]);

        res.json({ message: 'Password updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update Stats (Missions and Avg Time)
router.put('/profile/:id/stats', requireIdentity, samePlayer, async (req, res) => {
    const { timeTaken } = req.body; // in seconds
    try {
        const [users] = await db.query('SELECT missions_count, total_time_seconds FROM users WHERE id = ?', [req.params.id]);
        if (users.length === 0) return res.status(404).json({ message: 'User not found' });

        const userData = users[0];
        const newMissionsCount = (userData.missions_count || 0) + 1;
        const newTotalTimeSeconds = (userData.total_time_seconds || 0) + parseInt(timeTaken);
        const avgSeconds = Math.round(newTotalTimeSeconds / newMissionsCount);

        const minutes = Math.floor(avgSeconds / 60);
        const seconds = avgSeconds % 60;
        const newAvgTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        await db.query('UPDATE users SET missions_count = ?, total_time_seconds = ?, avg_time = ? WHERE id = ?',
            [newMissionsCount, newTotalTimeSeconds, newAvgTime, req.params.id]);

        res.json({
            missions_count: newMissionsCount,
            avg_time: newAvgTime,
            total_time_seconds: newTotalTimeSeconds
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
