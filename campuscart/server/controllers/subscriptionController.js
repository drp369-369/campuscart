const mongoose = require('mongoose');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const Payment = require('../models/Payment');
const {
  isRazorpayConfigured,
  isTestMode,
  createRazorpayOrder,
  verifyRazorpaySignature,
} = require('../utils/razorpayHelper');
const { getPlatformConfig, createNotification } = require('../utils/notificationHelper');

// @desc    Get all CampusCart pricing plans & platform fee config
// @route   GET /api/subscriptions/plans
// @access  Public
const getPlans = async (req, res, next) => {
  try {
    const config = await getPlatformConfig();
    return res.status(200).json({
      success: true,
      data: {
        serviceFeePercent: config.serviceFeePercent,
        proPlan: {
          name: 'CampusCart Pro',
          price: config.proMonthlyPrice,
          billingCycle: 'monthly',
          benefits: [
            '2 Promoted Listing Credits per month (15 days each)',
            'Seller Analytics & Listing Performance Stats',
            'Verified Pro Seller Badge on all listings',
            'Priority placement in marketplace search',
          ],
        },
        promotionPackages: config.promotionPackages,
        adPackages: config.adPackages,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in user's CampusCart Pro subscription status
// @route   GET /api/subscriptions/my
// @access  Private
const getMySubscription = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        success: true,
        data: { isPro: false, proCredits: 0, activeSubscription: null, history: [] },
      });
    }

    const user = await User.findById(req.user._id);
    const history = await Subscription.find({ user: req.user._id }).sort({ createdAt: -1 });
    const activeSubscription = history.find((s) => s.status === 'ACTIVE' && s.renewsAt > new Date()) || null;

    return res.status(200).json({
      success: true,
      data: {
        isPro: Boolean(user?.isPro && user?.proExpiresAt > new Date()),
        proExpiresAt: user?.proExpiresAt || null,
        proCredits: user?.proCredits || 0,
        activeSubscription,
        history,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create Razorpay checkout for CampusCart Pro (₹99/month)
// @route   POST /api/subscriptions/checkout
// @access  Private
const checkoutSubscription = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database connection required.' });
    }

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        gatewayConfigured: false,
        message:
          'Razorpay gateway is not configured yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to subscribe to CampusCart Pro.',
      });
    }

    const config = await getPlatformConfig();
    const price = config.proMonthlyPrice || 99;

    const rzOrder = await createRazorpayOrder({
      amountInPaise: Math.round(price * 100),
      currency: 'INR',
      receipt: `PRO-${Date.now()}`,
      notes: { userId: req.user._id.toString(), plan: 'CampusCart Pro' },
    });

    const sub = await Subscription.create({
      user: req.user._id,
      planName: 'CampusCart Pro',
      price,
      paymentStatus: 'PENDING',
      gatewayOrderId: rzOrder.id,
      status: 'PENDING',
      creditsGranted: 2,
    });

    await Payment.create({
      user: req.user._id,
      paymentType: 'SUBSCRIPTION',
      referenceId: sub._id,
      gatewayOrderId: rzOrder.id,
      amount: price,
      platformFee: price,
      currency: 'INR',
      status: 'CREATED',
      isTestMode: isTestMode(),
    });

    return res.status(201).json({
      success: true,
      gatewayConfigured: true,
      isTestMode: isTestMode(),
      data: {
        subscription: sub,
        razorpayOrderId: rzOrder.id,
        amount: rzOrder.amount,
        currency: rzOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify Razorpay payment and activate CampusCart Pro
// @route   POST /api/subscriptions/verify
// @access  Private
const verifySubscriptionPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const payment = await Payment.findOne({ gatewayOrderId: razorpay_order_id, paymentType: 'SUBSCRIPTION' });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Subscription payment not found.' });
    }

    if (!verifyRazorpaySignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature })) {
      payment.status = 'FAILED';
      await payment.save();
      return res.status(400).json({ success: false, message: 'Invalid payment signature.' });
    }

    payment.status = 'PAID';
    payment.gatewayPaymentId = razorpay_payment_id;
    payment.gatewaySignature = razorpay_signature;
    payment.signatureVerified = true;
    await payment.save();

    const sub = await Subscription.findById(payment.referenceId);
    if (sub && sub.status !== 'ACTIVE') {
      const now = new Date();
      const renewsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      sub.paymentStatus = 'PAID';
      sub.gatewayPaymentId = razorpay_payment_id;
      sub.status = 'ACTIVE';
      sub.startedAt = now;
      sub.renewsAt = renewsAt;
      await sub.save();

      await User.findByIdAndUpdate(sub.user, {
        $set: { isPro: true, proExpiresAt: renewsAt },
        $inc: { proCredits: sub.creditsGranted || 2 },
      });

      await createNotification({
        user: sub.user,
        type: 'PRO_ACTIVE',
        title: 'Welcome to CampusCart Pro!',
        message: 'Your CampusCart Pro membership is active for 30 days with 2 promotion credits.',
        link: '/plans',
      });
    }

    return res.status(200).json({ success: true, message: 'CampusCart Pro activated!', data: sub });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPlans,
  getMySubscription,
  checkoutSubscription,
  verifySubscriptionPayment,
};
