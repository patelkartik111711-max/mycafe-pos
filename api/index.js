require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./lib/db');

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json({ limit: '10mb' })); // Allow base64 photos
app.use(morgan('dev'));

// Rate limiting
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: 'Too many login attempts' }));
app.use('/api/', rateLimit({ windowMs: 1 * 60 * 1000, max: 200 }));

// Attach io to req for use in routes
app.use((req, res, next) => { req.io = io; next(); });

// Connect DB
connectDB();

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/cafes', require('./routes/cafes'));
app.use('/api/cafes/:cafeId/menu', require('./routes/menu'));
app.use('/api/cafes/:cafeId/orders', require('./routes/orders'));
app.use('/api/cafes/:cafeId/delivery', require('./routes/delivery'));
app.use('/api/delivery', require('./routes/delivery')); // for webhooks
app.use('/api/orders', require('./routes/orders'));      // for owner cross-cafe
app.use('/api/backup', require('./routes/backup'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Socket.IO real-time handling
io.on('connection', (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  // Join a cafe room for real-time updates
  socket.on('join:cafe', (cafeId) => {
    socket.join(cafeId);
    console.log(`[Socket] ${socket.id} joined cafe: ${cafeId}`);
  });

  // Owner joins their own room
  socket.on('join:owner', () => {
    socket.join('owner');
    console.log(`[Socket] ${socket.id} joined owner room`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

module.exports = app;
