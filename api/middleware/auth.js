const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-pin');
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token invalid or expired' });
  }
};

const ownerOnly = (req, res, next) => {
  if (req.user?.role !== 'owner') {
    return res.status(403).json({ success: false, message: 'Owner access required' });
  }
  next();
};

const cafeAccess = (req, res, next) => {
  const cafeId = req.params.cafeId || req.body.cafeId || req.query.cafeId;
  if (req.user.role === 'owner') return next();
  if (req.user.cafeId?.toString() === cafeId) return next();
  return res.status(403).json({ success: false, message: 'Access denied to this café' });
};

module.exports = { protect, ownerOnly, cafeAccess };
