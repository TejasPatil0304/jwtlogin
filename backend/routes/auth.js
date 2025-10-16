const express = require('express');
const router = express.Router();
const pool = require('../db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');

router.use(cookieParser());
let refreshTokens = [];
let loginTimestamps = {};

// ------------------------- REGISTER -------------------------
router.post('/register', async (req, res) => {
  const { email, password } = req.body;
  try {
    const userExist = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
    if (userExist.rows.length > 0) return res.status(400).json({ error: 'User already exists' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await pool.query('INSERT INTO users (email, password) VALUES ($1, $2)', [email, hashedPassword]);
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ------------------------- LOGIN -------------------------
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
    if (user.rows.length === 0) return res.status(400).json({ error: 'User not found' });

    const valid = await bcrypt.compare(password, user.rows[0].password);
    if (!valid) return res.status(400).json({ error: 'Invalid password' });

    const userId = user.rows[0].id;

    // Store login time
    loginTimestamps[userId] = Date.now();

    const accessToken = jwt.sign({ userId, loginTime: loginTimestamps[userId] }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1m' });
    const refreshToken = jwt.sign({ userId, loginTime: loginTimestamps[userId] }, process.env.REFRESH_TOKEN_SECRET, { expiresIn: '3m' });
    refreshTokens.push(refreshToken);

    res.cookie('refreshToken', refreshToken, { 
      httpOnly: true, 
      maxAge: 3 * 60 * 1000,
      sameSite: 'lax',
      secure: false 
    });

    res.json({ 
      accessToken,
      expiresIn: 60 * 1000,
      loginTime: loginTimestamps[userId]
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ------------------------- REFRESH TOKEN -------------------------
router.post('/refresh', (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) return res.status(401).json({ error: 'No refresh token' });
  if (!refreshTokens.includes(token)) return res.status(403).json({ error: 'Invalid refresh token' });

  jwt.verify(token, process.env.REFRESH_TOKEN_SECRET, (err, user) => {
    if (err) {
      refreshTokens = refreshTokens.filter(t => t !== token);
      res.clearCookie('refreshToken');
      return res.status(403).json({ error: 'Refresh token expired' });
    }

    const currentTime = Date.now();
    const timeSinceLogin = currentTime - user.loginTime;
    const threeMinutes = 3 * 60 * 1000;

    if (timeSinceLogin >= threeMinutes) {
      refreshTokens = refreshTokens.filter(t => t !== token);
      res.clearCookie('refreshToken');
      return res.status(403).json({ error: 'Session expired. Please login again.' });
    }

    const newAccessToken = jwt.sign({ userId: user.userId, loginTime: user.loginTime }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1m' });
    const newRefreshToken = jwt.sign({ userId: user.userId, loginTime: user.loginTime }, process.env.REFRESH_TOKEN_SECRET, { expiresIn: '3m' });

    refreshTokens = refreshTokens.filter(t => t !== token);
    refreshTokens.push(newRefreshToken);

    res.cookie('refreshToken', newRefreshToken, { 
      httpOnly: true, 
      maxAge: 3 * 60 * 1000,
      sameSite: 'lax',
      secure: false 
    });

    res.json({ 
      accessToken: newAccessToken,
      expiresIn: 60 * 1000,
      timeRemaining: threeMinutes - timeSinceLogin
    });
  });
});

// ------------------------- LOGOUT -------------------------
router.post('/logout', (req, res) => {
  const token = req.cookies.refreshToken;
  refreshTokens = refreshTokens.filter(t => t !== token);
  res.clearCookie('refreshToken');
  res.json({ message: 'Logged out' });
});

// ------------------------- PROTECTED ROUTE -------------------------
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const currentTime = Date.now();
    const timeSinceLogin = currentTime - req.user.loginTime;
    const threeMinutes = 3 * 60 * 1000;

    if (timeSinceLogin >= threeMinutes) {
      return res.status(403).json({ error: 'Session expired' });
    }

    const userData = await pool.query(
      'SELECT id, email, created_at FROM users WHERE id = $1', 
      [req.user.userId]
    );

    if (userData.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userData.rows[0];

    res.json({ 
      success: true,
      user: {
        id: user.id,
        email: user.email,
        joined: user.created_at
      },
      message: `स्वागत आहे, ${user.email}!`,
      timestamp: new Date().toISOString(),
      timeRemaining: threeMinutes - timeSinceLogin
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Middleware to verify access token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired access token' });
    }
    req.user = user;
    next();
  });
}

// ✅ CORRECT EXPORTS - router as default, authenticateToken as named export
module.exports = router;
module.exports.authenticateToken = authenticateToken;