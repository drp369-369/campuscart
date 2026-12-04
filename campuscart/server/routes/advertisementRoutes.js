const express = require('express');
const router = express.Router();
const {
  applyAdvertisement,
  getActiveAdvertisements,
} = require('../controllers/advertisementController');

router.post('/apply', applyAdvertisement);
router.get('/active', getActiveAdvertisements);

module.exports = router;
