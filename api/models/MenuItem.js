const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
  cafeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true },
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  category: { type: String, required: true, trim: true },
  emoji: { type: String, default: '🍽️' },
  photo: { type: String, default: null }, // base64
  isAvailable: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true });

menuItemSchema.index({ cafeId: 1, category: 1 });

module.exports = mongoose.model('MenuItem', menuItemSchema);
