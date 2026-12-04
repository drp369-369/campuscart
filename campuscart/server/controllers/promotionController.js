const mongoose = require('mongoose');
const Promotion = require('../models/Promotion');
const Listing = require('../models/Listing');
const User = require('../models/User');
const Payment = require('../models/Payment');
const {
  isRazorpayConfigured,
  isTestMode,
  createRazorpayOrder,
  verifyRazorpaySignature,
} = require('../utils/razorpayHelper');
const {
  getPlatformConfig,
  createNotification,
} = require('../utils/notificationHelper');

// Expire outdated promotions automatically
const cleanupExpiredPromotions = async () => {
  if (mongoose.connection.readyState !== 1) return;
  const now = new Date();
  await Promotion.updateMany(
    { isActive: true, expiresAt: { $lt: now } },
    { $set: { isActive: false } }
  );
  await Listing.updateMany(
    { isPromoted: true, promotionExpiresAt: { $lt: now } },
    { $set: { isPromoted: false, promotionExpiresAt: null } }
  );
};

// @desc    Get featured promoted listings
// @route   GET /api/promotions/featured
// @access  Public
const getFeaturedPromotions = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ success: true, data: [] });
    }

    await cleanupExpiredPromotions();
    const featured = await Listing.find({ isPromoted: true, status: 'available' })
      .populate('seller', 'name email campus isPro')
      .sort({ promotionExpiresAt: -1 })
      .limit(6);

    return res.status(200).json({ success: true, count: featured.length, data: featured });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in seller's promotion history
// @route   GET /api/promotions/my
// @access  Private
const getMyPromotions = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ success: true, data: [] });
    }

    await cleanupExpiredPromotions();
    const promotions = await Promotion.find({ seller: req.user._id })
      .populate('listing', 'title price imageUrl status')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, data: promotions });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a listing promotion (via Pro credit or Razorpay checkout)
// @route   POST /api/promotions
// @access  Private
const createPromotion = async (req, res, next) => {
  try {
    const { listingId, packageId, useProCredit = false } = req.body;

    if (!listingId) {
      return res.status(400).json({ success: false, message: 'Listing ID is required.' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database connection required.' });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found.' });
    }

    if (listing.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only promote your own listings.' });
    }

    if (listing.status !== 'available') {
      return res.status(400).json({ success: false, message: 'Only available listings can be promoted.' });
    }

    // Option 1: Use CampusCart Pro monthly credit
    if (useProCredit) {
      const user = await User.findById(req.user._id);
      if (!user || !user.isPro || (user.proCredits || 0) <= 0) {
        return res.status(400).json({
          success: false,
          message: 'No active CampusCart Pro promotion credits available.',
        });
      }

      const days = 15;
      const now = new Date();
      const expiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      user.proCredits -= 1;
      await user.save();

      const promo = await Promotion.create({
        listing: listing._id,
        seller: req.user._id,
        packageId: 'PRO_CREDIT',
        days,
        amountPaid: 0,
        usedProCredit: true,
        paymentStatus: 'PAID',
        startsAt: now,
        expiresAt,
        isActive: true,
      });

      listing.isPromoted = true;
      listing.promotionExpiresAt = expiresAt;
      await listing.save();

      await createNotification({
        user: req.user._id,
        type: 'PROMOTION_ACTIVE',
        title: 'Listing Promoted (Pro Credit)',
        message: `"${listing.title}" is now featured for ${days} days using 1 CampusCart Pro credit.`,
        link: `/products/${listing._id}`,
      });

      return res.status(201).json({
        success: true,
        activatedWithCredit: true,
        message: `Listing promoted for ${days} days using Pro credit!`,
        data: promo,
      });
    }

    // Option 2: Paid promotion via Razorpay
    const config = await getPlatformConfig();
    const pkg = config.promotionPackages.find((p) => p.id === packageId);
    if (!pkg) {
      return res.status(400).json({ success: false, message: 'Invalid promotion package selected.' });
    }

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        gatewayConfigured: false,
        message:
          'Razorpay gateway is not configured yet. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to purchase promotions.',
      });
    }

    const rzOrder = await createRazorpayOrder({
      amountInPaise: Math.round(pkg.price * 100),
      currency: 'INR',
      receipt: `PROMO-${Date.now()}`,
      notes: { listingId: listing._id.toString(), packageId: pkg.id },
    });

    const promo = await Promotion.create({
      listing: listing._id,
      seller: req.user._id,
      packageId: pkg.id,
      days: pkg.days,
      amountPaid: pkg.price,
      paymentStatus: 'PENDING',
      gatewayOrderId: rzOrder.id,
      isActive: false,
    });

    await Payment.create({
      user: req.user._id,
      paymentType: 'PROMOTION',
      referenceId: promo._id,
      gatewayOrderId: rzOrder.id,
      amount: pkg.price,
      platformFee: pkg.price, // 100% platform revenue
      currency: 'INR',
      status: 'CREATED',
      isTestMode: isTestMode(),
    });

    return res.status(201).json({
      success: true,
      gatewayConfigured: true,
      isTestMode: isTestMode(),
      data: {
        promotion: promo,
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

// @desc    Verify Razorpay payment and activate promotion
// @route   POST /api/promotions/verify
// @access  Private
const verifyPromotionPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const payment = await Payment.findOne({ gatewayOrderId: razorpay_order_id, paymentType: 'PROMOTION' });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Promotion payment record not found.' });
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

    const promo = await Promotion.findById(payment.referenceId);
    if (promo && !promo.isActive) {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + promo.days * 24 * 60 * 60 * 1000);
      promo.paymentStatus = 'PAID';
      promo.gatewayPaymentId = razorpay_payment_id;
      promo.startsAt = now;
      promo.expiresAt = expiresAt;
      promo.isActive = true;
      await promo.save();

      await Listing.findByIdAndUpdate(promo.listing, {
        $set: { isPromoted: true, promotionExpiresAt: expiresAt },
      });

      await createNotification({
        user: promo.seller,
        type: 'PROMOTION_ACTIVE',
        title: 'Promoted Listing Activated',
        message: `Your listing promotion (${promo.days} days) is now live!`,
        link: `/products/${promo.listing}`,
      });
    }

    return res.status(200).json({ success: true, message: 'Promotion activated!', data: promo });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getFeaturedPromotions,
  getMyPromotions,
  createPromotion,
  verifyPromotionPayment,
};
