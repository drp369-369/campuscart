const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');

router.get('/my/history', protect, getUserHistory);

router.route('/')
  .get(getProducts)
  .post(protect, createProduct);

router.post('/:id/enquire', protect, enquireProduct);
router.post('/:id/purchase', protect, purchaseProduct);
router.post('/:id/confirm', protect, confirmPurchase);
router.post('/:id/decline', protect, declinePurchase);

router.route('/:id')
  .get(getProductById)
  .put(protect, updateProduct)
  .delete(protect, deleteProduct);

module.exports = router;
