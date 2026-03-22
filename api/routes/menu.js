const express = require('express');
const router = express.Router({ mergeParams: true });
const MenuItem = require('../models/MenuItem');
const { protect, cafeAccess } = require('../middleware/auth');

// GET /api/cafes/:cafeId/menu
router.get('/', protect, cafeAccess, async (req, res) => {
  try {
    const items = await MenuItem.find({ cafeId: req.params.cafeId }).sort({ category: 1, sortOrder: 1 });
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/cafes/:cafeId/menu
router.post('/', protect, cafeAccess, async (req, res) => {
  try {
    const { name, price, category, emoji, photo } = req.body;
    if (!name || price === undefined || !category) {
      return res.status(400).json({ success: false, message: 'name, price, category required' });
    }
    const count = await MenuItem.countDocuments({ cafeId: req.params.cafeId });
    const item = await MenuItem.create({
      cafeId: req.params.cafeId, name, price, category,
      emoji: emoji || '🍽️', photo: photo || null, sortOrder: count,
    });
    req.io?.to(req.params.cafeId).emit('menu:updated', { action: 'created', item });
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/cafes/:cafeId/menu/:itemId
router.put('/:itemId', protect, cafeAccess, async (req, res) => {
  try {
    const item = await MenuItem.findOneAndUpdate(
      { _id: req.params.itemId, cafeId: req.params.cafeId },
      req.body,
      { new: true }
    );
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    req.io?.to(req.params.cafeId).emit('menu:updated', { action: 'updated', item });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/cafes/:cafeId/menu/:itemId
router.delete('/:itemId', protect, cafeAccess, async (req, res) => {
  try {
    const item = await MenuItem.findOneAndDelete({ _id: req.params.itemId, cafeId: req.params.cafeId });
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    req.io?.to(req.params.cafeId).emit('menu:updated', { action: 'deleted', itemId: req.params.itemId });
    res.json({ success: true, message: 'Item deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
