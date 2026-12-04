const express = require('express');
const router = express.Router();
const {
  createPaymentOrder,
  verifyPayment,
  submitPaymentProof,
  handleWebhook,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/create-order', protect, createPaymentOrder);
router.post('/verify', protect, verifyPayment);
router.post('/submit-proof', protect, submitPaymentProof);
router.post('/webhook', handleWebhook);

module.exports = router;
