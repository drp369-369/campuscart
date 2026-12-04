const mongoose = require('mongoose');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Listing = require('../models/Listing');
const Cart = require('../models/Cart');
const Promotion = require('../models/Promotion');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const {
  isRazorpayConfigured,
  isTestMode,
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyWebhookSignature,
} = require('../utils/razorpayHelper');
const { createNotification } = require('../utils/notificationHelper');

// @desc    Create a Razorpay payment order for pending CampusCart order(s)
// @route   POST /api/payments/create-order
// @access  Private
const createPaymentOrder = async (req, res, next) => {
  try {
    const { orderIds } = req.body;

    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Order IDs are required.' });
    }

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        gatewayConfigured: false,
        message:
          'Razorpay payment gateway is not configured on the server yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env to process payments.',
      });
    }

    const orders = await Order.find({
      _id: { $in: orderIds },
      buyer: req.user._id,
      orderStatus: 'PENDING_PAYMENT',
    });

    if (orders.length !== orderIds.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more orders are invalid, expired, or already processed.',
      });
    }

    const totalAmountINR = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalFeeINR = orders.reduce((sum, o) => sum + o.platformFee, 0);
    const amountInPaise = Math.round(totalAmountINR * 100);

    const rzOrder = await createRazorpayOrder({
      amountInPaise,
      currency: 'INR',
      receipt: orders[0].orderNumber,
      notes: {
        buyerId: req.user._id.toString(),
        orderIds: orders.map((o) => o._id.toString()).join(','),
      },
    });

    await Payment.create({
      user: req.user._id,
      paymentType: 'ORDER',
      referenceId: orders[0]._id,
      gatewayOrderId: rzOrder.id,
      amount: totalAmountINR,
      platformFee: totalFeeINR,
      currency: 'INR',
      status: 'CREATED',
      isTestMode: isTestMode(),
    });

    await Order.updateMany(
      { _id: { $in: orders.map((o) => o._id) } },
      { $set: { gatewayOrderId: rzOrder.id } }
    );

    return res.status(201).json({
      success: true,
      gatewayConfigured: true,
      isTestMode: isTestMode(),
      data: {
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

// @desc    Verify Razorpay payment signature and confirm order(s)
// @route   POST /api/payments/verify
// @access  Private
const verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing Razorpay payment verification parameters.',
      });
    }

    const payment = await Payment.findOne({ gatewayOrderId: razorpay_order_id });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    if (payment.status === 'PAID' && payment.signatureVerified) {
      const existingOrders = await Order.find({ gatewayOrderId: razorpay_order_id });
      return res.status(200).json({
        success: true,
        message: 'Payment already verified.',
        data: { payment, orders: existingOrders },
      });
    }

    const isValid = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!isValid) {
      payment.status = 'FAILED';
      payment.failureReason = 'Invalid cryptographic payment signature';
      await payment.save();

      const failedOrders = await Order.find({ gatewayOrderId: razorpay_order_id });
      for (const ord of failedOrders) {
        ord.paymentStatus = 'FAILED';
        ord.orderStatus = 'PAYMENT_FAILED';
        ord.statusHistory.push({ status: 'PAYMENT_FAILED', note: 'Payment signature verification failed.' });
        await ord.save();
        await Listing.findByIdAndUpdate(ord.listing, {
          $set: { status: 'available', reservedBy: null, reservedUntil: null },
        });
      }

      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed.',
      });
    }

    payment.gatewayPaymentId = razorpay_payment_id;
    payment.gatewaySignature = razorpay_signature;
    payment.signatureVerified = true;
    payment.status = 'PAID';
    await payment.save();

    // Update linked orders if paymentType === 'ORDER'
    let updatedOrders = [];
    if (payment.paymentType === 'ORDER') {
      const orders = await Order.find({ gatewayOrderId: razorpay_order_id });
      const listingIds = [];

      for (const order of orders) {
        order.paymentStatus = 'PAID';
        order.orderStatus = 'PAID';
        order.gatewayPaymentId = razorpay_payment_id;
        order.statusHistory.push({
          status: 'PAID',
          note: `Payment verified (${payment.isTestMode ? 'Test Mode' : 'Live'} ID: ${razorpay_payment_id}).`,
        });
        await order.save();
        updatedOrders.push(order);
        listingIds.push(order.listing);

        await Listing.findByIdAndUpdate(order.listing, {
          $set: {
            status: 'pending_confirmation',
            buyer: order.buyer,
            reservedBy: null,
            reservedUntil: null,
          },
        });

        await createNotification({
          user: order.buyer,
          type: 'PAYMENT_SUCCESS',
          title: 'Payment Successful',
          message: `Payment of ₹${order.totalAmount} verified for "${order.productTitle}" (${order.orderNumber}).`,
          link: `/orders/${order._id}`,
        });

        await createNotification({
          user: order.seller,
          type: 'NEW_ORDER',
          title: 'New Paid Order Received',
          message: `A student paid ₹${order.productPrice} for "${order.productTitle}" (${order.orderNumber}). Please accept and prepare for pickup.`,
          link: '/orders/sales',
        });
      }

      // Clear purchased listings from buyer's cart
      await Cart.findOneAndUpdate(
        { user: payment.user },
        { $pull: { items: { listing: { $in: listingIds } } } }
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified successfully.',
      data: { payment, orders: updatedOrders },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Razorpay Webhook Handler (idempotent)
// @route   POST /api/payments/webhook
// @access  Public (Verified by Razorpay Webhook Signature)
const handleWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body);

    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }

    const eventId = req.headers['x-razorpay-event-id'] || `${req.body?.event}_${req.body?.payload?.payment?.entity?.id}`;
    const eventType = req.body?.event;
    const entity = req.body?.payload?.payment?.entity;

    if (!entity || !entity.order_id) {
      return res.status(200).json({ success: true, message: 'Webhook acknowledged (no order_id).' });
    }

    const payment = await Payment.findOne({ gatewayOrderId: entity.order_id });
    if (!payment) {
      return res.status(200).json({ success: true, message: 'Payment record not found; ignored.' });
    }

    // Idempotency guard
    if (payment.processedWebhookIds.includes(eventId)) {
      return res.status(200).json({ success: true, message: 'Duplicate webhook ignored.' });
    }

    payment.processedWebhookIds.push(eventId);

    if (eventType === 'payment.captured' && payment.status !== 'PAID') {
      payment.status = 'PAID';
      payment.gatewayPaymentId = entity.id;
      payment.signatureVerified = true;
      await payment.save();

      if (payment.paymentType === 'ORDER') {
        const orders = await Order.find({ gatewayOrderId: entity.order_id });
        for (const order of orders) {
          if (order.orderStatus === 'PENDING_PAYMENT') {
            order.paymentStatus = 'PAID';
            order.orderStatus = 'PAID';
            order.gatewayPaymentId = entity.id;
            order.statusHistory.push({ status: 'PAID', note: 'Confirmed via Razorpay webhook.' });
            await order.save();
          }
        }
      } else if (payment.paymentType === 'PROMOTION') {
        const promo = await Promotion.findById(payment.referenceId);
        if (promo && !promo.isActive) {
          const expiresAt = new Date(Date.now() + promo.days * 24 * 60 * 60 * 1000);
          promo.paymentStatus = 'PAID';
          promo.isActive = true;
          promo.startsAt = new Date();
          promo.expiresAt = expiresAt;
          await promo.save();
          await Listing.findByIdAndUpdate(promo.listing, { $set: { isPromoted: true, promotionExpiresAt: expiresAt } });
        }
      } else if (payment.paymentType === 'SUBSCRIPTION') {
        const sub = await Subscription.findById(payment.referenceId);
        if (sub && sub.status !== 'ACTIVE') {
          const renewsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
          sub.paymentStatus = 'PAID';
          sub.status = 'ACTIVE';
          sub.startedAt = new Date();
          sub.renewsAt = renewsAt;
          await sub.save();
          await User.findByIdAndUpdate(sub.user, {
            $set: { isPro: true, proExpiresAt: renewsAt },
            $inc: { proCredits: sub.creditsGranted || 2 },
          });
        }
      }
    } else if (eventType === 'payment.failed' && payment.status === 'CREATED') {
      payment.status = 'FAILED';
      payment.failureReason = entity.error_description || 'Payment failed at gateway';
      await payment.save();
    } else {
      await payment.save();
    }

    return res.status(200).json({ success: true, received: true });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  handleWebhook,
};
