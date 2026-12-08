require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Doctor = require('./models/Doctor');
const User = require('./models/User');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const names = ['Aarav Mehta','Nisha Shah','Kabir Patel'];
  for (let i=0;i<names.length;i++) await Doctor.updateOne({ name:names[i] }, { $setOnInsert:{ name:names[i], specialization:['Cardiology','Dermatology','Pediatrics'][i], consultationFee:[700,500,600][i], isAvailable:i !== 2 } }, { upsert:true });
  if (process.env.SEED_DOCTOR_EMAIL && process.env.SEED_DOCTOR_PASSWORD && process.env.SEED_DOCTOR_PHONE) {
    const email = process.env.SEED_DOCTOR_EMAIL.toLowerCase();
    const existing = await User.findOne({ email });
    if (!existing) await User.create({ name:process.env.SEED_DOCTOR_NAME || 'MediSlot Doctor', email, password:await bcrypt.hash(process.env.SEED_DOCTOR_PASSWORD,10), phone:process.env.SEED_DOCTOR_PHONE, role:'doctor' });
    else if (existing.role !== 'doctor') throw new Error('SEED_DOCTOR_EMAIL exists but is not a doctor account');
  }
  console.log('Seeded 3 doctors (one unavailable).'); await mongoose.disconnect();
})().catch(e => { console.error(e.message); process.exit(1); });
