import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function Login() {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try { await login(form.email, form.password); navigate('/dashboard'); }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <div className="auth">
      <div className="card">
        <h2>Welcome back</h2>
        <p className="muted">Log in to manage your appointments.</p>
        <form onSubmit={submit}>
          <label className="field"><span>Email</span>
            <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </label>
          <label className="field"><span>Password</span>
            <input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </label>
          {error && <div className="alert error" role="alert">{error}</div>}
          <button className="btn block" type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>
        <p className="muted small" style={{ marginTop: '1rem', marginBottom: 0 }}>New here? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  );
}
