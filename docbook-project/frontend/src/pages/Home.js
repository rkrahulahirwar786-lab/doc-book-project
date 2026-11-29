import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { AuthContext } from '../context/AuthContext';
import { initials } from '../utils/format';
import SlotPicker from '../components/SlotPicker';
import { SearchIcon } from '../components/Icons';

function DoctorCard({ doctor }) {
  const { user } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState('');
  const name = doctor.user?.name || 'Doctor';

  const book = async (date, timeSlot) => {
    await api('/appointments', { method: 'POST', body: { doctor: doctor._id, date, timeSlot } });
    setDone(`Booked for ${date} at ${timeSlot}.`);
  };

  return (
    <article className="card">
      <div className="card-head">
        <div className="avatar lg" aria-hidden="true">{initials(name)}</div>
        <div>
          <h3 style={{ margin: 0 }}>Dr. {name}</h3>
          <span className="chip">{doctor.specialisation}</span>
        </div>
      </div>
      {!open ? (
        <button className="btn block" onClick={() => setOpen(true)}>Check availability</button>
      ) : (
        <>
          {!user && <div className="alert info">Please <Link to="/login">log in</Link> as a patient to book a slot.</div>}
          {user && user.role !== 'Patient' && <div className="alert info">Only patient accounts can book appointments.</div>}
          <SlotPicker doctorId={doctor._id} canPick={user?.role === 'Patient'} onPick={(d, s) => { setDone(''); return book(d, s); }} />
          {done && <div className="alert ok" role="status">{done} <Link to="/dashboard">View my appointments</Link></div>}
        </>
      )}
    </article>
  );
}

export default function Home() {
  const [doctors, setDoctors] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  // Debounced search by specialisation
  useEffect(() => {
    const t = setTimeout(() => {
      api(`/doctors?specialisation=${encodeURIComponent(q.trim())}`)
        .then((d) => { setDoctors(d); setError(''); })
        .catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div>
      <section className="hero">
        <h1>Book a doctor in under a minute.</h1>
        <p>Search by specialisation, pick a free slot and you're booked. Reschedule or cancel any time from your dashboard.</p>
        <div className="search">
          <SearchIcon />
          <input type="search" aria-label="Search by specialisation" placeholder="Try “Cardiology”, “Skin”, “Paediatrics”…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </section>

      <div className="page-head"><h2 style={{ margin: 0 }}>{q ? `Results for “${q}”` : 'Available doctors'}</h2>{doctors && <span className="muted small">{doctors.length} found</span>}</div>
      {error && <div className="alert error" role="alert">{error}</div>}
      {!doctors && !error && <div className="grid cols-auto" aria-busy="true">{[1, 2, 3].map((i) => <div key={i} className="skeleton" />)}</div>}
      {doctors && doctors.length === 0 && !error && <div className="card empty"><p>No doctors match “{q}”.</p><button className="btn secondary" onClick={() => setQ('')}>Clear search</button></div>}
      <div className="grid cols-auto">{doctors?.map((d) => <DoctorCard key={d._id} doctor={d} />)}</div>
    </div>
  );
}
