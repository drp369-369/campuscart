const mongoose = require('mongoose');
const Advertisement = require('../models/Advertisement');
const { getPlatformConfig } = require('../utils/notificationHelper');

// @desc    Submit a campus business advertising enquiry
// @route   POST /api/advertisements/apply
// @access  Public (or logged-in user)
const applyAdvertisement = async (req, res, next) => {
  try {
    const {
      businessName,
      category,
      contactEmail,
      contactPhone = '',
      headline,
      description,
      targetUrl = '',
      imageUrl = '',
      packageId,
    } = req.body;

    if (!businessName || !category || !contactEmail || !headline || !description || !packageId) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required advertisement application fields.',
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database connection required.' });
    }

    const config = await getPlatformConfig();
    const pkg = config.adPackages.find((p) => p.id === packageId);
    if (!pkg) {
      return res.status(400).json({ success: false, message: 'Invalid advertising package selected.' });
    }

    const ad = await Advertisement.create({
      businessName: businessName.trim(),
      category,
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      headline: headline.trim(),
      description: description.trim(),
      targetUrl: targetUrl.trim(),
      imageUrl: imageUrl.trim(),
      packageId: pkg.id,
      packagePrice: pkg.price,
      paymentStatus: 'UNPAID',
      status: 'PENDING_APPROVAL',
      submittedBy: req.user ? req.user._id : null,
    });

    return res.status(201).json({
      success: true,
      message: 'Advertising application submitted! An administrator will review and approve it shortly.',
      data: ad,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get active approved campus advertisements
// @route   GET /api/advertisements/active
// @access  Public
const getActiveAdvertisements = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ success: true, data: [] });
    }

    const now = new Date();
    const ads = await Advertisement.find({
      status: 'APPROVED',
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .sort({ createdAt: -1 })
      .limit(4);

    return res.status(200).json({ success: true, count: ads.length, data: ads });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  applyAdvertisement,
  getActiveAdvertisements,
};
