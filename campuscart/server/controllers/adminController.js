const mongoose = require('mongoose');
const User = require('../models/User');
const Listing = require('../models/Listing');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Promotion = require('../models/Promotion');
const Subscription = require('../models/Subscription');
const Advertisement = require('../models/Advertisement');
const Refund = require('../models/Refund');
const PlatformConfig = require('../models/PlatformConfig');
const { getPlatformConfig, createNotification } = require('../utils/notificationHelper');

const buildDateFilter = (range, startDate, endDate) => {
  const now = new Date();
  let start = null;
  let end = now;

  if (range === 'today') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (range === '7d') {
    start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === '30d') {
    start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (range === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (range === 'custom' && startDate) {
    start = new Date(startDate);
    if (endDate) {
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    }
  }

  if (!start) return {};
  return { createdAt: { $gte: start, $lte: end } };
};

// @desc    Get Admin Revenue Analytics (separating Gross GMV from Net Platform Revenue)
// @route   GET /api/admin/revenue
// @access  Private (Admin only)
const getRevenueAnalytics = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ success: true, data: {} });
    }

    const { range = '30d', startDate, endDate } = req.query;
    const dateFilter = buildDateFilter(range, startDate, endDate);

    const [paidOrders, paidPromotions, paidSubscriptions, approvedPaidAds, refunds, pendingOrders] =
      await Promise.all([
        Order.find({ ...dateFilter, paymentStatus: { $in: ['PAID', 'REFUND_PENDING'] } }),
        Promotion.find({ ...dateFilter, paymentStatus: 'PAID' }),
        Subscription.find({ ...dateFilter, paymentStatus: 'PAID' }),
        Advertisement.find({ ...dateFilter, status: 'APPROVED', paymentStatus: 'PAID' }),
        Refund.find({ ...dateFilter, status: 'PROCESSED' }),
        Order.find({ ...dateFilter, orderStatus: { $in: ['PAID', 'CONFIRMED', 'READY_FOR_PICKUP'] } }),
      ]);

    const grossTransactionValue = paidOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const serviceFeeRevenue = paidOrders.reduce((s, o) => s + (o.platformFee || 0), 0);
    const promotionRevenue = paidPromotions.reduce((s, p) => s + (p.amountPaid || 0), 0);
    const subscriptionRevenue = paidSubscriptions.reduce((s, sub) => s + (sub.price || 0), 0);
    const advertisingRevenue = approvedPaidAds.reduce((s, ad) => s + (ad.packagePrice || 0), 0);
    const totalRefunds = refunds.reduce((s, r) => s + (r.amount || 0), 0);
    const pendingPayouts = pendingOrders.reduce((s, o) => s + (o.productPrice || 0), 0);

    const netPlatformRevenue =
      serviceFeeRevenue + promotionRevenue + subscriptionRevenue + advertisingRevenue;

    return res.status(200).json({
      success: true,
      data: {
        range,
        grossTransactionValue,
        serviceFeeRevenue,
        promotionRevenue,
        subscriptionRevenue,
        advertisingRevenue,
        totalRefunds,
        pendingPayouts,
        netPlatformRevenue,
        counts: {
          paidOrders: paidOrders.length,
          promotions: paidPromotions.length,
          subscriptions: paidSubscriptions.length,
          advertisements: approvedPaidAds.length,
          refunds: refunds.length,
        },
        breakdown: [
          { label: 'Service Fees (2%)', value: serviceFeeRevenue },
          { label: 'Promoted Listings', value: promotionRevenue },
          { label: 'CampusCart Pro', value: subscriptionRevenue },
          { label: 'Campus Ads', value: advertisingRevenue },
        ],
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

const getAllListings = async (req, res, next) => {
  try {
    const listings = await Listing.find({})
      .populate('seller', 'name email')
      .populate('buyer', 'name email')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: listings });
  } catch (error) {
    next(error);
  }
};

const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({})
      .populate('buyer', 'name email')
      .populate('seller', 'name email')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};

const getAllPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({})
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
};

const getAllPromotions = async (req, res, next) => {
  try {
    const promotions = await Promotion.find({})
      .populate('seller', 'name email')
      .populate('listing', 'title price')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: promotions });
  } catch (error) {
    next(error);
  }
};

const getAllAdvertisements = async (req, res, next) => {
  try {
    const ads = await Advertisement.find({}).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: ads });
  } catch (error) {
    next(error);
  }
};

const reviewAdvertisement = async (req, res, next) => {
  try {
    const { status, paymentStatus } = req.body;
    const ad = await Advertisement.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ success: false, message: 'Advertisement not found.' });
    }

    if (status) ad.status = status;
    if (paymentStatus) ad.paymentStatus = paymentStatus;
    if (status === 'APPROVED') {
      const now = new Date();
      ad.startsAt = now;
      ad.expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      if (ad.submittedBy) {
        await createNotification({
          user: ad.submittedBy,
          type: 'AD_APPROVED',
          title: 'Campus Advertisement Approved',
          message: `Your advertisement for "${ad.businessName}" is now live on CampusCart!`,
          link: '/',
        });
      }
    }
    await ad.save();

    return res.status(200).json({ success: true, message: 'Advertisement updated.', data: ad });
  } catch (error) {
    next(error);
  }
};

const getAllRefunds = async (req, res, next) => {
  try {
    const refunds = await Refund.find({})
      .populate('buyer', 'name email')
      .populate('order', 'orderNumber productTitle totalAmount')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: refunds });
  } catch (error) {
    next(error);
  }
};

const processRefund = async (req, res, next) => {
  try {
    const { status = 'PROCESSED', gatewayRefundId = null } = req.body;
    const refund = await Refund.findById(req.params.id);
    if (!refund) {
      return res.status(404).json({ success: false, message: 'Refund record not found.' });
    }

    refund.status = status;
    refund.gatewayRefundId = gatewayRefundId;
    refund.processedBy = req.user._id;
    refund.processedAt = new Date();
    await refund.save();

    if (status === 'PROCESSED') {
      await Order.findByIdAndUpdate(refund.order, {
        $set: { orderStatus: 'REFUNDED', paymentStatus: 'REFUNDED' },
        $push: { statusHistory: { status: 'REFUNDED', note: 'Refund processed by administrator.' } },
      });
      if (refund.payment) {
        await Payment.findByIdAndUpdate(refund.payment, { $set: { status: 'REFUNDED' } });
      }
      await createNotification({
        user: refund.buyer,
        type: 'REFUND_INITIATED',
        title: 'Refund Processed',
        message: `Your refund of ₹${refund.amount} has been processed.`,
        link: `/orders/${refund.order}`,
      });
    }

    return res.status(200).json({ success: true, message: 'Refund updated.', data: refund });
  } catch (error) {
    next(error);
  }
};

const updateConfig = async (req, res, next) => {
  try {
    const config = await getPlatformConfig();
    const { serviceFeePercent, proMonthlyPrice, reservationMinutes } = req.body;

    if (serviceFeePercent !== undefined) config.serviceFeePercent = Number(serviceFeePercent);
    if (proMonthlyPrice !== undefined) config.proMonthlyPrice = Number(proMonthlyPrice);
    if (reservationMinutes !== undefined) config.reservationMinutes = Number(reservationMinutes);

    if (config instanceof PlatformConfig) {
      await config.save();
    }

    return res.status(200).json({ success: true, message: 'Platform configuration updated.', data: config });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRevenueAnalytics,
  getAllUsers,
  getAllListings,
  getAllOrders,
  getAllPayments,
  getAllPromotions,
  getAllAdvertisements,
  reviewAdvertisement,
  getAllRefunds,
  processRefund,
  updateConfig,
};
