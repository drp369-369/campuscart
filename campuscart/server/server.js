const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow localhost, Vercel deployments, or requests without origin (curl, mobile)
      callback(null, true);
    },
    credentials: true,
  })
);
app.use(
  express.json({
    limit: '5mb',
    verify: (req, res, buf) => {
      if (req.originalUrl && req.originalUrl.startsWith('/api/payments/webhook')) {
        req.rawBody = buf.toString('utf8');
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Ensure DB connection for serverless invocation
app.use(async (req, res, next) => {
  try {
    await connectDB();
  } catch (err) {
    console.error('Database connection middleware error:', err.message);
  }
  next();
});

// Base API Routes
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    message: 'CampusCart API Server is healthy and running',
    timestamp: new Date().toISOString(),
  });
});

// Authentication Routes
app.use('/api/auth', require('./routes/authRoutes'));

// Product Routes
app.use('/api/products', require('./routes/productRoutes'));

// Transactional & Revenue Routes
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/promotions', require('./routes/promotionRoutes'));
app.use('/api/subscriptions', require('./routes/subscriptionRoutes'));
app.use('/api/advertisements', require('./routes/advertisementRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

const { getPlatformConfig } = require('./utils/notificationHelper');
const { isRazorpayConfigured, isTestMode } = require('./utils/razorpayHelper');

app.get('/api/config/public', async (req, res, next) => {
  try {
    const config = await getPlatformConfig();
    return res.status(200).json({
      success: true,
      data: {
        serviceFeePercent: config.serviceFeePercent,
        reservationMinutes: config.reservationMinutes,
        proMonthlyPrice: config.proMonthlyPrice,
        gatewayConfigured: isRazorpayConfigured(),
        isTestMode: isTestMode(),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

let server;
if (!process.env.VERCEL) {
  server = app.listen(PORT, () => {
    console.log(`[CampusCart Server] Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
}

module.exports = app;
module.exports.app = app;
module.exports.server = server;
