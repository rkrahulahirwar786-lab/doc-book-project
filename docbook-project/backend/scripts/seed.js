// Demo data: 1 admin, 4 doctors, 1 patient. Safe to re-run (skips existing emails).
// Usage: npm run seed   (docker: docker compose exec backend npm run seed)
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const DoctorProfile = require('../models/DoctorProfile');

const PASSWORD = process.env.SEED_PASSWORD || 'Password123';
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const SLOTS = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];

const people = [
  { name: 'Admin', email: 'admin@docbook.test', role: 'Admin' },
  { name: 'Asha Verma', email: 'asha@docbook.test', role: 'Doctor', specialisation: 'Cardiology' },
  { name: 'Rohan Mehta', email: 'rohan@docbook.test', role: 'Doctor', specialisation: 'Dermatology' },
  { name: 'Priya Nair', email: 'priya@docbook.test', role: 'Doctor', specialisation: 'Paediatrics' },
  { name: 'Imran Khan', email: 'imran@docbook.test', role: 'Doctor', specialisation: 'Orthopaedics' },
  { name: 'Demo Patient', email: 'patient@docbook.test', role: 'Patient' }
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/docbook');
  const hash = await bcrypt.hash(PASSWORD, 10);
  for (const p of people) {
    if (await User.findOne({ email: p.email })) { console.log(`skip   ${p.email}`); continue; }
    const user = await User.create({ name: p.name, email: p.email, role: p.role, password: hash });
    if (p.role === 'Doctor') {
      await DoctorProfile.create({
        user: user._id,
        specialisation: p.specialisation,
        weeklyAvailability: WEEKDAYS.map((dayOfWeek) => ({ dayOfWeek, timeSlots: SLOTS }))
      });
    }
    console.log(`create ${p.email} (${p.role})`);
  }
  console.log(`Done. Password for all demo accounts: ${PASSWORD}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
