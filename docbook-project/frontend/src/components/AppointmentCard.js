import React, { useState } from 'react';
import { api } from '../api';
import { dateKey, dayOf, monthShort, prettyDate, todayLocal } from '../utils/format';
import SlotPicker from './SlotPicker';

// One appointment with the actions that make sense for the viewer's role.
export default function AppointmentCard({ appt, role, onChanged }) {
  const [mode, setMode] = useState(null); // null | 'confirm-cancel' | 'reschedule'
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const key = dateKey(appt.date);
  const overdue = appt.status === 'booked' && key < todayLocal();
  const doctorName = appt.doctor?.user?.name || 'Unknown';

  const act = async (path, body) => {
    setBusy(true); setError('');
    try { await api(`/appointments/${appt._id}/${path}`, { method: 'PATCH', body }); setMode(null); onChanged(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const isBooked = appt.status === 'booked';
  const canComplete = role === 'Doctor' && isBooked && key <= todayLocal();

  return (
    <article className="card appt">
      <div className="when" aria-hidden="true"><b>{dayOf(key)}</b><span>{monthShort(key)}</span></div>
      <div className="info">
        <div className="row" style={{ gap: '.5rem' }}>
          <strong>{appt.timeSlot}</strong>
          <span className={`badge ${overdue ? 'overdue' : appt.status}`}>{overdue ? 'awaiting completion' : appt.status}</span>
        </div>
        <div>
          {role === 'Patient'
            ? <>Dr. {doctorName} <span className="muted">· {appt.doctor?.specialisation}</span></>
            : role === 'Doctor'
              ? <>{appt.patient?.name} <span className="muted">· {appt.patient?.email}</span></>
              : <>{appt.patient?.name} <span className="muted">with Dr. {doctorName}</span></>}
        </div>
        <div className="muted small">{prettyDate(key)}</div>
      </div>

      {isBooked && mode === null && (
        <div className="actions">
          {canComplete && <button className="btn sm" disabled={busy} onClick={() => act('complete')}>Mark completed</button>}
          {role === 'Patient' && <button className="btn secondary sm" onClick={() => setMode('reschedule')}>Reschedule</button>}
          <button className="btn danger sm" onClick={() => setMode('confirm-cancel')}>Cancel</button>
        </div>
      )}

      {mode === 'confirm-cancel' && (
        <div className="actions" role="alertdialog" aria-label="Confirm cancellation">
          <span className="small">Cancel this appointment?</span>
          <button className="btn danger sm" disabled={busy} onClick={() => act('cancel')}>Yes, cancel</button>
          <button className="btn ghost sm" onClick={() => setMode(null)}>Keep</button>
        </div>
      )}

      {mode === 'reschedule' && (
        <div className="panel">
          <div className="row between"><h3>Pick a new time</h3><button className="btn ghost sm" onClick={() => setMode(null)}>Close</button></div>
          <SlotPicker doctorId={appt.doctor._id} onPick={(date, timeSlot) => api(`/appointments/${appt._id}/reschedule`, { method: 'PATCH', body: { date, timeSlot } }).then(() => { setMode(null); onChanged(); })} />
        </div>
      )}
      {error && <div className="alert error" role="alert" style={{ width: '100%' }}>{error}</div>}
    </article>
  );
}
