const express = require('express');
const router = express.Router();
const axios = require('axios');
const { authenticateToken } = require('./auth'); // ✅ Correct import

// ------------------------- GET BANNERS FROM EXTERNAL API -------------------------
router.get('/', authenticateToken, async (req, res) => {
  try {
    // Check if 3 minutes passed since login
    const currentTime = Date.now();
    const timeSinceLogin = currentTime - req.user.loginTime;
    const threeMinutes = 3 * 60 * 1000;

    if (timeSinceLogin >= threeMinutes) {
      return res.status(403).json({ error: 'Session expired' });
    }

    // Fetch banners from external API
    const response = await axios.get('https://apikm.kwskit.com/api/banners');
    
    // Send the data to frontend
    res.json({
      success: true,
      message: 'Banners fetched successfully',
      data: response.data
    });

  } catch (error) {
    console.error('Banners API error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch banners from external API' 
    });
  }
});

module.exports = router;