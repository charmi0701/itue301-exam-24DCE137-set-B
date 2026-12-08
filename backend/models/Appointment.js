const mongoose = require('mongoose');
const slots = ['09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30'];
const schema = new mongoose.Schema({
  appointmentNo: { type: String, required: true, unique: true },
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  date: { type: Date, required: true },
  timeSlot: { type: String, enum: slots, required: true },
  visitType: { type: String, enum: ['in-person','video'], default: 'in-person', required: true },
  fee: { type: Number, min: 0, required: true },
  status: { type: String, enum: ['booked','checked-in','in-consultation','completed','cancelled'], default: 'booked', required: true }
}, { timestamps: true });
// The slot check gives a friendly conflict message; this index also closes the race
// where two application instances try to claim the same active slot at once.
schema.index({ doctorId: 1, date: 1, timeSlot: 1 }, {
  unique: true,
  partialFilterExpression: { status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] } }
});
schema.index({ patientId: 1, date: -1 });
module.exports = mongoose.model('Appointment', schema, 'Appointment');
