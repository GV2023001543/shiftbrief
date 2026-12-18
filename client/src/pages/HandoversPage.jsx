import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  shiftLabel: 'Evening',
  summary: '',
  attemptedFixes: '',
  pendingTasks: '',
};

export default function HandoversPage() {
  const { user } = useAuth();
  const [preview, setPreview] = useState(null);
  const [handovers, setHandovers] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedIds, setSelectedIds] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [acknowledgingId, setAcknowledgingId] = useState(null);

  // showLoading=false refreshes silently after a mutation instead of
  // replacing the whole page with "Loading shift handovers...".
  async function loadAll(showLoading = true) {
    if (showLoading) setLoading(true);
    try {
      const [prevRes, listRes] = await Promise.all([
        api.get('/handovers/preview'),
        api.get('/handovers'),
      ]);
      setPreview(prevRes.data.data);
      setHandovers(listRes.data.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load handovers.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function toggleIncident(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/handovers', { ...form, incidents: selectedIds });
      setForm(EMPTY_FORM);
      setSelectedIds([]);
      await loadAll(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create handover.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAcknowledge(id) {
    setAcknowledgingId(id);
    try {
      await api.patch(`/handovers/${id}/acknowledge`);
      await loadAll(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not acknowledge handover.');
    } finally {
      setAcknowledgingId(null);
    }
  }

  if (loading) return <div className="container">Loading shift handovers...</div>;

  return (
    <div className="container">
      <h1>Shift Handovers</h1>
      {error && <div className="alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <div className="stats-grid" style={{ marginBottom: '1rem' }}>
        <div className="card stat-card">
          <span className="muted">Unresolved Incidents</span>
          <strong>{preview?.totalUnresolved ?? 0}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Critical</span>
          <strong className="text-danger">{preview?.severityCounts?.Critical ?? 0}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">High</span>
          <strong>{preview?.severityCounts?.High ?? 0}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Pending Handovers</span>
          <strong>{preview?.pendingHandovers ?? 0}</strong>
        </div>
      </div>

      <form className="card stack" onSubmit={handleCreate} style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ margin: 0 }}>Create Shift Handover Brief</h2>
        <div className="form-grid" style={{ marginBottom: 0 }}>
          <label>
            Shift
            <select
              value={form.shiftLabel}
              onChange={(e) => setForm({ ...form, shiftLabel: e.target.value })}
            >
              <option value="Morning">Morning</option>
              <option value="Evening">Evening</option>
              <option value="Night">Night</option>
            </select>
          </label>
          <label>
            Pending Tasks
            <input
              placeholder="e.g., Monitor Redis pool after restart"
              value={form.pendingTasks}
              onChange={(e) => setForm({ ...form, pendingTasks: e.target.value })}
            />
          </label>
        </div>

        <label>
          Handover Summary
          <textarea
            rows="2"
            placeholder="Summarize the current state of the shift..."
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            required
          />
        </label>

        <label>
          Attempted Fixes
          <input
            placeholder="What was already tried?"
            value={form.attemptedFixes}
            onChange={(e) => setForm({ ...form, attemptedFixes: e.target.value })}
          />
        </label>

        {preview?.unresolvedIncidents?.length > 0 && (
          <div>
            <p className="muted" style={{ marginBottom: '0.4rem' }}>
              Attach unresolved incidents to this brief:
            </p>
            <div className="stack" style={{ gap: '0.35rem' }}>
              {preview.unresolvedIncidents.map((inc) => (
                <label
                  key={inc._id}
                  style={{ flexDirection: 'row', alignItems: 'center', fontWeight: 400 }}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(inc._id)}
                    onChange={() => toggleIncident(inc._id)}
                  />
                  <span>
                    {inc.title} ({inc.service} — {inc.severity})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div>
          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Publishing...' : 'Publish Handover'}
          </button>
        </div>
      </form>

      <h2>Handover History</h2>
      {handovers.length === 0 ? (
        <div className="card">No handover reports yet.</div>
      ) : (
        <div className="stack">
          {handovers.map((ho) => (
            <div className="card" key={ho._id}>
              <div className="row-between">
                <div>
                  <strong>{ho.shiftLabel} Shift</strong>{' '}
                  <span className="badge">{ho.status}</span>
                </div>
                {ho.status === 'Pending' && ho.outgoingEngineer?._id !== user?.id && (
                  <button
                    className="btn btn-primary"
                    disabled={acknowledgingId === ho._id}
                    onClick={() => handleAcknowledge(ho._id)}
                  >
                    {acknowledgingId === ho._id ? 'Acknowledging...' : 'Acknowledge'}
                  </button>
                )}
              </div>
              <p style={{ margin: '0.5rem 0' }}>{ho.summary}</p>
              <p className="muted" style={{ margin: '0.25rem 0' }}>
                Outgoing: {ho.outgoingEngineer?.name || 'Unknown'}
                {ho.incomingEngineer ? ` • Acknowledged by: ${ho.incomingEngineer.name}` : ''}
              </p>
              {ho.attemptedFixes && (
                <p className="muted" style={{ margin: '0.25rem 0' }}>
                  Attempted fixes: {ho.attemptedFixes}
                </p>
              )}
              {ho.pendingTasks && (
                <p className="muted" style={{ margin: '0.25rem 0' }}>
                  Pending tasks: {ho.pendingTasks}
                </p>
              )}
              {ho.incidents?.length > 0 && (
                <p className="muted" style={{ margin: '0.25rem 0' }}>
                  Incidents ({ho.incidents.length}):{' '}
                  {ho.incidents.map((i) => i.title).join(', ')}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}