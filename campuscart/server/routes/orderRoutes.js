const express = require('express');
const router = express.Router();
const {
  createCheckoutOrders,
  getMyPurchases,
  getMySales,
  getOrderById,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.post('/checkout', createCheckoutOrders);
router.get('/my-purchases', getMyPurchases);
router.get('/my-sales', getMySales);
router.get('/:id', getOrderById);
router.patch('/:id/status', updateOrderStatus);

module.exports = router;
