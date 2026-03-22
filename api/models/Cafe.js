const mongoose = require('mongoose');

const cafeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  emoji: { type: String, default: '🏪' },
  isActive: { type: Boolean, default: true },
  address: { type: String, default: '' },
  gstRate: { type: Number, default: 5 },
}, { timestamps: true });

module.exports = mongoose.model('Cafe', cafeSchema);
