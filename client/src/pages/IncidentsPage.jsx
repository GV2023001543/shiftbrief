import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  title: '',
  service: '',
  severity: 'Medium',
  description: '',
  nextAction: '',
};

export default function IncidentsPage() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [noteInputs, setNoteInputs] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // showLoading=false refreshes silently after a mutation, so the
  // list does not flash back to "Loading incidents..." every time.
  async function loadIncidents(showLoading = true) {
    if (showLoading) setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/incidents', { params });
      setIncidents(res.data.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load incidents.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIncidents();
  }, [statusFilter]);

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/incidents', form);
      setForm(EMPTY_FORM);
      await loadIncidents(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create incident.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id, newStatus) {
    try {
      await api.patch(`/incidents/${id}`, { status: newStatus });
      await loadIncidents(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update status.');
    }
  }

  async function handleAddNote(id) {
    const note = (noteInputs[id] || '').trim();
    if (!note) return;
    try {
      await api.post(`/incidents/${id}/troubleshooting`, { note });
      setNoteInputs((prev) => ({ ...prev, [id]: '' }));
      await loadIncidents(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add troubleshooting note.');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this incident?')) return;
    setDeletingId(id);
    try {
      await api.delete(`/incidents/${id}`);
      setIncidents((prev) => prev.filter((inc) => inc._id !== id));
      setError('');
    } catch (err) {
      // e.g. 403 if someone else reported it and you are not an admin
      setError(err.response?.data?.message || 'Could not delete incident.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="container">
      <h1>Incidents</h1>
      {error && <div className="alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <form className="card form-grid" onSubmit={handleCreate}>
        <h2 style={{ gridColumn: '1 / -1', margin: 0 }}>Report New Incident</h2>
        <input
          placeholder="Title (e.g., Auth service 502 spike)"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <input
          placeholder="Service (e.g., auth-api)"
          value={form.service}
          onChange={(e) => setForm({ ...form, service: e.target.value })}
          required
        />
        <select
          value={form.severity}
          onChange={(e) => setForm({ ...form, severity: e.target.value })}
        >
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>
        <input
          placeholder="Next recommended action"
          value={form.nextAction}
          onChange={(e) => setForm({ ...form, nextAction: e.target.value })}
        />
        <textarea
          style={{ gridColumn: '1 / -1' }}
          rows="2"
          placeholder="Describe the incident..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          required
        />
        <div>
          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Incident'}
          </button>
        </div>
      </form>

      <div className="filter-bar">
        <input
          placeholder="Search title or service..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn btn-secondary" onClick={() => loadIncidents()}>
          Search
        </button>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Open">Open</option>
          <option value="Investigating">Investigating</option>
          <option value="Monitoring">Monitoring</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      {loading ? (
        <p className="muted">Loading incidents...</p>
      ) : incidents.length === 0 ? (
        <div className="card">No incidents match your filters.</div>
      ) : (
        <div className="stack">
          {incidents.map((inc) => (
            <div className="card" key={inc._id}>
              <div className="row-between">
                <div>
                  <strong>{inc.title}</strong>{' '}
                  <span className={`badge sev-${inc.severity.toLowerCase()}`}>
                    {inc.severity}
                  </span>
                </div>
                <div>
                  <select
                    value={inc.status}
                    onChange={(e) => handleStatusChange(inc._id, e.target.value)}
                  >
                    <option value="Open">Open</option>
                    <option value="Investigating">Investigating</option>
                    <option value="Monitoring">Monitoring</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                  {(user?.role === 'admin' || inc.reportedBy?._id === user?.id) && (
                    <button
                      className="btn btn-secondary"
                      type="button"
                      style={{ marginLeft: '0.5rem' }}
                      disabled={deletingId === inc._id}
                      onClick={() => handleDelete(inc._id)}
                    >
                      {deletingId === inc._id ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                </div>
              </div>
              <p className="muted" style={{ margin: '0.4rem 0' }}>
                Service: {inc.service} • Next action: {inc.nextAction || 'None yet'}
              </p>
              <p style={{ margin: '0.4rem 0' }}>{inc.description}</p>

              <div className="inline-form">
                <input
                  placeholder="Log a troubleshooting attempt..."
                  value={noteInputs[inc._id] || ''}
                  onChange={(e) =>
                    setNoteInputs((prev) => ({ ...prev, [inc._id]: e.target.value }))
                  }
                />
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => handleAddNote(inc._id)}
                >
                  Add Note
                </button>
              </div>
              {inc.troubleshootingLog?.length > 0 && (
                <ul className="note-list">
                  {inc.troubleshootingLog.map((entry) => (
                    <li key={entry._id}>{entry.note}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}