const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Listing = require('../models/Listing');
const { DEMO_CARTS, DEMO_LISTINGS } = require('../config/demoStore');
const { getPlatformConfig, releaseExpiredReservations } = require('../utils/notificationHelper');

// @desc    Get logged-in user's shopping cart
// @route   GET /api/cart
// @access  Private
const getCart = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const userId = req.user._id.toString();
      const ids = DEMO_CARTS[userId] || [];
      const items = ids
        .map((id) => DEMO_LISTINGS.find((l) => l._id.toString() === id.toString()))
        .filter(Boolean)
        .map((listing) => ({ listing, quantity: 1 }));
      const availableItems = items.filter((i) => i.listing.status === 'available');
      const subtotal = availableItems.reduce((sum, i) => sum + (i.listing.price || 0), 0);
      const serviceFeePercent = 2;
      const serviceFee = Math.round((subtotal * serviceFeePercent) / 100);
      return res.status(200).json({
        success: true,
        data: {
          items,
          subtotal,
          serviceFeePercent,
          serviceFee,
          totalAmount: subtotal + serviceFee,
        },
      });
    }

    await releaseExpiredReservations();
    const config = await getPlatformConfig();

    let cart = await Cart.findOne({ user: req.user._id }).populate({
      path: 'items.listing',
      populate: { path: 'seller', select: 'name email campus' },
    });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const validItems = cart.items.filter((item) => item.listing !== null);
    if (validItems.length !== cart.items.length) {
      cart.items = validItems.map((i) => ({ listing: i.listing._id, quantity: 1, addedAt: i.addedAt }));
      await cart.save();
    }

    const availableItems = validItems.filter((item) => item.listing.status === 'available');
    const subtotal = availableItems.reduce((sum, item) => sum + (item.listing.price || 0), 0);
    const serviceFee = Math.round((subtotal * config.serviceFeePercent) / 100);
    const totalAmount = subtotal + serviceFee;

    return res.status(200).json({
      success: true,
      data: {
        items: validItems,
        subtotal,
        serviceFeePercent: config.serviceFeePercent,
        serviceFee,
        totalAmount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a unique listing to cart (quantity 1)
// @route   POST /api/cart/items
// @access  Private
const addToCart = async (req, res, next) => {
  try {
    const { listingId } = req.body;
    if (!listingId) {
      return res.status(400).json({ success: false, message: 'Listing ID is required' });
    }

    if (mongoose.connection.readyState !== 1) {
      const userId = req.user._id.toString();
      const listing = DEMO_LISTINGS.find((l) => l._id.toString() === listingId.toString());
      if (!listing) {
        return res.status(404).json({ success: false, message: 'Product listing not found' });
      }
      if ((listing.seller?._id || listing.seller)?.toString() === userId) {
        return res.status(400).json({ success: false, message: 'You cannot add your own listing to the cart.' });
      }
      if (listing.status !== 'available') {
        return res.status(400).json({
          success: false,
          message: `This item is currently ${listing.status.replace('_', ' ')} and cannot be added to cart.`,
        });
      }
      if (!DEMO_CARTS[userId]) DEMO_CARTS[userId] = [];
      if (!DEMO_CARTS[userId].includes(listing._id.toString())) {
        DEMO_CARTS[userId].push(listing._id.toString());
      }
      return res.status(201).json({ success: true, message: 'Added to CampusCart!' });
    }

    await releaseExpiredReservations();

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Product listing not found' });
    }

    if (listing.seller.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot add your own listing to the cart.' });
    }

    if (listing.status !== 'available') {
      return res.status(400).json({
        success: false,
        message: `This item is currently ${listing.status.replace('_', ' ')} and cannot be added to cart.`,
      });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const alreadyInCart = cart.items.some((i) => i.listing.toString() === listingId.toString());
    if (alreadyInCart) {
      return res.status(200).json({
        success: true,
        message: 'Item is already in your cart (unique listing, max quantity 1).',
      });
    }

    cart.items.push({ listing: listing._id, quantity: 1 });
    await cart.save();

    return res.status(201).json({
      success: true,
      message: 'Added to CampusCart!',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a listing from cart
// @route   DELETE /api/cart/items/:id
// @access  Private
const removeFromCart = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const userId = req.user._id.toString();
      if (DEMO_CARTS[userId]) {
        DEMO_CARTS[userId] = DEMO_CARTS[userId].filter((id) => id.toString() !== req.params.id.toString());
      }
      return res.status(200).json({ success: true, message: 'Item removed from cart' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    cart.items = cart.items.filter((i) => i.listing.toString() !== req.params.id.toString());
    await cart.save();

    return res.status(200).json({
      success: true,
      message: 'Item removed from cart',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  removeFromCart,
};
