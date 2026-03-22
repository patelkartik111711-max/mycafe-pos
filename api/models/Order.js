const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  emoji: { type: String, default: '🍽️' },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true }, // ORD-DDMMYY-NNN
  cafeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', required: true },
  cafeName: { type: String },
  items: [orderItemSchema],
  subtotal: { type: Number, required: true },
  gstAmount: { type: Number, required: true },
  gstRate: { type: Number, default: 5 },
  total: { type: Number, required: true },
  paymentMode: { type: String, enum: ['cash', 'online', 'split'], required: true },
  onlineMethod: { type: String, enum: ['upi', 'gpay', 'phonepe', 'paytm', 'card', null], default: null },
  cashGiven: { type: Number, default: 0 },
  changeReturned: { type: Number, default: 0 },
  splitCash: { type: Number, default: 0 },
  splitOnline: { type: Number, default: 0 },
  status: { type: String, enum: ['preparing', 'ready', 'served'], default: 'preparing' },
  source: { type: String, enum: ['pos', 'zomato', 'swiggy'], default: 'pos' },
  deliveryOrderId: { type: String, default: null },
  servedAt: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  // Optimistic concurrency
  version: { type: Number, default: 0 },
}, { timestamps: true });

orderSchema.index({ cafeId: 1, status: 1 });
orderSchema.index({ cafeId: 1, createdAt: -1 });
orderSchema.index({ orderId: 1 }, { unique: true });

// Auto-increment version on update
orderSchema.pre('findOneAndUpdate', function () {
  this.update({}, { $inc: { version: 1 } });
});

module.exports = mongoose.model('Order', orderSchema);
