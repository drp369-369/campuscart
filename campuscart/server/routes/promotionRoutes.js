const express = require('express');
const router = express.Router();
const {
  getFeaturedPromotions,
  getMyPromotions,
  createPromotion,
  verifyPromotionPayment,
} = require('../controllers/promotionController');
const { protect } = require('../middleware/authMiddleware');

router.get('/featured', getFeaturedPromotions);
router.get('/my', protect, getMyPromotions);
router.post('/', protect, createPromotion);
router.post('/verify', protect, verifyPromotionPayment);

module.exports = router;
