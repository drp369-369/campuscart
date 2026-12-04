const Notification = require('../models/Notification');
const PlatformConfig = require('../models/PlatformConfig');
const Listing = require('../models/Listing');
const mongoose = require('mongoose');

const DEFAULT_PROMO_PACKAGES = [
  { id: '7_DAYS', label: '7 Days Boost', days: 7, price: 29 },
  { id: '15_DAYS', label: '15 Days Spotlight', days: 15, price: 39 },
  { id: '30_DAYS', label: '30 Days Featured', days: 30, price: 49 },
];

const DEFAULT_AD_PACKAGES = [
  { id: 'STARTER', name: 'Starter Campus Banner', price: 499, days: 30 },
  { id: 'GROWTH', name: 'Growth Sponsored Slot', price: 999, days: 30 },
  { id: 'PREMIUM', name: 'Premium Campus Partner', price: 1999, days: 30 },
];

const { DEMO_NOTIFICATIONS } = require('../config/demoStore');

const createNotification = async ({ user, type = 'GENERAL', title, message, link = '/' }) => {
  try {
    if (!user) return null;
    if (mongoose.connection.readyState !== 1) {
      const notif = {
        _id: new mongoose.Types.ObjectId().toString(),
        user: user._id ? user._id.toString() : user.toString(),
        type,
        title,
        message,
        link,
        isRead: false,
        createdAt: new Date(),
      };
      DEMO_NOTIFICATIONS.unshift(notif);
      return notif;
    }
    return await Notification.create({ user, type, title, message, link });
  } catch (err) {
    console.error('Notification creation error:', err.message);
    return null;
  }
};

const getPlatformConfig = async () => {
  if (mongoose.connection.readyState !== 1) {
    return {
      serviceFeePercent: 2,
      reservationMinutes: 15,
      proMonthlyPrice: 99,
      promotionPackages: DEFAULT_PROMO_PACKAGES,
      adPackages: DEFAULT_AD_PACKAGES,
    };
  }

  let config = await PlatformConfig.findOne({ key: 'default' });
  if (!config) {
    config = await PlatformConfig.create({
      key: 'default',
      serviceFeePercent: 2,
      reservationMinutes: 15,
      proMonthlyPrice: 99,
      promotionPackages: DEFAULT_PROMO_PACKAGES,
      adPackages: DEFAULT_AD_PACKAGES,
    });
  }
  return config;
};

/**
 * Release expired checkout reservations so listings become available again.
 */
const releaseExpiredReservations = async () => {
  if (mongoose.connection.readyState !== 1) return;
  try {
    const now = new Date();
    await Listing.updateMany(
      { status: 'reserved', reservedUntil: { $lt: now } },
      { $set: { status: 'available', reservedBy: null, reservedUntil: null } }
    );
  } catch (err) {
    console.error('Release expired reservations error:', err.message);
  }
};

module.exports = {
  createNotification,
  getPlatformConfig,
  releaseExpiredReservations,
  DEFAULT_PROMO_PACKAGES,
  DEFAULT_AD_PACKAGES,
};
