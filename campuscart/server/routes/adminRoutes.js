const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.use(protect, adminOnly);

router.get('/revenue', getRevenueAnalytics);
router.get('/users', getAllUsers);
router.get('/listings', getAllListings);
router.get('/orders', getAllOrders);
router.get('/payments', getAllPayments);
router.get('/promotions', getAllPromotions);
router.get('/advertisements', getAllAdvertisements);
router.patch('/advertisements/:id', reviewAdvertisement);
router.get('/refunds', getAllRefunds);
router.patch('/refunds/:id', processRefund);
router.patch('/config', updateConfig);

module.exports = router;
