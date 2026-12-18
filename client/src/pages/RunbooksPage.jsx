import { useEffect, useState } from 'react';
import api from '../api/client';

const EMPTY_FORM = {
  title: '',
  category: 'General',
  service: '',
  summary: '',
  stepsText: '',
};

export default function RunbooksPage() {
  const [runbooks, setRunbooks] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadRunbooks() {
    setLoading(true);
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

  async function handleCreate(e) {
    e.preventDefault();
    const steps = form.stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (steps.length === 0) {
      setError('Please enter at least one troubleshooting step.');
      return;
    }

    try {
      await api.post('/runbooks', {
        title: form.title,
        category: form.category,
        service: form.service || 'All Services',
        summary: form.summary,
        steps,
      });
      setForm(EMPTY_FORM);
      loadRunbooks();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create runbook.');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this runbook?')) return;
    try {
      await api.delete(`/runbooks/${id}`);
      loadRunbooks();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete runbook.');
    }
  }

  return (
    <div className="container">
      <h1>Runbook Library</h1>
      {error && <div className="alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <form className="card form-grid" onSubmit={handleCreate}>
        <h2 style={{ gridColumn: '1 / -1', margin: 0 }}>Add Troubleshooting Runbook</h2>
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
          <button className="btn btn-primary" type="submit">
            Save Runbook
          </button>
        </div>
      </form>

      <div className="filter-bar">
        <input
          placeholder="Search runbooks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn btn-secondary" onClick={loadRunbooks}>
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
                <button
                  className="btn btn-secondary"
                  onClick={() => handleDelete(rb._id)}
                >
                  Delete
                </button>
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