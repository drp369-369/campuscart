const mongoose = require('mongoose');

const platformConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    serviceFeePercent: {
      type: Number,
      default: 2,
      min: 0,
      max: 20,
    },
    reservationMinutes: {
      type: Number,
      default: 15,
      min: 5,
      max: 60,
    },
    proMonthlyPrice: {
      type: Number,
      default: 99,
    },
    promotionPackages: [
      {
        id: String,
        label: String,
        days: Number,
        price: Number,
      },
    ],
    adPackages: [
      {
        id: String,
        name: String,
        price: Number,
        days: Number,
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('PlatformConfig', platformConfigSchema);
