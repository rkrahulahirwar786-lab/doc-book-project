const express = require('express');
const Appointment = require('../models/Appointment');
const DoctorProfile = require('../models/DoctorProfile');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/auth');
const { parseDate, dayName, utcToday } = require('../utils/dates');

const router = express.Router();
router.use(protect);

// Returns an error message if `timeSlot` on `date` is not offered by the doctor / is in the past, else null.
function slotProblem(doctor, date, timeSlot) {
  if (date < utcToday(-1)) return 'Cannot book a past date';
  const day = doctor.weeklyAvailability.find((d) => d.dayOfWeek === dayName(date));
  if (!day || !day.timeSlots.includes(timeSlot)) return 'Doctor is not available at that time';
  return null;
}

// POST /api/appointments  { doctor, date: 'YYYY-MM-DD', timeSlot: '09:00' }
router.post('/', authorize('Patient'), asyncHandler(async (req, res) => {
  const { doctor: doctorId, date: dateStr, timeSlot } = req.body;
  const date = parseDate(dateStr);
  if (!doctorId || !date || !timeSlot) return res.status(400).json({ message: 'doctor, date (YYYY-MM-DD) and timeSlot are required' });

  const doctor = await DoctorProfile.findById(doctorId);
  if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

  const problem = slotProblem(doctor, date, timeSlot);
  if (problem) return res.status(400).json({ message: problem });

  // Unique partial index guarantees no double booking even under concurrent requests (-> 409)
  const appt = await Appointment.create({ patient: req.user._id, doctor: doctor._id, date, timeSlot });
  res.status(201).json(appt);
}));

// GET /api/appointments  -> own appointments (Patient), own schedule (Doctor), all (Admin)
router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'Patient') filter.patient = req.user._id;
  if (req.user.role === 'Doctor') {
    const profile = await DoctorProfile.findOne({ user: req.user._id });
    if (!profile) return res.json([]);
    filter.doctor = profile._id;
  }
  const appts = await Appointment.find(filter)
    .sort({ date: 1, timeSlot: 1 })
    .populate('patient', 'name email')
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } });
  res.json(appts);
}));

// PATCH /api/appointments/:id/cancel
router.patch('/:id/cancel', asyncHandler(async (req, res) => {
  const appt = await Appointment.findById(req.params.id).populate('doctor');
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });

  const isOwner = appt.patient.equals(req.user._id);
  const isDoctor = appt.doctor.user.equals(req.user._id);
  if (!isOwner && !isDoctor && req.user.role !== 'Admin') return res.status(403).json({ message: 'Not allowed' });
  if (appt.status !== 'booked') return res.status(400).json({ message: `Appointment already ${appt.status}` });

  appt.status = 'cancelled';
  await appt.save();
  res.json(appt);
}));

// PATCH /api/appointments/:id/complete  (the treating doctor marks a visit as done)
router.patch('/:id/complete', authorize('Doctor'), asyncHandler(async (req, res) => {
  const appt = await Appointment.findById(req.params.id).populate('doctor');
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });
  if (!appt.doctor.user.equals(req.user._id)) return res.status(403).json({ message: 'Not your appointment' });
  if (appt.status !== 'booked') return res.status(400).json({ message: `Appointment already ${appt.status}` });
  if (appt.date > utcToday(1)) return res.status(400).json({ message: 'Cannot complete a future appointment' });

  appt.status = 'completed';
  await appt.save();
  res.json(appt);
}));

// PATCH /api/appointments/:id/reschedule  { date, timeSlot }  (the patient moves their own booking)
router.patch('/:id/reschedule', authorize('Patient'), asyncHandler(async (req, res) => {
  const date = parseDate(req.body.date);
  const { timeSlot } = req.body;
  if (!date || !timeSlot) return res.status(400).json({ message: 'date (YYYY-MM-DD) and timeSlot are required' });

  const appt = await Appointment.findById(req.params.id).populate('doctor');
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });
  if (!appt.patient.equals(req.user._id)) return res.status(403).json({ message: 'Not allowed' });
  if (appt.status !== 'booked') return res.status(400).json({ message: `Cannot reschedule a ${appt.status} appointment` });
  if (appt.date.getTime() === date.getTime() && appt.timeSlot === timeSlot) {
    return res.status(400).json({ message: 'Pick a different date or time' });
  }

  const problem = slotProblem(appt.doctor, date, timeSlot);
  if (problem) return res.status(400).json({ message: problem });

  appt.date = date;
  appt.timeSlot = timeSlot;
  await appt.save(); // unique partial index -> 409 if someone else holds that slot
  res.json(appt);
}));

module.exports = router;
