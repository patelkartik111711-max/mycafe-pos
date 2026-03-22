const express = require('express');
const router = express.Router();
const Cafe = require('../models/Cafe');
const User = require('../models/User');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const { protect, ownerOnly } = require('../middleware/auth');

// GET /api/cafes
router.get('/', protect, ownerOnly, async (req, res) => {
  try {
    const cafes = await Cafe.find({ isActive: true }).sort({ createdAt: 1 });
    // Attach stats
    const cafesWithStats = await Promise.all(cafes.map(async (cafe) => {
      const [orders, activeOrders] = await Promise.all([
        Order.find({ cafeId: cafe._id, status: 'served' }),
        Order.countDocuments({ cafeId: cafe._id, status: { $in: ['preparing', 'ready'] } }),
      ]);
      const revenue = orders.reduce((sum, o) => sum + o.total, 0);
      return {
        ...cafe.toObject(),
        stats: { ordersServed: orders.length, revenue, activeOrders },
      };
    }));
    res.json({ success: true, data: cafesWithStats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/cafes
router.post('/', protect, ownerOnly, async (req, res) => {
  try {
    const { name, emoji, pin } = req.body;
    if (!name || !pin) return res.status(400).json({ success: false, message: 'Name and PIN required' });
    if (!/^\d{4}$/.test(String(pin))) return res.status(400).json({ success: false, message: 'PIN must be 4 digits' });

    const cafe = await Cafe.create({ name, emoji: emoji || '🏪' });

    // Create staff user for this cafe
    const user = await User.create({
      name,
      role: 'staff',
      pin: String(pin),
      cafeId: cafe._id,
      emoji: emoji || '🏪',
    });

    // Seed default menu
    await seedDefaultMenu(cafe._id);

    res.status(201).json({ success: true, data: { cafe, user: user.toSafeObject() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/cafes/:id
router.put('/:id', protect, ownerOnly, async (req, res) => {
  try {
    const { name, emoji } = req.body;
    const cafe = await Cafe.findByIdAndUpdate(req.params.id, { name, emoji }, { new: true });
    if (!cafe) return res.status(404).json({ success: false, message: 'Café not found' });

    // Also update staff user name
    await User.findOneAndUpdate({ cafeId: cafe._id, role: 'staff' }, { name, emoji });

    res.json({ success: true, data: cafe });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/cafes/:id
router.delete('/:id', protect, ownerOnly, async (req, res) => {
  try {
    const cafe = await Cafe.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!cafe) return res.status(404).json({ success: false, message: 'Café not found' });

    await User.updateMany({ cafeId: cafe._id }, { isActive: false });

    res.json({ success: true, message: 'Café removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/cafes/overview — owner dashboard stats
router.get('/overview', protect, ownerOnly, async (req, res) => {
  try {
    const cafes = await Cafe.find({ isActive: true });
    const allServed = await Order.find({ status: 'served' });
    const totalRevenue = allServed.reduce((s, o) => s + o.total, 0);
    const activeOrders = await Order.countDocuments({ status: { $in: ['preparing', 'ready'] } });

    const breakdown = { cash: 0, online: 0, split: 0 };
    allServed.forEach(o => { breakdown[o.paymentMode] = (breakdown[o.paymentMode] || 0) + o.total; });

    res.json({
      success: true,
      data: {
        totalCafes: cafes.length,
        totalRevenue,
        totalOrders: allServed.length,
        avgOrderValue: allServed.length ? (totalRevenue / allServed.length).toFixed(2) : 0,
        activeOrders,
        breakdown,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

async function seedDefaultMenu(cafeId) {
  const defaults = [
    { name: 'Espresso', price: 80, category: 'Coffee', emoji: '☕' },
    { name: 'Cappuccino', price: 120, category: 'Coffee', emoji: '☕' },
    { name: 'Latte', price: 130, category: 'Coffee', emoji: '☕' },
    { name: 'Cold Coffee', price: 150, category: 'Coffee', emoji: '🧋' },
    { name: 'Masala Tea', price: 60, category: 'Tea', emoji: '🍵' },
    { name: 'Green Tea', price: 70, category: 'Tea', emoji: '🍵' },
    { name: 'Veg Sandwich', price: 120, category: 'Food', emoji: '🥪' },
    { name: 'Paneer Toast', price: 150, category: 'Food', emoji: '🍞' },
    { name: 'Croissant', price: 110, category: 'Food', emoji: '🥐' },
    { name: 'Muffin', price: 90, category: 'Food', emoji: '🧁' },
    { name: 'Mango Juice', price: 100, category: 'Drinks', emoji: '🥭' },
    { name: 'Lemonade', price: 80, category: 'Drinks', emoji: '🍋' },
    { name: 'Cold Brew', price: 180, category: 'Coffee', emoji: '🧊' },
    { name: 'Frappe', price: 160, category: 'Coffee', emoji: '🥤' },
  ];
  await MenuItem.insertMany(defaults.map((item, i) => ({ ...item, cafeId, sortOrder: i })));
}

module.exports = router;
