const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const db = require('./db');
const userRoutes = require('./routes/userRoutes');
const highscoreRoutes = require('./routes/highscoreRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Main Routes
app.use('/api/users', userRoutes);
app.use('/api/highscores', highscoreRoutes);

app.get('/', (req, res) => {
    res.send('Harbor Release API is running');
});

// Initialize Database Tables
const initDB = async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(255) UNIQUE NOT NULL,
                email VARCHAR(255) UNIQUE,
                password VARCHAR(255) NOT NULL,
                avatar VARCHAR(255) DEFAULT 'https://robohash.org/harbour-release?set=set1&size=200x200',
                missions_count INT DEFAULT 0,
                avg_time VARCHAR(20) DEFAULT '0:00',
                total_time_seconds INT DEFAULT 0
            )
        `);
        // Migration: Add columns if they don't exist
        try {
            await db.query('ALTER TABLE users ADD COLUMN email VARCHAR(255) UNIQUE AFTER username');
        } catch (e) { }
        try {
            await db.query('ALTER TABLE users ADD COLUMN total_time_seconds INT DEFAULT 0 AFTER avg_time');
        } catch (e) { }
        try {
            await db.query('ALTER TABLE users ADD COLUMN game_name VARCHAR(255) NULL AFTER email');
        } catch (e) { }
        await db.query(`
            CREATE TABLE IF NOT EXISTS highscores (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(255) NOT NULL,
                level INT NOT NULL,
                total_time INT NOT NULL,
                difficulty VARCHAR(20) DEFAULT 'medium',
                date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        // Migration: Add difficulty to highscores if it doesn't exist
        try {
            await db.query('ALTER TABLE highscores ADD COLUMN difficulty VARCHAR(20) DEFAULT "medium" AFTER total_time');
        } catch (e) {
            // Column likely already exists
        }
        try {
            await db.query('ALTER TABLE highscores ADD COLUMN dock_code VARCHAR(20) DEFAULT "" AFTER difficulty');
        } catch (e) {
            // Column likely already exists
        }
        console.log('Database tables initialized');
    } catch (err) {
        console.error('Database initialization error:', err.message);
    }
};

initDB();

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
