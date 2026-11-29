const mongoose = require('mongoose');

const doctorProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  specialisation: { type: String, required: true },
  weeklyAvailability: [{
    dayOfWeek: { type: String, required: true },
    timeSlots: [{ type: String }] // e.g., ["09:00", "10:00", "11:00"]
  }]
}, { timestamps: true });

module.exports = mongoose.model('DoctorProfile', doctorProfileSchema);
