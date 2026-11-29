import React, { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { api } from '../api';
import { AuthContext } from '../context/AuthContext';
import { dateKey, todayLocal } from '../utils/format';
import AppointmentCard from '../components/AppointmentCard';
import AvailabilityEditor from '../components/AvailabilityEditor';
import AdminReport from '../components/AdminReport';
import Spinner from '../components/Spinner';
import { CalendarIcon } from '../components/Icons';

const TABS = {
  Patient: [['upcoming', 'Upcoming'], ['history', 'History']],
  Doctor: [['today', 'Today'], ['upcoming', 'Upcoming'], ['history', 'History'], ['availability', 'Availability']],
  Admin: [['report', 'Monthly report'], ['all', 'All appointments']]
};

function List({ items, role, onChanged, empty }) {
  if (!items.length) return <div className="card empty"><CalendarIcon /><p>{empty}</p>{role === 'Patient' && <Link className="btn" to="/">Find a doctor</Link>}</div>;
  return <div className="stack">{items.map((a) => <AppointmentCard key={a._id} appt={a} role={role} onChanged={onChanged} />)}</div>;
}

export default function Dashboard() {
  const { user, loading } = useContext(AuthContext);
  const [appts, setAppts] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState(null);

  const load = useCallback(() => {
    api('/appointments').then((d) => { setAppts(d); setError(''); }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  const today = todayLocal();
  const groups = useMemo(() => {
    const list = appts || [];
    const k = (a) => dateKey(a.date);
    const booked = list.filter((a) => a.status === 'booked');
    return {
      today: booked.filter((a) => k(a) === today),
      overdue: booked.filter((a) => k(a) < today),
      upcoming: booked.filter((a) => k(a) > today),
      history: list.filter((a) => a.status !== 'booked').reverse(),
      all: [...list].reverse()
    };
  }, [appts, today]);

  if (loading) return <p><Spinner /> Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;

  const tabs = TABS[user.role];
  const active = tab || tabs[0][0];
  const role = user.role;
  const stats = role === 'Patient'
    ? [[groups.upcoming.length + groups.today.length, 'Upcoming'], [(appts || []).filter((a) => a.status === 'completed').length, 'Completed'], [(appts || []).filter((a) => a.status === 'cancelled').length, 'Cancelled']]
    : role === 'Doctor'
      ? [[groups.today.length, "Today's appointments"], [groups.upcoming.length, 'Upcoming'], [groups.overdue.length, 'Awaiting completion']]
      : [];

  return (
    <div>
      <div className="page-head">
        <div><h1 style={{ fontSize: '1.7rem', margin: 0 }}>Hello, {user.name.split(' ')[0]}</h1><p className="muted" style={{ margin: 0 }}>{role} dashboard</p></div>
        {role === 'Patient' && <Link className="btn" to="/">Book new appointment</Link>}
      </div>

      {appts && stats.length > 0 && <div className="stats">{stats.map(([n, label]) => <div className="stat" key={label}><b>{n}</b><span>{label}</span></div>)}</div>}

      <div className="tabs" role="tablist">
        {tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={active === id} onClick={() => setTab(id)}>{label}</button>)}
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}
      {active === 'availability' && <AvailabilityEditor />}
      {active === 'report' && <AdminReport />}
      {active !== 'availability' && active !== 'report' && !appts && !error && <p><Spinner /> Loading appointments…</p>}

      {appts && active === 'today' && (
        <>
          {groups.overdue.length > 0 && <><div className="section-title">Awaiting completion</div><List items={groups.overdue} role={role} onChanged={load} /></>}
          <div className="section-title">Today</div>
          <List items={groups.today} role={role} onChanged={load} empty="No appointments today." />
        </>
      )}
      {appts && active === 'upcoming' && <List items={role === 'Patient' ? [...groups.overdue, ...groups.today, ...groups.upcoming] : groups.upcoming} role={role} onChanged={load} empty="No upcoming appointments." />}
      {appts && active === 'history' && <List items={groups.history} role={role} onChanged={load} empty="Nothing here yet." />}
      {appts && active === 'all' && <List items={groups.all} role={role} onChanged={load} empty="No appointments in the system yet." />}
    </div>
  );
}
