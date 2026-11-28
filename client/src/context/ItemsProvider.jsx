import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { ItemsContext } from './ItemsContext.jsx';
import { API_BASE } from '../config.js';

async function readJson(res) {
  return res.json().catch(() => ({}));
}

export function ItemsProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/items`);
      if (!res.ok) throw new Error('Could not load items from the server.');
      setItems(await res.json());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/users`, {
        headers: { Authorization: `Bearer ${user?.token || ''}` },
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || 'Could not load accounts.');
      setUsers(data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setUsersLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/items`);
        if (!res.ok) throw new Error('Could not load items from the server.');
        const data = await res.json();
        if (!cancelled) {
          setItems(data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const createItem = async (data) => {                    // POST /api/items
    try {
      const res = await fetch(`${API_BASE}/api/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, user_id: user.user_id }),
      });
      const item = await readJson(res);
      if (!res.ok) throw new Error(item.message || 'Could not save the item.');
      setItems((prev) => [item, ...prev]);
      setError('');
      return item;
    } catch (err) {
      setError(err.message);
      return null;
    }
  };

  const updateItem = async (id, patch) => {               // PUT /api/items/:id
    try {
      const res = await fetch(`${API_BASE}/api/items/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const item = await readJson(res);
      if (!res.ok) throw new Error(item.message || 'Could not update the item.');
      setItems((prev) => prev.map((i) => (i.item_id === item.item_id ? item : i)));
      setError('');
      return item;
    } catch (err) {
      setError(err.message);
      return null;
    }
  };

  const removeItem = async (id) => {                      // DELETE /api/items/:id
    try {
      const res = await fetch(`${API_BASE}/api/items/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error((await readJson(res)).message || 'Could not delete the item.');
      setItems((prev) => prev.filter((i) => i.item_id !== id));
      setError('');
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  };

  const createUser = async (data) => {
    const res = await fetch(`${API_BASE}/api/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user?.token || ''}`,
      },
      body: JSON.stringify(data),
    });
    const created = await readJson(res);
    if (!res.ok) {
      const message = created.message || 'Could not add the user.';
      setError(message);
      throw new Error(message);
    }
    setError('');
    setUsers((prev) => [created, ...prev]);
    return created;
  };

  const updateUserStatus = async (id, status) => {
    const res = await fetch(`${API_BASE}/api/users/${id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user?.token || ''}`,
      },
      body: JSON.stringify({ status }),
    });
    const updated = await readJson(res);
    if (!res.ok) {
      const message = updated.message || 'Could not update the account.';
      setError(message);
      throw new Error(message);
    }
    setUsers((prev) => prev.map((u) => (u.user_id === updated.user_id ? updated : u)));
    setError('');
    return updated;
  };

  const getItem = (id) => items.find((i) => i.item_id === Number(id)); // from loaded list

  return (
    <ItemsContext.Provider value={{ items, loading, error, users, usersLoading, refresh, refreshUsers, createItem, updateItem, removeItem, createUser, updateUserStatus, getItem }}>
      {children}
    </ItemsContext.Provider>
  );
}
