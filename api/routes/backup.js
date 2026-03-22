const express = require('express');
const router = express.Router();
const Cafe = require('../models/Cafe');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const User = require('../models/User');
const { protect, ownerOnly } = require('../middleware/auth');

// GET /api/backup — export all data
router.get('/', protect, ownerOnly, async (req, res) => {
  try {
    const [cafes, orders, menus, users] = await Promise.all([
      Cafe.find({ isActive: true }),
      Order.find({}),
      MenuItem.find({}),
      User.find({ isActive: true }).select('-pin'),
    ]);

    const backup = {
      version: 3,
      exportedAt: new Date().toISOString(),
      cafes, orders, menus, users,
    };

    res.setHeader('Content-Disposition', `attachment; filename=mycafepos-backup-${Date.now()}.json`);
    res.json(backup);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/backup/restore
router.post('/restore', protect, ownerOnly, async (req, res) => {
  try {
    const { version, cafes, orders, menus } = req.body;
    if (!version || !cafes) {
      return res.status(400).json({ success: false, message: 'Invalid backup format' });
    }

    // Merge — don't wipe existing data
    let imported = { cafes: 0, orders: 0, menus: 0 };

    for (const cafe of cafes || []) {
      await Cafe.findByIdAndUpdate(cafe._id, cafe, { upsert: true });
      imported.cafes++;
    }
    for (const order of orders || []) {
      await Order.findOneAndUpdate({ orderId: order.orderId }, order, { upsert: true });
      imported.orders++;
    }
    for (const item of menus || []) {
      await MenuItem.findByIdAndUpdate(item._id, item, { upsert: true });
      imported.menus++;
    }

    res.json({ success: true, message: 'Restore complete', imported });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
