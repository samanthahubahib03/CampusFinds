import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import CampusArt from '../components/CampusArt.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { SCHOOL } from '../config.js';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [idNumber, setIdNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === 'Admin' ? '/admin' : '/feed'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!idNumber.trim() || !password) {
      setError('Enter your ID Number and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const u = await login(idNumber.trim(), password);
      navigate(u.role === 'Admin' ? '/admin' : '/feed', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <section className="login-intro">
        <Link to="/" className="brand"><Logo light />CampusFinds</Link>
        <div>
          <h1>Lost it on campus? Someone may have already found it.</h1>
          <p>One place to report, search, and claim lost belongings at {SCHOOL.name}.</p>
        </div>
        <div className="login-art"><CampusArt /></div>
      </section>

      <section className="login-panel">
        <form onSubmit={submit} className="login-card">
          <Logo size={40} />
          <h2>Sign in</h2>
          <p className="muted">Use your ID Number and password to continue.</p>
          <label className="field">ID Number
            <input value={idNumber} onChange={(e) => setIdNumber(e.target.value)} placeholder="ID Number" autoComplete="username" autoFocus />
          </label>
          <label className="field">Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" autoComplete="current-password" />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'Signing in...' : 'Continue'}
          </button>
        </form>
      </section>
    </main>
  );
}
