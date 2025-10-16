const express = require('express');
const router = express.Router();
const { verifyAccessToken } = require('../middleware/authMiddleware');

router.get('/', verifyAccessToken, (req, res) => {
  res.json({ message: `Welcome User ${req.user.userId} to Dashboard` });
});

module.exports = router;
