const mongoose = require('mongoose');
const crypto = require('crypto');
const Order = require('../models/Order');
const Listing = require('../models/Listing');
const Refund = require('../models/Refund');
const Payment = require('../models/Payment');
const { DEMO_LISTINGS, DEMO_ORDERS } = require('../config/demoStore');
const {
  getPlatformConfig,
  releaseExpiredReservations,
  createNotification,
} = require('../utils/notificationHelper');

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `CC-${datePart}-${randPart}`;
};

// Valid seller/buyer state transition map
const VALID_TRANSITIONS = {
  PENDING_PAYMENT: ['CANCELLED', 'PAYMENT_FAILED', 'PAID'],
  PAID: ['CONFIRMED', 'CANCELLED', 'REFUND_PENDING'],
  CONFIRMED: ['READY_FOR_PICKUP', 'CANCELLED', 'REFUND_PENDING'],
  READY_FOR_PICKUP: ['COMPLETED', 'DISPUTED'],
  COMPLETED: ['DISPUTED'],
  REFUND_PENDING: ['REFUNDED'],
};

// @desc    Create checkout order(s) with atomic listing reservation
// @route   POST /api/orders/checkout
// @access  Private
const createCheckoutOrders = async (req, res, next) => {
  const reservedListingIds = [];

  try {
    const { listingIds, pickupLocation, pickupNote = '' } = req.body;

    if (!Array.isArray(listingIds) || listingIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one listing ID is required for checkout.',
      });
    }

    if (!pickupLocation || !pickupLocation.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please select a campus pickup location.',
      });
    }

    if (mongoose.connection.readyState !== 1) {
      const config = await getPlatformConfig();
      const reservedUntil = new Date(Date.now() + (config.reservationMinutes || 15) * 60 * 1000);
      const uniqueIds = [...new Set(listingIds.map(String))];
      const userId = req.user._id.toString();
      const targets = [];

      for (const id of uniqueIds) {
        const item = DEMO_LISTINGS.find((l) => l._id.toString() === id);
        if (!item || item.status !== 'available' || (item.seller?._id || item.seller)?.toString() === userId) {
          return res.status(409).json({
            success: false,
            message: 'One or more selected items are no longer available or belong to you.',
          });
        }
        targets.push(item);
      }

      const orders = [];
      for (const item of targets) {
        item.status = 'reserved';
        item.reservedBy = userId;
        item.reservedUntil = reservedUntil;

        const productPrice = Number(item.price);
        const platformFee = Math.round((productPrice * config.serviceFeePercent) / 100);
        const totalAmount = productPrice + platformFee;

        const order = {
          _id: new mongoose.Types.ObjectId().toString(),
          orderNumber: generateOrderNumber(),
          buyer: {
            _id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            campus: req.user.campus,
          },
          seller: item.seller,
          listing: item,
          productTitle: item.title,
          productImage: item.imageUrl,
          productPrice,
          platformFee,
          totalAmount,
          paymentStatus: 'PENDING',
          orderStatus: 'PENDING_PAYMENT',
          pickupLocation: pickupLocation.trim(),
          pickupNote: pickupNote.trim(),
          reservedUntil,
          statusHistory: [
            {
              status: 'PENDING_PAYMENT',
              note: `Listing reserved for ${config.reservationMinutes || 15} minutes awaiting payment proof.`,
              updatedAt: new Date(),
            },
          ],
          createdAt: new Date(),
        };
        DEMO_ORDERS.unshift(order);
        orders.push(order);
      }

      const totalPayable = orders.reduce((sum, o) => sum + o.totalAmount, 0);
      return res.status(201).json({
        success: true,
        message: 'Checkout session created and listing(s) reserved.',
        data: { orders, totalPayable, reservedUntil },
      });
    }

    await releaseExpiredReservations();
    const config = await getPlatformConfig();
    const reservedUntil = new Date(Date.now() + (config.reservationMinutes || 15) * 60 * 1000);

    // Deduplicate listingIds so unique items cannot be ordered twice in one request
    const uniqueIds = [...new Set(listingIds.map(String))];
    const reservedListings = [];

    for (const listingId of uniqueIds) {
      // Atomic reservation: only succeeds if status === 'available' AND seller !== buyer
      const reserved = await Listing.findOneAndUpdate(
        {
          _id: listingId,
          status: 'available',
          seller: { $ne: req.user._id },
        },
        {
          $set: {
            status: 'reserved',
            reservedBy: req.user._id,
            reservedUntil,
          },
        },
        { new: true }
      );

      if (!reserved) {
        // Rollback any listings already reserved in this batch
        if (reservedListingIds.length > 0) {
          await Listing.updateMany(
            { _id: { $in: reservedListingIds } },
            { $set: { status: 'available', reservedBy: null, reservedUntil: null } }
          );
        }
        return res.status(409).json({
          success: false,
          message:
            'One or more selected items are no longer available, already reserved by another buyer, or belong to you.',
        });
      }

      reservedListingIds.push(reserved._id);
      reservedListings.push(reserved);
    }

    const orders = [];
    for (const listing of reservedListings) {
      const productPrice = Number(listing.price);
      const platformFee = Math.round((productPrice * config.serviceFeePercent) / 100);
      const totalAmount = productPrice + platformFee;

      const order = await Order.create({
        orderNumber: generateOrderNumber(),
        buyer: req.user._id,
        seller: listing.seller,
        listing: listing._id,
        productTitle: listing.title,
        productImage: listing.imageUrl,
        productPrice,
        platformFee,
        totalAmount,
        paymentStatus: 'PENDING',
        orderStatus: 'PENDING_PAYMENT',
        pickupLocation: pickupLocation.trim(),
        pickupNote: pickupNote.trim(),
        reservedUntil,
        statusHistory: [
          {
            status: 'PENDING_PAYMENT',
            note: `Listing reserved for ${config.reservationMinutes || 15} minutes awaiting payment.`,
          },
        ],
      });

      orders.push(order);
    }

    const totalPayable = orders.reduce((sum, o) => sum + o.totalAmount, 0);

    return res.status(201).json({
      success: true,
      message: 'Checkout session created and listing(s) reserved.',
      data: {
        orders,
        totalPayable,
        reservedUntil,
      },
    });
  } catch (error) {
    if (reservedListingIds.length > 0) {
      await Listing.updateMany(
        { _id: { $in: reservedListingIds } },
        { $set: { status: 'available', reservedBy: null, reservedUntil: null } }
      );
    }
    next(error);
  }
};

