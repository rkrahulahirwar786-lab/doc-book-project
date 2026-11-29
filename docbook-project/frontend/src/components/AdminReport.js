import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { currentMonth } from '../utils/format';
import Spinner from './Spinner';

// Monthly report from /api/admin/report (MongoDB aggregation): appointments per doctor + cancellation rate.
export default function AdminReport() {
  const [month, setMonth] = useState(currentMonth());
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!month) return;
    let live = true;
    setError(''); setReport(null);
    api(`/admin/report?month=${month}`).then((r) => live && setReport(r)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [month]);

  return (
    <div>
      <div className="row between" style={{ marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>Monthly report</h2>
        <label className="row"><span className="small muted">Month</span>
          <input className="input-inline" type="month" value={month} max={currentMonth()} onChange={(e) => setMonth(e.target.value)} />
        </label>
      </div>
      {error && <div className="alert error" role="alert">{error}</div>}
      {!report && !error && <p><Spinner /> Building report…</p>}
      {report && (
        <>
          <div className="stats">
            <div className="stat"><b>{report.totals.total}</b><span>Appointments</span></div>
            <div className="stat"><b>{report.totals.completed}</b><span>Completed</span></div>
            <div className="stat"><b>{report.totals.booked}</b><span>Still booked</span></div>
            <div className="stat"><b>{report.totals.cancellationRate}%</b><span>Cancellation rate</span></div>
          </div>
          <div className="card table-wrap">
            {report.perDoctor.length === 0 ? <p className="empty">No appointments in {report.month}.</p> : (
              <table>
                <thead><tr><th>Doctor</th><th>Specialisation</th><th className="num">Total</th><th className="num">Completed</th><th className="num">Booked</th><th className="num">Cancelled</th><th>Cancellation rate</th></tr></thead>
                <tbody>
                  {report.perDoctor.map((d) => (
                    <tr key={d.doctorId}>
                      <td><b>Dr. {d.name}</b></td><td>{d.specialisation}</td>
                      <td className="num">{d.total}</td><td className="num">{d.completed}</td><td className="num">{d.booked}</td><td className="num">{d.cancelled}</td>
                      <td><span className="bar" aria-hidden="true"><i style={{ width: `${d.cancellationRate}%` }} /></span>{d.cancellationRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
