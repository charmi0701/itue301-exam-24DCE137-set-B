// Local end-to-end check for the practical API. Requires a seeded doctor account.
require('dotenv').config();
const assert = require('node:assert/strict');
const API = `http://127.0.0.1:${process.env.PORT || 5000}/api/v1`;
async function call(path, { method = 'GET', token, body } = {}) {
  const start = Date.now();
  const response = await fetch(API + path, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json();
  return { status: response.status, data, ms: Date.now() - start, cache: response.headers.get('X-Cache') };
}
async function main() {
  assert(process.env.SEED_DOCTOR_EMAIL && process.env.SEED_DOCTOR_PASSWORD, 'Set SEED_DOCTOR_EMAIL and SEED_DOCTOR_PASSWORD in backend/.env, then run npm run seed');
  const unauth = await call('/appointments/my');
  assert.equal(unauth.status, 401, 'protected endpoint rejects missing token');

  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const first = { name: 'Demo Patient', email: `patient-${suffix}@example.test`, password: `Mslot-${suffix}!`, phone: '9123456780', role: 'admin' };
  const registered = await call('/auth/register', { method: 'POST', body: first });
  assert.equal(registered.status, 201);
  assert.equal(registered.data.user.role, 'patient', 'public registration cannot assign elevated roles');
  const patientLogin = await call('/auth/login', { method: 'POST', body: { email: first.email, password: first.password } });
  assert.equal(patientLogin.status, 200);
  const patientToken = patientLogin.data.token;
  const doctorLogin = await call('/auth/login', { method: 'POST', body: { email: process.env.SEED_DOCTOR_EMAIL, password: process.env.SEED_DOCTOR_PASSWORD } });
  assert.equal(doctorLogin.status, 200, 'seeded doctor can log in');
  const doctorToken = doctorLogin.data.token;

  const doctors = [];
  for (let i = 0; i < 3; i++) {
    const sample = await call('/doctors');
    doctors.push({ cache: sample.cache, ms: sample.ms });
  }
  assert.deepEqual(doctors.map(x => x.cache), ['MISS', 'HIT', 'HIT']);
  const doctor = (await call('/doctors')).data.doctors.find(d => d.isAvailable);
  assert(doctor, 'at least one available doctor is seeded');
  const changed = await call(`/doctors/${doctor._id}`, { method: 'PATCH', token: doctorToken });
  assert.equal(changed.status, 200, 'doctor can toggle availability');
  const invalidated = await call('/doctors');
  assert.equal(invalidated.cache, 'MISS', 'doctor availability change invalidates the list cache');
  doctors.push({ cache: invalidated.cache, ms: invalidated.ms });
  for (let i = 0; i < 2; i++) {
    const hit = await call('/doctors');
    assert.equal(hit.cache, 'HIT');
    doctors.push({ cache: hit.cache, ms: hit.ms });
  }
  assert.deepEqual(doctors.map(x => x.cache), ['MISS', 'HIT', 'HIT', 'MISS', 'HIT', 'HIT']);
  const restored = await call(`/doctors/${doctor._id}`, { method: 'PATCH', token: doctorToken });
  assert.equal(restored.status, 200, 'doctor availability can be restored; this also clears the cache');

  // Use a randomized future date so repeated runs do not collide with earlier samples.
  const daysAhead = 30 + Math.floor(Math.random() * 180);
  const date = new Date(Date.now() + daysAhead * 86400000).toISOString().slice(0, 10);
  const slotA = ['09:00', '09:30', '10:00', '10:30'][Math.floor(Math.random() * 4)];
  const slotB = ['09:00', '09:30', '10:00', '10:30'][(['09:00', '09:30', '10:00', '10:30'].indexOf(slotA) + 1) % 4];
  const booking = { doctorId: doctor._id, date, timeSlot: slotA, visitType: 'video', fee: 1 };
  const created = await call('/appointments', { method: 'POST', token: patientToken, body: booking });
  assert.equal(created.status, 201, 'valid appointment is saved');
  assert.equal(created.data.appointment.fee, Math.round(doctor.consultationFee * 0.8), 'server computes video fee');
  const duplicate = await call('/appointments', { method: 'POST', token: patientToken, body: booking });
  assert.equal(duplicate.status, 409, 'duplicate active slot is rejected');
  const other = { name: 'Second Demo Patient', email: `other-${suffix}@example.test`, password: `Mslot-other-${suffix}!`, phone: '9234567890' };
  const otherRegistered = await call('/auth/register', { method: 'POST', body: other });
  assert.equal(otherRegistered.status, 201);
  const otherLogin = await call('/auth/login', { method: 'POST', body: { email: other.email, password: other.password } });
  const notOwner = await call(`/appointments/${created.data.appointment._id}/cancel`, { method: 'PATCH', token: otherLogin.data.token });
  assert.equal(notOwner.status, 403, 'another patient cannot cancel this appointment');
  const ownList = await call('/appointments/my', { token: patientToken });
  assert.equal(ownList.status, 200);
  assert(ownList.data.appointments.some(a => a._id === created.data.appointment._id));

  const second = await call('/appointments', { method: 'POST', token: patientToken, body: { ...booking, timeSlot: slotB, visitType: 'in-person' } });
  assert.equal(second.status, 201);
  let status = 'checked-in';
  for (const next of ['checked-in', 'in-consultation', 'completed']) {
    const advanced = await call(`/appointments/${second.data.appointment._id}/status`, { method: 'PATCH', token: doctorToken, body: { status: next } });
    assert.equal(advanced.status, 200);
    status = advanced.data.appointment.status;
  }
  assert.equal(status, 'completed');

  const cancelled = await call(`/appointments/${created.data.appointment._id}/cancel`, { method: 'PATCH', token: patientToken });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.data.appointment.status, 'cancelled');
  const rebooked = await call('/appointments', { method: 'POST', token: patientToken, body: booking });
  assert.equal(rebooked.status, 201, 'a cancelled slot can be booked again');

  console.log('API checks passed: auth, patient-only registration, booking, server fee, 409 clash, ownership data, status progression, cancellation and rebooking.');
  console.log('Doctor-list cache samples:', doctors.map(x => `${x.cache} ${x.ms}ms`).join(' | '));
  console.log('Appointment evidence:', JSON.stringify({ booked: created.data.appointment.appointmentNo, duplicateStatus: duplicate.status, completed: status, rebooked: rebooked.data.appointment.appointmentNo }));
}
main().catch(error => { console.error('Verification failed:', error.message); process.exitCode = 1; });
