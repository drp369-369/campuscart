const mongoose = require('mongoose');
const Listing = require('../models/Listing');
const { DEMO_LISTINGS } = require('../config/demoStore');

// @desc    Get all listings (available, pending_confirmation, and sold; supports search & category)
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
  try {
    const { search, category } = req.query;

    if (mongoose.connection.readyState === 1) {
      try {
        let query = {};

        if (search && search.trim() !== '') {
          query.title = { $regex: search.trim(), $options: 'i' };
        }

        if (category && category.trim() !== '' && category.toLowerCase() !== 'all') {
          query.category = category.trim();
        }

        const products = await Listing.find(query)
          .populate('seller', 'name email campus')
          .populate('buyer', 'name email campus')
          .sort({ createdAt: -1 });

        return res.status(200).json({
          success: true,
          count: products.length,
          data: products,
        });
      } catch (dbErr) {
        console.warn('Live DB query error, using seed fallback:', dbErr.message);
      }
    }

    let filtered = [...DEMO_LISTINGS];
    if (category && category.trim() !== '' && category.toLowerCase() !== 'all') {
      filtered = filtered.filter(
        (p) => p.category.toLowerCase() === category.trim().toLowerCase()
      );
    }
    if (search && search.trim() !== '') {
      const term = search.trim().toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term)
      );
    }

    return res.status(200).json({
      success: true,
      count: filtered.length,
      data: filtered,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single listing by ID
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState === 1) {
      try {
        const product = await Listing.findById(id)
          .populate('seller', 'name email campus')
          .populate('buyer', 'name email campus');

        if (product) {
          return res.status(200).json({
            success: true,
            data: product,
          });
        }
      } catch (dbErr) {
        // Fall through to demo list
      }
    }

    const found = DEMO_LISTINGS.find((p) => p._id.toString() === id.toString());
    if (found) {
      return res.status(200).json({
        success: true,
        data: found,
      });
    }

    return res.status(404).json({
      success: false,
      message: 'Product listing not found',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in user's selling, purchase, and enquiry history
// @route   GET /api/products/my/history
// @access  Private
const getUserHistory = async (req, res, next) => {
  try {
    const userId = req.user._id.toString();

    if (mongoose.connection.readyState === 1) {
      const [selling, purchased, enquired] = await Promise.all([
        Listing.find({ seller: req.user._id })
          .populate('seller', 'name email campus')
          .populate('buyer', 'name email campus')
          .sort({ createdAt: -1 }),
        Listing.find({ buyer: req.user._id })
          .populate('seller', 'name email campus')
          .populate('buyer', 'name email campus')
          .sort({ updatedAt: -1 }),
        Listing.find({ 'enquiries.user': req.user._id })
          .populate('seller', 'name email campus')
          .populate('buyer', 'name email campus')
          .sort({ createdAt: -1 }),
      ]);

      return res.status(200).json({
        success: true,
        data: { selling, purchased, enquired },
      });
    }

    const selling = DEMO_LISTINGS.filter(
      (p) => (p.seller?._id || p.seller)?.toString() === userId
    );
    const purchased = DEMO_LISTINGS.filter(
      (p) => (p.buyer?._id || p.buyer)?.toString() === userId
    );
    const enquired = DEMO_LISTINGS.filter(
      (p) => Array.isArray(p.enquiries) && p.enquiries.some((e) => e.user?.toString() === userId)
    );

    return res.status(200).json({
      success: true,
      data: { selling, purchased, enquired },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new product listing
// @route   POST /api/products
// @access  Private (Authenticated users only)
const createProduct = async (req, res, next) => {
  try {
    const {
      title,
      description,
      price,
      category,
      condition,
      imageUrl,
      campus,
    } = req.body;

    if (
      !title ||
      !description ||
      price === undefined ||
      !category ||
      !condition ||
      !imageUrl ||
      !campus
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields to publish your listing',
      });
    }

    const numericPrice = Number(price);
    if (isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'Price must be a valid positive number',
      });
    }

    if (mongoose.connection.readyState === 1) {
      const listing = await Listing.create({
        title: title.trim(),
        description: description.trim(),
        price: numericPrice,
        category,
        condition,
        imageUrl: imageUrl.trim(),
        campus: campus.trim(),
        seller: req.user._id,
        status: 'available',
        sellerConfirmed: false,
        enquiries: [],
      });

      const populatedListing = await Listing.findById(listing._id)
        .populate('seller', 'name email campus')
        .populate('buyer', 'name email campus');

      return res.status(201).json({
        success: true,
        message: 'Product listing published successfully',
        data: populatedListing,
      });
    }

    const newListing = {
      _id: new mongoose.Types.ObjectId().toString(),
      title: title.trim(),
      description: description.trim(),
      price: numericPrice,
      category,
      condition,
      imageUrl: imageUrl.trim(),
      campus: campus.trim(),
      seller: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        campus: req.user.campus,
      },
      buyer: null,
      sellerConfirmed: false,
      enquiries: [],
      status: 'available',
      createdAt: new Date(),
    };
    DEMO_LISTINGS.unshift(newListing);

    return res.status(201).json({
      success: true,
      message: 'Product listing published successfully',
      data: newListing,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Record a student enquiry for a product
// @route   POST /api/products/:id/enquire
// @access  Private
const enquireProduct = async (req, res, next) => {
  try {
    const userId = req.user._id.toString();

    if (mongoose.connection.readyState === 1) {
      const listing = await Listing.findById(req.params.id);
      if (!listing) {
        return res.status(404).json({ success: false, message: 'Listing not found' });
      }
      if (listing.seller.toString() === userId) {
        return res.status(400).json({ success: false, message: 'You cannot enquire on your own listing.' });
      }
      if (listing.status === 'sold') {
        return res.status(400).json({ success: false, message: 'This item is already sold out.' });
      }

      const alreadyEnquired = listing.enquiries.some((e) => e.user?.toString() === userId);
      if (!alreadyEnquired) {
        listing.enquiries.push({
          user: req.user._id,
          name: req.user.name,
          email: req.user.email,
        });
        await listing.save();
      }

      const populated = await Listing.findById(listing._id)
        .populate('seller', 'name email campus')
        .populate('buyer', 'name email campus');

      return res.status(200).json({
        success: true,
        message: alreadyEnquired ? 'Enquiry already recorded' : 'Enquiry sent! Seller can see your interest.',
        data: populated,
      });
    }

    const demoItem = DEMO_LISTINGS.find((p) => p._id.toString() === req.params.id.toString());
    if (!demoItem) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }
    if ((demoItem.seller?._id || demoItem.seller)?.toString() === userId) {
      return res.status(400).json({ success: false, message: 'You cannot enquire on your own listing.' });
    }
    if (demoItem.status === 'sold') {
      return res.status(400).json({ success: false, message: 'This item is already sold out.' });
    }

    const alreadyEnquired = demoItem.enquiries.some((e) => e.user?.toString() === userId);
    if (!alreadyEnquired) {
      demoItem.enquiries.push({
        user: req.user._id,
        name: req.user.name,
        email: req.user.email,
        createdAt: new Date(),
      });
    }

    return res.status(200).json({
      success: true,
      message: alreadyEnquired ? 'Enquiry already recorded' : 'Enquiry sent! Seller can see your interest.',
      data: demoItem,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request to purchase an available product (awaits seller confirmation)
// @route   POST /api/products/:id/purchase
// @access  Private
const purchaseProduct = async (req, res, next) => {
  try {
    const userId = req.user._id.toString();

    if (mongoose.connection.readyState === 1) {
      const listing = await Listing.findById(req.params.id);
      if (!listing) {
        return res.status(404).json({ success: false, message: 'Listing not found' });
      }
      if (listing.seller.toString() === userId) {
        return res.status(400).json({ success: false, message: 'You cannot purchase your own listing.' });
      }
      if (listing.status !== 'available') {
        return res.status(400).json({
          success: false,
          message: listing.status === 'sold' ? 'This item is already sold out.' : 'Purchase already requested by a student.',
        });
      }

      listing.status = 'pending_confirmation';
      listing.buyer = req.user._id;
      listing.sellerConfirmed = false;

      if (!listing.enquiries.some((e) => e.user?.toString() === userId)) {
        listing.enquiries.push({
          user: req.user._id,
          name: req.user.name,
          email: req.user.email,
        });
      }

      await listing.save();

      const populated = await Listing.findById(listing._id)
        .populate('seller', 'name email campus')
        .populate('buyer', 'name email campus');

      return res.status(200).json({
        success: true,
        message: 'Purchase request sent! Waiting for seller confirmation.',
        data: populated,
      });
    }

    const demoItem = DEMO_LISTINGS.find((p) => p._id.toString() === req.params.id.toString());
    if (!demoItem) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }
    if ((demoItem.seller?._id || demoItem.seller)?.toString() === userId) {
      return res.status(400).json({ success: false, message: 'You cannot purchase your own listing.' });
    }
    if (demoItem.status !== 'available') {
      return res.status(400).json({
        success: false,
        message: demoItem.status === 'sold' ? 'This item is already sold out.' : 'Purchase already requested by a student.',
      });
    }

    demoItem.status = 'pending_confirmation';
    demoItem.buyer = {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      campus: req.user.campus,
    };
    demoItem.sellerConfirmed = false;
    if (!demoItem.enquiries.some((e) => e.user?.toString() === userId)) {
      demoItem.enquiries.push({
        user: req.user._id,
        name: req.user.name,
        email: req.user.email,
        createdAt: new Date(),
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Purchase request sent! Waiting for seller confirmation.',
      data: demoItem,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Seller confirms purchase and marks product as Sold Out
// @route   POST /api/products/:id/confirm
// @access  Private (Seller only)
const confirmPurchase = async (req, res, next) => {
  try {
    const userId = req.user._id.toString();

    if (mongoose.connection.readyState === 1) {
      const listing = await Listing.findById(req.params.id);
      if (!listing) {
        return res.status(404).json({ success: false, message: 'Listing not found' });
      }
      if (listing.seller.toString() !== userId && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only the seller can confirm this sale.' });
      }

      listing.status = 'sold';
      listing.sellerConfirmed = true;
      await listing.save();

      const populated = await Listing.findById(listing._id)
        .populate('seller', 'name email campus')
        .populate('buyer', 'name email campus');

      return res.status(200).json({
        success: true,
        message: 'Sale confirmed! Product is now marked as Sold Out.',
        data: populated,
      });
    }

    const demoItem = DEMO_LISTINGS.find((p) => p._id.toString() === req.params.id.toString());
    if (!demoItem) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }
    if ((demoItem.seller?._id || demoItem.seller)?.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Only the seller can confirm this sale.' });
    }

    demoItem.status = 'sold';
    demoItem.sellerConfirmed = true;

    return res.status(200).json({
      success: true,
      message: 'Sale confirmed! Product is now marked as Sold Out.',
      data: demoItem,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Seller declines purchase request and re-opens listing as Available
// @route   POST /api/products/:id/decline
// @access  Private (Seller only)
const declinePurchase = async (req, res, next) => {
  try {
    const userId = req.user._id.toString();

    if (mongoose.connection.readyState === 1) {
      const listing = await Listing.findById(req.params.id);
      if (!listing) {
        return res.status(404).json({ success: false, message: 'Listing not found' });
      }
      if (listing.seller.toString() !== userId && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only the seller can decline this request.' });
      }

      listing.status = 'available';
      listing.buyer = null;
      listing.sellerConfirmed = false;
      await listing.save();

      const populated = await Listing.findById(listing._id)
        .populate('seller', 'name email campus')
        .populate('buyer', 'name email campus');

      return res.status(200).json({
        success: true,
        message: 'Purchase request declined. Listing is available again.',
        data: populated,
      });
    }

    const demoItem = DEMO_LISTINGS.find((p) => p._id.toString() === req.params.id.toString());
    if (!demoItem) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }
    if ((demoItem.seller?._id || demoItem.seller)?.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Only the seller can decline this request.' });
    }

    demoItem.status = 'available';
    demoItem.buyer = null;
    demoItem.sellerConfirmed = false;

    return res.status(200).json({
      success: true,
      message: 'Purchase request declined. Listing is available again.',
      data: demoItem,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product listing
// @route   PUT /api/products/:id
// @access  Private (Owner only)
const updateProduct = async (req, res, next) => {
  try {
    const updateData = { ...req.body };
    if (updateData.status === 'sold') {
      updateData.sellerConfirmed = true;
    } else if (updateData.status === 'available') {
      updateData.sellerConfirmed = false;
      updateData.buyer = null;
    }

    if (mongoose.connection.readyState === 1) {
      const listing = await Listing.findById(req.params.id);

      if (!listing) {
        return res.status(404).json({
          success: false,
          message: 'Listing not found',
        });
      }

      if (listing.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized. You can only modify your own listings.',
        });
      }

      const updatedListing = await Listing.findByIdAndUpdate(
        req.params.id,
        { $set: updateData },
        { new: true, runValidators: true }
      )
        .populate('seller', 'name email campus')
        .populate('buyer', 'name email campus');

      return res.status(200).json({
        success: true,
        message: 'Listing updated successfully',
        data: updatedListing,
      });
    }

    const index = DEMO_LISTINGS.findIndex((p) => p._id.toString() === req.params.id.toString());
    if (index !== -1) {
      if ((DEMO_LISTINGS[index].seller?._id || DEMO_LISTINGS[index].seller)?.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized. You can only modify your own listings.',
        });
      }
      DEMO_LISTINGS[index] = { ...DEMO_LISTINGS[index], ...updateData };
      return res.status(200).json({
        success: true,
        message: 'Listing updated successfully',
        data: DEMO_LISTINGS[index],
      });
    }

    return res.status(404).json({
      success: false,
      message: 'Listing not found',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a product listing
// @route   DELETE /api/products/:id
// @access  Private (Owner only)
const deleteProduct = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const listing = await Listing.findById(req.params.id);

      if (!listing) {
        return res.status(404).json({
          success: false,
          message: 'Listing not found',
        });
      }

      if (listing.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized. You can only delete your own listings.',
        });
      }

      await Listing.findByIdAndDelete(req.params.id);

      return res.status(200).json({
        success: true,
        message: 'Listing deleted successfully',
      });
    }

    const index = DEMO_LISTINGS.findIndex((p) => p._id.toString() === req.params.id.toString());
    if (index !== -1) {
      if ((DEMO_LISTINGS[index].seller?._id || DEMO_LISTINGS[index].seller)?.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized. You can only delete your own listings.',
        });
      }
      DEMO_LISTINGS.splice(index, 1);
      return res.status(200).json({
        success: true,
        message: 'Listing deleted successfully',
      });
    }

    return res.status(404).json({
      success: false,
      message: 'Listing not found',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  getUserHistory,
  createProduct,
  enquireProduct,
  purchaseProduct,
  confirmPurchase,
  declinePurchase,
  updateProduct,
  deleteProduct,
};
