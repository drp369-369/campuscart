const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const { DEMO_NOTIFICATIONS } = require('../config/demoStore');

// @desc    Get logged-in user's notifications
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const userNotifs = DEMO_NOTIFICATIONS.filter(
        (n) => n.user.toString() === req.user._id.toString()
      ).slice(0, 30);
      const unreadCount = userNotifs.filter((n) => !n.isRead).length;
      return res.status(200).json({ success: true, unreadCount, data: userNotifs });
    }

    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30);

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return res.status(200).json({
      success: true,
      unreadCount,
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const found = DEMO_NOTIFICATIONS.find(
        (n) => n._id.toString() === req.params.id.toString() && n.user.toString() === req.user._id.toString()
      );
      if (found) found.isRead = true;
      return res.status(200).json({ success: true });
    }

    await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { isRead: true } }
    );

    return res.status(200).json({ success: true, message: 'Notification marked as read.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
const markAllRead = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      DEMO_NOTIFICATIONS.forEach((n) => {
        if (n.user.toString() === req.user._id.toString()) n.isRead = true;
      });
      return res.status(200).json({ success: true });
    }

    await Notification.updateMany({ user: req.user._id, isRead: false }, { $set: { isRead: true } });

    return res.status(200).json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllRead,
};
