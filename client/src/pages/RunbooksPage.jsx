import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  title: '',
  category: 'General',
  service: '',
  summary: '',
  stepsText: '',
};

export default function RunbooksPage() {
  const { user } = useAuth();
  const [runbooks, setRunbooks] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  // When set, the form edits this runbook instead of creating a new one.
  const [editingId, setEditingId] = useState(null);

  // showLoading=false refreshes silently after a mutation.
  async function loadRunbooks(showLoading = true) {
    if (showLoading) setLoading(true);
    try {
      const params = {};
      if (categoryFilter) params.category = categoryFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/runbooks', { params });
      setRunbooks(res.data.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load runbooks.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRunbooks();
  }, [categoryFilter]);

  function startEdit(rb) {
    setEditingId(rb._id);
    setForm({
      title: rb.title,
      category: rb.category,
      service: rb.service || '',
      summary: rb.summary,
      stepsText: rb.steps.join('\n'),
    });
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const steps = form.stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (steps.length === 0) {
      setError('Please enter at least one troubleshooting step.');
      return;
    }

    const payload = {
      title: form.title,
      category: form.category,
      service: form.service || 'All Services',
      summary: form.summary,
      steps,
    };

    setSubmitting(true);
    try {
      if (editingId) {
        await api.patch(`/runbooks/${editingId}`, payload);
      } else {
        await api.post('/runbooks', payload);
      }
      cancelEdit();
      await loadRunbooks(false);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (editingId ? 'Could not update runbook.' : 'Could not create runbook.')
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this runbook?')) return;
    setDeletingId(id);
    try {
      await api.delete(`/runbooks/${id}`);
      if (editingId === id) cancelEdit();
      await loadRunbooks(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete runbook.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="container">
      <h1>Runbook Library</h1>
      {error && <div className="alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <form className="card form-grid" onSubmit={handleSubmit}>
        <h2 style={{ gridColumn: '1 / -1', margin: 0 }}>
          {editingId ? 'Edit Runbook' : 'Add Troubleshooting Runbook'}
        </h2>
        <input
          placeholder="Title (e.g., Restart Stuck Worker Pod)"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <select
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
        >
          <option value="General">General</option>
          <option value="Database">Database</option>
          <option value="API">API</option>
          <option value="Infrastructure">Infrastructure</option>
          <option value="Security">Security</option>
          <option value="Deployment">Deployment</option>
        </select>
        <input
          placeholder="Service (optional)"
          value={form.service}
          onChange={(e) => setForm({ ...form, service: e.target.value })}
        />
        <input
          placeholder="Short summary"
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
          required
        />
        <textarea
          style={{ gridColumn: '1 / -1' }}
          rows="3"
          placeholder="One troubleshooting step per line..."
          value={form.stepsText}
          onChange={(e) => setForm({ ...form, stepsText: e.target.value })}
          required
        />
        <div>
          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : editingId ? 'Update Runbook' : 'Save Runbook'}
          </button>
          {editingId && (
            <button
              className="btn btn-secondary"
              type="button"
              style={{ marginLeft: '0.5rem' }}
              onClick={cancelEdit}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="filter-bar">
        <input
          placeholder="Search runbooks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn btn-secondary" onClick={() => loadRunbooks()}>
          Search
        </button>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          <option value="General">General</option>
          <option value="Database">Database</option>
          <option value="API">API</option>
          <option value="Infrastructure">Infrastructure</option>
          <option value="Security">Security</option>
          <option value="Deployment">Deployment</option>
        </select>
      </div>

      {loading ? (
        <p className="muted">Loading runbooks...</p>
      ) : runbooks.length === 0 ? (
        <div className="card">No runbooks found.</div>
      ) : (
        <div className="stack">
          {runbooks.map((rb) => (
            <div className="card" key={rb._id}>
              <div className="row-between">
                <div>
                  <strong>{rb.title}</strong>{' '}
                  <span className="badge">{rb.category}</span>
                </div>
                {(user?.role === 'admin' || rb.createdBy?._id === user?.id) && (
                  <div>
                    <button className="btn btn-secondary" onClick={() => startEdit(rb)}>
                      Edit
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ marginLeft: '0.5rem' }}
                      disabled={deletingId === rb._id}
                      onClick={() => handleDelete(rb._id)}
                    >
                      {deletingId === rb._id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                )}
              </div>
              <p className="muted" style={{ margin: '0.35rem 0' }}>
                Service: {rb.service}
              </p>
              <p style={{ margin: '0.35rem 0' }}>{rb.summary}</p>
              <ol className="note-list">
                {rb.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}