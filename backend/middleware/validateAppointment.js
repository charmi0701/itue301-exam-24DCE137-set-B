const mongoose = require('mongoose');
const slots = ['09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30'];
module.exports = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;
  const parts = typeof date === 'string' && date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const parsed = parts ? new Date(Date.UTC(+parts[1], +parts[2]-1, +parts[3])) : new Date(NaN);
  const validDate = Boolean(parts && !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0,10) === date);
  const today = new Date(); today.setUTCHours(0,0,0,0);
  if (!mongoose.isValidObjectId(doctorId) || !validDate || parsed < today || !slots.includes(timeSlot) || !['in-person','video'].includes(visitType || 'in-person')) {
    return res.status(400).json({ success: false, message: 'Invalid doctor, date, time slot, or visit type' });
  }
  req.bookingDate = parsed; next();
};
