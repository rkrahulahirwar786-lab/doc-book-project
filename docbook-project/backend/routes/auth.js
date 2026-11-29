const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const DoctorProfile = require('../models/DoctorProfile');
const asyncHandler = require('../utils/asyncHandler');
const { protect } = require('../middleware/auth');

const router = express.Router();

const signToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

const DEFAULT_SLOTS = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

// POST /api/auth/register  (Admin cannot be self-registered)
router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password, role = 'Patient', specialisation } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'name, email and password are required' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (!['Patient', 'Doctor'].includes(role)) return res.status(400).json({ message: 'Role must be Patient or Doctor' });
  if (role === 'Doctor' && !specialisation) return res.status(400).json({ message: 'specialisation is required for doctors' });

  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });

  const user = await User.create({ name, email, role, password: await bcrypt.hash(password, 10) });

  if (role === 'Doctor') {
    await DoctorProfile.create({
      user: user._id,
      specialisation,
      weeklyAvailability: WEEKDAYS.map((dayOfWeek) => ({ dayOfWeek, timeSlots: DEFAULT_SLOTS }))
    });
  }

  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}));

// POST /api/auth/login
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'email and password are required' });

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
}));

// GET /api/auth/me
router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

module.exports = router;