// @desc    Get buyer's purchase orders
// @route   GET /api/orders/my-purchases
// @access  Private
const getMyPurchases = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const userId = req.user._id.toString();
      const orders = DEMO_ORDERS.filter((o) => (o.buyer?._id || o.buyer)?.toString() === userId);
      return res.status(200).json({ success: true, count: orders.length, data: orders });
    }

    const orders = await Order.find({ buyer: req.user._id })
      .populate('seller', 'name email campus')
      .populate('listing', 'title imageUrl category condition status')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Get seller's incoming sales orders
// @route   GET /api/orders/my-sales
// @access  Private
const getMySales = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const userId = req.user._id.toString();
      const orders = DEMO_ORDERS.filter((o) => (o.seller?._id || o.seller)?.toString() === userId);
      return res.status(200).json({ success: true, count: orders.length, data: orders });
    }

    const orders = await Order.find({ seller: req.user._id })
      .populate('buyer', 'name email campus')
      .populate('listing', 'title imageUrl category condition status')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single order by ID (Buyer, Seller, or Admin only)
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const found = DEMO_ORDERS.find((o) => o._id.toString() === req.params.id.toString());
      if (!found) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }
      return res.status(200).json({ success: true, data: found });
    }

    const order = await Order.findById(req.params.id)
      .populate('buyer', 'name email campus')
      .populate('seller', 'name email campus')
      .populate('listing', 'title description imageUrl category condition campus status');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const userId = req.user._id.toString();
    const isBuyer = order.buyer?._id?.toString() === userId;
    const isSeller = order.seller?._id?.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isBuyer && !isSeller && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Unauthorized to view this order.' });
    }

    return res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status (Seller accepts/declines/prepares/completes or Buyer cancels unpaid)
