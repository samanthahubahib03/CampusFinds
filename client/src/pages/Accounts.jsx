import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useItems } from '../context/ItemsContext.jsx';
import { timeAgo } from '../utils/helpers.js';

const EMPTY_USER = { full_name: '', idSuffix: '', email: '', birthday: '', role: 'Student', status: 'Active' };

export default function Accounts() {
  const { user } = useAuth();
  const { users, usersLoading, createUser, refreshUsers, updateUserStatus } = useItems();
  const [addingUser, setAddingUser] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editStatus, setEditStatus] = useState('Active');
  const [form, setForm] = useState(EMPTY_USER);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => { refreshUsers(); }, [refreshUsers]);

  const stats = [
    { label: 'Total accounts', value: users.length },
    { label: 'Active', value: users.filter((u) => u.status === 'Active').length },
    { label: 'Inactive', value: users.filter((u) => u.status === 'Inactive').length },
    { label: 'Admins', value: users.filter((u) => u.role === 'Admin').length },
  ];

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const statusBadge = (status) => (
    <span className={`badge ${status === 'Active' ? 'badge-found' : 'badge-claimed'}`}>{status}</span>
  );

  const submitUser = async (e) => {
    e.preventDefault();
    const suffix = form.idSuffix.trim();
    if (!form.full_name.trim() || !suffix || !form.email.trim() || !form.birthday) {
      setError('Fill in the full name, ID Number suffix, email, and birthday.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await createUser({
        full_name: form.full_name.trim(),
        id_num: `CTU-${suffix}`,
        email: form.email.trim(),
        birthday: form.birthday,
        role: form.role,
        status: form.status,
      });
      setAddingUser(false);
      setForm(EMPTY_USER);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (account) => {
    setError('');
    setEditing(account);
    setEditStatus(account.status);
  };

  const saveStatus = async (e) => {
    e.preventDefault();
    if (!editing) return;
    if (editStatus === editing.status) {
      setEditing(null);
      return;
    }
    setSavingStatus(true);
    setError('');
    try {
      await updateUserStatus(editing.user_id, editStatus);
      setEditing(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <main className="container page">
      <div className="page-head banner">
        <div>
          <h1>Accounts</h1>
          <p className="muted">Monitor registered users and control access.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => { setError(''); setAddingUser(true); }}>Add user</button>
        </div>
      </div>

      {error && !addingUser && !editing && <p className="error" role="alert">{error}</p>}

      <div className="stats">
        {stats.map((s) => (
          <div className="stat" key={s.label}><strong>{s.value}</strong><span>{s.label}</span></div>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Name / Role</th><th>Email</th><th>Status</th><th aria-label="Actions" /></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.user_id}>
                <td><span className="row-title">{u.full_name}</span><small className="muted">{u.role}</small></td>
                <td>{u.email}</td>
                <td>{statusBadge(u.status)}</td>
                <td className="row-actions">
                  <button className="icon-action" title="View account" aria-label={`View ${u.full_name}`} onClick={() => setViewing(u)}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" />
                      <circle cx="12" cy="12" r="2.8" />
                    </svg>
                  </button>
                  <button className="icon-action" title="Edit account" aria-label={`Edit ${u.full_name}`} onClick={() => openEdit(u)}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4Z" />
                      <path d="m13.5 6.5 4 4" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
            {!users.length && <tr><td colSpan="4" className="muted center">{usersLoading ? 'Loading accounts...' : 'No accounts yet.'}</td></tr>}
          </tbody>
        </table>
      </div>

      {viewing && (
        <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewing(null); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Account details">
            <div className="modal-head">
              <div>
                <h2>Account details</h2>
                <p className="muted">{viewing.full_name}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setViewing(null)} aria-label="Close">×</button>
            </div>
            <dl>
              <div><dt>User ID</dt><dd>{viewing.user_id}</dd></div>
              <div><dt>Name</dt><dd>{viewing.full_name}</dd></div>
              <div><dt>ID Number</dt><dd>{viewing.id_num}</dd></div>
              <div><dt>Email</dt><dd>{viewing.email}</dd></div>
              <div><dt>Birthday</dt><dd>{viewing.birthday || '—'}</dd></div>
              <div><dt>Role</dt><dd>{viewing.role}</dd></div>
              <div><dt>Status</dt><dd>{statusBadge(viewing.status)}</dd></div>
              <div><dt>Created</dt><dd>{timeAgo(viewing.created_at)}</dd></div>
            </dl>
            <div className="modal-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setViewing(null)}>Close</button>
              <button type="button" className="btn btn-primary" onClick={() => { setViewing(null); openEdit(viewing); }}>Edit</button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditing(null); }}>
          <form className="modal" onSubmit={saveStatus} role="dialog" aria-modal="true" aria-label="Edit account">
            <div className="modal-head">
              <div>
                <h2>Edit account</h2>
                <p className="muted">{editing.full_name} · {editing.id_num}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label="Close">×</button>
            </div>

            {error && <p className="error" role="alert">{error}</p>}

            <dl>
              <div><dt>Email</dt><dd>{editing.email}</dd></div>
              <div><dt>Role</dt><dd>{editing.role}</dd></div>
              <div><dt>Current</dt><dd>{statusBadge(editing.status)}</dd></div>
            </dl>

            <label className="field">Status
              <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </label>

            {editing.user_id === user?.user_id && <p className="muted">You cannot change your own account status.</p>}

            <div className="modal-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingStatus || editing.user_id === user?.user_id}
              >
                {savingStatus ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {addingUser && (
        <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setAddingUser(false); }}>
          <form className="modal" onSubmit={submitUser} role="dialog" aria-modal="true" aria-label="Add user">
            <div className="modal-head">
              <div>
                <h2>Add user</h2>
                <p className="muted">Users sign in with their ID Number and birthday.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setAddingUser(false)} aria-label="Close">×</button>
            </div>

            {error && <p className="error" role="alert">{error}</p>}

            <label className="field">Full name
              <input value={form.full_name} maxLength={100} onChange={(e) => set('full_name', e.target.value)} placeholder="Full name" autoFocus />
            </label>

            <label className="field">ID Number
              <div className="prefix-field">
                <span className="prefix">CTU-</span>
                <input
                  value={form.idSuffix}
                  maxLength={26}
                  onChange={(e) => set('idSuffix', e.target.value.replace(/^ctu-/i, '').replace(/\s/g, ''))}
                  placeholder="002"
                />
              </div>
            </label>

            <div className="row">
              <label className="field">Email
                <input type="email" value={form.email} maxLength={100} onChange={(e) => set('email', e.target.value)} placeholder="name@campus.edu" />
              </label>
              <label className="field">Role
                <select value={form.role} onChange={(e) => set('role', e.target.value)}>
                  <option>Student</option>
                  <option>Teacher</option>
                  <option>Admin</option>
                </select>
              </label>
            </div>

            <div className="row">
              <label className="field">Birthday
                <input type="date" value={form.birthday} onChange={(e) => set('birthday', e.target.value)} />
              </label>
              <label className="field">Status
                <select value={form.status} onChange={(e) => set('status', e.target.value)}>
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </label>
            </div>

            <div className="modal-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setAddingUser(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Adding...' : 'Add user'}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
