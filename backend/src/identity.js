const jwt = require('jsonwebtoken');

function requireIdentity(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return res.status(401).json({ message: 'Sign in required' });
    try {
        req.identity = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'space_reactor' });
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Sign in required' });
    }
}

function samePlayer(req, res, next) {
    if (Number(req.identity.id) !== Number(req.params.id)) {
        return res.status(403).json({ message: 'That account is not yours' });
    }
    next();
}

module.exports = { requireIdentity, samePlayer };
