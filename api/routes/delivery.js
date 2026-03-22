const express = require('express');
const router = express.Router({ mergeParams: true });
const Order = require('../models/Order');
const DeliveryAccount = require('../models/DeliveryAccount');
const { protect, cafeAccess, ownerOnly } = require('../middleware/auth');

// GET /api/cafes/:cafeId/delivery/accounts
router.get('/accounts', protect, cafeAccess, async (req, res) => {
  try {
    const accounts = await DeliveryAccount.find({ cafeId: req.params.cafeId });
    // Mask API keys
    const safe = accounts.map(a => ({
      ...a.toObject(),
      apiKey: a.apiKey.slice(0, 4) + '****' + a.apiKey.slice(-4),
      secretKey: a.secretKey ? '****' : '',
    }));
    res.json({ success: true, data: safe });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/cafes/:cafeId/delivery/accounts — connect account
router.post('/accounts', protect, cafeAccess, async (req, res) => {
  try {
    const { platform, restaurantId, apiKey, secretKey } = req.body;
    if (!platform || !restaurantId || !apiKey) {
      return res.status(400).json({ success: false, message: 'platform, restaurantId, apiKey required' });
    }

    const account = await DeliveryAccount.findOneAndUpdate(
      { cafeId: req.params.cafeId, platform },
      { restaurantId, apiKey, secretKey: secretKey || '', isActive: true, connectedAt: new Date() },
      { upsert: true, new: true }
    );

    // Generate webhook URL for this cafe
    const webhookUrl = `${process.env.BACKEND_URL || 'https://your-api.vercel.app'}/api/delivery/webhook/${platform}/${req.params.cafeId}`;
    account.webhookUrl = webhookUrl;
    await account.save();

    res.json({ success: true, data: { ...account.toObject(), webhookUrl }, message: `${platform} connected! Register webhook URL in your ${platform} partner dashboard.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/cafes/:cafeId/delivery/accounts/:platform
router.delete('/accounts/:platform', protect, cafeAccess, async (req, res) => {
  try {
    await DeliveryAccount.findOneAndUpdate(
      { cafeId: req.params.cafeId, platform: req.params.platform },
      { isActive: false }
    );
    res.json({ success: true, message: `${req.params.platform} disconnected` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/cafes/:cafeId/delivery/orders — active delivery orders
router.get('/orders', protect, cafeAccess, async (req, res) => {
  try {
    const orders = await Order.find({
      cafeId: req.params.cafeId,
      source: { $in: ['zomato', 'swiggy'] },
      status: { $nin: ['served'] },
    }).sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/cafes/:cafeId/delivery/orders/:orderId/status
router.put('/orders/:orderId/status', protect, cafeAccess, async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.orderId,
      { status, ...(status === 'served' ? { servedAt: new Date() } : {}) },
      { new: true }
    );
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    // Notify rider via platform API (placeholder — implement with real SDK)
    if (status === 'ready') {
      console.log(`[Delivery] Order ${order.orderId} ready for pickup on ${order.source}`);
      // TODO: Call Zomato/Swiggy API to notify rider
    }

    req.io?.to(req.params.cafeId).emit('order:updated', order);
    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/delivery/webhook/:platform/:cafeId — Zomato/Swiggy webhook
router.post('/webhook/:platform/:cafeId', async (req, res) => {
  try {
    const { platform, cafeId } = req.params;
    const payload = req.body;

    // Verify account exists and is active
    const account = await DeliveryAccount.findOne({ cafeId, platform, isActive: true });
    if (!account) {
      return res.status(400).json({ success: false, message: 'No active account for this cafe/platform' });
    }

    // Parse incoming order (normalize Zomato/Swiggy formats)
    const orderData = parseDeliveryOrder(platform, payload, cafeId);
    if (!orderData) {
      return res.status(400).json({ success: false, message: 'Could not parse order payload' });
    }

    // Upsert order
    const order = await Order.findOneAndUpdate(
      { deliveryOrderId: orderData.deliveryOrderId },
      orderData,
      { upsert: true, new: true }
    );

    // Notify via Socket.IO
    req.io?.to(cafeId).emit('order:new', order);

    account.lastSyncedAt = new Date();
    await account.save();

    res.json({ success: true, message: 'Order received', orderId: order.orderId });
  } catch (err) {
    console.error('[Webhook Error]', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

function parseDeliveryOrder(platform, payload, cafeId) {
  try {
    if (platform === 'zomato') {
      // Zomato webhook format normalization
      return {
        orderId: `ZOM-${payload.order_id || Date.now()}`,
        deliveryOrderId: String(payload.order_id),
        cafeId,
        source: 'zomato',
        cafeName: payload.restaurant_name || '',
        items: (payload.items || []).map(i => ({
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          emoji: '🍽️',
        })),
        subtotal: payload.subtotal || payload.total || 0,
        gstAmount: payload.tax || 0,
        gstRate: 5,
        total: payload.total || 0,
        paymentMode: 'online',
        status: 'preparing',
      };
    } else if (platform === 'swiggy') {
      // Swiggy webhook format normalization
      return {
        orderId: `SWG-${payload.order_id || Date.now()}`,
        deliveryOrderId: String(payload.order_id),
        cafeId,
        source: 'swiggy',
        cafeName: payload.restaurant?.name || '',
        items: (payload.order_items || []).map(i => ({
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          emoji: '🍽️',
        })),
        subtotal: payload.order_total || 0,
        gstAmount: payload.tax_details?.gst || 0,
        gstRate: 5,
        total: payload.order_total || 0,
        paymentMode: 'online',
        status: 'preparing',
      };
    }
    return null;
  } catch (e) {
    console.error('Parse error:', e);
    return null;
  }
}

module.exports = router;
