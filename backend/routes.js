const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const NodeCache = require('node-cache');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');
const { authGuard, authorize } = require('./middleware/auth');
const validateAppointment = require('./middleware/validateAppointment');
const appointmentEvents = require('./events/appointmentEvents');
const cache = new NodeCache({ stdTTL: 60 });
const router = express.Router();
const safeUser = user => ({ id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role });

router.post('/auth/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password || !phone) return res.status(400).json({ success:false, message:'Name, email, password and phone are required' });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 10), phone, role:'patient' });
    res.status(201).json({ success:true, user:safeUser(user) });
  } catch (e) { next(e); }
});
router.post('/auth/login', async (req, res, next) => {
  try {
    const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) return res.status(401).json({ success:false, message:'Email or password is incorrect' });
    const token = jwt.sign({ id:user._id.toString(), role:user.role }, process.env.JWT_SECRET, { expiresIn:'1h' });
    res.json({ success:true, token, user:safeUser(user) });
  } catch (e) { next(e); }
});
router.get('/doctors', async (req, res, next) => {
  try {
    const cached = cache.get('doctors:all');
    if (cached) { res.set('X-Cache','HIT'); return res.json({ success:true, doctors:cached }); }
    const doctors = await Doctor.find().sort({ name:1 }).lean();
    cache.set('doctors:all', doctors); res.set('X-Cache','MISS'); res.json({ success:true, doctors });
  } catch(e) { next(e); }
});
router.patch('/doctors/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success:false, message:'Invalid doctor ID' });
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success:false, message:'Doctor not found' });
    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    cache.del('doctors:all'); res.json({ success:true, doctor });
  } catch(e) { next(e); }
});
router.post('/appointments', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.body.doctorId);
    if (!doctor || !doctor.isAvailable) return res.status(400).json({ success:false, message:'Doctor does not exist or is unavailable' });
    const clash = await Appointment.findOne({ doctorId:doctor._id, date:req.bookingDate, timeSlot:req.body.timeSlot, status:{ $ne:'cancelled' } });
    if (clash) return res.status(409).json({ success:false, message:'This doctor and time slot are already booked' });
    const visitType = req.body.visitType || 'in-person';
    const appointment = await Appointment.create({ appointmentNo:`MS${Date.now()}${Math.floor(100 + Math.random()*900)}`, patientId:req.user.id, doctorId:doctor._id, date:req.bookingDate, timeSlot:req.body.timeSlot, visitType, fee:visitType === 'video' ? Math.round(doctor.consultationFee * .8) : doctor.consultationFee });
    res.status(201).json({ success:true, appointment });
    setImmediate(() => appointmentEvents.emit('appointment-booked', { appointmentNo:appointment.appointmentNo, doctorName:doctor.name, date:appointment.date.toISOString().slice(0,10), timeSlot:appointment.timeSlot }));
  } catch(e) { next(e); }
});
router.get('/appointments/my', authGuard, authorize('patient'), async (req, res, next) => {
  try { const appointments = await Appointment.find({ patientId:req.user.id }).sort({ date:-1 }).populate('doctorId','name specialization'); res.json({ success:true, appointments }); }
  catch(e) { next(e); }
});
router.patch('/appointments/:id/cancel', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success:false, message:'Invalid appointment ID' });
    const appt = await Appointment.findById(req.params.id);
    if (!appt) return res.status(404).json({ success:false, message:'Appointment not found' });
    if (appt.patientId.toString() !== req.user.id) return res.status(403).json({ success:false, message:'You can only cancel your own appointment' });
    if (appt.status !== 'booked') return res.status(400).json({ success:false, message:'Only booked appointments can be cancelled' });
    appt.status = 'cancelled'; await appt.save(); res.json({ success:true, appointment:appt });
  } catch(e) { next(e); }
});
router.patch('/appointments/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success:false, message:'Invalid appointment ID' });
    const appt = await Appointment.findById(req.params.id);
    if (!appt) return res.status(404).json({ success:false, message:'Appointment not found' });
    const flow = ['booked','checked-in','in-consultation','completed'];
    const nextStatus = flow[flow.indexOf(appt.status)+1];
    if (!nextStatus || req.body.status !== nextStatus) return res.status(400).json({ success:false, message:`Next valid status: ${nextStatus || 'none'}` });
    appt.status = nextStatus; await appt.save(); res.json({ success:true, appointment:appt });
  } catch(e) { next(e); }
});
module.exports = router;
