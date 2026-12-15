const mongoose = require('mongoose');
const memberSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  role: { type: String, required: true, trim: true },
  dailyCapacityHours: { type: Number, required: true, min: 1, max: 24 },
  // Updated inside allocation transactions to serialize concurrent bookings per member.
  capacityVersion: { type: Number, default: 0 }
}, { timestamps: true });
module.exports = mongoose.model('Member', memberSchema);
