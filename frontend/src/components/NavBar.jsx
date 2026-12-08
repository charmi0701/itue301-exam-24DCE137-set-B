
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context';

export default function NavBar() {
  const { token, role, logout } = useAuth();
  const nav = useNavigate();

  return (
    <header className="nav">
      <Link
        className="brand"
        to={token ? '/my-appointments' : '/'}
      >
        <span className="brand-icon">M</span>
        MediSlot
      </Link>

      <nav>
        {token && (
          <>
            <Link to="/book">Book</Link>
            <Link to="/my-appointments">My visits</Link>

            {role === 'doctor' && (
              <Link to="/doctor">Doctor panel</Link>
            )}

            <button
              className="link-button"
              onClick={() => {
                logout();
                nav('/');
              }}
            >
              Sign out
            </button>
          </>
        )}
      </nav>
    </header>
  );
}
