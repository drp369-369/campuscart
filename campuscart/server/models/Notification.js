const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'PAYMENT_SUCCESS',
        'NEW_ORDER',
        'ORDER_ACCEPTED',
        'ORDER_DECLINED',
        'REFUND_INITIATED',
        'READY_FOR_PICKUP',
        'ORDER_COMPLETED',
        'PROMOTION_ACTIVE',
        'PRO_ACTIVE',
        'AD_APPROVED',
        'GENERAL',
      ],
      default: 'GENERAL',
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    link: {
      type: String,
      default: '/',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
