
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';

import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { request } from '../api';
import { useAuth } from '../context';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const nav = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const d = await request('/appointments/my', { token });
      setAppointments(d.appointments || []);
    } catch (e) {
      if (e.status === 401) {
        logout();
        nav('/');
      } else {
        setError('Unable to load your appointments. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [token, logout, nav]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      appointments.filter(
        a =>
          (status === 'All' || a.status === status) &&
          (type === 'All' || a.visitType === type)
      ),
    [appointments, status, type]
  );

  const cancel = async appointmentNo => {
    const item = appointments.find(
      a => a.appointmentNo === appointmentNo
    );

    if (!item) return;

    try {
      const d = await request(
        `/appointments/${item._id}/cancel`,
        { method: 'PATCH', token }
      );

      setAppointments(old =>
        old.map(a =>
          a._id === item._id
            ? { ...a, ...d.appointment }
            : a
        )
      );
    } catch (e) {
      if (e.status === 401) {
        logout();
        nav('/');
      } else {
        setError(e.message);
      }
    }
  };

  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR CARE, IN ONE PLACE</p>
          <h1>My appointments</h1>
          <p className="muted intro">
            A clear view of what’s booked and what’s next.
          </p>
        </div>

        <button className="primary" onClick={() => nav('/book')}>
          Book a visit <span>→</span>
        </button>
      </div>

      <div className="filters">
        <label>
          Status
          <select
            value={status}
            onChange={e => setStatus(e.target.value)}
          >
            {[
              'All',
              'booked',
              'checked-in',
              'in-consultation',
              'completed',
              'cancelled'
            ].map(x => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>

        <label>
          Visit type
          <select
            value={type}
            onChange={e => setType(e.target.value)}
          >
            {['All', 'in-person', 'video'].map(x => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>

        <span className="result-count">
          {filtered.length}{' '}
          {filtered.length === 1 ? 'appointment' : 'appointments'}
        </span>
      </div>

      {loading ? (
        <div className="empty-state">
          Loading your appointments…
        </div>
      ) : error ? (
        <div className="error-box">
          {error}
          <button onClick={load}>Try again</button>
        </div>
      ) : filtered.length ? (
        <div className="appointment-grid">
          {filtered.map(a => (
            <AppointmentCard
              key={a._id}
              appointmentNo={a.appointmentNo}
              doctorName={a.doctorId?.name || 'Doctor'}
              date={a.date}
              timeSlot={a.timeSlot}
              visitType={a.visitType}
              status={a.status}
              fee={a.fee}
              onCancel={cancel}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon">✦</span>
          <h3>No appointments here yet</h3>
          <p>
            Try a different filter, or book a visit to get started.
          </p>
          <button
            className="primary"
            onClick={() => nav('/book')}
          >
            Book your first visit
          </button>
        </div>
      )}
    </section>
  );
}
