const express = require('express');
const Appointment = require('../models/Appointment');
const DoctorProfile = require('../models/DoctorProfile');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/auth');
const { monthRange } = require('../utils/dates');

const router = express.Router();
router.use(protect, authorize('Admin'));

// GET /api/admin/report?month=YYYY-MM
// Monthly report: appointments per doctor + cancellation rate, built with an aggregation pipeline.
router.get('/report', asyncHandler(async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const range = monthRange(month);
  if (!range) return res.status(400).json({ message: 'month must be YYYY-MM' });

  const count = (status) => ({ $sum: { $cond: [{ $eq: ['$status', status] }, 1, 0] } });

  const perDoctor = await Appointment.aggregate([
    { $match: { date: { $gte: range.start, $lt: range.end } } },
    { $group: { _id: '$doctor', total: { $sum: 1 }, booked: count('booked'), completed: count('completed'), cancelled: count('cancelled') } },
    { $lookup: { from: DoctorProfile.collection.name, localField: '_id', foreignField: '_id', as: 'profile' } },
    { $unwind: '$profile' },
    { $lookup: { from: User.collection.name, localField: 'profile.user', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
    { $project: {
      _id: 0,
      doctorId: '$_id',
      name: '$user.name',
      specialisation: '$profile.specialisation',
      total: 1, booked: 1, completed: 1, cancelled: 1,
      cancellationRate: { $round: [{ $multiply: [{ $divide: ['$cancelled', '$total'] }, 100] }, 1] }
    } },
    { $sort: { total: -1, name: 1 } }
  ]);

  const totals = perDoctor.reduce(
    (t, d) => ({ total: t.total + d.total, booked: t.booked + d.booked, completed: t.completed + d.completed, cancelled: t.cancelled + d.cancelled }),
    { total: 0, booked: 0, completed: 0, cancelled: 0 }
  );
  totals.cancellationRate = totals.total ? Math.round((totals.cancelled / totals.total) * 1000) / 10 : 0;

  res.json({ month, totals, perDoctor });
}));

// GET /api/admin/overview -> headline counts for the admin dashboard
router.get('/overview', asyncHandler(async (req, res) => {
  const [patients, doctors, appointments] = await Promise.all([
    User.countDocuments({ role: 'Patient' }),
    DoctorProfile.countDocuments(),
    Appointment.countDocuments()
  ]);
  res.json({ patients, doctors, appointments });
}));

module.exports = router;
