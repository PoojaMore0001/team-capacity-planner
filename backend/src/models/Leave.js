const mongoose = require('mongoose');
const leaveSchema = new mongoose.Schema(
  {
      memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
      startDate: { type: String, required: true },
      endDate: { type: String, required: true },
      reason: { type: String, default: 'Personal leave', trim: true }
 }, 
 {
   timestamps: true 
  });
module.exports = mongoose.model('Leave', leaveSchema);
