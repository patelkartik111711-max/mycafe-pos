const mongoose = require('mongoose');

const deliveryAccountSchema = new mongoose.Schema({
  cafeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true },
  platform: { type: String, enum: ['zomato', 'swiggy'], required: true },
  restaurantId: { type: String, required: true },
  apiKey: { type: String, required: true },
  secretKey: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  webhookUrl: { type: String, default: '' },
  lastSyncedAt: { type: Date, default: null },
  connectedAt: { type: Date, default: Date.now },
}, { timestamps: true });

deliveryAccountSchema.index({ cafeId: 1, platform: 1 }, { unique: true });

module.exports = mongoose.model('DeliveryAccount', deliveryAccountSchema);
