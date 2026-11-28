import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { timeAgo } from '../utils/helpers.js';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const initialForm = () => ({
    full_name: user.full_name,
    email: user.email,
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const openEdit = () => {
    setForm(initialForm());
    setError('');
    setEditing(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.email.trim()) {
      setError('Full name and email are required.');
      return;
    }

    const payload = { full_name: form.full_name.trim(), email: form.email.trim() };
    if (form.current_password || form.new_password || form.confirm_password) {
      if (!form.current_password || !form.new_password || !form.confirm_password) {
        setError('Fill in your current password, new password, and confirmation.');
        return;
      }
      if (form.new_password !== form.confirm_password) {
        setError('New passwords do not match.');
        return;
      }
      if (form.new_password.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      payload.current_password = form.current_password;
      payload.new_password = form.new_password;
      payload.confirm_password = form.confirm_password;
    }

    setBusy(true);
    setError('');
    try {
      await updateProfile(payload);
      setForm(initialForm());
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container page">
      <div className="page-head banner">
        <div>
          <h1>My profile</h1>
          <p className="muted">Your CampusFinds account details.</p>
        </div>
      </div>

      <section className="profile-card">
        <div className="profile-head">
          <div className="avatar">{user.full_name?.slice(0, 1).toUpperCase()}</div>
          <div>
            <h2>{user.full_name}</h2>
            <p className="muted">{user.role} · {user.id_num}</p>
          </div>
          <button className="btn btn-primary" onClick={openEdit}>Edit profile</button>
        </div>

        <dl>
          <div><dt>Full name</dt><dd>{user.full_name}</dd></div>
          <div><dt>ID Number</dt><dd>{user.id_num}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
          <div><dt>Role</dt><dd>{user.role}</dd></div>
          <div>
            <dt>Status</dt>
            <dd><span className={`badge ${(user.status || 'Active') === 'Active' ? 'badge-found' : 'badge-claimed'}`}>{user.status || 'Active'}</span></dd>
          </div>
          {user.created_at && <div><dt>Member since</dt><dd>{timeAgo(user.created_at)}</dd></div>}
        </dl>
      </section>

      {editing && (
        <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditing(false); }}>
          <form className="modal" onSubmit={submit} role="dialog" aria-modal="true" aria-label="Edit profile">
            <div className="modal-head">
              <div>
                <h2>Edit profile</h2>
                <p className="muted">Update the details shown on your account.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setEditing(false)} aria-label="Close">×</button>
            </div>

            {error && <p className="error" role="alert">{error}</p>}

            <label className="field">Full name
              <input
                value={form.full_name}
                maxLength={100}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                placeholder="Full name"
                autoFocus
              />
            </label>

            <label className="field">Email
              <input
                type="email"
                value={form.email}
                maxLength={100}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="name@campus.edu"
              />
            </label>

            <p className="muted">Leave the password fields blank to keep your current password.</p>

            <label className="field">Current password
              <input
                type="password"
                value={form.current_password}
                autoComplete="current-password"
                onChange={(e) => setForm((f) => ({ ...f, current_password: e.target.value }))}
                placeholder="Current password"
              />
            </label>

            <div className="row">
              <label className="field">New password
                <input
                  type="password"
                  value={form.new_password}
                  maxLength={100}
                  autoComplete="new-password"
                  onChange={(e) => setForm((f) => ({ ...f, new_password: e.target.value }))}
                  placeholder="New password"
                />
              </label>
              <label className="field">Confirm new password
                <input
                  type="password"
                  value={form.confirm_password}
                  maxLength={100}
                  autoComplete="new-password"
                  onChange={(e) => setForm((f) => ({ ...f, confirm_password: e.target.value }))}
                  placeholder="Confirm password"
                />
              </label>
            </div>

            <div className="modal-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
