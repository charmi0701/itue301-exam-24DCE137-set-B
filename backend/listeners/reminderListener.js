const events = require('../events/appointmentEvents');
events.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  const stamp = () => new Date().toISOString();
  try {
    console.log(`[REMINDER] start ${stamp()} ${appointmentNo}: ${doctorName}, ${date}, ${timeSlot}`);
    await new Promise(resolve => setTimeout(resolve, 2000));
    console.log(`[REMINDER] done ${stamp()} ${appointmentNo}`);
  } catch (error) { console.error('[REMINDER] failed', error.message); }
});
