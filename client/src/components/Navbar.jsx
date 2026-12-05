import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const isAdmin = user.role === 'Admin';
  const close = () => setOpen(false);

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link to="/" className="brand" onClick={close}><Logo />CampusFinds</Link>
        <button className="nav-toggle" aria-label="Toggle menu" aria-expanded={open} aria-controls="nav-menu" onClick={() => setOpen((v) => !v)}>
          <span />
          <span />
          <span />
        </button>
        <div id="nav-menu" className={`nav-menu ${open ? 'is-open' : ''}`}>
          <nav className="nav-links" aria-label="Main">
            <NavLink to="/feed" onClick={close}>Feed</NavLink>
            <NavLink to="/profile" onClick={close}>Profile</NavLink>
            {isAdmin && <NavLink to="/admin" onClick={close}>Dashboard</NavLink>}
            {isAdmin && <NavLink to="/accounts" onClick={close}>Accounts</NavLink>}
          </nav>
          <div className="nav-user">
            <div className="nav-who">
              <span>{user.full_name}</span>
              <small>{user.role}</small>
            </div>
            <button className="btn btn-ghost" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
          </div>
        </div>
      </div>
    </header>
  );
}
