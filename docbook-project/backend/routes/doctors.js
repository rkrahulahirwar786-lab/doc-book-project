const express = require('express');
const DoctorProfile = require('../models/DoctorProfile');
const Appointment = require('../models/Appointment');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/auth');
const { parseDate, dayName, WEEKDAYS_ALL } = require('../utils/dates');

const router = express.Router();
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// GET /api/doctors?specialisation=cardio
router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.specialisation) {
    const esc = String(req.query.specialisation).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.specialisation = new RegExp(esc, 'i');
  }
  // Public endpoint: expose the doctor's name only (not email).
  res.json(await DoctorProfile.find(filter).populate('user', 'name'));
}));

// GET /api/doctors/me  -> the logged-in doctor's own profile
router.get('/me', protect, authorize('Doctor'), asyncHandler(async (req, res) => {
  const profile = await DoctorProfile.findOne({ user: req.user._id });
  if (!profile) return res.status(404).json({ message: 'Doctor profile not found' });
  res.json(profile);
}));

// PUT /api/doctors/me/availability  { weeklyAvailability: [{ dayOfWeek, timeSlots: ['09:00', ...] }] }
router.put('/me/availability', protect, authorize('Doctor'), asyncHandler(async (req, res) => {
  const input = req.body.weeklyAvailability;
  if (!Array.isArray(input)) return res.status(400).json({ message: 'weeklyAvailability must be an array' });

  const seen = new Set();
  const cleaned = [];
  for (const entry of input) {
    const day = entry && entry.dayOfWeek;
    if (!WEEKDAYS_ALL.includes(day)) return res.status(400).json({ message: `Invalid day: ${day}` });
    if (seen.has(day)) return res.status(400).json({ message: `Duplicate day: ${day}` });
    seen.add(day);
    const slots = Array.isArray(entry.timeSlots) ? entry.timeSlots : [];
    if (!slots.every((s) => typeof s === 'string' && TIME_RE.test(s))) {
      return res.status(400).json({ message: `Time slots for ${day} must be HH:MM (24h)` });
    }
    const timeSlots = [...new Set(slots)].sort();
    if (timeSlots.length) cleaned.push({ dayOfWeek: day, timeSlots }); // no slots = day off
  }

  const profile = await DoctorProfile.findOneAndUpdate(
    { user: req.user._id },
    { weeklyAvailability: cleaned },
    { new: true, runValidators: true }
  );
  if (!profile) return res.status(404).json({ message: 'Doctor profile not found' });
  res.json(profile);
}));

// GET /api/doctors/:id/slots?date=YYYY-MM-DD  -> free slots for that day
router.get('/:id/slots', asyncHandler(async (req, res) => {
  const date = parseDate(req.query.date);
  if (!date) return res.status(400).json({ message: 'date must be YYYY-MM-DD' });

  const doctor = await DoctorProfile.findById(req.params.id);
  if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

  const day = doctor.weeklyAvailability.find((d) => d.dayOfWeek === dayName(date));
  const all = day ? day.timeSlots : [];
  const taken = await Appointment.find({ doctor: doctor._id, date, status: 'booked' }).distinct('timeSlot');
  res.json({ date: req.query.date, slots: all.filter((s) => !taken.includes(s)) });
}));

module.exports = router;
