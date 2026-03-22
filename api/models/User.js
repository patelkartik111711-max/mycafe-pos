const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  role: { type: String, enum: ['owner', 'staff'], required: true },
  pin: { type: String, required: true }, // hashed
  cafeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe', default: null }, // null for owner
  emoji: { type: String, default: '☕' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Hash PIN before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('pin')) return next();
  this.pin = await bcrypt.hash(this.pin, 10);
  next();
});

userSchema.methods.comparePin = async function (enteredPin) {
  return bcrypt.compare(String(enteredPin), this.pin);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.pin;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
