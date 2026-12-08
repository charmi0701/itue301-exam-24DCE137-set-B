
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from '../api';
import { useAuth } from '../context';

export default function LoginPage() {
  const [register, setRegister] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: ''
  });

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const auth = useAuth();
  const nav = useNavigate();

  const change = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      if (register) {
        await request('/auth/register', {
          method: 'POST',
          body: JSON.stringify(form)
        });

        setRegister(false);
        setError('Account created. Sign in to continue.');
      } else {
        const data = await request('/auth/login', {
          method: 'POST',
          body: JSON.stringify(form)
        });

        auth.login(data);

        nav(
          data.user.role === 'doctor'
            ? '/doctor'
            : '/my-appointments'
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login-shell">
      <div className="login-copy">
        <p className="eyebrow">CARE THAT FITS YOUR DAY</p>

        <h1>Your health, on your schedule.</h1>

        <p>
          Find a specialist, choose a time, and keep every
          clinic visit in one calm place.
        </p>

        <div className="login-stat">
          <span>✦</span>

          <div>
            <strong>Simple appointments</strong>
            <small>From booking to follow-up</small>
          </div>
        </div>
      </div>

      <form
        className="panel login-form"
        onSubmit={submit}
      >
        <p className="eyebrow">MEDISLOT ACCOUNT</p>

        <h2>
          {register ? 'Create account' : 'Welcome back'}
        </h2>

        <p className="muted">
          {register
            ? 'Create an account to book your first visit.'
            : 'Sign in to manage your clinic visits.'}
        </p>

        {register && (
          <label>
            Full name
            <input
              name="name"
              value={form.name}
              onChange={change}
              required
              placeholder="Your name"
            />
          </label>
        )}

        <label>
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={change}
            required
            placeholder="you@example.com"
          />
        </label>

        <label>
          Password
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={change}
            required
            minLength="6"
            placeholder="At least 6 characters"
          />
        </label>

        {register && (
          <label>
            Phone number
            <input
              name="phone"
              value={form.phone}
              onChange={change}
              required
              pattern="[0-9]{10}"
              placeholder="10 digit number"
            />
          </label>
        )}

        {error && (
          <p
            className={
              error.startsWith('Account created')
                ? 'notice'
                : 'error'
            }
          >
            {error}
          </p>
        )}

        <button
          className="primary full"
          disabled={busy}
        >
          {busy
            ? 'Please wait…'
            : register
              ? 'Create patient account'
              : 'Sign in'}
        </button>

        <p className="switch">
          {register
            ? 'Already registered?'
            : 'New to MediSlot?'}

          {' '}

          <button
            type="button"
            onClick={() => {
              setRegister(!register);
              setError('');
            }}
          >
            {register ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </form>
    </main>
  );
}