// @route   PATCH /api/orders/:id/status
// @access  Private
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status: nextStatus, note = '' } = req.body;
    if (!nextStatus) {
      return res.status(400).json({ success: false, message: 'Target order status is required.' });
    }

    if (mongoose.connection.readyState !== 1) {
      const order = DEMO_ORDERS.find((o) => o._id.toString() === req.params.id.toString());
      if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found.' });
      }
      order.orderStatus = nextStatus;
      order.statusHistory.push({
        status: nextStatus,
        note: note || `Order updated to ${nextStatus.replace(/_/g, ' ')}.`,
        updatedAt: new Date(),
      });
      if (nextStatus === 'CANCELLED') {
        const listing = DEMO_LISTINGS.find((l) => l._id.toString() === (order.listing?._id || order.listing)?.toString());
        if (listing) {
          listing.status = 'available';
          listing.reservedBy = null;
          listing.reservedUntil = null;
        }
      } else if (nextStatus === 'COMPLETED') {
        const listing = DEMO_LISTINGS.find((l) => l._id.toString() === (order.listing?._id || order.listing)?.toString());
        if (listing) {
          listing.status = 'sold';
          listing.sellerConfirmed = true;
          listing.buyer = order.buyer;
        }
      }
      return res.status(200).json({ success: true, message: `Order updated to ${nextStatus}`, data: order });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const userId = req.user._id.toString();
    const isSeller = order.seller.toString() === userId;
    const isBuyer = order.buyer.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isSeller && !isBuyer && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    // Role-specific transition rules
    if (['CONFIRMED', 'READY_FOR_PICKUP', 'COMPLETED'].includes(nextStatus) && !isSeller && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Only the seller can perform this order action.' });
    }

    const allowed = VALID_TRANSITIONS[order.orderStatus] || [];
    if (!allowed.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid state transition from ${order.orderStatus} to ${nextStatus}.`,
      });
    }

    // Handle seller declining a paid order -> initiate refund & release listing
    if (nextStatus === 'CANCELLED' && order.paymentStatus === 'PAID') {
      order.orderStatus = 'REFUND_PENDING';
      order.paymentStatus = 'REFUND_PENDING';
      order.statusHistory.push({
        status: 'REFUND_PENDING',
        note: note || 'Order declined/cancelled after payment. Refund initiated.',
      });

      const paymentDoc = await Payment.findOne({ gatewayOrderId: order.gatewayOrderId });
      await Refund.create({
        order: order._id,
        buyer: order.buyer,
        payment: paymentDoc ? paymentDoc._id : null,
        amount: order.totalAmount,
        reason: note || 'Seller declined paid order',
        status: 'PENDING',
      });

      await Listing.findByIdAndUpdate(order.listing, {
        $set: { status: 'available', buyer: null, sellerConfirmed: false, reservedBy: null, reservedUntil: null },
      });

      await order.save();

      await createNotification({
        user: order.buyer,
        type: 'ORDER_DECLINED',
        title: 'Order Declined & Refund Initiated',
        message: `Your order ${order.orderNumber} for "${order.productTitle}" was declined. A refund of ₹${order.totalAmount} has been initiated.`,
        link: `/orders/${order._id}`,
      });

      return res.status(200).json({ success: true, message: 'Order declined and refund initiated.', data: order });
    }

    // Standard transition
    order.orderStatus = nextStatus;
    order.statusHistory.push({
      status: nextStatus,
      note: note || `Order updated to ${nextStatus.replace(/_/g, ' ')}.`,
    });

    if (nextStatus === 'CANCELLED') {
      await Listing.findByIdAndUpdate(order.listing, {
        $set: { status: 'available', reservedBy: null, reservedUntil: null },
      });
    } else if (nextStatus === 'COMPLETED') {
      await Listing.findByIdAndUpdate(order.listing, {
        $set: {
          status: 'sold',
          sellerConfirmed: true,
          buyer: order.buyer,
          reservedBy: null,
          reservedUntil: null,
        },
      });
    }

    await order.save();

    // Emit in-app notifications
    if (nextStatus === 'CONFIRMED') {
      await createNotification({
        user: order.buyer,
        type: 'ORDER_ACCEPTED',
        title: 'Order Accepted by Seller',
        message: `Seller accepted your order ${order.orderNumber} for "${order.productTitle}".`,
        link: `/orders/${order._id}`,
      });
    } else if (nextStatus === 'READY_FOR_PICKUP') {
      await createNotification({
        user: order.buyer,
        type: 'READY_FOR_PICKUP',
        title: 'Order Ready for Pickup',
        message: `Your item "${order.productTitle}" is ready for pickup at ${order.pickupLocation}.`,
        link: `/orders/${order._id}`,
      });
    } else if (nextStatus === 'COMPLETED') {
      await createNotification({
        user: order.buyer,
        type: 'ORDER_COMPLETED',
        title: 'Order Completed',
        message: `Handover confirmed for "${order.productTitle}" (${order.orderNumber}).`,
        link: `/orders/${order._id}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${nextStatus}`,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCheckoutOrders,
  getMyPurchases,
  getMySales,
  getOrderById,
  updateOrderStatus,
};
