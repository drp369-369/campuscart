const express = require('express');
const router = express.Router();
const {
  getPlans,
  getMySubscription,
  checkoutSubscription,
  verifySubscriptionPayment,
} = require('../controllers/subscriptionController');
const { protect } = require('../middleware/authMiddleware');

router.get('/plans', getPlans);
router.get('/my', protect, getMySubscription);
router.post('/checkout', protect, checkoutSubscription);
router.post('/verify', protect, verifySubscriptionPayment);

module.exports = router;
