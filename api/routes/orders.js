const express = require('express');
const router = express.Router({ mergeParams: true });
const Order = require('../models/Order');
const { protect, cafeAccess, ownerOnly } = require('../middleware/auth');

// Helper: generate Order ID
async function generateOrderId(cafeId) {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  const dateStr = `${dd}${mm}${yy}`;
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const count = await Order.countDocuments({ cafeId, createdAt: { $gte: startOfDay } });
  return `ORD-${dateStr}-${String(count + 1).padStart(3, '0')}`;
}

// GET /api/cafes/:cafeId/orders
router.get('/', protect, cafeAccess, async (req, res) => {
  try {
    const { status, from, to, paymentMode, limit = 100, skip = 0 } = req.query;
    const filter = { cafeId: req.params.cafeId };
    if (status) filter.status = status;
    if (paymentMode && paymentMode !== 'all') filter.paymentMode = paymentMode;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip(Number(skip));
    const total = await Order.countDocuments(filter);
    res.json({ success: true, data: orders, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/cafes/:cafeId/orders/active
router.get('/active', protect, cafeAccess, async (req, res) => {
  try {
    const orders = await Order.find({
      cafeId: req.params.cafeId,
      status: { $in: ['preparing', 'ready'] },
    }).sort({ createdAt: 1 });
    res.json({ success: true, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/cafes/:cafeId/orders/stats
router.get('/stats', protect, cafeAccess, async (req, res) => {
  try {
    const { period, date, month, year } = req.query;
    let filter = { cafeId: req.params.cafeId, status: 'served' };

    if (period === 'daily' && date) {
      const d = new Date(date);
      filter.createdAt = { $gte: d, $lt: new Date(d.getTime() + 86400000) };
    } else if (period === 'monthly' && month && year) {
      filter.createdAt = {
        $gte: new Date(year, month - 1, 1),
        $lt: new Date(year, month, 1),
      };
    } else if (period === 'yearly' && year) {
      filter.createdAt = { $gte: new Date(year, 0, 1), $lt: new Date(Number(year) + 1, 0, 1) };
    }

    const orders = await Order.find(filter);
    const revenue = orders.reduce((s, o) => s + o.total, 0);
    const breakdown = { cash: 0, online: 0, split: 0 };
    orders.forEach(o => { breakdown[o.paymentMode] = (breakdown[o.paymentMode] || 0) + o.total; });

    res.json({
      success: true,
      data: {
        ordersServed: orders.length,
        revenue,
        avgOrder: orders.length ? (revenue / orders.length).toFixed(2) : 0,
        breakdown,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/cafes/:cafeId/orders
router.post('/', protect, cafeAccess, async (req, res) => {
  try {
    const orderId = await generateOrderId(req.params.cafeId);
    const order = await Order.create({
      ...req.body,
      orderId,
      cafeId: req.params.cafeId,
      createdBy: req.user._id,
      status: 'preparing',
    });
    req.io?.to(req.params.cafeId).emit('order:new', order);
    req.io?.to('owner').emit('order:new', order);
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/cafes/:cafeId/orders/:orderId/status
router.put('/:orderId/status', protect, cafeAccess, async (req, res) => {
  try {
    const { status, version } = req.body;
    const validTransitions = { preparing: ['ready'], ready: ['served'] };

    const order = await Order.findOne({ _id: req.params.orderId, cafeId: req.params.cafeId });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    // Optimistic concurrency check
    if (version !== undefined && order.version !== version) {
      return res.status(409).json({
        success: false,
        message: 'Order was modified by another user. Please refresh.',
        currentOrder: order,
      });
    }

    if (!validTransitions[order.status]?.includes(status)) {
      return res.status(400).json({ success: false, message: `Cannot transition from ${order.status} to ${status}` });
    }

    const update = { status, version: order.version + 1 };
    if (status === 'served') update.servedAt = new Date();

    const updated = await Order.findByIdAndUpdate(order._id, update, { new: true });
    req.io?.to(req.params.cafeId).emit('order:updated', updated);
    req.io?.to('owner').emit('order:updated', updated);
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/orders/all — owner: cross-cafe history
router.get('/all', protect, ownerOnly, async (req, res) => {
  try {
    const { cafeId, paymentMode, from, to, period, date, month, year } = req.query;
    const filter = { status: 'served' };
    if (cafeId && cafeId !== 'all') filter.cafeId = cafeId;
    if (paymentMode && paymentMode !== 'all') filter.paymentMode = paymentMode;

    if (period === 'daily' && date) {
      const d = new Date(date);
      filter.createdAt = { $gte: d, $lt: new Date(d.getTime() + 86400000) };
    } else if (period === 'monthly' && month && year) {
      filter.createdAt = { $gte: new Date(year, month - 1, 1), $lt: new Date(year, month, 1) };
    } else if (period === 'yearly' && year) {
      filter.createdAt = { $gte: new Date(year, 0, 1), $lt: new Date(Number(year) + 1, 0, 1) };
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(500);
    const revenue = orders.reduce((s, o) => s + o.total, 0);
    res.json({ success: true, data: orders, total: orders.length, revenue });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
