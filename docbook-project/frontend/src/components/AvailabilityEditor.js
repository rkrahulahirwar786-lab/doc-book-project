import React, { useState, useEffect } from 'react';
import { api } from '../api';
import Spinner from './Spinner';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const HOURS = Array.from({ length: 13 }, (_, i) => `${String(i + 8).padStart(2, '0')}:00`); // 08:00 – 20:00

// Doctor edits the weekly template that patients book against.
export default function AvailabilityEditor() {
  const [avail, setAvail] = useState(null); // { Monday: Set('09:00', …), … }
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ text: '', ok: false });

  useEffect(() => {
    api('/doctors/me')
      .then((p) => {
        const map = Object.fromEntries(DAYS.map((d) => [d, new Set()]));
        p.weeklyAvailability.forEach((d) => { map[d.dayOfWeek] = new Set(d.timeSlots); });
        setAvail(map);
      })
      .catch((e) => setMsg({ text: e.message, ok: false }));
  }, []);

  if (!avail) return msg.text ? <div className="alert error">{msg.text}</div> : <p><Spinner /> Loading…</p>;

  const change = (fn) => { setMsg({ text: '', ok: false }); setAvail((prev) => { const next = {}; DAYS.forEach((d) => { next[d] = new Set(prev[d]); }); fn(next); return next; }); };
  const toggleSlot = (day, slot) => change((a) => { a[day].has(slot) ? a[day].delete(slot) : a[day].add(slot); });
  const toggleDay = (day) => change((a) => { a[day] = a[day].size ? new Set() : new Set(['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']); });
  const copyMonday = () => change((a) => { ['Tuesday', 'Wednesday', 'Thursday', 'Friday'].forEach((d) => { a[d] = new Set(a.Monday); }); });

  const save = async () => {
    setSaving(true); setMsg({ text: '', ok: false });
    try {
      await api('/doctors/me/availability', {
        method: 'PUT',
        body: { weeklyAvailability: DAYS.map((d) => ({ dayOfWeek: d, timeSlots: [...avail[d]].sort() })) }
      });
      setMsg({ text: 'Availability saved. Patients will see the new slots immediately.', ok: true });
    } catch (e) { setMsg({ text: e.message, ok: false }); }
    finally { setSaving(false); }
  };

  return (
    <div className="card">
      <div className="row between">
        <div>
          <h2>Weekly availability</h2>
          <p className="muted small">Each selected hour is a bookable one-hour slot. Existing appointments are not affected.</p>
        </div>
        <button className="btn secondary sm" onClick={copyMonday}>Copy Monday to Tue–Fri</button>
      </div>
      {DAYS.map((day) => (
        <div className="day" key={day}>
          <div className="day-head">
            <label className="switch">
              <input type="checkbox" checked={avail[day].size > 0} onChange={() => toggleDay(day)} />
              {day}
            </label>
            <span className="muted small">{avail[day].size ? `${avail[day].size} slot${avail[day].size > 1 ? 's' : ''}` : 'Day off'}</span>
          </div>
          {avail[day].size > 0 && (
            <div className="slots">
              {[...new Set([...HOURS, ...avail[day]])].sort().map((h) => (
                <button key={h} type="button" aria-pressed={avail[day].has(h)} className={`slot ${avail[day].has(h) ? 'on' : 'off'}`} onClick={() => toggleSlot(day, h)}>{h}</button>
              ))}
            </div>
          )}
        </div>
      ))}
      {msg.text && <div className={`alert ${msg.ok ? 'ok' : 'error'}`} role="status">{msg.text}</div>}
      <button className="btn" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save availability'}</button>
    </div>
  );
}
