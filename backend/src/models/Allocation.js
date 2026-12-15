const mongoose = require('mongoose');
const allocationSchema = new mongoose.Schema({
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  hoursPerDay: { type: Number, required: true, min: 0.01, max: 24 }
}, { timestamps: true });
module.exports = mongoose.model('Allocation', allocationSchema);
