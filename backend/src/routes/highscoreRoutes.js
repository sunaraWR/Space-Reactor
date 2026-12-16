const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireIdentity } = require('../identity');

// Get Top 10 Highscores (with optional difficulty filter)
router.get('/', async (req, res) => {
    const { difficulty } = req.query;
    try {
        const params = [];
        let modeFilter = '';
        if (difficulty && difficulty !== 'all') {
            modeFilter = 'WHERE difficulty = ?';
            params.push(difficulty, difficulty);
        }

        const query = `
            SELECT h.username, h.level, h.total_time, h.difficulty, h.dock_code, h.date,
                (SELECT cracked.dock_code
                 FROM highscores AS cracked
                 WHERE cracked.username = h.username
                 AND cracked.difficulty = h.difficulty
                 AND CHAR_LENGTH(cracked.dock_code) = 4
                 ORDER BY cracked.date DESC, cracked.id DESC LIMIT 1) AS latest_code
            FROM highscores h
            INNER JOIN (
                SELECT username, difficulty, MIN(total_time) AS best_time
                FROM highscores
                ${modeFilter}
                GROUP BY username, difficulty
            ) best
              ON best.username = h.username
             AND best.difficulty = h.difficulty
             AND best.best_time = h.total_time
            WHERE h.id = (
                SELECT MIN(tie.id)
                FROM highscores tie
                WHERE tie.username = h.username
                  AND tie.difficulty = h.difficulty
                  AND tie.total_time = h.total_time
            )
            ${difficulty && difficulty !== 'all' ? 'AND h.difficulty = ?' : ''}
            ORDER BY h.total_time ASC
            LIMIT 10
        `;

        const [scores] = await db.query(query, params);
        res.json(scores);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/codes', async (req, res) => {
    const { username, difficulty } = req.query;
    if (typeof username !== 'string' || !username || typeof difficulty !== 'string' || !difficulty) {
        return res.status(400).json({ message: 'Player and mode required' });
    }
    try {
        const [codes] = await db.query(
            'SELECT id, dock_code AS code, date FROM highscores ' +
            'WHERE username = ? AND difficulty = ? AND CHAR_LENGTH(dock_code) = 4 ' +
            'ORDER BY date DESC, id DESC', [username, difficulty]);
        res.json(codes);
    } catch {
        res.status(500).json({ message: 'Could not load reactor codes' });
    }
});

// Save Highscore
router.post('/', requireIdentity, async (req, res) => {
    const { level, total_time, difficulty, dock_code } = req.body;
    try {
        const [players] = await db.query('SELECT username, game_name FROM users WHERE id = ?', [req.identity.id]);
        if (players.length === 0) return res.status(401).json({ message: 'Sign in required' });
        const username = players[0].game_name || players[0].username;
        await db.query('INSERT INTO highscores (username, level, total_time, difficulty, dock_code) VALUES (?, ?, ?, ?, ?)', [username, level, total_time, difficulty || 'beginner', String(dock_code || '')]);

        res.status(201).json({ message: 'Highscore saved successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
