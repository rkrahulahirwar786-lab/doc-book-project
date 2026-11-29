import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function Register() {
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Patient', specialisation: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try { await register(form); navigate('/dashboard'); }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <div className="auth">
      <div className="card">
        <h2>Create your account</h2>
        <div className="segmented" role="group" aria-label="Account type" style={{ margin: '.25rem 0 1rem' }}>
          {['Patient', 'Doctor'].map((r) => (
            <button key={r} type="button" aria-pressed={form.role === r} onClick={() => setForm({ ...form, role: r })}>I'm a {r.toLowerCase()}</button>
          ))}
        </div>
        <form onSubmit={submit}>
          <label className="field"><span>Full name</span><input autoComplete="name" value={form.name} onChange={set('name')} required /></label>
          <label className="field"><span>Email</span><input type="email" autoComplete="email" value={form.email} onChange={set('email')} required /></label>
          <label className="field"><span>Password</span><input type="password" autoComplete="new-password" minLength={6} placeholder="At least 6 characters" value={form.password} onChange={set('password')} required /></label>
          {form.role === 'Doctor' && (
            <label className="field"><span>Specialisation</span><input placeholder="e.g. Cardiology" value={form.specialisation} onChange={set('specialisation')} required /></label>
          )}
          {error && <div className="alert error" role="alert">{error}</div>}
          <button className="btn block" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
        </form>
        <p className="muted small" style={{ marginTop: '1rem', marginBottom: 0 }}>Already registered? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  );
}
