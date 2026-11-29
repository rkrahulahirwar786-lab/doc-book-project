import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { todayLocal, weekdayLong } from '../utils/format';
import Spinner from './Spinner';

// Date input + free slots for one doctor. `onPick(date, slot)` should return a promise
// that rejects with an Error on failure (its message is shown to the user).
export default function SlotPicker({ doctorId, canPick = true, onPick }) {
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async (d) => {
    if (!d) { setSlots([]); return; }
    setLoading(true);
    try { setSlots((await api(`/doctors/${doctorId}/slots?date=${d}`)).slots); }
    catch (e) { setError(e.message); setSlots([]); }
    finally { setLoading(false); }
  }, [doctorId]);

  useEffect(() => { load(date); }, [date, load]);

  const pick = async (slot) => {
    setError(''); setBusy(slot);
    try { await onPick(date, slot); }
    catch (e) { setError(e.message); }
    finally { setBusy(''); load(date); }
  };

  return (
    <div>
      <label className="field" style={{ marginBottom: '.4rem' }}>
        <span>Choose a date</span>
        <input type="date" value={date} min={todayLocal()} onChange={(e) => { setError(''); setDate(e.target.value); }} />
      </label>
      {date && <p className="muted small" style={{ margin: 0 }}>{weekdayLong(date)}</p>}
      {loading && <p className="muted small"><Spinner /> Checking availability…</p>}
      {!loading && date && slots.length === 0 && !error && <p className="muted small">No free slots on this day.</p>}
      {slots.length > 0 && (
        <div className="slots" role="group" aria-label="Available time slots">
          {slots.map((s) => (
            <button key={s} type="button" className="slot" disabled={!canPick || !!busy} onClick={() => pick(s)}>
              {busy === s ? '…' : s}
            </button>
          ))}
        </div>
      )}
      {error && <div className="alert error" role="alert">{error}</div>}
    </div>
  );
}
