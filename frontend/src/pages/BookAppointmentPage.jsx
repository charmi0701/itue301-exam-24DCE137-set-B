
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from '../api';
import { useAuth } from '../context';

const slots = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30'
];

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const nav = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    doctorId: '',
    date: '',
    timeSlot: '09:00',
    visitType: 'in-person'
  });

  useEffect(() => {
    request('/doctors')
      .then(d => {
        const list = d.doctors || [];
        setDoctors(list);

        if (list[0]) {
          setForm(f => ({
            ...f,
            doctorId: list[0]._id
          }));
        }
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const doc = doctors.find(d => d._id === form.doctorId);

  const fee = useMemo(
    () =>
      doc
        ? Math.round(
            doc.consultationFee *
            (form.visitType === 'video' ? 0.8 : 1)
          )
        : 0,
    [doc, form.visitType]
  );

  const submit = async e => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const d = await request('/appointments', {
        method: 'POST',
        token,
        body: JSON.stringify(form)
      });

      setSuccess(
        `Appointment booked: ${d.appointment.appointmentNo}`
      );

      setTimeout(() => nav('/my-appointments'), 1300);
    } catch (err) {
      if (err.status === 401) {
        nav('/');
      }

      setError(err.message);
    }
  };

  return (
    <section className="page narrow">
      <p className="eyebrow">MAKE TIME FOR YOURSELF</p>

      <h1>Book an appointment</h1>

      <p className="muted intro">
        Choose a specialist and a time that works for you.
      </p>

      <form className="panel booking-form" onSubmit={submit}>
        {loading ? (
          <p>Loading doctors…</p>
        ) : (
          <>
            <label>
              Choose a doctor

              <select
                required
                value={form.doctorId}
                onChange={e =>
                  setForm({
                    ...form,
                    doctorId: e.target.value
                  })
                }
              >
                <option value="" disabled>
                  Select a doctor
                </option>

                {doctors.map(d => (
                  <option
                    key={d._id}
                    value={d._id}
                    disabled={!d.isAvailable}
                  >
                    {d.name} · {d.specialization} · ₹
                    {d.consultationFee}
                    {!d.isAvailable ? ' (unavailable)' : ''}
                  </option>
                ))}
              </select>
            </label>

            <div className="two-col">
              <label>
                Date

                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={form.date}
                  onChange={e =>
                    setForm({
                      ...form,
                      date: e.target.value
                    })
                  }
                />
              </label>

              <label>
                Time slot

                <select
                  value={form.timeSlot}
                  onChange={e =>
                    setForm({
                      ...form,
                      timeSlot: e.target.value
                    })
                  }
                >
                  {slots.map(s => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Visit type

              <select
                value={form.visitType}
                onChange={e =>
                  setForm({
                    ...form,
                    visitType: e.target.value
                  })
                }
              >
                <option value="in-person">In-person</option>
                <option value="video">Video consultation</option>
              </select>
            </label>

            <div className="fee-box">
              <div>
                <span className="muted">Payable fee</span>

                <small>
                  {form.visitType === 'video'
                    ? 'Video visits are 20% less'
                    : 'Consultation fee'}
                </small>
              </div>

              <strong>₹{fee}</strong>
            </div>

            {error && <p className="error">{error}</p>}

            {success && <p className="notice">{success}</p>}

            <button
              className="primary full"
              disabled={!doc || !doc.isAvailable}
            >
              Confirm appointment <span>→</span>
            </button>
          </>
        )}
      </form>
    </section>
  );
}
