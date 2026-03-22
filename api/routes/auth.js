const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect, ownerOnly } = require('../middleware/auth');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// GET /api/auth/accounts — list all accounts for login screen (no PIN)
router.get('/accounts', async (req, res) => {
  try {
    const users = await User.find({ isActive: true })
      .select('name role cafeId emoji')
      .populate('cafeId', 'name emoji');
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { userId, pin } = req.body;
    if (!userId || !pin) {
      return res.status(400).json({ success: false, message: 'userId and pin required' });
    }

    const user = await User.findById(userId);
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Account not found' });
    }

    // 600ms delay to match original UX
    await new Promise(r => setTimeout(r, 600));

    const match = await user.comparePin(String(pin));
    if (!match) {
      return res.status(401).json({ success: false, message: 'Incorrect PIN' });
    }

    const token = signToken(user._id);
    res.json({
      success: true,
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/auth/change-pin — owner changes ANY user's PIN
router.put('/change-pin', protect, ownerOnly, async (req, res) => {
  try {
    const { targetUserId, newPin, currentPin } = req.body;

    if (!newPin || String(newPin).length !== 4 || !/^\d{4}$/.test(String(newPin))) {
      return res.status(400).json({ success: false, message: 'PIN must be exactly 4 digits' });
    }

    // Verify owner's own current PIN first
    const owner = await User.findById(req.user._id);
    const valid = await owner.comparePin(String(currentPin));
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Current PIN incorrect' });
    }

    const target = await User.findById(targetUserId || req.user._id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    target.pin = String(newPin);
    await target.save();

    res.json({ success: true, message: 'PIN changed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => {
  res.json({ success: true, user: req.user });
});

module.exports = router;
